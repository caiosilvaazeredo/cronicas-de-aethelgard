# Arte: mundos (rodada 2): arte-val-mundos

Escopo: fundos e mundos criados em código (céus, nuvens, montanhas e ilhas ao fundo, água/lava, mapa do mundo e da
área, Vila) e, a partir desta rodada, **o modo coop** (mapa "O Elo Partido", telas de diálogo e fundos das 4 fases).
Não avalio os originais do Tiny Swords (`cloud_0x`, `water_foam`, `water_rocks*`, `tilemap`, `tiles_*`), só o uso deles.

**Evidência**
- Catálogo novo: `validacao/arte/rodada-2/` (`catalogo.json`, `pranchas/mundos-1.png`, `texturas/mundos|cenario|interface/*.png`, `referencias.png`).
- Depois da rodada 1 de arte: `validacao/arte/rodada-1-depois/telas/{world,village,menu}.png` e `fases/capturas/{volcano,webbridge,mineentry}`.
- `validacao/qualidade/rodada-2/fases/capturas/*` são de 24/12, **antes** das correções de arte da rodada 1 (25/12). Só usei essas capturas para o que a rodada 1 não mexeu, e conferi no código que esse código continua igual.
- Coop (26/12, as mais novas): `validacao/coop/v1/volta2/{pc-mapa,cel-em-pe-mapa,pc-abertura,coop_1-*,coop_2-*,coop_3-*,coop_boss-*}.png`.

**O que a rodada 1 já corrigiu (não repito):** A1 montanhas da Vila e do menu (R1-14), A2 retalhos do chão do mapa (R1-13), A3 corpo da lava (R1-15), A4 halo e escala do `volcano_bg` (R1-15: S=2 e anéis sólidos), a lagoa do mapa (`world_pond`, R1-13), A12 `cloud_plank` (R1-11), o contorno e o contraste da `sanctuary_isle` (R1-10) e o `map_volcano`/`map_smoke` (R1-15, agora em `Px`).
**Backlog que continua aberto:** A5 lua, A6 caverna, A7 céus, A8 `ember_isle`, A9 chão de nuvem, A10 halos do mapa, A11 vela e farol, A13 `map_mansion`, A14 `backdrop()`, A15 `cloud_05_front` e a escala 3×.

**Lacuna do catálogo (de novo):** `volcano_bg`, `cave_bg`, `sky_high` e `haunt_bg` são lazy (`BootScene.ts:192-203`) e continuam fora do catálogo. As 4 texturas de fundo com nome UUID (1280×260/240/28) e as 15 de 1×1 saíram vazias. Por isso avaliei os fundos pelas capturas. Não há captura do casarão (`haunt_bg`), que fica sem avaliação visual.

---

## M1 (S2): O chão de nuvem jogável continua em vetor liso, com "bolinhas" (A9, sem mudança)
- **Fora do estilo:** `fillRoundedRect`/`fillCircle` anti-serrilhados, sem degrau de pixel. O contorno é uma forma vetorial de 3 px, e os tufos de sombra do miolo são pares de círculos regulares que leem como **estampa de bolinha** (bem visível no lilás do Reino das Asas). A faixa de baixo é um retângulo reto com "dentes" de semicírculo iguais. É o chão onde o herói pisa o tempo todo nas fases de céu e brasa, e fica lado a lado com as nuvens originais em pixel.
- **Onde:** `qualidade/rodada-2/fases/capturas/emberclouds/c1.jpg`, `wingsgate/c1.jpg`, `validacao/capturas/cloudcastle`. Não há chave própria: é assado por `bakeGfx` (vira uma das texturas UUID vazias do catálogo).
- **Função:** `src/game/level.ts:4715` (`enchantedCloud`; as bolinhas estão em `:4747-4750`).
- **Correção:** gerar 3 peças `Px` em S=2 (ponta esquerda, meio repetível e ponta direita, como `fplank_0..3`), com 32 px de arte no meio (64 px de tela = 1 tile). Pufes do topo com `Px.disc` de raio 5–7 alternado, e `Px.outline(0x1d1a2b)`. Quatro tons (as paletas atuais servem): `light` no quarto de cima à esquerda de cada pufe, `base` no corpo, `shade` na metade de baixo, com borda **recortada em pufes** (sem reta), e 1 linha `deep` de 1 px na base. No lugar das bolinhas, 1 arco curto de 3 px de arte em `shade` sob cada pufe de cima, para dar volume. Lilás: `0xffffff/0xece2ff/0xc4b2f2/0x8f78d8`. Brasa: `0xfff0e4/0xffc8a8/0xf0906a/0xc0503a` (a mesma do `cloud_plank` corrigido, que já está certo).

