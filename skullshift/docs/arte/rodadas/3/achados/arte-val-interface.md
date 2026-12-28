# Arte · Interface · Rodada 3 (arte-val-interface)

Escopo: só a arte de interface feita em código (HUD da história e do coop, etiquetas, ícones, botões, Empório,
marcadores do mapa, tela do coop e do online). Os originais do Tiny Swords entram só quando o código os usa mal.

Evidência:
- Catálogo `validacao/arte/rodada-3/` (HEAD 0091dcb): `catalogo.json`, `pranchas/interface-1.png` (43 entradas de
  interface, 18 delas são textos do Phaser, veja o achado 15), `texturas/interface/*.png`, `referencias.png`.
- Telas: `validacao/qualidade/rodada-3/capturas/telas/` (27/12): `shop_paisagem.jpg`, `map_paisagem.jpg`,
  `world_paisagem.jpg`, `loadout_paisagem.jpg`.
- Fase: `validacao/qualidade/rodada-3/fases/capturas/p_vila/c1.jpg` (HUD da história).
- Coop v1.2: `validacao/coop/v1/volta3/online-hold-paisagem-5-jogo-anfitriao.png` (HUD do coop em jogo),
  `online-fim-paisagem-10-mapa-anfitriao.png` (mapa do coop), `online-sala-paisagem-1-anfitriao-escolhendo.png` (sala).
- A rodada 4 de qualidade ainda está sendo coletada; nada dela foi usado.

## Backlog da rodada 2: o que ainda vale (interface)

| Item do backlog | Estado no HEAD | Achado |
|---|---|---|
| Etiquetas P1/P2 com `coop_mark_p{n}` (`Fighter.ts:1003`) | **Aberto**: a etiqueta continua `fillRoundedRect` + `fillTriangle` (`Fighter.ts:1003-1018`); `coop_mark_p1/p2` existe, mas só é usada na seta fora da tela do coop (`coophud.ts:272-322`) | 1 |
| Fonte do "x ∞" (`UIScene.ts:1084`) | **Aberto**: agora em `UIScene.ts:1095`, ainda `"Arial Black"` | 2 |
| Ossos 15×15 se leem como ")(" | **Aberto**: `makeCoopBones` igual (`coophud.ts:146-179`) | 7 |
| Itens 2–15 da rodada 2 fora do coop (vidas, RESERVA, Empório, mapa, anel do mundo, corações, Loadout, ícones) | **Abertos**: `shopart.ts`, `ShopScene.ts`, `Hud.ts`, `UIScene.ts`, `MapScene.ts`, `WorldScene.ts`, `LoadoutScene.ts` sem mudança na arte | 2–6, 8–13 |
| Poeira da esquiva, teia `web_px`, capacete, chão de nuvem, fundos, Troll | Fora da interface (personagens/cenário/mundos) | — |

---

## S3

### 1. Etiqueta "P1/P2", anel dos pés e aura do jogador: vetor liso sobre o personagem de pixel
- **Fora do estilo:** a etiqueta é uma pílula `fillRoundedRect` raio 8 + rabicho `fillTriangle`, com antisserrilhado,
  1 tom (a cor do jogador chapada) e texto branco sem contorno de 16 px. O anel dos pés é `ellipse` 58×16 com traço de
  3 px e preenchimento alfa 0,22; a aura é a `aura` com tint e alfa pulsando. É a peça de interface mais vista do jogo:
  fica sobre a cabeça do jogador em toda fase da história (`p_vila/c1.jpg`, "P1" em cima do esqueleto azul) e sobre os
  dois no coop (`online-hold-paisagem-5-jogo-anfitriao.png`, "P2" sobre a Bolota). No coop já existe a versão de
  pixel (`coop_mark_p1/p2`, 26×30, escudo com contorno e 3 tons, `pranchas/interface-1.png`), e as duas linguagens
  aparecem na mesma tela.
- **Textura / onde:** sem textura (Graphics + Text por jogador). Todas as fases, versus e coop.
- **Função:** `src/game/Fighter.ts:1003-1018` (`buildMarkers`); posição em `Fighter.ts:1064-1070`.
- **Correção:** trocar a pílula por `coop_mark_p{n}` (o mesmo escudo; gerar com `makeCoopArt` no Boot, ou mover a
  função para `pixelart.ts`). Para os nomes que não cabem no escudo (versus com nome), fazer uma placa `tag_p{n}` em
  `Px` escala 2: corpo na cor do jogador com luz `+0x202020` na linha de cima e sombra `PLAYER_TONES[i][2]` na de baixo,
  rabicho de 3 px em degraus, `outline(0x1d1a2b)`, texto `FONT` com `stroke '#10223a'` 4. Anel dos pés: textura
  `ring_p{n}` em `Px(20,6)` escala 3 (elipse em degraus, aro de 1 px na cor e 1 px de sombra embaixo, sem
  preenchimento alfa). A aura pode ficar (efeito), mas sem pulsar o alfa abaixo de 0,7.

