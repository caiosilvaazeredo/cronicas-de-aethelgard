# Arte · validação de cenário · rodada 3

Validador: `arte-val-cenario`. Não rodei o jogo e não alterei nenhum código.

Evidência usada:
- Catálogo `validacao/arte/rodada-3/` (HEAD `0091dcb`): 288 texturas, `erros: []`, 142 na família cenário, nenhuma
  chave UUID. Usei as pranchas `cenario-1..3.png` e `referencias.png`.
- **O código de cenário não mudou desde a rodada 2.** `git diff 97b33e9 0091dcb` não toca em `propart.ts`,
  `pixelart.ts`, `seaart.ts`, `fieldart.ts`, `houses.ts` nem `sea.ts`. Em `level.ts`, só mudou a posição dos corais
  da `reef` (`LEVEL_REEF`, c0). Por isso os achados abertos da R2 continuam valendo como estavam.
- Capturas: as de `validacao/qualidade/rodada-3/fases/capturas/` são de 27/12 às 11:55, **antes** do commit da arte
  da R2 (`40ddceb`, 27/12 às 12:34). Usei essas capturas para ver o que a R2 não mexeu: `volcano`, `windmill`,
  `shore` e `lilypads`. Para o que a R2 corrigiu (blocos, placa, portão, cadeado, escada), usei
  `validacao/arte/rodada-2-depois/coop/*.png` e `.../fases/capturas/webbridge`. A rodada 4 da qualidade ainda está
  sendo coletada e não entrou aqui.

## Backlog da rodada 2: o que ainda vale (parte de cenário)

| Item do backlog | Situação | Onde está neste relatório |
|---|---|---|
| Tint na teia do teto `web_px` (`GameScene.ts`) | **Vale.** Continua sem tint e em escala 2. A linha agora é `GameScene.ts:2892` | Achado 2 |
| Folhinhas do enrolado em `makeLadder` na escada da mina | **Vale**, mas é pouca coisa: as folhas saem na cor da corda e se leem como palha | Achado 12 |
| "Bloco desligado parece chão sólido (observar)" | **Confirmado.** No uso não há alpha nenhum | Achado 1 |
| Chão de nuvem vetorial (`level.ts`, `enchantedCloud`, perto de `:4717`) | Vale, mas é da família mundos | Não repetido aqui |
| Etiquetas P1/P2, poeira, capacete, "x ∞", ossos 15×15, sombra da pedra, mundos, mapa do coop, Troll | Não são cenário | — |

## Achados (os mais visíveis no jogo primeiro)

### 1. S2 · O bloco desligado (`block_*_off`) é desenhado opaco e se lê como uma escada de pedra sólida
- **Fora do estilo**: o problema é de leitura. Na R2, o bloco desligado virou uma pedra inteira com os tons × 0,6.
  O comentário do código diz que "o fantasma vem do alpha no uso", mas `puzzle.ts:513` só troca a textura
  (`setTexture`) e nunca aplica alpha. Em `rodada-2-depois/coop/coop_1-c2-entrada.png`, os 6 blocos azuis
  desligados aparecem como uma escadinha de pedra cinza-escura, tão sólida quanto o rochedo ao lado. O jogador
  tenta subir e cai. A gema apagada (`0x3a3a48`) também não diz de que cor é o bloco.
- **Texturas**: `block_blue_off` e `block_red_off` (64×64).
- **Onde aparece**: as escadas de blocos de `coop_1`, `coop_2` e `coop_3` e as fases de quebra-cabeça da história.
- **Função**: `ui/pixelart.ts:1313-1347` (`block`, dentro de `makePuzzleArt`) e o uso em `game/puzzle.ts:513`.
- **Correção**: em `puzzle.ts:513`, aplicar `b.img.setAlpha(on ? 1 : 0.45)`. Na textura `_off`, deixar o
  engaste do losango na cor escura da gema (`0x1c4f8a` no azul, `0x8a2034` no vermelho) em vez de `0x3a3a48`,
  com o miolo vazio (transparente). Assim fica um "molde" da cor certa, e não uma pedra.

