# Arte · Personagens · Rodada 1 (arte-val-personagens)

Escopo: só personagens e criaturas feitos em código (recolores, elites, acessórios, reis e chefes recoloridos, aliados
da luta final, poses agachadas, nado, retratos gerados). Os `HTMLImageElement` do catálogo que vêm direto de
`public/assets/chars/` são os originais do Tiny Swords e ficaram de fora.

Referência medida nos originais: 1 pixel de arte = 1 px de tela (os inimigos aparecem em `setScale(1)`), contorno
`#161c2e` com 2 a 3 px de espessura, 3 a 4 tons por material, luz de cima à esquerda.

Cobertura: as folhas `king_*`, `boss_*`, `prince_*`, `ally_*` e `<variante>_*` são geradas sob demanda
(`lazytex.ts`) e **não entraram no catálogo**. Avaliei essas folhas aplicando as paletas do código aos PNG originais
(mesmo algoritmo de `recolorSheet`/`shrinkSheet`) e conferi nas capturas de `validacao/qualidade/rodada-2/` e
`validacao/capturas/`. Também avaliei três texturas de criatura que foram classificadas em outra família:
`cenario/crab.png`, `cenario/prop_bird.png` e `cenario/turtle_sea_guard.png`.

---

## 1. Capitão Goblin é uma mancha preta: rosto, capacete e tapa-olho somem · S2
- **Fora do estilo:** paleta. `GOBLIN_CAPTAIN` troca o capacete/rosto (`688c8a/9cbeaa/417168`) por `2a2a3a/4a4a5a/1a1a24`.
  O tom escuro `1a1a24` fica mais escuro que o próprio contorno `161c2e`, e o tom médio fica colado nele. Aí a
  silhueta e os olhos somem. O tapa-olho (`acc_eyepatch`, `10101a`) é preto sobre preto e o tricórnio fica boiando
  como um retângulo chapado.
- **Textura:** `goblin_captain_idle/run/attack` (gerada sob demanda, não está no catálogo), mais `acc_captain.png` e `acc_eyepatch.png`.
- **No jogo:** Convés (`deck`) e Mastros (`masts`). A captura `validacao/capturas/deck/c5.jpg` mostra o capitão como um vulto preto de chapéu.
- **Código:** `src/game/variants.ts:65` (paleta), `src/game/variants.ts:214-231` (acessórios).
- **Correção:** capacete em 3 tons de ardósia, claramente acima do contorno: `688c8a→4a4560`, `9cbeaa→6e6a8a`,
  `417168→2e2a40`. A túnica `7a1e2a` fica. Tapa-olho em `#2e2a40` com alça `#4a4560` e contorno `#161c2e`, desenhado
  na escala do sprite (ver achado 3). Assim fica a leitura de um "goblin de roupa escura" com o rosto verde à mostra.

## 2. Capacete de chifres na boca do Gnoll Brutamontes, e acessórios que não acompanham a animação · S2
- **Fora do estilo:** leitura e silhueta. Os acessórios são imagens soltas numa posição fixa
  (`accessoryOffset`). O quadro balança e ataca, mas o acessório fica parado. No Brutamontes o capacete
  (`acc_horns`, deslocamento `[8, 62]`) fica na frente do focinho e tampa olhos e dentes.
- **Textura:** `acc_horns.png` sobre `gnoll_brute_*`. O mesmo mecanismo vale para `acc_buoy`, `acc_captain`, `acc_shellhelm` e `acc_minerhelm`.
- **No jogo:** Rei Gnoll / Pradaria. `validacao/qualidade/rodada-2/fases/capturas/gnollking/c2.jpg` mostra o
  capacete cinza na boca do gnoll. Em `sharkking/c2.jpg` a boia do Gnoll Náufrago fica na cintura, mas também parada.
