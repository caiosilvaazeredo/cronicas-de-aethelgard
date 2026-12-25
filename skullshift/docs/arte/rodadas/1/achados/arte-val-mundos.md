# Arte: mundos (rodada 1): arte-val-mundos

Escopo: fundos e mundos criados em código (céus, montanhas, ilhas ao fundo, água/lava, mapa do mundo e das áreas, vila).
Não avalio os originais do Tiny Swords: `cloud_01..08`, `water_foam`, `water_rocks*`, `tilemap` e `tiles_meadow/cave/sky/volcano` são
cópias de `Tilemap_color1..5`, conforme `scripts/import-assets.sh:98-163`. Avalio só o uso deles (tint, recorte).

Evidência: `validacao/arte/rodada-1/` (catálogo, `pranchas/mundos-1.png`, `texturas/mundos|cenario|interface/*.png`),
`validacao/qualidade/rodada-2/fases/capturas/*` (shore, road, hightide, lilypads, webbridge, darkmine, volcano, lavatide,
emberclouds, wingsgate, stormflight, finale, p_vila), `validacao/qualidade/rodada-2/capturas/telas/{world,map,village,settings}_paisagem.jpg`, `validacao/capturas/cloudcastle`.

Lacunas do catálogo (para a próxima rodada): `volcano_bg`, `cave_bg`, `sky_high` e `haunt_bg` são lazy (`BootScene.ts:192-203`) e não
entraram no catálogo. As texturas de fundo com nome UUID (`texturas/cenario/c444e373…png` 1280x260, `37d9cba5…png` 1280x240, `607e083d…`, `8d422d9b…` 1280x28)
saíram em branco (RenderTexture/bake capturado vazio). Por isso avaliei os fundos pelas capturas. As capturas `menu_*.jpg` também estão vazias (só fundo azul-escuro).

Escala de pixel de referência: os originais aparecem a ~1 px de arte por px de tela (personagem 192 px, tile 64 px, escala 1).
A arte de código usa `Px.toTexture(..., 2)` ou `3`, ou seja, pixel 2–3x maior. Isso aparece como observação em vários achados abaixo.

---

## A1 (S2): Montanhas e morros da Vila (e do menu) em vetor liso, fora do estilo pixel
- **Fora do estilo:** triângulos enormes com contorno vetorial de 8 px anti-serrilhado, faces chapadas (um tom por triângulo, cortes retos de luz/sombra), neve em polígono liso. Os morros verdes são elipses lisas. Sem nenhum degrau de pixel, contrastam com a grama e as casas do Tiny Swords logo na frente. É a imagem que mais destoa no jogo: ocupa ~40% da tela da Vila.
- **Textura / onde:** desenho direto em Graphics, assado com `bakeGfx` (são as texturas UUID 1280x… que saíram em branco). Vila (`village_paisagem.jpg`), menu principal (`MenuScene.ts:140-141`, com alpha 0.55).
- **Função:** `ui/props.ts:566` `drawMountains` e `ui/props.ts:292` `drawHills`. Uso: `scenes/VillageScene.ts:231-239`, `scenes/MenuScene.ts:140`.
- **Correção:** gerar a cordilheira como `Px` (do mesmo jeito que `makeVolcanoBackdrop`, `ui/pixelart.ts:250`) em S=2, com uma largura de 1280 px repetida em tileSprite. Encostas com `noise1` em degraus de 1 px de arte. Três tons por pico: luz à esquerda `0x9cc4e4`, meio `0x6f9fc8`, sombra `0x527aa6`, com uma faixa de transição em xadrez (`checker`) entre luz e meio. Neve em dois tons, `0xf4f8ff` e `0xc8d8ee` (sombra à direita). Contorno `0x1d1a2b` só na silhueta de cima (`Px.outline`). Para a cadeia mais distante, sem contorno e com cor de névoa `0xa8c8e0`. Os morros também em `Px`: meia-elipse em degraus, verde `0x6fb86a`, luz `0x8fd07a`, sombra `0x4f9a4c` e contorno só no topo.

