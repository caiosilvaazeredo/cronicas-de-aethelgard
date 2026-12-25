# Arte · validação de cenário · rodada 1

Validador: `arte-val-cenario`. Evidência: `skullshift/validacao/arte/rodada-1/` (pranchas `cenario-1..5.png`,
`catalogo.json`, `referencias.png`) e capturas `validacao/capturas/{deck,treasury,logriver,p_vila}` e
`validacao/qualidade/rodada-2/fases/capturas/{mushrooms,volcano,webbridge}`. O jogo não foi rodado.

## Antes dos achados: o que a família "cenario" realmente contém

Das 223 texturas, **86 são `HTMLImageElement` = sprites originais do Tiny Swords** (não são arte criada em código e
ficaram fora desta validação): `tilemap`, `bush`, `bush1..4`, `tree`, `tree2..4`, `stump`, `stump2..4`, `stone1..4`,
`rock1/2`, `dead_tree`, `res_tree`, `bones`, `bone`, `acorn`, `harpoon`, `meat`, `wood`, `tool_*`, os 40 `bld_*`,
os 6 `x_*` (huts/torre/caverna), `sheep_move`, `transform`, `skull_guard`, `skull_spike`, `minotaur_raw_guard`,
`turtle_guard`, `xbox`, `keyboard_sil`. Sugestão para o catálogo: classificar por `tipo` (canvas = código) antes
do nome.

Das 137 `canvas`, **estas são de outra família** e devem sair de "cenario":

- **interface**: as 22 chaves UUID (18 listadas como 1x1 + 4 de 1280 px de largura): são textos/rótulos
  ("RESERVA", "MENU", "P1", "P2", "PLAYER 1/2", "ATAQUE NA HORA DO GOLPE: CONTRA!", o "R" do botão, a lâmpada de
  dica). Também `shield` (ícone do HowTo, `BootScene.ts:358`), `iris_skull` (máscara de transição,
  `ui/props.ts:535`), `film_grain` (overlay de tela), `sym_moon/redmoon/sun/star/skull` (símbolos do puzzle,
  leitura de HUD).
- **personagens**: `crab`, `jelly`, `prop_bird`, `turtle_sea_guard` (recolor de personagem), `cocoon`.
- **efeitos**: `vsmoke_0..2`, `boom`, `aura`, `light_px`, `streak`, `secret_orb`, `orb`, `web_ball`, `fire_ball`,
  `poison_ball`, `net_ball`, `bomb`, `cannonball`, `meteor`, `prop_swirl`, `prop_swirl_blue`, `gift_ring`, `dn_disc`.
- **itens (coletáveis, sem família própria; sugiro "interface/itens")**: `spear_item`, `crest_item`, `wing_item`,
  `ember_item`, `horn_item`, `web_item`, `torch_item`, `torch_item_anim`, `film_reel`.

Sobram ~75 objetos de cenário de verdade, avaliados abaixo.

## Achados (mais visíveis no jogo primeiro)

### 1. S2 · Pixel de cenário 3 a 4 vezes mais grosso que o do Tiny Swords (sistêmico)
- **Fora do estilo**: escala de pixel. Os originais são desenhados em 1x e aparecem na fase com escala 0,6–1,1
  (herói ≈ 0,75: pixel na tela ≈ 0,75 px). A arte de código usa `Px.toTexture(..., 3)` (pixel de 3 px na tela) ou
  `..., 2`. Na tela, o barril, o baú, a vela e os pilares da mina têm "pixels de Lego" ao lado do herói fino. É o que
  mais denuncia "arte de outro jogo" nas capturas (deck c1, treasury c2, mushrooms c2).
- **Texturas (s=3)**: `prop_barrel`, `prop_barrel_tnt`, `prop_chest`, `prop_throne`, `prop_snag_burnt/swamp`,
  `crate`, `basalt`, `obsidian_plank`, `plank`, `web_plank`, `cannon`, `ship_sail`, `ship_flag`, `mine_brace`,
  `mine_lamp`, `windmill_blades`, `sanctuary_isle`, `door/door_exit/door_open`, `candle`, `candelabra`, `lever_on/off`,
  `mushroom`, `log_roll`, `log_float`, `lily`, `coral`, `urn`, `spring`, `switch_*`. **(s=2)**: `ship_deck/hull/beam`,
  `fplank_*`, `hfloor_*`, `hplank`, `gplank_*`, `block_*`, `gate`, `beanstalk*`, `plate_*`.
