# Achados da família `hud` — rodada 1

Telas: partida, partida_vs, pausa, pausa_sair, foto, voo, chefe, derrota, vitoria_vs, faixa (só pt-BR).
Medidas em px de CSS. "Pela conta" = lido no código, sem foto que mostre; confirmar ao corrigir.

**Cobertura que faltou nesta rodada**
- `foto` não abriu em nenhum aparelho: `openPhoto()` sai na hora sem a pausa aberta (`UIScene.ts:740`), e as 10 fotos são a partida comum. Em `telas.cjs:25`, usar `u.openPause();u.openPhoto()`.
- `pausa_sair` é igual a `pausa`: a pergunta SIM/NÃO só existe no online (`UIScene.ts:501`).
- `chefe` chama só a barra, sem chefe na fase. A dica de voo por cima da barra é efeito do teste: no jogo ela some com o chefe (`shmup.ts:470`). Não é achado.
- O giro com a tela aberta não foi fotografado.

### HUD-01 — Girar o aparelho na pausa deixa o menu fora da tela
**Gravidade** S1 · **Onde** pausa, configurações abertas pela pausa e modo foto; todo celular e tablet · **Evidência** pela conta: em pé (390×844) o painel fica centrado em y ≈ 1118; deitado a tela só tem 720 de altura. O véu cobre tudo e não sobra CONTINUAR para tocar; só girando de volta.
**Causa** `src/main.ts:146`: `getScenes(true)` só devolve cenas em `RUNNING`; com a pausa a `game` está em `PAUSED`, `relayout()` não é chamado, mas `setGameSize` já mudou o canvas. A pausa também se perde se a `ui` for relançada (`UIScene.ts:121`, `GameScene.ts:1163`).
**Proposta** Incluir a `game` pausada (`scene.isPaused('game')`) no laço. Em `relayout`, guardar se a pausa estava aberta e `pauseSel`, fechar a foto antes (restaurando zoom e filtro), relançar a `ui` e reabrir a pausa na mesma linha. Com as configurações abertas, manter a `ui` pausada por baixo. Testar com `--giro --telas pausa,foto`.

### HUD-02 — Versus em pé: metade do mundo sem céu e o herói no escuro
**Gravidade** S1 · **Onde** partida_vs e vitoria_vs em cel-em-pe-pequeno e tablet-em-pe · **Evidência** `partida_vs__tablet-em-pe`, `partida_vs__cel-em-pe-pequeno`: céu e água só no meio, faixas escuras dos lados; no tablet o P1 está inteiro na parte escura; heróis minúsculos; placa com 2,4 px.
**Causa** `config.ts:115`: `bandH` cai para 380 (tablet) e 476 (celular), zoom 0,56 e 0,70, e a câmera mostra 2290 e 1829 px de mundo. O fundo tem só `W` = 1280 (`level.ts:4251`). Com `halfView` > 640 o `Clamp` de `GameScene.ts:1159` recebe mínimo maior que o máximo e joga a câmera até 505 px para a direita.
**Proposta** (1) Em `cameraTarget` e `goScreen` (`:1414`), se `halfView >= W/2`, usar `a + W/2`. (2) Se zoom < 1, `setViewport` de largura `W*zoom` centrada: uma tela exata de mundo, com a cor do painel dos lados. (3) Dar mais altura à faixa: painel mínimo de 520 para 440 no celular pequeno (zoom 0,82). O versus dividido é local; o online não muda.

### HUD-03 — Girar durante a luta apaga a barra do chefe, as vidas e o fim do desafio
**Gravidade** S1 · **Onde** qualquer fase, ao girar · **Evidência** pela conta.
**Causa** `relayout()` relança a `ui`, e `create()` só refaz HUD, reserva e vitória (`UIScene.ts:181-196`). `setLives`/`setHearts` só são chamados no começo da fase e ao morrer (`GameScene.ts:752-755`, `:2441`, `:3747`); `showBossBar` só na entrada do chefe (`boss.ts:226`, `flight/boss.ts:254`); `showGoalFail` com `hold` 0 só no fim (`GameScene.ts:4604`, `:4660`), e com ele somem JOGAR DE NOVO e MENU.
**Proposta** Guardar na `GameScene` o último estado de interface (vidas, corações, barras 1 e 2 com nome, cor, partes e fração, derrota fixa, escolha aberta) e reaplicar no fim do `create()`, sem animação.

### HUD-04 — Modo foto em pé: botões passam da largura
**Gravidade** S2 · **Onde** foto; 4 aparelhos em pé e, nos textos, celulares deitados · **Evidência** pela conta: fileira de 1403 px num canvas de 1280, 62 px cortados de cada lado (quase metade do botão −, um quinto do VOLTAR). Altura dos botões: 27 px em 320×568. Deitado no toque aparece "setas / WASD… Enter salvar" com 7,8 px.
**Causa** `UIScene.ts:746-772` (`s = 1.6`, larguras fixas) e `:750` (dica de teclado sem olhar o aparelho).
**Proposta** Em pé, duas fileiras: − + FILTRO em cima, SALVAR FOTO e ◀ VOLTAR embaixo, altura `tapSize(58,44)`, com `fitInto` por fileira. Mostrar a dica de teclas só com `hasKeyboard()`; no toque, "Arraste para mover". Ajustar o limite do arrasto (`:891`) à nova altura.