### 2. Vidas da história: caveira do avatar a 0,14 e "x ∞" em Arial Black (backlog R2-2, sem mudança)
- **Fora do estilo / leitura:** `skull_avatar` (~140 px, com o papel amarelo atrás) a 0,14 vira ~20 px de mancha com
  pixel de tamanho quebrado; o papel amarelo some e sobra um borrão bege (`p_vila/c1.jpg`, canto superior direito,
  quase ilegível no céu verde-água). "x ∞" é a única fonte do HUD que não é `FONT`. Vidas vazias: alfa 0,25 + tint.
- **Onde:** canto superior direito de toda fase da história.
- **Função:** `src/scenes/UIScene.ts:1088-1100` (`setLives`), fonte em `UIScene.ts:1095`.
- **Correção:** textura `life_skull` em `Px(11,10)` escala 3 (33 px), partindo do `sym_skull` mas com volume (veja o
  achado 5): crânio `0xeee3c8`, sombra `0xc8b898` na metade de baixo/direita, luz `0xffffff` 1 px no alto à esquerda,
  olhos e nariz `0x1d1a2b`, `outline(INK)`. Vazia: `life_skull_off` em `0x5f6872` / `0x445566` com contorno, sem
  alfa. "x ∞" com `fontFamily: FONT`, `stroke '#10223a'`, `strokeThickness 6` (igual ao contador de ouro).

### 3. HUD da história/coop: disco do avatar e pontos dos cenários em círculo liso; caixa RESERVA arredondada
- **Fora do estilo:** o disco atrás do avatar é `scene.add.circle` (raio 74, borda de 5 px) chapado em 1 tom, pulsando
  alfa 1 → 0,7; é a maior forma do HUD (canto inferior esquerdo e direito, `p_vila/c1.jpg`,
  `online-hold-paisagem-5-jogo-anfitriao.png`). Os pontos do topo são `circle` com traço creme alfa 0,9. A caixa
  RESERVA tem 5 `fillRoundedRect` (sombra alfa 0,35, madeira, interior alfa 0,85): parece madeira, mas com cantos
  lisos e degradê de alfa, ao lado do avatar de pixel.
- **Onde:** toda fase da história e do coop.
- **Função:** `src/game/Hud.ts:64-68` (disco), `Hud.ts:89-97` (pontos), `Hud.ts:118-127` (RESERVA).
- **Correção:** disco: textura `hud_disc_p{n}` em `Px(38,38)` escala 4 (152 px; variante 3 para tela pequena), círculo
  em degraus com a cor do jogador em 3 tons (`PLAYER_TONES[i]`: luz em crescente no alto à esquerda, sombra embaixo),
  `outline(0x1d1a2b)` de 1 px de arte; pulsar trocando para o tom claro, não com alfa. Pontos: `hud_dot` / `hud_dot_on`
  em `Px(6,6)` escala 3 (`0x10223a` com aro `0xfff7dc`, o do meio maior em `Px(8,8)`). RESERVA: `hud_reserve` em
  `Px(18,18)` escala 4, cantos de 2 px em degrau, madeira `0xc89858` / `0x9a6a36` / `0x5a3a1c`, fundo `0x3a2412`
  sólido, pregos de 1 px, `outline(INK)`; pode partir de `shop_counter` (mesma madeira).

### 4. Loadout (Poderes do Duelo): emoji 🔒, glifo ✔ e ícones trocados (backlog R2-4 e R2-14)
- **Fora do estilo / leitura:** o 🔒 é emoji do sistema (degradê, muda por plataforma), ao lado de 5 linhas
  bloqueadas nos dois lados (`loadout_paisagem.jpg`); ✔ é glifo da fonte. "Mãos de Osso" usa uma chave e
  "Cambalhota" uma espada: o ícone não diz o poder. Os ícones bloqueados viram silhuetas cinza sem contorno.
- **Onde:** tela de Poderes do Duelo (versus).
- **Função:** `src/scenes/LoadoutScene.ts:170` (🔒 no texto), `LoadoutScene.ts:173` (✔); ícones de `ABILITIES` em
  `LoadoutScene.ts:33`.
