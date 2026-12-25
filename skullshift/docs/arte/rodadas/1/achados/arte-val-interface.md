# Arte · Interface · Rodada 1 (arte-val-interface)

Escopo: só arte de interface feita em código (HUD, ícones, botões, painéis, Empório, marcadores dos mapas, selos de tecla).
Os sprites originais do Tiny Swords (`gold`, `gold_stone*`, `tool_*`, `cloud_*`, `bone`, avatares) ficam de fora como
arte; entram só quando o código os usa mal (escala, contraste).

Evidência: `validacao/arte/rodada-1/pranchas/interface-1.png`, `texturas/interface/*.png`, `texturas/cenario/sym_*.png`,
`referencias.png`, telas em `validacao/qualidade/rodada-2/capturas/telas/*_paisagem.jpg` e fases em
`validacao/qualidade/rodada-1-depois/fases/capturas/sharkking/c1.jpg`, `validacao/capturas/treasury/c2.jpg`.

Observação geral: o projeto **não tem** o pacote de UI do Tiny Swords em `public/assets/` (não há fitas, botões nem
painéis originais). Por isso a interface de menus inteira é vetorial (retângulos arredondados lisos do Phaser
`Graphics`). Isso é uma escolha coerente de "UI limpa", e não peço para refazer tudo em pixel; os achados abaixo são
onde a mistura vetor + pixel **dentro do mesmo quadro** fica visível ou onde a peça perde leitura.

Observação de captura: `menu_paisagem.jpg` saiu toda azul-escura (tela vazia); o menu principal não pôde ser avaliado.

---

## S2

### 1. Ícones dos cartões do Empório: dois sem leitura nenhuma (Reflexo de Osso, Manto de Nuvem)
- **Fora do estilo / leitura:** `guard_arc` é um arco em degradê radial liso com anti-serrilhado (canvas 2D), tingido
  `0x6fb8ff`: no cartão creme (`0xf4e3bf`) vira um risco azul fino, sem contorno e sem pixel. `cloud_05` (original)
  é nuvem branca sobre creme: some, contraste quase zero. São 2 dos 7 produtos à venda.
- **Textura:** `guard_arc` (`BootScene.ts:608` `makeGuardArc`), `cloud_05` (original). Ícones mapeados em
  `game/upgrades.ts:52,60`.
- **Onde:** Empório (`shop_paisagem.jpg`, 4º e 5º cartão) e lista bloqueada do Loadout (`loadout_paisagem.jpg`).
- **Função:** `ShopScene.ts:139-150` (`card`).
- **Correção:** criar ícones próprios de 16×16 em `Px` (escala 4, como `shop_board`): **Reflexo de Osso** = osso
  (`bone` recolorido) com meia-lua de escudo atrás em 3 tons `0x2f6fd0 / 0x6fb8ff / 0xd8f0ff`, contorno `0x1d1a2b`;
  **Manto de Nuvem** = recolor de `cloud_05` em 3 tons de cinza-azulado `0x8a9ab8 / 0xb8c6dc / 0xe8eef8` com
  `outline(INK)` em volta (ou aplicar só uma sombra escura `0x1d1a2b` de 2 px por baixo). Não usar o `guard_arc` de
  efeito como ícone de loja.

### 2. Selo "ENTER" escondido atrás do painel de dispositivos (Escolha o Controle)
- **Fora do estilo / leitura:** o selo de tecla do botão CONFIRMAR fica com a metade esquerda ("E") coberta pela
  bandeja clara dos dispositivos; lê-se "NTER".
- **Onde:** `controls_paisagem.jpg` (canto inferior direito).
- **Função:** `ControlsScene.ts:114` (posição do botão) + `ui/hotkey.ts:88` (selo sempre em `-w/2+6, -h/2+2`).
- **Correção:** subir a profundidade do botão (`setDepth` acima da bandeja) ou descer o botão ~20 px / estreitar a
  bandeja até `x ≤ 940`. Regra geral em `hotkey`: o selo deve herdar `depth` do botão + 1.

