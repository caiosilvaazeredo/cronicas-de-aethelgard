# Validação de arte: efeitos (rodada 3)

Validador: `arte-val-efeitos`. Escopo: efeitos **criados em código**. Ficam de fora as folhas originais do Particle FX /
Tiny Swords (`dust`, `fx_dust*`, `fx_boom*`, `splash`, `bone`, `harpoon`...), exceto quando o código as usa em escala
fracionária.

Evidência: `validacao/arte/rodada-3/` (catálogo do HEAD 0091dcb, 28/12, `erros: []`), `pranchas/efeitos-1.png`,
ampliações de `texturas/{efeitos,cenario}/*.png` (contagem de cores e de níveis de alpha feita no PNG), `referencias.png`
e as capturas `validacao/qualidade/rodada-3/fases/capturas/{queen,stormflight,lizardking,volcano}/*.jpg` (27/12).
**Não há captura do coop depois das correções.** As de `validacao/coop/v1/` são de antes. A parte do coop abaixo foi
conferida só no código e nas texturas. Peço capturas do coop na rodada 4: balão, passe, elo e avisos do troll.

## Backlog da rodada 2: o que já foi resolvido (não repito)
- **EFX2-01 osso-balão**: usa `coop_balloon_p${owner+1}` em escala 1, sem tint e sem alpha, com origem (0,5, 0,3). O estouro toca `coop_balloon_pop`. O cronômetro ficou só na HUD (`coopscene.ts:1042-1056`). Resolvido.
- **EFX2-02 meia-lua do troll**: `guard_arc_p1/p2` (72×198, já coloridas) em escala 1, na profundidade `fighters - 0.5`, com troca de textura conforme o alvo (`coopboss.ts:482-483`, `:551`). Resolvido.
- **EFX2-03 passe**: `coop_formbone` em escala 1, giro em passos de 90° a cada 3 quadros e rastro `coop_trail_p*` (`coopscene.ts:1019-1035`). Resolvido.
- **EFX2-04 avisos e sombra do troll**: `troll_warn` (4 cores, 2 níveis de alpha, 3 quadros), `troll_arrow` e `troll_shadow` em 3×, com `tileSprite` e 2 camadas a 0,35 (`coopboss.ts:485-491`, `:636-643`). Os `fillRect`/`ellipse` antigos só ficam como reserva, se a textura faltar. Resolvido, inclusive o item "sombra da pedra" do backlog.
- **EFX2-09 elo**: `coop_link` aparece na reanimação (`coopscene.ts:859`, `:1058-1064`). `coop_target` aparece sobre o alvo do troll. Resolvido.
- **EFX2-14 (parte do coop)**: a poeira do passe está em escala 1 (`coopscene.ts:1067`). A esquiva continua aberta (EFX3-07).
- **Backlog "tint na teia do teto"**: a teia não tem mais tint (`GameScene.ts:2892`).

Continuam abertos: EFX2-05, 06, 07, 08, 10, 11, 12, 13 e o resto do 14. Entram abaixo, em ordem do que mais se vê no jogo.

---

### EFX3-01: Anel vetorial nos pés de cada jogador e anéis lisos do `smokeBurst` (era EFX2-05)
- Gravidade: **S3**   Alcance: o tempo todo, em todas as fases (solo, versus e coop). Captura: em `lizardking/c2.jpg`, `volcano/c3.jpg` e `queen/c2.jpg` há uma elipse azul lisa sob o P1.
- Onde: `src/game/Fighter.ts:1007` e `src/scenes/GameScene.ts:5010` (`add.ellipse(58×16)`, traço de 3 px, preenchimento 0,22). Também `GameScene.ts:5157` (anel do `smokeBurst`, tween de 0,4 a 2,4×), `:3582` (anel roxo de 5 px), `:4238` (anel de 6 px), `:2533` e `:2745` (ondas na água, também com `setScale(0.3)`).
- Defeito: é o elemento vetorial mais presente na tela. A borda antisserrilhada e lisa fica colada em personagens em pixel. Ao crescer por `setScale`, a espessura do traço muda continuamente.
- Proposta: `ring_px` em `Px(20,6)`, 3× (60×18): borda `0xffffff`, linha de baixo `0xb0b0b0`, miolo branco com alpha 0,25, tingível com a cor do jogador (`0x2f86e0` / `0xe5463a`). Para o `smokeBurst` e as ondas, usar uma folha de 3 quadros (20×6, 26×8, 32×10 em 3×) em vez do tween de escala. As ondas da água podem reaproveitar as `waves` (`BootScene.ts:403-418`).