## A2 (S2): Mapa do mundo com retalhos quadrados de chão de cores diferentes
- **Fora do estilo:** cada célula de 64 px do continente pega o tileset/tint da área mais próxima (Voronoi por distância), o que gera blocos retangulares de verde-escuro, lilás, ocre e cinza-azulado colados lado a lado, sem transição. O pior caso é `tiles_cave` (penhasco cinza) usado como chão plano no meio do gramado, sob Vila dos Ossos e Caverna das Teias. O continente parece um mosaico de quadrados, não uma ilha do Tiny Swords.
- **Textura / onde:** `tilemap`, `tiles_cave`, `tiles_volcano`, `tiles_sand` com `setTint`. Tela Mundo (`world_paisagem.jpg`).
- **Função:** `scenes/WorldScene.ts:529-538` (tabela `GROUND`) e `scenes/WorldScene.ts:566-598` (`drawLand`).
- **Correção:** chão único por massa de terra (`tilemap` sem tint) e identidade da área por decoração (casas, árvores, pedras, teia, lago), que já existe. Se quiser cor por área, use só tints claros (≥ `0xe8e8e8`) e troque de tileset apenas na borda de um planalto (`plateau`), nunca em célula plana. A areia da Maré pode ficar, mas com borda de transição (linha de células de areia usando a coluna de borda do tileset de areia sobre a grama). Nada de `tiles_cave`/`tiles_volcano` como chão plano.

## A3 (S2): Corpo da lava ruidoso demais, compete com personagens e HUD
- **Fora do estilo:** padrão de células (Voronoi) com veios escuros e claros em xadrez a 2x, alto contraste entre vermelho, laranja e marrom, repetindo a cada 128 px. Ocupa o terço de baixo da tela nas fases de vulcão e vibra visualmente. O Tiny Swords trata líquido como cor quase chapada, com poucos brilhos.
- **Textura:** `lava_body` (`texturas/mundos/lava_body.png`, 128x96). Fases `volcano`, `lavatide`, e geysers/forja.
- **Função:** `ui/pixelart.ts:455-484` (`makeLavaTextures`, corpo).
- **Correção:** base chapada `0xe8502a`. Poucas "cascas" escuras `0xb8361e` (6–8 células pequenas por ladrilho, só o miolo, sem veio contínuo). Brilho `0xff8a3a` só nas bordas de cima das cascas. Pontos quentes raros `0xffd36b` (1–2 por ladrilho). Sem xadrez no corpo. Escurecer a lava com a profundidade em 2 faixas sólidas (`0xd8442a` e depois `0xc03a26` a partir de ~48 px abaixo da crista) em vez de padrão. Manter `lava_top`, que está bom.

## A4 (S3): Fundo do vulcão em pixel 3x com degraus serrilhados e halos em xadrez
- **Fora do estilo:** pixel 3x maior que o dos personagens (escala inconsistente). As encostas longas dos cones viram escada serrilhada. Os halos das crateras são um xadrez grosso que lê como "8-bit/dither", sem o volume fofo do pacote. O céu em faixas com transição em xadrez está ok.
- **Textura:** `volcano_bg` (lazy, fora do catálogo). Capturas `volcano/c1.jpg`, `lavatide/c1.jpg`.
- **Função:** `ui/pixelart.ts:250` (`makeVolcanoBackdrop`, `S = 3`), `drawCone` em `ui/pixelart.ts:155`, `craterGlow`.
- **Correção:** `S = 2`. Halo da cratera em 2 anéis sólidos (`0xb53d1f` e `0x7a2120`) em vez de xadrez. Encostas com um tom de luz à esquerda (`0x9c6450`) e sombra à direita (`0x5a3430`), como no `map_volcano`. Contorno `0x1d1a2b` só na silhueta dos cones próximos.

## A5 (S3): Lua em vetor liso com halo translúcido (4 lugares)
- **Fora do estilo:** círculos de Graphics anti-serrilhados, um tom só, crateras em círculos lisos e halo de alpha 0.18–0.25. É a peça mais "vetorial" do céu noturno, ao lado das ilhas em pixel.
- **Onde:** voo noturno (`stormflight/c1.jpg`), Reino das Asas no mapa do mundo, mapa da área do céu, memórias.
- **Função:** `scenes/GameScene.ts:3396-3399`, `scenes/WorldScene.ts:717-719`, `scenes/MapScene.ts:413-416`, `scenes/MemoryScene.ts:227-230`.
- **Correção:** uma textura `moon_px` só (`Px` 28x28, S=2): disco `0xf4f0d0`, luz `0xfff7dc` no quarto de cima à esquerda, sombra `0xd8d0b0` em lua crescente à direita, 2 crateras de 2x2 em `0xd8d0b0`, sem contorno (objeto de céu distante). Halo em 2 anéis de pixel (discos S=2 em `0xfff7dc` com alpha 0.12 e 0.22, borda em degrau). Reusar nos 4 lugares.

