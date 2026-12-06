# Verificação final: Fluxo do avaliador contra a `main`

- **Data:** 2026-12-06, 15:07 a 15:25 (-03:00)
- **Commit da `main` avaliado:** `1892a9769f42fc0c8f227d7bc53dbb754c94d3d4` (clone limpo de `https://github.com/jeancsbnu/desafio-catraca-brief.git`, branch `main`, pasta vazia `/tmp/catraca-fluxo-20261206-150742`)
- **Ferramenta:** Claude Code, subagente novo, contexto vazio. **Modelo:** Sonnet 5.5 (`claude-sonnet-5-5`)
- **Ambiente:** WSL2 (kernel 6.6.87.2), Ubuntu 26.04.1 LTS, Docker 29.1.5 com Compose v5.0.1, Node v22.22.1 no host (o enunciado previa Node 26; o WSL tem v22), Git 2.53.0
- **Método:** só README e brief (Fluxo do avaliador, Critérios de aceite, Dicas finais); sem ler specs, contratos ou código. Passos de interface feitos por HTTP com `curl` e cookie jar, enviando os mesmos formulários das páginas (rotas e campos descobertos pelo HTML). Antes: nenhum container ou volume `catraca*`. Containers `bs-*` não foram tocados.
- Valores: `$WEB=$API=http://localhost:3000`, `$KEY=parceiro-catraca-dev`.

## Resultado por passo

