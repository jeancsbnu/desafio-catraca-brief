// Janelas do gateway de ponta a ponta (compra → mudança de status do ingresso), sem margens de
// milissegundos e sem comparar o timer do Node com o relógio do banco (ver "Testes de tempo" no
// AGENTS.md):
// - relógio controlado: a varredura da F03 recebe o instante em que acontece, calculado a partir dos
//   carimbos do banco. As faixas ficam verificadas na escala 1, com o sorteio real, sem esperar;
// - tempo real: o worker de verdade muda o ingresso sozinho, com o atraso fixado no início da faixa
//   rápida (2,2 s): a folga até o teto de 5 s é de 2,8 s.
import type { FastifyInstance } from 'fastify';
import { describe, expect, it } from 'vitest';
import { FAIXA_RAPIDA_MS } from '../../src/features/gateway/public.js';
import { getSeatAvailability, type TicketRecord } from '../../src/features/ingressos/public.js';
import { createTestApp } from '../helpers/app.js';
import { insertTestEvent } from '../helpers/events.js';
import { fixarAtraso, instanteAposSolicitacao, varrerEm } from '../helpers/gateway.js';
import { seedAccounts } from '../helpers/seed.js';
import { sleep } from './support.js';

/** Sem nenhuma variável de gateway (nem as do ambiente do processo de testes). */
const SEM_VARIAVEIS_DE_GATEWAY = { GATEWAY_MODE: undefined, GATEWAY_DELAY_SCALE: undefined };

const NADA = { entregues: 0, falhas: 0 };

async function buy(app: FastifyInstance, eventId: string, cardNumber: string): Promise<TicketRecord> {
  const result = await app.tickets.purchase({
    eventId,
    buyer: { type: 'email', email: 'ana@example.com' },
    cardNumber,
    channel: 'api',
  });
  if (!result.ok) throw new Error(`compra recusada: ${result.reason}`);
  return result.ticket;
}

interface Timing {
  id: string;
  status: string;
  seconds: number;
}

async function timings(app: FastifyInstance, ids: readonly string[]): Promise<Timing[]> {
  const { rows } = await app.db.query<Timing>(
    `SELECT id, status, EXTRACT(EPOCH FROM status_changed_at - created_at)::float8 AS seconds
       FROM tickets WHERE id = ANY($1::text[]) ORDER BY array_position($1::text[], id)`,
    [ids],
  );
  return rows;
}

async function statuses(app: FastifyInstance, ids: readonly string[]): Promise<string[]> {
  return (await timings(app, ids)).map((row) => row.status);
}

/** Espera os ingressos saírem de pending (consulta a cada 50 ms) até o limite. */
async function waitSettled(app: FastifyInstance, ids: readonly string[], timeoutMs: number): Promise<Timing[]> {
  const limit = Date.now() + timeoutMs;
  for (;;) {
    const rows = await timings(app, ids);
    if (rows.every((row) => row.status !== 'pending') || Date.now() >= limit) return rows;
    await sleep(50);
  }
}

async function available(app: FastifyInstance, eventId: string): Promise<number | undefined> {
  return (await getSeatAvailability(app.db, eventId))?.available;
}

