# Arte · Interface · Rodada 2 (arte-val-interface)

Escopo: só a arte de interface feita em código (HUD, HUD do coop, ícones, botões, painéis, Empório, marcadores dos
mapas, selos de tecla, tela e mapa do coop). Os sprites originais do Tiny Swords entram só quando o código os usa mal.

Evidência:
- Catálogo `validacao/arte/rodada-2/` (`catalogo.json`, 0 erros, 14 texturas de interface; `pranchas/interface-1.png`,
  `texturas/interface/*.png`, `referencias.png`).
- Coop: `validacao/coop/v1/06-coop1-inicio.png`, `11-balao-reanimar.png`, `13-camera-apos-puxao.png`,
  `volta2/coop_boss-barra-meialua.png`, `volta2/pc-dupla.png`, `volta2/pc-mapa.png`, `volta2/cel-em-pe-fase.png`.
- Fases: `validacao/qualidade/rodada-2/fases/capturas/sharkking/c1.jpg` (HUD da história).
- Telas: **atenção**, `validacao/qualidade/rodada-2/capturas/telas/*.jpg` são de 24/12 20:56, **antes** das correções
  da rodada 1 (o `shop_paisagem.jpg` ainda mostra o `guard_arc` e a nuvem branca). Para Empório, Mundo e Controles usei
  `validacao/arte/rodada-1-depois/telas/` (25/12, mesmo código de interface de agora); `map_paisagem.jpg` vale porque
  `MapScene.ts` não mudou na rodada 1.

## O que a rodada 1 já corrigiu (não repetir)

| R1 | Estado | Evidência |
|----|--------|-----------|
| R1-12 ícones Reflexo de Osso / Manto de Nuvem | Feito: `icon_reflex` 72×72 e `icon_cloak` 80×56 em `Px` escala 4, com contorno | `pranchas/interface-1.png`, `rodada-1-depois/telas/shop.png` (veja o ajuste fino no achado 12) |
| R1-13 selo ENTER, lagoa, retalhos do chão | Feito | `rodada-1-depois/telas/controls.png`, `world.png` |
| R1-15 `map_volcano` / `map_smoke` | Feito: pixel, contorno, sem degradê liso | `texturas/interface/map_volcano.png` 336×252, `map_smoke.png` |

Continuam abertos do backlog da rodada 1 (Interface 5–15): vela/farol, emojis, vidas, corações, RESERVA, Empório
(escala, parede, prateleira), anel do mundo, `map_mansion`, ícones do Loadout. Confirmei no código que nenhum mudou
(`shopart.ts`, `Hud.ts`, `UIScene.ts`, `MapScene.ts`, `WorldScene.ts`, `abilities.ts`). Eles entram abaixo com a
gravidade revista, junto com os achados novos do coop.

---

## S2

### 1. (novo) Vidas da dupla no HUD do coop: "ossos cruzados" em vetor que viram uma mancha cinza
- **Fora do estilo / leitura:** o ícone é feito com `lineBetween` grosso e `fillCircle`, os dois com antisserrilhado,
  2 tons (`0xfff7dc` / `0xc8bca4`) sem sombra própria, com contorno `0x10223a` só por "engrossar" a linha. A 44 px
  (deitado) as 8 bolinhas das pontas e as duas barras se juntam num borrão bege-cinza, e as "fitinhas" azul e vermelha
  do meio são dois quadradinhos de 6 px soltos que parecem um defeito. Em pé (escala 1,5) dá para ver bem o vetor liso
  (`cel-em-pe-fase.png`). O comentário do código diz "em pixel grosso como o resto da interface", mas não está em
  pixel. É a peça que fica no centro da tela durante todo o coop, entre os dois avatares.
- **Textura / onde:** não é textura (Graphics por instância). HUD do coop em toda fase coop
  (`06-coop1-inicio.png`, `coop_boss-barra-meialua.png`, `cel-em-pe-fase.png`).