- **Correção:** usar `icon_lock` (já existe, 9×10 a 3×, `pranchas/interface-1.png`) e `icon_check` como imagens, como o
  mapa do coop já faz (`CoopScene.ts:516-517`). Para "Mãos de Osso" uma mão de osso aberta em `Px(12,12)` escala 3
  (osso `0xfff7dc` / `0xc8bca4`, `outline`), recolor do `bone`; para "Cambalhota" uma seta curva de 3 tons
  (`0xffe066` / `0xd8a530` / `0x8a5a1a`). Bloqueado: o mesmo ícone com `setTint(0x5f6872)`, mantendo o contorno.

### 5. Mapa do coop: caveira do chefe minúscula e chapada; trilha de bolinhas lisas
- **Fora do estilo / leitura:** no nó do Troll (raio 58, ~128 px) o `sym_skull` entra a escala 1 (33 px): é um
  pontinho bege no meio do círculo vinho (`online-fim-paisagem-10-mapa-anfitriao.png`), e o desenho tem 1 tom só
  (`0xeee3c8` + olhos), sem sombra nem luz. Os números dos outros nós são grandes e legíveis, então o chefe lê como o
  nó mais fraco. A trilha entre os nós é `fillCircle` raio 5 com alfa 0,95, enquanto o mapa de fases usa quadradinhos
  de pixel com contorno (`MapScene.ts:629-630`).
- **Textura / onde:** `sym_skull` (`texturas/interface/sym_skull.png`, 33×33); tela do mapa da Dupla.
- **Função:** `src/scenes/CoopScene.ts:513-515` (escala `isc = 1`), `CoopScene.ts:441` (trilha);
  desenho em `src/ui/pixelart.ts:752-758`.
- **Correção:** no nó do chefe usar `setScale(2)` em paisagem e 3 em pé (66 / 99 px, inteiro). Dar volume ao
  `sym_skull`: sombra `0xc8b898` na coluna da direita e na fileira de baixo do crânio, luz `0xffffff` 1 px em (3,2),
  mandíbula separada por 1 px `0x8a7a66` (vale também para o HUD, achado 2). Trilha: quadradinhos 8×8 creme com
  contorno `INK` de 2 px, iguais aos do `MapScene`.

### 6. Luz do lampião do Empório: `aura` a 5× vira degraus gigantes na parede (backlog R2-7)
- **Fora do estilo:** a `aura` (pixel pequeno) escalada a 5× com `ADD` e alfa 0,35 vira blocos de ~20 px de pixel,
  bem maiores que o pixel 3× do lampião e do balcão; formam uma coluna laranja em escada atrás do mercador
  (`shop_paisagem.jpg`, entre a prateleira e a lousa). Os olhos do mercador usam a mesma `aura` a 0,5 × 0,25.
- **Onde:** Empório.
- **Função:** `src/scenes/ShopScene.ts:180` (luz), `ShopScene.ts:188` (olhos).
- **Correção:** textura `shop_glow` em `Px(40,48)` escala 3: 3 anéis concêntricos em degraus, `0xffd08a` alfa 0,30 /
  0,18 / 0,10 por anel (sem degradê contínuo), desenhada no pixel 3× do lampião. Olhos: 2 px `0xffe27a` dentro da
  própria arte, sem `aura`.

### 7. Ossos da dupla `coop_bones`: o nó vertical corta o X e o ícone lê como ")(" (backlog R2)
- **Fora do estilo / leitura:** o nó de 3 px de largura e 3 de altura no meio (azul / `INK` / vermelho) quebra as duas
  diagonais; a 45 px o que se vê são quatro pontas de osso e um bloco no meio, ")(" em vez de X
  (`texturas/interface/coop_bones.png`, `online-hold-paisagem-5-jogo-anfitriao.png`, centro embaixo).
- **Textura / onde:** `coop_bones` 45×45, `coop_bones_p` 60×60; HUD do coop, sempre na tela.
- **Função:** `src/ui/coophud.ts:146-179` (`makeCoopBones`), nó em `coophud.ts:168-175`.
- **Correção:** subir para `Px(17,17)` (51 px a 3×) e deixar as hastes passarem pelo cruzamento: osso de trás
  inteiro, osso da frente por cima, sem a coluna `INK` do meio. O laço vira 2 px de fita em cada haste, logo depois do
  cruzamento (azul na de cima-esquerda, vermelho na de cima-direita), como já faz o `coop_lives` (34×34, que lê bem
  como X mas está a 1× e só serve de reserva em `coophud.ts:237`).

