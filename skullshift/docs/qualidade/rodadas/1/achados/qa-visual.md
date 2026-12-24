# Rodada 1 — achados de qa-visual (leitura da cena e direção de arte)

Lentes: Lemarchand (atenção reflexa/executiva) e pilar P5 (pequeno e caloroso).
Evidência: `validacao/qualidade/rodada-1/` (capturas de 21 fases e 26 telas) e o código em `src/`.
Caminhos de captura abaixo são relativos a `validacao/qualidade/rodada-1/`.
O jogo não foi rodado.

### VIS-01 — Inimigos sem luz somem por completo no escuro (Minas)
- Lente: Lemarchand (atenção reflexa) / pilar P2   Camada MDA: estética
- Gravidade: S2   Alcance: fases com `haunt` + `dark` (Minas dos Goblins, Galeria Escura e as outras fases de escuridão)   Custo estimado: P
- Evidência: `fases/capturas/darkmine/c4.jpg`: o `troll_cave` (x≈360) e o `thief_shadow` (x≈80) do cenário 3 (`fases/dossie/darkmine.md`) aparecem só como manchas. Medi o contraste entre o corpo deles e o fundo: **1,03:1 e 1,01:1**. `fases/capturas/darkmine/c2.jpg`: o ladrão à esquerda também some. Código: `src/game/haunt.ts:365` pinta o escuro com alpha 0,94. Em `src/game/haunt.ts:375-385` só abrem furo de luz o jogador, as velas, as portas, as placas e os goblins de tocha (`lights()`). Inimigo sem tocha não tem luz, olho nem contorno. O escuro fica na profundidade `DEPTH.fx + 1.5` (`haunt.ts:130`), acima de `projectiles` (12), então os projéteis inimigos também somem.
- Por quê: fere P2 ("toda ameaça tem aviso antes do dano"). O jogador leva dano de algo que não tinha como ver. A escuridão deve esconder o cenário, não a ameaça.
- Proposta: em `updateDark`, abrir um furo pequeno (r≈34) em cada inimigo vivo a menos de ~520 px do jogador, ou desenhar acima do escuro (profundidade `fx + 2`) um par de olhos que brilham (2 pontos amarelos) presos à cabeça de cada inimigo. Também abrir um furo de r≈20 em cada projétil inimigo.   Dono sugerido: estetica

### VIS-02 — Fase de voo mostra uma segunda caveira a pé, com o marcador P1
- Lente: Lemarchand (atenção reflexa) / P5 (nada "de outro jogo")   Camada MDA: mecânica → estética
- Gravidade: S2   Alcance: fases de voo (`plane` confirmado; provavelmente todas as `shmup`)   Custo estimado: P
- Evidência: em `fases/capturas/plane/c2.jpg` a caveira a pé, com espada, escudo, a etiqueta P1 e a aura azul de renascer, flutua no alto à direita (x≈1175, y≈230). Ao mesmo tempo, a caveira montada no morcego está à esquerda. Código: `src/scenes/GameScene.ts:3338-3340` (`setupShmup`) esconde o lutador e desliga o corpo dele. Mas a morte do lutador passa por `GameScene.ts:2087-2090` → `revive()` (`GameScene.ts:2221`) → `Fighter.respawn`, que volta a mostrar o sprite e os marcadores (`src/game/Fighter.ts:874` e `:891`). Nada impede isso durante o voo.
- Por quê: são dois "jogadores" na tela. A atenção reflexa vai para o lugar errado (a aura azul e o P1 são os sinais mais fortes da cena). Também conta uma morte que o jogador não viu.
- Proposta: em `revive()` (ou no ponto de morte), sair cedo quando `this.shmup` existe, porque a morte do voo é tratada em `shmup.ts:622`. Outra saída é refazer, depois do `respawn`, o `setVisible(false)` e o `setMarkersVisible(false)` quando a fase for de voo. Peço ao qa-voo ou ao qa-tecnico que confirmem por que o lutador escondido "morre".   Dono sugerido: mecanica

### VIS-03 — Faixa "MARÉ BAIXA: ATAQUE AGORA!" por cima dos números I/II/III da barra do chefe
- Lente: Lemarchand (texto por cima de texto)   Camada MDA: estética
- Gravidade: S2   Alcance: luta do Rei Tubarão-Arpão (a faixa aparece a cada maré baixa)   Custo estimado: P
- Evidência: em `fases/capturas/sharkking/c3.jpg` as marcas "I", "II" e "III" da barra atravessam as letras da faixa ("MÁRÉ", "AGORA"). Código: a faixa fica em `cam.scrollY + 150`, com fonte de 34 px (`src/game/sharkking.ts:76`). As marcas das partes ficam logo abaixo da barra (`src/scenes/UIScene.ts:799-803`, `ch + 10`), na mesma faixa de y≈130-150. Na mesma captura, e em `fases/capturas/gnollking/c3.jpg`, a plaquinha "XAMÃ HEX (DE LONGE)" encosta na ponta direita da barra.
- Por quê: o PLANO §6 pede 0 telas com texto por cima de texto. Esta é a deixa principal da luta ("ataque agora"), justamente a que precisa ser lida num relance.
- Proposta: descer a faixa para `scrollY + 205` (abaixo das marcas). Com a barra do chefe ativa, descer também o balão do Xamã de longe de `+130` para `+150` (`GameScene.ts:1455`).   Dono sugerido: estetica

