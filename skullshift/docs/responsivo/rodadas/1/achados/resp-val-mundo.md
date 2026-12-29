# Rodada 1 · resp-val-mundo

Fotos em `validacao/responsivo/rodada-1/capturas/<tela>__<aparelho>__pt-BR.jpg`. Só há fotos em pt-BR: os outros 11
idiomas não foram conferidos. `k` = px de CSS por px do jogo (667×375 0,52; 844×390 0,54; 320×568 0,25; 390×844 0,30;
344×882 0,27; 768×1024 0,60). "un." = px do jogo. O que vem só da leitura do código está marcado.

### MUN-01 — Tablet em pé: SAIR e COMPRAR ficam fora da tela
**Gravidade** S1 · **Onde** `vila_ferreiro`, `vila_provas`, `vila_dungeons`, `emporio` em 768×1024. Pela conta, também em
820×1180: painéis da vila passam 174 a 184 un. da tela e o centro do COMPRAR cai em 1858 de 1842.
**Evidência** `vila_dungeons__tablet-em-pe`: a 6ª linha sai cortada e o SAIR não aparece; no ferreiro some o botão da Bolsa
Costurada; nas provas some PRÓXIMA (página 2). `emporio__tablet-em-pe`: a descrição corta na 1ª linha e o COMPRAR não existe
na tela (`cortado` [46, 1004, 686, 1052]). Numa tela de 1707 un., os painéis acabam em 2020 a 2030 e o do Empório em 1922.
Saída que resta: MUNDO, atrás do painel; e tocar 2× na carta compra, sem aviso.
**Causa** `VillageScene.ts:897` (altura mínima da linha, `rowMinP` 210/250 em 768, 848 e 877, vence a altura livre) e `:900`
(`y` não olha a borda de baixo); `ShopScene.ts:272` (`extra` supõe 2050 un. de altura) e `:295`.
**Proposta** `listPanel`: a altura manda. `rowH = min(300, (HH - hudH - 40 - head - foot) / n)` e letra proporcional à linha;
no tablet em pé `k` 2,5 → 1,6 (descrição ainda com 15 px) e descrição em 1 linha: cabem 6 linhas de ~150 un. Se não der 12 px,
paginar como nas provas. Empório com `HH - topPad < 2050`: cena `S` 1,45 → 1,0, `gy` = topPad + 430, `cardScale` 1,62 → 1,3;
o painel acaba perto de 1563. Teste: nada interativo abaixo de `VIEW.h - 8 / k`, com `VIEW.h` 1700, 1842, 2272 e 2900.

### MUN-02 — Tablet em pé: páginas do Diário escrevem umas por cima das outras
**Gravidade** S1 · **Onde** `diario`, `diario_2`, `diario_3` em 768×1024 (820×1180 pela conta).
**Evidência** `diario`: OURO/HABILIDADES, a dica e os dois botões caem em cima de Bosque, Minas, Céu e Reino. `diario_3`: os
botões cobrem as conquistas e as últimas linhas saem da tela. `diario_2`: a 2ª linha de cada "Lá fora" é cortada pela linha seguinte.
**Causa** `JournalScene.ts:103` (mínimo 96: a lista acaba em 1724, o rodapé começa em 1327), `:172` (mínimo 120), `:210`
(mínimo 100: acaba em 2008, botões em 1547).
**Proposta** Com `HH < 2000`: diário com memórias de 100 un. e mundos em 1 linha de 60 un. a 28 un. (17 px); sonhos com letra 22
(13 px); conquistas em 3 colunas (11 linhas de ~107 un.) com letra 22. Tirar os mínimos fixos.

### MUN-03 — Girar o aparelho não reorganiza vila, Empório, Diário, dungeon e minijogo
**Gravidade** S1 · **Onde** as cinco cenas, em todo celular, tablet e janela que muda de formato.
**Evidência** Leitura do código, sem foto: confirmar com `auditar.cjs --giro`. O canvas troca de 720 para até 2900 un. de altura,
mas a cena mantém posições, câmeras e botões do formato antigo.
**Causa** `main.ts:145-153`: a lista de cenas refeitas tem menu, slots, settings, controls, howto, map, world, memory, vn,
language e coop; faltam `village`, `shop`, `journal`, `dungeon` e `minigame`.
**Proposta** `journal` e `shop` já guardam `lastData`: incluir (no Empório, guardar também `sel`). Vila: reiniciar com a posição da
caveira e o painel aberto (função e `sel`). Dungeon: reiniciar do `getRun()`, mas com painel ou dado aberto esperar fechar, para não
repetir rolagem nem prêmio. Pega-ovelha: refazer só a câmera e a interface, ou reiniciar guardando tempo e pontos.

