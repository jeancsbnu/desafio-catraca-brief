# Fluxo do avaliador, passos 1 a 17, em máquina limpa (Docker vazio), a partir de clone do GitHub

- **Data:** 2026-12-07 (America/Sao_Paulo, -03:00), das 21:09 às 21:24 (início do `npm run up` frio: 21:10:03; fim da limpeza: 21:24:43).
- **Commit avaliado:** `9b34839b13d39a03fcdb162f98af53265032c2bb` (branch `main`; `git rev-parse HEAD` no clone; "docs: verificação em máquina lenta — gates com carga e Fluxo do avaliador com CPU limitada").
- **Origem do clone:** `git clone https://github.com/jeancsbnu/desafio-catraca-brief.git` numa pasta vazia dentro da máquina (`/work/g/clone`).
- **Ferramenta:** Claude Code, subagente novo, contexto vazio.
- **Modelo:** Sonnet 5.5 (`claude-sonnet-5-5`).
- **Ambiente:** container Docker-in-Docker `catraca-avaliador`: Alpine Linux 3.24, 4 CPUs, Docker 29.10.1, Compose v5.8.0, Node v24.22.3, npm 11.12.1, git, bash, curl, coreutils.
- **Máquina limpa:** antes do primeiro `up`, `docker images` vazio, `docker ps -a` vazio, `docker volume ls` vazio e `docker buildx du` com `Total: 0B` / `Reclaimable: 0B`. Ou seja, build 100% frio: imagens base (node, postgres) e pacotes npm baixados durante o `up`.
- **Método:** só README e `docs/brief.md` (nomes de campos lidos no HTML das páginas). Interface exercitada por HTTP com `curl` e cookie jar, enviando os mesmos formulários das páginas. Texto das páginas extraído por `sed` (removendo tags) e conferido: a vitrine em rascunho saiu legível (ver passo 2). Esperas medidas com `/proc/uptime`, polling de 0,25 s. Nada alterado no repositório; sem `.env`. Nenhuma verificação foi repetida para obter aprovação.

## Passos