- **Função:** `src/ui/coophud.ts:144-169` (`drawBones`), chamado em `coophud.ts:96-97`; plaqueta em `coophud.ts:101-103`.
- **Correção:** gerar uma textura `coop_bones` em `Px(15,15)`, `toTexture(…, 3)` (45 px; em pé gerar a mesma arte com
  escala 4 em `coop_bones_p`, para não usar escala quebrada). Dois ossos em X de 3 px de largura, cabeças de 2×2 em cada
  ponta: osso da frente `0xfff7dc` com luz `0xffffff` de 1 px no alto à esquerda e sombra `0xc8bca4` embaixo/direita;
  osso de trás um tom abaixo (`0xe0d4b8` / `0xb0a48c`). No cruzamento, um nó de 3×3: metade esquerda azul do jogador 1
  (`PLAYER_TINT[0]`), metade direita vermelha do jogador 2, cada um com 1 px de sombra. `outline(0x1d1a2b)` no fim.
  Dá para partir do `bone` original (recolor + cópia espelhada) em vez de desenhar do zero. A plaqueta pode continuar
  vetorial (combina com os botões-pílula), mas sem o traço creme `alpha 0.7`: usar `0xfff7dc` cheio, igual aos botões.

## S3

### 2. Vidas da história: caveira do avatar a 0,14 e "x ∞" em Arial Black (backlog Interface 7)
- **Fora do estilo / leitura:** `skull_avatar` (original de ~140 px) reduzido a 0,14 vira ~20 px de mancha bege sem
  contorno, com pixel de tamanho quebrado; no céu ciano do Convés quase some (`sharkking/c1.jpg`, canto superior
  direito). O "x ∞" usa `"Arial Black"`, a única fonte do HUD que não é a `FONT` do jogo. Vidas vazias são só alfa
  0,25 + tint.
- **Onde:** canto superior direito de toda fase da história.
- **Função:** `src/scenes/UIScene.ts:1077-1093` (`setLives`), fonte em `UIScene.ts:1084`.
- **Correção:** textura `life_skull` em `Px(11,10)`, escala 3 (33 px): partir do `sym_skull` (`texturas/cenario/sym_skull.png`,
  33×33, já no estilo), crânio `0xeee3c8` / sombra `0xc8b898` / luz `0xffffff` 1 px, olhos e nariz `0x1d1a2b`,
  `outline(INK)`. Vazia: `life_skull_off` com o mesmo desenho em `0x5f6872` / `0x445566` e contorno, sem alfa. O "x ∞" com
  `fontFamily: FONT` e o mesmo `stroke`/`strokeThickness` do contador de ouro.

### 3. (novo) Anel de reanimar do coop: três arcos vetoriais finos
- **Fora do estilo:** `strokeCircle` de 14 px em `INK` alfa 0,55 + arco de 5 px (tempo, cor do dono) + arco de 10 px
  (reanimar, `0xffe066`), todos com antisserrilhado. Em volta do balão de osso (pixel) fica um aro liso de "app", e o
  aro escuro semitransparente borra o fundo (`11-balao-reanimar.png`, `coop_boss-luta-2.png`).
- **Onde:** sobre o balão de quem caiu, em todas as fases coop.
- **Função:** `src/ui/coophud.ts:223-231` (`updateBalloons`).
- **Correção:** manter a leitura (dois anéis com progresso) mas em degraus de pixel: o anel do tempo como 24
  quadradinhos de 6×6 com contorno `INK` de 2 px (a mesma linguagem da trilha `MapScene.ts:629-630` e dos medalhões),
  acesos na cor do dono até `t`, apagados em `0x445566`; o anel do reanimar por dentro, 16 quadradinhos de 8×8 em
  `0xffe066` com sombra `0xd8a530`. Trocar o fundo alfa por um disco sólido `0x10223a` de raio `r - 10` só atrás do
  balão. Piscar com troca de cor (cheio/`0x445566`), não com alfa.

### 4. Emojis e glifos de fonte como ícones, agora também no mapa do coop (backlog Interface 6)
- **Fora do estilo:** 🔒 é emoji colorido do sistema (muda por plataforma, com degradê); ☠ e ✔ são glifos da fonte.
  No mapa do coop o cadeado amarelo-brilhante com degradê é a peça mais "não Tiny Swords" da tela (`volta2/pc-mapa.png`,
  medalhões 2, 3 e chefe), e o ☠ do chefe tem traço fino de fonte dentro de um medalhão grosso. Também em Loadout
  (5 linhas bloqueadas × 2 jogadores), Oficina, Controles e Menu.
- **Função:** `src/scenes/CoopScene.ts` `drawNode` (~linha 476-492: `'☠'`, `'🔒'`, `'✔'`; o arquivo está mudando em
  paralelo, procure por `drawNode`), `LoadoutScene.ts:170` (🔒), `LoadoutScene.ts:173` (✔), `MakerScene.ts:190` (⌨),
  `ControlsScene.ts:285` (✎ em Arial), `MenuScene.ts:299` (✎ EDITOR).
