# Arte · Personagens · Rodada 2 (arte-val-personagens)

Escopo: personagens e criaturas feitos em código (recolores, elites, acessórios, reis, chefes, aliados da luta final,
poses agachadas, nado, retratos) e, nesta rodada, também **a arte do modo coop** (`src/game/coopart.ts`,
`src/game/coopboss.ts` e o uso dela em `src/game/coopscene.ts` / `src/scenes/CoopScene.ts`). Os sprites originais do
Tiny Swords ficaram de fora.

Evidência: `validacao/arte/rodada-2/` (catálogo com 33 texturas de personagens, prancha `personagens-1.png`),
`validacao/arte/rodada-1-depois/telas/variantes/*.png` (32 variantes depois da rodada 1), capturas de
`validacao/qualidade/rodada-2/fases/capturas/` e `validacao/coop/v1/volta2/`. Não existe
`docs/arte/rodadas/1/RELATORIO.md`. Usei como backlog `docs/arte/rodadas/1/PRIORIDADES.md` e `VERIFICACAO.md`.

**O que a rodada 1 já corrigiu (não repito):** paleta do Capitão Goblin (R1-05), recolores escuros **de `variants.ts`**
com o martelo e as nadadeiras (R1-06), os 6 acessórios redesenhados em 1× com 3 a 4 tons (R1-07), o caranguejo (R1-08)
e o passarinho em `Px` (R1-14). Conferi na prancha e nas variantes, e estão bons.

**Lacunas na evidência:** o catálogo não tem **nenhuma** chave `coop_*`, `pico_*` ou `bolota_*` (0 ocorrências), nem
`king_*`, `boss_*`, `ally_*` ou `mk_*`. As capturas de fase da qualidade/rodada-2 são de 24/12, ou seja, de antes das
correções de arte da rodada 1 (25/12). Por isso, tudo o que cito das capturas eu também conferi no código atual.

---

## 1. Pico entra nas fases do coop de túnica VERMELHA, e Bolota com gorro laranja · S2
- **Fora do estilo:** paleta e leitura. A identidade do coop é Pico = azul (P1) e Bolota = vermelho (P2): é assim no
  menu, nos avatares, nos nomes e no marcador. Só que dentro da fase o Pico usa o `goblin_*` original, de túnica
  vermelha, e fica com a cor do P2. Já a Bolota usa o `gnome_*` original, de gorro laranja. Na luta, quem joga lê
  "dois vermelhos", e as cores do personagem e da aura não batem.
- **Texturas:** `pico_idle/run/attack` e `bolota_idle/run/attack` são geradas, mas só o menu e o mapa as usam.
- **No jogo:** todas as fases do coop. `validacao/coop/v1/volta2/v2-reanimar-de-pe.png` e `coop_boss-luta-8.png`
  mostram o Pico de túnica vermelha dentro da aura azul. Já `pc-dupla.png` e `pc-mapa.png` mostram o Pico azul (pele aplicada).
- **Código:** `attachCoopSkin` (`src/game/coopart.ts:111-130`) existe, mas **nenhum arquivo o chama**. Os jogadores
  nascem como `goblin`/`gnome` em `src/game/coopscene.ts:278` (`host.spawnPlayer(pi, COOP_BASE_CHAR[...])`).
  `makeCoopArt` só roda em `src/scenes/CoopScene.ts:191`.
- **Correção:** depois de `spawnPlayer`, chamar `attachCoopSkin(scene, () => f.sprite, COOP_BASES[pi])` e guardar o
  `off` para o `dispose`. Chamar também `makeCoopArt(scene)` no `create` da GameScene em modo coop, para não depender de
  ter passado pelo CoopScene (por exemplo, quando se entra pelo online). As paletas já servem: `PICO_PALETTE`
  (`b65555→3f86d8`, `693d5b→2b4f8f`) e `BOLOTA_PALETTE` (`ef6735→d8413a`, `f7bd90→f28a6e`, `975454→7a2a3a`).