- **Código:** `src/game/variants.ts:198-207`, `src/scenes/GameScene.ts:3919-3940`.
- **Correção:** "carimbar" o acessório dentro de cada quadro da folha da variante em `variantTextures` (depois do
  recolor). Por quadro, achar a âncora da cabeça (a linha mais alta com pixel opaco perto do centro, mais o
  deslocamento medido) e desenhar o acessório ali, já na escala 1. Com isso o acessório balança, vira e ataca junto
  com o corpo, e dá para apagar `updateAccessories`. Se ficar caro, ao menos subir os chifres para cima da juba
  (`gnoll.horns ≈ [-4, 84]`) e escondê-los nos quadros de ataque.

## 3. Acessórios desenhados com pixel 2× (2,6× nas elites) e só 1 ou 2 tons · S2
- **Fora do estilo:** escala de pixel e tons. Todos usam `toTexture(…, 2)`: cada pixel do acessório vale 2 px
  (×`scale` da elite: 2,6 px no capitão e 2,7 px no Brutamontes), enquanto o corpo tem pixel de 1 px. O tapa-olho
  não tem contorno. Boia, chifres, tricórnio, concha e capacete de mineiro são chapados, sem luz de cima à esquerda.
  No jogo aparecem como "adesivos" mais grossos que o personagem.
- **Texturas:** `acc_buoy.png`, `acc_captain.png`, `acc_eyepatch.png`, `acc_horns.png`, `acc_shellhelm.png`, `acc_minerhelm.png`.
- **No jogo:** Ilhas da Maré (Náufrago, Couraçado, Capitão), Pradaria (Brutamontes), Minas (Mineiro).
- **Código:** `src/game/variants.ts:212-276`.
- **Correção:** redesenhar com o dobro de resolução e escala 1 (boia 60×24, tricórnio 60×32 e assim por diante),
  contorno `#161c2e` com 2 px (chamar `outline` duas vezes) e 3 tons por material:
  boia `#ff6a6a / #d42a3c / #8a1a2a` com branco `#f4f4f4 / #c8cdd8`; ferro `#9a9aaa / #6a6a7a / #4a4a5a`;
  osso `#f4ead0 / #d0c4a0 / #a8987a`; concha `#ffe0c8 / #ffd0b0 / #d88a6a / #a85a40`; capacete de mineiro
  `#ffe27a / #e8b030 / #a87018`. A luz fica sempre no alto à esquerda. Sem o carimbo do achado 2, não multiplicar
  pelo `scale` da elite.

## 4. Recolores escuros demais engolem o contorno (vários inimigos, chefes e reis) · S2
- **Fora do estilo:** paleta e leitura. Nesses recolores o tom escuro do corpo fica no nível do contorno `#161c2e`
  (ou abaixo), então o sprite perde o "contorno + 3 tons" do Tiny Swords e vira silhueta chapada. Nos fundos de
  caverna, mina e noite fica ilegível.
  - `MINO_OBSIDIAN` (`3e4151→0a0a10`, `576064→121218`, `667279→1a1a24`): `variants.ts:78-90`.
  - `SPIDER_QUEEN_PALETTE` (corpo `0e0d14 / 18161f / 2e2c3a`, contorno `0a0608`): `sheets.ts:108-116`. Usada pela
    Viúva-Negra, pela Aranha-Rainha (`boss_spider`) e pelo aliado da luta final.
  - `BAT_KING_PALETTE` (`1a1a1e`, `2a2a30`): `sheets.ts:130-138`. `BAT_VAMPIRE` (`2a1a1e`, `3a2a30`): `variants.ts:75`.
  - Rei Goblin da Tocha (`714646→2a1a3a`, o capuz some na mina escura): `kingsart.ts:23`.
  - Rei Tubarão (`195d6b→10204a`): `sharkart.ts:6-16`. Na luta final (`finale/c1.jpg`) o rei aliado aparece como massa azul-marinho.
  - `GNOLL_BRUTE` (`514744→22140e`), `GNOLL_HUNTER` (`221c1c`), `BEAR_BLACK` (`26232c`), `BEE_STORM` (`6c554b→1a1a2a`, o abdome vira um "olho" escuro).
