# Fluxo do avaliador, passos 1 a 17, em máquina lenta (CPU limitada), a partir de clone limpo

- **Data:** 2026-12-06 (-03:00), das 18:10:58 às 18:20:49.
- **Commit avaliado:** `bc6c3ad8e19a4345a9793881675ac0488fd520de` (branch `main`; `git rev-parse HEAD` no clone).
- **Origem do clone:** `git clone /mnt/d/Curso/IA/Desafio/desafio-catraca-brief /tmp/catraca-fluxo-20261206181105` (repositório local, no WSL).
- **Ferramenta:** Claude Code, subagente novo, contexto vazio.
- **Modelo:** Sonnet 5.5 (`claude-sonnet-5-5`).
- **Ambiente:** WSL2 (kernel 6.6.87.2-microsoft-standard-WSL2), Ubuntu 26.04.1 LTS, 4 CPUs, Docker 29.1.5, Compose v5.0.1, Node v22.22.1, npm 9.2.0 (shell não interativo do `wsl.exe`).
- **Condição de máquina lenta:** logo após o passo 1, `docker update --cpus 1.0 catraca-app-1` e `docker update --cpus 0.5 catraca-db-1`. Conferido com `docker inspect -f '{{.Name}} {{.HostConfig.NanoCpus}}'`: `/catraca-app-1 1000000000` e `/catraca-db-1 500000000`. Passos 2 a 16 rodaram sob esse limite. O `npm run gates` do passo 17 roda em outro projeto Compose (`catraca-gates`), que não foi limitado. No passo 17, depois de `down` e `up`, os containers foram recriados e o limite saiu (`NanoCpus` 0 nos dois), como esperado.
- **Método:** só README e brief (nomes de campos lidos no HTML das páginas). Interface exercitada por HTTP com `curl` e cookie jar, enviando os mesmos formulários das páginas. Esperas medidas com `/proc/uptime` (relógio monotônico), polling de 0,25 s. Nada alterado no repositório; sem `.env`. Antes do passo 1: 0 containers, volumes e redes `catraca*`. Containers `bs-*` não foram tocados.

## Passos

