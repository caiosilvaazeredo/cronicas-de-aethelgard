# Validação de arte: efeitos (rodada 1)

Validador: `arte-val-efeitos`. Escopo: efeitos **criados em código**. As folhas originais do pacote Particle FX / Tiny
Swords (`fx_dust1/2`, `fx_boom1/2`, `fx_fire1/2/3`, `fx_splash`, `dust`, `splash`, `transform`, `bone`, `harpoon`, todas
`HTMLImageElement` no `catalogo.json`, arquivos em `public/assets/fx` e `public/assets/chars`) ficaram de fora.
A classificação por nome pôs vários efeitos em `texturas/cenario/` (`aura`, `streak`, `boom`, `orb`, `web_ball`,
`fire_ball`, `poison_ball`, `net_ball`, `meteor`, `light_px`, `vsmoke_*`, `secret_orb`). Eles foram avaliados aqui.
Os tiros do voo (`fireball0/1`, `honey0/1`, `bloodorb0/1`, `sonic_wave`, `stinger`) são gerados sob demanda
(`makeFlightArt`) e **não estão no catálogo**. Avaliei pelo código e pelas capturas.

Evidência: `validacao/arte/rodada-1/pranchas/efeitos-1.png`, ampliações das texturas e as capturas
`validacao/qualidade/rodada-2/fases/capturas/{queen,plane,stormflight}/c*.jpg`. Considerei os achados VIS-13
(`docs/qualidade/rodadas/2/achados/qa-visual.md`) e VOO-03 (`qa-voo.md`).

Resumo do padrão: os efeitos feitos com `Px` (pixel 3×, contorno `0x1d1a2b`, 2–3 tons) já combinam com o Tiny Swords.
Os que destoam são os feitos com **canvas e degradê radial** (`puff`, `aura`, `guard_arc`, `bubble`, `streak`), os feitos
com **Graphics antisserrilhado** (`spark`, `star`, `leaf`, anéis e raios vetoriais) e os que misturam **escalas de pixel**.

---

### EFX-01: A fumaça de `smokeBurst` é um degradê liso, branco, que cobre a luta e ignora o tint (VIS-13)
- Gravidade: **S2**   Alcance: todo o jogo (14 chamadas: inimigo derrotado, capanga que some, ajudante, troca de forma, Xamã)
- Textura: `puff` (`texturas/efeitos/puff.png`, 64×64). Nasce em `src/scenes/BootScene.ts:463-473` (`makePuff`, `createRadialGradient` com 253 níveis de alpha). Usada em `src/scenes/GameScene.ts:4629-4646`.
- Fora do estilo: é um degradê liso, sem contorno, sem tons e sem pixel. Com `setScale` até 1,35 e alpha 0,95 vira uma bola branca de ≈86 px **acima** dos lutadores (`DEPTH.fighters + 2`). Em `queen/c3.jpg` ela esconde a caveira e o inimigo vermelho. O `tint` vai só para as faíscas, e a cor sai de 4 brancos sorteados (`:4634`). A "nuvem roxa" do Xamã e a fumaça azul do jogador saem brancas.
- Proposta: **não desenhar do zero**. Trocar as 14 baforadas por 3–5 `playFx(this, 'fx_dust2', …)`, a fumaça original do Particle FX: branco e cinza, com volume em degrau, e o tint funciona porque ela é clara. Profundidade `DEPTH.fighters - 1`, escala ≤ 1,0, alpha 0,8, e `setTint(Interpolate(0xffffff → tint, 40%))`. Se precisar manter partícula solta, criar `puff_px` com `Px(12,10)` em escala 3: três discos (r 4/3/3), luz `0xf2efe6` em cima à esquerda, meio-tom `0xc9c3bf` e sombra `0x8f8a92` embaixo à direita, sem contorno preto (como o `dust` original). Manter as faíscas por cima.