- **Onde nasce**: `ui/pixelart.ts:75` (`toTexture`) e chamadas em `game/propart.ts:31,65,80,105`,
  `game/seaart.ts:48,83,92,100,107,117,127,143,154,196,212`, `game/backdropart.ts:38,51,98,233`,
  `ui/pixelart.ts:664-687,718-779,825-826,1282-1388`.
- **Correção**: meta = pixel lógico da arte de código igual ao do herói na mesma cena. Para cada objeto: (a) se
  houver original parecido, **recolorir o original** (ver achados 6, 9, 10); (b) senão, redesenhar no `Px` com grade
  lógica 2–3× maior e `s=1` (ou `s=2` e `setScale(0.5)` no uso), aproveitando a resolução extra para 3 tons + veio/
  textura como os `bld_*`. Fazer primeiro os 8 mais vistos: barril, baú, trono, vela/casco do navio, canhão,
  pilar/lampião da mina, cogumelo, porta da mansão. Custo G (mas pode ser fatiado por fase).

### 2. S2 · `ship_sail` esticada com `setDisplaySize`: pixel não quadrado e fracionário
- **Fora do estilo**: escala de pixel inconsistente dentro do mesmo sprite; vela creme quase chapada (2 tons), costuras
  de 1 traço reto, caveira de traço único.
- **Textura**: `ship_sail` (`texturas/cenario/ship_sail.png`, 222x258). Aparece em `deck` (c1, mastro grande) e
  `masts`, e no fundo do mar (`level.ts:4011`).
- **Função**: `game/seaart.ts:172-196`; uso com `setDisplaySize` em `game/sea.ts:457` e `game/level.ts:4011`.
- **Correção**: gerar a vela já no tamanho final (parâmetros `sw/sh` → `new Px(sw/s, sh/s)`) ou usar só escalas
  inteiras. 3 tons de lona `0xf4ead0` (luz, à esquerda) / `0xd8c8a0` / `0xa8926a` (sombra na barriga da vela, à
  direita e embaixo), costuras em `0xc0ae86`, caveira em `INK 0x1d1a2b` com preenchimento `0xe8e0c8`.

### 3. S2 · `web_plank` (ponte de teia) parece corrente branca de HUD
- **Fora do estilo**: paleta e leitura. Branco puro `0xf4f4fa/0xffffff` + contorno INK, sem meio-tom; na caverna
  escura vira uma "linha tracejada" de interface (webbridge c2). Os fios de sustentação desenhados em `Graphics` de
  1 px branco também destoam.
- **Textura**: `web_plank` (69x24). Fase `webbridge`, mapa (`MapScene.ts:515`).
- **Função**: `game/seaart.ts:109-117`; fios em `game/sea.ts:126+` (`ties`).
- **Correção**: usar a mesma família de cor do `web_px` já tingido em cena (`0x9fc6cc`): fios em 3 tons `0xd6e6ea`
  (luz) / `0x9fbcc4` / `0x5f7f8a` (sombra), nós como gotas de 2x2 com brilho `0xffffff` só em 1 px, contorno
  `0x2a3a44` em vez de INK puro (teia não tem contorno preto no Tiny Swords). Fios de sustentação em `0x9fbcc4`
  alpha 0,7.

### 4. S2 · Pilar e lampião da mina (`mine_brace`, `mine_lamp`) dominam a tela e são chapados
- **Fora do estilo**: tons (madeira em 2 tons sem veio), escala 3, e o `setTint(0x9a8a7c)` deixa marrom-cinza
  sem saturação. Na fase do tesouro (treasury c2) e darkmine são o maior elemento da tela, à frente do fundo.
