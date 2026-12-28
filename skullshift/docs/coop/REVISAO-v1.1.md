# Modo Coop "O Elo Partido": revisão da v1.1

Documento do `coop-revisor` (28 de dezembro de 2026). Revisei o que entrou desde a v1 (`7d7e07c`, REVISAO-v1):

- coop v1.1 (`34ff4c9`): coop online pela sala e ressalvas R1 a R5;
- arte rodada 2 (`40ddceb`, `97b33e9`): arte do coop ligada no jogo;
- multiplayer rodada 2 (`40ddceb`, `534e301`): os dois salvam, PRÓXIMA FASE na mesma sala, caixotes, águas-vivas e
  maré determinísticos;
- qualidade rodada 3 (`d990d9c`) e a volta 1 das correções (`1e8eb01`, que entrou enquanto eu revisava): botão PASSA
  no toque, a forma volta pela fonte, aparar só com toque isolado, trilhas e sons, avisos, visão do Xamã;
- testes: `TESTES-v1.md` (volta 3, `bc6a8b4`), `docs/multiplayer/rodadas/2/VERIFICACAO.md` e
  `docs/qualidade/rodadas/3/VERIFICACAO.md`.

Usei o jogo congelado em http://localhost:5180. O `src/` dessa cópia é igual ao do repositório em `1e8eb01`
(`diff -r` vazio). Fiz pouco uso dele, porque o qa-verificador também roda robôs ali: um e2e do coop online e um teste
rápido dos três modos. Os scripts e as capturas do revisor ficaram no rascunho da sessão, fora do repositório. Não
mudei nenhum arquivo do jogo.

## Veredito: **APROVADO**

Nada bloqueia a v1.1. As cinco ressalvas da v1 fecharam. O modo história e o Versus seguem iguais no que depende do
coop. O coop segue determinístico, no teste de unidade e no e2e pela sala de verdade. O que sobra está no backlog
da v1.2, no fim deste documento.

## Ressalvas da v1 (R1 a R5)

| # | Situação | Evidência |
|---|---|---|
| R1 Geografia da visão do Xamã | **Fechada** | A legenda agora diz "Longe, do outro lado da ilha: uma nuvem roxa baixa. E uma caveira pequena embaixo dela." (`src/data/coop.ts:85`). O HISTORIA §6 (`:77-87`) explica: Minas e Bosque ficam a leste e Ossian a oeste, por isso "do outro lado". Recusa "no meio da ilha", porque daria a entender que Ossian está aonde o elo quer ir, e recusa "outro Ossian", porque inventaria cânone. A leitura oficial é Ossian, sem dizer o nome. Na qualidade R3-08, a figura `coop_vision` aparece com a legenda e some depois |
| R2 Gênero de Bolota | **Fechada** | GDD-COOP `:9` ("uma gnoma de funda"), HISTORIA `:22` e `:88`, `CoopScene.ts:107` e o cabeçalho de `data/coop.ts:5` dizem todos gnoma |
| R3 Volta 3 dos testes | **Fechada** | TESTES-v1, volta 3. Robôs **sem mexer na vida** venceram o troll no Fácil e no Padrão, com o robô simples e com o forte, 8 de 8 rodadas, todas na 1ª tentativa. `coop_2` foi vencida com passe de forma de verdade no c2 (`passes 1`). O aviso "+N / queda da dupla" foi capturado. A volta 3 também achou S2-5, S3-7 a S3-10 e S4-4 a S4-6 (situação na tabela de pendências) |
| R4 Corpo 40×60 na simulação | **Fechada** | MECANICAS `:473-476` diz que o corpo maior é de propósito e conservador, e que não se deve "corrigir" o número sem rodar `coopbalance.test.ts` de novo |
| R5 Detalhes de código | **Fechada** | `airStepUsed` saiu de `src/` (grep vazio). O comentário dos controles ficou sobre `COOP_DEVICES` e o do `TEAM_HINT` em cima dele (`CoopScene.ts:85-97`) |

## O que conferi