| # | Veredito | Evidência resumida |
|---|---|---|
| 1 | ✓ | `npm run up` exit 0 em 1m34s (15:08 a 15:09:37; build da imagem incluído), "[up] Catraca no ar."; `GET /health` = 200 `{"status":"ok"}`; `catraca-app-1` e `catraca-db-1` healthy. Login das 3 contas da seed ok. |
| 2 | ✓ | A criou E1 (`evt_c8p5xlaj7cefqv9l`, lotação 2, R$ 100,00, 06/01/2027 20:00); status Rascunho. Vitrine deslogada: "Nenhum evento à venda no momento."; API `GET /api/partner/events` = `[]`. |
| 3 | ✓ | Criar evento em 05/12/2026 (ontem): HTTP 422, "A data de início precisa estar no futuro"; lista de A continua só com E1. |
| 4 | ✓ | Publicar: 302 `?ok=publicado`. Vitrine lista E1 (vagas 2, R$ 100,00); API: `{"id":"evt_c8p5xlaj7cefqv9l","name":"E1","startsAt":"2027-01-06T20:00:00-03:00","priceCents":10000,"availableSeats":2}`. |
| 5 | ✓ | Cadastro novo pela interface (`/cadastro`, "Ana Avaliadora") e compra na vitrine com `4000000000000001` (POST 15:10:15.309, 302 `?ok=compra`). Primeira leitura de "Meus ingressos" (0,18 s): `pendente`. Polling a cada ~0,23 s: ainda `pendente` em 4,12 s, **`confirmado` na leitura de 4,35 s** (janela de confirmação medida: 4,1 a 4,35 s, dentro dos 5 s). C1=`86EQOT9Z`; a linha mostra evento E1, status e código. |
| 6 | ✓ | POST API com `...0004` às 15:10:19.679: HTTP 202 `{"ticketId":"tkt_vedtknf3qvkqz5cf","code":"GO6VEL4J","status":"pending"}` (T2, C2=`GO6VEL4J`). Listagem: `availableSeats":0`. |
| 7 | ✓ | 0,07 s depois: compra API com `...0001` = HTTP 409 `{"error":"sold_out"}`; a página de E1 para o participante do passo 5 mostra `<strong>Ingressos esgotados</strong>` (0,13 s após o passo 6). |
| 8 | ✓ | Aos 46,4 s do passo 6: T2 `declined`; E1 `availableSeats":1`. T3 (`tkt_rf5zcnsn1db0yo9u`, `...0001`): 202 pending e **`confirmed` em 2,99 s** (polling 0,25 s). |
| 9 | ✓ | Lotação para 1: HTTP 422 "A lotação não pode ficar menor que as vagas ocupadas". Preço 150,00 + lotação 3: 302 `?ok=atualizado` (API `priceCents":15000`). T4 (`tkt_y085fu1fcxa8g9nt`): **`confirmed` em 3,46 s**. Painel: Confirmados 3, Pendentes 0, Check-ins 0, Vagas 0, Receita R$ 350,00 (`data-centavos=35000`), Estornados 0. |
| 10 | ✓ (ressalva de captura) | C2: `Ingresso não confirmado`; `ZZZZZZZZ`: `Ingresso inválido para este evento`; C1 repetido: `Ingresso já utilizado`. Painel: Check-ins 1. Endereço: `/organizador/eventos/evt_c8p5xlaj7cefqv9l`. **Ressalva:** na primeira execução o script não extraiu o texto das mensagens, então a mensagem `Entrada liberada` da primeira chamada de C1 não foi registrada literalmente. Fica comprovada de forma indireta: a segunda chamada já respondeu `Ingresso já utilizado` e o painel passou de 0 para 1 check-in. As demais mensagens foram lidas literalmente em nova rodada (atributo `data-checkin-resultado`). |
| 11 | ✓ | B: lista vazia ("Você ainda não tem eventos"); endereço direto = HTTP 404 "Evento não encontrado", 0 ocorrências de dados de E1. B criou e publicou E2 (`evt_p9srjqar7c0dtggh`, lotação 1, R$ 20,00), id obtido da listagem da API, compra `...0001`: 202, C3=`83JTY0KN`. Participante da seed: HTTP 403 "Acesso negado", sem dados de E1. Visitante: 302 para `/entrar`, sem dados. A, C3 no check-in de E1: `Ingresso inválido para este evento`. |
| 12 | ✓ | A criou e publicou E3 (`evt_4wt904mmzvg35ydi`, lotação 5, R$ 50,00), abriu a gestão (HTTP 200), T5 `...0003` (`tkt_1vz3wfoernziz5le`, 15:12:08.108) e T6 `...0001` (`tkt_jipsre2lk3vf47x0`, C6=`UP97G56P`). T6 `confirmed` em 2,88 s. Cancelamento (GET `/cancelar` + POST `confirmar=sim`, 302 `?ok=cancelado`) a 3,0 s da compra de T5, portanto antes dos 30 s. |
| 13 | ✓ | E3 fora da vitrine (0) e da API (0). Compra em E3: HTTP 404 `{"error":"event_not_available"}`. **T6 `refunded` e T5 `cancelled` na primeira leitura, 0,08 s após o cancelamento** (limite: 10 s). Página de gestão: status Cancelado, sem formulário de edição; POST direto em `/editar`: HTTP 409 "Este evento foi cancelado e não pode mais ser alterado". |
| 14 | ✓ | 46,2 s depois da compra de T5: T5 `cancelled` (T6 `refunded`). Check-in de E3 com C6: `Evento cancelado` (`data-checkin-resultado="evento_cancelado"`). Painel de E3: Confirmados 0, Pendentes 0, Check-ins 0, Vagas 0, Receita R$ 0,00, Estornados 1. |
| 15 | ✗ | Comando `xargs -P 30` exatamente como no brief. **E4: 5 x `202` e 25 x `409` (ok). E5: 5 x `202`, 24 x `409` e 1 x `500` (falha).** Nas 6 repetições extras (E6 a E11) todas deram 5/25, ou seja, 1 rajada em 8 falhou. Detalhes na seção abaixo. |
| 16 | ✓ | As 3 rotas sem cabeçalho e com chave errada: HTTP 401 `{"error":"unauthorized"}` (6 de 6). `cardNumber":"123"`: HTTP 422 `{"error":"invalid_request"}`. Ticket inexistente: HTTP 404 `{"error":"ticket_not_found"}`. |
| 17 | ✓ | `npm run gates` exit 0 em 3m49s: `[gates] lint: ok`, `[gates] typecheck: ok`, `[gates] testes: ok (453 executados, 0 falharam)`, `[gates] resultado: OK` (83 arquivos). `npm run down` exit 0: `GET :3000/health` HTTP 000 (porta fechada); `docker ps` e `docker ps -a` sem container `catraca*`. `npm run up` de novo: exit 0 em 2m01s, health ok; login de A, B e participante (`catraca123`) = 302 de sucesso; dados (E1, E2, E4 a E11) preservados com o volume. |

O passo 18 (conferência documental) não fazia parte deste escopo.

## Rajadas do passo 15

Comando (exatamente o do brief, com `$API=http://localhost:3000`): `seq 30 | xargs -P 30 -I{} curl -s -o /dev/null -w "%{http_code}\n" -X POST "$API/api/partner/events/$E/purchases" -H "X-Api-Key: $KEY" -H "Content-Type: application/json" -d '{"buyerEmail":"carga{}@example.com","cardNumber":"4000000000000001"}' | sort | uniq -c`, em eventos novos (lotação 5, R$ 10,00) criados e publicados pela interface como A.