### 2. S2 · A teia do teto (`web_px`) é branca pura, em escala 2, e é o elemento mais claro da caverna
- **Fora do estilo**: tem 1 tom (`0xeef6f8`) com contorno INK e fica ampliada 2× sem tint. Em
  `rodada-2-depois/fases/capturas/webbridge/c2.jpg`, a teia no alto chama mais atenção que a aranha e que o herói.
  As teias de fundo (`level.ts`, tint `0x9fc6cc`) e a `web_plank` já usam a família turquesa, e esta não.
- **Textura**: `web_px` (112×84).
- **Onde aparece**: `queen`, `webbridge`, `mineentry`, `coop_1` (c3 e c4) e `coop_2` (c3 e c4).
- **Função**: o desenho fica em `scenes/BootScene.ts:566-621` (`makePixelWebs`) e o uso em
  `scenes/GameScene.ts:2892`.
- **Correção**: no uso, `setTint(0xd6e6ea).setAlpha(0.85)`. Na textura, trocar o contorno INK por `0x2a3a44` e o
  fio por 2 tons (`0xd6e6ea` de luz, `0x9fbcc4`). O orvalho fica `0xd6e6ea` com 1 px branco. Se a escala 2 for
  mantida, que seja inteira (já é).

### 3. S3 · A fumaça do vulcão (`vsmoke_*`) se lê como pedras cinzentas subindo
- **Fora do estilo**: falta leitura e a paleta destoa. Os discos são `0x8a7880`, com sombra `0x5e4c56` e contorno
  `0x2e2028`, que é quase a cor das pedras do terreno, e o pixel é 3×. Na prancha, as três peças parecem
  pedregulhos. Em `qualidade/rodada-3/fases/capturas/volcano/c2.jpg`, a coluna sobre os dois vulcões é uma pilha de
  rochas, e o pixel dela fica maior que o do personagem.
- **Texturas**: `vsmoke_0` (66×54), `vsmoke_1` (48×42) e `vsmoke_2` (30×27).
- **Onde aparece**: o fundo do vulcão (`volcano`, `lavatide`, `emberclouds`) e o mapa.
- **Função**: `ui/pixelart.ts:425-446` (`makeSmoke`) e as partículas em `game/level.ts:4080-4103`.
- **Correção**: clarear e esquentar a fumaça, em 3 tons `0xd8ccc8` (luz), `0xb0a2a4` e `0x7e6e74` (sombra), com
  contorno `0x4a3a44` em vez de quase preto. Gerar a textura em escala 2 (`toTexture(…, 2)`), dobrando a grade se
  for preciso manter o tamanho. Nas partículas, fazer o alpha cair de 0,9 para 0 ao subir, para a coluna se desfazer.

### 4. S3 · A mão-francesa em X dos tablados continua em linha vetorial (R2-5, ainda aberto)
- **Fora do estilo**: são diagonais `lineBetween` com antisserrilhado, de 1 tom (`0x7a4c24`, 3 px) sobre INK de
  6 px. Aparece em quase toda captura: em `volcano/c2.jpg` estão sob os 3 tablados, em `windmill/c1.jpg` na torre
  do meio e em `rodada-2-depois/coop/coop_2-c2-entrada.png` na torre alta. Ao lado dos esteios em pixel
  (`fplank_post`), o X fica liso.
- **Objeto**: o X dos tablados `woodFloat` e os cabos do navio (não são texturas).
- **Função**: `game/level.ts:3754-3755` (X) e `game/level.ts:3690-3691` (cabos).
- **Correção**: a mesma da R2. Gerar uma textura `fplank_brace` em `Px`, uma diagonal em degraus com `s=2`, em 2
  tons (`0xa8743f` em cima, `0x7a4a26`) e com contorno INK. Montar o X com 2 imagens espelhadas e esticar só em
  escala inteira.