### EFX3-02: Escudo e medidor do grito no voo são círculos vetoriais grandes (era EFX2-05)
- Gravidade: **S3**   Alcance: todas as fases de voo. Captura: `stormflight/c2.jpg`, aro amarelo liso de cerca de 170 px em volta do morcego, com um disco azul translúcido.
- Onde: `src/game/shmup.ts:645` (escudo: `strokeCircle` de raio 74 e `fillCircle` com alpha), `:653-654` (medidor: `arc` de raio 86, traço de 6 e 4 px) e `:614-615` (anéis do grito).
- Defeito: é o maior objeto não-pixel da tela de voo e fica bem em cima do personagem.
- Proposta: medidor com 12 gomos `Px(4,4)` em 3× ao redor do morcego (aceso `0xffe066`, luz `0xfff7dc`, apagado `0x10223a`, contorno `0x1d1a2b`), o mesmo padrão dos gomos da HUD do coop (`coophud.ts:144-224`). Escudo: disco `Px` em 3× com borda dupla `0xbfe9ff`/`0x7fb8ff`, brilho `0xffffff` em cima à esquerda, contorno `0x1d1a2b` e miolo vazio. Anéis do grito: 3 quadros pré-desenhados.
- Observação para a equipe de qualidade: na mesma captura, um segundo esqueleto com a etiqueta "P1", aura e anel do pé aparece parado à direita, na nuvem, enquanto o P1 voa no morcego. Parece que os marcadores do lutador ficaram no lugar antigo. Vale conferir.

### EFX3-03: A `web_ball` continua parecendo bola de vôlei e é ampliada 2,2× no "PRESO NA TEIA!" (era EFX2-07)
- Gravidade: **S3**   Alcance: Rainha-Aranha (`boss.ts:890`), Xamã (`shamanboss.ts:189`), aranhas (`variants.ts:531`) e o efeito de prender (`GameScene.ts:4144`)
- Textura: `web_ball` (`texturas/cenario/web_ball.png`, 42×42, 3×), desenhada em `src/ui/pixelart.ts:1006-1014`: disco cheio `0xeef6f8` com uma cruz e uma diagonal `0xb9c6cc`.
- Defeito: a silhueta é de bola cheia, não de teia. No "PRESO" vira um disco branco de cerca de 92 px, com pixel de 6,6 px, e alpha 0,85 por cima do jogador.
- Proposta: miolo vazio, 8 raios de 1 px `0xeef6f8` e 2 anéis (r 6 e r 3) `0xb9c6cc`, contorno `0x1d1a2b` só nos fios, como o `web_px`. Para o "PRESO", gerar uma `web_ball_lg` em `Px(30,30)` 3× e usá-la em escala 1, sem alpha.

### EFX3-04: A rajada `streak` ainda é degradê de canvas e a `leaf` é uma elipse borrada (era EFX2-06)
- Gravidade: **S3**   Alcance: vento das fases (`level.ts:4200`, `:4133`, `:4214`), céu do voo (`stormflight/c2.jpg`: traços brancos lisos), mapa (`MapScene.ts:408`), memórias (`MemoryScene.ts:411`, `:420`), príncipes (`princes.ts:413`) e golpe no capim (`GameScene.ts:1733-1739`)
- Texturas: `streak` (90×3, **106 cores e 81 níveis de alpha**, `src/scenes/BootScene.ts:385-393`, `createLinearGradient`) e `leaf` (`texturas/efeitos/leaf.png`, 10×6, **14 níveis de alpha**, `BootScene.ts:396-397`, `fillEllipse`). Na prancha, a folha aparece como um retângulo branco borrado. Os usos ainda achatam o traço com `scaleX` 0,04–0,15.
- Proposta: `streak` em `Px(30,1)` 3×, com 3 segmentos de alpha em degrau (0,3 / 0,6 / 0,95) e ponta de 1 px `0xffffff`. Usar em escala 1 e variar o comprimento com 2 texturas (`streak` e `streak_sm`, `Px(14,1)`), não com `scaleX`. `leaf` em `Px(5,3)` 2×, com 2 tons `0x7ccf4f`/`0x3f9a46` e nervura `0xd8f08a`, sem tint.

