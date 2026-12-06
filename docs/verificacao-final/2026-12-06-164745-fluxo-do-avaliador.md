# Fluxo do avaliador, passos 1 a 17, na main a partir de clone limpo

- **Data:** 2026-12-06 (-03:00), das 16:47 às 17:08.
- **Commit avaliado:** `994d6287da1968c74ace6e41abb4526209872323` (branch `main`).
- **Origem do clone:** `git clone https://github.com/jeancsbnu/desafio-catraca-brief.git /tmp/catraca-fluxo-20261206164745` (GitHub, no WSL).
- **Ferramenta:** Claude Code, subagente novo, contexto vazio.
- **Modelo:** Sonnet 5.5 (`claude-sonnet-5-5`).
- **Ambiente:** WSL 2.6.3.0 (kernel 6.6.87.2), Ubuntu 26.04.1 LTS, Docker 29.1.5, Compose v5.0.1, Node v26.13.1, npm 11.20.0 (shell de login do WSL).
- **Método:** só README e brief. Interface exercitada por HTTP com `curl` e cookie jar, enviando os mesmos formulários das páginas. Esperas medidas com `/proc/uptime` (relógio monotônico) e polling de 0,25 s. Sem `.env`; nada alterado no código.

## Passos

| # | Veredito | Evidência |
|---|---|---|
| 1 | ✓ | `npm run up` terminou imprimindo `[up] Catraca no ar.`, `$WEB`/`$API` = `http://localhost:3000`; `GET /health` → `200 {"status":"ok"}`. Primeira subida (build frio da imagem) levou 9 min 3 s, de 16:48:03 a 16:57:06, mais que os "1 a 2 min" esperados. Outro projeto Docker (`desafio-arquitetura-era-ia-2`) subiu na máquina durante o build. O código de saída da primeira subida não foi capturado diretamente (o pipe mascarou o `$?`); o log terminou normal e o `up` seguinte saiu com 0. |
| 2 | ✓ | A criou E1 (lotação 2, R$ 100,00, 06/01/2027 20:00): `302 /organizador/eventos/evt_opqhynwwlr0bz5br?ok=criado`, Status Rascunho. Vitrine deslogada: "Nenhum evento à venda no momento." API: `[] HTTP 200`. |
| 3 | ✓ | Data de ontem (05/12/2026): `HTTP 422`, "A data de início precisa estar no futuro"; lista de A continuou só com E1. |
| 4 | ✓ | Publicar: `302 ?ok=publicado`. Vitrine mostra E1 (vagas 2, R$ 100,00). API: `[{"id":"evt_opqhynwwlr0bz5br","name":"E1 Jazz","startsAt":"2027-01-06T20:00:00-03:00","priceCents":10000,"availableSeats":2}]`. `$E1=evt_opqhynwwlr0bz5br`. |
| 5 | ✓ | Cadastro pela interface (`302 /`). Compra `4000000000000001`: `302 /meus-ingressos?ok=compra`. Primeira leitura aos 240 ms: `pendente`; `confirmado` aos **2,81 s**. C1 = `8AL0AQRH`. Linha: `E1 Jazz / 06/01/2027 20:00 / confirmado / 8AL0AQRH`. |
| 6 | ✓ | API com `...0004`: `202 {"ticketId":"tkt_rf85hwriqppxnli2","code":"1X2ZKC4D","status":"pending"}`. `$T2=tkt_rf85hwriqppxnli2`, C2 = `1X2ZKC4D`. Listagem: `availableSeats` 0. |
| 7 | ✓ | 90 ms após o passo 6: compra API `...0001` → `409 {"error":"sold_out"}`. Vitrine, participante do passo 5: página do evento e resposta à tentativa de compra exibem `Ingressos esgotados`; vitrine geral também. |
| 8 | ✓ | T2 `declined` observado aos **34,25 s**. Aos 45,23 s: `"status":"declined"` e `availableSeats` 1. T3 (`tkt_agsale1wi7vo1k6j`, `...0001`): `confirmed` em **4,03 s**. |
| 9 | ✓ | Lotação 1: `HTTP 422` "A lotação não pode ficar menor que as vagas ocupadas". Preço R$ 150,00 e lotação 3: `302 ?ok=atualizado`. T4 (`tkt_uhgzfv7vt5n7h53j`) `confirmed` em **3,38 s**. Painel: Confirmados 3, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita `R$ 350,00`, Estornados 0. |
| 10 | ✓ | Mensagens literais, idênticas ao brief: C1 `Entrada liberada`; C1 de novo `Ingresso já utilizado`; C2 `Ingresso não confirmado`; `ZZZZZZZZ` `Ingresso inválido para este evento`. Painel: Check-ins 1. Gestão: `/organizador/eventos/evt_opqhynwwlr0bz5br`. Obs.: meu script enviou cada código duas vezes (uma para ler o corpo, outra para o status HTTP); as mensagens listadas são as da primeira chamada de cada código, que seguem a ordem do fluxo. |
| 11 | ✓ | B: "Você ainda não tem eventos."; URL de E1 → `404` "Evento não encontrado", 0 ocorrências de nome, local, códigos, receita ou id no corpo. B criou e publicou E2 (`evt_iebhf5iys8r5n0ve`, lotação 1, R$ 20,00; id conferido na listagem da API) e comprou via API `...0001`: `202`, C3 = `LHYMVOE4`. Participante da seed: `403` "Acesso negado", 0 dados. Deslogado: `302 /entrar`, 0 dados. A: C3 no check-in de E1 → `Ingresso inválido para este evento`. |
| 12 | ✓ | E3 `evt_jkwd9tz4h0sry3xz` (lotação 5, R$ 50,00) criado, publicado, gestão aberta. T5 (`tkt_4q47lx32qmdqa4tp`, `...0003`) e T6 (`tkt_q57lvnixnlee8aaj`, `...0001`, C6 = `NNLPQZJU`) com `202`. T6 `confirmed` em **3,54 s**. Cancelamento (`GET /cancelar`, `POST confirmar=sim`) iniciado a 3,93 s da compra de T5: `302 ?ok=cancelado` (0,197 s). |
| 13 | ✓ | Vitrine: 0 ocorrências de E3 (página do evento `404`); listagem API sem E3. Compra API em E3: `404 {"error":"event_not_available"}`. T5 `cancelled` e T6 `refunded` em **0,22 s** (resolução do polling) após o início do cancelamento. Gestão de E3: só o formulário de check-in (sem edição, publicar nem cancelar); `POST /editar` direto → "Este evento foi cancelado e não pode mais ser alterado". |
| 14 | ✓ | Aos 45,01 s da compra de T5: T5 `cancelled`, T6 `refunded`. Check-in de C6 em E3: `Evento cancelado` (o campo continua disponível). Painel E3: Confirmados 0, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita `R$ 0,00`, Estornados 1. |
| 15 | ✓ | Comando `xargs` do brief, exato: E4 (`evt_6cxtzuifv8g4len3`) 5 × `202` + 25 × `409`; E5 (`evt_nr5qhcmc3cb9mfns`) 5 × `202` + 25 × `409`. Painel com Confirmados 5 e Vagas disponíveis 0 em 4,34 s e 4,42 s. Mais 8 rajadas em eventos novos, todas 5 × `202` + 25 × `409` (tabela abaixo). Nenhum código diferente de 202 e 409, então nenhum log de erro foi necessário. |
| 16 | ✓ | Ver "Conferência da API". Sem chave e com chave errada, as 3 rotas: `401 {"error":"unauthorized"}`. `cardNumber:"123"` → `422 {"error":"invalid_request"}`. Ticket inexistente → `404 {"error":"ticket_not_found"}`. |
| 17 | ✓ | `npm run gates` exit 0 em 272 s: `[gates] lint: ok`, `[gates] typecheck: ok`, `[gates] testes: ok (455 executados, 0 falharam)`, `[gates] resultado: OK`. `npm run down` exit 0: porta 3000 sem resposta (curl `000`), `docker ps` sem container `catraca*` (restaram só os `bs-*`, alheios). `npm run up` exit 0 em 59 s, `/health` `200`. Login das 3 contas da seed: A `302 /organizador`, B `302 /organizador`, participante `302 /`; a página autenticada deu `200` para A e B e `403` para o participante em `/organizador`. |