## A6 (S3): Fundo da caverna em vetor (degradê liso, estalactites em curva, pilares arredondados)
- **Fora do estilo:** gradiente linear liso, estalactites em curvas Bézier sem contorno nem tons, pilares em `fillRoundedRect` com raio 30. Resultado borrado e "flash", sem pixel.
- **Textura:** `cave_bg` (lazy) + pilares em Graphics. Capturas `webbridge/c1.jpg`, `darkmine/c1.jpg`.
- **Função:** `scenes/BootScene.ts:497-522` (`makeCaveAndHighSky`), `game/level.ts:4240` (`caveBackground`, pilares).
- **Correção:** gerar em `Px` S=2 como o vulcão: teto em 5–6 faixas (`0x0b1d24`, `0x10262e`, `0x163a44`, `0x1b434e`, `0x0f2a32`) com transição em xadrez. Estalactites em triângulos de degrau, com face esquerda `0x2a5a66`, meio `0x1e4a55` e sombra `0x0e252d`. Pilares como textura `Px` repetível na vertical, com borda clara à esquerda e escura à direita. Nas minas, a mesma textura com tint ocre (já existe o caminho do tint).

## A7 (S3): Céus em degradê liso e "névoa" de horizonte em gradiente
- **Fora do estilo:** `sky` e `sky_high` são `createLinearGradient` contínuos. A névoa do horizonte é `fillGradientStyle` de alpha 0→0.85 numa faixa de ~400 px. São as maiores áreas da tela em quase todas as fases abertas, na Vila e nos menus. Ficam limpos, mas não têm cara de pixel art (o vulcão, com faixas, prova que dá para fazer no estilo).
- **Textura:** `sky` (`texturas/mundos/sky.png`, 1x720), `sky_high` (lazy). Capturas `shore`, `road`, `hightide`, `wingsgate`, `p_vila`.
- **Função:** `scenes/BootScene.ts:333-346` (`makeSky`), `scenes/BootScene.ts:525-532`, `game/level.ts:4170-4182` (névoa).
- **Correção:** quantizar o mesmo degradê em 7 faixas sólidas (`#59e3b5`, `#52cdb2`, `#4bb8b0`, `#459fac`, `#3f86a8`, `#31688a`, `#244a6c`), com 4 px de transição em xadrez de 2x2 px entre elas (a textura passa de 1 px para 4 px de largura e continua barata). Névoa: 3 faixas sólidas de alpha 0.25, 0.5 e 0.75, com xadrez entre elas.

## A8 (S3): Ilhas flutuantes ao fundo: brasa em triângulo duro e as duas em pixel 3x
- **Fora do estilo:** `ember_isle` tem o fundo em "V" reto e picos em escada, sem o volume arredondado do Tiny Swords. A rocha tem 3 tons muito próximos (`0x5a3a3a`/`0x3e2629`/`0x7d5048`), e o `setTint` pálido (`0xe8a890`) a deixa lamacenta. Faixas de vento passam por cima. `sanctuary_isle` está melhor, mas também lê chapada (lilás quase de um tom só depois do tint `0xece6ff`). As duas estão a 3x.
- **Textura:** `ember_isle` (`texturas/mundos/ember_isle.png`), `sanctuary_isle` (`texturas/cenario/sanctuary_isle.png`). Capturas `emberclouds/c1.jpg`, `wingsgate/c1.jpg`, `stormflight/c1.jpg`.
- **Função:** `game/backdropart.ts:174` (`makeEmberIsle`), `game/backdropart.ts:55` (`makeSanctuary`). Tint em `game/level.ts` (`sanctuary`, logo após a linha 4210).
- **Correção:** base da ilha em "gota" com 3–4 lóbulos arredondados (meia-elipse em degraus + 2 pedras penduradas). Rocha da brasa: luz `0x9a5a48`, meio `0x6a3a36`, sombra `0x3e2629`, com borda de luz de 1 px no topo de cada pico. Gerar em S=2 com base 96x78 para manter o tamanho. Distância com tint mais saturado e menos pálido (`0xffb8a0`) e o vento atrás da ilha (profundidade menor que `DEPTH.sky + 0.5`). Santuário: acentuar a sombra `0x6a5aa0` na metade direita das torres e da rocha.

