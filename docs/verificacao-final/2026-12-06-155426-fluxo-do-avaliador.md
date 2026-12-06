# Fluxo do avaliador, passos 1 a 17, na main a partir de clone limpo

- **Data:** 2026-12-06 (-03:00), das 15:54 às 16:05.
- **Commit avaliado:** `6f9f629534f3087d8dd1822785b334715e618026` (branch `main`, `git status` limpo).
- **Origem do clone:** `git clone /mnt/d/Curso/IA/Desafio/desafio-catraca-brief /tmp/catraca-fluxo-20261206-155426` (o commit ainda não está no GitHub).
- **Ferramenta:** Claude Code, subagente novo, contexto vazio.
- **Modelo:** Sonnet 5.5 (`claude-sonnet-5-5`).
- **Ambiente:** WSL2 (kernel 6.6.87.2-microsoft-standard-WSL2), Ubuntu 26.04.1 LTS, Docker 29.1.5, Compose v5.0.1, Node v26.13.1 (shell de login do WSL).
- **Método:** só README e brief para saber endereços, chave e contas. Interface exercitada por HTTP com `curl` e cookie jar, enviando os mesmos formulários das páginas. Esperas medidas com `/proc/uptime` (relógio monotônico) e polling de 0,25 s.

## Passos

| # | Veredito | Evidência |
|---|---|---|
| 1 | ✓ | `npm run up` exit 0 em 45 s (15:54:45 a 15:55:30). Imprimiu `[up] Catraca no ar.`, `$WEB`/`$API` = `http://localhost:3000`. `GET /health` → `200 {"status":"ok"}`. |
| 2 | ✓ | A criou E1 (lotação 2, R$ 100,00, 10/01/2027 20:00): `302 /organizador/eventos/evt_ybfiexpg0wq4sctt?ok=criado`, status Rascunho. Vitrine deslogada: "Nenhum evento à venda no momento." API: `[] HTTP 200`. |
| 3 | ✓ | Data 05/12/2026: `HTTP 422`, mensagem `A data de início precisa estar no futuro`; a lista de A continuou só com E1. |
| 4 | ✓ | Publicar: `302 ?ok=publicado`. Vitrine mostra E1 (vagas 2, R$ 100,00). API: `[{"id":"evt_ybfiexpg0wq4sctt","name":"E1 Jazz","startsAt":"2027-01-10T20:00:00-03:00","priceCents":10000,"availableSeats":2}]`. `$E1=evt_ybfiexpg0wq4sctt`. |
| 5 | ✓ | Conta nova pelo `/cadastro` (302 para `/`). Compra com `4000000000000001`: `302 /meus-ingressos?ok=compra`. Meus ingressos: `pendente`, depois `confirmado` em **3,79 s** desde o envio (polling 0,25 s). C1 = `CIJWO079`. Linha: `E1 Jazz / 10/01/2027 20:00 / confirmado / CIJWO079`. Obs.: a primeira leitura mostrou `t=120 ms` apesar de o POST ter levado 662 ms (a medição usou o relógio de parede, que pode ter sofrido ajuste no WSL). O valor é confirmado abaixo de 5 s em qualquer leitura. Nas medições seguintes (T3, T4, T6, rajadas) usei relógio monotônico. |
| 6 | ✓ | API com `...0004`: `202 {"ticketId":"tkt_0uw710f03z9i2vgg","code":"EKZ6XJ3E","status":"pending"}`. `$T2=tkt_0uw710f03z9i2vgg`, C2 = `EKZ6XJ3E`. Listagem: `availableSeats` 0. |
| 7 | ✓ | 0,19 s após o passo 6: compra API `...0001` → `409 {"error":"sold_out"}`. Na vitrine, o participante do passo 5 vê `Ingressos esgotados` na página do evento e como resposta à tentativa de compra (`409`, `msg-error`). Vitrine geral também mostra `Ingressos esgotados`. |
| 8 | ✓ | T2 virou `declined` em **31,29 s** (observado, dentro de 30 a 40 s). Aos 45,12 s: `status":"declined"` e `availableSeats` 1. T3 (`tkt_pt69xccvuf9zewwb`, `...0001`): `confirmed` em **3,38 s**. |
| 9 | ✓ | Lotação 1: `422` `A lotação não pode ficar menor que as vagas ocupadas`. Preço R$ 150,00 e lotação 3: `302 ?ok=atualizado`. T4 (`tkt_mdlq4b1iigp57dlg`) `confirmed` em **4,11 s**. Painel: Confirmados 3, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita `R$ 350,00` (35000 centavos), Estornados 0. |
| 10 | ✓ | Mensagens literais: C1 `Entrada liberada`; C1 de novo `Ingresso já utilizado`; C2 `Ingresso não confirmado`; `ZZZZZZZZ` `Ingresso inválido para este evento`. Painel: Check-ins 1 (Confirmados 3, Receita R$ 350,00). URL de gestão: `/organizador/eventos/evt_ybfiexpg0wq4sctt`. |
| 11 | ✓ | B: lista "Você ainda não tem eventos."; a URL de E1 responde `404` "Evento não encontrado", com 0 ocorrências de nome, local, códigos ou receita de E1. B criou e publicou E2 (`evt_oux2pi3bli515no7`, lotação 1, R$ 20,00) e comprou via API `...0001`: `202`, C3 = `NE9DXQ57`. Participante da seed: `403` "Acesso negado", 0 dados de E1. Deslogado: `302 /entrar`, 0 dados. A: C3 no check-in de E1 → `Ingresso inválido para este evento`. |
| 12 | ✓ | E3 `evt_j85dkirt6t2ryobj` (lotação 5, R$ 50,00) criado e publicado, gestão aberta. T5 (`tkt_0vx9ro3n7qcq995p`, `...0003`) e T6 (`tkt_288so3zlg3w29lxj`, `...0001`, C6 = `WFDGGRYJ`) criados com `202`. T6 `confirmed` em **4,41 s**. Cancelamento (`GET /cancelar` confirma, `POST confirmar=sim`) a 4,57 s da compra de T5, `302 ?ok=cancelado` (170 ms). |
| 13 | ✓ | Vitrine: 0 ocorrências de E3; listagem da API: 0. Compra API em E3: `404 {"error":"event_not_available"}`. T5 `cancelled` e T6 `refunded` em **0,23 s** após o cancelamento (limite 10 s). A gestão de E3 não tem formulário de edição nem botões de publicar/cancelar; `POST /editar` e `POST /publicar` diretos → `409` `Este evento foi cancelado e não pode mais ser alterado`. |
| 14 | ✓ | Aos 45,08 s da compra de T5: T5 `cancelled`, T6 `refunded`. Check-in de C6 em E3: `Evento cancelado` (o campo continua disponível). Painel E3: Confirmados 0, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita `R$ 0,00`, Estornados 1. |
| 15 | ✓ | Comando `xargs` do brief exatamente como está, em E4 e E5: 5 × `202` e 25 × `409` nas duas. Mais 8 rajadas idênticas em eventos novos (lotação 5, R$ 10,00), todas 5 × `202` e 25 × `409`. Nenhum código diferente de 202 e 409, por isso não houve linhas de erro a guardar. Tabela abaixo. |
| 16 | ✓ | Sem cabeçalho e com chave `errada`, nas três rotas: `401 {"error":"unauthorized"}` (6 chamadas). `cardNumber":"123"`: `422 {"error":"invalid_request"}`. `tkt_inexistente`: `404 {"error":"ticket_not_found"}`. |
| 17 | ✓ | `npm run gates` exit 0 em 2 min 39 s: `[gates] lint: ok`, `[gates] typecheck: ok`, `[gates] testes: ok (455 executados, 0 falharam)`, `[gates] resultado: OK`. `npm run down` exit 0 ("containers e rede removidos; volume do banco preservado"): `curl localhost:3000/health` exit 7 (HTTP 000), `docker ps` só com `bs-minio`, `bs-mailhog`, `bs-postgres`, sem container nem rede `catraca*` (o volume `catraca_db-data` ficou, como documentado). `npm run up` de novo: exit 0 em cerca de 20 s, `/health` 200. Login `302` para as três contas da seed (A e B → `/organizador`, participante → `/`); a senha errada dá `422`. Os dados do volume (E1) continuaram lá. |

