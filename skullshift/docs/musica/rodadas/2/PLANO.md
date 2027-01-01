# Rodada 2: sete escolas

Alvo: arranjos de jogos clássicos e famosos, com **pluralidade**. O dono gostou das composições da rodada 1 e sentiu falta de
variedade de instrumentos; citou **Mario Kart World** (cada lugar tem gênero e banda próprios, som de gente tocando junto).

## Regras
- **Não refaça o que agradou.** Mude composição só onde o seu estudo (`escolas/`) ou a crítica mostra um ganho claro: refrão que falta,
  baixo sem desenho, fase sem silêncio, chegada sem preparo, parte forte que demora mais de 45 s. Em cada música, diga o porquê.
- **Até 6 músicas com mudança grande por escola**; nas outras, só retoque ou nada. Escolha as que mais aparecem no jogo.
- **Instrumentos:** reveja os conjuntos dos seus mundos. Fases vizinhas com cantores diferentes; algumas com pouca gente; o arranjo pode
  trocar de instrumento entre voltas (`leadAlt`, `leadIn`). Nenhum instrumento fora da região (o teste acusa).
- Nenhum trecho reconhecível de música existente (6 notas com intervalos e ritmo iguais já devolve). Nada estridente.
- Motivo de cada mundo continua. Menu: não tocar. Só Ossian e o Xamã Hex têm voz no jogo; música não usa canto com letra.
- Só os seus arquivos. Motor, `base.ts`, `volumes.ts`, testes: peça no relatório. Sem commit, sem build, sem rodar `--volumes`.
- Meça: `analisar.mjs`, `mesa.cjs <tema>` (e `--tenso` em luta e voo): canto-resto acima de -4 dB. Comandos de até 1 min, um por vez.

## Donos
| Escola | Temas | Conjuntos |
|---|---|---|
| Kondo | `mare.ts`, `pradaria.ts`, `world.ts` | `mare-pradaria.ts` |
| Shimomura | `boss.ts`, `boss-base.ts` | `chefes.ts` |
| Uematsu | `flight.ts`, `voo-*.ts`, `centro.ts`, `final.ts` | `voos-centro.ts` |
| Raine | `ceu.ts`, `bosque.ts` | `ceu-bosque.ts` |
| Santaolalla | `teias.ts`, `minas.ts`, `story.ts`, `memory.ts` | `teias-minas.ts` |
| Yamamoto | `forja.ts`, `versus.ts`, `boss-forca.ts` | `acao.ts` |
| Nakamura | `lagoa.ts`, `reino.ts` | `lagoa-reino.ts` |

Relatório de cada escola: `criacao/<escola>.md`, até 70 linhas: o que mudou, por quê, medida antes e depois, pedidos ao motor.