### VIS-04 — Mapa do mundo em pé: o anel cobre o nome da área e as plaquinhas da direita saem da tela
- Lente: Lemarchand (atenção executiva) / PLAY (usabilidade)   Camada MDA: estética
- Gravidade: S3   Alcance: tela do mundo em pé (1080×1920), em toda visita   Custo estimado: P
- Evidência: em `capturas/telas/world_retrato.jpg` o anel amarelo passa por cima de "ILHAS DA MARÉ" e o nome fica ilegível. "REINO DAS ASAS" e "SANTUÁRIO DO XA…" ficam cortados na borda direita. Código: o anel está na profundidade 18 (`src/scenes/WorldScene.ts:154`) e as plaquinhas nas profundidades 11 e 12 (`WorldScene.ts:807-808`). Em pé, a câmera usa uma viewport de 1280 de largura com zoom de até 1,8 (`WorldScene.ts:121-124`), sem ajustar a área visível à largura real.
- Por quê: o nome da área escolhida é o que o jogador quer ler, e é justamente ele que fica tapado. Áreas cortadas parecem um erro de acabamento.
- Proposta: pôr o anel abaixo das plaquinhas (profundidade 10.5) ou levar a plaquinha selecionada para a profundidade 19. Em pé, limitar o zoom para que o mapa inteiro (MW) caiba na largura da tela, ou centralizar a câmera na área selecionada com `cam.pan`.   Dono sugerido: estetica

### VIS-05 — Na primeira fase, os esqueletos figurantes são cópias de Ossian e cobrem a placa do tutorial
- Lente: Lemarchand (atenção reflexa) / P2 (ler quem é quem)   Camada MDA: estética
- Gravidade: S3   Alcance: `p_vila` (a primeira fase do jogo)   Custo estimado: P
- Evidência: em `fases/capturas/p_vila/c3.jpg` aparecem três esqueletos com espada e escudo, só tingidos (laranja, cinza, verde), e o cinza é quase idêntico ao jogador. Em `fases/capturas/p_vila/c4.jpg` um esqueleto rosa está na frente da placa "[F] GOLPEIA / [Q] SEGURA O GOLPE" e cobre o texto. Código: `src/scenes/GameScene.ts:512-525` usa `skull_idle` com `setTint` e alpha 0,95 na profundidade `fighters - 3`, que fica acima das placas.
- Por quê: na fase que ensina a ler a cena, o jogador vê vários "eus" e uma placa de regra tapada.
- Proposta: deixar os figurantes atrás das placas (profundidade 4.5) e mais apagados (alpha 0,6, tinta mais dessaturada), sem a arma, se houver quadro sem arma, ou na escala 0,85. Afastar do código qualquer figurante a menos de 2 tiles de uma placa.   Dono sugerido: estetica

### VIS-06 — Placa de dica do voo cobre o canto onde a montaria voa e inimigos passam
- Lente: Lemarchand / Fluxo   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases de voo (`plane`, `stormflight`, `emberclouds` em voo etc.)   Custo estimado: P
- Evidência: em `fases/capturas/stormflight/c3.jpg` e `fases/capturas/plane/c2.jpg` a placa (y≈126-226) encosta no anel da montaria (topo em y≈210). Em `fases/capturas/plane/c4.jpg` um inimigo passa por baixo da placa (x≈180, y≈190). Código: `src/game/shmup.ts:666-677` põe a placa em `top + 56`, no canto de cima à esquerda, com profundidade `DEPTH.hud - 1`, acima dos lutadores. Ela fica 5,2 s, e a montaria começa justamente à esquerda, em `left + 200` (`shmup.ts:633`).
- Por quê: a dica tapa a ação no lugar e no momento em que o jogador começa a se mexer.
- Proposta: mudar a placa para baixo, no centro (acima do botão MENU, y≈560), ou para o alto, no centro, entre os pontos dos cenários. Também baixar o fundo para `#10223a99`.   Dono sugerido: estetica