### EFX3-05: Cuspes e tiros em 2× ao lado de projéteis em 3×, com a borda sem contorno (era EFX2-08)
- Gravidade: **S3**   Alcance: Lagarto de Magma e Venenoso, Rei Lagarto, coluna de fogo do Xamã e tiros do jogador no voo
- Texturas: `fire_ball` (24×20) e `poison_ball` (20×20) em `src/game/variants.ts:380-396`, ambas `toTexture(…, 2)`. `water_ball` também está em 2× (`:380`). A cauda do fogo nasce em x=0 (`fire.set(0,5…)`) e a ponta da gota em y=0 (`poison.rect(4,0…)`), então o `outline` não tem onde entrar: na ampliação, a ponta laranja da esquerda e a ponta verde de cima ficam sem tinta. `orb`, `meteor`, `net_ball` e `cannonball` estão em 3×.
- Outras escalas quebradas: a coluna do Xamã usa `setScale(1.6 - k*0.15)` (`shamanboss.ts:283`, 5 escalas fracionárias empilhadas). `sonic_wave` e `stinger` estão em 2× (`shmup.ts:55`, `:62`), e o tiro ainda leva `setScale(0.6)` (`:584`), ou seja, pixel de 1,2 px.
- Proposta: `new Px(14,12)` e `new Px(12,12)`, com o desenho deslocado em +1, ou redesenhar em 8×7 e 7×7 com `toTexture(…, 3)`. Cauda do fogo em 2 tons (`0xd84a2a` na ponta, `0xff9a3a` perto da bola). Coluna do Xamã: 2 tamanhos pré-desenhados. `sonic_wave`/`stinger` em 3× no tamanho final, usados em escala 1.

### EFX3-06: A fumaça do vulcão (`vsmoke_*`) ainda lê como pedra flutuando (era EFX2-11)
- Gravidade: **S3**, porque na captura ocupa o céu inteiro da fase. Alcance: fases de vulcão (`level.ts:4080`, `:4103`) e mapa (`MapScene.ts:366`). Captura: `volcano/c3.jpg`, duas colunas de "seixos" cinza-arroxeados com contorno escuro sobre as crateras.
- Texturas: `vsmoke_0/1/2` (`texturas/cenario/vsmoke_0.png`, 66×54, 3×), em `src/ui/pixelart.ts:424-445`: corpo `0x8a7880`, sombra `0x5e4c56`, contorno `0x2e2028`. É a mesma receita do `rock1`.
- Proposta: corpo `0xc9c1c4`, luz `0xece6e4`, sombra `0x9a8e94`, e **sem** `outline` (a fumaça do Particle FX não tem contorno). A sombra fica só no degrau de baixo à direita. Um recolor do `fx_dust` original em cinza também serviria.

### EFX3-07: Poeira original em escalas fracionárias na esquiva, no pulo duplo e nas quedas (resto do EFX2-14)
- Gravidade: S4   Alcance: toda esquiva e todo pulo duplo, em todas as fases
- Onde: `src/game/Fighter.ts:573` (`setScale(1.2)`, item do backlog ainda aberto) e `:628` (`0.8`). Em `GameScene.fx('dust', …)`, as escalas são 1,1 (`:958`, `:2120`), 1,3 (`:1145`), 1,4 (`:3692-3693`), 1,6 (`:2455`) e 0,8 (`:2297`).
- Defeito: o pixel do `dust` fica com 0,8 a 1,6 px, com colunas desiguais ao lado do personagem em 1×.
- Proposta: escala 1 sempre (ou 2, para o impacto grande de `:2455`). Para dar volume, tocar 2 `dust` deslocados ±10 px, como já se faz em `:3692-3693`.

