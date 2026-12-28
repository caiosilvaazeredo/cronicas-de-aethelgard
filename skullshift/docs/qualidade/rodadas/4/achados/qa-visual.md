# Rodada 4: achados de qa-visual (leitura da cena e direção de arte)

Lentes: Lemarchand (atenção reflexa e executiva) e pilar P5 (pequeno e caloroso).
Evidência: `validacao/qualidade/rodada-4/` (36 telas e 21 fases, coletadas no commit 0091dcb). A árvore de trabalho já
tem o coop v1.2 e a arte da rodada 3, que essa coleta não mostra. Para o código novo usei
`validacao/arte/rodada-3-depois/` (capturas das 19:13 de hoje, depois da coleta: 10 do coop e 8 fases). Os caminhos
abaixo são relativos a `validacao/`. Os robôs (`robos/`) ainda não estavam prontos. Não rodei o jogo. Conferi cada
achado no código atual da árvore de trabalho.

**Fechados e conferidos no código atual (não voltam):**
- VIS-14, fumaça do vulcão: `src/game/level.ts:4193` emite `vsmoke_*` com `scale` 1 fixo, e a textura nova é cinza-clara (`arte/rodada-3-depois/fases/capturas/volcano/c3.jpg`).
- VIS-15 e VIS-16, aviso e anel do balão: R3-06 e R3-07 (≥ 4,5:1). Agora o anel também desvia dos balões de fala (`src/ui/coophud.ts`, `balloonSpot(..., talk)` e `speechRects()`).
- VIS-17, 1ª parte: o "!" do alvo subiu acima da etiqueta (`src/game/coopboss.ts:559`, `tv.top - 40 - 34`). O troll em 1,25× (`coopboss.ts:477`) continua no backlog da arte, porque o arquivo está travado.
- VIS-07, maior parte: o chão de nuvem agora é de pixel, com degrau e contorno, e ganha das nuvens do fundo (`arte/rodada-3-depois/fases/capturas/emberclouds/c2.jpg`, `wingsgate/c0_entrada.jpg`).
- O HUD (disco, pontos e RESERVA) e as etiquetas e anéis dos jogadores já são de pixel (`src/game/Hud.ts`, `src/game/Fighter.ts`, `makeMarkerArt`). Só o rótulo continua aberto (VIS-09).

São 11 achados: **1 S2, 7 S3 e 3 S4**. Quatro são novos (VIS-19 a VIS-22), três deles do coop.

### VIS-09 — "PLAYER 1" em inglês e enorme no HUD da história (4ª rodada aberta)
- Lente: Lemarchand (atenção reflexa) / P5   Camada MDA: estética
- Gravidade: S2   Alcance: todas as fases a pé e de voo do modo história, mais o Loadout   Custo estimado: P
- Evidência: `qualidade/rodada-4/fases/capturas/p_vila/c4.jpg`, `plane/c4.jpg` e `stormflight/c2.jpg` (código velho). No código novo continua igual: em `arte/rodada-3-depois/fases/capturas/emberclouds/c2.jpg` e `volcano/c3.jpg`, o disco agora é de pixel, mas "PLAYER 1" (x 190-405, y 615-660) fica em cima da nuvem onde se pisa e da lava. O rótulo vem de `p.name` em `src/game/Hud.ts:80-86` (fonte grande, contorno 8), que vem de `playerName()`/`defaultName()` (`src/game/names.ts:65-69`). Também está em `src/scenes/LoadoutScene.ts:148` (`'PLAYER 1' : 'PLAYER 2'` fixo). O coop já faz certo: "PICO"/"BOLOTA" (`arte/rodada-3-depois/coop/coop_1-c0.png`).
- Por quê: é o texto mais chamativo da tela, está em inglês num jogo em português e não muda decisão nenhuma (P5, acabamento). Está em 21 de 21 fases.
- Proposta: no modo história com 1 jogador, usar `tr('OSSIAN')` e fonte 30 px, com a RESERVA colada ao disco. No Loadout, `tr('JOGADOR 1')`/`tr('JOGADOR 2')`. O versus fica como está.   Dono sugerido: estetica

