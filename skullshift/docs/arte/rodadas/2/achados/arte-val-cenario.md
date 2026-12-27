# Arte · validação de cenário · rodada 2

Validador: `arte-val-cenario`. O jogo não foi rodado e nenhum código foi alterado.

Evidência usada:
- Catálogo novo `validacao/arte/rodada-2/` (`catalogo.json` de 2026-12-27, 203 texturas, 0 erros; pranchas
  `cenario-1..3.png`; `referencias.png`).
- Capturas: `validacao/arte/rodada-1-depois/fases/capturas/{deck,mineentry,volcano,webbridge,mushrooms}` (tiradas
  **depois** das correções da rodada 1) e `validacao/coop/v1/volta2/*.png` (coop, 26/12).
- **Atenção:** as capturas de `validacao/qualidade/rodada-2/fases/capturas/` são de 24/12, **anteriores** às correções
  de arte da rodada 1 (fontes de arte de 25/12). Por exemplo, ainda mostram o cogumelo antigo (em `mushrooms`) e a
  ponte de teia branca (em `webbridge`). Usei essas capturas só para saber onde cada objeto aparece, não para julgar
  como ele está hoje. A rodada 3 deveria capturar as fases de novo depois das correções.
- Não existe `docs/arte/rodadas/1/RELATORIO.md`. Li o backlog em `docs/arte/rodadas/1/PRIORIDADES.md` e o resultado em
  `docs/arte/rodadas/1/VERIFICACAO.md`.

## O que a rodada 1 já resolveu (não repetir)

| Achado R1 | Situação hoje | Evidência |
|---|---|---|
| 3 `web_plank` com cara de corrente de HUD | **Corrigido na textura** (fios turquesa em 3 tons, contorno `0x2a3a44`). Os fios de sustentação continuam como estavam: ver achado 2 | `pranchas/cenario-3.png`, `seaart.ts:157-176` |
| 4 `mine_brace`/`mine_lamp` | **Corrigido** (madeira mais contida, vidro âmbar) | `rodada-1-depois/.../mineentry`, coop_1 |
| 6 `crate`/`basalt`/`obsidian_plank` sem contorno | **Corrigido** (contorno nas 4 bordas, brasa em pontos) | `cenario-1.png`, `cenario-2.png`, coop_2 |
| 9 cogumelo com cara de Mario | **Corrigido** (`mushroom` no estilo do gnomo) | `cenario-2.png`, `rodada-1-depois/.../mushrooms` |
| 13 `plank` claro demais | **Corrigido** (madeira `0xc8945a/0xa8743f/0x7a4a26`) | `cenario-2.png` |
| 15 `sanctuary_isle` com contorno forte | **Corrigido** | `cenario-3.png` |
| 1 pixel 3× em todo o cenário, 2 vela esticada, 5 blocos do quebra-cabeça, 7 barril/baú/trono, 8 vetor com antisserrilhado, 10 troncos mortos, 11 mansão, 12 canhão, 14 coral/urna/moinho | **Em aberto, sem mudança** (mesmo código e mesma prancha). Abaixo só reaparecem os que mais pesam agora, e com o modo coop incluído | — |

## Achados (os mais visíveis no jogo primeiro)

### 1. S2 · Blocos de cor desligados (`block_*_off`) viram retângulos tracejados de interface, e no coop eles são a peça principal
- **Fora do estilo**: não têm volume nem contorno e usam 1 tom só. É um tracejado de 1 px lógico (2 px na tela),
  como um retângulo de seleção de editor. O bloco ligado é um quadrado chapado de "Mario Maker" (achado 5 da R1,
  ainda aberto). No modo coop, as escadas de blocos azuis aparecem em todas as fases. Em `coop_1-c2-entrada.png`,
  `coop_2-c1-travado.png` e `coop_3-c2-entrada.png` se vê uma pilha de 3 a 4 retângulos tracejados azuis no meio do
  cenário, que parecem um defeito da tela.
- **Texturas**: `block_red_off`, `block_blue_off` (`texturas/cenario/block_*_off.png`, 64×64), `block_red`,
  `block_blue`, `switch_red`, `switch_blue`.
- **Onde aparecem**: `coop_1`, `coop_2` e `coop_3` (`coopLevels.ts:98,189,290`), além das fases de quebra-cabeça da
  história. A troca de textura fica em `puzzle.ts:464`.
