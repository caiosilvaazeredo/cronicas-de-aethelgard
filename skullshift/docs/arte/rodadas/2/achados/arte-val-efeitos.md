# Validação de arte: efeitos (rodada 2)

Validador: `arte-val-efeitos`. Escopo: efeitos **criados em código**, agora também os do modo coop (osso-balão, passe de
forma, elo, avisos e meia-lua do troll). As folhas originais do Particle FX / Tiny Swords (`fx_dust*`, `fx_boom*`,
`fx_fire*`, `fx_splash`, `dust`, `splash`, `transform`, `bone`, `harpoon`) ficaram de fora.

Evidência: `validacao/arte/rodada-2/pranchas/efeitos-1.png`, ampliações de `texturas/{efeitos,cenario,mundos}/*.png`
(contagem de cores, níveis de alpha e tamanho do pixel feita no PNG), `referencias.png`, as capturas do coop
`validacao/coop/v1/{11-balao-reanimar,14-passe-pego,coop_boss-luta-2}.png` e
`validacao/coop/v1/volta2/{coop_boss-arena,coop_boss-barra-meialua}.png`, e
`validacao/arte/rodada-1-depois/fases/capturas/*`. As capturas de `validacao/qualidade/rodada-2/fases/` são de
24/12, **antes** das correções da rodada 1 (25/12). Por isso usei as de `rodada-1-depois` para o jogo solo.

Observações sobre as fontes: `docs/arte/rodadas/1/RELATORIO.md` não existe. Usei o backlog de
`docs/arte/rodadas/1/PRIORIDADES.md` e o `VERIFICACAO.md`. As texturas do coop (`src/game/coopart.ts`, `COOP_TEXTURES`)
**não estão no `catalogo.json`** da rodada 2 (o catálogo é feito fora do coop). Avaliei essas texturas pelo código e
pelas capturas.

## O que a rodada 1 já resolveu (não repito)
- EFX-01 `puff`: pixel 3×, 3 tons, 2 níveis de alpha. A tinta agora entra (`mixColor`, `GameScene.ts:4998`), atrás dos lutadores e rala. Resolvido, inclusive o item "tint do puff" do backlog.
- EFX-02 tiros inimigos do voo: miolo `0xfff2a0` e halo duplo `0x1d1a2b` (`shmup.ts:64-100`, rodada de qualidade). Resolvido.
- EFX-03 `guard_arc`: degraus de pixel 3×, 3 cinzas e contorno (`BootScene.ts:630-654`). A textura está resolvida. Os usos continuam com problema (achados 2 e 12).
- EFX-04 `spark`: cruz de pixel 2×. EFX-05 `aura`/`secret_orb`: anéis sólidos 3× (5 níveis de alpha). EFX-06 `star`: 2×, contorno e 3 tons. EFX-10 `bubble`: pixel 8×, que no uso a 0,12 dá cerca de 1 px. Todos resolvidos.
- O backlog "`guard_arc` branco no `coopboss`" foi resolvido: agora nasce escondido e já tingido (`coopboss.ts:454`).

Continuam abertos: EFX-07, 08, 09, 11, 12, 13, 14 e 15 (entram abaixo, reagrupados).

---

### EFX2-01: O osso-balão do coop não usa a própria arte; aparece um esqueleto tingido em meia escala com dois aros vetoriais
- Gravidade: **S2**   Alcance: todo coop, sempre que alguém cai (mecânica central: reanimar). Captura: `coop/v1/11-balao-reanimar.png`, `coop_boss-luta-2.png`
- Textura que deveria aparecer: `coop_balloon_p1`/`coop_balloon_p2` (36×58, pixel 1×, caveira nos tons do `skull`, laço na cor do jogador, fio, `coop_balloon_pop` com 3 quadros), em `src/game/coopart.ts:204-261`. A arte está boa e combina com o estilo.
- Defeito: `makeCoopFx` procura `coop_balloon_${owner}`, com `owner` igual a 0 ou 1, e `coop_balloon` (`src/game/coopscene.ts:855`). Nenhuma das duas chaves existe, então cai no `skull_idle`: o quadro 0 do esqueleto inteiro, `setScale(0.5)` (pixel de meio tamanho), `setTint` azul/vermelho e alpha 0,85 (`:856`). Lê como um fantasminha borrado, não como balão de osso. O fio é uma linha vetorial `lineStyle(2)` (`:861`). Há ainda **dois cronômetros sobrepostos**: o aro do `makeCoopFx` (branco/vermelho, `:862-865`) e o da HUD (cor do dono + amarelo, `src/ui/coophud.ts:227-231`), os dois em `arc().strokePath()` antisserrilhado. Na captura aparecem três anéis concêntricos em volta de um sprite de 2 cm. O `coop_balloon_pop` nunca é tocado (`balloonEnd` só destrói, `:867`).
- Proposta: em `coopscene.ts:855` usar `` `coop_balloon_p${owner + 1}` ``, em escala 1 (a arte já está na grade 1× dos sprites), origem (0,5, 0,3), sem tint e sem alpha. Tirar o `line` (a textura já tem o fio). No `balloonEnd(owner, 'pop')`, tocar `coop_balloon_pop`. Deixar **um** cronômetro só, o da HUD, e passar esse cronômetro para pixel: 12 gomos `Px(4,4)` em volta do balão (aceso = cor do dono, `0x2f86e0`/`0xe5463a` com luz `0x6fb4ff`/`0xff8a6e`, apagado = `0x10223a`, contorno `0x1d1a2b`). O reanimar acende os mesmos gomos em `0xffe066`/`0xfff7dc`. Os últimos 2 s piscam por gomo, não por alpha.