## 2. Arte do coop órfã: chaves trocadas e 9 texturas que nunca aparecem · S2
- **Fora do estilo:** leitura. A arte de pixel do coop foi feita, mas o jogo não a encontra. Com isso, entram no lugar
  desenhos padrão fora do estilo:
  - **Osso-balão (aparece a cada queda):** `coopart.ts:207` cria `coop_balloon_p1/p2`, mas `coopscene.ts:855` procura
    `` `coop_balloon_${owner}` `` com `owner` = 0/1 (`coop_balloon_0`), e depois `coop_balloon`, que também não existe.
    No fim cai no quadro 0 do `skull_idle`, com tint azul ou vermelho chapado, alfa 0,85 e **`setScale(0.5)`**. A
    redução pela metade descarta metade das linhas e colunas e quebra o contorno. Em volta, um fio (`lineStyle(2)`) e um
    anel de tempo (`strokeCircle`, 4 px) em vetor liso (`coopscene.ts:861-864`).
  - **Osso do passe:** procura `coop_pass_bone` (`coopscene.ts:843`), mas o que existe é `coop_formbone` (`coopart.ts:303-309`).
  - **Nunca usadas:** `coop_mark_p1/p2`, `coop_target`, `coop_lives`, `coop_link`, `coop_trail_p1/p2`, `coop_balloon_pop`,
    `coop_vision` (o `vision: [3, 14]` em `coopLevels.ts:550` não tem quem o leia) e `coop_cocoon_bolota`.
- **No jogo:** reanimação e queda (balão), passe de forma, HUD de vidas (`src/ui/coophud.ts:144-168` desenha os ossos
  cruzados com `fillCircle` em vetor em vez de usar `coop_lives`) e a visão da `coop_3`.
- **Correção:** trocar a chave do balão para `` `coop_balloon_p${owner + 1}` `` com escala 1 (a peça já foi desenhada
  no tamanho certo, 36×58) e tirar o tint. Trocar `coop_pass_bone` por `coop_formbone`. Usar `coop_lives` na HUD,
  `coop_target` sobre a cabeça do alvo do troll, e pôr `coop_vision` no tile `[3, 14]` da `coop_3`. Fazer o anel de tempo
  em pixel: um `Px` 64×64 com anel de 4 px em 2 tons (`#fff7dc`/`#c8b88a`), contorno `0x1d1a2b`, e o progresso em
  `setCrop` ou em 12 quadros. **Incluir as `COOP_TEXTURES` no exportador do catálogo** para a rodada 3 poder avaliá-las.

## 3. Recolores escuros de reis e chefes que ficaram fora da R1-06 · S2
- **Fora do estilo:** paleta. A R1-06 corrigiu só `variants.ts`. As paletas dos chefes e reis continuam com o tom
  escuro colado no contorno ou abaixo dele, e o sprite vira silhueta chapada:
  - `SPIDER_QUEEN_PALETTE`: `src/game/sheets.ts:108-116` (corpo `0e0d14 / 18161f / 2e2c3a`, contorno `0a0608`).
    Usada na Aranha-Rainha, no aliado da luta final e na Viúva-Negra.
  - `BAT_KING_PALETTE`: `sheets.ts:130-138` (`464554→1a1a1e`, `5d657c→2a2a30`).
  - `KING_SHARK_PALETTE`: `src/game/sharkart.ts:8` (`195d6b→10204a`). Em `finale/c1.jpg` o Rei Tubarão aliado é uma
    massa azul-marinho no canto.
  - Rei Goblin da Tocha: `src/game/kingsart.ts:23` (`714646→2a1a3a`), um capuz preto na mina escura.
- **Correção (mesma regra da R1-06):** o tom mais escuro do corpo fica ≥ 25 de luminância acima do contorno e nunca abaixo
  de `#2e2a3e`. Aranha-rainha: `2c283e→1e1c2a`, `4c375e→2a2838`, `764e7b→3e3a50`, mantendo o contorno `161c2e`
  (apagar a linha `0x161c2e: 0x0a0608`) e o vermelho `#d42a3c`. Rei morcego: `464554→2a2234`, `5d657c→3a2a40`. Rei
  tubarão: `195d6b→1a3270`. Rei da tocha: `714646→4a2a5a` e `8d6e52→34203f`.

## 4. Capacete de chifres na boca do Brutamontes; acessórios parados durante a animação · S2
- **Fora do estilo:** leitura e silhueta. A arte dos acessórios foi corrigida (R1-07), mas a posição não: continua uma
  imagem solta num deslocamento fixo. `gnoll.horns` segue em `[8, 62]`, que cai sobre o focinho e não acompanha o
  balanço nem o ataque.