| # | Veredito | Evidência |
|---|---|---|
| 1 | ✓ | `npm run up` saiu com `exit=0` e imprimiu `[up] Catraca no ar.`, `$WEB`/`$API` = `http://localhost:3000`. Duração **33,3 s** (18:11:05 a 18:11:39; as imagens base já estavam em cache no Docker local, o build não foi frio). `GET /health` → `200 {"status":"ok"}`. Seed carregada: as 3 contas entraram (ver passo 17). |
| 2 | ✓ (com ressalva de evidência) | Organizador A criou E1 (lotação 2, R$ 100,00, 10/01/2027 20:00): `302 /organizador/eventos/evt_z2qlprvb5d29o6a7?ok=criado`. API deslogada de E1 antes de publicar: `[] HTTP=200`. **Ressalva:** a conferência da vitrine com E1 ainda em rascunho foi lida com meu extrator de texto defeituoso (só saiu CSS) e eu publiquei E1 logo em seguida, então não há texto legível da vitrine nesse instante. Para cobrir, criei um segundo rascunho ("Rascunho Extra", como A, não publicado) e conferi a vitrine deslogada: 0 ocorrências dele. Isso é evidência equivalente, não a literal. |
| 3 | ✓ | Data 05/12/2026 20:00: `HTTP=422`, "A data de início precisa estar no futuro"; a lista de A seguiu sem evento "Ontem". |
| 4 | ✓ | Publicar: `302 ?ok=publicado`. Vitrine: linha `E1 Fluxo 10/01/2027 20:00 Sala 1 R$ 100,00 2 Comprar`. API: `[{"id":"evt_z2qlprvb5d29o6a7","name":"E1 Fluxo","startsAt":"2027-01-10T20:00:00-03:00","priceCents":10000,"availableSeats":2}]`. `$E1=evt_z2qlprvb5d29o6a7`. |
| 5 | ✓ | Conta nova pela interface (`/cadastro`, `302 /`). Compra `4000000000000001`: `302 /meus-ingressos?ok=compra`. Leitura aos 0,07 s: `pendente`; **`confirmado` aos 3,77 s** (limite 5 s). C1 = `W68UXFSI`. Linha: `E1 Fluxo / 10/01/2027 20:00 / confirmado / W68UXFSI`. |
| 6 | ✓ | API `...0004`: `{"ticketId":"tkt_h9rrs90mgovwonmt","code":"TZXOB3X2","status":"pending"} HTTP=202`. `$T2=tkt_h9rrs90mgovwonmt`, C2 = `TZXOB3X2`. Listagem aos 0,06 s: E1 com `availableSeats` 0. |
| 7 | ✓ | Aos 0,08 s do passo 6: API `...0001` → `{"error":"sold_out"} HTTP=409`. Participante do passo 5: vitrine (linha com `0 Ingressos esgotados`), página do evento (`Vagas disponíveis 0 Ingressos esgotados`) e tentativa de compra pela vitrine (`HTTP=409`, "Ingressos esgotados"). |
| 8 | ✓ | T2 `declined` observado aos **31,74 s**; aos 45,21 s: `"status":"declined"` e `availableSeats` 1. T3 (`tkt_20d02zp08r7m9swc`, `...0001`, 202): `confirmed` em **2,72 s**. |
| 9 | ✓ | Lotação 1: rejeitada, "A lotação não pode ficar menor que as vagas ocupadas" (reconferida depois com `HTTP=422`). Preço 150,00 e lotação 3: `302 ?ok=atualizado`; API passou a `priceCents` 15000, `availableSeats` 1. T4 (`tkt_9n1qbjy5ckpde1ru`) `confirmed` em **2,72 s**. Painel: Confirmados 3, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita `R$ 350,00` (35000 centavos), Estornados 0. |
| 10 | ✓ | C1 `Entrada liberada`; C1 de novo `Ingresso já utilizado`; C2 `Ingresso não confirmado`; `ZZZZZZZZ` `Ingresso inválido para este evento` (mensagens idênticas ao brief). Painel: Check-ins 1 (Confirmados 3, Vagas 0, Receita R$ 350,00, Estornados 0). Endereço: `http://localhost:3000/organizador/eventos/evt_z2qlprvb5d29o6a7`. |
| 11 | ✓ | B: lista "Você ainda não tem eventos."; endereço de E1 → `404` "Evento não encontrado", 0 ocorrências de nome, local, códigos, receita ou "Confirmados". Participante da seed: `403` "Acesso negado", 0 dados. Deslogado: `302 /entrar`, 0 dados. B criou e publicou E2 (lotação 1, R$ 20,00; `evt_wlwomarzw56k9oup`, id lido na listagem da API) e comprou pela API com `...0001`: `202`, C3 = `FH0K1TSQ`. A, C3 no check-in de E1: `Ingresso inválido para este evento`. |
| 12 | ✓ (com desvio de execução, sem efeito no resultado) | E3 `evt_r7e5ztwp00hqsnge` (lotação 5, R$ 50,00) criado, publicado, página de gestão aberta (`200`). T5 (`tkt_hblylnbj6h79k4w0`, `...0003`, 202) e logo depois T6 (`tkt_nw1ovuroz3el0trw`, `...0001`, 202, C6 = `UV56PLED`). T6 `confirmed` aos **4,42 s**. **Desvio:** meu primeiro `POST /cancelar` não levou `confirmar=sim` e só devolveu a página "Cancelar é irreversível. Confirmar?" (`HTTP=200`, nada foi cancelado). O cancelamento efetivo (`GET /cancelar`, depois `POST confirmar=sim`) saiu aos **12,86 s** da compra de T5, ainda antes de 30 s: `302 ?ok=cancelado`, 0,18 s. |
| 13 | ✓ | Vitrine: 0 ocorrências de E3; página do evento `404`; listagem da API sem E3. Compra de E3 pela API: `{"error":"event_not_available"} HTTP=404`. T5 `cancelled` e T6 `refunded` em **0,21 s** depois do cancelamento (limite 10 s). Gestão de E3: só o formulário de check-in (sem editar, publicar nem cancelar); `POST /editar` direto → "Este evento foi cancelado e não pode mais ser alterado". |
| 14 | ✓ | Aos 45,17 s da compra de T5: T5 `cancelled`, T6 `refunded`. Check-in de C6: `Evento cancelado` (o campo continua disponível). Painel de E3: Confirmados 0, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita `R$ 0,00`, Estornados 1. |
| 15 | ✓ | Comando `xargs` do brief, exato (`-P 30`, 30 compras, `...0001`): E4 e E5 deram 5 × `202` + 25 × `409`; painel com Confirmados 5 e Vagas disponíveis 0 em 4,09 s e 4,48 s. Mais 8 rajadas em eventos novos, todas 5 × `202` + 25 × `409` (tabela abaixo). Nenhuma resposta fora de 202/409, então nenhum `docker logs` foi preciso. |
| 16 | ✓ | Ver "Conferência da API". Sem cabeçalho e com chave errada, as 3 rotas: `401 {"error":"unauthorized"}`. `cardNumber:"123"` → `422 {"error":"invalid_request"}`. Ticket inexistente → `404 {"error":"ticket_not_found"}`. |
| 17 | ✓ | `npm run gates` `exit=0` em **215,2 s** (18:16:07 a 18:19:42): `[gates] lint: ok`, `[gates] typecheck: ok`, `[gates] testes: ok (455 executados, 0 falharam)`, `[gates] resultado: OK`. `npm run down` `exit=0` (8,6 s): `curl` na porta 3000 → `000` (exit 7), `docker ps` só com `bs-minio`, `bs-mailhog`, `bs-postgres`, 0 `catraca*` (inclusive com `-a`). `npm run up` `exit=0` em 25,7 s, `/health` `200 {"status":"ok"}`. Login das 3 contas da seed: A `302 /organizador`, B `302 /organizador`, participante `302 /`; `/organizador` com A e B `200`, `/meus-ingressos` do participante `200`. Os dados anteriores continuaram na listagem da API (volume preservado). |

