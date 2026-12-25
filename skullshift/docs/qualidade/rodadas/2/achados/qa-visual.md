# Rodada 2 — achados de qa-visual (leitura da cena e direção de arte)

Lentes: Lemarchand (atenção reflexa/executiva) e pilar P5 (pequeno e caloroso).
Evidência: `validacao/qualidade/rodada-2/` (28 telas, 21 fases) e o código em `src/`. Os caminhos de captura
abaixo são relativos a esse diretório. O jogo não foi rodado.

**O que já foi resolvido na rodada 1 e não volta aqui**: VIS-02 (2ª caveira no voo: era o capturador, R1-06) e
VIS-03 (faixa "MARÉ BAIXA": em `fases/capturas/sharkking/c3.jpg` ela está em y≈232, abaixo das marcas I/II/III, R1-10).
Os outros 10 achados da rodada 1 **continuam abertos** (nenhum entrou nas 12 mudanças). Reavaliei todos com as
capturas novas e reordenei. Entraram 2 achados novos (VIS-13 e VIS-14).

### VIS-01 — Inimigos sem luz continuam invisíveis no escuro (reaberto, 2ª rodada)
- Lente: Lemarchand (atenção reflexa) / pilar P2   Camada MDA: estética
- Gravidade: S2   Alcance: fases com `haunt` + `dark` (Minas dos Goblins, Galeria Escura e as outras de escuridão)   Custo estimado: P
- Evidência: `fases/capturas/darkmine/c4.jpg`: o troll (x≈370) e o ladrão (x≈100) do cenário 3 são só vultos, quase da cor do fundo (na rodada 1 medi 1,03:1 e 1,01:1, e a imagem nova é igual). `fases/capturas/darkmine/c2.jpg`: o ladrão à esquerda (x≈220) some outra vez. Já o goblin de capacete com tocha (x≈1070) se lê muito bem, porque tem furo de luz. O código não mudou: `src/game/haunt.ts:365` pinta o escuro com alpha 0,94, e os furos (`haunt.ts:375-385`) só existem para o jogador, as velas, as portas, as placas e `lights()` (os goblins de tocha).
- Por quê: fere P2 ("toda ameaça tem aviso antes do dano"). A escuridão deve esconder o cenário, não quem bate. É o achado visual mais grave pela segunda rodada seguida.
- Proposta: em `updateDark`, para cada inimigo vivo a menos de ~520 px do jogador, `hole(e.x, e.feet - 40, 34)`. Ou desenhar acima do escuro (`DEPTH.fx + 2`) dois olhos amarelos de 2 px presos à cabeça. Furo de r≈20 em cada projétil inimigo. Alvo: 0 inimigos com contraste < 1,5:1 nas capturas de `darkmine`.   Dono sugerido: estetica

### VIS-13 (novo) — A fumaça de sumir/morrer é branca, opaca e fica por cima dos lutadores
- Lente: Lemarchand (efeito que esconde a ação) / Game Feel   Camada MDA: estética
- Gravidade: S2   Alcance: todo o jogo (14 chamadas de `smokeBurst`: inimigo derrotado, capangas que somem, ajudante, troca de forma, poof do Xamã)   Custo estimado: P
- Evidência: `fases/capturas/queen/c3.jpg`: uma nuvem branca de ≈110×90 px cobre metade da caveira e todo o inimigo vermelho ao lado (x≈640-750, y≈340-440). Não dá para saber quem está onde, nem se o inimigo ainda está ali. Código: `src/scenes/GameScene.ts:4635` cria cada `puff` com `setDepth(DEPTH.fighters + 2)` e `setAlpha(0.95)`, e a escala cresce até 1,35 (`:4640`). São 14×size baforadas. O parâmetro `tint` só vai para as faíscas (`:4650`); a cor das baforadas sai de `RND.pick` entre 4 brancos (`:4634`). Assim a "nuvem roxa" do Xamã (`:1666`, `:2999`) e a fumaça na cor do jogador (`:3914`, `:4612`) também saem brancas.
- Por quê: a fumaça aparece justamente onde a luta acontece e fica por cima do jogador. Com R1-03 (capangas somem em fumaça) ela ficou mais frequente nas lutas de chefe. Também perde a informação de cor (roxo = Xamã, azul = jogador).
- Proposta: profundidade `DEPTH.fighters - 1` (atrás dos lutadores), alpha inicial 0,7 e escala máxima 1,0. Misturar `tint` nas baforadas (por exemplo, `Phaser.Display.Color.Interpolate` entre o branco sorteado e `tint`, a 40%). Manter as faíscas por cima.   Dono sugerido: estetica