### 3. Lagoa do mapa-múndi: elipse vetorial lisa no meio do mapa pixelado
- **Fora do estilo:** `fillEllipse` com anti-serrilhado, 3 tons chapados, sem a espuma/pedras do Tiny Swords; a borda
  lisa e perfeita contrasta com a ilha pixelada e o `water_foam` original ao redor. É o marcador de uma área inteira
  (Lagoa dos Lagartos), bem no alto do mapa.
- **Onde:** `world_paisagem.jpg` (centro-esquerda, acima do rótulo LAGOA DOS LAGARTOS).
- **Função:** `WorldScene.ts:663-668`.
- **Correção:** desenhar a lagoa em `Px` (60×26, `toTexture` escala 3), forma de feijão irregular, 3 tons
  `0x2f9ad8 / 0x39b5fd / 0x8fd9ff`, contorno `0x1d1a2b`, e por cima 2–3 quadros da espuma original `water_foam`
  (ou `water_rocks`, que já está lá) recortados na borda. Mesma ideia serve para o `prop_pond`.

### 4. Vulcão do mapa (`map_volcano`): arte vetorial com degradê, fora da escala de pixel
- **Fora do estilo:** desenhado com `Graphics` em alta resolução (curvas, elipses, brilho em 4 camadas alfa 0.1),
  anti-serrilhado; os comentários do próprio código chamam de "formas lisas". Reduzido a 0.5 (e 0.175 em
  `level.ts:1046`) os contornos grossos viram traço fino e borrado. `map_smoke` idem (círculos lisos).
- **Textura:** `map_volcano`, `map_smoke` (`texturas/interface/map_volcano.png`, `map_smoke.png`).
- **Onde:** marcador de fase no mapa da Forja (`MapScene.ts:447-449`) e landmark do Cofre de Obsidiana.
- **Função:** `ui/pixelart.ts:329-410` (`makeMapVolcano`).
- **Correção:** refazer em `Px` 56×42 com `toTexture(…, 3)` (≈168×126, usar com `setScale(1)`), usando o próprio
  `drawCone` que o fundo do vulcão (`makeVolcanoBackdrop`) já usa: 3 tons de rocha `0xb87c62 / 0x9c6450 / 0x5a3430`,
  lava `0xff5a1a / 0xffb02e / 0xfff1a8`, `outline(INK)`. Brilho da cratera: 2 anéis de pixel, não elipses alfa.
  Fumaça: 3 discos `Px` em `0x8a7f88 / 0xb8aeb4` com contorno, escala 3.

## S3

### 5. Vela do navio e farol no mapa: retângulos chapados de 1 tom
- **Fora do estilo:** vela = retângulo creme `0xf4ead0` com círculo liso; farol = pilha de retângulos vermelho/creme
  com triângulo vetorial. 1 tom por cor, sem luz/sombra, círculo anti-serrilhado. Ao lado do `cannon` e dos prédios
  originais destoa (ver `map_paisagem.jpg`, fases 7 e 8).
- **Função:** `MapScene.ts:556-562` (farol), `MapScene.ts:565-571` (mastro e vela).
- **Correção:** usar `ship_sail` / `ship_flag` (já existem na família cenário) reduzidos em escala inteira para a
  vela; farol em `Px` 12×40 escala 3 com 2 tons por faixa (`0xd42a3c/0x9a1e2c`, `0xf4ead0/0xc8bca0`), luz
  `0xfff1a8` e contorno `INK`.

### 6. Emojis do sistema como ícones (🔒, ⌨, ✎)
- **Fora do estilo:** glifos de fonte do sistema (Apple/Noto), em cor e traço diferentes de tudo; o 🔒 é colorido e
  com degradê, muda de aparência por plataforma.
- **Onde:** Loadout (5 linhas bloqueadas por jogador, `loadout_paisagem.jpg`), Oficina (botão JOGAR CÓDIGO,
  `maker_paisagem.jpg`), Controles e Menu (✎).