## Rajadas do passo 15

Comando `xargs` do brief, sem alteração. "Rajada" = duração das 30 requisições. "Painel" = tempo desde o início da rajada até Confirmados 5 e Vagas disponíveis 0 (polling de 0,25 s).

| Rajada | Evento | Contagem | Rajada | Painel 5 / 0 |
|---|---|---|---|---|
| E4 | `evt_emcm51n6z31e9zcz` | 5 × 202, 25 × 409 | 1,03 s | 4,09 s |
| E5 | `evt_fmnhujord65yd7el` | 5 × 202, 25 × 409 | 0,51 s | 4,48 s |
| R3 | `evt_0wrxwxhgmrm3d9gs` | 5 × 202, 25 × 409 | 0,26 s | 3,97 s |
| R4 | `evt_1dzo7dja0qunqarj` | 5 × 202, 25 × 409 | 0,26 s | 3,75 s |
| R5 | `evt_d0eu9g055btexngo` | 5 × 202, 25 × 409 | 0,28 s | 4,30 s |
| R6 | `evt_6gg9vv1y1i6cq3r7` | 5 × 202, 25 × 409 | 0,35 s | 4,41 s |
| R7 | `evt_ceumu0njkpbcva14` | 5 × 202, 25 × 409 | 0,27 s | 3,84 s |
| R8 | `evt_hf0rh604dwxyjsr4` | 5 × 202, 25 × 409 | 0,26 s | 4,03 s |
| R9 | `evt_4x5libxujdd1f441` | 5 × 202, 25 × 409 | 0,28 s | 4,05 s |
| R10 | `evt_hyf0j7f7hw85aty1` | 5 × 202, 25 × 409 | 0,30 s | 4,09 s |