### EFX-02: Os tiros inimigos do voo têm a mesma cor do céu (VOO-03)
- Gravidade: **S2**   Alcance: `plane`, `duskflight`, `skyroute` (céu de brasa) e `flight`, `stormflight` (noite e lua)
- Texturas: `fireball0/1`, `honey0/1`, `bloodorb0/1` (`src/game/shmup.ts:64-95`). Ficam fora do catálogo porque são preguiçosas.
- Fora do estilo: o desenho é bom (3 tons, contorno de tinta, 2 quadros). O defeito é de **leitura**: o laranja `0xff5a1a`, o vermelho `0xff4a5a` e o âmbar `0xc06a08` caem dentro do matiz do céu de brasa (contraste 1,0–1,6:1 medido pelo QA). O contorno de 1 pixel de arte é escuro, mas fino, e se mistura com as nuvens sombreadas `0x8a5a4a`.
- Proposta: dar ao tiro um **anel de leitura** como nos shmups em pixel art. Em volta do contorno de tinta, mais um contorno de 1 px `0xfff7dc`: chamar `outline(0xfff7dc)` depois de `outline(ink)`, com o `Px` 2 px maior em cada lado. Alternar esse anel claro com `0xffe066` nos 2 quadros (pisca a 8 fps). Aumentar o miolo quente: `disc(11,5,2,0xfff7dc)` em vez de r=1. Na bola de mel, trocar o tom escuro `0xc06a08` por `0x8a3a10` (sombra) e manter `0xffb428` como corpo, para o tiro ter um lado escuro contra o céu claro. Na noite, o mesmo anel claro resolve o caso da lua.

### EFX-03: A meia-lua de defesa (`guard_arc`) é um arco vetorial liso, com degradê
- Gravidade: **S2**   Alcance: todo contra-ataque/parry (`GameScene.ts:1173`), quebra de guarda (`:1194`) e ícone da loja e do equipamento (`ShopScene.ts:150`, `LoadoutScene.ts:161`)
- Textura: `guard_arc` (`texturas/efeitos/guard_arc.png`, 72×140). Nasce em `BootScene.ts:608-638`: canvas com `createRadialGradient` e dois `arc().stroke()` de 4 e 2 px antisserrilhados.
- Fora do estilo: é o único "escudo" do jogo sem pixel, sem contorno e com borda borrada. No pico da animação ele cresce 1,5× (`:1177`) e o borrão aumenta. Ao lado do escudo de madeira `shield`, que é pixel art com contorno, fica evidente.
- Proposta: `Px(24,46)` em escala 3. Faixa de arco com 3 px de espessura, desenhada em degraus de pixel: borda externa `0xffffff`, corpo `0xd8d8d8`, borda interna `0xa8a8a8` (cinzas, para o `setTint` continuar dando a cor). Contorno `0x1d1a2b` só do lado de fora e 1 pixel `0xffffff` de brilho em cada ponta. Animar em 3 quadros (aparece, cheio, se desfaz em pixels alternados, como os quadros 5–6 do `boom`) em vez de escalar 1,5×.

### EFX-04: A faísca `spark` é um círculo borrado, usado em 51 lugares
- Gravidade: S3   Alcance: acertos, `sparks()`, `smokeBurst`, parry, poeira de mapa, forja da vila, nível acima, loja
- Textura: `spark` (`texturas/efeitos/spark.png`, 16×16). Vem de `BootScene.ts:767-772` (`fillCircle` com 31 níveis de alpha na borda).
- Fora do estilo: é um disco liso, sem forma de faísca. Quase sempre aparece em `setScale(0.3–0.6)` (5–9 px na tela), uma bolinha macia fora da grade de pixel.
- Proposta: `Px(7,7)` em escala 2: estrela de 4 pontas (cruz de 1 px com centro 3×3), centro `0xffffff`, pontas `0xd0d0d0` (cinza, para o tint funcionar), sem contorno (faísca pequena no Tiny Swords não tem). Gerar também `spark_lg` (`Px(11,11)`, contorno `0x1d1a2b`) para os usos em escala ≥ 0,8. Trocar os `setScale` fracionários por escala 1.

