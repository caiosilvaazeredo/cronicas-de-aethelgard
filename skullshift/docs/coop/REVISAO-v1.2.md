# Modo Coop "O Elo Partido": revisão da v1.2

Documento do `coop-revisor` (28 de dezembro de 2026). O que revisei:

- produção da v1.2 no commit `41f3bcd`: o backlog B1 a B11 da `REVISAO-v1.1.md` e os achados da qualidade R4 que o
  coop tratou (C20, SEN4-01, FOR4-02, C1/C5, N23, VIS-18, VIS-19, VIS-20, VIS-22, QI4-05 e SOC-19);
- as correções da volta 4, que estão na árvore de trabalho e ainda não têm commit:
  - S2-6: o caixote do mar leva junto quem está em cima (`src/game/sea.ts` `carry`, com `src/test/sea-carry.test.ts`);
  - S4-9: a fonte do leque arma também com a forma no cenário (`coopscene.ts` `formSources`);
  - S4-11: o gatilho `'split'` só vale com o da frente em forma, e o falante é lido na hora da fala (`splitAhead`);
- os testes: `TESTES-v1.md` "Volta 4" e `validacao/coop/v1/volta4/`;
- as medidas do MECANICAS §6.1.

A árvore também tem mudanças de outras equipes (qualidade R4: `hurtPlayer` no mar, `tightBack`, picareta; e
multiplayer R3: `net/*`, `ready.ts`, `link.ts`). Não as revisei. Só conferi que elas não quebram o coop: o coop não
passa `hurtPlayer` ao `SeaSystem`, então no coop o perigo do mar continua derrubando, e `tightBack` fica desligado no
coop. Não mudei nenhum arquivo do jogo. Os scripts que rodei e as capturas ficaram no rascunho da sessão.

## Veredito: **APROVADO**

Nada bloqueia a v1.2. O backlog B1 a B11 fechou. Os achados R4 do coop entraram com teste. Das três correções da
volta 4, a S2-6 eu conferi no jogo e a S4-9 e a S4-11 têm teste de unidade. O que sobra é documentação e
acabamento, e está no backlog da v1.3.

## O que conferi

