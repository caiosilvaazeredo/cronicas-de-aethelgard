# Rodada 1 · família `modos` (coop, poderes, online, Oficina, editor)

Vistas as 12 pranchas da família (12 telas × 10 aparelhos, pt-BR). Medidas em px de CSS, salvo "px do jogo".
Escala k: 667×375 = 0,521; 844×390 = 0,542; 320×568 = 0,25; 390×844 = 0,305; 344×882 = 0,269.
"Pelo código" = não há foto do caso; a conta ou a leitura está escrita no achado e precisa ser confirmada na tela.
Não vistos: outros idiomas, teclado do celular aberto, giro do aparelho, sala online de quem criou e modo dividido.

### MOD-01 — Girar o aparelho em Poderes e Online deixa a tela com a arrumação antiga
**Gravidade** S1 · **Onde** `poderes`, `online`, `online_codigo` (todo celular e tablet); versão leve em `coop_*`
**Evidência** pelo código, sem foto. Em 390×844 o LUTAR/VOLTAR fica em y = HH − 120 = 2650; ao deitar, o canvas passa a 720 de altura e os botões ficam fora dele. No sentido contrário, a arte de 720 px fica no alto de um canvas de ~2770.
**Causa** `src/main.ts:149`: a lista de cenas redesenhadas não tem `loadout` nem `online`. O `coop` está na lista, mas recomeça com o `lastData` de quando abriu (`CoopScene.ts:171-182`): perde o controle trocado, a dificuldade trocada, a fase em foco no mapa e a frase em que a conversa estava.
**Proposta**
- `loadout`: entrar na lista; guardar em `lastData` os `picks`, `cursor` e `test`, e o `init` lê de volta.
- `online`: **não** usar `restart` (o `shutdown` fecha a sala, `OnlineScene.ts:139-145`). Criar `relayout()` que refaz o fundo e a etapa atual mantendo `room`, `match`, `code`, `mode`, fase, dificuldade e o texto de status. Com o amigo já ligado, repor COMEÇAR no lugar de CONVIDAR; no convidado, repor `joined()` e a última escolha recebida.
- `coop`: atualizar `lastData` em `cycleDevice`, `swap`, `cycleDiff`, `setSel` e a cada frase (`showLine`, `:693`).

### MOD-02 — Poderes do duelo: lista ilegível e linhas finas demais para o dedo
**Gravidade** S1 · **Onde** `poderes`, 5 celulares (linhas também no tablet deitado)
**Evidência** `pranchas/poderes.jpg`. Nome do poder: 5,8 (320), 6,2 (344), 7 (390), 8,9 e 9,2 (deitado). Linha tocável: 18 deitado, 22 a 27 em pé, 27 no tablet deitado. Descrição do poder: 6,5 a 8,7. Em 390×844 sobra um vazio de ~30% da altura logo abaixo da lista.
**Causa** `LoadoutScene.ts:159` (`rowH` 92/38 fixo), `:190` (23/17 px), `:65` (26/16 px), `:194` (zona = linha).
**Proposta** só no toque; computador igual.
- Deitado: cada jogador com 2 colunas × 5 linhas, célula de 265×78 px do jogo (~41 CSS), letra `fpx(17, 11)` em até 2 linhas, caixa de texto de 200 px do jogo. A lista ocupa y 162 a 552.
- Em pé: `rowH = clamp((HH − 836) / 10, 80, 150)`: ~143 px do jogo em 320×568 (36 CSS, o máximo sem rolar) e 150 em 390×844 (46 CSS). Letra `fpx(23, 11)` em até 2 linhas, coluna de 560. Tirar a linha de teclas (MOD-03) é o que abre esse espaço.
- Descrição em `fpx(16)`/`fpx(26)`, máximo de 2 linhas; encurtar em `abilities.ts`/`upgrades.ts` a que passar.
- Dois jogadores: a descrição segue só o cursor do P1 (`:200`). Mostrar a do último que mexeu, com o nome na cor dele; hoje o P2 toca num poder e lê o do P1.