### 5. S3 · Os troncos mortos (`prop_snag_*`) continuam em palito (R1-10 e R2-7, abertos)
- **Fora do estilo**: a silhueta tem galhos retos de 2×2 e o tronco tem 1 tom. Em `volcano/c2.jpg`, à esquerda,
  aparece um garrancho preto e fino ao lado das árvores e pedras do pacote.
- **Texturas**: `prop_snag_burnt` e `prop_snag_swamp` (90×132).
- **Onde aparece**: o deco `'dead_tree'` em vulcão e pântano (`level.ts:295,414,442,466,1185,1538,1862,2468`) e a
  arena do Troll no coop.
- **Função**: `game/propart.ts:34-65` (`snag`) e a escolha em `game/level.ts:4964`.
- **Correção**: usar o original `dead_tree` com `setTint(0x6a4a4a)` no vulcão (mais 3 ou 4 pontos de brasa
  `0xff8a3a`) e `setTint(0x8a9a7a)` no pântano, escala 0,62. Isso apaga as duas texturas de código.

### 6. S3 · O casulo (`cocoon`, `coop_cocoon_bolota`) é um ovo branco de listras horizontais (R2-12, aberto)
- **Fora do estilo**: tem 2 tons (branco e azul-claro), faixas retas e nenhuma sombra de volume. Na prancha e no
  coop_2 se lê como um ovo de Páscoa. A versão com a Bolota tem o mesmo corpo.
- **Texturas**: `cocoon` (44×56) e `coop_cocoon_bolota` (44×68).
- **Onde aparece**: `cocoonhall`, `coop_2` e o casulo da reanimação no coop.
- **Função**: `ui/pixelart.ts:596-626` (`makeCocoon`) e `game/coopart.ts:419` (`makeCocoonBolota`).
- **Correção**: seda em 3 tons (`0xeef2f4`, `0xc4d0d6` e `0x8a9aa4` à direita e embaixo), faixas de fio em
  diagonal com 1 px de luz, uma ponta torcida no alto de onde sai o fio, e contorno `0x2a3a44` (família da teia).

### 7. S3 · O coral de fogo (`coral`) vira um xadrez preto e vermelho
- **Fora do estilo**: falta silhueta. Os galhos têm 1 px de largura e levam o contorno INK dos dois lados, em pixel
  3×. O resultado é um tabuleiro de quadrados pretos e laranja, sem galho legível (`pranchas/cenario-1.png`). Os
  galhos também têm 1 tom só (`0xff6a3a`).
- **Textura**: `coral` (60×48).
- **Onde aparece**: `reef`, `hightide` e os corais que ferem (`game/sea.ts:189`).
- **Função**: `game/seaart.ts:72-83`.
- **Correção**: `new Px(20, 18)` com galhos de **2 px** de largura, em 3 tons (`0xff9a6a` à esquerda, `0xe05a3a`
  e `0xa03a2a` à direita), pontas `0xfff7dc` e uma base de rocha em 3 tons (`0x8a7a70`/`0x6a5a54`/`0x4a3e3a`).
  Contorno INK só por fora do conjunto. Melhor ainda: gerar com `toTexture(…, 2)` numa grade de 30×24.

### 8. S3 · Barril, baú e trono continuam de frente chapada e em pixel 3× (R1-7 e R2-6, abertos)
- **Fora do estilo**: falta a vista 3/4 (topo visível e sombra no chão). Os aros do barril são lilás-cinza
  `0x5a5868` e o trono fica pequeno e acinzentado na prancha. O pixel de 3 px fica ao lado do herói, que é mais fino.
- **Texturas**: `prop_barrel` (54×66), `prop_barrel_tnt` (54×78), `prop_chest` (60×48), `chest_base` e `chest_lid`
  (60×30 e 60×21), e `prop_throne` (84×120).