## A9 (S3): Chão de nuvem (céu e brasa) em vetor anti-serrilhado com "bolinhas"
- **Fora do estilo:** feito com `fillCircle` e `fillRoundedRect` lisos: o contorno é vetorial, sem degrau de pixel. Os tufos de sombra no miolo viram "bolinhas" regulares que leem como estampa de bolinha, não como volume. A faixa de baixo é um retângulo reto.
- **Onde:** `emberclouds/c1.jpg`, `wingsgate/c1.jpg`, `cloudcastle`.
- **Função:** `game/level.ts:4711` (`enchantedCloud`).
- **Correção:** desenhar os pufes com `Px.disc` em S=2 e assar como textura repetível (peça de ponta esquerda, meio e ponta direita, como `fplank_0..3`). Contorno `0x1d1a2b` via `Px.outline`. 3 tons: luz no topo-esquerdo dos pufes, base, sombra na metade de baixo, com 1 linha `deep` de sombra recortada em pufes por baixo. No lugar das bolinhas, 2–3 arcos curtos de 3 px em tom `shade`, abaixo de cada pufe de cima.

## A10 (S3): Lago da Lagoa no mapa do mundo em elipses lisas (já existe `prop_pond`)
- **Fora do estilo:** três elipses vetoriais chapadas com reflexos em elipse, ao lado das casas e pedras originais. O lago de lava do Vulcão no mapa e os halos de brilho (`fillCircle` com alpha 0.08 em 4 camadas) também são vetor liso.
- **Onde:** `world_paisagem.jpg` ("Lagoa dos Lagartos").
- **Função:** `scenes/WorldScene.ts:663-668` (lagoa), `scenes/WorldScene.ts:612-620` (lago de lava), halos em `WorldScene.ts:706-708` e `724-726`.
- **Correção:** usar a textura `prop_pond` (pedras, juncos e vitórias-régias, já no estilo) com `setScale(0.55)` no lugar das elipses, e `prop_lava` no lago de lava. Halos em 2 anéis de pixel (A5) em vez de 4 círculos translúcidos.

## A11 (S3): Mapa da área: vela do navio e farol chapados
- **Fora do estilo:** a vela é um retângulo branco liso com um círculo preto, e o mastro é um retângulo. O farol é feito de faixas `fillRect` de um tom só. Nenhum tem sombra nem luz, e destoam das ilhas de areia do tileset.
- **Onde:** `map_paisagem.jpg` (fase 8 "Navio pirata: mastros", farol da fase 7).
- **Função:** `scenes/MapScene.ts:546-569`.
- **Correção:** usar `ship_sail` e `ship_flag` (já existem, em pixel) com `setScale(0.35)` no lugar da vela. O farol em `Px` S=2 (12x40 de arte): listras `0xd42a3c`/`0xf4ead0` com coluna de sombra à direita (`0x9a1e2c`/`0xc8bea4`), lanterna `0xfff1a8` com brilho `0xffffff` e telhado `0x3a2a4a`, contornado em `0x1d1a2b`.

## A12 (S4): `cloud_plank` (nuvem de brasa pequena) chapada e sem forma de nuvem
- **Fora do estilo:** um "monte" de 2 tons a 3x, sem luz e sem pufes. Lê como laje rosa, não como nuvem, ao lado das nuvens originais.
- **Textura:** `cloud_plank` (`texturas/mundos/cloud_plank.png`, 63x21). `emberclouds/c1.jpg`.
- **Função:** `game/fieldart.ts:56-63`.
- **Correção:** 3 pufes (`Px.disc` de raio 3, 4 e 3) com luz `0xfff0e4` no alto-esquerdo, base `0xffc8a8`, sombra `0xf0906a` na faixa de baixo e linha `0xc0503a` de 1 px na base. Mesma paleta do chão de nuvem de brasa (A9), em S=2 com 32x10 de arte.

