# Arte: mundos (rodada 3): arte-val-mundos

Escopo: fundos e mundos criados em código (céus, nuvens, montanhas e ilhas ao fundo, água/lava, tilesets recoloridos,
mapa do mundo e da área, Vila e as telas/fundos do coop). Não avalio os originais do Tiny Swords, só o uso deles.

**Evidência**
- Catálogo do HEAD `0091dcb`: `validacao/arte/rodada-3/` (`catalogo.json` com 288 texturas e `erros: []`,
  `pranchas/mundos-1.png`, `texturas/mundos/*.png`, `referencias.png`). **Novidade:** os fundos lazy (`cave_bg`,
  `volcano_bg`, `sky_high`, `haunt_bg`) e `coop_vision` agora estão no catálogo (R2-12). Pela primeira vez dá para
  avaliar o `haunt_bg` (casarão) pela textura.
- Fases: `validacao/qualidade/rodada-3/fases/capturas/{emberclouds,wingsgate,darkmine,queen,volcano,finale}/c1.jpg` (27/12).
- Coop: `validacao/coop/v1/volta3/online-fim-paisagem-10-mapa-anfitriao.png` (mapa, o mais novo) e
  `validacao/arte/rodada-2-depois/coop/coop_3-c3-entrada.png`.
- Código conferido por `git diff 7212a3c..HEAD`: nesse intervalo `backdropart.ts`, `BootScene.ts`, `WorldScene.ts`,
  `MapScene.ts`, `backdrop.ts` e `cloudrider.ts` **não mudaram**. Em `level.ts` só mudou o desenho da fase do recife.
  `pixelart.ts` mudou só em `makePuzzleArt` (R2-10/R2-11).

**Backlog da rodada 2 (`docs/arte/rodadas/2/RELATORIO.md`, parte "Mundos"), conferido:**
- Fundos de caverna/mina vetoriais (também no coop): **continua** (M3 abaixo).
- Céus em degradê: **continua** (M2).
- `ember_isle`: **continua**, igual (M5).
- Lua vetorial: **continua**, nos 4 lugares (M6).
- Vulcão "pirâmide": **continua**, igual (M4).
- 8 peças a 3×: **continua**, as 8 (M8).
- Mapa do coop como ilha: **continua** (M7). Melhorou: os emojis viraram ícones de pixel (R2-09).
- `coop_vision` na `coop_3`: **resolvido.** A textura agora é S=2 (`coopart.ts:415`, 48×52) e entra na cena em
  `coopscene.ts:706-713` com profundidade `DEPTH.clouds + 0.5` e alpha 0,85. Não há captura do momento da visão
  (ela aparece com a legenda 'v' no c3). Fica para a verificação conferir.
- Chão de nuvem vetorial (`level.ts`, pedido à outra equipe): **continua** (M1).

---

## M1 (S2): Chão de nuvem jogável em vetor liso com "bolinhas", igual à rodada 2
- **Fora do estilo:** o contorno é `fillRoundedRect` mais `fillCircle` anti-serrilhados, sem degrau de pixel. O miolo
  tem pares de círculos regulares que se leem como **estampa de bolinha** (lilás no Reino das Asas, salmão no Céu de
  Brasa). A base é uma régua de semicírculos iguais. É o chão onde o herói pisa em todas as fases de céu e brasa, e
  fica ao lado das nuvens originais `cloud_0x` e do `cloud_plank`, que estão em pixel. É o elemento mais visível fora
  do estilo no jogo.
- **Onde:** `qualidade/rodada-3/fases/capturas/wingsgate/c1.jpg`, `emberclouds/c1.jpg`. Não tem chave própria: o
  `bakeGfx` assa o desenho numa textura UUID.
- **Função:** `src/game/level.ts:4721` (`enchantedCloud`): contorno em `:4738`, pufes em `:4739-4740`, base em `:4742-4743`.
- **Correção:** a mesma da rodada 2. São 3 peças `Px` em S=2 (ponta esquerda, meio repetível de 32 px de arte e ponta
  direita), como `fplank_0..3`, com `Px.outline(0x1d1a2b)`. Os pufes do topo usam `Px.disc` de raio 5 a 7, alternado.
  São 4 tons: `light` no quarto de cima à esquerda de cada pufe, `base` no corpo, `shade` na metade de baixo e 1 linha
  `deep` de 1 px na base. A base é recortada em pufes irregulares, sem reta. No lugar das bolinhas vai um arco de 3 px
  de arte em `shade` sob cada pufe. Lilás: `0xffffff/0xece2ff/0xc4b2f2/0x8f78d8`. Brasa:
  `0xfff0e4/0xffc8a8/0xf0906a/0xc0503a` (a do `cloud_plank`, que já está certa).