## M2 (S3): Céus em degradê liso e névoa de horizonte em gradiente (A7, sem mudança)
- **Fora do estilo:** `sky` e `sky_high` continuam `createLinearGradient` contínuos. Por cima vêm a névoa de horizonte (`fillGradientStyle` alpha 0→0.85) e, no Céu de Brasa, mais um degradê vermelho→laranja sobre o céu já tingido. São as maiores áreas da tela: fases abertas, Vila, menu, todas as telas com `backdrop()`, as fases 2 e chefe do coop e o mapa do coop. O resultado é limpo, mas é o único elemento "pintado" de uma tela em pixel art. O `volcano_bg` (céu em 9 faixas com xadrez) prova que dá para fazer no estilo.
- **Onde:** `shore/c1.jpg`, `rodada-1-depois/telas/village.png`, `menu.png`, `coop/v1/volta2/coop_2-c1-entrada.png`, `coop_boss-arena.png`, `pc-mapa.png`, `emberclouds/c1.jpg` (no Céu de Brasa a tela inteira vira um bege-laranja chapado, e as nuvens de brasa somem nele).
- **Função:** `src/scenes/BootScene.ts:333` (`makeSky`), `src/scenes/BootScene.ts:546-553` (`sky_high`), `src/game/level.ts:4151` (degradê de brasa), `src/game/level.ts:4177-4184` (névoa).
- **Correção:** quantizar em 7 faixas sólidas com 4 px de xadrez 2×2 entre elas (a textura passa a ter 4 px de largura): `sky` = `#59e3b5 #52cdb2 #4bb8b0 #459fac #3f86a8 #31688a #244a6c`; `sky_high` = `#7fd3ff #8ad8ff #96dcff #a9e2ff #c2ecff #d6f2ff #e3f6ff`. Névoa em 3 faixas sólidas (alpha 0.25/0.5/0.75) com xadrez entre elas. Brasa: trocar o tint mais o degradê por uma textura `sky_ember` em faixas `#7a2a2a #9a3a2e #b8503a #d06a44 #e08a5a #eca878`, escura no alto, para as nuvens salmão (M1) terem contraste.

## M3 (S3): Fundo da caverna e da mina em vetor; agora também é o fundo de 2 das 4 fases do coop (A6, sem mudança)
- **Fora do estilo:** `cave_bg` é um degradê liso com estalactites em curva `quadraticCurveTo` (sem tons, sem contorno, sem degrau). Os pilares de parallax são `fillRoundedRect` de raio 30 (bolhas de pontas redondas) e, na mina, os veios de ouro são `lineStyle(3)` em diagonal, que leem como **chuva amarela** (coop_1). A mina ainda põe um véu `fillGradientStyle` marrom por cima de tudo. Resultado: fundo borrado, "flash", atrás de cenário e personagens em pixel.
- **Onde:** `rodada-1-depois/fases/capturas/webbridge/c1.jpg`, `mineentry`, `coop/v1/volta2/coop_1-c0-entrada.png` e `coop_1-c3-entrada.png` (A Toca da Fronteira, mina), `coop_3-c2-entrada.png` e `coop_3-c3-entrada.png` (A Mata das Teias).
- **Função:** `src/scenes/BootScene.ts:518-545` (`makeCaveAndHighSky`), `src/game/level.ts:4244-4275` (`caveBackground`: véu em `:4253`, pilares em `:4259-4262`, veios em `:4263-4270`).
- **Correção:** `cave_bg` em `Px` S=2, como `makeVolcanoBackdrop`: teto em 6 faixas (`0x0b1d24 0x10262e 0x163a44 0x1b434e 0x163a44 0x0f2a32`) com xadrez. Estalactites como triângulos em degrau (`noise1` na borda), face esquerda `0x2a5a66`, meio `0x1e4a55`, sombra `0x0e252d`, e a camada de trás sem a face clara. Pilares numa textura `cave_pillar` `Px` repetível na vertical (16×64 de arte, S=2): borda de luz de 2 px à esquerda e coluna de sombra à direita. Mina = a mesma textura com tint ocre, **sem** o véu em degradê (ou com o véu num retângulo de alpha fixo). Veios de ouro como 3–4 pixels de arte `0xb88a3a` com 1 px `0xe0b860` em cima, carimbados no pilar, em vez de linhas.

