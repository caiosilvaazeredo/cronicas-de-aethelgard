# Arte · Personagens · Rodada 3 (arte-val-personagens)

Escopo: personagens e criaturas feitos em código (recolores, elites, acessórios, reis, chefes, aliados da luta final,
agachados, nado, retratos, peles do coop Pico/Bolota e o Troll do Vau). Os sprites originais do Tiny Swords ficaram de
fora.

Evidência: `validacao/arte/rodada-3/` (HEAD `0091dcb`: 65 texturas de personagens em `texturas/personagens/`, pranchas
`personagens-1.png` e `personagens-2.png`, `referencias.png`). Abri os quadros 0 de cada folha em zoom de 3× a 4× para
conferir contorno e tons. Para ver a arte no jogo usei `validacao/qualidade/rodada-3/fases/capturas/` (gnollking,
finale, sharkking) e as capturas do coop v1.2 em `validacao/coop/v1/volta3/` (28/12: `coop2-c2-lagarto.png`,
`coop2-c2-passe-no-ar.png`, `chefe-normal-forte-aviso-mais-N.png`). A rodada 4 ainda está sendo coletada e não entrou.

**Backlog da rodada 2 (`docs/arte/rodadas/2/RELATORIO.md`, "Backlog para a rodada 3"), o que é de personagens:**
- Etiquetas P1/P2 com `coop_mark_p{n}` (`Fighter.ts`): **ainda vale** (achado 1).
- Capacete do Brutamontes: **ainda vale** (achado 3).
- Troll em escala 1: **ainda vale** (achado 5).

**Corrigido desde a rodada 2 (conferi no código e nas texturas, não repito):** recolores escuros de Aranha-Rainha, Rei
Morcego, Rei Tubarão e Rei da Tocha (R2-03). A pele do Pico e da Bolota agora chega à fase (`coopscene.ts:357-361`). A
arte do coop está ligada: `coop_balloon_p*` em escala 1, `coop_formbone`, `coop_lives`, `coop_mark_p*` no HUD,
`coop_target` e `coop_vision`. A dupla usa escala inteira na tela da dupla, no mapa, no final e nas falas
(`CoopScene.ts:371`, `:452`, `:622`, `:752`). A meia-lua do troll é `guard_arc_p1/p2` em pixel, sem esticar.

---

## 1. Etiqueta "P1/P2" e anel dos pés ainda em vetor liso em toda partida a dois · S3
- **Fora do estilo:** anti-serrilhado e cantos redondos lisos. Sobre a cabeça vai um `fillRoundedRect` com triângulo e
  texto. Nos pés vai uma `ellipse` com traço de 3 px. Enquanto isso, o HUD do coop já usa `coop_mark_p1/p2` em pixel, e
  as duas versões aparecem juntas na mesma tela.
- **No jogo:** coop inteiro, história a dois e luta final (`coop2-c2-lagarto.png`: "P1" e "P2" sobre Pico e Bolota;
  `gnollking/c2.jpg`, `finale/c1.jpg`).
- **Código:** `src/game/Fighter.ts:1003-1019` (`buildMarkers`).
- **Correção:** trocar o container por `scene.add.image(0, 0, 'coop_mark_p' + n)` em escala 1, chamando
  `makeCoopArt(scene)` se a textura não existir (como já faz `coophud.ts:272`). Trocar a elipse por um `Px` de 58×16 com
  anel de 2 px em 2 tons de `PLAYER_TONES[n-1]` (`coopart.ts:42-45`), contorno `0x1d1a2b` de 1 px e miolo com alfa 0,22.

## 2. Retrato da Bolota no HUD com o gorro laranja do gnomo original · S3 (novo)
- **Fora do estilo:** paleta e leitura. Na fase, a Bolota tem gorro vermelho (`bolota_*`), e o nome e o disco do HUD
  também são vermelhos. O retrato, porém, é o `gnome_avatar` original de gorro laranja `ef6735`. É o único elemento da
  dupla que não segue a cor do jogador, e fica visível o tempo todo.