## A13 (S4): `map_mansion` com 2 tons e janelas néon
- **Fora do estilo:** corpo e telhado quase sem volume (não há luz à esquerda), janelas verde-limão `0xd8ff8a` saturadas que destoam da paleta suave. A 3x.
- **Textura:** `map_mansion` (`texturas/interface/map_mansion.png`). Mapa da área da casa assombrada.
- **Função:** `ui/pixelart.ts:936` (`makeMapMansion`).
- **Correção:** coluna de luz `0x5e5478` na parede esquerda e sombra `0x342c48` sob o beiral. Telhas com borda clara `0x52386e` a cada fileira. Janelas âmbar `0xffd36b` com miolo `0xfff1b0` (como `mine_lamp`). S=2 com 90x78 de arte, ou recolor de `bld_black_house2`/`bld_purple_house3` em tons roxos.

## A14 (S4): Fundo das telas de menu com zigue-zague vetorial e listras anti-serrilhadas
- **Fora do estilo:** faixas laterais em polígono liso, listras diagonais em `lineStyle(6)` alpha 0.8 sobre o céu em degradê escurecido. É o único fundo "gráfico de interface" num jogo em pixel art.
- **Onde:** `settings_paisagem.jpg` e todas as telas que chamam `backdrop()`.
- **Função:** `ui/backdrop.ts:5-23`.
- **Correção:** borda de ondas em `Px` S=2 repetida na vertical: água `0x2a8fd1`, crista `0x8fd9ff`, sombra `0x1c6aa3`, espuma branca em degraus (reaproveitar o desenho de `water_top`). Ou trocar por um tileSprite de `waves` sobre `0x39b5fd` com `water_foam` na borda.

## A15 (S4): Recortes lisos em cima de originais (`cloud_05_front`, `map_volcano`)
- **Fora do estilo:** `cloud_05_front` recorta a nuvem original com curva `quadraticCurveTo` anti-serrilhada e um gradiente, e a borda fica borrada, sem contorno. `map_volcano` é todo em Graphics vetorial com halo desfocado. Na escala 0.5 do mapa passa, mas a borda é lisa.
- **Textura:** `cloud_05_front` (`texturas/mundos/cloud_05_front.png`), `map_volcano` (`texturas/interface/map_volcano.png`).
- **Função:** `game/cloudrider.ts:10-40` (`ensureFront`), `ui/pixelart.ts:329` (`makeMapVolcano`).
- **Correção:** recortar a nuvem com máscara `Px` (pufes em `disc`, S=1) e trocar o gradiente por 1 faixa sólida de sombra `0xd8d4c8` com 3 px de altura. Gerar o `map_volcano` em `Px` S=2 (a mesma forma, encostas com `slope` arredondado para pixel) e o halo em 2 anéis sólidos.

---

## O que está bom (não mudar)
- **Água:** `waves` (traços retos de 2 px, sem arcos) e `water_top` (espuma em degraus de 2 px) combinam com a água chapada do Tiny Swords. O mar do mapa do mundo, com `water_foam` e `water_rocks` originais, está ótimo.
- **`lava_top`:** crista ondulada em 2x com 4 tons e 1 linha escura em cima. É a referência para a lava.
- **Céu do vulcão em faixas com transição em xadrez** e rochedos de basalto da frente com contorno `0x1d1a2b`: o caminho certo para os outros céus (A7).
- **Uso dos originais:** as nuvens `cloud_0x` tingidas por tema (laranja na brasa, cinza à noite), os tilesets `Tilemap_color*` e os planaltos são consistentes e bonitos. Mantenha o tint por tema nas nuvens.
- **Santuário ao longe com parallax 0.15 e tint de distância opaco** (sem recorte translúcido): boa leitura de profundidade (só falta volume, A8).
- **Peças de cenário de fundo em `Px` com INK** (`mine_brace`, `fplank_*`, `windmill_blades`, `lock_gate`, `sanctuary_isle`): contorno certo e luz no alto-esquerdo. Só vale revisar a escala 3x para 2x quando forem refeitas.
- **Mapa da área:** ilhas de areia com borda de espuma e caminho de quadradinhos contornados combinam com o pacote.
