// Tempos do gateway (faixas do brief), sem margens de milissegundos e sem comparar o timer do Node
// com o relógio do banco (ver "Testes de tempo" no AGENTS.md):
// - relógio controlado: a varredura recebe o instante em que acontece (processarVencidas com
//   `agora`), calculado a partir dos carimbos do banco. As faixas ficam verificadas na escala 1, com
//   o sorteio real, sem esperar;
// - tempo real: o worker de verdade entrega sozinho, com o atraso fixado no início da faixa rápida
//   (2,2 s): a folga até o teto de 5 s é de 2,8 s.
import { describe, expect, it } from 'vitest';
import { FAIXA_LENTA_MS, FAIXA_RAPIDA_MS, type EntregaResultado } from '../../src/features/gateway/public.js';
import type { Queryable } from '../../src/db/pool.js';
// Módulos de F01–F04 (sem o ingressos da F05, que registra o próprio tratador/provedor).
import { createBaseTestApp as createTestApp } from '../helpers/base-features.js';
import {
  aguardarEntrega,
  atrasosSorteados,
  fixarAtraso,
  instanteAposSolicitacao,
  instanteDaTentativa,
  varrerEm,
} from '../helpers/gateway.js';

/** Sem nenhuma variável de gateway (nem as do ambiente do processo de testes). */
const SEM_VARIAVEIS_DE_GATEWAY = { GATEWAY_MODE: undefined, GATEWAY_DELAY_SCALE: undefined };

const NADA = { entregues: 0, falhas: 0 };

async function estado(db: Queryable, referencias: readonly string[]) {
  const { rows } = await db.query<{ reference: string; result: string; entregue: boolean; delivery_attempts: number }>(
    `SELECT reference, result, delivered_at IS NOT NULL AS entregue, delivery_attempts
       FROM payment_attempts WHERE reference = ANY($1::text[]) ORDER BY array_position($1::text[], reference)`,
    [referencias],
  );
  return rows;
}