### VIS-19 (novo, coop) — As placas de pressão do Vau quase somem na areia e nada as liga ao portão
- Lente: Lemarchand (atenção executiva) / Kishōtenketsu (ensinar)   Camada MDA: estética
- Gravidade: S3   Alcance: `coop_2` c0 e c3 (3 placas por portão) e `coop_1` c4   Custo estimado: P
- Evidência: em `arte/rodada-3-depois/coop/coop_2-pares.png` e `coop_2-pares-b.png`, as três placas (x 197-252, 580-636 e 836-892, y≈398-410) são barrinhas de latão de ≈56×12 px sobre a areia bege. Parecem item largado. A placa de ensino diz "Um segura a placa. O outro passa", mas não se vê qual é a placa nem de qual portão ela é. Código: `src/ui/pixelart.ts:1439-1474` (`plate_up`/`plate_down`, `Px(28, 8)` em escala 2, latão `0xffe066`/`0xd8a530`, quase o tom da areia), `src/game/puzzle.ts:215` (só a imagem, sem nenhum elo com o `gate` daquela placa) e `src/game/coopLevels.ts:203-209` (3 placas para `g0` e 3 para `g3`).
- Por quê: a regra nova do cenário é "um fica na placa". Se a placa não se destaca do chão, a dupla procura a solução em outro lugar (C1/C2 do GDD-COOP, aprender olhando).
- Proposta: uma fileira de base escura `0x3a2412` sob a laje (2 px de arte), para separá-la da areia. Losango do meio na cor do portão (o mesmo engaste dos blocos) e uma setinha `▼` de pixel piscando acima das placas soltas, só enquanto o portão estiver fechado. Com a placa apertada, acender um aro de 1 px no `gate_top` correspondente. Só textura e posição, sem lógica nova.   Dono sugerido: estetica

### VIS-18 — A escada e o balão de fala tapam a placa que ensina o degrau (2ª rodada)
- Lente: Lemarchand / Kishōtenketsu (ensinar)   Camada MDA: estética
- Gravidade: S3   Alcance: `coop_1` c2 (a regra do degrau)   Custo estimado: P
- Evidência: no código novo, `arte/rodada-3-depois/coop/coop_1-c2.png`: a placa (x 118-345, y 345-425) continua começando atrás da escada de corda (x 60-130), e a 1ª linha fica "…M SOBE NA CABEÇA DO OUTRO". Agora o balão da Bolota (x 0-330, y 255-340) também encosta no topo da placa. A placa está em `DEPTH.deco` (`src/game/level.ts`), e as escadas de `src/game/puzzle.ts:167-173` vêm depois. O diff de `puzzle.ts` desta rodada só mexe no alpha dos blocos.
- Por quê: com a primeira palavra tapada, a frase que ensina a regra do cenário vira enigma.
- Proposta: placa em `DEPTH.deco + 1`, ou empurrar a placa para longe da escada quando ficar a menos de `w/2 + 40` do centro dela (`puzzle.ts`, depois de pôr as escadas).   Dono sugerido: estetica

### VIS-20 (novo, coop) — O selo "PASSA: ." da Bolota não se lê
- Lente: Lemarchand (atenção reflexa) / Game Accessibility Guidelines   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases do coop com a Bolota no teclado (predefinição 2)   Custo estimado: P
- Evidência: em `arte/rodada-3-depois/coop/coop_1-c0.png`, `coop_1-c1.png`, `coop_1-c3.png` e `coop_2-pares.png`, o selo sob o retrato da direita (x≈1150-1225, y≈704) é "PASSA: .". O ponto tem 2-3 px e some no contorno. O do Pico, "PASSA: R", se lê. Código: `src/ui/coophud.ts:50-54` (`passSeal` usa o nome da tecla como vem) e `src/game/buttons.ts:52` (`keyName`).
- Por quê: o selo foi a correção S1 da R3-01 ("tecla do passe sob o retrato"). Para a P2 no teclado ele não diz nada, e o passe é a regra central do coop.
- Proposta: em `passSeal`, mostrar a tecla dentro de uma tecla de pixel (como os selos `ESC`/`ENTER` dos botões) e dar nome aos sinais: `.` → `tr('PONTO')`, `,` → `tr('VÍRGULA')`, `/` → `tr('BARRA')`. Textos em PT/EN no `i18n-qa-estetica.json`.   Dono sugerido: estetica