### MOD-03 — Poderes: teclas de computador no celular, escondidas atrás da lista no tablet em pé
**Gravidade** S2 · **Onde** `poderes`, todos os aparelhos de toque; sobreposição em 768×1024
**Evidência** `capturas/poderes__tablet-em-pe__pt-BR.jpg`: entre as colunas, na linha "Ímã de Ossos", aparecem os restos ". M" e "TO" da ajuda; o auditor confirma a colisão. Nos celulares a mesma linha "P1: W/S escolhe, E marca…" mede 5,5 a 7,6.
**Causa** `LoadoutScene.ts:80`: texto único para todo aparelho, em y = HH − 500. Com HH = 1707, isso é 1207, e a lista vai até 280 + 56 + 920 = 1256.
**Proposta** escolher por `inputMode()`, como o `TEAM_HINT` da `CoopScene.ts:90`. Toque: sem essa linha; o título da coluna já mostra "0/3", e basta "Toque para marcar até 3" na descrição enquanto ninguém marcou. Controle: ▲▼, A, Y, X, START. Teclado: o texto de hoje.

### MOD-04 — Oficina em pé: botões e abas cortados nos dois lados
**Gravidade** S2 · **Onde** `oficina`, 320×568 e 344×882; encostado na borda em 390×844
**Evidência** `capturas/oficina__cel-em-pe-pequeno__pt-BR.jpg`: "CRIAR FASE" sem o ＋, "◀ ME", "NHAS FASES (0)", "MUNDOS (". O auditor marcou 0 cortes: ele não vê corte em HTML. Botões com 31 de altura e abas com 29. Em francês e russo os rótulos são mais longos ("CRÉER UN NIVEAU", "СОЗДАТЬ УРОВЕНЬ"), então o ◀ MENU corre risco de sair inteiro, também em 390 (não fotografado).
**Causa** `MakerScene.ts:110` (`flex-wrap:nowrap` e `white-space:nowrap`) e `:111`. Como `.mk` centraliza os filhos (`:29`), o que passa para a esquerda nem rolando aparece.
**Proposta** em `max-width:560px`: `.mk-bar,.mk-tabs{flex-wrap:wrap;justify-content:center;max-width:100%}`; CRIAR FASE em `flex:1 1 100%` e os outros dois em `flex:1 1 40%`; abas em `flex:1 1 30%`, com `white-space:normal`. Altura mínima de 40 (MOD-12).

### MOD-05 — Coop dupla: as setas ◀ ▶ que trocam o controle têm 11 a 15 px
**Gravidade** S2 · **Onde** `coop_dupla`, 5 celulares; tablets com 22 e 26
**Evidência** `pranchas/coop_dupla.jpg`; auditor: 11 (320), 12 (344), 13 (390), 15 (deitado). É a única forma de trocar o controle no toque.
**Causa** `CoopScene.ts:407-413`: a área de toque é o próprio triângulo de 30/48 px do jogo.
**Proposta** `add.zone` por seta com `tapSize(60, 44)` de lado (~84 px do jogo deitado, ~144 em pé em 390, 176 em 320), centrada na seta e presa ao cartão; desenho em `fpx(30, 18)`. Em pé, subir `dy` para `colH − 130` e estreitar o nome para `colW − 2 × zona`. Os cartões têm 520/580 px do jogo: cabem as duas zonas e o nome em 2 linhas.

### MOD-06 — Online: letras do código pequenas para o dedo, com espaço morto entre elas
**Gravidade** S2 · **Onde** `online_codigo`, 5 celulares
**Evidência** `pranchas/online_codigo.jpg`; teclas de 22 a 27 (320), 26 a 32 (390), 28 a 34 (deitado). Só a letra responde: o vão entre letras não faz nada.
**Causa** `OnlineScene.ts:484-499`: `setInteractive` no texto. O passo da grade já é bom: 92×78 px do jogo deitado (48×41 CSS) e 160×156 em pé (40×39 em 320, 49×48 em 390).
**Proposta** uma `zone` de `cw × rh` por letra, atrás do texto; `rh` em pé 160 para dar 40 em 320. Desenhar uma tecla de fundo discreta (`0x10223a`, alfa 0,5) no toque, para mostrar que é botão. Não aumenta nem move nada. O teclado do celular não abre aqui, então não há nada para ele cobrir.