### HUD-05 — Linhas da pausa pequenas demais para o dedo
**Gravidade** S2 · **Onde** pausa; celulares e dobrável · **Evidência** `pausa__cel-em-pe-pequeno`; linha de 25 px (320), 26 (dobrável), 30 (390), 32–34 (deitado). REINICIAR FASE encosta em SAIR PARA O MAPA, e os dois agem no primeiro toque. Letra de 10 px em 320×568. Em pé o painel usa 760 de 1280 px.
**Causa** `UIScene.ts:523-540`: `rh`, `pw` e fontes fixos.
**Proposta** `rh = tapSize(alturaBase, 44) + 12`; em pé `pw` 1080 e letra `fpx(40,14)`. Deitado, limitar `rh` a `(700 - 130) / linhas` (5 linhas: 96; o sem fim tem 7: 81, ainda 36 px). Agir em `pointerup` nas linhas de reiniciar e sair.

### HUD-06 — MENU, único jeito de pausar no toque, tem 20 a 26 px de altura
**Gravidade** S2 · **Onde** todas as telas de jogo; celulares e dobrável (versus em pé: 17–21) · **Evidência** medida "dedo Graphics" 25/26/20/25/22; letra 7,8–9,9 (6,5 no versus em pé). Deitado fica a cerca de 4 px da borda de baixo, na área do gesto do sistema.
**Causa** `UIScene.ts:190-194` (escala 0,7 deitado, 1,2 em pé) e `:113` (dividido).
**Proposta** No toque, área de toque de 44 px (`tapSize(48,44)`) maior que o desenho; escala 0,95 deitado, com y ≈ 668 para sobrar 8 px embaixo; em pé escala 1,6 no mesmo lugar (à direita ficam moedas e corações) e a folga de `placeLives` (`Hud.ts:217`) de 96 para 120. No dividido, escala 1,5 e área de 44. Computador igual.

### HUD-07 — Versus deitado: botões por cima dos heróis e do chão
**Gravidade** S2 · **Onde** partida_vs em cel-deitado-pequeno, cel-deitado, tablet-deitado · **Evidência** `partida_vs__cel-deitado`: PEGA do P2 cobre o guarda-chuva caído e encosta no herói; DEF, PULA e PEGA cobrem a faixa de chão onde se anda; letras de 8,9–9,2 px.
**Causa** `touch.ts:73-81` (`LANDSCAPE_HALF`): topo do PEGA em y = 444, com os pés em ~472. O coop já foi corrigido (`:87`), o versus não.
**Proposta** Tudo abaixo de y 510, sem sobrepor (folga ≥ 14): left 56,660,r44 · right 160,660,r44 · crouch 108,560,r42 · guard 212,560,r42 · jump 264,660,r46 · pick 316,560,r42 · attack 374,660,r50. Todos com 44 px ou mais em 667×375, e o MENU continua livre.

### HUD-08 — Dica do voo escondida atrás do retrato e falando de teclas
**Gravidade** S2 · **Onde** voo com toque; deitado (3 aparelhos) coberta, em pé encosta na montaria · **Evidência** `chefe__cel-deitado`: "↑↓←→ voar / segure ATACAR…" sob o disco, OSSIAN e as vidas; em `chefe__cel-em-pe` a placa toca o círculo do herói.
**Causa** `src/game/shmup.ts:459-470`: canto de cima à esquerda, supondo o retrato embaixo, mas no toque ele sobe (`Hud.ts:63`). O texto é o mesmo para todo aparelho.
**Proposta** No toque deitado, x = 330 e y = 60 (depois das vidas). Em pé, colada no pé da faixa do mundo. Texto do toque: "Arraste o manche para voar · Segure TIRO · GRITO: grito sônico"; no controle, os botões dele. Letra `fpx(18)`.

### HUD-09 — Faixa de abertura do voo cobre o herói em pé
**Gravidade** S2 · **Onde** voo nos 4 aparelhos em pé · **Evidência** `voo__cel-em-pe`, `voo__tablet-em-pe`: a frase passa por cima do cavaleiro no começo da fase.
**Causa** `UIScene.ts:257-261`: frase a 175 px acima do meio da faixa, e no voo o herói começa nessa altura.
**Proposta** Em pé, na fase de voo, ancorar no alto da faixa: título em `hudH + 90`, frase em `hudH + 140`. Com duas linhas no título, descer a frase pela altura real dele.