- **Correção:** três texturas `Px` com `outline(0x1d1a2b)`, escala 3: `icon_lock` 9×10 (corpo `0xd8a530` / luz
  `0xffe066` / sombra `0xa8781a`, arco `0x8a95a3` / `0x5f6872`, furo `INK`), `icon_check` 9×8 (`0x9be37a` / sombra
  `0x58b947`) e `icon_pencil` 10×10 (corpo `0xffe066`/`0xd8a530`, borracha `0xf4a0a0`, ponta `INK`). Para o chefe do
  coop usar `sym_skull` (já existe, 33×33) no lugar do ☠. Colocar como `image` ao lado do texto.

### 5. Caixa de RESERVA e disco do avatar: vetor liso (backlog Interface 9)
- **Fora do estilo:** a moldura é 5 `fillRoundedRect` lisos + "pregos" de 4 px de 1 tom; o disco do avatar é `circle`
  liso pulsando alfa. São as maiores peças do HUD e aparecem também no coop (os dois discos de 74 px).
- **Onde:** `sharkking/c1.jpg` (caixa ao lado de PLAYER 1), `06-coop1-inicio.png` (discos).
- **Função:** `src/game/Hud.ts:117-127` (caixa), `Hud.ts:63-68` (disco).
- **Correção:** a caixa como textura `Px(24,24)` escala 3 com as cores do `shop_counter` (`0xb07c44` / `0x8a5a2b` /
  `0x5a3a22`, miolo `0x3a2412`, pregos `0xd8a530` com 1 px de luz `0xffe066`), `outline(INK)`; faixa da cor do jogador
  continua por cima. Disco: parar o pulso de alfa (deixa o fundo vazar) e, se ficar vetorial, ao menos uma meia-lua de
  sombra `darken(25)` embaixo para ter 2 tons.

### 6. Empório: parede e assoalho em escala 2, tábuas de 1 tom; lousa em escala 4 (backlog Interface 10, 11)
- **Fora do estilo:** `shop_wall` e `shop_floor` saem em `toTexture(…, 2)` e a lousa em 4, contra 3 em prateleira,
  balcão, lampião e janela. Cada tábua é 1 tom com junta de 1 px; em tela cheia vira listrado fino que vibra atrás dos
  frascos de pixel grosso (`rodada-1-depois/telas/shop.png`). A parede ocupa ~60 % da tela.
- **Função:** `src/ui/shopart.ts:12-26` (parede/assoalho), `shopart.ts:100-108` (lousa).
- **Correção:** parede `Px(22,22)` escala 3 (66 px, `tileSprite` aceita): tábuas de 7 px com 3 tons (`0x76502f` luz na
  borda esquerda, `0x654228` meio, `0x4a2e1a` sombra à direita), junta `0x2a1a0e`, um nó a cada 3 tábuas; menos contraste
  entre tábuas vizinhas. Assoalho `Px(22,11)` na horizontal com os mesmos 3 tons de `0x9a6a3a` / `0x84582f` / `0x6a4424`.
  Lousa `Px(80,53)` escala 3 (240×159, mesmo tamanho de exibição).

### 7. (novo) Luz do lampião do Empório: `aura` a 5× vira degraus gigantes na parede
- **Fora do estilo:** depois do R1-04 a `aura` virou anéis sólidos de pixel (certo para efeito). Aqui ela é usada a
  `setScale(5)` com `ADD`: cada pixel da `aura` vira um bloco de ~15 px de tela, e a parede ganha "escadas" de luz
  laranja de pixel muito maior que tudo em volta (`shop.png`, entre a prateleira e o letreiro). O olho do Mercador usa a
  mesma `aura` achatada a 0,5×0,25.
- **Função:** `src/scenes/ShopScene.ts:179-180` (brilho), `ShopScene.ts:186-187` (olhos).
- **Correção:** textura própria `shop_glow` em `Px(48,48)` escala 3 (144 px): 3 discos concêntricos `0xffb050` de raios
  23/17/11 desenhados em camadas com alfa por anel 0,12/0,18/0,26 (ou 3 tons sólidos `0x5a3a22`→`0x7a5230`→`0x9a6a3a`
  em modo normal, sem `ADD`), exibida a `setScale(1)` (ou 1,45 em pé, como o resto). Olhos: 2 quadradinhos `Px` 2×1
  `0xffe27a` escala 3, sem `aura`.