- **No jogo:** canto inferior direito em todas as fases do coop (`coop2-c2-passe-no-ar.png`, `chefe-*-*.png`).
- **Código:** `src/game/Hud.ts:69-70` (`${p.char}_avatar`) e `:170-171` (troca de forma).
- **Correção:** em `makeCoopSkins` (`coopart.ts:85`), gerar `bolota_avatar` com
  `recolorSheet(scene, 'gnome_avatar', 'bolota_avatar', 256, 256, BOLOTA_PALETTE)` e `pico_avatar` com `PICO_PALETTE` a
  partir de `goblin_avatar`. No coop, o Hud usa `${base}_avatar` quando o jogador está na forma-base. A placa dourada e o
  contorno do original ficam intactos.

## 3. Acessórios das elites soltos num deslocamento fixo (chifres no focinho do Brutamontes) · S2
- **Fora do estilo:** leitura e silhueta. Nada mudou desde a rodada 2. `gnoll.horns` continua em `[8, 62]` e
  `updateAccessories` só reposiciona a imagem pelos pés do personagem. O capacete não acompanha o balanço do idle nem o
  ataque, e cai sobre o focinho do Brutamontes. A boia do gnoll e o chapéu do capitão também ficam parados.
- **No jogo:** Pradaria (Gnoll Brutamontes), Convés (Capitão Goblin), Caverna Submarina (Tubarão Couraçado).
- **Código:** `src/game/variants.ts:205-213` (`accessoryOffset`), `src/scenes/GameScene.ts:4416-4428`.
- **Correção:** carimbar o acessório em cada quadro da folha da variante, em `variantTextures`, depois do recolor. A
  âncora é a linha opaca mais alta perto do centro do quadro, mais o deslocamento. Depois disso, apagar
  `updateAccessories`. Paliativo para esta rodada: `gnoll.horns → [-4, 84]` e esconder os acessórios nos quadros de
  `attack`.

## 4. Elites ampliadas em fator quebrado (1,15 a 1,4) · S3
- **Fora do estilo:** escala de pixel. No mesmo quadro aparecem pixels de 1 e 2 px, e o contorno tem espessura
  irregular. São 14 variantes com `scale` não inteiro.
- **Código:** `src/game/variants.ts:145-187` (campo `scale`), `:485` (`shrinkSheet`), `src/game/sheets.ts:54`.
- **Correção:** como na rodada 2. Marcar a elite pela paleta, pelo acessório e por um segundo contorno de 1 px na cor de
  destaque da área, sem ampliar (`scale: 1`). Se o tamanho maior for regra de jogo, usar Scale2x a 2× e recortar.

## 5. Troll do Vau reamostrado duas vezes (0,62 × 1,25), ao lado do arco em 3× · S3
- **Fora do estilo:** escala de pixel e contorno. O troll é encolhido para 0,62 ao carregar e exibido a 1,25 no coop.
  O resultado é 0,775, com o contorno falhado e em degraus irregulares. A nova meia-lua `guard_arc_p*` (`Px(24,66)` em
  3×) está boa, mas tem pixel de 3 px na frente de um troll com pixel de 0,78 px. O Minotauro (`MINO_SCALE`) tem as
  mesmas falhas na pelagem e no focinho (`minotaur_idle.png`).
- **No jogo:** chefe do coop (`chefe-normal-forte-aviso-mais-N.png`), Forja Vulcânica.
- **Código:** `src/game/characters.ts:473` (`TROLL_SCALE = 0.62`), `src/game/lazytex.ts:42`,
  `src/game/coopboss.ts:477` (`setScale(1.25)`), `src/game/coopart.ts:466-475`.
- **Correção:** no coop, usar a folha original do troll em `setScale(1)` e ajustar a caixa `TROLL`. O troll fica 29%
  maior que o original reduzido, o que combina com chefe. A meia-lua passa para `Px(72,198)` em 1×, com faixa de 4 px
  (luz, 2 de base, sombra) e contorno de 2 px, para ficar com o mesmo pixel do troll.

## 6. Luta final: aliados e chefe com pixels de tamanhos diferentes · S3
- **Fora do estilo:** escala de pixel. Os aliados vão de 1,0 a 1,9. Em `finale/c1.jpg`, na mesma tela, o Rei Tubarão
  aparece a 1,45 e o Xamã com pixel de cerca de 2 px, ao lado do jogador em 1×.