- **Texturas**: `mine_brace` (198x372), `mine_lamp` (42x78).
- **Função**: `game/backdropart.ts:8-51`; uso em `game/level.ts:4019,4023`.
- **Correção**: recolor/recorte da madeira dos originais (`x_pirate_tower`, portão `lock_gate`): 3 tons
  `0xa8743f` (luz esquerda) / `0x8a5a35` / `0x5a3a22`, veio vertical de 1 px a cada 5–6 px, pregos `0xc4beca` com
  sombra. Lampião: vidro `0xffd36b`/`0xffb040`, armação `0x3a3a48`/`0x5a5868`. Tirar o tint cinza ou trocar por
  `0xc8b8a8`.

### 5. S2 · Blocos/interruptores do puzzle em estilo "flat Mario Maker"
- **Fora do estilo**: bloco liso de 4 cores sem contorno INK (borda em vermelho/azul escuro), quadrado com
  quadradinho no meio; versão `_off` é um tracejado de 1 cor só (sem volume, sem contorno). `plate_*`, `gplank_*`
  idem (1–4 cores). Nada disso existe no vocabulário do Tiny Swords.
- **Texturas**: `block_red`, `block_blue`, `block_red_off`, `block_blue_off`, `switch_red/blue`, `plate_up/down`,
  `gplank_on/off`, `gate`.
- **Função**: `ui/pixelart.ts:1286-1356` (`makePuzzleArt`), `ui/pixelart.ts:684-687` (gplank).
- **Correção**: base de pedra do `tilemap`/`stone*` (3 tons `0x9aa6b0`/`0x6e7a88`/`0x4a5260`, contorno INK) com uma
  **gema colorida** no centro (vermelho `0xe04848`/`0xff8a7a`/`0x8a2424`; azul `0x2f86e0`/`0x6cc6f5`/`0x1e4a90`).
  `_off`: mesma pedra, gema apagada `0x3a3a48` e alpha 0,45, contorno mantido (não tracejado). Interruptor =
  alavanca de madeira do mesmo kit da `lever_*`.

### 6. S3 · `crate`, `basalt`, `obsidian_plank` sem contorno (bug de margem)
- **Fora do estilo**: contorno. O `Px` tem exatamente o tamanho do retângulo pintado, então `outline(INK)` não tem
  onde pintar (catálogo: 0% de pixel INK). Somado a 63 px de largura em vão de 64 (`sea.ts:114`), os caixotes
  flutuam com fresta de 1 px e borda clara. O caixote tem 3 cores e a diagonal parece um risco.
- **Texturas**: `crate` (63x42), `basalt`, `obsidian_plank`. Fases do mar/lava (`hightide`, `lavatide`, `volcano`).
- **Função**: `game/seaart.ts:84-107`.
- **Correção**: `new Px(23, 16)` com o desenho deslocado em 1 px (como já é feito em `plank`, `seaart.ts:119`).
  Caixote em 3 tons `0xd89a5a`/`0xb87a3a`/`0x7a4a1a`, travessa em X (não só uma diagonal), pregos `0xc4beca`.
  Basalto: brasa nas fendas em 2 tons `0xff8a3a`/`0xd84a2a` em vez da faixa reta.

### 7. S3 · Barril, baú e trono de frente chapada (sem a vista 3/4 do pacote)
- **Fora do estilo**: silhueta e volume. O Tiny Swords desenha tudo em 3/4 (topo visível, sombra no chão); o barril é
  um retângulo com aros cinza-lilás `0x5a5868`, o baú não mostra a tampa, o trono é um bloco cinza com almofada
  chapada. Ficam "colados" na cena (volcano/treasury/salas de rei).
- **Texturas**: `prop_barrel`, `prop_barrel_tnt`, `prop_chest`, `prop_throne`.
- **Função**: `game/propart.ts:8-105`; uso `level.ts:4960,4965,4976`.
- **Correção**: barril com elipse do tampo em cima (`0xc8945a` luz / `0x9a6a36`), aros em ferro quente
  `0x6a6a7a`/`0x3a3a48`, 3 tons de madeira com luz à esquerda, sombra oval `0x000000` alpha 0,25 embaixo (como
  as casas). Baú com tampa arredondada visível e ferragens `0xd8b040`/`0xb08a30`/`0x7a5a1a`. Trono: pedra 3 tons
  já existe (`ST/ST_L/ST_D`), falta tampo do assento em perspectiva e almofada em 3 tons `0xd04a4a`/`0xb03a3a`/
  `0x7a1e1e`.