## Rajadas do passo 15

Cada rajada: o comando `xargs` do brief (30 compras, `-P 30`). "Painel" = tempo desde o início da rajada até Confirmados 5 e Vagas disponíveis 0.

| Rajada | Evento | Contagem | Duração | Painel 5 / 0 |
|---|---|---|---|---|
| E4 | `evt_6cxtzuifv8g4len3` | 5 × 202, 25 × 409 | 640 ms | 4,34 s |
| E5 | `evt_nr5qhcmc3cb9mfns` | 5 × 202, 25 × 409 | 440 ms | 4,42 s |
| R3 | `evt_tnyp14n8t7budpoq` | 5 × 202, 25 × 409 | 460 ms | 3,63 s |
| R4 | `evt_2b0063k7mrb5ueo4` | 5 × 202, 25 × 409 | 580 ms | 4,24 s |
| R5 | `evt_bdrc2i5saz077xov` | 5 × 202, 25 × 409 | 450 ms | 4,53 s |
| R6 | `evt_73n2ub98rbt4r6wx` | 5 × 202, 25 × 409 | 340 ms | 3,75 s |
| R7 | `evt_twv79bzwdd2i4213` | 5 × 202, 25 × 409 | 390 ms | 4,34 s |
| R8 | `evt_yemkuz0y4975vnog` | 5 × 202, 25 × 409 | 330 ms | 3,95 s |
| R9 | `evt_9rj01f54pgn3tai7` | 5 × 202, 25 × 409 | 290 ms | 4,22 s |
| R10 | `evt_wtj4j4n0twltihvb` | 5 × 202, 25 × 409 | 300 ms | 3,80 s |