- **Função**: `ui/pixelart.ts:1302-1318` (`makePuzzleArt`). Os interruptores ficam em `:1320-1336`.
- **Correção**: mantenha o tamanho de 64×64. A base é de pedra do `tilemap` em 3 tons (`0x9aa6b0`/`0x6e7a88`/`0x4a5260`),
  com contorno INK e uma **gema** no centro: vermelha `0xff8a7a`/`0xe04848`/`0x8a2034` ou azul
  `0x8fd9ff`/`0x2f86e0`/`0x1c4f8a`. No `_off`, use a mesma pedra **inteira** com contorno, os tons multiplicados por
  0,6 e a gema apagada `0x3a3a48`. O "fantasma" vem do alpha 0,45 no uso, nunca do tracejado. Assim a escada
  apagada fica legível como "bloco desligado" e não como uma moldura de interface.

### 2. S2 · Fios lisos em `Graphics` brancos: sustentação da ponte de teia e fio do casulo
- **Fora do estilo**: são linhas vetoriais com antisserrilhado, de espessura 2 px em branco `0xe8e8f0` sobre 5 px de
  INK, retas e longas, de até 300 px. Dominam a tela da `webbridge` (12 a 16 fios por tela) e da coop_2 c4. Agora que
  a tábua de teia ficou turquesa, os fios brancos destoam ainda mais e são o elemento mais claro da caverna, mais do
  que os personagens. O casulo pendurado tem o mesmo fio branco.
- **Texturas/objetos**: fios `ties` da `web_plank` e fio do `cocoon` (não são texturas: são `Graphics` feitos na cena).
- **Onde aparecem**: `webbridge` (`rodada-1-depois/.../webbridge` c1–c4), `coop_2` (casulos e pontes de teia,
  `coopLevels.ts:222,229`) e `cocoonhall`.
- **Função**: `game/sea.ts:132-140` (`ties`) e `game/sea.ts:153-160` (fio do casulo).
- **Correção**: troque a linha lisa por um **tileSprite de fio em pixel**, uma textura de 2×8 lógicos em `Px` com
  `s=2`, tons `0xd6e6ea` (luz) e `0x9fbcc4`, contorno `0x2a3a44` e alpha 0,75. Use a família de cor da `web_plank`. Se
  o fio precisar continuar inclinado, mantenha o `Graphics`, mas com `lineStyle(2, 0x9fbcc4, 0.7)` sobre
  `lineStyle(4, 0x2a3a44, 0.6)` e só 2 fios por ponte, um em cada ponta.

### 3. S2 · Placa de pressão (`plate_up`/`plate_down`) é uma tirinha amarela: no coop é ela que abre o portão
- **Fora do estilo**: falta silhueta e leitura. A placa tem 28×8 lógicos, mas só 4 px pintados (2 tons, `0xd8a530`
  e `0xffe066`) e nenhuma base. No chão de palha ela parece uma barra de ouro ou uma moeda deitada, não uma placa
  que se pisa. Em `coop_1-c4-entrada.png` e `coop_3-c4-entrada.png` é preciso ler a placa ao lado da explicação
  "um segura a placa, o outro passa" para entender o que é.
- **Texturas**: `plate_up`, `plate_down` (56×16).
- **Onde aparecem**: as portas da dupla de `coop_1` e `coop_3` (`coopLevels.ts:107,197,299`), com uso em
  `puzzle.ts:190-194`.
- **Função**: `ui/pixelart.ts:1338-1348`.
- **Correção**: mantenha os 56×16. Desenhe uma moldura de pedra em 3 tons (`0x9aa6b0`/`0x6e7a88`/`0x4a5260`) com
  contorno INK em toda a largura e, dentro dela, um botão de latão em 3 tons (`0xffe066`/`0xd8a530`/`0x8a6a1a`) com
  um losango gravado `0x8a6a1a` no meio. Em `plate_down` o botão afunda 2 px e fica com a cor do meio-tom; a moldura
  não muda. Assim a placa lê como "pedra com botão", que é o que faz.