### VIS-08 — O lampejo de memória segue sem plaquinha e hoje fica ilegível no céu laranja (reaberto)
- Lente: Lemarchand / P4 (pista legível)   Camada MDA: estética
- Gravidade: S2 (era S3: a captura nova mostra o texto praticamente ilegível, e é a pista central do mistério)   Alcance: todas as fases com lampejo de memória   Custo estimado: P
- Evidência: `fases/capturas/emberclouds/c4.jpg`: "· LEMBRANÇA ·" e "FIM DE TARDE. 'VOLTA ANTES DE ANOITECER!' EU SEMPRE VOLTAVA. SEMPRE. MENOS UMA VEZ." aparecem bege-claro sobre bege. A ilha de brasa e a nuvem (x≈580-900, y≈190-300) cortam "ANOITECER" e "MENOS UMA VEZ" no mesmo tom. Código igual ao da rodada 1: `src/scenes/GameScene.ts:1483-1495` usa um véu sépia em MULTIPLY e um texto sem `backgroundColor`.
- Por quê: o lampejo é o momento de P4. Se não dá para ler num relance, a história se perde, e o narrativo não tem como consertar no texto.
- Proposta: igual à da rodada 1, que é pequena. Pôr na frase `backgroundColor: '#2a1a0ccc'`, `padding {x:16,y:8}` e cor `#fff7dc`. Subir o `dim` para alpha ≥ 0,45 enquanto o texto está na tela. Alvo: contraste da frase ≥ 4,5:1 contra a plaquinha em qualquer mundo.   Dono sugerido: estetica

### VIS-09 — HUD da fase cresceu (caixa RESERVA) e cobre o canto onde se cai; "PLAYER 1" em inglês
- Lente: Lemarchand (atenção reflexa) / P5   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases deitadas (1280×720) e a tela Poderes do Duelo   Custo estimado: P
- Evidência: agora o bloco tem disco r 74 + "PLAYER 1" em 44 px + a nova caixa "RESERVA" (70 px) e ocupa ≈500×160 px no canto de baixo à esquerda, em todas as capturas de fase a pé (`fases/capturas/shore/c1.jpg`, `lavatide/c3.jpg`, `volcano/c3.jpg`, `lilypads/c2.jpg`). Fica sempre sobre água ou lava, as zonas que matam. Nos robôs da rodada 2, a água é a principal causa de morte (`robos/rel_*.json`: water 36 contra hit 16 nas 7 fases já rodadas). Rótulo `#2f86e0` sobre a água ≈ 1,45:1 (medido na rodada 1). Sobre a lava laranja, o rótulo azul ainda vibra. Código: `src/game/Hud.ts:52-55` (y `H-86`, escala 0,62, fonte 44 px), `:64` (r 74), `:76-83` e a caixa em `:106-130` (`gap = 22 + size/2` depois do nome, o que empurra o bloco até x≈500). O texto continua em inglês ("PLAYER 1"), também na tela Poderes do Duelo (`capturas/telas/loadout_retrato.jpg`, `src/scenes/LoadoutScene.ts:144`).
- Por quê: é o elemento mais chamativo da tela e não muda a decisão do jogador. Disputa a atenção com a ação e com o perigo. Inglês num jogo em português fere o acabamento (P5).
- Proposta: no modo história com 1 jogador, usar disco r 56, fonte de 30 px e rótulo "OSSIAN" (ou o nome da forma) em `#fff7dc` com contorno na cor do jogador. A caixa RESERVA fica em 56 px colada ao disco, e não depois do nome, para o bloco não passar de x≈330. No Loadout, trocar por `tr('JOGADOR 1')`. Manter o tamanho atual no versus.   Dono sugerido: estetica