### VIS-21 (novo) — A teia que prende o jogador é uma bola branca que cobre ele e o chefe
- Lente: Lemarchand (efeito que esconde a ação) / P5 (escala inteira)   Camada MDA: estética
- Gravidade: S3   Alcance: Caverna das Teias (`queen` e as fases com `web_ball`); a rede (`net_ball`) usa o mesmo caminho   Custo estimado: P
- Evidência: em `arte/rodada-3-depois/fases/capturas/queen/c3.jpg`, uma mancha branca de ≈135×115 px (x 640-775, y 335-450) cobre o Ossian inteiro e o rosto da Rainha. É o ponto mais claro da tela, e o pixel dela é 3× maior que o do resto. Código: `src/scenes/GameScene.ts:4144` (`rootPlayer`: `setScale(tex === 'web_ball' ? 2.2 : 1.6)`, alpha 0,85, `DEPTH.fighters + 0.5`), sobre a textura que já sai em escala 3 (`src/ui/pixelart.ts:1025`). Dá 6,6× de pixel, fracionado.
- Por quê: enquanto está preso, o jogador precisa ver a própria pose e o golpe do chefe chegando para defender assim que soltar (P2). A bola tapa justamente isso.
- Proposta: escala 1 (o tamanho da textura de 3×), alpha 0,6, `DEPTH.fighters - 0.5` (atrás do corpo, na frente da sombra) e posição em `p.feet - 24`, para cobrir as pernas. Assim lê-se "preso" sem esconder a caveira. A frase "PRESO NA TEIA!" fica como está.   Dono sugerido: estetica

### VIS-04 — Mapa do mundo em pé: o anel tapa "ILHAS DA MARÉ" e as áreas da direita saem da tela (4ª rodada)
- Lente: Lemarchand (atenção executiva) / PLAY   Camada MDA: estética
- Gravidade: S3   Alcance: mundo em pé, em toda visita   Custo estimado: P
- Evidência: `qualidade/rodada-4/capturas/telas/world_retrato.jpg`: o anel amarelo corta "ILHAS DA MARÉ" (y≈1090), e "REINO DAS ASAS" e "SANTUÁRIO DO XA…" saem pela borda direita. `src/scenes/WorldScene.ts` não mudou: o anel está na profundidade 18 (`:184`) e o zoom em pé só olha a altura (`:150-154`).
- Por quê: fica tapado o nome da área escolhida, na tela que mais se vê depois do menu.
- Proposta: anel atrás das plaquinhas (10,5) e, em pé, `zoom = Math.min(band / MH, this.scale.width / MW)`.   Dono sugerido: estetica

### VIS-05 — Primeira fase: o figurante rosa tapa "[F] GOLPEIA" e os figurantes parecem Ossian (4ª rodada)
- Lente: Lemarchand (atenção reflexa) / P2   Camada MDA: estética
- Gravidade: S3   Alcance: `p_vila`, a primeira fase do jogo   Custo estimado: P
- Evidência: `qualidade/rodada-4/fases/capturas/p_vila/c4.jpg`: o esqueleto rosa (x 60-130) fica na frente de "[F] GOLPEIA. / [Q] SEGURA O GOLPE." e corta as duas linhas. O código é o mesmo: `src/scenes/GameScene.ts:562-575` (tons incluindo `0xa0d8ff`, alpha 0,95, `DEPTH.fighters - 3`, acima das placas).
- Por quê: na fase que ensina os botões, a regra fica tapada e há vários "eus" na tela.
- Proposta: `DEPTH.deco - 0.5`, alpha 0,6, sem o `0xa0d8ff`, e pular os tiles a menos de 2 de `level.signSpots`.   Dono sugerido: estetica