### VIS-07 — Céu de Brasa monocromático: plataformas, nuvens de fundo e inimigos na mesma faixa laranja
- Lente: Lemarchand (figura e fundo) / P5   Camada MDA: estética
- Gravidade: S3   Alcance: Céu de Brasa (fases a pé e de voo, cerca de 10)   Custo estimado: M
- Evidência: em `fases/capturas/emberclouds/c2.jpg` e `c4.jpg` as plataformas finas de nuvem (y≈345-490) têm o mesmo tom das nuvens do fundo, e o diabrete vermelho quase se funde com o céu. Em `fases/capturas/plane/c2.jpg` e `c4.jpg` os inimigos de brasa (vermelho-escuro) passam sobre um céu laranja-tijolo. Para comparar, em `fases/capturas/wingsgate/c2.jpg` (lilás sobre azul) e `fases/capturas/stormflight/c1.jpg` a leitura é ótima.
- Por quê: figura e fundo competem. A plataforma onde se pisa tem de se destacar mais do que a nuvem decorativa.
- Proposta: no tema do céu de brasa, escurecer e dessaturar a camada de nuvens de fundo em cerca de 25%, ou baixar o alpha para 0,7. Dar às plataformas finas uma borda escura de 2 px com a faixa clara de cima, como nas nuvens grandes. Dar aos inimigos de brasa um contorno claro (`#ffe9b8`) ou um brilho.   Dono sugerido: estetica

### VIS-08 — O texto do lampejo de memória não tem plaquinha e se mistura com o cenário em sépia
- Lente: Lemarchand / P4 (pista legível)   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases com lampejo de memória   Custo estimado: P
- Evidência: em `fases/capturas/emberclouds/c4.jpg`, "· LEMBRANÇA ·" e a frase (bege) aparecem cruzados pela nuvem e pelas ilhas atrás, em tom quase igual ao delas. Código: `src/scenes/GameScene.ts:1476-1486` usa texto `#fff7dc` / `#ffe9b8` com contorno, sem `backgroundColor`, sobre um véu sépia em MULTIPLY. A dica do voo (`shmup.ts:666`) e o banner (`UIScene.ts:238`) já usam plaquinha.
- Por quê: o lampejo é a pista central do mistério (P4). Ele precisa ser lido em um relance, em qualquer mundo, inclusive no céu laranja.
- Proposta: dar à frase `backgroundColor: '#2a1a0ccc'` e `padding {x:16,y:8}`, igual à dica do voo, e subir o alpha do `dim` para pelo menos 0,45 enquanto o texto está na tela.   Dono sugerido: estetica

### VIS-09 — HUD da fase grande demais, com o "PLAYER 1" azul sobre água azul
- Lente: Lemarchand (atenção reflexa) / P5   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases deitadas (1280×720)   Custo estimado: P
- Evidência: em `fases/capturas/shore/c1.jpg`, `hightide/c3.jpg` e `windmill/c2.jpg` o disco do avatar mais o rótulo ocupam ≈500×160 px no canto de baixo, cerca de 9% da tela, exatamente sobre a água e os vãos onde se cai. Medi o rótulo `#2f86e0` contra a água (≈`#35aaef`): **1,45:1**. Só o contorno escuro salva a leitura. Código: `src/game/Hud.ts:52-55` (y `H-86`, escala 0,62, fonte de 44 px), `Hud.ts:64` (r 74) e `Hud.ts:76-83` (cor do jogador). O texto vem em inglês ("PLAYER 1") num jogo em português.
- Por quê: é o elemento mais chamativo da tela e não informa nada que mude a decisão do jogador. Compete com a ação e com a água, que é perigo.
- Proposta: no modo história com 1 jogador, usar disco r 56, fonte de 30 px e um rótulo "OSSIAN" (ou o nome da forma atual) em `#fff7dc` com contorno na cor do jogador. Manter o tamanho atual no versus.   Dono sugerido: estetica

### VIS-10 — Teias e enfeites do teto passam por cima dos pontos de cenário e do contador de vidas
- Lente: Lemarchand / PLAY   Camada MDA: estética
- Gravidade: S4   Alcance: Caverna das Teias (`queen`, `webbridge` e outras do tema `web`)   Custo estimado: P
- Evidência: em `fases/capturas/webbridge/c2.jpg` uma teia branca fica bem atrás dos 5 pontos de cenário (que também são brancos e escuros), e eles quase somem. Em `fases/capturas/queen/c1.jpg` a teia da direita cruza o ícone de caveira do "×∞". Código: os pontos são círculos `0x10223a` com alpha 0,85 e traço `0xfff7dc`, sem fundo (`src/game/Hud.ts:93-100`).
- Por quê: são itens de HUD que se leem num relance, e o enfeite de fundo ganha deles no contraste.
- Proposta: pôr atrás dos pontos e do contador de vidas uma pílula `0x10223a` com alpha 0,55. Outra saída é não sortear teias no topo, entre x 520-760 e x > 1120, nas fases desse tema.   Dono sugerido: estetica