### MOD-07 — Janelas da Oficina: o botão principal fica escondido embaixo
**Gravidade** S2 · **Onde** `oficina_criar` em 667×375, 844×390 e 320×568; `oficina_codigo` com o teclado aberto
**Evidência** `capturas/oficina_criar__cel-deitado-pequeno__pt-BR.jpg`: aparecem 2 fileiras e meia de estilos, sem CANCELAR nem CRIAR E EDITAR. A janela rola (`:54`), mas nada avisa. O campo do nome já abre em foco e selecionado, o que chama o teclado do celular (pelo código, sem foto). No JOGAR CÓDIGO deitado, os botões ficam a ~290 de 375: atrás do teclado.
**Causa** `MakerScene.ts:54` (`92vh`, sem rodapé fixo), `:63` (`.mk-row` no fluxo), `:52` (janela centrada na tela inteira, não na parte livre), `:941-942` (`focus`/`select` sempre).
**Proposta**
- `.mk-modal .mk-row:last-child{position:sticky;bottom:-18px;background:#fff7dc;padding:8px 0 18px;margin-bottom:-18px}`.
- `max-height:min(92vh,92dvh)`; ouvir `visualViewport.resize` e pôr `height` e `top` da `.mk-modal` na área visível.
- No toque (`pointer:coarse`), não focar o nome ao abrir.
- Deitado baixo (`max-height:480px`): 5 colunas de estilos, `.sw` de 28 px e título de 22 px; os 9 estilos cabem em 2 fileiras.

### MOD-08 — Coop na partida: botões secundários, MENU e letras pequenos demais
**Gravidade** S2 · **Onde** `coop_partida`, 5 celulares
**Evidência** `capturas/coop_partida__cel-deitado-pequeno__pt-BR.jpg`. Pelas contas do código, desenho deitado em 667: ▼ 29, DEF e PASSA 33, PEGA 35 (com a folga de 1,25× que o toque aceita: 36, 42, 42, 44). O mínimo dos botões de jogar é 44. Letras: DEF e PASSA 6,8, PEGA 7,3, PULA 9,9; em pé em 320, PASSA e PEGA 6,8. MENU: 25 (20 em 320). Nomes PICO/BOLOTA: 6,5 a 8,1.
**Causa** `src/game/touch.ts:87-97` e `:111-121` (raios), `:303` (letra = 0,42 do raio), `UIScene.ts:190-192` (MENU em 0,7/1,2).
**Proposta** no `LANDSCAPE_COOP`:
- `crouch` (110, 584, 34), `guard` (232, 560, 34), `pick` (384, 562, 36), `pass` (494, 584, 36). Conferido na conta: os vizinhos seguem com os 14 px de folga do `fitRadii` e todos ficam abaixo de y 520.
- Letra: `Math.max(r * 0.42, legible(13, 11))`, com contorno de 4 px, podendo passar um pouco do anel; não encolher abaixo de 9.
- MENU: zona de toque de `tapSize(58, 44)` e letra em 11. Em pé, descer a caixa de vidas (`coophud.ts:225`, 205 → 240): hoje ela encosta no MENU.
- Os raios e o MENU são compartilhados com a família `hud`: combinar com quem ajustar lá.

### MOD-09 — Coop em pé: a abertura da fase aparece por cima da fala do Pico
**Gravidade** S2 · **Onde** `coop_partida`, 320×568 e 344×882 na foto; o auditor acusa também 390×844 e 768×1024
**Evidência** `capturas/coop_partida__cel-em-pe-pequeno__pt-BR.jpg`: "Dois sentinelas, uma toca…" cobre "Larga o elo, gnomo!"; nenhum dos dois se lê. Deitado, os dois ficam lado a lado.
**Causa** `GameScene.ts:1017` (`coopSpeak`) abre o balão sem tirar a faixa. O `clearBanner()` (`UIScene.ts:241`) só é chamado na cena do xamã (`GameScene.ts:3472`).
**Proposta** chamar `this.ui?.clearBanner()` no início do `coopSpeak`, mas só depois de a faixa ter ficado pelo menos 2,5 s; antes disso, atrasar a primeira fala. Assim as duas são lidas. Só muda texto, não a partida.