- **Correção (regra para todas):** o tom mais escuro do corpo fica pelo menos uns 25 de luminância acima do contorno
  (nunca abaixo de `#2e2a3e`), e mantém 3 degraus. Exemplos:
  obsidiana `#4a4660 / #34304a / #26223a` com veios `#9a7aff`;
  viúva `#3e3a50 / #2a2838 / #1e1c2a` mantendo o vermelho `#d42a3c` e o contorno original `161c2e`;
  rei morcego `#5a1020 / #3a2a40 / #2a2234`;
  capuz do rei goblin `#4a2a5a / #34203f`;
  rei tubarão `195d6b→1a3270`;
  brutamontes `514744→3a2418`;
  abelha-tempestade `6c554b→2e2e4a`.

## 5. Elites ampliadas por vizinho mais próximo em fator quebrado: pixels de 1 e 2 px misturados · S3
- **Fora do estilo:** escala de pixel constante. `shrinkSheet` com `k = 1,15…1,4` duplica algumas colunas e linhas e
  outras não. O contorno fica com espessura irregular e o sprite parece borrado ao lado do jogador. Isso aparece
  claramente no Brutamontes (`gnollking/c2.jpg`) e na simulação do Capitão.
- **Texturas:** `shark_elite_*`, `goblin_captain_*`, `spider_widow_*`, `sgnome_elder_*`, `torchgob_chief_*`,
  `lizard_croc_*`, `bee_storm_*`, `gnoll_brute_*`, `bear_polar_*`, `panda_master_*`, `turtle_armored_*`,
  `pig_wild_*`, `minotaur_lava/obsidian_*`.
- **Código:** `src/game/sheets.ts:54-84`, chamado em `src/game/variants.ts:388`.
- **Correção:** não ampliar a arte em fator quebrado. Marcar a elite pela paleta, pelo acessório e por um contorno
  de 1 px na cor da área por fora do contorno. Se o tamanho for regra de jogo, usar só fatores inteiros (2×) ou um
  ampliador próprio de pixel art (Scale2x/EPX) e depois um recorte inteiro. Nunca usar 1,3 com vizinho mais próximo.

## 6. Chefes, reis aliados e coroa em escalas quebradas e diferentes entre si · S3
- **Fora do estilo:** escala de pixel. No mesmo quadro convivem pixels de 1 px (jogador), 2,2 px (Xamã),
  1,45 px (Rei Tubarão aliado), 2,3 a 2,6 px (reis chefes) e 3,3 px (coroa: `queen_crown` feita com `s=3` e depois
  `setScale(1.1)`). `finale/c1.jpg` mostra o Xamã com pixel bem mais grosso que o resto.
- **Código:** `src/game/shamanboss.ts:31` (2,2), `src/game/sharkking.ts:43` (2,3), `src/game/kings.ts:143/212/281`
  (2,6 / 2,3 / 2,0), `src/game/gnollking.ts:18` (2,2), `src/game/boss.ts:561/782` (1,75 / 2,6),
  `src/scenes/GameScene.ts:3800` (aliados `w.size` 1,35 a 1,9, `finale.ts:40-59`), coroa em `src/ui/pixelart.ts:1012-1021`.
- **Correção:** padronizar os chefes em 2× inteiro (o Xamã pode ficar em 3×) e os aliados em 1× ou 2×. Desenhar a
  coroa com `s=1` em 32×20 (contorno de 2 px) para ela herdar a escala do chefe, sem `setScale` fracionário. Tons da
  coroa: `#fff1a8 / #ffd36b / #d8a530 / #9a6a1a`.

## 7. Nado do tubarão deforma o pixel e quebra o contorno · S3
- **Fora do estilo:** contorno e escala de pixel. `swimSheet` gira o quadro com `scale(1.2, 0.88)` no canvas. O
  esticão fracionário distorce a grade, e o corte de alfa (`< 200`) com a ondulação por coluna deixa trechos da
  barriga e das costas sem contorno, com degraus irregulares.