- **Código:** `src/game/variants.ts:205-213` (`accessoryOffset`), `src/scenes/GameScene.ts:4283` e `:4287-4300`
  (`updateAccessories`).
- **No jogo:** `gnollking/c2.jpg` (capacete na boca), `sharkking/c2.jpg` (boia parada), Convés (capitão).
- **Correção:** carimbar o acessório em cada quadro da folha da variante em `variantTextures`, depois do recolor (âncora
  = linha opaca mais alta perto do centro, mais o deslocamento), e apagar `updateAccessories`. Se não der nesta rodada,
  ao menos `gnoll.horns → [-4, 84]` e esconder o acessório nos quadros de `attack`.

## 5. Pico e Bolota em escalas de pixel diferentes nas telas do coop · S3
- **Fora do estilo:** escala de pixel constante. Na tela da dupla, a escala de cada bicho é calculada à parte:
  `sc = round(170 / (head + 30))` dá **1×** para o goblin (head 108) e **2×** para o gnomo (head 62). No mesmo quadro, o
  pixel da Bolota fica com o dobro do tamanho do pixel do Pico, e a Bolota parece maior que ele. No mapa os dois ficam em
  `0.6` (redução que descarta pixels) e no final em `1.2` (pixels de 1 e 2 px).
- **No jogo:** `validacao/coop/v1/volta2/pc-dupla.png`, `pc-mapa.png`, `coop-final-fim.png`.
- **Código:** `src/scenes/CoopScene.ts:350-358` (dupla), `:432` (mapa), `:723` (final), `:597-602` (falas).
- **Correção:** uma escala inteira só para a dupla: 2× nos dois cartões e 1× no mapa (o cartão comporta). No final,
  `P ? 2 : 1`. Para as falas, calcular `sc` uma vez pelo maior `head` dos que falam e aplicar a todos (o troll em `sc - 1`
  pode ficar, porque é inteiro).

## 6. Etiqueta "P1/P2" e anel dos pés em vetor liso, ao lado da versão em pixel que não é usada · S3
- **Fora do estilo:** anti-serrilhado. Em toda partida de 2 jogadores (coop, história a dois, luta final) cada personagem
  leva uma etiqueta `fillRoundedRect` + `fillTriangle` com texto e uma `ellipse` com traço de 3 px nos pés, tudo em vetor
  suave. O coop já tem `coop_mark_p1/p2` em pixel (escudinho de 26×30 com o número em 3×5 e contorno de 2 px).
- **No jogo:** `coop_boss-luta-8.png`, `v2-reanimar-de-pe.png`, `finale/c1.jpg`.
- **Código:** `src/game/Fighter.ts:1003-1018` (`buildMarkers`).
- **Correção:** usar `coop_mark_p{n}` no lugar da etiqueta (generalizar para `P1`/`P2` fora do coop) e trocar a elipse
  por uma textura `Px` de 58×16 com anel de 2 px em 2 tons da cor do jogador (`PLAYER_TONES` de `coopart.ts:42-45`) e
  miolo com alfa por anel. Se o `Fighter.ts` estiver bloqueado, deixar para o dono dele.

## 7. Meia-lua do Troll do Vau esticada em 1,6 × 1,4 · S3
- **Fora do estilo:** escala de pixel. `guard_arc` (72×140, em pixel desde a R1-02) é exibida com `setScale(1.6, 1.4)`.
  O pixel fica de 1,6 × 1,4, não quadrado, e muito mais grosso que o do troll ao lado, o que se vê como uma faixa
  "serrilhada" vermelha ou azul na frente dele.
- **No jogo:** `coop_boss-arena.png`, `coop_boss-luta-8.png`.
- **Código:** `src/game/coopboss.ts:454`.
- **Correção:** gerar uma `guard_arc_tall` em `Px` na altura do `TROLL.hurtH` (por exemplo 80×200, em 1×, os mesmos 3
  tons de azul e contorno), tingida pelo alvo como hoje, e exibir com `setScale(1)`. Se não der, usar escala uniforme e
  inteira (`setScale(1)` ou `2`).

## 8. Troll do Vau e Minotauro encolhidos por vizinho mais próximo · S3
- **Fora do estilo:** contorno e escala de pixel. O troll vem de `TROLL_SCALE = 0.62` (descarta 38% das linhas e
  colunas) e depois ganha `setScale(1.25)` no coop, ou seja, 0,775 com dois reamostramentos. O contorno fica com falhas
  e degraus irregulares. O Minotauro (`minotaur_idle.png`) tem falhas de contorno na pelagem da esquerda e no focinho.