### 8. S3 · Arte vetorial em `Graphics` com anti-serrilhado misturada ao pixel
- **Fora do estilo**: anti-serrilhado e contorno de espessura variável. `generateTexture` de `Graphics` produz
  bordas semitransparentes e centenas/milhares de cores (pond 2599, lava 1672, portal 1183, swirl ~960),
  linhas de 1,5 px e contornos de 3–4 px. Leem bem em tamanho, mas o "acabamento" é de vetor, não de pixel.
- **Texturas**: `prop_pond`, `prop_dock`, `prop_portal`, `prop_sign`, `prop_anvil`, `prop_cave`, `prop_arch_blue`,
  `prop_lava`, `prop_fence`, `prop_fencepost`, `dn_floor`, `dn_ring`.
- **Função**: `ui/props.ts:303-525` (`makeProps`), helpers `poly` `:21`, `drawPond` `:78`, `drawArch` `:137`.
- **Correção**: menor custo = desenhar o `Graphics` numa textura com metade/um terço do tamanho, sem suavização, e
  ampliar com `pixelArt` (vira pixel limpo); depois quantizar para ≤ 3 tons por cor. Trocar `lineStyle(1.5, ...)`
  por linhas inteiras e contornos de 1 pixel lógico INK.

### 9. S3 · Cogumelo-mola com cara de Mario
- **Fora do estilo**: paleta (vermelho e branco puros, pintas quadradas), escala 3, haste creme chapada. É o
  marco da fase `mushrooms` (c2) e do bônus `mushroomring`.
- **Textura**: `mushroom` (66x54).
- **Função**: `game/fieldart.ts:8-21` (`makeFieldArt`).
- **Correção**: recolor do chapéu do original `x_gnome_tower` (cogumelo do próprio Tiny Swords): chapéu
  `0xe05a48`/`0xc0392b`/`0x8a2424`, pintas arredondadas `0xf4e4c0` com sombra `0xd8c8a0`, haste
  `0xf0e0c0`/`0xc8b088`, contorno INK, pixel do mesmo tamanho do gnomo.

### 10. S3 · Troncos mortos (`prop_snag_*`) em palito, sendo que existe `dead_tree` original
- **Fora do estilo**: silhueta (galhos retos de 2x2), tronco de 1 tom + 1 px de luz/sombra. No vulcão (c2) fica um
  garrancho escuro sem leitura ao lado de morros detalhados.
- **Texturas**: `prop_snag_burnt`, `prop_snag_swamp`.
- **Função**: `game/propart.ts:34-66`; uso `level.ts:4954`.
- **Correção**: usar o original `dead_tree` (já carregado) com `setTint(0x6a4a4a)` + brasas por cima (vulcão) e
  `setTint(0x8a9a7a)` + musgo (pântano), escala 0,5–0,6. Remove a textura de código.

### 11. S3 · Mansão: porta, velas, piso e grade em pixel grosso e cores de "plataforma retrô"
- **Fora do estilo**: escala 3/2, tijolos roxos de 4 cores sem variação, porta-arco com madeira listrada simples,
  velas com chama de 2 cores.
- **Texturas**: `door`, `door_exit`, `door_open`, `candle`, `candelabra`, `hfloor_top/body/crack`, `hplank`,
  `gate`, `lever_on/off`.
- **Função**: `ui/pixelart.ts:632-826` (`bricks`, `planks`, `makeHauntArt`), `:767` (lever).
- **Correção**: tijolos com 3 tons `0x5a4a7a`/`0x443866`/`0x2e2648` e juntas `0x1d1a2b`, 1 em cada 6 tijolos com
  luz; porta com moldura de pedra 3 tons e madeira dos `bld_black_*` (recolor da porta do `bld_black_house1`);
  chama das velas usar a paleta do `fx_fire*` original. Pixel no tamanho do herói (achado 1).