- **Texturas:** `shark_swim.png`, `shark_swim_attack.png` (e as versões das variantes de tubarão).
- **No jogo:** forma do jogador na Caverna Submarina (`undersea`): o jogador passa a fase inteira vendo esse sprite.
- **Código:** `src/game/sheets.ts:166-229`.
- **Correção:** girar exatamente 90° (sem perda) e não esticar. Manter só a ondulação por coluna, com amplitude
  inteira. Depois de montar o quadro, passar um contorno `#161c2e` de 1 px nos vazios da borda (o mesmo `outline` do
  `Px`, aplicado a um `ImageData`).

## 8. Passarinho da vila feito em vetor com anti-serrilhado · S3
- **Fora do estilo:** borrado. O passarinho é desenhado com `fillEllipse/fillTriangle` do `Graphics` e sai com 162 cores e
  84 níveis de alfa em 44×38. A asa levantada é um triângulo reto e a cauda é uma "espinha" preta. O contorno é `1d1a2b`.
- **Texturas:** `personagens/prop_bird_fly.png` e `cenario/prop_bird.png` (classificado como cenário).
- **No jogo:** Vila (`VillageScene.ts:469`, o passarinho voa quando o jogador chega perto).
- **Código:** `src/ui/props.ts:386-407`.
- **Correção:** redesenhar com `Px` em 22×19 e `s=2`, num pixel sem anti-serrilhado: corpo `#a88ad0 / #8a6ab0 / #6a4a8a`,
  asa `#4a3270`, barriga `#f0e0c0 / #d8c4a0`, bico `#ffb02e / #c8781a`, olho `#161c2e` com 1 px de brilho, e 2 quadros
  de asa (para cima com asa curva de 3 degraus, para baixo dobrada).

## 9. Retrato do aldeão ampliado ×3,76 e sem moldura · S3
- **Fora do estilo:** escala de pixel e consistência. Um recorte de 68 px esticado para 256 px dá pixels de 3 e 4 px
  alternados, e a sombra traz 919 pixels semitransparentes. Os outros retratos (`*_avatar`) são pintados, com
  placa dourada atrás. O aldeão é o único "pixelão" sem placa.
- **Textura:** `personagens/villager_avatar.png`.
- **No jogo:** cena de Memória (`MemoryScene.ts:451`, em `setScale(1.25/1.6)`, o que piora a irregularidade).
- **Código:** `src/scenes/BootScene.ts:308-316`.
- **Correção:** recorte de 64×64 ampliado ×4 inteiro (`drawImage(src, 64, 56, 64, 64, 0, 0, 256, 256)`), descartando
  os pixels com alfa abaixo de 255. Pôr atrás uma placa igual à dos retratos originais: losango
  `#d8b84a / #a8862a / #6e5a1e`, contorno `#161c2e`, inclinação de cerca de 10°. Na cena, exibir em 1× ou 2×.

## 10. Caranguejo em pixel 3× e chapado · S3
- **Fora do estilo:** escala de pixel e tons. `s=3` deixa o pixel do caranguejo três vezes maior que o dos inimigos
  vizinhos. São 2 tons de vermelho sem volume e as perninhas têm 1 tom.
- **Textura:** `cenario/crab.png` (criatura classificada como cenário).
- **No jogo:** Praia dos Caranguejos (`crabs`) e puzzles da maré.
- **Código:** `src/game/crabart.ts:7-38`.
- **Correção:** redesenhar em 52×32 com `s=1` (ou 26×16 com `s=2`, se ele for "bicho pequeno"). Carapaça em 3 tons
  `#ff8a5a / #d84a2a / #9a2a1a` com brilho no alto à esquerda, garras `#e85a3a / #b83a1a` e ponta `#ffb090`, contorno
  `#161c2e`, 2 a 4 quadros de passinho.

## 11. Minotauro e Troll comuns encolhidos por vizinho mais próximo (0,72 e 0,62) · S3
- **Fora do estilo:** contorno. Descartar linhas e colunas soltas deixa o contorno com falhas de 1 px, apaga detalhes do
  focinho e da argola e engrossa uns traços mais que outros.