## M4 (S3): Mapa do coop "O Elo Partido": não há mundo, só círculos vetoriais sobre o fundo de menu
- **Fora do estilo:** o mapa das 4 fases é o `backdrop()` (M5) mais 4 discos `fillCircle`/`strokeCircle` lisos de 48–58 px (tons chapados `0x8a6a3a`, `0x2a8fd1`, `0x6a8a3a`, `0x8a4a6a`, sem luz nem sombra) ligados por uma trilha de bolinhas lisas, com emojis `🔒`/`✔`. Não tem chão, água nem a decoração da fase: é o único mapa do jogo que não é uma ilha do Tiny Swords (compare com o mapa da área, `qualidade/rodada-2/capturas/telas/map_paisagem.jpg`, que tem ilhas de areia, espuma e trilha de quadradinhos). Em retrato (`cel-em-pe-mapa.png`) a metade de cima e a de baixo ficam vazias, o nó 1 encosta na borda esquerda e o rótulo "O TROLL DO VAU" é cortado pela borda listrada da direita.
- **Onde:** `coop/v1/volta2/pc-mapa.png`, `cel-em-pe-mapa.png`, `cel-deitado-mapa.png`.
- **Função:** `src/scenes/CoopScene.ts:399-430` (`createMap`, trilha em `:408-416`), `src/scenes/CoopScene.ts:466-490` (`drawNode`), cores em `CoopScene.ts:101` (`LEVEL_TINT`).
- **Correção:** montar o mapa como uma faixa de ilha, com o mesmo código do mapa da área (`MapScene`): mar `waves` sobre `0x39b5fd` com `water_foam` e `water_rocks` originais, e 4 ilhotas de `tilemap`/`tiles_sand` de 3×2 tiles ligadas pela trilha de quadradinhos contornados que já existe no `MapScene`. Cada ilhota com a decoração da fase, só com texturas existentes: coop_1 `prop_cave` + `mine_brace`; coop_2 `prop_dock` + `crate`; coop_3 `web_px` + 2 pinheiros; chefe `prop_snag_swamp` + `bld_*` sombrio. Nó = o medalhão do mapa da área (anel `0xd8a530`/`0xffe066` com miolo, `MapScene.ts:650-653`), já assado em textura `Px` S=2 para não ficar liso. Cadeado e visto em `Px` (ícones de 12×12 de arte, S=2) em vez de emoji. Em retrato, empilhar as ilhotas em zigue-zague vertical para ocupar a tela.
- **Extra (coop):** a textura `coop_vision` (figura roxa e caveira da colina, `src/game/coopart.ts:375-406`) é gerada mas **ninguém a põe na cena**: `vision: [3, 14]` em `coopLevels.ts:550` não tem quem leia. Além disso, ela está em S=1, metade do pixel do resto. Ao colocar, gerar em S=2 (22×24 de arte) ou exibir com `setScale(2)`, com um tint de distância opaco como a `sanctuary_isle`.

## M5 (S3): `backdrop()` das telas de menu e do coop: zigue-zague vetorial e listras anti-serrilhadas (A14, sem mudança)
- **Fora do estilo:** as bordas são polígonos lisos com listras diagonais `lineStyle(6)` de alpha 0.8, sobre o céu em degradê com um véu escuro. É um fundo de "interface gráfica" num jogo em pixel art. Ficou mais visível nesta rodada: o coop usa esse fundo em 4 telas (dupla, mapa, abertura e diálogos), e no diálogo da abertura ele é a noite "em que o céu estalou", sem lua, estrelas nem horizonte (`pc-abertura.png`).
- **Onde:** `coop/v1/volta2/pc-mapa.png`, `pc-abertura.png`, `pc-dupla.png`, `qualidade/rodada-2/capturas/telas/settings_paisagem.jpg` e as outras 12 telas que chamam `backdrop()`.
- **Função:** `src/ui/backdrop.ts:5-23`; no coop, `src/scenes/CoopScene.ts:272, 400, 560, 693`.
- **Correção:** borda de ondas em `Px` S=2 numa textura `menu_wave` de 32×64 de arte repetida na vertical (tileSprite): água `0x2a8fd1`, crista `0x8fd9ff` de 2 px, sombra `0x1c6aa3`, espuma branca em degraus (o desenho do `water_top` girado), contorno `0x1d1a2b` só do lado de dentro. Para o diálogo noturno do coop, um `sky_night` em faixas (`#0b1626 #10223a #16304e #1d3e60`) com estrelas de 1 px de arte e a lua `moon_px` de M7.