## M2 (S3): Céus em degradê liso, mais névoa e tint de brasa em gradiente
- **Fora do estilo:** `sky` e `sky_high` (1×720 no catálogo) continuam como `createLinearGradient` contínuos. Por cima
  vem a névoa de horizonte (`fillGradientStyle`, alpha de 0 a 0,85) e, no Céu de Brasa, mais um degradê de vermelho
  para laranja. São as maiores áreas da tela: fases abertas, Vila, menu, `backdrop()` e o mapa do coop. No Céu de Brasa
  a tela inteira fica bege-laranja chapada, e as nuvens de brasa e o chão salmão quase somem (`emberclouds/c1.jpg`).
  O `volcano_bg`, com o céu em faixas e xadrez, mostra que dá para fazer no estilo.
- **Textura:** `sky` (`texturas/mundos/sky.png`), `sky_high` (`sky_high.png`).
- **Função:** `src/scenes/BootScene.ts:333-336` (`makeSky`), `:519-522` (`sky_high`), `src/game/level.ts:4157`
  (tint de brasa), `:4188` (névoa).
- **Correção:** quantizar em 7 faixas sólidas com 4 px de xadrez 2×2 entre elas (a textura passa a ter 4 px de largura).
  `sky` = `#59e3b5 #52cdb2 #4bb8b0 #459fac #3f86a8 #31688a #244a6c`. `sky_high` =
  `#7fd3ff #8ad8ff #96dcff #a9e2ff #c2ecff #d6f2ff #e3f6ff`. A névoa vira 3 faixas sólidas com alpha de 0,25, 0,5 e
  0,75 e xadrez entre elas. Na brasa, trocar o tint e o degradê por uma textura `sky_ember` em faixas
  `#7a2a2a #9a3a2e #b8503a #d06a44 #e08a5a #eca878`, escura no alto, para dar contraste ao chão salmão.

## M3 (S3): Caverna e mina em vetor; é o fundo do Covil da Rainha, da Mina Escura e de 2 fases do coop
- **Fora do estilo:** o `cave_bg` (agora no catálogo, 1280×720) é um degradê liso com estalactites de curva
  `quadraticCurveTo`, de bordas lisas e com 2 tons chapados, sem contorno e sem degrau. Atrás dele, os pilares de
  parallax são `fillRoundedRect` de raio 30, que viram "bolhas" verticais (bem visíveis em `queen/c1.jpg` e
  `coop_3-c3-entrada.png`). Na mina, os veios de ouro são `lineStyle(3)` em diagonal, que parecem chuva, e um véu marrom
  em degradê cobre tudo. Junto com o cenário de pixel na frente, o fundo parece de outro jogo.
- **Textura:** `cave_bg` (`texturas/mundos/cave_bg.png`).
- **Função:** `src/scenes/BootScene.ts:519-545` (`makeCaveAndHighSky`, curvas em `:538-539`), `src/game/level.ts:4250`
  (`caveBackground`: véu em `:4259`, pilares em `:4267-4268`, veios em `:4271`).
- **Correção:** `cave_bg` em `Px` S=2, como o `makeVolcanoBackdrop`. Teto em 6 faixas
  (`0x0b1d24 0x10262e 0x163a44 0x1b434e 0x163a44 0x0f2a32`) com xadrez entre elas. Estalactites como triângulos em
  degrau com `noise1` na borda: face esquerda `0x2a5a66`, meio `0x1e4a55`, sombra `0x0e252d`. A camada de trás fica sem
  a face clara. Os pilares viram uma textura `cave_pillar` `Px` repetível na vertical (16×64 de arte, S=2), com borda de
  luz de 2 px à esquerda e coluna de sombra à direita. Na mina, a mesma textura com tint ocre e véu em retângulo de alpha
  fixo. Os veios de ouro viram 3 ou 4 pixels de arte `0xb88a3a` com 1 px `0xe0b860` em cima, carimbados no pilar.

## M4 (S3): O vulcão do fundo ainda parece uma pirâmide de tijolo
- **Fora do estilo:** no `volcano_bg` (agora no catálogo), os dois cones têm encostas retas (`pow(t, 0.85)`) e estão
  cobertos de traços horizontais regulares com brilho embaixo. A 2× eles parecem **fileiras de tijolo**: o vulcão grande
  se lê como pirâmide de pedra, e a luz e a sombra se perdem no padrão. É o maior elemento da tela nas fases de vulcão.