### VIS-06 — A placa de dica do voo encosta na montaria e esconde quem entra (4ª rodada)
- Lente: Lemarchand / Fluxo   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases de voo, na abertura   Custo estimado: P
- Evidência: em `qualidade/rodada-4/fases/capturas/plane/c4.jpg` e `stormflight/c2.jpg`, a placa (x 22-466, y 126-226) toca o aro do morcego (topo em y≈212), e o inimigo de brasa passa atrás dela. No código novo a placa continua no canto: `src/game/shmup.ts:772` (`camX - halfView() + 24`, `top + 56`). A montaria nasce em `left + 200` (`shmup.ts:734`). O aro novo de pixel (`bat_shield`) tem o mesmo tamanho.
- Por quê: a dica tapa a ação no lugar e na hora em que o jogador começa a se mexer.
- Proposta: centrar a placa no alto (`camX - w/2`) ou embaixo no centro, acima do MENU.   Dono sugerido: estetica

### VIS-22 (novo, coop) — Telas da dupla em pé: setas ◀▶ dos dois cartões se encostam e o mapa sai pelas bordas
- Lente: P5 (acabamento) / Lemarchand   Camada MDA: estética
- Gravidade: S4   Alcance: escolha da dupla e mapa do coop, em pé   Custo estimado: P
- Evidência:
  - `qualidade/rodada-4/capturas/telas/coop_dupla_retrato.jpg`: o "▶" do Pico e o "◀" da Bolota se tocam no meio (x 510-570, y≈1115) e ficam fora dos cartões. O bicho continua com ≈200 px num cartão de ≈500×930, que fica mais de 70% vazio (resto do VIS-12). A linha de ajuda quebra em "T: / DIFICULDADE". Código: `src/scenes/CoopScene.ts:393` (`ax = cx ± max(name.width/2 + 50, colW/2 - 50)`: o nome "TECLADO · PREDEFINIÇÃO 1" empurra a seta para fora), `:371` (`sc = 2` também em pé) e `:381` (sombra `ellipse` lisa).
  - `qualidade/rodada-4/capturas/telas/coop_mapa_retrato.jpg`: a lança do Pico passa da borda em zigue-zague da esquerda (x≈5-20), e "O TROLL DO VAU" chega a x≈1065, por cima da borda direita. Código: `CoopScene.ts:432` (`span` 1000 em pé) e `:534` (walkers em `±46`).
- Por quê: é a primeira tela do modo, e é nela que o "pequeno e caloroso" aparece como acabamento.
- Proposta: em pé, setas presas dentro do cartão (`ax = cx ± (colW/2 - 50)`), com o nome do controle em 26 px; bicho em escala 3, com a descrição logo abaixo; sombra em `Px`. No mapa em pé, `span` 880 e nome do chefe com `wordWrap` 220.   Dono sugerido: estetica

### VIS-10 — As teias do teto continuam atrás dos pontos de cenário e do contador de vidas
- Lente: Lemarchand / PLAY   Camada MDA: estética
- Gravidade: S4   Alcance: Caverna das Teias e `coop_1` c3   Custo estimado: P
- Evidência: com a textura nova da R3-02, a teia continua sendo o ponto mais claro da caverna e fica atrás do HUD. Em `arte/rodada-3-depois/fases/capturas/webbridge/c2.jpg`, ela ocupa x 445-640, atrás dos pontos (x 575-705). Em `queen/c3.jpg`, a da direita cruza o "×∞" (x≈1180). Em `arte/rodada-3-depois/coop/coop_1-c3.png`, a bolha de item (x 580-640, y 40-100) também encosta nos pontos. A teia marca a aranha pendurada (`src/scenes/GameScene.ts:2892`, no x da aranha), então não dá para tirá-la de lugar. Os pontos não têm fundo (`src/game/Hud.ts`, `dotTexture`).
- Por quê: o HUD de relance perde o contraste para o enfeite.
- Proposta: uma pílula de pixel `0x10223a` com alpha 0,6 atrás da fileira de pontos e do contador de vidas (no `Hud.ts`/`UIScene.ts`), sem mexer na teia.   Dono sugerido: estetica