### 8. Empório: parede e assoalho a 2×, o resto a 3× e a lousa a 4× (backlog R2-6)
- **Fora do estilo:** `shop_wall` e `shop_floor` a escala 2, prateleira/balcão/lampião/janela a 3, `shop_board` a 4:
  três tamanhos de pixel na mesma cena (`shop_paisagem.jpg`: as tábuas da parede são finas e com 1 tom de veio; a
  borda da lousa tem pixel maior que o balcão).
- **Textura / onde:** `shop_wall` 64×64, `shop_floor` 64×32, `shop_board` 240×160; Empório.
- **Função:** `src/ui/shopart.ts:20`, `shopart.ts:26`, `shopart.ts:108`.
- **Correção:** gerar parede e assoalho a 3× (redesenhar em `Px(22,22)` e `Px(22,11)`) com tábua de 3 tons
  (`0x8a5a32` / `0x6e4426` / `0x4e2e18`) e junta `0x3a2412`; a lousa em `Px(80,53)` a 3× (mesma moldura do balcão).

### 9. Mapa de fases: vela do navio e farol em retângulos chapados (backlog R2-9)
- **Fora do estilo:** a vela é um retângulo `0xf4ead0` de 1 tom com mastro de 6 px, e o farol é uma pilha de
  retângulos vermelho/creme sem sombra (`map_paisagem.jpg`, nós 7 e 8). Ficam ao lado das ilhas de pixel e dos
  `bld_*` originais, e a vela é a maior forma lisa da tela.
- **Onde:** mapa das Ilhas da Maré.
- **Função:** `src/scenes/MapScene.ts:556-561` (farol), `MapScene.ts:564-569` (navio).
- **Correção:** texturas `map_sail` em `Px(30,24)` e `map_lighthouse` em `Px(10,40)` a 3×: vela com barriga de 2 px
  (`0xf4ead0` / `0xd8ccb0` / `0xb0a488`), costura de 1 px e a caveira `sym_skull` no meio; farol com listras
  `0xd42a3c` / `0x9a1e2c` e `0xf4ead0` / `0xc8bca4` (luz à esquerda), lanterna `0xfff1a8` com aro `INK`, `outline`.
  O topo vermelho pode ser recolor do telhado de `bld_*`.

### 10. Mapa-múndi: anel de seleção em elipse lisa que corta o rótulo (backlog R2-10)
- **Fora do estilo / leitura:** `strokeEllipse` de 8 px `INK` alfa 0,6 + 4 px amarelo; em `world_paisagem.jpg` a
  elipse passa por cima de "ILHAS DA MARÉ" e deixa o rótulo da região selecionada ilegível.
- **Onde:** mapa-múndi.
- **Função:** `src/scenes/WorldScene.ts:224-225`.
- **Correção:** trocar por 4 cantoneiras de pixel `world_corner` em `Px(6,6)` escala 3 (`0xffe066` / `0xd8a530`,
  `outline(INK)`) nos cantos da região, e desenhá-las abaixo do rótulo (profundidade menor que a placa do nome).

### 11. Corações da dungeon: círculos + triângulo vetoriais (backlog R2-11)
- **Fora do estilo:** dois `fillCircle` e um `fillTriangle` por coração, brilho em círculo, rachadura com `lineBetween`
  de 3 px. Lado a lado com o HUD de pixel.
- **Onde:** HUD da dungeon.
- **Função:** `src/scenes/UIScene.ts:1150-1162`.
- **Correção:** `heart_on` / `heart_off` / `heart_crack` em `Px(9,8)` escala 3: `0xe8463a`, sombra `0xa82a28`, luz
  `0xffb0a0` 2 px no lóbulo esquerdo; vazio `0x445566` / `0x2e3a48`; rachado com 1 px de `INK` em zigue-zague.

## S4

### 12. Cartões do Empório: `icon_cloak` lê como pedra, "Ímã de Ossos" é um osso fino, escalas quebradas
- **Fora do estilo / leitura:** `icon_cloak` (80×56) é uma nuvem cinza-azulada sem dobra de tecido: em
  `shop_paisagem.jpg` "Manto de Nuvem" parece uma pedra. "Ímã de Ossos" usa o `bone` original pequeno na diagonal, o
  ícone mais fraco da fileira. Os ícones entram com `setScale(74 / largura)`, escala não inteira.