### MOD-10 — Coop fora da partida: textos abaixo do mínimo
**Gravidade** S2 · **Onde** `coop_dupla`, `coop_mapa`, `coop_historia`, 5 celulares
**Evidência** ajuda da dupla 6 a 7,6; "Botões virtuais" 5,5 a 7,6; frase do personagem 6,5 a 8,7; "PADRÃO · 8 vidas" do mapa 6,5 a 8,1; nomes das fases 7 a 9,7; descrição da fase 7,5 a 9,7; subtítulo da história 7 a 9,7; botões de baixo 8,4 em 320; PULAR com 20 a 26 de altura. A fala da história em 320 mede 10.
**Causa** tamanhos fixos, sem `fpx`: `CoopScene.ts:316, 389, 403, 487, 494, 534, 617, 627, 662`, e o `pillButton` (`devices.ts:192`, letra fixa de 26 px).
**Proposta**
- `fpx(base)` nos textos de ler e `fpx(base, 11)` nas etiquetas. Sem mudança em 1280×720 para bases de 12 ou mais.
- Encurtar no toque: ajuda da dupla → "◀ ▶ troca o controle · ⇄ troca quem é quem"; esconder "Botões virtuais" (repete "Toque na tela"); "Goblin batedor · lança curta, rápido e exagerado" → "Goblin · lança curta, veloz"; "Gnoma de funda · bolota de longe, conta tudo" → "Gnoma · atira de longe".
- `pillButton`: letra `fpx(26 × escala, 11) / escala` e zona de toque mínima de 40; PULAR com escala 1 deitado e 1,7 em pé.

### MOD-11 — Editor no celular: a fase quase não aparece e o ✕ fica fora da tela
**Gravidade** S2 · **Onde** `editor`; fase em 667×375, ✕ em 320×568, 344×882 e 390×844
**Evidência** `capturas/editor__cel-deitado-pequeno__pt-BR.jpg`: da fase só se vê uma tira de ~30 px de chão. Em pé, a barra termina em "Ver"/"Ajuda": ✕, escolha da fase e ▶ Testar só rolando de lado, sem aviso. Botões de 19 a 32.
**Causa** `editor.ts:303-316`: até 820 px de largura tudo empilha e a biblioteca leva 150 px fixos, mesmo em tela de 375 de altura; `:305` põe a barra para rolar.
**Proposta** (respeitando "no celular basta abrir, ler e tocar")
- `@media (max-width:820px) and (max-height:480px)`: colunas `200px minmax(0,1fr)`, linhas `auto auto auto minmax(0,1fr)`, biblioteca à esquerda e barra de baixo escondida. A fase passa a ~190 px de altura.
- ✕ e ▶ com `position:sticky;right:0` e fundo opaco.
- `@media (pointer:coarse)`: `.ed-btn,.ed-mb{min-height:36px}` e `.ed-btn.tb{flex:none;min-width:36px;height:36px}`; a tira já rola de lado. Não perseguir 40 em tudo.

### MOD-12 — Oficina: botões baixos no toque e topo sem folga para o entalhe
**Gravidade** S3 · **Onde** `oficina*`, celulares e tablets; entalhe só com o jogo instalado em tela cheia
**Evidência** botões das janelas com 33 em todos os aparelhos de toque; ícones do cartão com 30 e etiquetas menores ainda (pelo CSS; a foto está sem fases). O título começa a 10 px do topo em pé: com a página em `viewport-fit=cover`, um entalhe de ~47 px o cobriria (pelo código, sem foto).
**Causa** `MakerScene.ts:38, 41, 66, 77` (tamanhos), `:29, :52, :109` (sem `env(safe-area-inset-*)`); no editor, `editor.ts:133`.
**Proposta** `@media (pointer:coarse){.mk-b,.mk-b.sm,.mk-tab,.mk-ft{min-height:40px}.mk-ic{width:40px;height:40px}}`. Nas três raízes (`.mk`, `.mk-modal`, `.ed`), somar `env(safe-area-inset-top/right/bottom/left,0px)` ao `padding`, também dentro da regra de 560 px, que hoje o substitui.