### EFX2-02: A meia-lua do troll é esticada 1,6×1,4, cobre o jogador-alvo e fica com pixel desigual
- Gravidade: **S2**   Alcance: toda a luta do Troll do Vau (chefe do coop). Captura: `coop/v1/coop_boss-luta-2.png` (cobre o P2 inteiro), `volta2/coop_boss-arena.png`
- Textura: `guard_arc` (`texturas/efeitos/guard_arc.png`, 72×140, pixel 3×). Uso em `src/game/coopboss.ts:454` e `:503-508`.
- Defeito: `setScale(1.6, 1.4)` transforma o pixel de 3 px em 4,8×4,2. A escada do arco fica irregular e mais grossa que a do troll ao lado. Com `setTint(0xe5463a)` e alpha 0,75 sobre o cinza, o resultado é um vermelho-tijolo turvo. A profundidade é 11, acima dos lutadores (`DEPTH.fighters` = 10). Quando o troll encosta no alvo, a faixa vermelha de ~200 px tapa o jogador que ela indica. É o pior caso de leitura do coop.
- Proposta: gerar uma `guard_arc_troll` própria em pixel 3× no tamanho final (`Px(38,66)`, 114×198, mesmo traço de 3 px do `makeGuardArc`) e usá-la em escala 1. Melhor ainda, gerar duas versões já coloridas, `guard_arc_p1` (tons `0x6fb4ff/0x2f86e0/0x1f4f99`) e `guard_arc_p2` (`0xff8a6e/0xe5463a/0x8f2430`), com contorno `0x1d1a2b`, sem tint e sem alpha, e trocar de textura conforme `b.target`. Profundidade `DEPTH.fighters - 0.5`: na frente do troll, atrás dos jogadores.

### EFX2-03: O osso do passe de forma não usa `coop_formbone`, gira em ângulo livre e não tem rastro
- Gravidade: **S3**   Alcance: cada passe do coop (a mecânica que define o modo)
- Textura que deveria aparecer: `coop_formbone` (32×16, 1×, osso nos tons do `skull`) e `coop_trail_p1/p2` (losangos 3 quadros), em `coopart.ts:301-327`.
- Defeito: `passStart` pede `coop_pass_bone` (`coopscene.ts:843`), que não existe, e cai no ícone do item da forma (`spear_item` e companhia: 64×64 feitos com `Graphics`/`fillTriangle`, fora da grade) ou no `bone` original. Depois gira 18° por quadro (`:846`). Pixel art girada em ângulo livre serrilha e "dança". O rastro na cor de quem lançou nunca é criado.
- Proposta: usar `tex('coop_formbone', 'bone')` em escala 1. Girar só em passos de 90° (`setAngle(Math.round(a/90)*90)`, a cada 3 quadros), ou pré-desenhar 4 quadros (0°, 45°, 90°, 135°) em `Px`. Soltar um `coop_trail_p${n}` a cada 3 quadros na posição antiga, tocando os 3 quadros (grande → ponto) a 18 fps. A cor de quem passou vem da textura, sem tint.