- **Textura:** `volcano_bg` (`texturas/mundos/volcano_bg.png`). Onde: `volcano/c1.jpg`, `lavatide`.
- **Função:** `src/ui/pixelart.ts:175` (`drawCone`): perfil em `:182`, estratos e pedrinhas logo abaixo.
- **Correção:** perfil côncavo `pow(t, 1.35)`, com o topo estreito e a base aberta, como o `map_volcano`. Os estratos
  viram 4 a 6 rachaduras longas e oblíquas que seguem a encosta, só na metade de sombra, em `pal[3]` e sem o brilho
  embaixo. Cortar as pedrinhas pela metade. A face de luz `pal[0]` fica mais larga (`u < -0.35`), para ler 3 volumes.
  Os rios de lava e o halo em anéis estão bons e ficam como estão.

## M5 (S3): `ember_isle` sem mudança: fundo em "V", rocha cor de lama e pixel 3×
- **Fora do estilo:** a ilha é um triângulo invertido de lados retos com pedras quadradas penduradas, e os picos são
  escadas simétricas: não tem o volume redondo do Tiny Swords. Os 3 tons (`0x7d5048/0x5a3a3a/0x3e2629`) ficam muito
  próximos e o tint `0xe8a890` deixa a rocha cor de lama sobre o céu bege. As rachaduras em brasa são riscos soltos.
  Está em 3×, contra 2× do chão e dos personagens.
- **Textura:** `ember_isle` (`texturas/mundos/ember_isle.png`, 192×156). Onde: `emberclouds/c1.jpg`, 3 ou 4 por tela.
- **Função:** `src/game/backdropart.ts:234-266` (`makeEmberIsle`). O tint fica perto de `src/game/level.ts:4242`.
- **Correção:** S=2 com 96×78 de arte. A base vira uma "gota": meia-elipse em degraus, com 3 lóbulos embaixo (`noise1`)
  e 2 pedras penduradas com `Px.disc` r=3. Tons mais afastados: luz `0x9a5a48`, meio `0x6a3a36`, sombra `0x3e2629` e
  `0x2a1a20` na ponta. Picos assimétricos, com a encosta esquerda mais longa. As rachaduras viram 2 ou 3 rios de 2 px
  (`0xff8a3a` com miolo `0xffd36b`). Tint de distância `0xffb8a0`.

## M6 (S3): Lua em vetor liso com halo translúcido, nos 4 lugares
- **Fora do estilo:** dois `fillCircle` lisos (disco de 1 tom e halo com alpha de 0,18 a 0,25), com crateras em círculos
  lisos. É a peça mais vetorial dos céus noturnos. O contraste fica claro agora que o `haunt_bg` tem uma lua em pixel na
  janela, que está certa.
- **Onde:** voo noturno (`stormflight`), mapa do mundo (Reino das Asas), mapa da área do céu, memórias.
- **Função:** `src/scenes/GameScene.ts:3815-3818`, `src/scenes/WorldScene.ts:749-751`, `src/scenes/MapScene.ts:413-416`,
  `src/scenes/MemoryScene.ts:227-230`.
- **Correção:** uma textura `moon_px` (`Px` 28×28, S=2): disco `0xf4f0d0`, luz `0xfff7dc` no quarto de cima à esquerda,
  sombra `0xd8d0b0` em crescente à direita e 2 crateras de 2×2. O halo vira 2 anéis sólidos de borda em degrau, em
  `0xfff7dc` com alpha 0,12 e 0,22. Os 4 lugares usam a mesma imagem com `setScale`. Dá para aproveitar o desenho da lua
  da janela do `haunt_bg` (`pixelart.ts`, `makeHauntBackdrop`).

## M7 (S3): Mapa do coop "O Elo Partido": ainda são círculos vetoriais sobre o fundo de menu
- **Fora do estilo:** os ícones agora são de pixel (cadeado, visto e caveira, R2-09), o que é bom. Mas os 4 nós
  continuam `fillCircle` mais `strokeCircle(5)` lisos, de cor chapada (`LEVEL_TINT`, sem luz nem sombra), ligados por
  bolinhas lisas, sobre o `backdrop()` (M9). Não tem terra, água nem decoração. É o único mapa do jogo que não é uma
  ilha do Tiny Swords. A caveira do chefe (em 1×) fica pequena demais dentro de um disco de 58 px.