### 4. S3 · Escada da mina e da caverna em "metal azul com cipó turquesa" no meio de vigas de madeira marrom
- **Fora do estilo**: a paleta destoa. `tiles_mine` usa a paleta `cave` (madeira `0xa8b4c4/0x7c889c`, cipó
  `0x6fd6c0`). Na mina, com vigas, lampiões e tablados marrons, a escada lê como uma grade de ferro esverdeada (ver
  `coop_1-c2-entrada.png`). É o único objeto de "madeira" azul da fase.
- **Texturas**: `ladder_cave`, `ladder_top_cave`. **Elas não estão no catálogo**, porque são geradas sob demanda.
- **Onde aparecem**: `coop_1` (mina, `coopLevels.ts:96`), `coop_3` e as fases de caverna da história que têm escada.
- **Função**: `ui/pixelart.ts:1125` (`makeLadder`, o desenho está bom). A paleta fica em `game/secrets.ts:57` e o
  mapeamento em `game/secrets.ts:70`.
- **Correção**: crie uma paleta `mine` com madeira `0xa8743f/0x8a5a35/0x5a3a22/0x3a2416` (a mesma do `mine_brace`),
  corda `0xd9c48e/0x9c8758` e **sem cipó** (na mina, use a mesma cor da corda nas amarrações). Depois aponte
  `tiles_mine: 'mine'`. A caverna de teia pode continuar com `cave`.

### 5. S3 · Mão-francesa em X dos tablados desenhada em linha vetorial
- **Fora do estilo**: são diagonais `lineBetween` com antisserrilhado, de 3 px num tom só (`0x7a4c24`), sobre INK de
  6 px. Os esteios são pixel (`fplank_post`), mas o X entre eles fica liso e com os degraus borrados. É o "andaime"
  de quase todas as fases (vulcão, maré, pradaria, lagoa, mina e as quatro do coop), então aparece em praticamente
  toda captura.
- **Objeto**: o X dos tablados `woodFloat` e os cabos cruzados dos esteios do navio (`rope`).
- **Função**: `game/level.ts:3740-3752` (X) e `game/level.ts:3683-3712` (cabos).
- **Correção**: gere uma textura `fplank_brace` em `Px`, uma diagonal em degraus de 2 px lógicos com `s=2`, em 2 tons
  `0xa8743f` (luz em cima) e `0x7a4a26`, com contorno INK. Monte o X com 2 imagens espelhadas e estique só em escala
  inteira. Se for mais simples, desenhe o X em `Graphics` numa textura pequena, sem suavização, e amplie com
  `pixelArt` (como sugere o achado 8 da R1).

### 6. S3 · Barril, baú e trono continuam de frente chapada e em pixel 3× (achado 7 da R1, aberto)
- **Fora do estilo**: falta a vista 3/4 do pacote (topo visível e sombra no chão). Os aros do barril são lilás-cinza
  `0x5a5868`, e o pixel de 3 px na tela fica ao lado do herói fino. O barril com pavio aparece agora também na entrada
  do coop (`coop_1`, deco `'barrel'` em mina, que vira `prop_barrel_tnt`). O trono fica na sala de rei, e o baú, no
  tesouro.
- **Texturas**: `prop_barrel` (54×66), `prop_barrel_tnt` (54×78), `prop_chest` (60×48), `prop_throne` (84×120).
- **Função**: `game/propart.ts:8-31` (barril), `:68-81` (baú), `:84-106` (trono). O uso fica em
  `level.ts:4961-4970,4979`.
- **Correção**: a mesma da R1, mas com o pixel corrigido junto. Use `new Px(36, 44)` com `s=1.5`, ou então dobre a
  grade e use `toTexture(..., 2)` com `setScale(0.75)` no uso, para manter o tamanho de exibição. Desenhe o tampo do
  barril em elipse (`0xc8945a`/`0x9a6a36`), aros `0x6a6a7a`/`0x3a3a48`, sombra oval `0x000000` com alpha 0,25. No baú,
  tampa arredondada visível e ferragens `0xd8b040`/`0xb08a30`/`0x7a5a1a`. No trono, assento em perspectiva e almofada
  `0xd04a4a`/`0xb03a3a`/`0x7a1e1e`.

### 7. S3 · Troncos mortos (`prop_snag_*`) em palito, agora também na arena do coop
- **Fora do estilo**: a silhueta tem galhos retos de 2×2 e o tronco tem 1 tom. Na arena do Troll
  (`coop_boss-c0-entrada.png`, `coop_boss-arena.png`) e na `lizardking` são garranchos escuros ao lado das árvores
  originais, que são detalhadas. Ainda aberto desde a R1 (achado 10).