### MOD-13 — Em pé sobra vazio enquanto o conteúdo fica pequeno
**Gravidade** S3 · **Onde** `coop_dupla`, `coop_mapa`, `coop_historia`, `online`, `online_codigo`, nos celulares em pé
**Evidência** `pranchas/coop_dupla.jpg` e `coop_mapa.jpg` em 390×844: ~30% da altura vazia entre o conteúdo e os botões. Na história, ~45% vazio entre o título e os personagens. No dobrável, além disso, tarjas de ~51 em cima e embaixo.
**Causa** `CoopScene.ts:359` (cartão até 1100), `:440, :477` (mapa preso em 36%), `:619` (caixa de fala de 420), `OnlineScene.ts:201, 480` (tudo a partir do meio). Tarjas: `config.ts:80`, altura limitada a 2900 quando 344×882 pede 3282.
**Proposta** dupla: `colH = HH − 1000`, com o personagem em escala 4 quando `colH > 1300`. Mapa: `midY = HH × 0,30`, painel com 420 e nós 1,3× maiores. História: caixa de 620 com fala em 52 px do jogo e retratos um degrau maiores. Online: começar o bloco em ~22% da altura. Dobrável: subir o limite para 3300 e conferir todas as famílias, porque muda a altura de todas as telas em pé desse aparelho.

### MOD-14 — Mapa do coop: o nome da fase 1 encosta no painel, até no computador
**Gravidade** S3 · **Onde** `coop_mapa`, todos os deitados, inclusive 1280×720
**Evidência** `capturas/coop_mapa__computador__pt-BR.jpg`: "FRONTEIRA" termina em y ~464 e a borda do painel começa em ~468. Títulos mais longos em outros idiomas podem entrar no painel (não fotografado).
**Causa** `CoopScene.ts:477` (painel em 470) com o nome em 2 linhas a partir de y 410 (`:534`).
**Proposta** computador: `midY` 300 → 288, só isso. Celular deitado: `midY` 262, porque o nome cresce para 21 px do jogo (MOD-10); painel com 120 mantido.

## Não é defeito
- `coop_mapa`, 40 "estouros" graves: o auditor compara o nome com o círculo da fase, mas o nome fica embaixo dele de propósito.
- `coop_dupla`, colisão título × "COOP · DOIS JOGADORES": só os contornos se tocam; os dois se leem.
- `online_codigo`, colisão com os traços do código: na foto não há texto sobreposto.
- `editor`, letra 9 nos nomes da biblioteca: igual no computador, que é a referência.

## Para a próxima rodada fotografar
- Sala de quem criou o online (`hostScreen`). Pelo código, as linhas modo/fase/dificuldade ficam a 50 px do jogo uma da outra (26 CSS deitado): provável alvo pequeno. Precisa de uma sala falsa na auditoria.
- Oficina com fases salvas; Oficina e poderes em francês, alemão e russo; giro do aparelho em cada tela; teclado aberto.

## O que está bom
- Online: textos e botões da entrada legíveis em todos os aparelhos; os principais têm 32 ou mais de altura.
- Coop na partida: cada jogador tem o seu lado e a sua cor, com divisória em pé; deitado, os botões não cobrem os lutadores.
- As janelas da Oficina se ajustam à largura, e as de código e sem fim cabem inteiras em todos os aparelhos com o teclado fechado.
- Oficina em 844×390 e nos tablets sem cortes; o editor abre em todos os aparelhos e funciona bem nos tablets.
- Selos de tecla (ESC, ENTER) somem no toque, e a ajuda da dupla já muda conforme o aparelho.
- Computador e ultralarga sem defeito de arrumação, fora o MOD-14.