## M6 (S3): `ember_isle` não mudou: fundo em "V", picos em escada, rocha lamacenta, pixel 3× (A8)
- **Fora do estilo:** a ilha é um triângulo invertido de lados retos com 3 pedras quadradas penduradas, e os picos são escadas simétricas: nada do volume arredondado do Tiny Swords. Os 3 tons (`0x7d5048/0x5a3a3a/0x3e2629`) ficam muito próximos, e o tint pálido `0xe8a890` deixa a rocha cor de lama sobre o céu laranja. As rachaduras em brasa são riscos soltos de 1 px. Está a 3× (64×52 de arte → 192×156), enquanto o chão de nuvem e os personagens estão a 2×. A rajada de vento (`streak`) passa por cima dela.
- **Textura:** `ember_isle` (`validacao/arte/rodada-2/texturas/mundos/ember_isle.png`, 192×156). Onde: Céu de Brasa (`emberclouds/c1.jpg`), 3–4 ilhas por tela.
- **Função:** `src/game/backdropart.ts:234-266` (`makeEmberIsle`); tint em `src/game/level.ts:4238`.
- **Correção:** refazer em S=2 com 96×78 de arte (mesmo tamanho de tela). Base em "gota": meia-elipse em degraus com 3 lóbulos por baixo (`noise1` no contorno de baixo) e 2 pedras penduradas redondas (`Px.disc` r=3). Rocha com tons mais afastados: luz `0x9a5a48` (1 px no topo de cada pico e na face esquerda), meio `0x6a3a36`, sombra `0x3e2629` na metade direita e embaixo, e `0x2a1a20` só na ponta de baixo. Picos assimétricos, com a encosta esquerda mais longa. Rachaduras como 2–3 rios de 2 px (`0xff8a3a` com miolo `0xffd36b`) saindo da cratera, como em `drawCone`. Tint de distância `0xffb8a0`/`0xffd0b8` (mais saturado, menos pálido). Vento com profundidade menor que `DEPTH.sky + 0.5`.

## M7 (S3): Lua em vetor liso com halo translúcido, em 4 lugares (A5, sem mudança)
- **Fora do estilo:** dois `fillCircle` lisos (disco de 1 tom e halo de alpha 0.18–0.25), com crateras em círculos lisos na memória. É a peça mais vetorial do céu noturno, ao lado das ilhas e nuvens em pixel. No voo noturno ela tem 46 px de raio e fica bem no alto da tela.
- **Onde:** `qualidade/rodada-2/fases/capturas/stormflight/c1.jpg`, `rodada-1-depois/telas/world.png` (Reino das Asas), mapa da área do céu, memórias.
- **Função:** voo `src/scenes/GameScene.ts:3701-3702`, `src/scenes/WorldScene.ts:748-751`, `src/scenes/MapScene.ts:413-416`, `src/scenes/MemoryScene.ts:227-230`.
- **Correção:** uma textura `moon_px` (`Px` 28×28, S=2, em `ui/pixelart.ts`): disco `0xf4f0d0`, luz `0xfff7dc` no quarto de cima à esquerda, sombra `0xd8d0b0` em crescente à direita, 2 crateras de 2×2 `0xd8d0b0`, sem contorno. Halo em 2 anéis sólidos de pixel (`0xfff7dc` com alpha 0.12 e 0.22, borda em degrau). Os 4 lugares usam a mesma imagem com `setScale`.

## M8 (S3): Vulcão do fundo lê como pirâmide de tijolo (depois da R1-15)
- **Fora do estilo:** a R1-15 acertou a escala (S=2) e o halo (anéis sólidos), mas os "estratos" (traços horizontais de 2–7 px a cada 5–8 px de arte, com brilho embaixo) cobrem o cone inteiro de forma regular. A 2× eles viram **fileiras de tijolo**, e com as encostas quase retas (`pow(t, 0.85)`) o vulcão grande parece uma pirâmide de pedra. A luz à esquerda e a sombra à direita se perdem no padrão. É o maior elemento da tela nas fases de vulcão.
- **Onde:** `rodada-1-depois/fases/capturas/volcano/c1.jpg` (vulcão do centro-direita). Textura `volcano_bg` (lazy, fora do catálogo).
- **Função:** `src/ui/pixelart.ts:175` (`drawCone`): perfil em `:181-184`, estratos em `:199-210`, pedrinhas em `:211-218`.
- **Correção:** perfil côncavo (`pow(t, 1.35)`: topo estreito e a base abrindo, como o `map_volcano`). Trocar os estratos por 4–6 rachaduras longas e oblíquas que seguem a encosta, só na metade de sombra, em `pal[3]` (não `pal[4]`) e sem o brilho embaixo. Cortar as pedrinhas pela metade. Face de luz `pal[0]` mais larga (`u < -0.35`), para ler 3 volumes: luz, meio e sombra. Os rios de lava foscos estão bons.