- **Onde aparece**: o deco `barrel`/`throne` (`level.ts:4970,4975`), a mina do coop (`prop_barrel_tnt`) e os
  tesouros.
- **Função**: `game/propart.ts:8-31` (barril), `:68-81` (baú) e `:84-106` (trono).
- **Correção**: a mesma da R2. Dobrar a grade e usar `toTexture(…, 2)` com `setScale(0.75)` no uso. Tampo do
  barril em elipse (`0xc8945a`/`0x9a6a36`), aros `0x6a6a7a`/`0x3a3a48` e sombra oval com alpha 0,25. Tampa do baú
  arredondada, com ferragem `0xd8b040`/`0xb08a30`/`0x7a5a1a`. Almofada do trono `0xd04a4a`/`0xb03a3a`/`0x7a1e1e`.

### 9. S3 · As pás do moinho (`windmill_blades`) têm pixel 3× e ainda levam escala fracionária
- **Fora do estilo**: o pixel não é constante. A textura é gerada a 3× (`backdropart.ts:293`) e o uso aplica
  `setScale(sc * 1.25)` com rotação de 20° (`level.ts:5104`). Em `windmill/c1.jpg`, as pás têm pixel maior que o da
  casa do pacote que está embaixo, e as bordas rodadas ficam serrilhadas e irregulares.
- **Textura**: `windmill_blades` (150×150).
- **Onde aparece**: `windmill` e as fases da pradaria com moinho.
- **Função**: `game/backdropart.ts:271-293` e o uso em `game/level.ts:5104`.
- **Correção**: gerar a 2× e usar só escalas inteiras ou 1. Se o tamanho tiver que crescer, aumentar a grade
  (`S = 64`) em vez da escala. Usar a madeira `0xa8743f`/`0x7a4a26` com luz no braço de cima, a lona
  `0xf0e4c8`/`0xcdbb98`/`0xa8926a` e girar a imagem só em passos de 90°.

### 10. S3 · A vela do navio é esticada com `setDisplaySize` (R1-2 e R2-11, abertos)
- **Fora do estilo**: o pixel fica fracionário e não quadrado, a lona tem 2 tons e a caveira é de traço único.
- **Textura**: `ship_sail` (222×258).
- **Onde aparece**: `deck`, `sharkking` e os navios de fundo.
- **Função**: `game/seaart.ts:240-266` e os usos em `game/sea.ts:512` e `game/level.ts:4021`.
- **Correção**: gerar a vela no tamanho de destino (`new Px(sw/3, sh/3)`), ou ter 2 ou 3 tamanhos fixos. Lona
  `0xf4ead0`/`0xd8c8a0`/`0xa8926a` e costuras `0xc0ae86`.

### 11. S3 · Projéteis de cenário em pixel 3× e chapados: `cannonball`, `orb`, `web_ball`
- **Fora do estilo**: o pixel é grande e há pouco tom. `cannonball` (24×24) é quase um quadrado preto com 1 brilho,
  `web_ball` (42×42) é um disco branco cortado por uma cruz e `orb` (36×36) tem pixel de 3 px. Na tela, voando ao
  lado do herói, são as peças de pixel mais grosso.
- **Texturas**: `cannonball`, `orb` e `web_ball`.
- **Função**: `game/seaart.ts:49-53`, `ui/pixelart.ts:1003` (`orb`) e `ui/pixelart.ts:1014` (`web_ball`).
- **Correção**: gerar todos a 2×, com grade 1,5× maior. A bala fica em 3 tons (`0x5a5a6a`/`0x3a3a48`/`0x24242e`)
  com brilho `0x9a9aaa` em cima à esquerda. A bola de teia fica em seda de 3 tons com fios diagonais, na família
  `0xeef2f4`/`0xc4d0d6`/`0x8a9aa4` e contorno `0x2a3a44`, como no achado 6.