- **Texturas:** `minotaur_idle.png`, `minotaur_run.png` (e `troll_*` encolhido).
- **No jogo:** Forja Vulcânica e menus (o Minotauro aparece parado e correndo no menu).
- **Código:** `src/game/lazytex.ts:39-43` e `:118-130`, com `MINO_SCALE`/`TROLL_SCALE` em `src/game/characters.ts:471-473`.
- **Correção:** usar a folha original em 1× (o Minotauro é grande mesmo) e ajustar só a caixa de colisão. Se o
  tamanho menor for obrigatório, gerar a versão reduzida com um redutor por moda (para cada bloco, a cor mais
  frequente, com prioridade para o contorno) e depois refazer o contorno `#161c2e`.

## 12. Martelo sem martelo e nadadeiras que ficaram de fora da paleta · S4
- **Fora do estilo:** paleta e silhueta. `SHARK_HAMMER` e `SHARK_ELITE` não trocam `6f9193/365862`
  (nadadeiras e espinhos), que ficam verde-água num tubarão cinza ou azul. O "Tubarão-Martelo" tem a mesma
  silhueta do comum, só cinza.
- **Código:** `src/game/variants.ts:57-59`.
- **Correção:** acrescentar `6f9193→5a6070` e `365862→3a3e4a` no martelo, e `6f9193→3a5ab0` e `365862→1e2a6a` no
  couraçado. Para ler como martelo, desenhar a "barra" da cabeça como acessório carimbado (achado 2), em 3 tons de cinza.

## 13. Contorno do código em `#1d1a2b`, o dos originais é `#161c2e` · S4
- **Fora do estilo:** paleta. A diferença é pequena, mas aparece quando um acessório encosta no corpo (dois pretos
  diferentes lado a lado).
- **Código:** `INK` em `src/game/variants.ts:213`, `INK_C` em `src/game/crabart.ts:9`, coroa e bola de teia em `src/ui/pixelart.ts:1009/1019`.
- **Correção:** usar uma constante única `INK = 0x161c2e` para tudo o que encosta em personagem.

## 14. Poses agachadas apagam pernas e faixas · S4
- **Fora do estilo:** leitura. `crouchOne` remove linhas inteiras do tronco e das pernas. No Goblin (`goblin_c_idle`) as
  pernas quase somem e a túnica perde a faixa, e no Esqueleto o contorno do quadril fica duplo em alguns quadros.
- **Textura:** `*_c_idle/run/attack.png`.
- **Código:** `src/game/crouch.ts:24-83`.
- **Correção:** tirar linhas só da faixa do tronco (entre cintura e peito) e preservar as 6 a 8 linhas de baixo
  (pés e joelhos), que são as que dão a leitura de "agachado".

---

## O que está bom (não mexer)
- **Recolor por tabela exata (`recolorSheet`)**: troca cor por cor e mantém o pixel art intacto, com o contorno e os
  brilhos do original. É a forma certa de criar variantes no estilo Tiny Swords.
- **Recolores que já combinam com o pacote**: `LIZARD_TIDE`, `LIZARD_SAND`, `LIZARD_MAGMA`, `LIZARD_POISON`,
  `LIZARD_CROC`, `SPIDER_WEB`, `SPIDER_JUMPER`, `MINO_LAVA`, `BEE_EMBER`, `GNOME_ELDER`, `GNOME_RED`, `TORCH_BLUE`,
  `GNOLL_STALKER`, `GNOLL_WRECK`, `TURTLE_SEA` (incluindo `turtle_sea_guard`). Têm 3 tons legíveis, saturação suave e o contorno preservado.
- **Reis bem resolvidos**: `king_gnome` (roxo e ouro), `king_lizard` (verde-água e ouro), `king_gnoll` (dourado
  com manchas roxas), `prince_bee` e `king_bee`. Paletas coerentes com o Xamã e boa leitura.
- **Chama do Xamã (`shaman_orb` / `shaman_idle_noorb`)**: recortada dos pixels originais, sem redesenho, com as
  mesmas cores. É um exemplo de reaproveitamento a seguir.
- **Poses agachadas mantêm a cabeça intacta**: a ideia de comprimir só o corpo está certa (só ajustar o achado 14).