| Evento | id | 202 | 409 | outros | Duração da rajada | Painel (Confirmados 5 e Vagas 0) lido a partir do início da rajada | `availableSeats` na API |
|---|---|---|---|---|---|---|---|
| E4 | `evt_h9z7f8iq88l0rj5n` | 5 | 25 | 0 | 5,88 s | 5,9 s | 0 |
| **E5** | `evt_4zsyrtr3ckmq5i6k` | 5 | **24** | **1 x 500** | 5,89 s | 7,0 s (5 pendentes aos 5,9 s, 1 confirmado aos 6,5 s, 5 aos 7,0 s) | 0 |
| E6 (extra) | `evt_ye9hfa58xvw33es6` | 5 | 25 | 0 | 5,05 s | 5,1 s | 0 |
| E7 (extra) | `evt_vpk91olgeun5u5bi` | 5 | 25 | 0 | 5,54 s | 5,6 s | 0 |
| E8 (extra) | `evt_g8i8m5wfnoh7ec74` | 5 | 25 | 0 | 4,39 s | 4,9 s | 0 |
| E9 (extra) | `evt_41dg3udwbo5o5wa8` | 5 | 25 | 0 | 4,56 s | 4,6 s | 0 |
| E10 (extra) | `evt_w0y3igsrmdovzzkg` | 5 | 25 | 0 | 7,07 s | 7,1 s | 0 |
| E11 (extra) | `evt_7v4vb6aam0x60x4v` | 5 | 25 | 0 | 2,47 s | 5,2 s | 0 |

Os tempos do painel são desde o início da rajada (inclui a duração dela); o painel ficou sempre dentro de 10 s e a lotação nunca foi excedida (E5 teve 5 ocupadas, 5 confirmadas no fim).

### Evidência da falha em E5

- Horário: rajada de E5 iniciada às 15:13:09.312, sobre o produto recém-subido; log da aplicação (`docker logs catraca-app-1`), nível 50:
  `{"level":50,...,"reqId":"req-8c","err":{"type":"Error","message":"timeout exceeded when trying to connect","stack":"Error: timeout exceeded when trying to connect\n at /app/node_modules/pg-pool/index.js:45:11\n at async withTransaction (file:///app/dist/db/transaction.js:8:20)\n at async purchase (file:///app/dist/features/ingressos/service.js:71:24)\n at async purchase (file:///app/dist/features/parceiros/routes.js:73:24)"},"msg":"parceiros: erro inesperado"}` seguido de `"res":{"statusCode":500},"responseTime":5003.2`.
- Na mesma janela, o worker do gateway registrou `gateway: falha na varredura` com o mesmo erro `timeout exceeded when trying to connect` (nível 40).
- Outras respostas da mesma rajada levaram de 3,0 a 5,6 s (`responseTime` de 3000 a 5607 ms nos logs).
- Leitura: sob 30 conexões simultâneas o pool de conexões ao banco esgotou o tempo de espera de 5 s para uma requisição, que devolveu 500 em vez de 409. A regra de lotação não foi violada, mas o brief exige exatamente 5 respostas `202` e 25 `409`. Não houve tentativa de contornar nem alteração de código; as repetições E6 a E11 foram extras e não substituem o resultado de E5.

## Tempos medidos

| Item | Tempo |
|---|---|
| Passo 5, compra da vitrine até `confirmado` em "Meus ingressos" | 4,35 s (última leitura pendente aos 4,12 s) |
| T3 (passo 8) | 2,99 s |
| T4 (passo 9) | 3,46 s |
| T6 do passo 12 | 2,88 s |
| Cancelamento de E3 até T6 `refunded` e T5 `cancelled` | 0,08 s (primeira leitura) |
| T2 `declined` | observado `declined` aos 46,4 s (não medido antes) |
| Painel após a rajada (E4 / E5) | 5,9 s / 7,0 s desde o início da rajada |

## Limpeza

`npm run down` no clone (exit 0), `docker volume rm catraca_db-data` (removido), clone `/tmp/catraca-fluxo-20261206-150742` apagado. Conferido: nenhum container, volume ou rede `catraca*`; `bs-minio`, `bs-mailhog` e `bs-postgres` continuam rodando, intocados. Nada commitado nem enviado; `D:\Curso\IA\Desafio\desafio-catraca-brief` não foi alterado.

## Conclusão

**REPROVADO.** 16 dos 17 passos passaram; o passo 15 falhou: na rajada de E5, o comando do brief devolveu 5 x `202`, 24 x `409` e 1 x `500` (erro `timeout exceeded when trying to connect` no pool do banco), em vez de 5 e 25. Em 8 rajadas executadas, 7 deram o resultado exato e 1 não; ou seja, o comportamento é intermitente sob carga neste ambiente (WSL2 com outros containers no ar). Ressalva menor: no passo 10 a primeira mensagem `Entrada liberada` não foi capturada literalmente (comprovada só indiretamente).