## M9 (S3): Mapa do mundo: areia da Maré em retângulo reto e halos em elipses translúcidas (A2 resto, A10)
- **Fora do estilo:** com a R1-13 o chão ficou de uma cor só (bom), mas a areia da Maré continua escolhida por célula "mais perto da área". Por isso ela é um retângulo de quina viva colado na grama (linha vertical reta sob "Vila dos Ossos"), sem a borda de transição do tileset. O brilho das Terras de Fogo, da fenda vulcânica e do Céu de Brasa e o lago de lava continuam em 4–5 elipses vetoriais de alpha 0.07–0.12 (círculo borrado em volta do vulcão), e o reflexo do lago são elipses lisas.
- **Onde:** `rodada-1-depois/telas/world.png` (canto de baixo à esquerda; vulcão em "Terras de Fogo"), mapa das Terras de Fogo.
- **Função:** `src/scenes/WorldScene.ts:566` (`GROUND.mare`), `:603-633` (`drawLand`), `:584` (mar de lava), `:651-655` (lago de lava: reflexo e brilho), `:740` (Céu de Brasa), `:758` (fenda).
- **Correção:** areia só nas células com borda de mar (praia), e na divisa areia/grama usar as colunas de borda do `tiles_sand` por cima da grama (1 célula de transição com recorte irregular), ou pôr `bush`/`stone` originais na quina. Halos: 2 anéis sólidos de pixel (textura `Px` S=2 de 48×24 de arte, `0xff7a2a` alpha 0.18 por fora e 0.30 por dentro, borda em degrau), reusados nos 4 lugares. Reflexo do lago: 3 traços retos de 2 px `0xfff1a8` (como `waves`) em vez de elipses.

## M10 (S3): Pixel 3× ainda em várias peças de fundo (escala inconsistente)
- **Fora do estilo:** o resto da arte de código já está em 2× (`lava_*`, `volcano_bg`, `fplank_*`, `cloud_plank`, `hfloor_*`, `world_pond`), mas estas continuam em 3×, com pixel 50% maior lado a lado com o chão e os personagens: `sanctuary_isle` (`backdropart.ts:158`), `ember_isle` (`:266`), `mine_brace` (`:61`), `mine_lamp` (`:88`), `lock_gate` (`:190`), `windmill_blades` (`:293`), `haunt_bg` (`ui/pixelart.ts:853`, `S = 3`) e `map_mansion` (`ui/pixelart.ts:960`). Na mina do coop (`coop_1-c0-entrada.png`) os pilares `mine_brace` têm pixel visivelmente mais grosso que o chão e os lampiões.
- **Correção:** S=2 com o desenho escalado por F = 3/2, como já foi feito em `makeVolcanoBackdrop` (`ui/pixelart.ts:278-281`, função `n()`), mantendo o tamanho de tela (ex.: `sanctuary_isle` 96×90 de arte, `mine_brace` com a arte ×1,5). Aproveitar para dar o 3º tom que falta ao refazer (sombra `0x6a5aa0` na metade direita das torres do santuário). Prioridade: `mine_brace`/`mine_lamp` (fases de mina e coop_1) e `haunt_bg` (tela inteira).