### VIS-11 — Mapa da área em pé: a dica de teclado se quebra no meio ("◀" numa linha, "▶" na outra)
- Lente: PLAY (usabilidade) / Lemarchand   Camada MDA: estética
- Gravidade: S4   Alcance: mapa de todas as áreas em pé   Custo estimado: P
- Evidência: em `capturas/telas/map_retrato.jpg` o painel mostra "…NA MARÉ BAIXA, ELE ENCALHA. ◀" e, na linha seguinte, "▶ ESCOLHER · ENTER / A / TOQUE…". A tela ainda tem os botões ◀ e ▶ grandes logo abaixo. Código: `src/scenes/MapScene.ts:983-984` junta a sinopse e os atalhos numa só string. Em pé, a quebra é só por largura (`MapScene.ts:242`).
- Por quê: a dica partida confunde, e em pé (toque) ela repete os botões que já estão na tela.
- Proposta: em pé, mostrar só a sinopse (os atalhos já estão nos botões). Deitado, pôr os atalhos numa segunda linha fixa (`\n`) e não emendados com espaços.   Dono sugerido: estetica

### VIS-12 — Acabamento de telas: selo ESC cortado na Vila, "EMPÓRIO" longe da loja, "100%" sobre a moldura
- Lente: P5 (acabamento) / PLAY   Camada MDA: estética
- Gravidade: S4   Alcance: Vila (em pé) e Configurações (deitado)   Custo estimado: P
- Evidência: em `capturas/telas/village_retrato.jpg` o selo "ESC" sai pela borda esquerda. O botão tem 180×1,5 de largura e está centrado em x=150 (`src/scenes/VillageScene.ts:595`). Na mesma tela, a plaquinha "EMPÓRIO" fica sobre a rocha (`GY + 70`, `VillageScene.ts:350`), longe da casa da loja. Em `capturas/telas/settings_paisagem.jpg` o "100%" do tremor da tela fica em cima da borda do painel (y≈580).
- Por quê: são detalhes, mas é na Vila e nos menus que o "pequeno e caloroso" aparece como acabamento.
- Proposta: na Vila em pé, centrar o botão em x=170. Pôr a plaquinha do Empório logo acima do telhado, ou na porta (`GY - 10`), e não na rocha. Subir o valor do controle deslizante para a linha do título da opção, ou para dentro do painel.   Dono sugerido: estetica

## Lacunas da evidência (para o coletor, não são achados)
- `capturas/telas/menu_paisagem.jpg` e `menu_retrato.jpg` saíram totalmente escuras: não deu para avaliar o menu inicial.
- `capturas/telas/online_*.jpg` mostram "COMO JOGAR" vazio, e não a tela online. O `howto` falhou (`erros.txt`: "Cannot read properties of undefined (reading 'length')", porque `HowToScene.ts:37` lê `this.devices.length` e o coletor manda `{ mode: 'versus' }` sem `devices`). A cena seguinte não chegou a aparecer. Vale o qa-tecnico avaliar um `data.devices ?? ['kb-full']` em `HowToScene.init`.
- Não há captura de golpe de inimigo no meio da pose de aviso, nem de efeito de impacto (faíscas, tremida). Na próxima rodada, pedir ao coletor 2 ou 3 quadros durante combate, para julgar se os efeitos escondem a ação.

## O que está bom
- **Contorno e paleta Tiny Swords consistentes** nas fases a pé: terreno com borda escura, céu claro e personagens com contorno (`fases/capturas/shore/c1.jpg`, `mushrooms/c2.jpg`, `wingsgate/c2.jpg`). Nada parece "de outro jogo".
- **O jogador sempre se acha**: a aura azul, o anel nos pés e a etiqueta P1 funcionam mesmo no escuro e na lava (`darkmine/c4.jpg`, `lavatide/c2.jpg`). Não tirar isso ao mexer no HUD.
- **Balões de fala**: cream com contorno escuro, plaquinha colorida por quem fala e posição acima da cabeça, sem cobrir o rosto (`volcano/c3.jpg`, `goblinking/c2.jpg`, `webbridge/c2.jpg`). Respeitam a faixa do HUD (`speech.ts:7`).
- **Maré legível**: o terreno submerso fica translúcido sob a água, e dá para ver o que é chão e o que vai afundar (`hightide/c3.jpg`).
- **Barra do chefe em 3 partes** com nome e título claros, e cores próprias por chefe (`gnollking/c3.jpg`, `finale/c1.jpg`). Telas de menu em pé (Diário, Save, Trocar botões, Poderes do duelo) com boa hierarquia e contraste (`capturas/telas/journal_retrato.jpg`, `slots_retrato.jpg`, `remap_retrato.jpg`).