- **Texturas**: `prop_snag_burnt`, `prop_snag_swamp` (90×132).
- **Função**: `game/propart.ts:34-65`. A escolha fica em `level.ts:4953-4959` (deco `'dead_tree'` em vulcão e
  pântano; o coop usa 5 vezes).
- **Correção**: use o original `dead_tree`, que já está carregado e é usado nas outras fases (`level.ts:4959`), com
  `setTint(0x8a9a7a)` no pântano e `setTint(0x6a4a4a)` no vulcão, mais 3 a 4 pontos de brasa por cima, escala 0,62.
  Isso remove as duas texturas de código.

### 8. S3 · Cadeado da porta desenhado em `Graphics` liso
- **Fora do estilo**: é feito com `arc`, `fillRoundedRect` e `fillCircle(…, 3.5)`, tudo com antisserrilhado e
  cantos redondos de vetor, ao lado da `key_item`, que é pixel. Fica na porta de saída de toda fase de chave, nas
  três do coop e nas da história (`coop_1-c4-chave.png`, `coop_3-c4-entrada.png`).
- **Objeto**: o cadeado (sem textura própria).
- **Função**: `game/puzzle.ts:157-164`.
- **Correção**: crie a textura `lock_item` em `Px(14, 16)` com `s=2`: alça `0xc4beca`/`0x8a8494`, corpo de latão
  `0xffe066`/`0xd8a530`/`0x8a6a1a`, fechadura INK e contorno INK, na mesma família da `key_item`
  (`ui/pixelart.ts:768`). Mantenha o tween de balanço.

### 9. S3 · Teia do teto (`web_px`) branca pura em escala 2 sobre a caverna escura
- **Fora do estilo**: é seda `0xeef6f8` com contorno INK, ampliada 2×, sem tint. Fica no topo da tela, maior e mais
  clara que as aranhas. Nas teias de fundo o jogo já tinge com `0x9fc6cc` e alpha baixo (`level.ts:4032`), e as duas
  versões não combinam. Aparece em `queen`, `webbridge`, `mineentry` c2, `coop_1` c3 e c4, `coop_2` c3 e c4.
- **Textura**: `web_px` (112×84).
- **Função**: desenho em `scenes/BootScene.ts:566-621` (`makePixelWebs`). O uso sem tint fica em
  `scenes/GameScene.ts:2782` (`addHanger`).
- **Correção**: no uso, aplique `setTint(0xd6e6ea)` com alpha 0,85. Na textura, troque o contorno INK por
  `0x2a3a44`, como na `web_plank`, e as gotas de orvalho por `0xd6e6ea` com 1 px branco. Se o `GameScene.ts` ainda
  estiver bloqueado, faça só a parte da textura.

### 10. S3 · Portão de ferro (`gate`) empilhado: barras em 2 tons e "costura" a cada 64 px
- **Fora do estilo**: as barras têm 2 tons (`0x6c7385`/`0x4c5262`) e nenhum brilho. A travessa de cima e a de baixo
  de cada tile se repetem quando ele é empilhado 5 vezes, o que forma pares de faixas a cada 64 px (ver
  `coop_1-c4-entrada.png`). O portão alto lê mais como uma grade de esgoto do que como um portão.
- **Textura**: `gate` (64×64).
- **Onde aparece**: os portões da dupla, de altura 5, em `coop_1`, `coop_2` e `coop_3` (`coopLevels.ts:106,193,298`).
  O empilhamento fica em `puzzle.ts:181-189`.
- **Função**: `ui/pixelart.ts:1350-1360`.
- **Correção**: faça um tile de corpo só com barras em 3 tons (`0x9aa3b5` de luz à esquerda, `0x6c7385`,
  `0x4c5262`) e pontas de lança, e acrescente um tile `gate_top` com as pontas e uma travessa só. O corpo emendado não
  deve ter travessas, ou deve ter só uma a cada 2 tiles. Mantenha o contorno INK nas laterais.

### 11. S3 · Vela do navio esticada com `setDisplaySize` (achado 2 da R1, ainda aberto e bloqueado)
- **Fora do estilo**: o pixel fica fracionário e não quadrado, a lona tem 2 tons e a caveira é de traço único. No
  `deck` c1 a c4 a vela tem pixels de tamanhos diferentes em cada mastro.