- **Função:** `LoadoutScene.ts:166`, `MakerScene.ts:181`, `ControlsScene.ts:100,282`, `MenuScene.ts:295`.
- **Correção:** três ícones `Px` de 9×9, escala 3, contorno `INK`: cadeado (`0xd8a530 / 0xffe066`, arco
  `0x8a95a3`), teclado (recorte do `keyboard_sil`) e lápis (`0xffe066` corpo, `0xf4a0a0` borracha, ponta
  `0x1d1a2b`). Colocar como `image` ao lado do texto em vez do caractere.

### 7. Vidas no HUD: avatar da caveira reduzido a 0.14, ilegível sobre céu claro
- **Fora do estilo / leitura:** `skull_avatar` em escala não inteira 0.14 (≈20 px) vira mancha bege de 5 cópias; sem
  contorno nem fundo, some no céu ciano (`sharkking/c1.jpg`) e no creme. As vazias usam só alfa 0.25.
- **Função:** `UIScene.ts:1010-1031` (`setLives`).
- **Correção:** ícone dedicado `life_skull` em `Px` 10×10 escala 3 (30 px, pixel igual ao resto do HUD): crânio
  `0xeee3c8 / 0xc8b898`, olhos `INK`, contorno `INK`, e versão vazia em `0x445566 / 0x5f6872` com contorno (não
  alfa). Dá para reaproveitar o desenho de `sym_skull` (`pixelart.ts:748`), que já está no estilo.

### 8. Corações da dungeon: círculos + triângulo vetoriais
- **Fora do estilo:** coração montado com `fillCircle`/`fillTriangle` lisos, 1 tom + um ponto de brilho redondo; a
  rachadura é `lineBetween` de 3 px anti-serrilhado.
- **Função:** `UIScene.ts:1047-1060` (`setHearts`).
- **Correção:** `Px` 9×8 escala 3: `0xe8463a` corpo, `0xb82a2a` sombra embaixo/direita, `0xffb0a0` brilho em 2 px no
  alto à esquerda, contorno `INK`; quadro "rachado" com a rachadura em pixels `INK`. Vazio `0x445566/0x2a3a52`.

### 9. Caixa de RESERVA e disco do avatar: vetor liso ao lado de arte pixelada
- **Fora do estilo:** moldura de madeira em `fillRoundedRect` (5 camadas lisas) e "pregos" de 4 px sem tom; disco
  do avatar é `circle` liso de raio 74 pulsando alfa. São as maiores peças do HUD em toda fase (`treasury/c2.jpg`).
- **Função:** `game/Hud.ts:117-127` (caixa), `Hud.ts:63-68` (disco).
- **Correção:** caixa como textura `Px` 24×24 escala 3 reaproveitando as cores do `shop_counter`
  (`0xb07c44 / 0x8a5a2b / 0x5a3a22`, miolo `0x3a2412`, pregos `0xd8a530`, contorno `INK`) — o mesmo traço do
  balcão do Empório. Disco: anel `Px` com contorno `INK` de 1 px de arte (3 px de tela) e 2 tons da cor do jogador
  (cor + `darken(25)` na metade de baixo).

### 10. Escala de pixel misturada no Empório (2×, 3× e 4× na mesma tela)
- **Fora do estilo:** `shop_wall` e `shop_floor` saem em escala 2, prateleira/balcão/lampião/janela em 3 e a lousa em
  4 (`shopart.ts:20,26,57,73,85,98,108`). Na tela a parede tem pixel visivelmente mais fino que os frascos e a lousa
  tem pixel mais grosso que o balcão em que está apoiada.
- **Correção:** padronizar tudo em 3 (redesenhar a parede como `Px(22,22)` e o assoalho `Px(22,11)`, e a lousa como
  `Px(80,53)` escala 3 para manter 240×160).

### 11. Parede e assoalho do Empório chapados, sem contorno de tábua
- **Fora do estilo:** cada tábua é 1 tom com juntas de 1 px; em tela cheia vira listrado fino que "vibra"
  (`shop_paisagem.jpg`). A faixa inferior escurecida por retângulo alfa (`ShopScene.ts:93`) achata ainda mais.