### EFX2-04: Avisos do troll são retângulos chapados translúcidos e a sombra da pedra é uma elipse lisa
- Gravidade: **S3**   Alcance: luta do troll (pancada, investida, pedra que cai)
- Onde: `coopboss.ts:516` (pancada: `fillRect` vermelho `0xff4a3a` com alpha 0,12→0,37), `:518` (investida: faixa laranja `0xffb03a` de 900×40 a 0,2) e `:551` (sombra: `add.ellipse` preta a 0,35).
- Defeito: são as únicas áreas de perigo do jogo desenhadas como retângulo de cor lisa, sem pixel, contorno ou textura. Sobre o capim, a faixa laranja de 900 px parece um erro de render, não um aviso. A elipse da sombra tem borda antisserrilhada.
- Proposta: aviso em pixel no chão. Textura `troll_warn` (`Px(16,6)`, 3×, ladrilhável): faixa de listras diagonais de 2 px `0xff4a3a`/`0x8f2430` com contorno `0x1d1a2b` em cima, em `tileSprite` com a largura da área. A força do aviso cresce trocando entre 3 quadros (listras ralas, médias, cheias), não por alpha contínuo. Para a investida, 3 setas de pixel `»` (`Px(7,7)`, `0xffb03a` com sombra `0xb06a1e`) piscando no chão, em vez da faixa. Sombra da pedra: `Px` elipse (14×4, 3×), corpo `0x000000` a alpha 0,35 por camada, borda em degrau, crescendo em 3 tamanhos. O balão `coop_target` (`coopart.ts:330-343`, já pronto e não usado) sobre a cabeça do alvo ajudaria mais que o texto "DE OLHO EM BOLOTA".

### EFX2-05: Anéis vetoriais seguem por toda parte: anel dos pés dos jogadores, anel da fumaça, escudo e medidor do voo (EFX-09)
- Gravidade: **S3**   Alcance: o anel dos pés aparece o tempo todo no coop e no versus (dois por tela). Os demais em cada fumaça e no voo.
- Onde: `src/game/Fighter.ts:1007` (`add.ellipse(58×16)`, traço de 3 px + preenchimento 0,22), `GameScene.ts:5028` (anel do `smokeBurst`, crescendo 0,4→2,4×), `:4881` (replay), `shmup.ts:614-615` (anéis do grito), `:645` (bolha do escudo, círculo de raio 74) e `:653-654` (medidor do grito, arco de raio 86).
- Defeito: traços antisserrilhados e lisos, sem grade de pixel, colados em personagens todos em pixel. O anel do pé é o vetor mais presente na tela do coop (`14-passe-pego.png`, `coop_boss-luta-2.png`).
- Proposta: como no rodada 1, pré-renderizar `ring_px` (`Px(20,6)`, 3×: borda `0xffffff`, sombra `0xb0b0b0` embaixo, miolo branco a 0,25, tingível) para os pés e o `smokeBurst`. Para crescer, usar 3 quadros (20×6, 26×8, 32×10), não `setScale`. Escudo do voo: `Px` disco de borda dupla `0xbfe9ff`/`0x7fb8ff`, brilho `0xffffff` em cima à esquerda, contorno `0x1d1a2b`. Medidor do grito: 12 gomos de pixel (o mesmo componente do EFX2-01).

### EFX2-06: Rajada de vento (`streak`) ainda é degradê linear e a folha (`leaf`) é uma elipse branca borrada (EFX-12)
- Gravidade: **S3**   Alcance: vento das fases (`level.ts:4127`, `:4194`, `:4208`), céu da luta do troll (`volta2/coop_boss-barra-meialua.png`: traços brancos lisos no céu), mapa (`MapScene.ts:408`), memórias (`MemoryScene.ts:411`, `:420`), príncipes (`princes.ts:413`) e golpe no capim (`GameScene.ts:1613`)
- Texturas: `streak` (90×3, 106 cores e 81 níveis de alpha, `BootScene.ts:385-393`, `createLinearGradient`) e `leaf` (10×6, 14 níveis de alpha, `BootScene.ts:396-397`, `fillEllipse`).
- Proposta: `streak` em `Px(30,1)` 3× com 3 segmentos de alpha em degrau (0,3 / 0,6 / 0,95) e ponta de 1 px `0xffffff`, como as `waves` (`BootScene.ts:403-418`). `leaf` em `Px(5,3)` 2×, 2 tons `0x7ccf4f`/`0x3f9a46` e nervura `0xd8f08a` (cor própria, sem tint), sem contorno (pequena demais).