| Item | Resultado | Evidência |
|---|---|---|
| Compilação e testes (árvore de trabalho) | `tsc --noEmit` sem erros. Vitest: **97 arquivos e 1004 testes verdes**, entre eles `coop`, `coopscene`, `coopbalance`, `coophooks`, `coopnet`, `sea-det` e **`sea-carry`** | rodado no repositório |
| S2-6 no jogo | Rodei `scripts/coop/volta4-caixote.cjs` com a árvore de trabalho (vite :5199), 2 vezes. Nas duas, a rodada válida levou a dupla junto **da maré baixa até a alta**: o caixote foi de y 480 a 400, os pés acompanharam o topo de 472 a 393, e ninguém virou balão. Na volta 4, sem a correção, 4 de 5 esperas caíam. A rodada 1 do script falhou nas duas execuções porque o teleporte pôs a dupla dentro do caixote e ela caiu antes da maré (problema do script, ver D6). 0 erros de página | log no rascunho |
| S2-6 e o online | `carry` só usa a posição dos lutadores e o topo inteiro do caixote (`triBob` por passo). `sea-det` e `coopnet` seguem verdes. `sea.ts` vale também para a história, onde o jogador agora é levado pelo caixote. Isso é uma melhora e não muda nada no cânone | leitura + testes |
| S4-9 | Com a forma no cenário (o inimigo que a solta, ou o item no chão), `formOnField` arma a fonte e segura a contagem. Se o lagarto morre na água sem soltar o leque, o leque volta em `SOURCE_F` passos. A fonte continua sem soltar nada no começo da fase. O teste novo de `coopscene.test.ts` cobre o caso | leitura + teste |
| S4-11 | `splitAhead()` pede os dois vivos, a `COOP_SPLIT_PX` ou mais um do outro, e o da frente numa forma. O falante é quem está atrás **agora**. O teste novo cobre três casos: sem forma, forma com quem ficou atrás, e troca de lugar. Fica fora do hash (é só apresentação) e depende só do estado da regra | leitura + teste |
| B1 (física do pulo e `chargeH`) | A simulação usa a física do jogo (gravidade 1500, pulo 580, 2º pulo ×0,88, `cutJumpVy`). `chargeH` passou de 170 para 160. MECANICAS §6.1: Fácil 1,9, Padrão 3,3 e Difícil 7,0 tentativas, dentro da faixa do `coopbalance.test.ts` (Fácil 1,7–3,2 e Padrão 3–5,2). O jogo confirma o número da simulação: os dois toques de "10 f" passam (pico 172–177 px), e menos de ~9 f não passa | MECANICAS §6.1, TESTES volta 4 |
| B2, N23 e FOR4-02 (`coop_2` c2) | O vão agora tem 10 tiles e o 2º caixote encosta na margem direita. O Pico não tem arrancada no coop (`noDash`). Com passe: **vencido 2 de 2**. Sem passe: **0 de 6**, e `dashUntil` ficou em 0 o tempo todo. A placa nova manda passar a forma. Assim o c2 só se vence em dupla, que é o pilar | TESTES volta 4 |
| B3 (volta 4) | (a) O leque volta em 2,88 s. (b) "QUEDA DA DUPLA +10" se lê, sem a faixa na arena. (c) O caminho rápido do c1 funciona, mas esbarrava no S2-6, que agora está corrigido. (d) `coop_1` e `coop_boss` online passaram | TESTES volta 4 |
| B4 e B11 (e2e online e save) | `e2e-coop-online.cjs`: **31 de 31**, 0 divergências, de `coop_1` ao chefe, com `coop:ending` nas duas abas. A ponte de `localStorage` (`__netdevBridge`) dá a cada aba o próprio save, e os dois salvam. O devtools já tem `startLocalMatch` com coop | TESTES volta 4; `localstore.ts`, `devtools.ts` |
| B5, B6, QI4-05, SOC-19 e VIS-22 (salas e telas em pé) | O convidado vê "LIGADO À SALA DO AMIGO" e "JOGADOR 1" (`peerLabel`). As setas ficam na largura útil (`EDGE` 54). Em pé, a tela da dupla e o mapa ficam dentro das bordas | `em-pe-*.png`, `coop-online-sala-convidado.png` |
| B7 (regras no MECANICAS) | `PARRY_GAP` está na linha do contra-golpe, e a fonte de forma tem linha própria (`:106`). Ainda há detalhes desatualizados, ver D1 | MECANICAS |
| B8 (lobby) | `online-lobby.cjs` roda VERSUS (troca a fase) e COOP (troca o modo). Não foi rodado de novo na volta 4 (D7) | diff |
| B9 e VIS-20 (HUD) | O anel do balão desvia das falas, e o selo "PASSA" mostra a tecla pelo nome | `coophud.ts` |
| B10 | `_seat` fica de propósito, com comentário (`match.ts:83`). `waitFor` mede o prazo pelo relógio | diff |
| C20 (aparar com trava) | `PARRY_LOCK` = 24 passos depois de uma janela que fechou sem aparar. Uma aparada boa não trava. O valor entra em `coopValues` e em `cloneCoop` | `coop.ts` |
| SEN4-01 (degrau varrido) | `feetPrev` entra no hash. Na volta 4, 17 de 17 pulos acionaram o degrau | `coop.ts`; TESTES volta 4 |
| C1/C5 (falas com gatilho) | 'pass' e 'split' funcionam com os falantes relativos `x`/`f`. A fala "Pegou?" nunca saiu sem passe. As falas novas estão traduzidas nos 11 idiomas e falam só do elo e da forma, sem tocar no cânone | `data/coop.ts`, `locales/*.json` |
| Troll no jogo | Os robôs, simples e forte, venceram na 1ª tentativa nas 4 rodadas e com dois toques de 10 f | TESTES volta 4 |
| Determinismo, leitura do código | As regras e as correções novas (`carry`, `formSources`, `splitAhead`) não usam `Math.random`, relógio nem trigonometria | grep + leitura |

## Backlog da v1.3

Nenhum item bloqueia. Estão em ordem de prioridade.