Total: 10 rajadas, 50 × `202` e 250 × `409`, zero `500`. Painel de cada uma: Confirmados 5, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita R$ 50,00, Estornados 0. O painel levou entre 3,75 s e 4,48 s (limite do brief: 10 s).

## Conferência da API

| Chamada | Status | Corpo |
|---|---|---|
| `GET /api/partner/events` | 200 | `[{"id":"evt_z2qlprvb5d29o6a7","name":"E1 Fluxo","startsAt":"2027-01-10T20:00:00-03:00","priceCents":10000,"availableSeats":2}]` |
| `POST .../purchases` válida | 202 | `{"ticketId":"tkt_h9rrs90mgovwonmt","code":"TZXOB3X2","status":"pending"}` |
| `POST .../purchases` em evento lotado | 409 | `{"error":"sold_out"}` |
| `POST .../purchases` em evento cancelado (E3) | 404 | `{"error":"event_not_available"}` |
| `POST .../purchases` `cardNumber:"123"` | 422 | `{"error":"invalid_request"}` |
| `GET /api/partner/tickets/{id}` | 200 | `{"ticketId":"tkt_h9rrs90mgovwonmt","code":"TZXOB3X2","eventId":"evt_z2qlprvb5d29o6a7","status":"declined","checkedIn":false}` |
| `GET /api/partner/tickets/tkt_inexistente` | 404 | `{"error":"ticket_not_found"}` |
| As 3 rotas, sem `X-Api-Key` | 401 | `{"error":"unauthorized"}` |
| As 3 rotas, `X-Api-Key: errada` | 401 | `{"error":"unauthorized"}` |

## Limpeza

- `npm run down` no clone: exit 0, containers e rede removidos.
- `docker volume rm catraca_db-data`: removido.
- Clone `/tmp/catraca-fluxo-20261206181105` apagado (`ls` confirma que não existe).
- Verificação final: 0 containers `catraca*` (`docker ps -a`, inclusive `catraca-gates`), 0 volumes, 0 redes `catraca*`; porta 3000 sem resposta (`000`). `bs-minio`, `bs-mailhog` e `bs-postgres` seguem rodando, sem ter sido tocados. Imagens `catraca-*` ficaram no cache local (não foram pedidas na limpeza).

## Conclusão

**APROVADO.** Os 17 passos passaram em `bc6c3ad8e19a4345a9793881675ac0488fd520de`, com `catraca-app-1` limitado a 1,0 CPU e `catraca-db-1` a 0,5 CPU. Nenhuma verificação falhou. As 10 rajadas deram sempre 5 × `202` e 25 × `409`, sem `500`.

Pontos perto de limite ou que pedem atenção:
- **Confirmação em até 5 s:** passo 5 em 3,77 s, T3 em 2,72 s, T4 em 2,72 s, T6 em 4,42 s. A de T6 (4,42 s) foi a mais próxima do limite, mas o brief não exige 5 s nesse ponto (só espera "confirmed" antes de cancelar).
- **Painel das rajadas** (limite 10 s): entre 3,75 s e 4,48 s.
- **Faixas do gateway:** T2 (`...0004`) `declined` aos 31,74 s (faixa de 30 a 40 s).
- **Evidência do passo 2:** a vitrine com E1 em rascunho não foi registrada de forma legível (falha do meu extrator de texto); substituída por um segundo rascunho, ver tabela.
- **Passo 12:** o cancelamento efetivo ocorreu aos 12,86 s da compra de T5 (e não ~5 s) por um engano meu no primeiro `POST` sem `confirmar=sim`; segue dentro dos 30 s do brief.
- **Node/npm do WSL** nesta execução: v22.22.1 / 9.2.0 (a execução anterior de referência usou Node v26 / npm 11).