| Item | Resultado | Evidência |
|---|---|---|
| Compilação e testes | `tsc --noEmit` sem erros. Vitest: **88 arquivos e 919 testes verdes**, entre eles `coop`, `coopscene`, `coopboss`, `coopbalance`, `coophooks`, **`coopnet`** e **`sea-det`** | rodado no repositório (`1e8eb01`) |
| e2e do coop online | `scripts/multiplayer/e2e-coop-online.cjs --base :5180 --secs 25`, sem rede lenta: **PASSOU, 17 de 17**. Na sala: quem criou escolhe COOP e o convidado vê "COOP · FASE 2 · O Vau da Maré / PADRÃO · 8 vidas" antes de começar. `coop_2`: 12 resumos e **0 diferentes**, com 10 amostras de caixote iguais nas duas abas. Depois da queda e do recomeço (`hold`), 30 resumos e 0 diferentes, com 8 vidas e cenário 0 nas duas. No fim, as duas abas veem PRÓXIMA FASE, as **duas** gravam `coop_2` e `coop_3` roda na mesma `OnlineMatch` com 18 resumos e 0 diferentes. MAPA leva as duas ao mapa e desfaz a sala. `skullshift.desync` vazio, 0 erros de página | log no rascunho |
| Determinismo, leitura do código | As regras (`coop.ts`, `coopboss.ts`, `coopscene.ts`, `coopbalance.ts`, `coopLevels.ts`, `data/coop.ts`) não usam `Math.random`, `Date.now`, `performance.now`, `setTimeout` nem trigonometria. Mesmo assim, o que entrou na v1.1 conta passos e vai para o resumo: a fonte de forma (`srcIdle`/`srcArmed` em `coopscene.ts:664`), o prazo dos itens que o diretor solta (`stepsLeft`, `GameScene.spawnItem` com `stepped`, descontado em `tickItems`) e o aparar (`lastEdge`, `PARRY_GAP` em `coop.ts:698-704`). Os tempos de relógio real do online (`setTimeout` de 15 s no fim, a fala "sumiu" a cada 250 ms) só mostram coisas e decidem a saída depois do fim, fora da regra. O `Math.random` de `match.ts:410` é a semente, sorteada por quem cria a sala e enviada ao outro | grep + leitura |
| História intacta | Fase 1: 1 jogador (`skull`), `coop` indefinido, caixa de reserva ligada, 0 erros de página (fora o 404 conhecido). Os ganchos novos da `GameScene` ficam atrás de `this.coop`, `this.mode === 'coop'` ou `stepped` (só o diretor passa): `COOP_MUSIC`, `capY` do chefe, `coopNetEnd`, `coopNetLines` e `bossFighting` | teste rápido no :5180 + diff `7d7e07c..HEAD` |
| Versus intacto | 2 caveiras, `coop` indefinido, caixa de reserva ligada, 0 erros. No online, o "O AMIGO SAIU" e a vitória por W.O. continuam iguais fora do coop (`if (!this.coop)`). A multiplayer conferiu o Versus online com 0 diferenças (`online-determinism.cjs`) | teste rápido + VERIFICACAO multiplayer |
| Mudanças de outras equipes que mexem na história | Não vêm do coop e foram pedidas pelas próprias equipes. A fase de onda do voador deixou de ser `Math.random` e virou `(índice × 0,73) % 2` (`GameScene.ts`, multiplayer V1). Os caixotes e as águas-vivas passaram a usar `detmath`. O recife mudou no c0 (qualidade R3-09). Também mudou uma fala da revelação em `lore.ts` (qualidade R3-10). Nenhuma contradiz o cânone do coop | diffs |
| Coop no jogo | `coop_1`: Pico `goblin` e Bolota `gnome`, caixa de reserva desligada (no coop a RESERVA é o passe), 0 erros | teste rápido |
| Cânone nas falas novas | As falas do online (`COOP_ONLINE_LINES`, `data/coop.ts:260-274`) falam só do elo, que pesa e fica leve. Não falam de selo, coroa, memória nem do Xamã, e reforçam o pilar "leve para dois" | leitura |
| Qualidade R3-06 (coop) | A verificação devolveu porque a fala do troll ficava em `+130` e encostava na barra. A volta 1 desceu para `+200` (`GameScene.ts:1000`) e tirou a faixa "Vidas da dupla" durante a espera da câmera, que vira um aviso pequeno sobre quem está de pé (`coopscene.ts:877-885`, com teste). **Quem fecha é o qa-verificador** (a volta dele está rodando no :5180). Eu só conferi que o código e o teste entraram | `1e8eb01` |

## Pendências da volta 3 e das verificações (situação em `1e8eb01`)

| Item | Situação |
|---|---|
| S2-5 O leque some e a `coop_2` fica sem saída | **Corrigido no código** (fonte de forma, `coopscene.ts:590-616`, qualidade R3-02 aprovado com os testes (a) a (d)). Ainda falta ver no jogo com o robô (backlog B3) |
| S3-8 Falas cobrem o aviso da queda | Corrigido no código (fila de falas e faixa fora da arena), mais o R3-06 da volta 1. Falta a captura |
| S3-10 Corações no doc | **Fechado** (MECANICAS `:204` e a tabela da dificuldade: um golpe derruba) |
| S3-7, S3-9, S4-4, S4-5 | **Abertos**, no backlog |
| S4-6 e as observações 1 a 4 da multiplayer | Abertos no backlog da multiplayer. A obs. 2 (`online-lobby.cjs:72`) afeta a cobertura do Versus (B8) |

## Backlog da v1.2

Nenhum item bloqueia. Estão em ordem de prioridade.