- **No jogo:** chefe do coop (`coop_boss-arena.png`), Forja Vulcânica, menu.
- **Código:** `src/game/characters.ts:471-473`, `src/game/lazytex.ts:39-43` e `:143`, `src/game/coopboss.ts:450`.
- **Correção:** no coop, usar a folha original do troll em `setScale(1)` (1 px de arte = 1 px de tela, 29% maior que
  hoje, o que combina com "chefe") e ajustar a caixa `TROLL`. Para o Minotauro, ver a R1 (redutor por moda com contorno
  refeito) ou a folha original em 1×.

## 9. Elites ampliadas em fator quebrado (1,15 a 1,4) · S3
- **Fora do estilo:** escala de pixel. O problema continua: pixels de 1 e 2 px misturados e contorno de espessura
  irregular. Em `rodada-1-depois/telas/variantes/gnoll_brute.png`, `shark_elite.png`, `bee_storm.png` e
  `torchgob_chief.png`, a 3× de zoom, dá para ver colunas duplicadas no contorno e nas manchas.
- **Código:** `src/game/sheets.ts:54-84` (`shrinkSheet`), chamado em `src/game/variants.ts:485`, com escalas em
  `variants.ts:145-187`.
- **Correção:** como na R1. Marcar a elite pela paleta, pelo acessório e por um segundo contorno de 1 px (cor de destaque
  da área), sem ampliar. Se o tamanho for regra de jogo, usar Scale2x/EPX para 2× e recorte inteiro.

## 10. Nado do tubarão deforma o pixel e abre o contorno · S3
- **Fora do estilo:** contorno e escala de pixel. Não mudou: o esticão `scale(1.2, 0.88)` e o corte de alfa `< 200`
  continuam, e a barriga e as costas ficam com trechos sem contorno e degraus irregulares (ver
  `texturas/personagens/shark_swim.png` e `shark_swim_attack.png`).
- **No jogo:** forma do jogador na Caverna Submarina, a fase inteira.
- **Código:** `src/game/sheets.ts:192` e `:200`.
- **Correção:** girar exatamente 90°, sem esticar, manter só a ondulação inteira por coluna e passar um contorno
  `#161c2e` de 1 px depois de montar o quadro.

## 11. Mercador: ladrão lavado de lilás por tint, em escala 1,15, e adaga e bolsa em 3× chapadas · S3
- **Fora do estilo:** paleta, tons e escala. O chefe do Tesouro é o `thief_*` original com `setTint(0xd8b4ff)`, que
  multiplica tudo (pele, lâmina e contorno) por lilás em vez de recolorir o manto, e com escala 1,15 (pixel quebrado).
  `mk_dagger` (14×5) e `mk_pouch` (12×13) saem em `s = 3`, com pixel três vezes o do chefe, 1 ou 2 tons por material e
  sem sombra embaixo e à direita.
- **No jogo:** Tesouro dos Goblins (`treasury`), na luta com o Mercador. Não tenho captura da luta, avaliei pelo código.
- **Código:** `src/game/merchantboss.ts:13-31` (arte), `:50-53` (escala e tint), `src/game/boss.ts:310`.
- **Correção:** fazer `merchant_*` com `recolorSheet` a partir do `thief_*` (manto `#6a3a8a / #4a2a6a / #2e1a48`,
  barra dourada `#ffd36b / #d8a530`) e exibir em 1× ou 2×, com `baseTint = 0xffffff`. Desenhar a adaga em 28×10 e
  `s = 1` (lâmina `#ffffff / #d8e0e8 / #9aa4b0`, cabo `#8a5a2b / #6a4022`) e a bolsa em 24×26 `s = 1` (couro
  `#c8945a / #a8743f / #7a4a26`, moeda `#ffe066 / #d8a530`), as duas com contorno de 2 px.

## 12. Aliados da luta final, chefes e coroa com escalas de pixel diferentes · S3
- **Fora do estilo:** escala de pixel. Os aliados vão de 1,0 a 1,9 (`src/game/finale.ts:40-59`, campo `size`), e na
  mesma tela aparecem pixels de 1 px (jogador), 1,45 px (Rei Tubarão) e 2,2 px (Xamã). A `queen_crown` é feita em
  `s = 3` e exibida a 0,6 no mapa (pixel de 1,8 px). Ela tem 2 tons de ouro (`d8a530`/`ffe066`), sem sombra, e lê como um
  bloco chapado.