### VIS-12 — Acabamento: "100%" fora do painel, "EMPÓRIO" na rocha, COMPRAR na borda do painel (3ª rodada)
- Lente: P5 (acabamento)   Camada MDA: estética
- Gravidade: S4   Alcance: Configurações (deitado), Vila e Empório (em pé)   Custo estimado: P
- Evidência: `qualidade/rodada-4/capturas/telas/settings_paisagem.jpg`: "100%" (y≈580) fica em cima da borda de baixo do painel (`src/scenes/SettingsScene.ts:29`). `village_retrato.jpg`: "EMPÓRIO" na rocha (y≈1158), longe da casa (`src/scenes/VillageScene.ts:350`, `GY + 70`). `shop_retrato.jpg`: o COMPRAR (y 1605-1700) encosta na borda de baixo do painel de descrição (y≈1700). Nenhum dos três arquivos mudou.
- Por quê: é nos menus, na Vila e no Empório que o acabamento aparece.
- Proposta: valor do slider na linha do título; "EMPÓRIO" em `GY - 10`; no Empório em pé, o painel cresce 40 px.   Dono sugerido: estetica

## Lacunas da evidência (para o coletor, não são achados)
- **O coop continua fora do pacote** (`qualidade/rodada-4/fases/` não tem `coop_*`). Usei `arte/rodada-3-depois/coop/`. Ali, `coop_2-c0.png` e `coop_3-c0.png` mostram a tela de carga de "Ilhas da Maré", não a fase do coop. Ainda faltam a luta do troll (investida em 160, `coopboss.ts`), o `coop_2` c2 novo (vão de 10 tiles) e a visão da `coop_3`.
- O jogador continua translúcido nas capturas de fase (`scripts/qualidade/coletar.cjs:85`, `invulnUntil = 1e12`). Por isso ainda não dá para medir o contraste do jogador contra cada fundo.
- `qualidade/rodada-4/fases/capturas/stormflight/c2.jpg`: aparece um segundo Ossian com "P1", aura e anel parado na nuvem (x≈1180) enquanto o P1 voa no morcego. `setupShmup` esconde o corpo e as etiquetas (`GameScene.ts:3780-3781`), então é provável que seja o teleporte do coletor que dispara o resgate da nuvem (`GameScene.ts:2695`, `respawn` religa as etiquetas, `Fighter.ts:985`). Peço uma captura do voo sem teleporte para confirmar antes de tratar como defeito.
- Em pé com teclado (`pausa_retrato.jpg`), a faixa de baixo (y 1330-1920) fica vazia. Ela é dos botões de toque, que o coletor não liga. Peço capturas em pé com o toque ligado para julgar a sobreposição dos botões na fase.

## O que está bom
- **HUD e etiquetas em pixel**: disco em 3 tons com contorno, pontos de cenário em degrau, moldura da RESERVA com pregos, anel e escudo "1"/"2" nos pés e na cabeça (`arte/rodada-3-depois/coop/coop_1-c0.png`, `fases/capturas/gnollking/c3.jpg`). Agora o HUD segue o Tiny Swords; não voltar para `circle`/`ellipse`.
- **Retratos de Pico e Bolota no HUD do coop**, iguais ao bicho da fase (gorro vermelho da Bolota), com nome na cor do jogador (`coop_2-pares.png`).
- **Mapa do coop**: nós de pixel com anel creme ou ouro, trilha de quadradinhos e a caveira do Troll em 2×, o nó mais forte do mapa (`arte/rodada-3-depois/coop/mapa-paisagem.png`).
- **Chão de nuvem e fumaça**: a nuvem onde se pisa tem o mesmo pixel e degrau do `cloud_plank` e ganha do fundo; a fumaça do vulcão sobe clara e em escala 1 (`emberclouds/c2.jpg`, `wingsgate/c0_entrada.jpg`, `volcano/c3.jpg`).
- **Blocos desligados vazados** (contorno colorido a 0,45): lê-se de que cor é cada bloco e que ele não é chão (`arte/rodada-3-depois/coop/coop_1-c2.png`).