| # | Veredito | Evidência |
|---|---|---|
| 1 | ✓ | Clone em pasta vazia, `main`, HEAD `9b34839b...`. `npm run up` frio: `exit=0`, **309,8 s** (21:10:03 a 21:15:13). Saída final: `[up] Catraca no ar.`, `$WEB = http://localhost:3000`, `$API = http://localhost:3000`. `GET /health` → `200 {"status":"ok"}`. Seed carregada (3 contas logam, ver passo 17). |
| 2 | ✓ | A criou E1 (lotação 2, R$ 100,00, 10/01/2027 20:00, `evt_c4ma0nj16uv7vu4h`): `302 ...?ok=criado`, página de gestão com `Status: Rascunho`. Vitrine deslogada com E1 em rascunho, texto literal: `Eventos à venda` / `Nenhum evento à venda no momento.` (0 ocorrências de "E1"). API: `[] HTTP=200`. |
| 3 | ✓ | Data 06/12/2026 20:00 (ontem): `HTTP=422`, "A data de início precisa estar no futuro"; lista de A seguiu só com E1. |
| 4 | ✓ | Publicar: `302 ?ok=publicado`. Vitrine: `E1 Fluxo 10/01/2027 20:00 Sala 1 R$ 100,00 2 Comprar`. API: `[{"id":"evt_c4ma0nj16uv7vu4h","name":"E1 Fluxo","startsAt":"2027-01-10T20:00:00-03:00","priceCents":10000,"availableSeats":2}]`. `$E1=evt_c4ma0nj16uv7vu4h`. |
| 5 | ✓ | Conta nova pelo `/cadastro` (`302 /`). Compra `4000000000000001` na vitrine: `302 /meus-ingressos?ok=compra`. Aos 0,31 s: `E1 Fluxo 10/01/2027 20:00 pendente L6Q933GB`; **`confirmado` aos 4,10 s** (limite 5 s). C1 = `L6Q933GB`. |
| 6 | ✓ | API `...0004`: `{"ticketId":"tkt_b8ivrm3au2q30vc1","code":"UFA0LX6Z","status":"pending"} HTTP=202`. `$T2=tkt_b8ivrm3au2q30vc1`, C2 = `UFA0LX6Z`. Aos 0,14 s a listagem mostra E1 com `availableSeats` 0. |
| 7 | ✓ | Aos 0,17 s do passo 6: API `...0001` → `{"error":"sold_out"} HTTP=409`. Participante do passo 5: vitrine `E1 Fluxo ... 0 Ingressos esgotados`; página do evento `Vagas disponíveis 0` e `Ingressos esgotados`; tentativa de compra pela vitrine `HTTP=409` "Ingressos esgotados". |
| 8 | ✓ | T2 `declined` observado aos **35,57 s**; aos 45,19 s: `"status":"declined"` e E1 com `availableSeats` 1. T3 (`tkt_riyhafmy6g34ifqm`, `...0001`, 202): `confirmed` em **4,07 s**. |
| 9 | ✓ | Lotação 1: `HTTP=422`, "A lotação não pode ficar menor que as vagas ocupadas". Preço 150,00 e lotação 3: `302 ?ok=atualizado`; API `priceCents` 15000, `availableSeats` 1. T4 (`tkt_txk914vgsifs783h`) `confirmed` em **3,34 s**. Painel: Confirmados 3, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita `R$ 350,00` (35000 centavos), Estornados 0. |
| 10 | ✓ | C1 `Entrada liberada`; C1 de novo `Ingresso já utilizado`; C2 `Ingresso não confirmado`; `ZZZZZZZZ` `Ingresso inválido para este evento`. Painel: Check-ins 1 (Confirmados 3, Vagas 0, Receita R$ 350,00, Estornados 0). Endereço: `http://localhost:3000/organizador/eventos/evt_c4ma0nj16uv7vu4h`. |
| 11 | ✓ | B: lista "Você ainda não tem eventos."; endereço de E1 → `HTTP=404` "Evento não encontrado", 0 ocorrências de nome, local, códigos, "Confirmados" ou receita. Participante da seed: `403` "Acesso negado Esta área é exclusiva para organizadores.", 0 dados. Deslogado: `302 /entrar`, 0 dados. Participante novo: `403`. B criou e publicou E2 (lotação 1, R$ 20,00, `evt_cto2beeaxjnukgps`, id lido na listagem da API) e comprou com `...0001`: `202`, C3 = `6MRR2NVN`. A, C3 no check-in de E1: `Ingresso inválido para este evento`. |
| 12 | ✓ | E3 `evt_5o6n96cvjoi2paf7` (lotação 5, R$ 50,00) criado e publicado; página de gestão aberta. T5 (`tkt_3iqpzr804ol6std4`, `...0003`, 202) e logo depois T6 (`tkt_a5escau7hkfnon11`, `...0001`, 202, C6 = `SWNJ3CEZ`). T6 `confirmed` aos **4,23 s** desde T5. Cancelamento pelo formulário real (`GET /cancelar` = página "Cancelar é irreversível. Confirmar?", depois `POST` com `confirmar=sim`): `302 ?ok=cancelado` aos **4,36 s** da compra de T5 (limite 30 s). |
| 13 | ✓ | Vitrine: 0 ocorrências de E3; página pública do evento `404`; listagem da API sem E3. Compra de E3 pela API: `{"error":"event_not_available"} HTTP=404`. T5 `cancelled` e T6 `refunded` já aos **0,16 s** após o cancelamento (limite 10 s). Gestão de E3: `Status: Cancelado`, só o formulário de check-in (sem editar nem cancelar); `POST /editar` direto → `HTTP=409` "Este evento foi cancelado e não pode mais ser alterado". |
| 14 | ✓ | Aos 45,09 s da compra de T5: T5 `cancelled`, T6 `refunded`. Check-in de C6 em E3: `Evento cancelado`. Painel de E3: Confirmados 0, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita `R$ 0,00` (0 centavos), Estornados 1. |
| 15 | ✓ | Comando `xargs` do brief, exato (`-P 30`, 30 compras, `...0001`): E4 e E5 deram 5 × `202` + 25 × `409`; painel com Confirmados 5 e Vagas disponíveis 0 em 5,14 s (E4) e 4,20 s (E5). Mais 8 rajadas em eventos novos, todas 5 × `202` + 25 × `409`. Nenhuma resposta fora de 202/409, então nenhum `docker logs` foi necessário. Ver tabela abaixo. |
| 16 | ✓ | Ver "Conferência da API". Sem cabeçalho e com chave errada, as 3 rotas: `401 {"error":"unauthorized"}`. `cardNumber:"123"` → `422 {"error":"invalid_request"}`. Ticket inexistente → `404 {"error":"ticket_not_found"}`. |
| 17 | ✓ | `npm run gates` `exit=0` em **249,7 s** (21:19:09 a 21:23:18): `[gates] lint: ok`, `[gates] typecheck: ok`, `[gates] testes: ok (455 executados, 0 falharam)`, `[gates] resultado: OK` (83 arquivos, 455 testes). `npm run down` `exit=0` (13,4 s): `curl` na porta 3000 → `000` (exit 7); `docker ps` e `docker ps -a` vazios. `npm run up` de novo: `exit=0` em 40,6 s, `/health` `200 {"status":"ok"}`. Login das 3 contas da seed: A `302 /organizador`, B `302 /organizador`, participante `302 /`; `/organizador` com A `200`, `/meus-ingressos` do participante `200`. Dados anteriores preservados (volume mantido). |

## Rajadas do passo 15

Comando `xargs` do brief, sem alteração. "Rajada" = duração das 30 requisições. "Painel" = tempo desde o início da rajada até Confirmados 5 e Vagas disponíveis 0 (polling de 0,25 s).