### EFX-05: O brilho `aura` (e o `secret_orb`) são degradês radiais lisos
- Gravidade: S3   Alcance: 26 usos: brilho de projéteis do jogador (`GameScene.ts:1861`), itens (`:1609`, `:2731`), aura do herói no mapa (`MapScene.ts:150`), loja (`ShopScene.ts:106,114`), menu, invocações
- Texturas: `aura` (`texturas/cenario/aura.png`, `BootScene.ts:476-486`) e `secret_orb` (`src/game/secretfx.ts:55-60`, círculos antisserrilhados com alpha).
- Fora do estilo: são os "degradês lisos" proibidos pelo estilo. Em ADD eles viram uma névoa sem borda.
- Proposta: fazer como o `light_px` (`src/ui/pixelart.ts:832-841`), que já usa anéis de alpha em degrau, só que na grade de pixel. `Px(36,36)` em escala 3 com 4 anéis concêntricos de alpha 0,2 / 0,4 / 0,7 / 1,0 (branco, para tingir) e borda em escada. No `secret_orb`: núcleo `0xffffff` 3×3, anel `0xfff3b0`, anel `0xffd36b` a 50% e 4 pixels de cintilação nas diagonais.

### EFX-06: A estrela de tontura (`star`) é chapada, sem contorno e antisserrilhada
- Gravidade: S3   Alcance: lutador tonto (`src/game/Fighter.ts:383`) e quebra-cabeça (`src/game/puzzle.ts:546`)
- Textura: `star` (`texturas/efeitos/star.png`, 16×16). Vem de `BootScene.ts:450-458` (`fillPoints`, um tom só, tingido de `0xffe066`).
- Proposta: desenhar com cor e tirar o `setTint`. `Px(9,9)` em escala 2: corpo `0xffe066`, luz `0xfff7dc` na ponta de cima e à esquerda, sombra `0xd8a530` embaixo à direita, contorno `0x1d1a2b`. É a mesma paleta da coroa da Rainha (`pixelart.ts:1015-1023`), já aprovada.

### EFX-07: Os projéteis dos lagartos perdem o contorno na borda do quadro
- Gravidade: S3   Alcance: cuspes do Lagarto de Magma e do Venenoso
- Texturas: `fire_ball` (`texturas/cenario/fire_ball.png`) e `poison_ball` (`poison_ball.png`), em `src/game/variants.ts:285-299`.
- Fora do estilo: a cauda da bola de fogo começa em x=0 (`fire.rect(1,4…)` + `fire.set(0,5…)`) e a ponta da gota começa em y=0 (`poison.rect(4,0,2,3…)`). Nesses pontos o `outline()` não tem onde desenhar, e o projétil fica com um lado sem contorno. O efeito aparece na ampliação.
- Proposta: abrir 1 px de margem: `new Px(14,12)` para o fogo, com tudo deslocado +1 em x e y, e `new Px(12,12)` para o veneno, deslocado +1 em y. Aproveitar para dar à cauda do fogo 2 tons (`0xd84a2a` na ponta, `0xff9a3a` perto da bola), como no `fireball` do voo.

### EFX-08: Escalas de pixel misturadas entre projéteis e escalas fracionárias
- Gravidade: S3   Alcance: lutas com projétil e o voo
- Onde: escala 2 em `water_ball`, `fire_ball`, `poison_ball`, `bomb`, `net_ball` (`variants.ts:283-318`) e no `sonic_wave` e `stinger` do jogador (`shmup.ts:55,62`). Escala 3 em `orb`, `web_ball`, `boom` (`pixelart.ts:990-1010`), `meteor` (`fieldart.ts:54`), `cannonball` (`seaart.ts:53`) e nos tiros inimigos do voo (`shmup.ts:76,87,94`). Ainda há `setScale` fracionário por cima: orbe do Xamã 1,1 (`shamanboss.ts:150`), meteoro 1,2 (`:213`), teia "PRESO!" 2,2/1,6 (`GameScene.ts:3724`) e onda sônica crescendo de 0,6 a 1,3 (`shmup.ts:550-551`).
- Fora do estilo: no voo, o tiro do jogador tem pixels de 2 px (1,2–2,6 px com o tween) e o inimigo tem pixels de 3 px, lado a lado. O estilo pede escala de pixel constante.
- Proposta: padronizar os projéteis em escala 3 (a maioria já usa). Onde o objeto precisa ser maior, desenhar o `Px` maior, não usar `setScale`. Para a onda sônica crescer, fazer 3 quadros (`Px` 9×22, 11×26, 13×30) em vez de um tween de escala.