### EFX3-08: Meia-lua do contra-ataque e faíscas em escalas fracionárias (era EFX2-12)
- Gravidade: S4   Alcance: todo contra-ataque (`GameScene.ts:1538-1544`), quebra de guarda (`:1561-1563`), `sparks()` (`:5163`) e cerca de 26 usos de `spark`
- Defeito: `setScale((head+34)/116)`, seguido de um tween de ×1,5 ou ×1,6, deixa o pixel da `guard_arc` (3×) entre 2 e 4,5 px. O `spark` (16×16, 2×) aparece em 0,15–0,6 (`GameScene.ts:1659`, `:3812`, `areatrigger.ts:146`, `field.ts:150`...), ou seja, pixel de menos de 1 px, que vira borrão.
- Proposta: meia-lua do contra-ataque em 3 quadros (aparece, cheia, desfaz em xadrez, como os quadros 5–6 do `boom`) em escala 1, já em dourado (`0xffe066`/`0xd9a520`/`0x8a5a12`, contorno `0x1d1a2b`), como as `guard_arc_p1/p2`. Criar uma `spark_sm` em `Px(5,5)` 1× (centro `0xffffff`, pontas `0xd0d0d0`) para os usos abaixo de 0,6.

### EFX3-09: O brilho `light_px` é um canvas antisserrilhado com 224 níveis de alpha (era EFX2-10)
- Gravidade: S4   Alcance: lanterna da casa assombrada (`haunt.ts:161`)
- Textura: `light_px` (`texturas/cenario/light_px.png`, 128×128), em `src/ui/pixelart.ts:836-845`: 4 `arc().fill()` com a borda em pixel 1×.
- Proposta: `pxLayers(scene, 'light_px', 128, 128, 4, …)` com 4 `Px(32,32).disc` de raio 16/13/11/8 e os mesmos alphas, igual ao `aura` (`BootScene.ts:500-507`, 5 níveis de alpha).

### EFX3-10: Confete chapado em 1 cor e `boom` ainda sem uso (era EFX2-13)
- Gravidade: S4   Alcance: tela de vitória (`UIScene.ts:1200`)
- Textura: `confetti` (`texturas/efeitos/confetti.png`, 10×6, **1 cor e 1 nível de alpha**, `BootScene.ts:509-515`, `fillRect` branco). `boom` (`pixelart.ts:994-995`) continua sem nenhum `sprite(…,'boom')` ou `play('boom')`. O `'boom'` do coop é nome de som.
- Proposta: `confetti` em `Px(5,3)` 2×, com a linha de baixo `0xb0b0b0` (frente e verso ao girar, tingível). Ligar o `boom` na explosão da bomba e da dinamite, em escala 1, ou remover a textura e a animação.

---

## O que está bom (não mudar)
- **Coop ligado à própria arte**: osso-balão, estouro, osso do passe com giro em 90° e rastro, elo, `coop_target`, meia-lua por jogador e os avisos `troll_warn`/`troll_arrow`/`troll_shadow`. Tudo está em escala 1, sem tint, com contorno `0x1d1a2b`, 2–4 tons e 2 níveis de alpha. É o padrão a copiar no resto do jogo.
- **Prancha de efeitos**: `coop_balloon_p1/p2`, `coop_formbone`, `coop_link`, `coop_target`, `coop_trail_p*`, `guard_arc_p1/p2`, `honey_item`, `star` e `puff` combinam com o Tiny Swords: volume arredondado, luz em cima à esquerda e tinta escura.
- **Projéteis em `Px` 3×**: `orb`, `meteor`, `net_ball`, `cannonball` e `gift_ring`, além dos tiros inimigos do voo (`shmup.ts:64-100`) com miolo claro e halo duplo de tinta.
- **Correções das rodadas anteriores** que se mantêm: `puff` tingido atrás dos lutadores, `aura`/`secret_orb` em anéis de 3×, `bubble` em 8× usada a 0,12, e a teia do teto sem tint.