describe('F03 tempos do gateway', () => {
  it('F03-CA01 F03-CA02 F03-CA05 relógio controlado: com a configuração padrão, os cartões rápidos não têm resultado antes de 2 s e são entregues até 5 s', async () => {
    const { app, db, config } = await createTestApp({ config: SEM_VARIAVEIS_DE_GATEWAY });
    expect(config.gateway).toEqual({ mode: 'simulado', delayScale: 1 });
    const recebidas = new Map<string, EntregaResultado>();
    app.gateway.aoReceberResultado(async (entrega) => {
      recebidas.set(entrega.referencia, entrega);
    });

    const cartoes = [
      ['tkt_final_0001', '4000000000000001', 'aprovado'],
      ['tkt_final_0002', '4000000000000002', 'recusado'],
      ['tkt_final_0009', '4000000000000009', 'recusado'],
    ] as const;
    const referencias = cartoes.map(([referencia]) => referencia);
    for (const [referencia, numeroCartao] of cartoes) {
      await app.gateway.solicitarAutorizacao({ referencia, numeroCartao });
    }

    // O prazo é a solicitação mais o atraso sorteado na faixa interna (2,2–4,0 s, dentro de 2–5 s).
    for (const tentativa of await atrasosSorteados(db, referencias)) {
      expect(tentativa.delay_ms).toBeGreaterThanOrEqual(FAIXA_RAPIDA_MS[0]);
      expect(tentativa.delay_ms).toBeLessThanOrEqual(FAIXA_RAPIDA_MS[1]);
      expect(tentativa.prazo_ms).toBeCloseTo(tentativa.delay_ms, 3);
    }

    // 1 ms antes de a primeira solicitação completar 2 s: nenhum resultado.
    expect(await varrerEm(app, await instanteAposSolicitacao(db, referencias, 'primeira', 1999))).toEqual(NADA);
    expect(recebidas.size).toBe(0);

    // Quando a última completa 5 s: as três foram entregues, uma vez, com o resultado da tabela.
    expect(await varrerEm(app, await instanteAposSolicitacao(db, referencias, 'ultima', 5000))).toEqual({
      entregues: 3,
      falhas: 0,
    });
    expect(await estado(db, referencias)).toEqual(
      cartoes.map(([reference, , result]) => ({ reference, result, entregue: true, delivery_attempts: 1 })),
    );
    for (const [referencia, , resultado] of cartoes) {
      expect(recebidas.get(referencia)?.resultado).toBe(resultado);
    }
  });

  it('F03-CA03 F03-CA04 relógio controlado: com a configuração padrão, os cartões lentos não têm resultado aos 29 s, nem antes do prazo, e são entregues entre 30 e 40 s', async () => {
    const { app, db } = await createTestApp({ config: SEM_VARIAVEIS_DE_GATEWAY });
    expect(app.gateway.escala).toBe(1);
    app.gateway.aoReceberResultado(async () => {});

    const referencias = ['tkt_final_0003', 'tkt_final_0004'];
    await app.gateway.solicitarAutorizacao({ referencia: 'tkt_final_0003', numeroCartao: '4000000000000003' });
    await app.gateway.solicitarAutorizacao({ referencia: 'tkt_final_0004', numeroCartao: '4000000000000004' });

    // Atraso sorteado na faixa interna (30,5–38,5 s, dentro de 30–40 s).
    for (const tentativa of await atrasosSorteados(db, referencias)) {
      expect(tentativa.delay_ms).toBeGreaterThanOrEqual(FAIXA_LENTA_MS[0]);
      expect(tentativa.delay_ms).toBeLessThanOrEqual(FAIXA_LENTA_MS[1]);
    }

    // Aos 29 s (e 1 ms antes dos 30 s) da primeira solicitação: nenhum resultado.
    expect(await varrerEm(app, await instanteAposSolicitacao(db, referencias, 'primeira', 29_000))).toEqual(NADA);
    expect(await varrerEm(app, await instanteAposSolicitacao(db, referencias, 'primeira', 29_999))).toEqual(NADA);

    // 1 ms antes do prazo mais cedo: ainda nada (a entrega nunca antecipa o prazo sorteado).
    const antesDosPrazos = await Promise.all(
      referencias.map((referencia) => instanteDaTentativa(db, referencia, 'due_at', -1)),
    );
    const antesDoPrimeiroPrazo = new Date(Math.min(...antesDosPrazos.map((instante) => instante.getTime())));
    expect(await varrerEm(app, antesDoPrimeiroPrazo)).toEqual(NADA);
    expect((await estado(db, referencias)).map((tentativa) => tentativa.entregue)).toEqual([false, false]);

    // Quando a última completa 40 s: as duas foram entregues com o resultado da tabela.
    expect(await varrerEm(app, await instanteAposSolicitacao(db, referencias, 'ultima', 40_000))).toEqual({
      entregues: 2,
      falhas: 0,
    });
    expect(await estado(db, referencias)).toEqual([
      { reference: 'tkt_final_0003', result: 'aprovado', entregue: true, delivery_attempts: 1 },
      { reference: 'tkt_final_0004', result: 'recusado', entregue: true, delivery_attempts: 1 },
    ]);
  });

  it('F03-CA01 F03-CA02 CF02 tempo real: com a configuração padrão, o worker da aplicação entrega sozinho entre 2 e 5 s (atraso fixado em 2,2 s)', async () => {
    // Worker real do processo da aplicação (backgroundJobs: inicia no onReady, intervalo padrão de 200 ms).
    const { app, db, config } = await createTestApp({ backgroundJobs: true, config: SEM_VARIAVEIS_DE_GATEWAY });
    expect(config.gateway).toEqual({ mode: 'simulado', delayScale: 1 });
    expect(app.gateway.modo).toBe('simulado');
    const recebidas = new Map<string, EntregaResultado>();
    app.gateway.aoReceberResultado(async (entrega) => {
      recebidas.set(entrega.referencia, entrega);
    });

    const cartoes = [
      ['tkt_real_0001', '4000000000000001', 'aprovado'],
      ['tkt_real_0002', '4000000000000002', 'recusado'],
    ] as const;
    const referencias = cartoes.map(([referencia]) => referencia);
    const ids: string[] = [];
    for (const [referencia, numeroCartao] of cartoes) {
      ids.push((await app.gateway.solicitarAutorizacao({ referencia, numeroCartao })).tentativaId);
    }
    // Com o worker ainda parado: o atraso vai para o início da faixa rápida.
    await fixarAtraso(db, referencias, FAIXA_RAPIDA_MS[0]);
    await app.ready();

    for (const id of ids) await aguardarEntrega(db, id, { timeoutMs: 15_000 });
    const { rows } = await db.query<{ reference: string; result: string; segundos: number; delivery_attempts: number }>(
      `SELECT reference, result, EXTRACT(EPOCH FROM delivered_at - requested_at)::float8 AS segundos, delivery_attempts
         FROM payment_attempts WHERE reference = ANY($1::text[]) ORDER BY reference`,
      [referencias],
    );
    expect(rows.map((r) => [r.reference, r.result, r.delivery_attempts])).toEqual(
      cartoes.map(([referencia, , resultado]) => [referencia, resultado, 1]),
    );
    for (const row of rows) {
      // Nunca antes do prazo (2,2 s); o teto do brief (5 s) fica 2,8 s acima do prazo.
      expect(row.segundos).toBeGreaterThanOrEqual(FAIXA_RAPIDA_MS[0] / 1000);
      expect(row.segundos).toBeLessThanOrEqual(5.0);
      expect(recebidas.get(row.reference)?.resultado).toBe(row.result);
    }
  });
});