### VIS-04 — Mapa do mundo em pé: o anel ainda tapa "ILHAS DA MARÉ" e as áreas da direita saem da tela
- Lente: Lemarchand (atenção executiva) / PLAY   Camada MDA: estética
- Gravidade: S3   Alcance: mundo em pé, em toda visita   Custo estimado: P
- Evidência: `capturas/telas/world_retrato.jpg`: o anel amarelo corta "ILHAS DA MARÉ" ao meio (y≈1090). "REINO DAS ASAS" e "SANTUÁRIO DO XA…" continuam cortados na borda direita, e o castelo do Reino das Asas sai do quadro. Código igual: anel na profundidade 18 (`src/scenes/WorldScene.ts:154`), plaquinhas abaixo dele (`WorldScene.ts:807-808`), zoom em pé sem caber na largura (`WorldScene.ts:121-124`).
- Por quê: o nome da área escolhida é justamente o que fica tapado. Áreas cortadas parecem erro de acabamento na tela que mais se vê depois do menu.
- Proposta: igual à da rodada 1. Plaquinha selecionada na profundidade 19 (ou o anel em 10.5) e, em pé, zoom limitado para o mapa inteiro caber na largura.   Dono sugerido: estetica

### VIS-05 — Primeira fase: figurante continua tapando a placa do tutorial
- Lente: Lemarchand (atenção reflexa) / P2   Camada MDA: estética
- Gravidade: S3   Alcance: `p_vila` (a primeira fase do jogo)   Custo estimado: P
- Evidência: `fases/capturas/p_vila/c4.jpg`: o esqueleto rosa está na frente de "[F] GOLPEIA. / [Q] SEGURA O GOLPE." e cobre metade das duas linhas. Em `fases/capturas/p_vila/c1.jpg`-`c3.jpg`, os figurantes (laranja, azul-claro quase branco, verde) têm espada e escudo como Ossian. Código: `src/scenes/GameScene.ts:523-536` (tinta, alpha 0,95, profundidade `DEPTH.fighters - 3`, acima das placas).
- Por quê: na fase que ensina a ler a cena, o jogador vê vários "eus" e uma regra tapada.
- Proposta: profundidade 4.5 (atrás das placas), alpha 0,6, escala 0,85 e sem o tom `0xa0d8ff`, que é o mais parecido com o jogador. Não pôr figurante a menos de 2 tiles de uma placa.   Dono sugerido: estetica

### VIS-06 — Placa de dica do voo ainda encosta na montaria
- Lente: Lemarchand / Fluxo   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases de voo   Custo estimado: P
- Evidência: em `fases/capturas/plane/c4.jpg` e `fases/capturas/stormflight/c3.jpg` a placa (x 22-466, y 126-226) toca o anel da montaria (topo em y≈212). Em `plane/c4.jpg` uma ilha escura e um inimigo de brasa ficam meio escondidos atrás dela e atrás do anel (x≈300-380, y≈200-300). Código: `src/game/shmup.ts:690-693` (canto de cima à esquerda, `DEPTH.hud - 1`, 5,2 s) e o nascimento da montaria em `left + 200` (`shmup.ts:658`).
- Por quê: a dica tapa a ação no lugar e no momento em que o jogador começa a se mexer.
- Proposta: placa no alto e no centro, abaixo dos pontos de cenário (`top + 56`, centrada), ou embaixo no centro, acima do MENU. Fundo `#10223a99`.   Dono sugerido: estetica

### VIS-07 — Céu de Brasa monocromático: chão fino, nuvem de fundo e inimigo no mesmo laranja
- Lente: Lemarchand (figura e fundo) / P5   Camada MDA: estética
- Gravidade: S3   Alcance: Céu de Brasa (cerca de 10 fases, a pé e de voo)   Custo estimado: M
- Evidência: em `fases/capturas/emberclouds/c2.jpg` as plataformas finas de nuvem (y≈345-490) são pêssego sobre pêssego, só um pouco mais claras que as nuvens do fundo, e o diabrete vermelho (x≈1110) se perde no céu tijolo. Em `fases/capturas/plane/c4.jpg` o inimigo de brasa (x≈340) é vermelho-escuro sobre laranja, colado na montaria. Para comparar, `fases/capturas/stormflight/c3.jpg` (abelhas amarelas no azul) se lê muito bem.
- Por quê: o chão onde se pisa precisa se destacar mais que a nuvem decorativa. A ameaça precisa se destacar do céu.
- Proposta: igual à da rodada 1. Nuvens de fundo 25% mais escuras e dessaturadas (ou alpha 0,7), borda escura de 2 px nas plataformas finas e contorno claro (`#ffe9b8`) ou brilho nos inimigos de brasa. Se o VOO-03 (núcleo claro com halo nos tiros) entrar, usar o mesmo halo nos inimigos.   Dono sugerido: estetica