- **Onde:** `coop/v1/volta3/online-fim-paisagem-10-mapa-anfitriao.png`.
- **Função:** `src/scenes/CoopScene.ts:441` (trilha), `:505-507` (`drawNode`).
- **Correção:** a mesma da rodada 2, de custo alto: faixa de mar (`waves` sobre `0x39b5fd`, `water_foam`/`water_rocks`)
  com 4 ilhotas de `tilemap` de 3×2 tiles ligadas pela trilha de quadradinhos do `MapScene`, decoradas com texturas que
  já existem. Opção barata, para esta rodada: assar o nó como textura `Px` S=2 (disco em degrau, luz `+0x202020` no
  quarto de cima à esquerda, sombra na metade de baixo, anel `0xd8a530`/`0xffe066` como o medalhão de
  `MapScene.ts:650-653`), trocar a trilha por quadradinhos `Px` 3×3 contornados e mostrar a caveira em 2×.

## M8 (S3): Pixel 3× em 8 peças de fundo (escala inconsistente); `haunt_bg` avaliado pela primeira vez
- **Fora do estilo:** o resto da arte de código já está em 2×, mas estas continuam em 3×: `sanctuary_isle`
  (`backdropart.ts:158`), `ember_isle` (`:266`), `mine_brace` (`:61`), `mine_lamp` (`:88`), `lock_gate` (`:190`),
  `windmill_blades` (`:293`), `haunt_bg` (`ui/pixelart.ts:853`, `S = 3`) e `map_mansion`.
- **`haunt_bg`** (`texturas/mundos/haunt_bg.png`, 1281×720, a largura ímpar vem de `ceil(1280/3)*3`): a composição é
  boa (papel listrado, janelas com estrelas, cortinas, retratos de olhos vermelhos). Mas, além do 3×, o lambris de
  madeira tem 2 tons chapados, sem luz à esquerda nem filete claro no alto de cada painel. As molduras dos retratos são
  amarelo chapado, e as teias dos cantos são riscos de 1 px. Não há captura de fase do casarão.
- **Correção:** S=2, com o desenho escalado por F = 3/2 como em `makeVolcanoBackdrop` (função `n()`), mantendo o tamanho
  de tela. No lambris: filete `0x6a4a3a` de 1 px no alto e à esquerda de cada painel, miolo `0x4a3228` e sombra
  `0x2e1e1a` à direita e embaixo. Molduras em 3 tons `0xffe066/0xd8a530/0x8a6a1a`. Prioridade: `mine_brace`/`mine_lamp`
  (mina e coop_1), depois `haunt_bg` (tela inteira), depois `sanctuary_isle`/`ember_isle`.

## M9 (S3): `backdrop()` das telas de menu e do coop: zigue-zague vetorial com listras anti-serrilhadas
- **Fora do estilo:** as bordas laterais são polígonos lisos com listras diagonais `lineStyle(6)` de alpha 0,8, sobre o
  céu em degradê. É um fundo de "interface gráfica". O coop usa esse fundo no mapa, na dupla, na abertura e nos
  diálogos.
- **Onde:** `coop/v1/volta3/online-fim-paisagem-10-mapa-anfitriao.png` (bordas azuis dos lados) e as telas de menu.
- **Função:** `src/ui/backdrop.ts:5-23` (listras em `:21`).
- **Correção:** a borda vira uma textura `menu_wave` `Px` S=2 de 32×64 de arte, repetida na vertical: água `0x2a8fd1`,
  crista `0x8fd9ff` de 2 px, sombra `0x1c6aa3`, espuma branca em degraus e contorno `0x1d1a2b` só do lado de dentro.
  Para o diálogo noturno do coop, um `sky_night` em faixas (`#0b1626 #10223a #16304e #1d3e60`) com estrelas de 1 px de
  arte e a `moon_px` (M6).

## M10 (S3): Mapa do mundo: areia da Maré em retângulo reto e halos em elipses translúcidas
- Sem mudança desde a rodada 2 (`WorldScene.ts` não foi tocado). A areia é escolhida por célula, e por isso aparece uma
  quina reta colada na grama. Os brilhos das Terras de Fogo, da fenda e do Céu de Brasa são 4 ou 5 elipses vetoriais com
  alpha de 0,07 a 0,12.