### HUD-10 — Letras do HUD, da barra do chefe e das faixas abaixo do mínimo
**Gravidade** S2 (grave em pé) · **Onde** celulares e dobrável; RESERVA também em tablet-deitado e janela-quadrada · **Evidência** OSSIAN e "x ∞" 7,5–9,1; RESERVA 5–7 (9,1 na janela, 10,4 no tablet); nome do chefe 7,5–10,8, I/II/III 5,9–9,2; motivo da derrota 8,5–10,4; frase da faixa 10–10,8; vitória do versus 6,5–7,9; PEGA e DEF 9,5–10,9.
**Causa** tamanhos fixos: `Hud.ts:69,142,145`; `UIScene.ts:957,962` (chefe), `:411` (derrota), `:265` (faixa), `:1434` (vitória); `touch.ts:303`.
**Proposta** `fpx(base, 11)` nas etiquetas e `fpx(base)` nas frases. Botões de toque: `max(r*0.42, legible(20,11))`, limitado a 1,7r de largura. Derrota e frase com quebra de linha em vez de `setScale`, e altura da faixa calculada pelo texto. Em pé, subir disco, nome e vidas juntos: a metade direita do topo está vazia.

### HUD-11 — RESERVA: texto maior que a caixa e caixa pequena para o dedo
**Gravidade** S2 · **Onde** fases com reserva; todos os aparelhos no texto, celulares e dobrável no toque · **Evidência** estouro 35>28, 37>29, 31>27, 54>43, 61>54; caixa de 23 a 29 px, e tocar nela é como se solta o item.
**Causa** `Hud.ts:124-149`: caixa de 54 px (deitado) ou 90 px (em pé), área de toque igual ao desenho.
**Proposta** No toque, `rs` 5 deitado (90 px, 47–49 na tela) e 7 em pé (126 px) com área `tapSize(size,44)`. Trocar o texto pelo desenho quando não couber em 11 px. Refazer a conta de `placeLives` com o novo tamanho.

### HUD-12 — Versus em pé dividido não mostra a reserva
**Gravidade** S2 · **Onde** partida_vs nos 4 aparelhos em pé · **Evidência** `partida_vs__cel-em-pe`: sem caixa; deitado ela aparece. O item é guardado, mas não se vê nem se solta pelo HUD.
**Causa** `UIScene.ts:102-109`: `Hud` criado sem `reserve` e `setReserve` vazio; `Hud.ts:123` pula o estilo `split`. `reserveOn` vale no versus (`GameScene.ts:536`).
**Proposta** Caixa de `rs` 6 (108 px) depois do nome, em x ≈ 620–700, com área de toque de 44 px dentro da faixa de cada jogador e girada no P2; repassar `setReserve` para h1 e h2.

### HUD-13 — Botões da vitória do versus em pé pequenos num painel vazio
**Gravidade** S2 · **Onde** vitoria_vs em celulares em pé e dobrável · **Evidência** 20–24 px de altura, letra 7,5–9,1 e REPLAY 6–7,3, com mais da metade do painel vazia embaixo.
**Causa** `UIScene.ts:1329-1330,1360-1366`: escala 1,15 (REPLAY 0,92) numa fileira só.
**Proposta** No dividido, JOGAR DE NOVO e MENU lado a lado com escala 2 e REPLAY na segunda fileira, centrados no painel. Em 320×568 o desenho mede 34 px na tela: completar com área de toque de 44 (176 px do jogo); as duas fileiras ocupam 352 px e cabem até no painel de 440 do HUD-02.

### HUD-14 — Barra do chefe fora do lugar e margens curtas
**Gravidade** S3 · **Onde** barra: em pé e deitado no toque; margens: deitado no toque; vazio: dobravel-em-pe · **Evidência** em pé a barra desce uma folga de topo a mais (118 px do jogo em 390×844, 144 em 320×568), mais perto das falas. Deitado, com 3 ou mais vidas desenhadas, a RESERVA passa de x 284 e entra no nome do chefe (pela conta). O disco do retrato fica a ~1 px da borda esquerda. No dobrável sobram ~51 px vazios em cima e embaixo.
**Causa** `UIScene.ts:965` soma `topPad` a `hudH`, que já o inclui (`config.ts:95`); o mesmo em `coophud.ts:228`. `Hud.ts:77` (x 58, disco de 114 px). `config.ts:80` limita a altura a 2900.
**Proposta** `y = hudH + 56` nos dois arquivos. No toque deitado, disco em x = 74 e barra do chefe à direita da RESERVA (centro em W/2 + 90) ou mais estreita. Limite de altura de 2900 para 3300.

## O que está bom
- Nada cortado na pausa: o painel cabe inteiro nos 10 aparelhos.
- Em pé com 1 jogador, HUD, mundo e botões dividem bem a altura, e nenhum botão cobre o jogo.
- Os botões de toque não se sobrepõem em nenhum aparelho; no solo deitado ficam sobre a água, fora do herói.
- Manche, TIRO e GRITO são grandes e não cobrem a montaria no começo do voo.
- A faixa de derrota cabe em todos, com título forte. Computador e ultralarga têm o mesmo HUD.
- As teclas R, ENTER e V dos botões da vitória só aparecem sem toque.