### VIS-14 (novo) — Fumaça dos vulcões em pixel 3-4× maior que o resto (mistura de densidade de pixel)
- Lente: P5 (coerência com o Tiny Swords)   Camada MDA: estética
- Gravidade: S4   Alcance: Forja Vulcânica (`volcano`, `lavatide` e as outras fases do tema de lava)   Custo estimado: P
- Evidência: em `fases/capturas/volcano/c3.jpg` e `lavatide/c3.jpg`, a fumaça dos dois vulcões (x≈200-330 e x≈820-990, topo da tela) é desenhada com "pixels" de ≈8-10 px. Os personagens, o terreno e o próprio vulcão usam pixel de ≈2-3 px. A fumaça parece ampliada de um sprite pequeno.
- Por quê: o Tiny Swords tem densidade de pixel única. Um elemento grande e borrado no fundo é o que mais denuncia "asset de outro jogo" (P5), e fica bem no alto, onde o olho passa.
- Proposta: desenhar a fumaça com a mesma textura `puff` das baforadas (escala ≤ 1, já na densidade certa) ou reduzir a escala do sprite atual e usar mais partículas. Outra saída é aplicar suavização só nessa textura, para ela ler como "névoa" e não como pixel gigante.   Dono sugerido: estetica

### VIS-10 — Teias do teto seguem por cima dos pontos de cenário e do contador de vidas
- Lente: Lemarchand / PLAY   Camada MDA: estética
- Gravidade: S4   Alcance: Caverna das Teias (`queen`, `webbridge` e as outras do tema `web`)   Custo estimado: P
- Evidência: `fases/capturas/webbridge/c2.jpg`: a teia branca fica exatamente atrás dos 5 pontos de cenário (x 560-720). `fases/capturas/queen/c3.jpg`: a teia da direita cruza o ícone de caveira do "×∞", e a do meio fica atrás dos pontos. Código: pontos sem fundo (`src/game/Hud.ts:93-100`), teias sorteadas em y 60-140 (`src/game/backdrop.ts:102`).
- Por quê: são leituras de relance do HUD, e o enfeite ganha delas no contraste.
- Proposta: pílula `0x10223a` com alpha 0,55 atrás dos pontos e do contador, ou não sortear teia em x 520-760 e x > 1120 (`backdrop.ts:102`).   Dono sugerido: estetica

### VIS-12 — Acabamento de telas: ESC cortado na Vila, "EMPÓRIO" na rocha, "100%" na moldura, dica do mapa partida, Xamã encostado na barra do chefe
- Lente: P5 (acabamento) / PLAY   Camada MDA: estética
- Gravidade: S4   Alcance: Vila (em pé), Configurações (deitado), mapa da área (em pé), lutas de chefe   Custo estimado: P
- Evidência (todos continuam desde a rodada 1, com captura nova):
  - `capturas/telas/village_retrato.jpg`: o selo "ESC" sai pela borda esquerda. Botão de 180×1,5 centrado em x=150 (`src/scenes/VillageScene.ts:601`). A plaquinha "EMPÓRIO" fica na rocha (y≈1158), longe da casa: `label()` usa `GY + 70` (`VillageScene.ts:350`).
  - `capturas/telas/settings_paisagem.jpg`: "100%" do Tremor da tela em cima da borda do painel (y≈580).
  - `capturas/telas/map_retrato.jpg`: "…ELE ENCALHA. ◀" numa linha e "▶ ESCOLHER · ENTER / A / TOQUE…" na outra. A tela também tem os botões ◀ ▶ grandes (`src/scenes/MapScene.ts:983-984`).
  - `fases/capturas/gnollking/c3.jpg`, `sharkking/c3.jpg`, `lizardking/c3.jpg`: a plaquinha "XAMÃ HEX (DE LONGE)" encosta na ponta direita da barra do chefe e nas marcas "III" (`src/scenes/GameScene.ts:1474`, `+130` com o chefe ativo).
  - `capturas/telas/shop_retrato.jpg`: os ícones de "MANTO DE NUVEM" (nuvem bege sobre cartão creme) e de "REFLEXO DE OSSO" (arco azul-claro) quase não aparecem no cartão.