| # | Problema | Dono | Arquivo / linha |
|---|---|---|---|
| D1 | **Documentação atrasada em relação ao código.** (a) `MECANICAS.md:380` ainda diz que a investida "acerta só até 170 px", mas agora são 160. (b) `MECANICAS.md:106` diz que a fonte "só arma depois que a forma esteve com a dupla", e o S4-9 mudou isso: agora também arma com a forma no cenário. (c) A trava `PARRY_LOCK` = 24 (C20) não está na linha do contra-golpe (`:378`). (d) O gatilho 'split' com forma (S4-11) só está no comentário de `data/coop.ts`. (e) `FASES.md:40-41`, `:188-192` e `:222` ainda dizem "exceto Pico com arrancada", mas no coop o Pico já não tem arrancada (FOR4-02) | coop-mecanicas, level-designer | `docs/coop/MECANICAS.md`, `docs/coop/FASES.md` |
| D2 | **Commit das correções da volta 4.** As mudanças em `sea.ts`, `sea-carry.test.ts`, `coopscene.ts`, `coopscene.test.ts` e no comentário de `data/coop.ts` estão só na árvore, misturadas com as da qualidade R4 e da multiplayer R3. Precisam de um commit separado, com só os arquivos do coop | orquestrador | árvore de trabalho |
| D3 | **Confirmar o `carry` em quadros lentos e na descida.** O `carry` move `sprite.y` e `body.y`. Num quadro em que a física dá um passo, o `Body.postUpdate` do Phaser 3.90 soma ao sprite a diferença `position − prevFrame`, que já inclui esse `dy`. Pela leitura, o lutador anda o dobro e depois a gravidade o acerta. Nas minhas rodadas os pés ficaram no topo (+1–2 px), então na prática não atrapalha. Falta medir na descida, com a CPU lenta (passos de maré maiores), e de preferência mover só o corpo ou só o sprite | programador-jogo | `src/game/sea.ts:354-362` |
| D4 | **S4-10.** No chefe, o balão de fala do alto à esquerda encosta na barra do troll e cobre a marca "I" | programador-ui | `src/ui/coophud.ts` / `GameScene.ts` |
| D5 | **S4-13.** No fim de fase online, o convidado lê "esperando Player 1…". Falta usar o mesmo `peerLabel` da sala | programador-ui / multiplayer | `src/scenes/GameScene.ts:1064` |
| D6 | **Volta 5 dos testes.** (a) Rodar de novo o caminho rápido do c1 da `coop_2` (degrau no caixote na maré alta) com o S2-6 corrigido, e conferir a alavanca e a escada azul, que não foram testadas. (b) Corrigir o teleporte da rodada 1 de `volta4-caixote.cjs`: ele põe a dupla dentro do caixote, e ela cai antes da maré. (c) O S4-9 no jogo: matar o lagarto na água antes de pegar o leque | testador | `scripts/coop/volta4-caixote.cjs`, `volta4-coop2.cjs` |
| D7 | **Rodar `tests/e2e/online-lobby.cjs` nos dois modos** (B8, que foi reescrito e não rodou na volta 4) | multiplayer / testador | `tests/e2e/online-lobby.cjs` |
| D8 | **S4-12.** Em pé, a tela da dupla tem um vazio grande entre "8 VIDAS DA DUPLA" e as dicas. Com toque, as etiquetas de tecla (X, T, ENTER, H, O, ESC) continuam nos botões | programador-ui | `src/scenes/CoopScene.ts` |
| D9 | **Medir de novo o §6.1 só se o troll mudar.** Os robôs da volta 4 vencem na 1ª tentativa no Padrão, e a dupla média simulada precisa de 3,3. Isso é o esperado: os robôs pulam no aviso e não erram a hora. Vale uma rodada com jogadores de verdade antes de mexer em `chargeH` de novo | coop-mecanicas | `docs/coop/MECANICAS.md` §6.1 |

## Resumo para o orquestrador

APROVADO. B1 a B11 e os achados R4 do coop estão fechados. A árvore de trabalho passa no `tsc` e nos 1004 testes. O
S2-6 conferi no jogo: em 2 de 2 rodadas válidas o caixote levou a dupla da maré baixa até a alta. O S4-9 e o S4-11
fecharam com teste. O backlog da v1.3 tem D1 a D9, e a prioridade é D1 (documentação: 170 → 160, armar da fonte,
`PARRY_LOCK`, arrancada no FASES) e D2 (commit só do coop).