Total: 10 rajadas, 50 × `202` e 250 × `409`, zero `500`. Painel de cada uma: Confirmados 5, Pendentes 0, Vagas disponíveis 0, Receita R$ 50,00, Estornados 0.

## Conferência da API

| Chamada | Status | Corpo |
|---|---|---|
| `GET /api/partner/events` | 200 | `[{"id":"evt_opqhynwwlr0bz5br","name":"E1 Jazz","startsAt":"2027-01-06T20:00:00-03:00","priceCents":10000,"availableSeats":2}]` (campos `id` string, `name` string, `startsAt` ISO com -03:00, `priceCents` inteiro, `availableSeats` inteiro; idêntico ao brief; em `Content-Type: application/json`) |
| `POST .../purchases` válida | 202 | `{"ticketId":"tkt_rf85hwriqppxnli2","code":"1X2ZKC4D","status":"pending"}` |
| `POST .../purchases` `cardNumber:"123"` | 422 | `{"error":"invalid_request"}` |
| `POST` com e-mail mal formado; sem `buyerEmail` | 422 | `{"error":"invalid_request"}` nos dois |
| `POST` em evento inexistente (`evt_nao`) | 404 | `{"error":"event_not_available"}` |
| `POST` em rascunho/cancelado (E3 cancelado) | 404 | `{"error":"event_not_available"}` |
| `POST` em evento lotado | 409 | `{"error":"sold_out"}` |
| `GET /api/partner/tickets/{id}` | 200 | `{"ticketId":"tkt_rf85hwriqppxnli2","code":"1X2ZKC4D","eventId":"evt_opqhynwwlr0bz5br","status":"declined","checkedIn":false}` |
| `GET /api/partner/tickets/tkt_inexistente` | 404 | `{"error":"ticket_not_found"}` |
| As 3 rotas, sem `X-Api-Key` | 401 | `{"error":"unauthorized"}` |
| As 3 rotas, `X-Api-Key: errada` | 401 | `{"error":"unauthorized"}` |

Todos os campos, tipos, status e códigos de erro conferem com a seção "API de parceiros" do brief.

## Limpeza

- `npm run down` no clone: exit 0, containers e rede removidos.
- `docker volume rm catraca_db-data`: removido.
- Clone em `/tmp/catraca-fluxo-20261206164745` apagado.
- Verificação final: 0 containers `catraca*` (`docker ps -a`), 0 volumes `catraca*`, 0 redes `catraca*`, porta 3000 sem resposta. Os containers `bs-minio`, `bs-mailhog` e `bs-postgres` não foram tocados. Imagens Docker `catraca-*` ficaram no cache local (não foram pedidas na limpeza).

## Conclusão

**APROVADO.** Os 17 passos passaram em `994d6287da1968c74ace6e41abb4526209872323`. As 10 rajadas deram sempre 5 × `202` e 25 × `409`, sem `500`. Observações sem efeito no veredito: a primeira subida levou 9 min (build frio, com outro projeto Docker subindo ao mesmo tempo); T3 confirmou em 4,03 s, a medição mais próxima do limite de 5 s; T2 virou `declined` aos 34,25 s (faixa de 30 a 40 s). Não havia passo com o cartão `...0003` aos 29 s para medir: T5 foi cancelado aos 4 s.