| Rajada | Evento | Contagem | Rajada | Painel 5 / 0 |
|---|---|---|---|---|
| E4 | `evt_2ano1jexzbeifxi8` | 5 × 202, 25 × 409 | 0,63 s | 5,14 s |
| E5 | `evt_5wc1r906o3j7zrrc` | 5 × 202, 25 × 409 | 0,27 s | 4,20 s |
| R3 | `evt_xlppod3lo0tc1a4g` | 5 × 202, 25 × 409 | 0,44 s | 4,36 s |
| R4 | `evt_wbsom51v640aq7vx` | 5 × 202, 25 × 409 | 0,62 s | 4,55 s |
| R5 | `evt_7w5zgegycwh4t0rh` | 5 × 202, 25 × 409 | 1,06 s | 4,69 s |
| R6 | `evt_v5lo3d64ys3jfitw` | 5 × 202, 25 × 409 | 0,29 s | 3,96 s |
| R7 | `evt_rvf8r3i0p69o9o2w` | 5 × 202, 25 × 409 | 0,26 s | 4,17 s |
| R8 | `evt_w61ifite4t2lyv9j` | 5 × 202, 25 × 409 | 0,24 s | 3,86 s |
| R9 | `evt_docx45ks4lk0av6r` | 5 × 202, 25 × 409 | 0,23 s | 4,41 s |
| R10 | `evt_jcvyo9pdbx9h7kgg` | 5 × 202, 25 × 409 | 0,27 s | 4,44 s |

Total: 10 rajadas, 50 × `202` e 250 × `409`, zero `500`. Painel de cada uma: Confirmados 5, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita R$ 50,00 (5000 centavos), Estornados 0. O painel levou entre 3,86 s e 5,14 s (limite do brief: 10 s).

## Conferência da API

| Chamada | Status | Corpo |
|---|---|---|
| `GET /api/partner/events` | 200 | `[{"id":"evt_c4ma0nj16uv7vu4h","name":"E1 Fluxo","startsAt":"2027-01-10T20:00:00-03:00","priceCents":10000,"availableSeats":2}]` (passo 4) |
| `POST .../purchases` válida | 202 | `{"ticketId":"tkt_b8ivrm3au2q30vc1","code":"UFA0LX6Z","status":"pending"}` |
| `POST .../purchases` em evento lotado | 409 | `{"error":"sold_out"}` |
| `POST .../purchases` em evento cancelado (E3) | 404 | `{"error":"event_not_available"}` |
| `POST .../purchases` `cardNumber:"123"` | 422 | `{"error":"invalid_request"}` |
| `GET /api/partner/tickets/{id}` | 200 | `{"ticketId":"tkt_b8ivrm3au2q30vc1","code":"UFA0LX6Z","eventId":"evt_c4ma0nj16uv7vu4h","status":"declined","checkedIn":false}` |
| `GET /api/partner/tickets/tkt_inexistente` | 404 | `{"error":"ticket_not_found"}` |
| As 3 rotas, sem `X-Api-Key` | 401 | `{"error":"unauthorized"}` |
| As 3 rotas, `X-Api-Key: errada` | 401 | `{"error":"unauthorized"}` |

## Limpeza

- `npm run down` no clone: exit 0.
- `docker volume rm catraca_db-data`: removido.
- Clone `/work/g/clone` apagado (`ls /work/g` vazio).
- Verificação final: `docker ps -a` vazio, `docker volume ls` vazio, só as redes padrão (`bridge`, `host`, `none`); porta 3000 sem resposta (`000`). Ficaram no cache de imagens do daemon da máquina de teste: `catraca-app:latest`, `catraca-gates-gates:latest`, `postgres:16-alpine` (não pedidas na limpeza).

## Conclusão

**APROVADO.** Os 17 passos passaram em `9b34839b13d39a03fcdb162f98af53265032c2bb`, em máquina limpa (Docker vazio), a partir de clone do GitHub. Nenhuma verificação falhou, nenhuma foi repetida. As 10 rajadas deram sempre 5 × `202` e 25 × `409`, sem `500`.

Pontos perto de limite ou que pedem atenção:
- **Subida fria:** 309,8 s (cerca de 5 min 10 s) com download de imagens base e pacotes npm; saiu com 0. Uma subida seguinte levou 40,6 s.
- **Confirmação em até 5 s:** passo 5 em 4,10 s (a mais próxima do limite, 0,9 s de folga), T3 em 4,07 s, T4 em 3,34 s, T6 em 4,23 s.
- **Painel das rajadas** (limite 10 s): entre 3,86 s e 5,14 s (E4, a primeira rajada, foi a mais lenta).
- **Faixa do gateway:** T2 (`...0004`) `declined` aos 35,57 s (faixa de 30 a 40 s do brief).
- **Gates:** 249,7 s, 455 testes, 0 falhas.
- Esta execução cobriu só os passos 1 a 17; o passo 18 (conferência documental) não foi pedido.