### 8. Prateleira do Empório: objetos sem contorno entre si, frascos de 2 tons (backlog Interface 12)
- **Fora do estilo:** `outline(INK)` é aplicado uma vez na prancha toda, então frascos, caveira, moedas e pergaminho
  grudam numa silhueta só; frascos têm corpo + reflexo, moedas alternam 2 amarelos sem aresta escura. Lampião com vidro
  de 2 tons e cabo cinza chapado.
- **Função:** `src/ui/shopart.ts:28-57` (prateleira), `shopart.ts:75-85` (lampião).
- **Correção:** desenhar cada objeto num `Px` próprio com `outline(INK)` e compor na prancha; frascos com 3 tons (cor,
  `darken(25)` na coluna direita, reflexo de 1 px em cima à esquerda); moedas com aresta `0xa8781a` na base de cada
  disco; lampião com 3 tons de vidro (`0xfff2c0` / `0xffd27a` / `0xd8a530`) e ferragem em 2 tons `0x3a3a4a` / `0x2a2a3a`.
  A caveira pode ser o `sym_skull`.

### 9. Vela do navio e farol no mapa de fases: retângulos e círculos chapados (backlog Interface 5)
- **Fora do estilo:** vela = retângulo creme `0xf4ead0` de 1 tom com um círculo liso; farol = pilha de retângulos
  vermelho/creme e triângulo vetorial. Ao lado do `cannon` e da ilha originais destoa muito: a vela é a maior peça clara
  do mapa das Ilhas da Maré (`map_paisagem.jpg`, fase 8; farol na fase 7).
- **Função:** `src/scenes/MapScene.ts:556-562` (farol), `MapScene.ts:564-571` (mastro e vela).
- **Correção:** vela como `Px(30,22)` escala 3: creme `0xf4ead0` / sombra `0xc8bca0` na metade de baixo e direita,
  curvatura de 1 px de sombra no meio (vela inflada), caveira de 5×5 `INK` com olhos creme no lugar do círculo,
  `outline(INK)`; mastro 2 tons `0x8a5a2a` / `0x5a3a1c`. Farol `Px(12,40)` escala 3 com 2 tons por faixa
  (`0xd42a3c`/`0x9a1e2c`, `0xf4ead0`/`0xc8bca0`), luz `0xfff1a8` e teto em degraus. Alternativa: recolor de
  `ship_sail` em escala inteira.

### 10. Anel de seleção do mapa-múndi: elipse lisa que corta o rótulo (backlog Interface 13, subiu de S4)
- **Fora do estilo / leitura:** `strokeEllipse` de 4 px amarela sobre 8 px escura, antisserrilhada, grande (passa por
  fora da ilha) e cruza o rótulo da área selecionada: em `rodada-1-depois/telas/world.png` o "ILHAS DA MARÉ" fica
  riscado pela linha escura e amarela.
- **Função:** `src/scenes/WorldScene.ts:224-225`.
- **Correção:** anel de quadradinhos `Px` (12 a 16 blocos de 8×8 `0xffe066` com sombra `0xd8a530` e contorno `INK`),
  girando devagar, com raio menor e desenhado **abaixo** do rótulo (`depth` do rótulo acima do anel), ou uma seta de
  pixel `0xffe066` apontando para a área no lugar do anel.

### 11. Corações da dungeon: círculos + triângulo vetoriais (backlog Interface 8)
- **Fora do estilo:** `fillCircle`/`fillTriangle` lisos, 1 tom + brilho redondo; rachadura em `lineBetween` de 3 px.
  (Sem captura nova; código igual ao da rodada 1.)
- **Função:** `src/scenes/UIScene.ts:1138-1150` (`setHearts`).
- **Correção:** `Px(9,8)` escala 3: `0xe8463a` corpo, `0xb82a2a` sombra embaixo/direita, `0xffb0a0` brilho de 2 px no
  alto à esquerda, `outline(INK)`; quadro rachado com a rachadura em pixels `INK`; vazio `0x445566` / `0x2a3a52`.

## S4