### MUN-04 — Diário ilegível no celular
**Gravidade** S1 · **Onde** as 3 páginas, nos 5 celulares; a janela 900×860 também fica pequena.
**Evidência** Conquistas: 6,2 (667×375), 6,5 (844×390), 7,3 (320×568), 8,8 px (390×844); 8,4 na janela. Sonhos: 6,5 a 7,9 px.
Mundos: 7,3 a 7,6 px deitado. Nomes das memórias: 7,8 a 9,8. Além disso, em `diario_3` a descrição de 2 linhas cobre o `???` do
título em 320×568, 390×844, dobrável, tablet em pé e até no computador ("Encontre as nove rachaduras...").
**Causa** `JournalScene.ts:131`, `:143`, `:151`, `:187`, `:223-225`: tamanhos fixos (12 a 16 un., ×2 em pé); `:225` centra a
descrição em 68% do cartão sem medir quantas linhas tem.
**Proposta** `fpx()` e páginas em vez de tudo junto. Deitado (`compact()`): conquistas 2×6 por página (3 páginas, cartão de ~84
un.), sonhos 4 ou 5 por página, texto de 22 a 23 un. Em pé: conquistas em 1 coluna paginada, sonhos 5 por página em 390×844 com
39 un. Título e descrição empilhados pela altura medida. No computador, só corrigir o cartão que encavala.

### MUN-05 — Empório: nomes, preços e aviso de carta trancada pequenos demais
**Gravidade** S2 · **Onde** `emporio`, 5 celulares.
**Evidência** "Chega depois de 3 reis": 5,8 a 7,1 px; nomes 7,7 a 9,4; preços 8,5 a 10,4; lousa 6,3 a 9,2; descrição 8,5 a 10,4.
O preço encosta na moldura da carta, inclusive no computador (Manto de Nuvem, 30 ouro).
**Causa** `ShopScene.ts:220`, `:241`, `:242`, `:248`, `:260`, `:299`.
**Proposta** Carta trancada: cadeado e "1 rei"/"3 reis"; a frase inteira vai para o painel. Deitado: 7 cartas em 2 linhas (4+3)
com o balcão mais baixo, ou só ícone e preço na carta e o nome no painel. Em pé: 3 colunas em vez de 4 em 320 e 344.
Nome e preço com `fpx(base, 11)`, descrição e lousa com `fpx(base)`; preço 6 un. mais alto.

### MUN-06 — Mundo e mapa de fases: placas, painel e dicas abaixo do mínimo
**Gravidade** S2 · **Onde** `mundo`, `mapa_mare`, `mapa_prologo`, 5 celulares.
**Evidência** Placas do mundo 7,1 a 9,3 px; nomes das fases 6,4 (320×568) a 9,7; descrição 7,5 a 10,4; dica "Arraste o mapa..."
6,5 a 7,9; "Toque numa área..." 8 a 9,8. No painel em pé sobra metade da altura vazia.
**Causa** `WorldScene.ts:839`, `:259`, `:363`, `:368`; `MapScene.ts:665`, `:175`, `:242`, `:248`.
**Proposta** Nas placas dividir pelo zoom da câmera: `min / (cssScale() * cam.zoom)`; em 320×568 (zoom ~1,47) dá ~30 un.
(11 px). Para não encavalar, mostrar o nome só da fase atual e das vizinhas. Painel em pé: título 46 e texto 39 a 48 un., que cabe
nas 340 un. do mundo; no mapa, subir o painel de 240 para 340.

### MUN-07 — Botões do alto e nós do mapa pequenos para o dedo
**Gravidade** S2 · **Onde** 5 celulares: `mundo`, `mapa_*`, `vila*`, `emporio`, `diario*`, `dungeon`, `minijogo`.
**Evidência** Altura em CSS: MUNDO e DUNGEON do mapa 19 (320×568), 23 (390×844), 28 (844×390); mundo 21 a 28; vila 26 a 31;
Diário 26 a 32; Empório 26 a 31; dungeon 28 a 35; minijogo 27 a 33. O nó da fase mede 70 un.: ~26 px em 320×568, 38 em 844×390.
**Causa** `pillButton` tem 68 un. de altura e as cenas usam escala fixa: `WorldScene.ts:262-267` e `:348-350`,
`MapScene.ts` (0,75 deitado; 1,1 em pé), `VillageScene.ts:601`, `JournalScene.ts` (0,7 e 1,55); nó em `MapScene.ts` (`setSize(70, 70)`).
**Proposta** Resolver no `pillButton`: área de toque de pelo menos `tapSize(68)` mesmo com desenho menor, descontando a escala.
Desenho: 1,1 deitado e 2,0 a 2,3 em pé. Deitado, MENU/DIÁRIO/VILA com essa altura pedem uma linha só, com rótulos curtos
("VILA · 300"). Nó: `setSize(40 / (k × zoom))`, ~109 un. em 320×568, que cabe no espaço entre fases.

