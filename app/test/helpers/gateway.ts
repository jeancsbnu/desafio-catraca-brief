// Auxiliares do gateway para os testes (F03 e consumidoras, como a compra da F05): vencer
// tentativas sem esperar os tempos reais, disparar uma varredura e aguardar uma entrega.
import type { FastifyInstance } from 'fastify';
import type { Queryable } from '../../src/db/pool.js';
import type { ResultadoVarredura, TentativaPagamento } from '../../src/features/gateway/public.js';
import { buscarTentativa, paraTentativaPagamento } from '../../src/features/gateway/repositorio.js';

/**
 * Torna vencidas agora as tentativas pendentes (todas ou só as das referências dadas):
 * delay_ms = 0 e due_at = next_delivery_at = requested_at. Devolve quantas mudaram.
 */
export async function vencerTentativas(db: Queryable, opcoes: { referencias?: readonly string[] } = {}): Promise<number> {
  const { rowCount } = await db.query(
    `UPDATE payment_attempts
        SET delay_ms = 0, due_at = requested_at, next_delivery_at = requested_at, updated_at = clock_timestamp()
      WHERE delivered_at IS NULL
        AND ($1::text[] IS NULL OR reference = ANY($1::text[]))`,
    [opcoes.referencias ?? null],
  );
  return rowCount ?? 0;
}

/** Uma varredura completa do gateway da aplicação (o que o worker faz a cada 200 ms). */
export function entregarVencidas(app: FastifyInstance): Promise<ResultadoVarredura> {
  return app.gateway.processarVencidas();
}

// ---------------------------------------------------------------------------------------------
// Tempos sem depender do relógio real (ver "Testes de tempo" no AGENTS.md).
//
// Relógio controlado: a varredura recebe o instante em que "acontece" (processarVencidas com
// `agora`), calculado a partir dos carimbos gravados pelo próprio banco. As faixas do brief (2–5 s,
// 30–40 s, pendente aos 29 s) ficam verificadas na escala 1, sem esperar e sem comparar o timer do
// Node com o relógio do banco.
//
// Atraso fixo: os testes de tempo real (worker de verdade) fixam o atraso no início da faixa
// rápida, para que a folga até o teto do brief seja de segundos, e não de milissegundos.
// ---------------------------------------------------------------------------------------------

/**
 * Fixa o atraso das tentativas pendentes das referências dadas: delay_ms = atrasoMs e
 * due_at = next_delivery_at = requested_at + atrasoMs. Falha se alguma não estiver pendente.
 * Chame com o worker parado (sem corrida com uma entrega).
 */
export async function fixarAtraso(db: Queryable, referencias: readonly string[], atrasoMs: number): Promise<void> {
  const { rowCount } = await db.query(
    `UPDATE payment_attempts
        SET delay_ms = $2::integer,
            due_at = requested_at + $2::integer * interval '1 millisecond',
            next_delivery_at = requested_at + $2::integer * interval '1 millisecond',
            updated_at = clock_timestamp()
      WHERE delivered_at IS NULL AND reference = ANY($1::text[])`,
    [referencias, atrasoMs],
  );
  if (rowCount !== referencias.length) {
    throw new Error(`fixarAtraso: ${rowCount ?? 0} de ${referencias.length} tentativas pendentes`);
  }
}

/**
 * Relógio controlado: o instante `deslocamentoMs` depois da solicitação mais antiga (`primeira`)
 * ou da mais recente (`ultima`) entre as tentativas das referências, no relógio do banco.
 * `primeira` serve para "ainda pendente aos X s" (nenhuma tentativa tem X s ainda); `ultima`, para
 * "entregue até Y s" (todas já têm Y s).
 */
export async function instanteAposSolicitacao(
  db: Queryable,
  referencias: readonly string[],
  base: 'primeira' | 'ultima',
  deslocamentoMs: number,
): Promise<Date> {
  const { rows } = await db.query<{ t: Date | null }>(
    `SELECT (CASE WHEN $2 = 'ultima' THEN max(requested_at) ELSE min(requested_at) END)
              + $3::integer * interval '1 millisecond' AS t
       FROM payment_attempts WHERE reference = ANY($1::text[])`,
    [referencias, base, deslocamentoMs],
  );
  const t = rows[0]?.t;
  if (t === null || t === undefined) throw new Error('instanteAposSolicitacao: nenhuma tentativa');
  return t;
}

/**
 * Relógio controlado: o prazo (due_at) ou a próxima entrega (next_delivery_at) da tentativa da
 * referência, mais `deslocamentoMs` (−1 ms: o instante logo antes; +1 ms: logo depois).
 */
export async function instanteDaTentativa(
  db: Queryable,
  referencia: string,
  coluna: 'due_at' | 'next_delivery_at',
  deslocamentoMs: number,
): Promise<Date> {
  const { rows } = await db.query<{ t: Date }>(
    `SELECT ${coluna === 'due_at' ? 'due_at' : 'next_delivery_at'} + $2::integer * interval '1 millisecond' AS t
       FROM payment_attempts WHERE reference = $1`,
    [referencia, deslocamentoMs],
  );
  const t = rows[0]?.t;
  if (t === undefined) throw new Error(`instanteDaTentativa: tentativa de ${referencia} não existe`);
  return t;
}

/** Relógio controlado: uma varredura completa como se acontecesse no instante dado. */
export function varrerEm(app: FastifyInstance, agora: Date): Promise<ResultadoVarredura> {
  return app.gateway.processarVencidas({ agora });
}

/** Atraso sorteado (delay_ms) e o prazo menos a solicitação, em ms, das tentativas das referências. */
export async function atrasosSorteados(
  db: Queryable,
  referencias: readonly string[],
): Promise<{ reference: string; delay_ms: number; prazo_ms: number }[]> {
  const { rows } = await db.query<{ reference: string; delay_ms: number; prazo_ms: number }>(
    `SELECT reference, delay_ms, (EXTRACT(EPOCH FROM due_at - requested_at) * 1000)::float8 AS prazo_ms
       FROM payment_attempts WHERE reference = ANY($1::text[]) ORDER BY array_position($1::text[], reference)`,
    [referencias],
  );
  return rows;
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** Espera delivered_at da tentativa (consulta a cada 20 ms) e devolve a tentativa entregue. */
export async function aguardarEntrega(
  db: Queryable,
  tentativaId: string,
  opcoes: { timeoutMs?: number } = {},
): Promise<TentativaPagamento> {
  const timeoutMs = opcoes.timeoutMs ?? 2000;
  const limite = Date.now() + timeoutMs;
  for (;;) {
    const linha = await buscarTentativa(db, tentativaId);
    if (linha === null) throw new Error(`aguardarEntrega: tentativa ${tentativaId} não existe`);
    if (linha.delivered_at !== null) return paraTentativaPagamento(linha);
    if (Date.now() >= limite) {
      throw new Error(
        `aguardarEntrega: tentativa ${tentativaId} não foi entregue em ${timeoutMs} ms ` +
          `(tentativas de entrega: ${linha.delivery_attempts}, último erro: ${linha.last_error ?? 'nenhum'})`,
      );
    }
    await sleep(20);
  }
}