### EFX2-07: A bola de teia (`web_ball`) ainda parece bola de vôlei e vira um disco branco no "PRESO!" (EFX-11)
- Gravidade: **S3**   Alcance: Rainha-Aranha, Xamã (`shamanboss.ts:189`) e fases de teia do coop (`coop_3`, Mata das Teias). O "PRESO NA TEIA!" usa `setScale(2.2)` (`GameScene.ts:4012`).
- Textura: `web_ball` (`texturas/cenario/web_ball.png`, 42×42), em `src/ui/pixelart.ts:1006-1014`: disco cheio `0xeef6f8` com cruz e diagonal.
- Proposta: miolo vazio, 8 raios de 1 px `0xeef6f8` e 2 anéis (r 6 e r 3) `0xb9c6cc`, contorno `0x1d1a2b` só nos fios, como o `web_px`/`web_item`. Para o "PRESO!", fazer `web_ball_lg` (`Px(30,30)`, 3×) em vez de 2,2×.

### EFX2-08: Cuspes dos lagartos sem contorno na borda e escalas de pixel misturadas (EFX-07 + EFX-08)
- Gravidade: **S3**   Alcance: Lagarto de Magma e Venenoso, Rei Lagarto (`kings.ts:251`, `:308`), coluna de fogo do Xamã, voo
- Texturas: `fire_ball` (24×20) e `poison_ball` (20×20) em `src/game/variants.ts:383-396`. A cauda nasce em x=0 (`fire.set(0,5…)`) e a ponta da gota em y=0 (`poison.rect(4,0…)`), então a ampliação mostra o lado esquerdo do fogo e o topo da gota sem contorno. Os dois estão em 2×. `orb`, `web_ball`, `meteor`, `cannonball` e os tiros inimigos do voo estão em 3×.
- Outras escalas quebradas: coluna do Xamã `setScale(1.6 - k*0.15)` (`shamanboss.ts:283`), `sonic_wave`/`stinger` do jogador em 2× (`shmup.ts:55`, `:62`) ao lado de inimigos em 3×.
- Proposta: `new Px(14,12)` e `new Px(12,12)`, com tudo deslocado em +1, e `toTexture(…, 3)`. Mantendo o tamanho de exibição, dá para desenhar em 8×7 e 7×7 em 3×. Cauda do fogo em 2 tons (`0xd84a2a` na ponta, `0xff9a3a` perto). Coluna do Xamã: 2 tamanhos pré-desenhados, não 5 escalas fracionárias. `sonic_wave` e `stinger` em 3× (`Px` com 2/3 do tamanho).

### EFX2-09: O elo (`coop_link`) e as outras peças prontas do coop não aparecem no jogo
- Gravidade: **S3**   Alcance: coop inteiro
- Texturas: `coop_link` (elo em 3 tons de ferro com brilho violeta, 2 quadros, `coopart.ts:263-299`), `coop_trail_p1/p2`, `coop_target`, `coop_vision`, `coop_mark_p1/p2`, `coop_balloon_pop`. `makeCoopArt` gera todas (`CoopScene.ts:191`), mas fora do `coopart.ts` nenhum arquivo usa essas chaves.
- Defeito: o objeto que dá nome ao modo ("O Elo Partido") nunca aparece. Os efeitos ficam nas sobras genéricas (EFX2-01, 03, 04).
- Proposta: ligar o que já existe. Para o elo: `sprite(…, 'coop_link').play('coop_link')` em escala 1 entre os dois jogadores quando reanimam (ou no pódio do fim de fase), com 4 `spark` tingidos `0xe8d0ff` no quadro do brilho. Os outros conforme EFX2-01, 03 e 04. Os marcadores `coop_mark_*` ficam para o validador de interface decidir.

### EFX2-10: O brilho `light_px` é um círculo antisserrilhado de canvas (224 níveis de alpha)
- Gravidade: S4   Alcance: lanterna da casa assombrada (`src/game/haunt.ts:161`, pincel que abre o escuro)
- Textura: `light_px` (`texturas/cenario/light_px.png`, 128×128), em `src/ui/pixelart.ts:836-845`: 4 `arc().fill()` com alpha em degrau, mas com a borda antisserrilhada em pixel 1×. A rodada 1 citou essa textura como modelo. Hoje o modelo certo é o `aura` (`BootScene.ts:500-507`, `pxLayers` 3×).
- Proposta: `pxLayers(scene, 'light_px', 128, 128, 4, …)` com 4 `Px(32,32).disc` de r 16/13/11/8 e os mesmos alphas. A borda da luz fica em degraus de 4 px, como a escuridão em pixel ao redor.