- **Código:** `src/game/finale.ts:40-49` (campo `size`).
- **Correção:** usar só escalas inteiras: 1× para Tubarão, Gnoll, Lagarto, Tocha e Aranha, e 2× para o Diabrete e o
  Gnomo (`size: 1` / `2`). O Xamã também fica em 1× ou 2×.

## 7. `queen_crown`: 16×10 em 3×, ouro em 2 tons, exibida a 0,6, 0,7 e 1,3 · S3
- **Fora do estilo:** tons e escala. O ouro tem só 2 tons (`d8a530`/`ffe066`), sem sombra, e lê como bloco chapado
  (`texturas/personagens/queen_crown.png`). O pixel é de 3 px, reduzido no mapa para 1,8 e 2,1 px, e ampliado para
  3,9 px no shmup.
- **No jogo:** mapa (6 lugares), príncipes e shmup.
- **Código:** `src/ui/pixelart.ts:1017-1025`, `src/scenes/MapScene.ts:443/483/492/502/534/584`,
  `src/game/princes.ts:46-48`, `src/game/shmup.ts:425`.
- **Correção:** fazer um `Px(32, 20)` com `s = 1` e 4 tons de ouro (`#fff1a8` / `#ffd36b` / `#d8a530` / `#9a6a1a`, luz
  em cima à esquerda), pedras de 2×2 com brilho e contorno `0x1d1a2b` de 2 px. Exibir em 1× (ou 2× no shmup), sem
  frações.

## 8. `combo_wing`: asinha em 3×, 2 tons e luz do lado errado · S3 (novo)
- **Fora do estilo:** escala de pixel, tons e silhueta. É um `Px(12,9)` em 3×, com pixel 3 vezes maior que o do inimigo
  que a usa. Tem 2 tons (`f4f0e6`/`c8c0d8`) e uma coluna branca pura `#ffffff` na borda direita, ou seja, luz da
  direita. A silhueta é um "tijolo" sem penas.
- **No jogo:** inimigos com a combinação "voador" da Oficina, duas asas por inimigo.
- **Código:** `src/game/propart.ts:124-136` (`makeComboArt`), uso em `src/scenes/GameScene.ts:3851`.
- **Correção:** fazer um `Px(36, 27)` em `s = 1`: 3 penas em degrau apontando para a esquerda, tons `#fff7ec` (luz em
  cima à esquerda) / `#e2dcee` / `#a89cc0` (sombra embaixo), sem branco puro, e contorno `0x1d1a2b` de 2 px. Outra opção
  é recolorir a asa do `bat`/`bee` original para branco-lilás.

## 9. Nado do tubarão estica o pixel e abre o contorno · S3
- **Fora do estilo:** contorno e escala de pixel. Nada mudou: o esticão `scale(1.2, 0.88)` e o corte de alfa `< 200`
  continuam e deixam trechos sem contorno na barriga e nas costas.
- **No jogo:** forma tubarão na água (Caverna Submarina e coop).
- **Código:** `src/game/sheets.ts:194` e `:202`.
- **Correção:** girar exatamente 90°, sem esticar, manter só a ondulação inteira por coluna e passar um contorno
  `#161c2e` de 1 px depois de montar o quadro.

## 10. Mercador: ladrão lavado de lilás por tint, em 1,15, com adaga e bolsa em 3× · S3
- **Fora do estilo:** paleta, tons e escala. Nada mudou: o tint `d8b4ff` multiplica pele, lâmina e contorno, a escala é
  1,15, e `mk_dagger` e `mk_pouch` saem em `s = 3`, com 1 ou 2 tons.