### 12. S3 · Canhão e casco escuro chapados
- **Fora do estilo**: tons (ferro em 2 tons `0x3a3a48`/`0x6a6a7a` sem brilho redondo), rodas em disco plano.
  No convés (deck c1) é o objeto que atira; lê, mas parece colado.
- **Texturas**: `cannon`, `ship_flag`.
- **Função**: `game/seaart.ts:37-48`, `:200-212`.
- **Correção**: cano cilíndrico em 3 tons `0x6a6a7a` (luz em faixa de 1 px no alto) / `0x44445a` / `0x2a2a34`,
  boca com aro `0x8a8a9a`, carreta em madeira 3 tons do kit (achado 4), rodas com raios.

### 13. S4 · Tábuas soltas e flutuantes (`plank`, `fplank_*`) um tom claro demais
- **Fora do estilo**: paleta: `plank` `0xd8b078` é mais claro e menos saturado que a madeira dos originais; a
  rachadura é 1 linha de pixels escuros.
- **Texturas**: `plank`, `fplank_0..3`, `fplank_post`, `hplank`.
- **Função**: `game/seaart.ts:119-127`, `game/backdropart.ts:137-170`.
- **Correção**: madeira `0xc8945a`/`0xa8743f`/`0x7a4a26`; rachadura com borda clara de 1 px acima (lê como corte).

### 14. S4 · Coral, vitória-régia, urna e moinho com pouca forma
- **Fora do estilo**: `coral` é uma fileira de palitos laranja sobre faixa reta; `lily` 11 cores mas plana;
  `urn` bege chapado; `windmill_blades` com lona quadriculada sem sombra.
- **Texturas**: `coral`, `lily`, `urn`, `windmill_blades`, `beanstalk`, `beanstalk_top`.
- **Função**: `game/seaart.ts:74-83`, `ui/pixelart.ts:1370-1379` (urn), `:1242-1283` (beanstalk),
  `game/backdropart.ts:210-233` (moinho).
- **Correção**: coral em ramos arredondados com 3 tons `0xff8a5a`/`0xe05a3a`/`0xa83a2a`; urna com bojo e luz à
  esquerda `0xe8dcc0`/`0xc8b898`/`0x8a7a60`; pás do moinho com lona `0xf0e0c0`/`0xc8b088` e estrutura no tom da
  madeira do `bld_*_tower`.

### 15. S4 · `sanctuary_isle` (ilha flutuante do fundo) com contorno INK forte demais para o fundo
- **Fora do estilo**: leitura de profundidade: elemento de fundo (scroll 0,15) com contorno escuro cheio e lilás
  saturado compete com o primeiro plano.
- **Textura**: `sanctuary_isle` (192x180). **Função**: `game/backdropart.ts:55-98`; uso `level.ts:4232`.
- **Correção**: contorno em `0x5a4a7a` (tom escuro da própria paleta), desaturar 20% e baixar contraste, como o
  game já faz com `setTint(0xb8c4c8)` nas casas de fundo (`level.ts:3967`).

## O que está bom (não mudar)

- **Contorno `INK 0x1d1a2b` e luz de cima à esquerda** são aplicados de forma consistente em quase toda a arte `Px`:
  o caminho está certo, falta a escala do pixel e o terceiro tom.
- **`bush_pink`**: recolor do `bush1` original. É o modelo a seguir para o resto (recolorir em vez de redesenhar).
- **`prop_sign`, `prop_portal`, `prop_pond`, `prop_cave`, `prop_lava`**: silhuetas fofas, cores saturadas mas
  suaves e tamanho de traço próximo do Tiny Swords. A placa do convés (deck c1) e o portal leem muito bem; só
  precisam do acabamento de pixel do achado 8.
- **Convés e costado do navio (`ship_deck`, `ship_hull`, `ship_beam`, `ship_port`)**: em cena (deck c1) a
  composição funciona, com vigias douradas e faixa vermelha que combinam com o pacote.
- **`torch_item`/`torch_item_anim`** e **`fplank_*`** em uso: legíveis e no tom do kit.
- **Os 86 originais** (casas, árvores, arbustos, pedras, huts) continuam sendo a régua; não precisam de ajuste.