### EFX-09: Anéis, raios e bolhas vetoriais (Graphics/shape) sem grade de pixel
- Gravidade: S3   Alcance: muitos efeitos de impacto e de poder
- Onde: anel no chão do `smokeBurst` (`GameScene.ts:4662`), anéis e gotas de água (`:2149`, `:2154`, `:2361`, `:2369`), bolhas (`:2167`), raio do Xamã (`:3013-3014`), relâmpago (`:3208-3209`), anéis de transformação (`:3163`, `:3818`). No voo: anéis do grito (`shmup.ts:580-581`), bolha do escudo (`:611`) e medidor do grito, o círculo amarelo de `plane/c5.jpg` e `stormflight/c5.jpg` (`:619-620`).
- Fora do estilo: são traços de 2–7 px antisserrilhados e lisos. O círculo amarelo de 172 px em volta da montaria é a forma mais "vetorial" da tela, ao lado de personagens todos em pixel.
- Proposta: pré-renderizar texturas em pixel e só mover ou trocar o quadro: `ring_px` (`Px` elipse 20×6, escala 3, borda `0xffffff` com sombra `0xb0b0b0` embaixo, tingível) e `ring_big_px` (círculo 30×30). O escudo do morcego vira `Px` disco de borda dupla `0xbfe9ff`/`0x7fb8ff`, com arco de brilho `0xffffff` em cima à esquerda e contorno `0x1d1a2b`, alpha 0,6. O medidor do grito vira 12 segmentos em pixel que acendem, em vez de um arco contínuo. Raio e relâmpago: `Px` de segmentos de 3 px em zigue-zague, com núcleo `0xf3e6ff` e borda `0xb46bff`.

### EFX-10: A bolha d'água (`bubble`) é um anel liso que vira borrão no tamanho de uso
- Gravidade: S3   Alcance: lutador nadando (`GameScene.ts:2653`)
- Textura: `bubble` (`texturas/efeitos/bubble.png`, 128×128). Vem de `BootScene.ts:641-667` (degradê radial e três `arc().stroke()`).
- Fora do estilo: desenhada com 128 px e usada em `scale 0.12→0.04` (5–15 px). Na tela vira um pontinho borrado.
- Proposta: `Px(6,6)` em escala 2: anel `0xd8f4ff`, 1 pixel `0xffffff` em cima à esquerda e miolo `0x7fd8ff` com alpha 0,35. Usar escala 1 e variar o tamanho com 2 variantes (`bubble_s` 4×4).

### EFX-11: A bola de teia (`web_ball`) parece uma bola de neve com uma cruz, não teia
- Gravidade: S3   Alcance: cuspe da Rainha-Aranha e "PRESO!" (`GameScene.ts:3724`, em escala 2,2)
- Textura: `web_ball` (`texturas/cenario/web_ball.png`). Vem de `src/ui/pixelart.ts:1001-1010`.
- Fora do estilo: tem tons e contorno, mas a silhueta é um disco branco cheio com uma cruz cinza e uma diagonal, e lembra bola de vôlei. Ampliada 2,2× para prender o jogador, vira um disco branco que cobre o personagem.
- Proposta: miolo vazio, 8 raios de 1 px `0xeef6f8` e 2 anéis concêntricos (r 6 e r 3) `0xb9c6cc`, contorno `0x1d1a2b` só nos fios, igual ao `web_item` (`BootScene.ts:678-686`). Para o "PRESO!", fazer `web_ball_lg` (`Px(30,30)`, escala 3) em vez de `setScale(2.2)`.