### 12. S4 · Escadas: folhas na escada da mina e cipó verde na escada do navio e da areia
- **Fora do estilo**: a paleta não combina com a fase. A paleta `mine` (`game/secrets.ts:60`) tira o cipó, mas
  `leaf()` continua desenhando as folhinhas na cor da corda, que se leem como palha (`ladder_mine`,
  `ladder_top_mine`). `ladder_ship` e `ladder_sand` levam cipó verde-turquesa, que é estranho num mastro.
- **Texturas**: `ladder_mine`, `ladder_top_mine`, `ladder_ship`, `ladder_top_ship` e `ladder_sand`.
- **Função**: `ui/pixelart.ts:1203-1228` e `:1268-1274` (`leaf`, dentro de `makeLadder`), e as paletas em
  `game/secrets.ts`.
- **Correção**: dar à paleta um campo `leaves: false` para `mine` e `ship` e pular os `leaf()` nesse caso. No navio,
  fazer as amarrações só de corda (`0xd9c48e`/`0x9c8758`).

### 13. S4 · Bandeira e cesto da gávea chapados (`ship_flag`, `ship_nest`)
- **Fora do estilo**: tem 1 ou 2 tons. `ship_flag` é um retângulo preto com uma caveira-gota creme sem detalhe, e
  `ship_nest` é uma faixa marrom de 1 tom com riscas.
- **Texturas**: `ship_flag` (48×33) e `ship_nest` (52×24).
- **Onde aparece**: o topo dos mastros em `deck` e `sharkking` (`game/sea.ts:517,525`).
- **Função**: `game/seaart.ts:266-282`.
- **Correção**: bandeira em `0x2a2a3a`/`0x1d1a2b` com uma borda ondulada de 1 px e caveira com olhos e dentes
  (`0xf4ead0`/`0xc0ae86`). Cesto em madeira de 3 tons (`0xc8945a`/`0xa8743f`/`0x7a4a26`) com uma borda de cima
  mais clara.

### 14. S4 · O catálogo ainda põe efeitos na família cenário
- **Problema**: na família cenário estão `aura`, `light_px`, `film_grain`, `iris_skull`, `boom`, `streak`,
  `troll_warn`, `troll_shadow`, `troll_dead` (3840×384), `dn_disc`, `dn_ring`, `dn_floor`, `gift_ring` e os
  `vsmoke_*`. São efeitos, e com eles as pranchas de cenário passam de 3. Os UUIDs e os erros já foram corrigidos.
- **Correção** (no exportador `scripts/arte/catalogo.cjs`): classificar essas chaves como efeitos.

## O que está bom (não mudar)

- **Correções da R2 nas peças do coop**: placa de pressão (pedra com botão de latão), portão com `gate_top` de
  pontas e barras em 3 tons, `lock_item` da família da `key_item`, bloco ligado com gema em 3 tons e escada da mina
  em madeira marrom. Em `coop_1-c2-entrada.png` a mina inteira (vigas, lampiões, escada e tablados) tem uma paleta
  só.
- As correções da R1: `mushroom`, `crate`, `basalt`, `obsidian_plank`, `plank`, `web_plank`, `mine_brace`,
  `mine_lamp` e `sanctuary_isle`.
- **`makeLadder`** (o desenho) em floresta, grama, pradaria, céu, pântano e vulcão. É o melhor objeto de código da
  família.
- **`fplank_*`/`fplank_post`**, **`prop_sign`**, **`prop_fence`**, **`prop_dock`**, **`hfloor_*`** e as portas
  (`door`, `door_exit`, `door_open`): têm contorno, 3 tons e luz à esquerda.
- **`prop_portal`**, **`prop_cave`**, **`prop_lava`** e **`prop_pond`**: são detalhados e têm o pixel na escala certa.
- **`lily`** (folhas da `lilypads`) e **`crest_item`** leem bem no chão. **`bush_pink`** (recolor do `bush1`)
  continua sendo o modelo a seguir.