### MUN-08 — Vila deitada: painéis e cabeçalho com letra miúda
**Gravidade** S2 · **Onde** `vila*` em 667×375 e 844×390; cabeçalho também em pé.
**Evidência** Descrição das linhas 8,3 a 8,7 px; subtítulo 8,9 a 9,2; fala do Ferreiro 9,9 a 10,3; "0/60 XP" 6,5 a 7,9;
"VILA DOS OSSOS" em pé 7,1 a 8,7, menor que tudo em volta.
**Causa** `VillageScene.ts:891` (`k` = 1 deitado), `:932`, `:669`, `:611`, `:600` (título espremido em 260 un.).
**Proposta** `compact()`: painel até 1240 un. e 3 ou 4 linhas por página, descrição com `fpx(16)` (~22 un.), sem subtítulo quando
repete a coluna da direita. XP com `fpx(13, 11)`. Em pé, passar o título para a 2ª linha, ao lado do ouro, com 50 un.

### MUN-09 — Dungeon em pé: salas encavaladas e nome por cima da sala seguinte
**Gravidade** S2 · **Onde** `dungeon`, `dungeon_sair`, `dungeon_dados`: tablet em pé (pior) e 320×568; caveira nos 4 em pé.
**Evidência** `dungeon__tablet-em-pe`: "ARMADILHA" cobre a carne e o baú, e os discos se tocam. Em 320×568, "BAÚ" cobre a sala
de baixo. A caveira sobe por cima de "XP DA RUN". Textos 9,5 a 10,8 px.
**Causa** `DungeonScene.ts:318-319` e `:345`: disco de 120 un. fixo, mas só ~111 un. entre linhas no tablet; a área de toque
(144) invade a vizinha. Nome em `:422`, sempre embaixo da sala.
**Proposta** Usar a largura: com 2 ou 3 salas na linha, levá-las até perto de 140 e 1140 (hoje `:322` as junta no miolo). `R = min(60, passo × 0,36)` e área de toque
`min(2,4R, passo)`. Nome da sala fixo, junto da dica no rodapé ("Baú · toque de novo para ir"). Mapa 60 un. mais baixo e
corações e ouro numa linha só; no tablet isso devolve ~90 un.

### MUN-10 — No toque aparecem teclas, e em pé falta o gesto certo
**Gravidade** S2 · **Onde** todo aparelho de toque: `mapa_*`, `emporio` deitado, `diario`, `dungeon` deitada, `vila`.
**Evidência** "◀ ▶ escolher · Enter / A / toque: entrar · Esc: mundo" (mapa, até em pé, com as setas partidas em duas linhas);
"← → escolher · Enter / A comprar · Esc / B voltar"; "(ou ↑ ↓ e Enter / A)"; "setas ou toque · Enter / A para ir". Pelo código, o
balão da vila diz "E · Empório" no celular. E o computador lê "ou toque no pasto" e "toque para ir até lá".
**Causa** `MapScene.ts:977`, `:983-984`; `ShopScene.ts:262`; `JournalScene.ts:151`; `DungeonScene.ts:273`; `VillageScene.ts:617`,
`:1090`; `MinigameScene.ts:241-242`.
**Proposta** Escolher pelo modo de `src/ui/hotkey.ts` (`kb`, `pad`, `touch`). Mapa: tirar a instrução do resumo da fase (os botões já
mostram as teclas). Toque: "Toque numa fase para ir até ela", "Toque numa memória para rever", "Toque na próxima sala",
"USAR · Empório". Teclado: "E · Empório"; controle: "A · Empório". Chaves nos 12 idiomas.