## Rajadas do passo 15

Cada rajada: 30 `curl` simultâneos (`xargs -P 30`) numa lotação 5, R$ 10,00, cartão `...0001`.

| Evento | Rajada | 202 | 409 | Outros | Duração da rajada | Painel Confirmados 5 / Vagas 0 (desde o início da rajada) |
|---|---|---|---|---|---|---|
| E4 | brief | 5 | 25 | 0 | 0,31 s | 3,38 s |
| E5 | brief | 5 | 25 | 0 | 0,24 s | 4,14 s |
| extra 1 | repetição | 5 | 25 | 0 | 0,23 s | 3,56 s |
| extra 2 | repetição | 5 | 25 | 0 | 0,25 s | 3,89 s |
| extra 3 | repetição | 5 | 25 | 0 | 0,24 s | 4,41 s |
| extra 4 | repetição | 5 | 25 | 0 | 0,26 s | 4,43 s |
| extra 5 | repetição | 5 | 25 | 0 | 0,24 s | 4,13 s |
| extra 6 | repetição | 5 | 25 | 0 | 0,25 s | 3,86 s |
| extra 7 | repetição | 5 | 25 | 0 | 0,25 s | 4,42 s |
| extra 8 | repetição | 5 | 25 | 0 | 0,24 s | 4,13 s |

Em todas, o painel mostrou Pendentes 0 no fim. O pior tempo até o painel foi 4,43 s, abaixo do limite de 10 s.

## Limpeza

- `npm run down` no clone (exit 0) e `docker volume rm catraca_db-data` (removido).
- Clone `/tmp/catraca-fluxo-20261206-155426` apagado.
- Sobraram só `bs-minio`, `bs-mailhog`, `bs-postgres` (não são do projeto, intocados). Nenhum container, volume ou rede `catraca*`; porta 3000 fechada (HTTP 000).
- Nenhum commit, push nem alteração em `D:\Curso\IA\Desafio\desafio-catraca-brief`.

## Conclusão

**APROVADO.** Os passos 1 a 17 passaram, sem falhas nem comportamento estranho. A única ressalva é de medição, não do produto: no passo 5 o relógio de parede do WSL deu uma leitura inconsistente no primeiro polling; a confirmação em 3,79 s é a leitura desse relógio, e as medições seguintes, feitas com relógio monotônico, deram 3,4 a 4,4 s.