### EFX-12: Folha e rajada de vento lisas e chapadas
- Gravidade: S4   Alcance: golpe na grama (`GameScene.ts:1372`), vento das fases (`src/game/level.ts:4123`, `:4204`), rajadas (`GameScene.ts:3547`, `MapScene.ts:408`)
- Texturas: `leaf` (elipse branca antisserrilhada de 10×6, `BootScene.ts:396-397`) e `streak` (degradê linear de 90×3, `:385-393`).
- Proposta: `leaf` com `Px(5,3)` em escala 2, 2 tons (`0x7ccf4f` e `0x3f9a46`, da crista do lagarto) e 1 pixel de nervura `0xd8f08a`. `streak` com 3 segmentos de alpha 0,3 / 0,6 / 0,95 e pixel 2×2 (como as `waves`, `BootScene.ts:412-418`).

### EFX-13: A fumaça do vulcão no mapa (`vsmoke_*`) lê como pedra
- Gravidade: S4   Alcance: mapa do mundo, trilha roxa (`MapScene.ts:366`)
- Texturas: `vsmoke_0/1/2` (`texturas/cenario/vsmoke_*.png`). Vêm de `src/ui/pixelart.ts:412-432`.
- Fora do estilo: cinza-rosado `0x8a7880` com sombra forte `0x5e4c56` e contorno escuro `0x2e2028`. Sozinha, a nuvem parece uma rocha (compare com `rock1`). No mapa o alpha 0,35 disfarça.
- Proposta: clarear a fumaça (corpo `0xc9c1c4`, luz `0xece6e4`, sombra `0x9a8e94`) e trocar o contorno pela sombra (sem `outline`), como o `dust`/`fx_dust1` originais, que não têm contorno preto.

### EFX-14: A textura `boom` não é usada, e os quadros finais dela são anéis finos
- Gravidade: S4   Alcance: nenhum (código morto)
- Textura: `boom` (`texturas/cenario/boom.png`, 6 quadros). Vem de `src/ui/pixelart.ts:963-991`. Nenhum `play('boom')` ou `sprite(…,'boom')` no `src/`, e as explosões usam `fx_boom1/2` originais.
- Proposta: remover `boom` e a animação dela, ou, se for usada no futuro, trocar os quadros 5–6 (anel de 1 px pontilhado) por uma nuvem cheia em 2 tons que se desfaz em xadrez. Recomendo remover e usar sempre `fx_boom1`.

### EFX-15: Confete chapado
- Gravidade: S4   Alcance: vitória (`UIScene.ts:1125`)
- Textura: `confetti` (retângulo branco 10×6, `BootScene.ts:488-494`).
- Proposta: `Px(4,3)` em escala 2 com 1 linha mais escura (`0xb0b0b0`, tingível) embaixo, para o confete girar com "frente e verso".

---

## O que está bom (não mudar)
- **Folhas originais do Particle FX** (`fx_dust1/2`, `fx_boom1/2`, `fx_fire*`, `fx_splash`) usadas por `playFx` (`src/game/fx.ts`). As explosões do voo (`shmup.ts:650`, `:672`) já usam `fx_boom1/2` e combinam perfeitamente. Usar essas folhas, com tint, é o caminho para os achados de fumaça (EFX-01, EFX-13).
- **Tiros inimigos do voo** como desenho: cometa com cauda, gota de mel com fio, orbe com anel, 3 tons, contorno `0x1d1a2b` e 2 quadros (`shmup.ts:64-95`). Só falta o anel de leitura (EFX-02).
- **Projéteis em `Px`** com luz em cima à esquerda e contorno de tinta: `orb`, `water_ball`, `cannonball`, `bomb`, `meteor` e o `net_ball` (trama legível).
- **`light_px`** (`pixelart.ts:832-841`): luz em anéis de alpha em degrau, o modelo certo para todos os brilhos (EFX-05).
- **Quadros 1–4 do `boom`** e o **`gift_ring`**: degraus limpos, paleta quente e contorno. Servem de referência para novos efeitos de impacto.
- **`honey_item`**: favo com contorno grosso de tinta e 2 tons, legível e no estilo.
