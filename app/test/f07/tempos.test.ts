// Tempos do gateway vistos pela consulta da API (R08), sem margens de milissegundos e sem comparar o
// timer do Node com o relógio do banco (ver "Testes de tempo" no AGENTS.md):
// - tempo real: o worker de verdade da F03 muda o ingresso sozinho, com o atraso fixado no início da
//   faixa rápida (2,2 s): a folga até o teto de 5 s é de 2,8 s;
// - relógio controlado: a varredura recebe o instante em que acontece (29 s e 45 s depois da compra),
//   calculado a partir dos carimbos do banco, na escala 1 e sem esperar.
import type { FastifyInstance } from 'fastify';
import { describe, expect, it } from 'vitest';
import { FAIXA_RAPIDA_MS } from '../../src/features/gateway/public.js';
import { insertTestEvent } from '../helpers/events.js';
import { fixarAtraso, instanteAposSolicitacao, varrerEm } from '../helpers/gateway.js';
import { seedAccounts } from '../helpers/seed.js';
import { createTestApp } from '../helpers/app.js';
import { KEY, PURCHASE_ACCEPTED, sleep } from './support.js';

/** Nenhuma variável de gateway nem de chave (nem as do ambiente do processo de testes). */
const CONFIGURACAO_PADRAO = { GATEWAY_MODE: undefined, GATEWAY_DELAY_SCALE: undefined, PARTNER_API_KEY: undefined };

async function purchase(app: FastifyInstance, eventId: string, cardNumber: string): Promise<string> {
  const response = await app.inject({
    method: 'POST',
    url: `/api/partner/events/${eventId}/purchases`,
    headers: { 'x-api-key': KEY, 'content-type': 'application/json' },
    payload: JSON.stringify({ buyerEmail: 'ana@example.com', cardNumber }),
  });
  const id = PURCHASE_ACCEPTED.exec(response.body)?.[1];
  if (response.statusCode !== 202 || id === undefined) throw new Error(`compra: ${response.statusCode} ${response.body}`);
  return id;
}

async function statusOf(app: FastifyInstance, ticketId: string): Promise<string> {
  const response = await app.inject({ method: 'GET', url: `/api/partner/tickets/${ticketId}`, headers: { 'x-api-key': KEY } });
  return response.json<{ status: string }>().status;
}

describe('F07 tempos do gateway pela API', () => {
  it('F07-CA10 F07-CA11 tempo real: com a configuração padrão, a compra pela API com 0001 aparece confirmed na consulta em até 5 s (atraso fixado em 2,2 s)', async () => {
    const { app, db, config } = await createTestApp({ config: CONFIGURACAO_PADRAO });
    expect(config.gateway).toEqual({ mode: 'simulado', delayScale: 1 });
    expect(config.partnerApiKey).toBe('parceiro-catraca-dev');
    const accounts = await seedAccounts();
    const event = await insertTestEvent(db, { organizerId: accounts.organizadorA.id, capacity: 5 });

    const sentAt = performance.now();
    const ticketId = await purchase(app, event.id, '4000000000000001');
    // Com o worker ainda parado: o atraso vai para o início da faixa rápida. Depois, o mesmo worker
    // que a aplicação inicia no onReady (intervalo padrão de 200 ms).
    await fixarAtraso(db, [ticketId], FAIXA_RAPIDA_MS[0]);
    app.gateway.iniciarWorker();

    let status = await statusOf(app, ticketId);
    expect(status).toBe('pending');
    while (status === 'pending' && performance.now() - sentAt < 15_000) {
      await sleep(200);
      status = await statusOf(app, ticketId);
    }
    const observedAfter = (performance.now() - sentAt) / 1000;
    expect(status).toBe('confirmed');
    // Visto na consulta até ~0,2 s depois da mudança (intervalo da consulta); a janela exata vem do banco.
    expect(observedAfter).toBeLessThanOrEqual(5.0);
    const { rows } = await db.query<{ seconds: number }>(
      'SELECT EXTRACT(EPOCH FROM status_changed_at - created_at)::float8 AS seconds FROM tickets WHERE id = $1',
      [ticketId],
    );
    expect(rows[0]?.seconds).toBeGreaterThanOrEqual(FAIXA_RAPIDA_MS[0] / 1000);
    expect(rows[0]?.seconds).toBeLessThanOrEqual(5.0);
  });

  it('F07-CA10 relógio controlado: com a configuração padrão, 0004 continua pending na consulta aos 29 s e fica declined até 45 s', async () => {
    const { app, db } = await createTestApp({ config: CONFIGURACAO_PADRAO });
    expect(app.gateway.escala).toBe(1);
    const accounts = await seedAccounts();
    const event = await insertTestEvent(db, { organizerId: accounts.organizadorA.id, capacity: 2 });
    const ticketId = await purchase(app, event.id, '4000000000000004');

    expect(await varrerEm(app, await instanteAposSolicitacao(db, [ticketId], 'primeira', 29_000))).toEqual({
      entregues: 0,
      falhas: 0,
    });
    expect(await statusOf(app, ticketId)).toBe('pending');

    expect(await varrerEm(app, await instanteAposSolicitacao(db, [ticketId], 'ultima', 45_000))).toEqual({
      entregues: 1,
      falhas: 0,
    });
    expect(await statusOf(app, ticketId)).toBe('declined');
  });
});