| # | Problema | Dono | Arquivo / linha |
|---|---|---|---|
| B1 | **O doc e a simulação dão folga demais no pulo da investida.** No jogo, o pulo duplo passa com ±2–3 quadros (medido na volta 3: 187–190 px, ~14–16 quadros acima dos 170). O MECANICAS diz ±6 f, e o robô "dupla média" do `coopbalance` erra ±6 f com uma física de pulo própria. Então a tabela de tentativas do §6.1 (2,4 no Fácil e 3,8 no Padrão) pode estar otimista para gente de verdade. Primeiro alinhar a física de pulo da simulação com a do jogo (inclusive o corte do 1º pulo, `cutJumpVy`), depois rodar o `coopbalance.test.ts` de novo e então decidir se `chargeH` muda | coop-mecanicas, programador-jogo | `docs/coop/MECANICAS.md:451` e `:445`; `src/game/coopbalance.ts:177` e `:223-240` |
| B2 | **`coop_2` c2: o lagarto e a saída do 2º caixote são difíceis** (S3-7). O 1º golpe joga o lagarto na água, e o pulo do 2º caixote para a margem falhou em 3 de 5 vezes. Sugestão: lagarto um tile mais longe da água e margem direita um tile mais perto | level-designer | `src/game/coopLevels.ts:162` (`enemies: [[2, 'lizard_tide']]`), cenário 2 |
| B3 | **Volta 4 dos testes no HEAD.** (a) S2-5: perder o leque de propósito e ver ele voltar na fonte `[2,1,1]` em ~3 s. (b) Captura de S3-8 e R3-06 no chefe. (c) O caminho rápido do c1 (degrau no caixote). (d) Rodar `coop_1` e `coop_boss` online, que o e2e da multiplayer não cobre | testador | `scripts/coop/volta3-coop2.cjs`, `volta3-online.cjs` |
| B4 | **O e2e do coop online cobre só `coop_2` → `coop_3`.** Falta `coop_1` (degrau, câmera) e o chefe com o final (`coop:ending` nas duas abas). Também falta um `startLocalMatch({ mode: 'coop' })` no devtools, para testar o determinismo do coop com CPU lenta como o Versus já faz | multiplayer | `scripts/multiplayer/e2e-coop-online.cjs`; `src/net/devtools.ts` |
| B5 | **Sala do convidado:** depois de ligado, o título continua "DIGITE O CÓDIGO DA SALA DO AMIGO", e os nomes aparecem como "Player 1" sem tradução (S4-4) | programador-ui | `src/scenes/OnlineScene.ts:423-429` (`joined()`) |
| B6 | **Sala em retrato:** as setas ◀ ▶ encostam na borda em zigue-zague (S4-5) | programador-ui | `src/scenes/OnlineScene.ts:255` (`ax = 560`) |
| B7 | **Regras novas fora do MECANICAS.** O aparar com toque isolado (`PARRY_GAP` = 18 passos) não está na linha do contra-golpe. A fonte de forma (`SOURCE_F` = 180) só está no FASES §40 e §149. Pôr as duas no MECANICAS, que é onde ficam os números | coop-mecanicas | `docs/coop/MECANICAS.md:377`; `src/game/coop.ts:698-704`; `src/game/coopscene.ts:584-616` |
| B8 | **O e2e do lobby não testa mais o Versus.** O `ArrowRight` "troca a fase" agora troca o modo para COOP | multiplayer | `tests/e2e/online-lobby.cjs:72` |
| B9 | **O anel do balão cobre a borda de um balão de fala aberto** no canto de cima à direita (observação da qualidade R3) | programador-ui | `src/ui/coophud.ts` |
| B10 | **Sobras pequenas:** o parâmetro `_seat` ficou sem uso em `coopSeatArgs` e `coopMapData`, e os testes V5 de `match.test.ts` às vezes passam do prazo na suíte inteira (`measure(5)` pode levar 8 s) | multiplayer | `src/net/match.ts:80` e `:85`; `src/net/match.test.ts:39` |
| B11 | **Save do convidado não testado separado.** As duas abas do `?online=local` dividem o `localStorage`, então "os dois salvam" foi provado pela gravação de cada aba, não por dois saves. Uma ponte de `localStorage` entre dois contextos do navegador fecharia isso | multiplayer / testador | `src/net/localstore.ts` |

## Resumo para o orquestrador

APROVADO. R1 a R5 fechadas. 919 testes verdes, com `coopnet` e `sea-det`. O e2e do coop online passou 17 de 17 no
:5180, com 0 divergências. A história e o Versus não mudaram no que depende do coop. O R3-06 da qualidade (fala do
troll) espera a volta do qa-verificador. O backlog da v1.2 tem B1 a B11, e a prioridade é B1 (a folga do pulo da
investida: o doc e a simulação dizem ±6 f, o jogo dá ±2–3 f).