- **Código:** `src/game/finale.ts:40-59`, `src/ui/pixelart.ts:1012-1025`, `src/scenes/MapScene.ts:443/483/492/502`.
- **Correção:** aliados em 1× ou 2× inteiro (Tubarão, Gnoll, Lagarto, Tocha, Aranha e Abelha/Morcego em 1×; Diabrete e
  Gnomo em 2×). Coroa em `Px` 32×20 com `s = 1` e 4 tons `#fff1a8 / #ffd36b / #d8a530 / #9a6a1a`, contorno de 2 px,
  exibida em 1× no mapa.

## 13. Retrato do aldeão ampliado ×3,76, sem placa · S3
- **Fora do estilo:** escala de pixel. Não mudou: um recorte de 68 px vira 256, com pixels de 3 e 4 px alternados e sem
  a placa dourada dos outros `*_avatar` (`texturas/personagens/villager_avatar.png`).
- **No jogo:** cena de Memória (`MemoryScene.ts:451`).
- **Código:** `src/scenes/BootScene.ts:307-316`.
- **Correção:** `drawImage(src, 64, 56, 64, 64, 0, 0, 256, 256)` (×4 inteiro) e placa em losango
  `#d8b84a / #a8862a / #6e5a1e` com contorno, como os retratos originais.

## 14. Dois pretos de contorno lado a lado · S4
- **Fora do estilo:** paleta. `variants.ts:219` e `crabart.ts:6` usam `0x161c2e` (o dos sprites originais). Já
  `coopart.ts:21`, `merchantboss.ts:10` e a coroa e a bola de teia (`pixelart.ts:1013/1024`) usam `0x1d1a2b`. Dá para ver
  quando o casulo da Bolota ou o balão encostam num sprite original.
- **Correção:** uma constante exportada, `INK_CHAR = 0x161c2e`, para tudo o que encosta em personagem.

## 15. Poses agachadas apagam pernas e faixa · S4
- **Fora do estilo:** leitura. Não mudou: em `goblin_c_idle.png` as pernas quase somem sob a túnica, e no esqueleto o
  quadril fica com contorno duplo em alguns quadros.
- **Código:** `src/game/crouch.ts:24-83`.
- **Correção:** tirar linhas só entre a cintura e o peito e preservar as 6 a 8 linhas de baixo (pés e joelhos).

---

## O que está bom (não mexer)
- **Recolor por tabela exata (`recolorSheet`)**, que agora também cria Pico e Bolota (`coopart.ts:27-37`, `:67-80`): o
  pixel, o contorno e os brilhos do original ficam intactos. No menu (`pc-dupla.png`) o Pico azul e a Bolota vermelha
  leem muito bem. O problema é só que a pele não chega às fases (achado 1).
- **Desenho do coop em `Px`** (`coopart.ts`): contorno de 2 px, 3 tons com luz de cima à esquerda (`shade`), números
  em 3×5 e o balão de caveira nos tons do `skull` original. É o caminho certo. Basta ligar as texturas (achado 2).
- **Troll do Vau:** sprite original, sem recolor, com leitura boa. O tint de atordoado (`b8c8ff`) e o de derrota
  (`ff9a9a`) são suaves e não apagam o contorno.
- **Correções da rodada 1:** Capitão Goblin com rosto e capacete legíveis, as 32 variantes com silhueta inteira, os
  acessórios em 1× com 3 a 4 tons, o caranguejo em 2× e o passarinho em pixel. Não mexer.
- **Recolores que já combinam com o pacote:** `LIZARD_*`, `SPIDER_WEB`, `SPIDER_JUMPER`, `MINO_LAVA`, `BEE_EMBER`,
  `GNOME_*`, `TORCH_BLUE`, `GNOLL_STALKER/WRECK`, `TURTLE_SEA`, `SHARK_CORAL`. Reis `king_gnome`, `king_lizard`,
  `king_gnoll`, `prince_bee` e `king_bee`. Chama do Xamã recortada do original (`shaman_orb`, `shaman_idle_noorb`).