### MUN-11 — Texto coberto: placa da área, TREINO, dica da vila, título do mundo
**Gravidade** S2 · **Onde** `mundo` em todos (computador também); `vila` deitada no toque; `vila` no tablet em pé.
**Evidência** O anel amarelo risca "ILHAS DA MARÉ", justo a área escolhida. O botão USAR tapa "TREINO". No tablet em pé o USAR passa
por cima de "...ANDAR ATÉ UM LUGAR". "FRAGMENTOS 0/9" encosta no botão VILA; com NOVO JOGO+ ou nível de 2 dígitos vai passar por
baixo (pela conta: não há limite de largura deitado).
**Causa** `WorldScene.ts:224-225` (anel na camada 18, placa na 12) e `:251`; `VillageScene.ts:350` e `:632`; `touch.ts:127`.
**Proposta** Anel abaixo da placa (camada 10,5). Título do mundo com `fitInto` entre 200 e 940 un. Placas dos lugares da vila acima
do telhado quando houver toque deitado. Dica da vila só se `VIEW.h - top` passar de 760 un.

### MUN-12 — Em pé alto: vazio embaixo com letra miúda em cima
**Gravidade** S3 · **Onde** 390×844 e 344×882: `emporio`, `diario`, `diario_2`, `mapa_*`, `mundo`.
**Evidência** 390×844: ~130 px vazios sob o painel do Empório, ~180 entre os sonhos e os botões (letra de 7,9 px), ~110 no diário,
~80 no mapa. No dobrável, mais 51 px de faixa escura em cima e embaixo.
**Causa** `ShopScene.ts:272` e `:295` (só 60% da sobra é usada); `JournalScene.ts:103` (teto 130) e `:172` (teto 190);
`MapScene.ts` (`by = mapBottom + 400` fixo); `config.ts:80` (altura limitada a 2900).
**Proposta** Gastar a sobra em letra e linha (com MUN-04 a 06). Empório: ancorar o painel em `HH - 60`. Mapa: `spare` como no mundo.
Dobrável: o teto de 2900 é de todo o jogo; deixar para quem cuida do `config.ts` (3282 encheria a tela).

### MUN-13 — Pega-ovelha: título encostado no placar e instrução na borda do pasto
**Gravidade** S3 · **Onde** `minijogo`: deitados e computador (encosto); em pé (2ª linha no limite do cenário).
**Evidência** `minijogo__computador`: "PEGA-OVELHA" toca "TEMPO: 37" (`colisao` nos 6 deitados). Em pé, "PARA PULAR (OU TOQUE NO
PASTO)." fica metade no painel e metade no céu. Deitado, 10,4 a 10,8 px.
**Causa** `MinigameScene.ts:90` (centro em 84, título em 40) e `:74` (cenário começa em 470, sem medir o texto).
**Proposta** Placar com origem no topo, `y` = 62. Em pé, `playTop` = fim do texto + 24. A instrução some após 5 s ou no primeiro
movimento; ficam só tempo e ovelhas.

### MUN-14 — Setas ↑ ↓ ← → quase somem nas dicas
**Gravidade** S3 · **Onde** computador, janela e ultralarga: `emporio`, `vila`, `diario`, `minijogo`.
**Evidência** Recorte de `emporio__computador` e `vila__computador`: as setas saem finas e com metade da altura das letras; "↑/W" vira
"/W". Os triângulos ◀ ▶ saem bem. No `diario`, a etiqueta ESC do botão MAPA também cobre a dica.
**Causa** A fonte do texto não tem essas setas e o navegador usa outra; textos em `ShopScene.ts:262`, `VillageScene.ts:617`,
`JournalScene.ts:151`, `MinigameScene.ts:242`.
**Proposta** Trocar por ◀ ▶ ▲ ▼. Subir a dica do diário de `y` 630 para 622, ou a etiqueta ESC para o lado do botão.

## Não é defeito
- `estouro` nos nomes das fases (`mapa_*`): o auditor compara o nome com o nó de 70 un.; o nome fica fora dele de propósito.
- `colisao` com painel aberto (vila, dungeon): é o que está atrás da janela.
- `erro` de `mapa_mare` no dobrável: a foto passou do tempo; não acuso nada ali.

## O que está bom
- Painéis de Ferreiro, Provas e Portal em 390×844 e 320×568: tudo cabe, botões largos e linhas folgadas.
- Falas da vila em pé: texto grande, botões embaixo, controles somem enquanto a janela está aberta.
- Botões ◀ ▶ PULA USAR da vila e do pega-ovelha em pé: grandes, longe da borda.
- Dungeon: painéis de desistir e de dados cabem nos 10 aparelhos; a dica em pé já fala só de toque.
- Mundo e mapa em pé: nada sai da tela e ENTRAR fica ao alcance do polegar.
- Computador e ultralarga: tudo legível; só os pontos de MUN-04, 05, 11, 13 e 14.