- **Função:** `src/scenes/WorldScene.ts:566` (`GROUND.mare`), `:603-633` (`drawLand`), `:584`, `:651-655`, `:740`, `:758`.
- **Correção:** a da rodada 2 (M9 de lá). Areia só nas células da praia, com a borda do `tiles_sand` na divisa. Os halos
  viram uma textura `Px` S=2 de 2 anéis sólidos (`0xff7a2a`, alpha 0,18 e 0,30), reusada. O reflexo do lago vira 3
  traços retos de 2 px `0xfff1a8`.

## M11 (S4): `tiles_mine` com sobra do filete claro do original
- **Fora do estilo:** na recoloração para terra marrom, o filete de luz da borda do original ficou creme-amarelado
  (`texturas/mundos/tiles_mine.png`, bordas de cima e da esquerda dos blocos). Na mina, iluminada só por tochas, isso
  aparece como um contorno "aceso" em volta de cada plataforma, mais claro que o próprio topo (`darkmine/c1.jpg`, perto
  das tochas).
- **Função:** `src/game/fieldart.ts:145-154` (`makeFieldTiles`, recolor de `tiles_cave` para `tiles_mine`): o realce
  `0xc6f0db` vira `0xe8d8b0` (creme), muito acima do topo `0xb08a50`/`0x9a7a4a`.
- **Correção:** mapear `0xc6f0db` para `0xc8a060` (1 passo acima de `0xb08a50`) e `0x8cc3c4` para `0x9a8a72`.
  As outras recolorações (`tiles_forest`, `tiles_prairie`, `tiles_swamp`) estão boas.

## M12 (S4): Mapa da área: vela, farol, maré e névoa chapados
- Sem mudança (`MapScene.ts:544-600`). A correção é a da rodada 2 (M11 de lá): `ship_sail` com `ship_flag` em escala
  0,35, farol `Px` S=2 (12×40 de arte, listras `0xd42a3c`/`0xf4ead0` com sombra à direita), maré como `tileSprite` de
  `water_top` e névoa com `cloud_0x` original de tint `0xc9d1d8`.

## M13 (S4): `map_mansion` com 2 tons e janelas verde-néon
- Sem mudança (`src/ui/pixelart.ts:940`, `makeMapMansion`). A correção é a da rodada 2 (M12 de lá): coluna de luz
  `0x5e5478`, sombra `0x342c48` sob o beiral, janelas âmbar `0xffd36b` com miolo `0xfff1b0`, 2 delas apagadas, e S=2.
  Combinar com a paleta do `haunt_bg`: usar a mesma janela com estrelas e cortina vermelha, para o mapa e a fase falarem
  a mesma língua.

## M14 (S4): `cloud_05_front` com recorte liso e sombra em degradê
- Sem mudança (`src/game/cloudrider.ts:11-40`). Na prancha (`texturas/mundos/cloud_05_front.png`) a faixa cinza de baixo
  aparece solta, como uma segunda nuvem. Correção: máscara `Px` S=1 de pufes sobre a nuvem original e 1 faixa sólida de
  3 px `0xd8d4c8` colada na base, no lugar do degradê.

---

## O que está bom (não mudar)
- **`coop_vision`**: agora em S=2, no pixel do resto, e colocada na `coop_3` atrás do chão.
- **`haunt_bg`**: composição, papel de parede listrado com xadrez no teto, janelas com céu estrelado e **lua de pixel**,
  cortinas e retratos. Só precisa de S=2 e de luz no lambris (M8). A lua da janela é o modelo para a `moon_px` (M6).
- **Céu do `volcano_bg`** em faixas com xadrez, halo da cratera em anéis sólidos e rios de lava foscos.
- **Água:** `waves`, `water_top`, `water_ball` e o mar com `water_foam`/`water_rocks` originais (`finale/c1.jpg`).
  A lava (`lava_top`, `lava_body` chapada com poucas cascas, `lava_bubble`) fica como fundo e não compete com a luta
  (`volcano/c1.jpg`).
- **`world_pond`** em feijão de pixel com borda de grama, e **`cloud_plank`** (as plataformas pequenas de 3 pufes em
  `emberclouds/c1.jpg`): é o modelo direto para o chão de nuvem (M1).
- **Recolorações `tiles_forest`, `tiles_prairie` e `tiles_swamp`**: mantêm o desenho e o contorno do original.
- **`sanctuary_isle`** com contorno `0x5a4a7a`, que se lê bem ao longe (`wingsgate/c1.jpg`). Só falta S=2.
- **Nuvens originais `cloud_0x`** com tint por tema.
- **Ícones de pixel do mapa do coop** (cadeado, visto e caveira, sem emoji).
