# Catraca

Venda de ingressos para eventos pequenos: o organizador cria e publica eventos, o participante compra pela vitrine, parceiros vendem pela API e a entrada é controlada por check-in. O produto é construído do zero por agentes, feature a feature, em waves, e cada feature só é dada como pronta quando um avaliador independente aprova o contrato dela.

> **Reenvio depois da revisão (2026-12-06).** A primeira entrega voltou porque `npm run gates` falhava de forma intermitente em testes de tempo. A correção está no commit `1892a97`. Ao rodar de novo o Fluxo do avaliador no WSL, apareceu um `500` intermitente na rajada do passo 15, corrigido no commit `6f9f629`. Depois, a partir de clone limpo do GitHub, `npm run gates` passou 5 vezes seguidas e o Fluxo do avaliador passou nos 17 passos. Por fim, foi simulada uma máquina de avaliador lenta, com CPU limitada nos containers:
>
> - os últimos tetos de tempo em milissegundos dos testes passaram para segundos (`554e974`);
> - os gates passaram 3 vezes com a máquina carregada;
> - o Fluxo do avaliador passou de novo nos 17 passos.
>
> Na última verificação, a máquina do avaliador partiu do zero: Docker vazio, sem nenhuma imagem nem cache. O Fluxo do avaliador passou nos 17 passos a partir de clone do GitHub, e a primeira subida, com tudo baixado, levou cerca de 5 minutos.
>
> Detalhes em [Commits das evidências finais](#mapa-dos-artefatos) e em [Decisões](#decisões).

## Como rodar

**Pré-requisitos:** Docker com Compose v2 ou mais novo, comando `docker compose` (Docker Engine ou Docker Desktop), Git e Node.js LTS (20 ou mais novo). Mais nada: o banco, a aplicação e os testes rodam em containers, e não há `npm install` na raiz.

```bash
git clone https://github.com/jeancsbnu/desafio-catraca-brief.git
cd desafio-catraca-brief
npm run up      # constrói, sobe banco + aplicação, roda migrations e seed e espera ficar saudável
npm run gates   # lint, typecheck e testes automatizados em container (pode rodar com o produto no ar)
npm run down    # derruba containers e rede; o volume do banco é preservado
```

- `npm run up` termina com código 0 quando `GET /health` responde `200 {"status":"ok"}` e imprime os endereços. Em falha (porta ocupada, Docker parado, erro de migration ou seed), termina com código diferente de 0 e mostra o motivo — no caso da aplicação, as últimas linhas do log dela.
- `npm run gates` roda num projeto do Compose separado (`catraca-gates`), com banco próprio em memória e sem portas no host, e imprime o resumo (`[gates] lint`, `typecheck`, `testes` com a quantidade executada e `resultado`). Termina com 0 só se tudo passar. Para rodar só parte dos testes: `npm run gates -- test/f01` ou `npm run gates -- -t "F01-CA03"`.
- `npm run down` pode rodar sem nada no ar (termina com 0). Subir de novo reaproveita o volume: as migrations já aplicadas são puladas e a seed roda outra vez sem duplicar contas. Para apagar os dados: `npm run down` e `docker volume rm catraca_db-data`.
- **Porta e nome do projeto:** padrão `3000` e `catraca`. Para mudar (por exemplo, em worktrees paralelas), use as variáveis `CATRACA_PORT` e `COMPOSE_PROJECT_NAME` no shell ou num arquivo `.env` local (modelo em `.env.example`): `CATRACA_PORT=3001 npm run up`.

## Endereços

| | Endereço |
|---|---|
| Produto (`$WEB`) | `http://localhost:3000` |
| API de parceiros (`$API`) | `http://localhost:3000` |
| Saúde | `http://localhost:3000/health` |
| Área do organizador | `http://localhost:3000/organizador` (`$WEB/organizador`; organizadores da seed) |
| Vitrine, página do evento e Meus ingressos | `http://localhost:3000/`, `http://localhost:3000/eventos/{id}`, `http://localhost:3000/meus-ingressos` (participante) |

`$WEB` e `$API` são o mesmo servidor. API de parceiros (todas com o cabeçalho `X-Api-Key`): `GET $API/api/partner/events`, `POST $API/api/partner/events/{eventId}/purchases` e `GET $API/api/partner/tickets/{ticketId}`. Exemplo: `curl -s -H "X-Api-Key: $KEY" "$API/api/partner/events"`.

## Credenciais

Contas criadas pela seed em toda subida (sempre com estes dados, sem duplicar):

| Conta | E-mail | Senha | Papel |
|---|---|---|---|
| Organizador A | `organizador.a@catraca.test` | `catraca123` | organizador |
| Organizador B | `organizador.b@catraca.test` | `catraca123` | organizador |
| Participante | `participante@catraca.test` | `catraca123` | participante |

Entrar em `$WEB/entrar`; novas contas de participante em `$WEB/cadastro`, com senha de pelo menos 8 caracteres (organizador não se cadastra). No formulário de evento, a data de início vai como `DD/MM/AAAA HH:MM` (horário de Brasília) e o preço em reais, como `100,00`.

**Chave de parceiro:** `parceiro-catraca-dev`, enviada no cabeçalho `X-Api-Key`. Pode ser trocada pela variável `PARTNER_API_KEY`.

O modo padrão usa o gateway de pagamento **simulado**, sem nenhuma chave de pagamento real.

## Mapa dos artefatos

| Artefato | Onde |
|---|---|
| Brief do produto (regras R01–R13, mensagens, API, gateway, Fluxo do avaliador) | [`docs/brief.md`](docs/brief.md) |
| PRD (features, dependências, waves, critérios de aceite) | [`docs/PRD.md`](docs/PRD.md) |
| Pasta de cada feature: spec, plano, contrato e relatórios de avaliação | `docs/features/<ID>-<nome>/` (`spec.md`, `plan.md`, `contract.md`, `reports/`) — uma linha por feature na tabela abaixo |
| Arquivo de estado do projeto | [`docs/state.json`](docs/state.json) |
| Verificação final: Fluxo do avaliador (passos 1–17) na `main` a partir de clone limpo, inclusive em máquina lenta (CPU limitada) e em máquina limpa (Docker vazio), `npm run gates` repetido, inclusive com a máquina carregada, e passe da interface em navegador real (Chromium/Playwright) com screenshots | [`docs/verificacao-final/`](docs/verificacao-final/) (screenshots em [`docs/verificacao-final/navegador/`](docs/verificacao-final/navegador/)) |
| Porta de entrada dos agentes (comandos, regras, convenções) | [`AGENTS.md`](AGENTS.md) (o [`CLAUDE.md`](CLAUDE.md) aponta para ele) |
| Plano de execução do orquestrador | [`docs/plano-de-execucao.md`](docs/plano-de-execucao.md) |
| Skills dos agentes (PRD, spec, implementação, avaliação) | [`.claude/skills/`](.claude/skills/) |
| Aplicação (código, migrations, testes, Dockerfile) | [`app/`](app/) |
| Ambientes do Compose e comandos do host | [`compose.yaml`](compose.yaml), [`compose.gates.yaml`](compose.gates.yaml), [`scripts/`](scripts/) |

**Commits das evidências finais:**

- **Primeira entrega:** três relatórios de [`docs/verificacao-final/`](docs/verificacao-final/) avaliaram a `main` nos commits `890e434` (Fluxo do avaliador), `05d3978` (medição fina do passo 5) e `ef42693` (passe no navegador).
- **Depois da revisão do desafio:** o avaliador viu `npm run gates` falhar em testes de tempo. A correção é o commit `1892a97` (ver "Testes de tempo estáveis" em Decisões).
- **Fluxo do avaliador em `1892a97`, clone limpo do GitHub no WSL:** passaram 16 dos 17 passos. No passo 15, uma das 8 rajadas respondeu 5 × `202`, 24 × `409` e 1 × `500`. Relatório reprovado: [`2026-12-06-150742-fluxo-do-avaliador.md`](docs/verificacao-final/2026-12-06-150742-fluxo-do-avaliador.md). A correção é o commit `6f9f629` (ver "Rajada no mesmo evento sem `500`" em Decisões).
- **Fluxo do avaliador em `6f9f629`, clone local do mesmo commit, antes do envio:** passaram os 17 passos, e as 10 rajadas deram 5 × `202` e 25 × `409`. Relatório aprovado: [`2026-12-06-155426-fluxo-do-avaliador.md`](docs/verificacao-final/2026-12-06-155426-fluxo-do-avaliador.md).
- **Verificação em `994d628`, clone limpo do GitHub:**
  - **Fluxo do avaliador:** passaram os 17 passos. As 10 rajadas deram 5 × `202` e 25 × `409`, e as três rotas da API foram conferidas contra o brief (campos, status e códigos de erro). Relatório aprovado: [`2026-12-06-164745-fluxo-do-avaliador.md`](docs/verificacao-final/2026-12-06-164745-fluxo-do-avaliador.md).
  - **Gates:** `npm run gates` passou 5 vezes seguidas (455 testes, 0 falhas em cada rodada): [`2026-12-06-170913-gates-5-rodadas.md`](docs/verificacao-final/2026-12-06-170913-gates-5-rodadas.md).
- **Verificação em máquina lenta, commit `bc6c3ad`, clone limpo:**
  - **Revisão:** uma revisão independente com Sonnet, focada na máquina do avaliador, não achou nada bloqueante. Apontou:
    - três tetos de tempo dos testes ainda em milissegundos, que passaram para segundos (`554e974`; F03 D14 e F05 D12);
    - uma informação que faltava no README: senha mínima do cadastro e formatos do formulário de evento.
  - **Gates:** `npm run gates` passou 3 vezes com o container dos testes limitado a 1 CPU e o banco a 0,5 CPU, enquanto 4 processos ocupavam as 4 CPUs (carga média acima de 7). Passou também 3 vezes, só com CPU limitada, no commit anterior. Evidência: [`2026-12-06-173943-gates-maquina-lenta.md`](docs/verificacao-final/2026-12-06-173943-gates-maquina-lenta.md).
  - **Fluxo do avaliador:** com a aplicação limitada a 1 CPU e o banco a 0,5 CPU nos passos 2 a 16, passaram os 17 passos. As 10 rajadas deram 5 × `202` e 25 × `409`. A compra pela vitrine do passo 5 confirmou em 3,77 s (limite de 5 s). Relatório aprovado: [`2026-12-06-181058-fluxo-do-avaliador-maquina-lenta.md`](docs/verificacao-final/2026-12-06-181058-fluxo-do-avaliador-maquina-lenta.md).
- **Verificação final em máquina limpa, commit `9b34839`, clone do GitHub:**
  - **Ambiente:** uma máquina de avaliador do zero, em Docker-in-Docker, com daemon próprio. Antes da primeira subida tinha 0 imagens, 0 containers, 0 volumes e 0 cache de build. Roda Alpine 3.24, Docker 29.10, Compose v5.8 e Node 24 LTS.
  - **Fluxo do avaliador:** a primeira subida, que baixou as imagens base e os pacotes npm, terminou com código 0 em 310 s. Passaram os 17 passos, sem nenhuma verificação repetida:
    - as 10 rajadas deram 5 × `202` e 25 × `409`;
    - a compra pela vitrine do passo 5 confirmou em 4,10 s (limite de 5 s);
    - `npm run gates` passou com 455 testes.

    Relatório aprovado: [`2026-12-07-210900-fluxo-do-avaliador-maquina-limpa.md`](docs/verificacao-final/2026-12-07-210900-fluxo-do-avaliador-maquina-limpa.md). Registrado também em `verificacao_final` no [`docs/state.json`](docs/state.json).

Depois de `6f9f629`, o produto, os scripts e o Compose não mudaram. Só mudaram testes (`554e974`) e documentação. Para conferir, este comando não lista nenhum arquivo:

```sh
git diff --stat 6f9f629 main -- app scripts compose.yaml compose.gates.yaml package.json .env.example ':(exclude)app/test'
```

**Features** (todas `concluida` no [`docs/state.json`](docs/state.json); o relatório listado é o mais recente, e o veredito dele é APROVADO):

| Feature | Wave | Spec · plano · contrato | Relatório mais recente | PR |
|---|---|---|---|---|
| F01 — Fundação e harness | 1 | [spec](docs/features/F01-fundacao-e-harness/spec.md) · [plano](docs/features/F01-fundacao-e-harness/plan.md) · [contrato](docs/features/F01-fundacao-e-harness/contract.md) | [2026-11-25-231500](docs/features/F01-fundacao-e-harness/reports/2026-11-25-231500.md) | [#1](https://github.com/jeancsbnu/desafio-catraca-brief/pull/1) |
| F02 — Contas e acesso | 2 | [spec](docs/features/F02-contas-e-acesso/spec.md) · [plano](docs/features/F02-contas-e-acesso/plan.md) · [contrato](docs/features/F02-contas-e-acesso/contract.md) | [2026-11-26-000324](docs/features/F02-contas-e-acesso/reports/2026-11-26-000324.md) | [#2](https://github.com/jeancsbnu/desafio-catraca-brief/pull/2) |
| F03 — Gateway de pagamento simulado | 2 | [spec](docs/features/F03-gateway-de-pagamento-simulado/spec.md) · [plano](docs/features/F03-gateway-de-pagamento-simulado/plan.md) · [contrato](docs/features/F03-gateway-de-pagamento-simulado/contract.md) | [2026-11-26-000133](docs/features/F03-gateway-de-pagamento-simulado/reports/2026-11-26-000133.md) | [#3](https://github.com/jeancsbnu/desafio-catraca-brief/pull/3) |
| F04 — Gestão de eventos | 3 | [spec](docs/features/F04-gestao-de-eventos/spec.md) · [plano](docs/features/F04-gestao-de-eventos/plan.md) · [contrato](docs/features/F04-gestao-de-eventos/contract.md) | [2026-11-26-055041](docs/features/F04-gestao-de-eventos/reports/2026-11-26-055041.md) | [#4](https://github.com/jeancsbnu/desafio-catraca-brief/pull/4) |
| F05 — Compra e ciclo do ingresso | 4 | [spec](docs/features/F05-compra-e-ciclo-do-ingresso/spec.md) · [plano](docs/features/F05-compra-e-ciclo-do-ingresso/plan.md) · [contrato](docs/features/F05-compra-e-ciclo-do-ingresso/contract.md) | [2026-11-26-065300](docs/features/F05-compra-e-ciclo-do-ingresso/reports/2026-11-26-065300.md) | [#5](https://github.com/jeancsbnu/desafio-catraca-brief/pull/5) |
| F06 — Vitrine e Meus ingressos | 5 | [spec](docs/features/F06-vitrine-e-meus-ingressos/spec.md) · [plano](docs/features/F06-vitrine-e-meus-ingressos/plan.md) · [contrato](docs/features/F06-vitrine-e-meus-ingressos/contract.md) | [2026-11-26-074553](docs/features/F06-vitrine-e-meus-ingressos/reports/2026-11-26-074553.md) | [#6](https://github.com/jeancsbnu/desafio-catraca-brief/pull/6) |
| F07 — API de parceiros | 5 | [spec](docs/features/F07-api-de-parceiros/spec.md) · [plano](docs/features/F07-api-de-parceiros/plan.md) · [contrato](docs/features/F07-api-de-parceiros/contract.md) | [2026-11-26-075500](docs/features/F07-api-de-parceiros/reports/2026-11-26-075500.md) | [#7](https://github.com/jeancsbnu/desafio-catraca-brief/pull/7) |
| F08 — Check-in | 5 | [spec](docs/features/F08-check-in/spec.md) · [plano](docs/features/F08-check-in/plan.md) · [contrato](docs/features/F08-check-in/contract.md) | [2026-11-26-080134](docs/features/F08-check-in/reports/2026-11-26-080134.md) | [#8](https://github.com/jeancsbnu/desafio-catraca-brief/pull/8) |
| F09 — Painel do evento | 6 | [spec](docs/features/F09-painel-do-evento/spec.md) · [plano](docs/features/F09-painel-do-evento/plan.md) · [contrato](docs/features/F09-painel-do-evento/contract.md) | [2026-11-26-085100](docs/features/F09-painel-do-evento/reports/2026-11-26-085100.md) | [#9](https://github.com/jeancsbnu/desafio-catraca-brief/pull/9) |

**PRs das waves paralelas** (cada feature na sua branch e worktree, implementadas ao mesmo tempo e integradas à `main` por PR; o primeiro commit de cada PR é anterior ao último commit dos outros da mesma wave):

| Wave | Feature | PR |
|---|---|---|
| 2 | F02 — Contas e acesso | [#2](https://github.com/jeancsbnu/desafio-catraca-brief/pull/2) |
| 2 | F03 — Gateway de pagamento simulado | [#3](https://github.com/jeancsbnu/desafio-catraca-brief/pull/3) |
| 5 | F06 — Vitrine e Meus ingressos | [#6](https://github.com/jeancsbnu/desafio-catraca-brief/pull/6) |
| 5 | F07 — API de parceiros | [#7](https://github.com/jeancsbnu/desafio-catraca-brief/pull/7) |
| 5 | F08 — Check-in | [#8](https://github.com/jeancsbnu/desafio-catraca-brief/pull/8) |

As features sequenciais também entraram por PR: F01 [#1](https://github.com/jeancsbnu/desafio-catraca-brief/pull/1), F04 [#4](https://github.com/jeancsbnu/desafio-catraca-brief/pull/4), F05 [#5](https://github.com/jeancsbnu/desafio-catraca-brief/pull/5) e F09 [#9](https://github.com/jeancsbnu/desafio-catraca-brief/pull/9).

## Decisões

- **Stack:** Node.js 24 LTS + TypeScript (ESM, `strict`), Fastify 5, HTML renderizado no servidor com um helper de template tipado que escapa tudo por padrão (sem framework de front), PostgreSQL 16 com o driver `pg` e SQL explícito, Vitest. Por quê: um único runtime (o mesmo do host dos comandos), poucas dependências, transações e travas do PostgreSQL à mão para as regras de concorrência, e páginas simples que o avaliador lê com `curl`. Senhas com `scrypt` do `node:crypto` (sem dependência nativa).
- **Harness:** tudo roda em containers; o host só precisa de Docker, Git e Node.js. `npm run up` usa `docker compose up --build --wait` e a aplicação aplica migrations (SQL com timestamp, tabela de controle, trava consultiva) e a seed idempotente antes de escutar; o healthcheck da imagem consulta `/health`, que confere o banco. Os gates rodam numa imagem própria, num projeto Compose separado com banco em memória, por isso não interferem no ambiente no ar nem em outras worktrees.
- **Configuração:** variáveis de ambiente com padrão (nenhuma obrigatória, sem `.env`); fuso `America/Sao_Paulo` no container, em cada conexão com o banco e nos formatadores; dinheiro sempre em centavos.
- **R07 sob concorrência:** toda compra (vitrine e API passam pelo mesmo serviço, `app.tickets.purchase`) roda numa transação READ COMMITTED que primeiro trava a linha do evento (`SELECT … FOR UPDATE`, a mesma trava da edição de lotação e do cancelamento da F04), depois confere se o evento está publicado, conta os ingressos `pending` + `confirmed` do evento, compara com a lotação e, só então, insere o ingresso `pending` (com o preço da linha travada) e registra a tentativa de pagamento — tudo no mesmo commit. Duas compras do mesmo evento nunca estão ao mesmo tempo entre a trava e o commit: a segunda espera (milissegundos) e, ao obter a trava, conta com uma instrução nova, que já enxerga o ingresso que a primeira acabou de confirmar; por isso as vagas ocupadas nunca passam da lotação. Compras de eventos diferentes travam linhas diferentes e não se esperam; leituras de vagas para exibição não travam nada. Não há contador de vagas: a fonte da verdade são os próprios ingressos (índice `(event_id, status)`), e a recusa do gateway ou o cancelamento só liberam vaga, sem ajuste. A trava desiste depois de 5 s (`lock_timeout`), e qualquer falha (inclusive ao gravar a tentativa de pagamento) desfaz a compra inteira. Como foi provado: rajadas de 30 compras simultâneas, cada uma numa conexão própria, num evento de lotação 5 dão sempre 5 criadas e 25 `sold_out`, repetidas em eventos novos nos testes (`app/test/f05/concorrencia.test.ts`: rajadas repetidas, com amostragem das ocupadas durante a rajada, vitrine + API misturadas, três eventos ao mesmo tempo, corrida com redução de lotação e com cancelamento) e no contrato (`catraca compra:simular --paralelas 30` em 3 eventos novos, com monitor das ocupadas no banco).
- **Resposta assíncrona do gateway:** a solicitação de pagamento grava uma tentativa (`payment_attempts`, só com os 4 últimos dígitos do cartão) com o resultado sorteado pelo final do cartão e um prazo absoluto no relógio do banco (`due_at = requested_at + atraso`, com `clock_timestamp()`), e responde na hora. Um worker no processo da aplicação varre o banco a cada 200 ms com `SELECT … FOR UPDATE SKIP LOCKED` e entrega cada tentativa vencida ao tratador registrado dentro da mesma transação que grava `delivered_at`: efeito e marca são confirmados juntos, exatamente uma vez, mesmo com mais de um worker; se o tratador falha, tudo é desfeito e a tentativa volta com espera crescente (0,2 s até 5 s). Como o estado está no banco, um reinício não perde nada: a primeira varredura roda ao subir e entrega o que venceu com a aplicação parada; o resto sai no prazo original. O atraso é sorteado em faixas internas mais estreitas que as do brief (2,2–4,0 s e 30,5–38,5 s) para que, somadas a espera da varredura e a entrega, o efeito caia sempre entre 2 e 5 s ou entre 30 e 40 s, com folga para quem observa por consulta periódica. A escala de atraso (`GATEWAY_DELAY_SCALE`) só vale com `NODE_ENV=test`. Efeito nos ingressos (F05): a compra grava o ingresso `pending` e a tentativa na mesma transação e responde sem esperar; o tratador registrado pela F05 roda dentro da transação de entrega e faz `UPDATE … WHERE status = 'pending'` (aprovado → `confirmed`, recusado → `declined`, liberando a vaga). O cancelamento do evento muda, na própria transação do cancelamento, `confirmed` → `refunded` e `pending` → `cancelled`; uma resposta que chega depois encontra o ingresso fora de `pending`, não muda nada e fica registrada no log (`ingressos: resultado do gateway ignorado`). Um gatilho no banco (`tickets_guard_update`) recusa qualquer transição fora desse ciclo (por exemplo, `cancelled` ou `refunded` de volta a `confirmed`) e a mudança do valor pago.
- **Testes de tempo estáveis (correção depois da revisão do desafio):** na primeira entrega, `npm run gates` falhava de forma intermitente nos testes de tempo do gateway.
  - **O que acontecia:** com `GATEWAY_DELAY_SCALE=0.1`, a leitura "aos 2,9 s" e o teto de 4,0 s ficavam a 150 ms das faixas internas escaladas (3,05–3,85 s). Alguns testes também comparavam o `sleep` do Node com o relógio do banco. Qualquer atraso da máquina ou do Docker quebrava o teste, a cada vez num diferente.
  - **Relógio controlado:** agora as faixas do brief (2–5 s, 30–40 s, pendente aos 29 s) são verificadas na escala 1, com o sorteio real e sem esperar. A varredura do gateway aceita, só nos testes, o instante em que acontece (`processarVencidas({ agora })`), calculado a partir dos carimbos do banco.
  - **Tempo real com folga:** os testes que usam o worker de verdade fixam o atraso em 2,2 s antes de ele começar. Sobram 2,8 s até o teto de 5 s.
  - **Limites inferiores:** saem dos carimbos gravados no banco, nunca de uma observação feita num instante.
  - **Outras folgas:** as que eram de milissegundos passaram a ser de segundos. Numa revisão posterior, pensada para a máquina do avaliador, as três últimas também passaram (commit `554e974`):
    - a solicitação ao gateway, que tinha 200 ms;
    - a CLI sem worker, que tinha 3,5 s;
    - a amostragem da rajada, que tinha 20 ms.
  - **Máquina lenta:** os gates passaram 3 vezes com o container dos testes limitado a 1 CPU e o banco a meia CPU, enquanto outros processos ocupavam as 4 CPUs (carga média acima de 7).
  - **Produto:** o comportamento não mudou. No código, a única mudança é o parâmetro opcional `agora` de `processarVencidas` (e de `marcarEntregue`), usado só pelos testes; sem ele, a varredura usa o relógio do banco, como antes. A regra está em "Testes de tempo" no [`AGENTS.md`](AGENTS.md), e os desvios estão registrados nas specs (F03 D13 e D14, F05 D10 e D12, F06 D07, F07 D7).
- **Rajada no mesmo evento sem `500` (achado ao rodar de novo o Fluxo do avaliador no WSL):** uma das rajadas do passo 15 respondeu 5 × `202`, 24 × `409` e 1 × `500`.
  - **O que acontecia:** as compras do mesmo evento passam pela trava da linha em fila (R07). Toda transação que travou linhas espera o log ir para o disco no `COMMIT`, inclusive as 25 recusas. Num disco lento, a 30ª requisição esperou mais de 5 s por uma das 10 conexões do pool e recebeu `500`.
  - **Correção:** a compra recusada não grava nada e agora termina com `ROLLBACK`, que solta a trava sem esperar o disco (`commitIf` do `withTransaction`). A espera por conexão do pool passou de 5 s para 15 s.
  - **Medida:** no WSL, com disco e CPU ocupados de propósito, a pior de 8 rajadas caiu de 4,9 s para 1,9 s, sempre com 5 × `202` e 25 × `409`. Desvios: F01 D13 e F05 D11.
- **Check-in atômico:** a decisão de R10 é tomada com a linha do evento travada (`SELECT … FOR UPDATE`, a mesma trava do cancelamento) e a marcação é um `UPDATE` condicional (`confirmed` e sem check-in), então dois check-ins simultâneos liberam uma vez só e um evento cancelado nunca libera entrada.
- **Isolamento da avaliação:** cada feature tem um contrato (`contract.md`) congelado antes da implementação; quem implementa não avalia. O avaliador é um agente com contexto novo que roda o contrato inteiro num clone limpo do commit avaliado e grava um relatório imutável em `reports/` (um arquivo novo por avaliação). Só ele muda o estado da feature para `concluida` ou `reprovada`. Implementação e avaliação usaram **modelos diferentes**: os implementadores rodaram em Claude Opus 5.5 (coautor dos commits `feat`/`docs` de fase) e os avaliadores em Claude Sonnet 5.5 (`claude-sonnet-5-5`, registrado em cada relatório e coautor dos commits `eval`). Cada avaliador era um subagente novo que não recebia nenhuma mensagem do implementador — só o contrato, o PRD, o `AGENTS.md` e o README — e não podia ler spec, plano nem código para decidir vereditos. O implementador também roda o contrato antes de entregar (auto-checagem), mas isso nunca vale como aprovação. Contratos só mudaram antes da primeira avaliação e com registro na própria seção "Alterações do contrato" (uma vez: alteração A1 da F05, folga na medição "aos 29 s"). **Nenhum item de contrato foi reprovado:** as 9 features passaram na primeira avaliação, por isso há um relatório por feature. Os dois commits `fix` vieram depois da revisão do desafio, e não de um relatório de feature (ver "Commits das evidências finais"): `1892a97` (testes de tempo dos gates, sem feature própria) e `fix(F05)` `6f9f629` (a rajada do passo 15 deu um `500` em 8 rajadas na verificação final no WSL). O ciclo de correção por relatório estava pronto e não precisou rodar: a skill `implement-feature` tem um modo de correção que recebe o relatório reprovado, corrige na mesma branch e devolve a feature para uma nova avaliação, que grava outro arquivo em `reports/`. Falhas do ambiente durante uma avaliação não viraram reprovação: na F01 e na F03 o primeiro `npm run up` caiu no build da imagem Docker, e o avaliador repetiu o item e registrou as duas tentativas no relatório.
- **Sessão e acesso:** cookie `catraca_sessao` assinado (HMAC-SHA256), `HttpOnly`, `SameSite=Lax`, válido por 12 h, que leva só um token aleatório; a sessão fica na tabela `sessions` (hash do token), por isso `Sair` a encerra de verdade e ela sobrevive a reinícios. Toda a área `/organizador` é protegida por um hook global (visitante → `/entrar`, participante → `403`), e formulários vindos de outro site são recusados pela checagem de origem.
- **API de parceiros:** as três rotas do brief vivem num escopo próprio do Fastify sob `/api/partner`, cujo primeiro passo é conferir a chave `X-Api-Key` (SHA-256 + comparação em tempo constante), antes de ler o corpo, os parâmetros ou o banco: sem chave válida, qualquer caminho sob o prefixo responde `401`. O corpo é lido como texto e interpretado pelo handler, para que JSON malformado e `Content-Type` diferente de `application/json` também virem `422 invalid_request` (e não o `400`/`415` padrão do Fastify); a ordem `422 → 404 → 409` sai de validar o corpo antes de chamar o serviço, que decide evento antes de vaga. A compra é o mesmo serviço da vitrine (`app.tickets.purchase`, canal `api`, sem conta de participante), então lotação, painel, check-in e cancelamento valem igual; a API não guarda estado nem cache (`cache-control: no-store`) e não usa sessão.
- **Eventos e isolamento:** o evento é sempre carregado por id **e** dono na mesma consulta (evento de outro organizador = inexistente = `404` `Evento não encontrado`, sem nenhum dado), e toda mudança de lotação ou status (e, na F05, toda compra) trava a linha do evento (`SELECT … FOR UPDATE`) antes de ler as vagas ocupadas: a lotação nunca fica abaixo das vagas ocupadas e o cancelamento afeta os ingressos na mesma transação.
- **Painel (R12):** os seis números (`Confirmados`, `Pendentes`, `Check-ins`, `Vagas disponíveis`, `Receita`, `Estornados`) são calculados a cada abertura da página de gestão a partir dos próprios ingressos (F05), sem contador nem cache, numa única transação `REPEATABLE READ` somente leitura: evento e ingressos saem do mesmo instante do banco, então os números nunca se contradizem (vagas = lotação − pendentes − confirmados, 0 em evento cancelado) e a leitura não espera nem segura travas. Receita = soma do valor pago gravado em cada compra dos ingressos `confirmed` (estorno nunca é receita; mudança de preço não reescreve o passado); vitrine e API contam juntas. O painel é uma seção da página de gestão, que a F04 só entrega ao dono do evento, e não tem rota própria; cada número sai com `data-metrica` no HTML.

## Variáveis de ambiente

Todas opcionais (modelo comentado em [`.env.example`](.env.example)):

| Variável | Padrão | Uso |
|---|---|---|
| `CATRACA_PORT` | `3000` | Porta publicada no host (`npm run up`) |
| `COMPOSE_PROJECT_NAME` | `catraca` | Nome do projeto do Compose; os gates usam `<nome>-gates` |
| `PARTNER_API_KEY` | `parceiro-catraca-dev` | Chave da API de parceiros (`X-Api-Key`) |
| `SESSION_SECRET` | segredo de desenvolvimento | Assinatura das sessões (mínimo de 32 caracteres); trocá-lo encerra todas as sessões abertas |
| `LOG_LEVEL` | `info` | Nível do log JSON da aplicação |

O gateway roda sempre no modo `simulado`; a escala de atraso do gateway (`GATEWAY_DELAY_SCALE`) só é lida no ambiente de testes.

## Comandos de diagnóstico

Com o produto no ar (`npm run up`):

```bash
docker compose exec app catraca help      # lista os comandos
docker compose exec app catraca config    # configuração efetiva (segredos mascarados)
docker compose exec app catraca migrate   # aplica migrations pendentes (normalmente nenhuma)
docker compose exec app catraca seed      # garante as 3 contas da seed, sem duplicar
docker compose exec app catraca gateway:simular 4000000000000001   # simula um pagamento: resultado e tempo
docker compose exec app catraca compra:simular --evento <id> --cartao 4000000000000001 [--paralelas 30]   # compras simultâneas
docker compose exec app catraca ingresso:consultar <id ou código>   # ingresso, pagamento e vagas do evento
docker compose exec db psql -U catraca -d catraca   # banco
```

`compra:simular` cria 1 compra (ou N simultâneas com `--paralelas`, de 1 a 50) num evento pelo mesmo serviço de compra da vitrine e da API, cada uma numa conexão própria: por padrão pelo canal `api` com e-mails `simulacao-<i>@example.com` (`--email <e-mail>` fixa um), ou pelo canal `vitrine` com `--conta <e-mail de participante>`. Imprime uma linha por compra (`criada tkt_… código … status pending valor <centavos>` ou `recusada invalid_request|event_not_available|sold_out`, com a duração), o resumo e as vagas do evento; o cartão é repassado como digitado e nunca é impresso. `ingresso:consultar` aceita o id (`tkt_…`) ou o código (com espaços ou minúsculas) e mostra status, check-in, valor pago, canal, comprador, a tentativa de pagamento (o resultado só aparece depois da entrega) e as vagas do evento.

`gateway:simular` segue a tabela do gateway pelo final do cartão (`0001` aprovado e `0002` recusado em 2–5 s; `0003` aprovado e `0004` recusado em 30–40 s; qualquer outro final recusado em 2–5 s): imprime a solicitação na hora e, quando o worker da aplicação entrega o resultado, uma linha como `aprovado em 3,4 s` (tempo entre solicitação e entrega, no relógio do banco). Com `--sem-esperar`, imprime só a solicitação. O número completo do cartão nunca é gravado nem impresso.