### 12. `icon_cloak` lê como pedra; `icon_reflex` encosta na prateleira do cartão
- `texturas/interface/icon_cloak.png` (80×56): a nuvem é um bloco cinza-azulado com topo quase reto e base reta; no
  cartão parece uma pedra (o original `rock` do Tiny Swords tem quase a mesma silhueta). `icon_reflex` (72×72) toca a
  barra marrom do cartão (`shop.png`, recorte do 4º cartão). Função: `src/scenes/ShopScene.ts:81-85` (`reflexIcon`,
  `cloakIcon`) e `ShopScene.ts:220-223` (posição).
- Proposta: nuvem com 3 pufes redondos em cima (o do meio mais alto), luz `0xffffff` no topo de cada pufe, base
  `0x8a9ab8` ondulada, e uma "barra" de capa de 2 px `0x6a7aa0` caindo de um lado para ler como manto. Subir o ícone do
  reflexo 4 px ou usar a origem `(0.5, 1)` apoiada na barra.

### 13. `map_mansion`: parede de 1 tom e janelas verde-limão (backlog Interface 14)
- `texturas/interface/map_mansion.png` 180×156, `src/ui/pixelart.ts:940` (`makeMapMansion`): corpo `0x4a4060` chapado,
  janelas `0xd8ff8a` fora da paleta quente das luzes do jogo. Proposta: parede em 3 tons (`0x5a5078` luz à esquerda,
  `0x4a4060`, `0x342c48` sombra à direita), borda do telhado `0x54406e`, janelas `0xffd27a` com miolo `0xfff2c0`.

### 14. Ícones das habilidades no Loadout: chave para "Mãos de Osso", espada para "Cambalhota" (backlog Interface 15)
- `src/game/abilities.ts:25,32`; em `loadout.png` os ícones têm ~20 px e não dizem o que a habilidade é. Proposta: `Px`
  12×12 escala 3 de mão de osso (`0xeee3c8` / `0xc8b898`, contorno `INK`) e de caveira com seta curva `0xffe066`,
  exibidos a 36 px.

### 15. Ícones dos cartões do Empório em escalas não inteiras
- `src/scenes/ShopScene.ts:222-223`: o ícone é ajustado para 74 px e multiplicado por `boost` (`gold` 3,2,
  `skull_avatar` 1,7, `tool_sword` 2,6, `bone` 1,3). Fica um pixel diferente por cartão: a espada tem pixel visivelmente
  mais grosso que o reflexo, e o `bone` fino quase some no creme. Proposta: escala inteira por ícone (`Math.floor` do
  fator, mínimo 1) e, para o `bone`, um contorno `INK` de 1 px de arte (`Px` recolor) ou sombra de 2 px por baixo.

---

## O que está bom (não mudar)

- **Correções da rodada 1:** `icon_reflex` (osso + meia-lua azul em 3 tons) e o selo ENTER inteiro; `map_volcano` e
  `map_smoke` agora em pixel com contorno e lava em 3 tons, combinando com a Forja.
- **Tela da dupla do coop** (`volta2/pc-dupla.png`): cartões azul/vermelho com contorno escuro, números 1/2 em
  medalhão, botões-pílula com selo de tecla e as bordas serrilhadas laterais formam um conjunto coeso com o resto dos
  menus; os personagens em escala inteira leem bem.
- **Mapa do coop** (`pc-mapa.png`): trilha de pontos e medalhões grossos com contorno, na mesma linguagem do mapa de
  fases (só trocar os glifos, achado 4).
- **Textos flutuantes do coop** ("PICO: SEGURE F", "VIDAS DA DUPLA: 6", "De olho em Bolota"): `FONT` com traço
  `0x10223a`, cor do jogador; legíveis no escuro da mina e no verde do Vau. A sobreposição da barra do chefe vista em
  `coop_boss-luta-2.png` (v1) já não aparece em `volta2/coop_boss-barra-meialua.png`.
- **`key_item`**, **`lock_gate`**, **`shop_window`**, **`shop_counter`**, símbolos `sym_*`: pixel limpo, contorno, 2–3
  tons, luz de cima; servem de base para os ícones novos (vida, cadeado, caveira do chefe).
- **Selos de tecla** (`ui/hotkey.ts`) e **botões-pílula** (`ui/devices.ts`): vetoriais, mas com contorno, degrau
  escuro e paleta creme/amarelo/lilás/azul coesa; funcionam como UI e não devem virar pixel sem um pacote de UI original.
- **Trilha de quadradinhos e medalhões numerados do mapa de fases** (`MapScene.ts:629-653`): leitura excelente.