describe('F05 tempos do ciclo do ingresso', () => {
  it('F05-CA01 F05-CA02 CF04 relógio controlado: com a configuração padrão, 0001 confirma e 0002 recusa entre 2 e 5 s; 0003 e 0004 continuam pending aos 29 s e são resolvidos entre 30 e 40 s', async () => {
    const { app, db, config } = await createTestApp({ config: SEM_VARIAVEIS_DE_GATEWAY });
    expect(config.gateway).toEqual({ mode: 'simulado', delayScale: 1 });
    await app.ready();
    const accounts = await seedAccounts();
    const approvedEvent = await insertTestEvent(db, { organizerId: accounts.organizadorA.id, capacity: 5 });
    const declinedEvent = await insertTestEvent(db, { organizerId: accounts.organizadorA.id, capacity: 1 });
    const slowEvent = await insertTestEvent(db, { organizerId: accounts.organizadorA.id, capacity: 2 });
    const fast = [
      (await buy(app, approvedEvent.id, '4000000000000001')).id,
      (await buy(app, declinedEvent.id, '4000000000000002')).id,
    ];
    const slow = [
      (await buy(app, slowEvent.id, '4000000000000003')).id,
      (await buy(app, slowEvent.id, '4000000000000004')).id,
    ];
    expect(await available(app, declinedEvent.id)).toBe(0);
    expect(await available(app, slowEvent.id)).toBe(0);

    // 1 ms antes de a primeira compra completar 2 s: nada muda.
    expect(await varrerEm(app, await instanteAposSolicitacao(db, [...fast, ...slow], 'primeira', 1999))).toEqual(NADA);
    expect(await statuses(app, [...fast, ...slow])).toEqual(['pending', 'pending', 'pending', 'pending']);

    // Quando a última compra rápida completa 5 s: 0001 confirmed, 0002 declined e a vaga volta.
    expect(await varrerEm(app, await instanteAposSolicitacao(db, fast, 'ultima', 5000))).toEqual({ entregues: 2, falhas: 0 });
    expect(await statuses(app, fast)).toEqual(['confirmed', 'declined']);
    expect(await available(app, declinedEvent.id)).toBe(1);
    expect(await statuses(app, slow)).toEqual(['pending', 'pending']);

    // Aos 29 s (e 1 ms antes dos 30 s) da primeira compra lenta: os dois continuam pending, sem vaga.
    expect(await varrerEm(app, await instanteAposSolicitacao(db, slow, 'primeira', 29_000))).toEqual(NADA);
    expect(await varrerEm(app, await instanteAposSolicitacao(db, slow, 'primeira', 29_999))).toEqual(NADA);
    expect(await statuses(app, slow)).toEqual(['pending', 'pending']);
    expect(await available(app, slowEvent.id)).toBe(0);

    // Quando a última compra lenta completa 40 s: 0003 confirmed, 0004 declined e uma vaga volta.
    expect(await varrerEm(app, await instanteAposSolicitacao(db, slow, 'ultima', 40_000))).toEqual({ entregues: 2, falhas: 0 });
    expect(await statuses(app, slow)).toEqual(['confirmed', 'declined']);
    expect(await available(app, slowEvent.id)).toBe(1);
  });

  it('F05-CA01 CF04 tempo real: com o worker da aplicação, 0001 confirma e 0002 recusa (liberando a vaga) entre 2 e 5 s depois da compra (atraso fixado em 2,2 s)', async () => {
    const { app, db, config } = await createTestApp({ config: SEM_VARIAVEIS_DE_GATEWAY });
    expect(config.gateway).toEqual({ mode: 'simulado', delayScale: 1 });
    await app.ready();
    const accounts = await seedAccounts();
    const approvedEvent = await insertTestEvent(db, { organizerId: accounts.organizadorA.id, capacity: 5 });
    const declinedEvent = await insertTestEvent(db, { organizerId: accounts.organizadorA.id, capacity: 1 });
    const ids = [
      (await buy(app, approvedEvent.id, '4000000000000001')).id,
      (await buy(app, declinedEvent.id, '4000000000000002')).id,
    ];
    expect(await available(app, declinedEvent.id)).toBe(0);

    // Com o worker ainda parado: o atraso vai para o início da faixa rápida. Depois, o mesmo worker
    // que a aplicação inicia no onReady (intervalo padrão de 200 ms).
    await fixarAtraso(db, ids, FAIXA_RAPIDA_MS[0]);
    app.gateway.iniciarWorker();

    const settled = await waitSettled(app, ids, 15_000);
    expect(settled.map((row) => row.status)).toEqual(['confirmed', 'declined']);
    for (const row of settled) {
      // Nunca antes do prazo (2,2 s depois da compra); o teto do brief (5 s) fica 2,8 s acima.
      expect(row.seconds, row.id).toBeGreaterThanOrEqual(FAIXA_RAPIDA_MS[0] / 1000);
      expect(row.seconds, row.id).toBeLessThanOrEqual(5.0);
    }
    expect(await available(app, declinedEvent.id)).toBe(1);
  });
});
