# Gates em máquina lenta e carregada: CPU limitada nos containers e as 4 CPUs disputadas

- **Data:** 2026-12-06, 18:10 (-03:00, fim da última rodada)
- **Quem rodou:** Claude Code, sessão do implementador (Claude Opus 5.5). É a saída do comando, não uma avaliação de contrato.
- **Ambiente:** WSL2 (6.6.87.2-microsoft-standard-WSL2), Ubuntu 26.04.1 LTS, 4 CPUs, Docker 29.1.5, Compose v5.0.1, Node v22.22.1 no host (outra LTS que a da imagem, Node 24)
- **Por quê:** o brief diz que a máquina do avaliador tem Linux ou macOS, Docker, Git e Node.js LTS. Pode ser um Docker Desktop com poucas CPUs ou uma VM pequena. A primeira entrega voltou por testes de tempo que falhavam de forma intermitente nessa máquina. Aqui os gates rodam com menos CPU e com a máquina ocupada.
- **Condição de máquina lenta:** só no clone de rascunho, `compose.gates.yaml` ganhou `cpus: 1.0` no serviço `gates` (lint, typecheck e Vitest) e `cpus: 0.5` no `db`. Nada mais mudou. O arquivo do repositório não tem esses limites.
- **Comando:** `npm run gates` três vezes seguidas na raiz de um clone limpo, sem `.env`.

## 1. CPU limitada, máquina ociosa (controle, código anterior à revisão)

Commit `2844e827dcafda0b0e529b4ed92c8d9314cb03a5`, clone de `https://github.com/jeancsbnu/desafio-catraca-brief.git`.

| Rodada | Exit | Duração | Carga (loadavg 1/5/15 min) | Linhas `[gates]` |
|---|---|---|---|---|
| 1 | 0 | 217 s | — | `[gates] lint: ok`<br>`[gates] typecheck: ok`<br>`[gates] testes: ok (455 executados, 0 falharam)`<br>`[gates] resultado: OK` |
| 2 | 0 | 247 s | — | `[gates] lint: ok`<br>`[gates] typecheck: ok`<br>`[gates] testes: ok (455 executados, 0 falharam)`<br>`[gates] resultado: OK` |
| 3 | 0 | 255 s | — | `[gates] lint: ok`<br>`[gates] typecheck: ok`<br>`[gates] testes: ok (455 executados, 0 falharam)`<br>`[gates] resultado: OK` |

## 2. CPU limitada e máquina carregada (commit revisado)

Commit `bc6c3ad8e19a4345a9793881675ac0488fd520de`, clone do repositório local, o mesmo código que vai para a `main`. Durante as três rodadas, 4 processos `yes` disputaram as 4 CPUs do WSL com os containers, com a mesma prioridade.

| Rodada | Exit | Duração | Carga (loadavg 1/5/15 min) | Linhas `[gates]` |
|---|---|---|---|---|
| 1 | 0 | 369 s | 7.11 5.60 3.46 | `[gates] lint: ok`<br>`[gates] typecheck: ok`<br>`[gates] testes: ok (455 executados, 0 falharam)`<br>`[gates] resultado: OK` |
| 2 | 0 | 359 s | 6.05 6.23 4.48 | `[gates] lint: ok`<br>`[gates] typecheck: ok`<br>`[gates] testes: ok (455 executados, 0 falharam)`<br>`[gates] resultado: OK` |
| 3 | 0 | 376 s | 7.35 7.16 5.53 | `[gates] lint: ok`<br>`[gates] typecheck: ok`<br>`[gates] testes: ok (455 executados, 0 falharam)`<br>`[gates] resultado: OK` |

Os 455 testes passaram nas seis rodadas, inclusive com a carga média acima de 7 numa máquina de 4 CPUs. O commit `bc6c3ad8e19a4345a9793881675ac0488fd520de` muda, no código, só testes em relação a `2844e827dcafda0b0e529b4ed92c8d9314cb03a5`: os tetos de tempo que ainda estavam em milissegundos passaram para segundos (D14 da F03, D12 da F05). O produto é o mesmo de `6f9f629`.