- **Textura / onde:** `icon_cloak`, `bone`; cartões do Empório.
- **Função:** `src/scenes/ShopScene.ts:59` (`cloakIcon`), `ShopScene.ts:223` (escala), ícone do ímã em
  `src/game/upgrades.ts:68`.
- **Correção:** manto: capuz e barra ondulada embaixo, `0xdfe8f2` / `0xa8b8cc` / `0x6e7e96`, com 2 fiapos de nuvem
  brancos saindo. Ímã: `icon_magnet` em `Px(14,14)` escala 4, ferradura `0xd42a3c` / `0x9a1e2c` com pontas
  `0xd8e0e6`, e um osso pequeno sendo atraído. Escala: arredondar para o inteiro mais próximo (`Math.max(1, Math.round(...))`).

### 13. `map_mansion`: parede de 1 tom e janelas verde-limão (backlog R2-13)
- **Fora do estilo:** parede roxa chapada, janelas `0xd8f060` sem moldura (`pranchas/interface-1.png`).
- **Textura:** `map_mansion` 180×156. **Função:** gerada via `makeMapMansion` (`src/scenes/BootScene.ts:264`).
- **Correção:** parede em 3 tons (`0x5a4a78` / `0x463a60` / `0x30284a`), janelas `0xffe27a` com caixilho `INK` e
  peitoril `0x8a7aa8`; ou recolor de `bld_purple_monastery`.

### 14. Sala online: opção escolhida em retângulo chapado sem contorno, setas em glifo
- **Fora do estilo:** "COOP" selecionado é `setBackgroundColor('#ffe066')` do texto: um retângulo liso, sem contorno
  nem sombra, diferente dos botões-pílula da mesma tela; as setas ◀ ▶ são glifos da fonte
  (`online-sala-paisagem-1-anfitriao-escolhendo.png`). Peça nova do coop v1.2.
- **Onde:** tela Online (sala do anfitrião).
- **Função:** `src/scenes/OnlineScene.ts:373`, `OnlineScene.ts:452` (grade), setas em `OnlineScene.ts:274`.
- **Correção:** usar o mesmo `pillButton` dos botões (em tamanho pequeno) para a opção marcada, ou uma placa de pixel
  `0xffe066` / `0xd8a530` com `outline(INK)`; setas como textura `arrow_l/r` em `Px(7,9)` escala 4, `0xffe066` com
  sombra `0xd8a530` e contorno.

### 15. Catálogo: 18 textos do Phaser entram como texturas de interface de 1×1
- **Leitura da evidência:** as chaves UUID (`0371bb2b…`, `0421721c…` etc.) são canvases de `Text` ("O ELO PARTIDO",
  "ENTER", "3", "DUPLA"…), registradas com `w: 1, h: 1` e família `interface`. Não são arte a corrigir, mas ocupam
  18 das 43 células da prancha e escondem o que é textura de verdade.
- **Função:** `scripts/arte/catalogo.cjs` (filtro das chaves).
- **Correção:** ignorar chaves no formato UUID (ou texturas cuja fonte é o canvas de um `Text`) no catálogo.

---

Fora do escopo de arte, mas visto na mesma captura: no coop online, dois balões de fala se sobrepõem com alfa
(`online-hold-paisagem-5-jogo-anfitriao.png`, "PICO E BOLOTA" por cima do balão do troll) e a placa de dica fica atrás
do P1. É layout (equipe de qualidade/UIScene), não textura.

## O que está bom (não mudar)

- `coop_mark_p1` / `coop_mark_p2`: escudo de pixel com contorno, 3 tons e número legível; é o modelo para a etiqueta do
  achado 1.
- `icon_lock` e `icon_check` (9×10 e 9×8 a 3×): pixel, contorno, 3 tons; o mapa do coop já não tem emoji.
- `coop_bones` como linguagem (pixel 3×, contorno `0x1d1a2b`, osso em 3 tons, cores dos dois jogadores): só o desenho do
  cruzamento precisa mudar.
- `icon_reflex`, `shop_lamp`, `shop_window`, `shop_counter`, `shop_shelf` (frascos com contorno), `map_volcano`,
  `map_smoke`: no estilo, escala 3–4 inteira, sem degradê liso.
- `sym_moon`, `sym_redmoon`, `sym_sun`, `sym_star`: pixel limpo com contorno; leem bem a 33 px.
- Selos de tecla (ESC, ENTER, H, O, M, T, R) e botões-pílula: consistentes em todas as telas e combinam com as placas
  de madeira; manter.
- Os números dos nós do mapa do coop e as medalhas do mapa de fases: legíveis e na paleta.