- **Função:** `shopart.ts:11-26`.
- **Correção:** tábuas de 8 px de arte com 3 tons (`0x76502f` luz na borda esquerda, `0x654228` meio,
  `0x4a2e1a` sombra na direita), junta `0x2a1a0e`, nós a cada ~3 tábuas; assoalho idem na horizontal. Menos
  contraste entre tábuas vizinhas para não brigar com os cartões.

### 12. Prateleira do Empório: objetos sem contorno interno, tudo grudado em uma silhueta
- **Fora do estilo:** `outline(INK)` é aplicado uma vez na prancha inteira, então frascos, caveira, moedas e
  pergaminho não têm contorno entre si; o frasco é 2 tons (corpo + reflexo) e as moedas alternam 2 amarelos sem
  sombra. O lampião (`shop_lamp`) tem só 2 tons de vidro e cabo cinza chapado.
- **Função:** `shopart.ts:28-57` (prateleira), `75-85` (lampião).
- **Correção:** desenhar cada objeto num `Px` próprio com `outline(INK)` e depois compor; frascos com 3 tons
  (base, `darken` na direita, reflexo de 1 px em cima à esquerda); moedas com aresta `0xa8781a`. Caveira pode
  reaproveitar `sym_skull` ampliado.

## S4

### 13. Anel de seleção do mapa-múndi: elipse vetorial fina
- `WorldScene.ts:194-195`: elipse `strokeEllipse` 4 px amarela sobre 8 px escuro alfa 0.6, anti-serrilhada.
  Proposta: anel `Px` de quadradinhos (como a trilha de pontos `MapScene.ts:629-630`, que já está no estilo) em
  `0xffe066` com contorno `INK`, girando devagar.

### 14. `map_mansion`: parede de 1 tom e sem luz/sombra
- `texturas/interface/map_mansion.png`, `pixelart.ts:936-962`: corpo `0x4a4060` chapado, telhado em listras
  alternadas, janelas verde-limão `0xd8ff8a` que destoam da paleta (o jogo usa luz quente `0xfff1a8`/`0xffd27a`).
  Proposta: 3 tons na parede (`0x5a5078` luz à esquerda, `0x4a4060`, `0x342c48` sombra à direita), telhado com
  borda clara `0x54406e`, janelas `0xffd27a / 0xfff2c0`.

### 15. Ícones das habilidades no Loadout sem correspondência e minúsculos
- `game/abilities.ts:25,32`: "Mãos de Osso" usa `key_item` (chave) e "Cambalhota" usa `tool_sword`; em
  `loadout_paisagem.jpg` os ícones têm ~20 px e a chave lê como "chave", não "mãos". Proposta: ícone `Px` 12×12
  escala 3 de mão de osso (`0xeee3c8 / 0xc8b898`, contorno `INK`) e de cambalhota (caveira com seta curva
  `0xffe066`), ambos a 36 px, escala inteira.

---

## O que está bom (não mudar)

- **`key_item`** (`pixelart.ts:756-764`): chave de 2 tons dourados com contorno `INK`, escala 3 — já é Tiny Swords.
- **Símbolos `sym_*`** (lua, lua vermelha, sol, estrela, caveira): pixel limpo, contorno, escala 3; servem de base
  para os ícones novos de vida e cadeado.
- **`shop_window`** e **`shop_counter`**: janela com lua e estrelas e balcão com painéis já usam 3 tons e contorno;
  só precisam da escala unificada.
- **`lock_gate`**: tábuas com faixas de ferro e o cadeado-caveira vermelho leem bem tanto no catálogo quanto na fase
  (`treasury/c2.jpg`).
- **Trilha de quadradinhos do mapa de fases** (`MapScene.ts:629-630`) e **medalhões numerados**: contorno escuro,
  leitura excelente, combinam com o mapa.
- **Selos de tecla** (`ui/hotkey.ts`): fundo `0x1d1a2b` com borda amarela — consistentes em todas as telas.
- **Botões-pílula** (`ui/devices.ts:177`): vetoriais, mas com contorno `INK`, "degrau" escuro embaixo e paleta
  creme/amarelo/lilás/azul coesa; funcionam como UI e não devem virar pixel sem um pacote de UI original.