## M11 (S4): Mapa da área: vela, farol, maré e névoa chapados (A11, sem mudança)
- **Fora do estilo:** a vela do navio é um retângulo creme liso com um círculo preto (ícone, não vela), e o mastro é um retângulo de 1 tom. O farol são 6 `fillRect` listrados sem sombra, com telhado em triângulo liso. A maré das fases 7 e 9 é uma faixa `fillRect` azul reta atravessando a ilha. As vagas não construídas são elipses translúcidas de névoa.
- **Onde:** `qualidade/rodada-2/capturas/telas/map_paisagem.jpg` (fase 8 "Navio pirata: mastros", farol da 7, faixas azuis da 7 e 9).
- **Função:** `src/scenes/MapScene.ts:544-549` (maré), `:555-563` (farol), `:564-575` (vela), `:596-600` (`drawFog`).
- **Correção:** vela = `ship_sail` + `ship_flag` (já em pixel) com `setScale(0.35)`. Farol em `Px` S=2 (12×40 de arte): listras `0xd42a3c`/`0xf4ead0`, coluna de sombra à direita `0x9a1e2c`/`0xc8bea4`, lanterna `0xfff1a8` com 1 px `0xffffff`, telhado `0x3a2a4a`, contorno `0x1d1a2b`. Maré: tileSprite de `water_top` + `waves` recortado na largura da ilha. Névoa: `cloud_0x` original com tint `0xc9d1d8` e alpha 0.7.

## M12 (S4): `map_mansion` com 2 tons e janelas verde-néon (A13, sem mudança)
- **Fora do estilo:** paredes e telhado sem luz à esquerda, sem sombra sob o beiral, e janelas `0xd8ff8a` saturadas que destoam da paleta suave. Em 3×.
- **Textura:** `map_mansion` (`validacao/arte/rodada-2/texturas/interface/map_mansion.png`, 180×156). Mapa da área do casarão.
- **Função:** `src/ui/pixelart.ts:940` (`makeMapMansion`).
- **Correção:** coluna de luz `0x5e5478` na parede esquerda, sombra `0x342c48` sob o beiral e na face direita da torre, borda clara `0x52386e` a cada fileira de telha. Janelas âmbar `0xffd36b` com miolo `0xfff1b0` (como o `mine_lamp`), 2 delas apagadas `0x2a2238`. S=2 com 90×78 de arte.

## M13 (S4): `cloud_05_front` com recorte liso e sombra solta (A15, parte não feita)
- **Fora do estilo:** a frente da nuvem é recortada com `quadraticCurveTo` e pintada com degradê: a borda dos arcos é lisa, e a faixa de sombra cinza fica destacada embaixo, como uma segunda nuvem. Na escala 0,48 do mapa passa, mas a textura é grande (576×256) e aparece no menu, sob o Xamã.
- **Textura:** `cloud_05_front` (`validacao/arte/rodada-2/texturas/mundos/cloud_05_front.png`). Onde: menu (`rodada-1-depois/telas/menu.png`), ilha de nuvem do Reino das Asas e do Céu de Brasa no mapa do mundo.
- **Função:** `src/game/cloudrider.ts:11-40` (`ensureFront`); uso em `src/scenes/WorldScene.ts:669-675`.
- **Correção:** máscara `Px` S=1 de pufes (`disc`) sobre a nuvem original, mantendo só os pixels dela (sem repintar). Trocar o degradê por 1 faixa sólida de 3 px `0xd8d4c8` colada na base da máscara.

---

## O que está bom (não mudar)
- **Correções da rodada 1, conferidas nas capturas:** cordilheira da Vila e do menu em degraus de pixel com 3 tons e neve em 2 tons (`telas/village.png`, `menu.png`). Lago do mapa (`world_pond`) em feijão de pixel com borda de grama. Chão do mapa sem mosaico. `lava_body` chapada com poucas cascas, que finalmente deixa a lava como fundo e não compete com a luta. Halo da cratera em anéis sólidos. `cloud_plank` com 3 pufes e 3 tons. `sanctuary_isle` com contorno `0x5a4a7a`, que lê bem ao longe (`wingsgate/c1.jpg`).
- **Água:** `waves`, `water_top` e o mar do mapa com `water_foam`/`water_rocks` originais. No coop, a beira d'água da Maré (`coop_2-c1-entrada.png`) e o pântano do Troll (`coop_boss-arena.png`) estão no estilo.
- **`lava_top`** e os **rios de lava foscos** do `drawCone`: referência de líquido no pacote.
- **Céu do vulcão em faixas com xadrez** e os rochedos de basalto com contorno: o modelo para M2 e M3.
- **Nuvens originais `cloud_0x`** com tint por tema (cinza à noite, salmão na brasa, creme no dia).
- **Mapa da área:** ilhas de areia com espuma e a trilha de quadradinhos contornados. É o modelo para o mapa do coop (M4).
- **Fundos das fases do coop que reusam os temas existentes** (Maré, pântano do chefe): estão consistentes com o modo história. O que destoa no coop é herdado de M2, M3 e M5, e se resolve na fonte.