### EFX2-11: A fumaça do vulcão (`vsmoke_*`) ainda lê como pedra (EFX-13)
- Gravidade: S4   Alcance: mapa (`MapScene.ts:366`) e fases de vulcão (`level.ts:4074`, `:4097`)
- Texturas: `vsmoke_0/1/2`, em `src/ui/pixelart.ts:424-445`: corpo `0x8a7880`, sombra `0x5e4c56` e contorno `0x2e2028`. Lado a lado com `rock1` não dá para distinguir.
- Proposta: corpo `0xc9c1c4`, luz `0xece6e4`, sombra `0x9a8e94`, e **sem** `outline` (a fumaça do Particle FX não tem contorno escuro). A sombra fica só no degrau de baixo à direita.

### EFX2-12: Meia-lua do contra-ataque e faíscas em escala fracionária
- Gravidade: S4   Alcance: todo contra-ataque (`GameScene.ts:1429-1434`), quebra de guarda (`:1451`), `sparks()` e `smokeBurst` (26 usos de `spark`)
- Defeito: `setScale((head+34)/116)` e depois tween de ×1,5 deixam o pixel da `guard_arc` entre 2 e 4,5 px. O `spark` (2×) é usado em 0,45–0,5, ou seja, pixel de 0,9–1 px que some em borrão no WebGL com `pixelArt` desligado na escala.
- Proposta: meia-lua em 3 quadros (aparece, cheia, desfaz em xadrez como `boom` 5–6) em escala 1. Faísca em escala 1: usar `spark` 16×16 só onde ela deve ser grande e uma `spark_sm` (`Px(5,5)` 1×, cruz com centro `0xffffff` e pontas `0xd0d0d0`) para os usos em 0,3–0,6.

### EFX2-13: Confete chapado e `boom` morto (EFX-15, EFX-14)
- Gravidade: S4   Alcance: vitória (`UIScene.ts:1189`). `boom` sem uso.
- Texturas: `confetti` (10×6, **1 cor**, `BootScene.ts:509-515`) e `boom` (`pixelart.ts:994-995`, sem nenhum `play('boom')`/`sprite(…,'boom')`; `sfx('boom')` é som).
- Proposta: `confetti` em `Px(5,3)` 2× com a linha de baixo `0xb0b0b0` (tingível, frente e verso ao girar). Remover `boom` e a animação dela.

### EFX2-14: Poeira do coop e da esquiva em 1,2× (original em escala fracionária)
- Gravidade: S4   Alcance: troca de forma no passe (`coopscene.ts:872`) e esquiva (`Fighter.ts:573`)
- Defeito: o `dust` original do Particle FX em `setScale(1.2)` vira pixel de 1,2 px, com colunas desiguais ao lado do personagem em 1×.
- Proposta: escala 1 (ou 2, se precisar de volume). Para mais corpo, tocar 2 `dust` deslocados ±10 px.

---

## O que está bom (não mudar)
- **Correções da rodada 1**: `puff`, `guard_arc` (a textura), `spark`, `star`, `aura`, `secret_orb` e `bubble` agora estão na grade de pixel, com 2 a 5 níveis de alpha (por anel), contorno onde cabe e tingíveis. A fumaça do `smokeBurst` atrás dos lutadores, rala e puxada para a cor do efeito ficou certa.
- **Arte do `coopart.ts`**: `coop_balloon_p1/p2`, `coop_balloon_pop`, `coop_link`, `coop_formbone`, `coop_trail_*` e `coop_target` são pixel 1×, nos tons do `skull` original e das cores dos jogadores, com contorno `0x1d1a2b` e luz em cima à esquerda. É exatamente o estilo. O problema é só que não estão ligados (EFX2-01, 03, 09).
- **Tiros inimigos do voo** (`shmup.ts:64-100`): cometa, gota de mel e orbe com 3 tons, miolo claro e halo duplo de tinta. Legíveis no céu de brasa.
- **Projéteis em `Px` 3×**: `orb`, `water_ball`, `cannonball`, `bomb`, `meteor`, `net_ball` (trama legível) e `gift_ring` (o aro dourado do item escondido, visível em `14-passe-pego.png`).
- **`honey_item`** e as folhas originais do Particle FX (`fx_dust*`, `fx_boom*`) usadas por `playFx`.