- **Textura**: `ship_sail` (222×258). Uso em `game/sea.ts:474` e `game/level.ts:4015`.
- **Função**: `game/seaart.ts:240-266`.
- **Correção**: a mesma da R1. Gere a vela no tamanho de destino (`new Px(sw/3, sh/3)`) ou use só escalas inteiras.
  Lona `0xf4ead0`/`0xd8c8a0`/`0xa8926a` e costuras `0xc0ae86`.

### 12. S3 · Casulo (`cocoon`) chapado: oval branco listrado
- **Fora do estilo**: o casulo tem 2 tons (branco e azul-claro), faixas retas e nenhuma sombra. Pendurado no ar no
  coop_2 (`coop_2-c2-entrada.png` e `coop_3-c4-entrada.png`), parece um ovo de Páscoa ou uma bola de espelho. É
  cenário com que se interage, e o modo coop o mostra muito mais que a história.
- **Texturas**: `cocoon` (44×56) e `coop_cocoon_bolota`, que fica fora do catálogo (`game/coopart.ts:408-442`).
- **Função**: `ui/pixelart.ts:596-626` (`makeCocoon`, `s=2`). O fio vem de `game/sea.ts:153-160`.
- **Correção**: dê ao casulo seda em 3 tons (`0xeef2f4`, `0xc4d0d6` e `0x8a9aa4` de sombra à direita e embaixo),
  faixas de fio em diagonal (não horizontais) com 1 px de luz, uma ponta torcida no alto, de onde sai o fio, e
  contorno `0x2a3a44`, na mesma família da teia (achados 2 e 9).

### 13. S4 · Catálogo da rodada 2 não cobre a arte gerada sob demanda (coop e escadas)
- **Problema**: faltam `ladder_*`, `ladder_top_*`, `coop_mark_p*`, `coop_balloon_*`, `coop_link`, `coop_formbone`,
  `coop_trail_p*`, `coop_target`, `coop_lives`, `coop_vision`, `coop_cocoon_bolota`, `combo_wing`, `chest_base` e
  `chest_lid`. Sem elas nas pranchas, não há como validar o cenário do coop pela textura isolada, só pela captura.
  Além disso, `lock_gate` e `key_item` estão em "interface" e `cloud_plank` em "mundos", embora sejam cenário de
  fase. Os 22 rótulos UUID continuam em "cenario" (já anotado na R1).
- **Correção** (no exportador do catálogo, não na arte): antes de exportar, chamar `makeLadder` para cada paleta e
  as funções de `game/coopart.ts` (a lista fica em `coopart.ts:463-478`) e `makeComboArt`. Classificar `lock_gate`,
  `key_item` e `cloud_plank` como cenário, e as chaves UUID e os `sym_*` como interface.

## O que está bom (não mudar)

- **Correções da rodada 1**: `mushroom`, `crate`, `basalt`, `obsidian_plank`, `plank`, `web_plank` (a tábua),
  `mine_brace`, `mine_lamp` e `sanctuary_isle` agora seguem o Tiny Swords. Têm contorno nas 4 bordas, 3 tons e luz
  à esquerda. Na mina do coop (`coop_1`), as vigas e os lampiões compõem bem com os tablados.
- **`makeLadder`** (o desenho): montantes tortos, travessas tortas e amarrações de corda em 4 tons. Com a paleta
  certa (achado 4), é o melhor objeto de código da família. Na pradaria e na floresta já combina.
- **`fplank_*` e `fplank_post`**: os tablados de madeira leem bem em todas as fases. Só o X entre os esteios precisa
  mudar (achado 5).
- **`key_item`**: chave em pixel com latão e contorno, legível no chão da mina e da floresta.
- **Placas (`prop_sign`) e casas de saída** (originais `bld_*` via `drawExitHouse`): no coop, a porta de saída é uma
  casa do pacote na escala do personagem, e isso combina.
- **Convés e costado do navio** (`ship_deck`, `ship_hull`, `ship_port`): a faixa vermelha e as vigias douradas
  seguem bem no `deck`.
- **`bush_pink`** (recolor do `bush1`) continua sendo o modelo: recolorir um original em vez de redesenhar.