- **No jogo:** Tesouro dos Goblins, na luta com o Mercador (sem captura nesta rodada, avaliei pelo código).
- **Código:** `src/game/merchantboss.ts:11` (escala 1,15), `:14` (`baseTint`), `:22`, `:31`.
- **Correção:** `merchant_*` via `recolorSheet` do `thief_*` (manto `#6a3a8a / #4a2a6a / #2e1a48`, barra
  `#ffd36b / #d8a530`) em 1×, com `baseTint = 0xffffff`. Adaga em `Px(28,10)` `s = 1`
  (`#ffffff / #d8e0e8 / #9aa4b0`, cabo `#8a5a2b / #6a4022`). Bolsa em `Px(24,26)` `s = 1`
  (`#c8945a / #a8743f / #7a4a26`, moeda `#ffe066 / #d8a530`).

## 11. Retrato do aldeão ampliado 3,76×, sem placa · S3
- **Fora do estilo:** escala de pixel. Nada mudou: um recorte de 68 px vira 256 px, com pixels de 3 e 4 px alternados e
  sem a placa dourada que todos os outros `*_avatar` têm (`texturas/personagens/villager_avatar.png`).
- **No jogo:** cena de Memória.
- **Código:** `src/scenes/BootScene.ts:315`.
- **Correção:** `drawImage(src, 64, 56, 64, 64, 0, 0, 256, 256)` (4× inteiro) e placa em losango
  `#d8b84a / #a8862a / #6e5a1e` com contorno, como os retratos originais.

## 12. Agachados achatam barba, costelas e pernas (agora também na Bolota) · S4
- **Fora do estilo:** leitura. Em `gnome_c_idle.png` a barba vira uma faixa branca de 2 a 3 px e os pés somem. Em
  `skull_c_idle.png` as costelas se fundem, e em `goblin_c_idle.png` as pernas quase somem. Como a pele do coop recolore
  também o agachado, a Bolota agachada herda o mesmo problema.
- **Código:** `src/game/crouch.ts:24-60` (`crouchOne`).
- **Correção:** tirar linhas só entre a cintura e o peito, preservando as 6 a 8 linhas de baixo (pés e joelhos) e a
  barba inteira.

## 13. Dois pretos de contorno lado a lado · S4
- **Fora do estilo:** paleta. `variants.ts:219` e `crabart.ts:6` usam `0x161c2e`, o preto dos sprites. Já
  `coopart.ts:21`, `merchantboss.ts:10` e `pixelart.ts:1024` (coroa) usam `0x1d1a2b`. A diferença aparece quando o balão,
  a coroa ou o casulo encostam num sprite original.
- **Correção:** criar uma constante exportada, `INK_CHAR = 0x161c2e`, e usá-la em tudo o que encosta em personagem.

---

## O que está bom (não mexer)
- **Recolores escuros corrigidos (R2-03):** a Aranha-Rainha está em ardósia-roxa (`625a78 / 48405a / 3a3446`) com as
  manchas vermelhas. O Rei Morcego está em carmim e ardósia, o Rei Tubarão em azul legível e o Rei da Tocha com capuz
  `4a2a5a` acima do contorno. Os quatro têm volume e contorno visíveis no zoom.
- **Pico e Bolota:** `recolorSheet` por tabela exata, com túnica azul e gorro vermelho, sem mexer no pixel nem no
  contorno do original. A pele vale na fase, inclusive nas poses geradas na hora (`coop2-c2-lagarto.png`). A dupla
  aparece em escala inteira em todas as telas do coop.
- **Arte do coop em `Px`, agora ligada:** balão de osso, osso do passe, vidas, marcador do HUD, alvo do troll e visão.
  Todos com contorno de 2 px e 3 tons com luz em cima à esquerda.
- **Troll do Vau:** sprite original, com tint de atordoado e de derrota suave. A meia-lua `guard_arc_p*` já sai na cor
  do jogador sem esticar (só falta o tamanho de pixel, achado 5).
- **Recolores que já combinam com o pacote:** `king_gnoll`, `king_gnome`, `king_lizard`, `spider_web`,
  `spider_jumper`, `torchgob_miner`, `snake_c`, `LIZARD_TIDE`, `GNOLL_*`, `MINO_LAVA` e os 6 acessórios em 1× com 3 a 4
  tons (`acc_*`). Também a chama do Xamã recortada do original (`shaman_orb`, `shaman_idle_noorb`) e o passarinho
  `prop_bird_fly`.