- Por quê: são detalhes, mas é na Vila, nos menus e no Empório que o "pequeno e caloroso" aparece como acabamento.
- Proposta: Vila em pé, botão em x=170 e plaquinha em `GY - 10` (ou acima do telhado). Configurações, valor do controle deslizante dentro do painel, na linha do título. Mapa em pé, só a sinopse; deitado, atalhos em uma 2ª linha com `\n`. Xamã de longe em `+160` com o chefe ativo. Empório, dar aos ícones claros um contorno `#10223a` de 2 px (ou um disco escuro atrás).   Dono sugerido: estetica

## Lacunas da evidência (para o coletor, não são achados)
- `capturas/telas/menu_*.jpg` saíram pretas de novo (já corrigido no coletor para a rodada 3).
- `fases/capturas/p_vila/c1.jpg`-`c3.jpg` foram tiradas durante a cena de abertura do Xamã, com a física pausada. O marcador P1, a aura e o anel azul ficam em x≈225 **sem a caveira**, e o balão de Ossian sai em x≈640. Isso parece efeito do capturador, que move o corpo com `body.reset` durante a cena congelada (`scripts/qualidade/coletar.cjs`), e não do jogo. Peço ao coletor que espere `!cutscene` antes de capturar e ao qa-verificador que confira, porque, se for do jogo, é S2 (a 1ª tela do jogo sem o jogador).
- `fases/capturas/plane/c2.jpg` ainda mostra a caveira a pé com P1 (efeito do capturador, já anotado em VERIFICACAO §Notas).
- `capturas/telas/maker_*.jpg`: a Oficina (HTML) ocupa só o topo, e 85% da tela em pé fica vazio. Mas o CSS tem tamanho fixo em px com `@media (max-width:560px)` (`src/scenes/MakerScene.ts:20-91`), e a captura em pé usa viewport CSS de 1080 px, o que não acontece num celular de verdade. Para julgar, o coletor precisa capturar em pé com `deviceScaleFactor` 2,5-3 (CSS ≈ 400 px).
- Ainda não há quadros de combate no meio do golpe inimigo (pose de aviso + brilho de 60 ms do R1-02). Sem isso, não dá para julgar se o aviso se lê contra cada fundo.

## O que está bom
- **Paleta e contorno Tiny Swords coerentes** nas fases a pé de todos os mundos (`fases/capturas/road/c2.jpg`, `mushrooms/c3.jpg`, `lilypads/c2.jpg`, `windmill/c2.jpg`). As vitórias-régias têm contorno escuro e se leem sobre a água verde. Não mexer.
- **O jogador sempre se acha**: aura azul, anel nos pés e P1 funcionam no escuro, na lava e no céu de brasa (`darkmine/c4.jpg`, `lavatide/c3.jpg`, `emberclouds/c2.jpg`). Não perder isso ao enxugar o HUD (VIS-09).
- **Faixa "MARÉ BAIXA: ATAQUE AGORA!"** já fica abaixo das marcas I/II/III, grande, amarela e com contorno (`sharkking/c3.jpg`). As barras de chefe em 3 partes têm cor própria por chefe (azul, âmbar, verde-água) e nome com título.
- **Balões de fala**: creme, contorno escuro, plaquinha na cor de quem fala, acima da cabeça, sem cobrir o rosto (`road/c2.jpg`, `volcano/c3.jpg`, `goblinking/c2.jpg`).
- **Telas de menu em pé** (Configurações com abas em 2 linhas, Online, Diário, Empório) com hierarquia clara, botões grandes e selos de tecla legíveis (`capturas/telas/settings_retrato.jpg`, `online_retrato.jpg`, `shop_retrato.jpg`). As abelhas amarelas no céu azul do voo noturno são a referência de contraste para o Céu de Brasa (`stormflight/c3.jpg`).
