# Rodada 3: achados de qa-visual (leitura da cena e direção de arte)

Lentes: Lemarchand (atenção reflexa e executiva) e pilar P5 (pequeno e caloroso).
Evidência: `validacao/qualidade/rodada-3/` (28 telas e 21 fases, coletadas no commit 7212a3c). Para o coop uso
`validacao/arte/rodada-2-depois/coop/`, capturado às 12:39 de hoje sobre o código de 34ff4c9 com a arte da rodada 2
(é a evidência mais nova do modo). Salvo indicação, os caminhos de captura abaixo são relativos a `validacao/`.
O jogo não foi rodado. Conferi cada achado no código da working tree (HEAD 40ddceb).

**Fechados na rodada 2 e conferidos agora (não voltam):**
- VIS-01, inimigos no escuro: `src/game/haunt.ts:33-50` e `:417` abrem `foeGlows` (r 34, alcance 520 px, tiros r 20). Em `qualidade/rodada-3/fases/capturas/darkmine/c2.jpg` o ladrão (x≈220) e o troll de `c4.jpg` (x≈370) aparecem. Só o ladrão de `c4` (x≈100, 540 px longe) continua escuro, como o projeto pede.
- VIS-08, lampejo: `src/scenes/GameScene.ts:48-49` (`MEMORY_PLATE`, `MEMORY_VEIL` 0,45) e `:1841`.
- VIS-13, fumaça: `GameScene.ts:5097` (`DEPTH.fighters - 1`, alpha 0,7, com tinta).
- VIS-12, em parte: o ESC da Vila agora cabe (`VillageScene.ts:601`, escala 0,75), e o "XAMÃ HEX (DE LONGE)" já não encosta no "III" (`qualidade/rodada-3/fases/capturas/gnollking/c3.jpg`, `sharkking/c3.jpg`).
- Fios da ponte de teia: a arte resolveu na R2-15 (`src/game/sea.ts`), depois da coleta. A captura `webbridge/c2.jpg` ainda é de antes.

São 12 achados: **2 S2, 7 S3 e 3 S4**. Quatro são novos e vêm do coop (VIS-15 a VIS-18). Os outros oito ficaram
abertos desde a rodada 1 ou 2.

### VIS-15 (novo, coop) — O aviso "PICO: SEGURE F" e o anel do balão saem da tela e ficam por cima da etiqueta P1
- Lente: Lemarchand (texto por cima de texto) / PENS (relação)   Camada MDA: estética
- Gravidade: S2   Alcance: todas as fases do coop e a luta do troll, sempre que alguém vira osso-balão   Custo estimado: P
- Evidência: em `arte/rodada-2-depois/coop/coop_3-c2-entrada.png`, o balão de Pico ficou fora da câmera, na borda esquerda. O aviso para Bolota aparece cortado como "…E ENTER" (x 0-95, y≈355), e do anel não se vê nada. Em `arte/rodada-2-depois/coop/11-balao-reanimar.png`, "PICO: SEGURE F" (y≈333) cobre a etiqueta "P1" de Pico (só aparece a ponta em x≈110-130) e é azul `#2f86e0` sobre a mina escura. O código é `src/ui/coophud.ts:256-262`: `setPosition(x, y - r - 12)` sem limitar à tela, e nada desvia da etiqueta do lutador (`src/game/Fighter.ts:1070`, depth `DEPTH.fx + 1`).
- Por quê: é a única instrução de uma regra nova do coop (salvar o parceiro), com prazo. Se ela sai da tela ou se embaralha com a etiqueta, o jogador perde a vida da dupla sem ter lido o que fazer. Isso fere P2 ("morrer é culpa do jogador") e a meta "texto por cima de texto = 0 telas".
- Proposta: em `updateBalloons`, depois de `setPosition`, limitar o x a `[w/2 + 12, W - w/2 - 12]` e o y a abaixo da faixa do HUD. Se o balão estiver fora da câmera, desenhar o anel na borda com uma seta `◀`/`▶` na cor do dono (e o aviso ao lado dela). Pôr o aviso **abaixo** do anel (`y + r + 14`, origem `(0.5, 0)`), longe da etiqueta, que fica em cima. Dar ao texto o contorno `#10223a` de 8 px que o HUD usa e trocar a cor por `#fff7dc`, mantendo só o nome na cor do parceiro (ver VIS-16).   Dono sugerido: estetica

### VIS-09 — HUD da fase: "PLAYER 1" em inglês, enorme e sobre a água ou a lava (3ª rodada aberta)
- Lente: Lemarchand (atenção reflexa) / P5   Camada MDA: estética
- Gravidade: S2 (era S3; sobe porque está em 21 de 21 fases capturadas e é texto em inglês num jogo em português)   Alcance: todas as fases a pé e de voo, e a tela Poderes do Duelo   Custo estimado: P
- Evidência: o bloco disco + "PLAYER 1" + RESERVA ocupa ≈500×160 px no canto de baixo à esquerda em `qualidade/rodada-3/fases/capturas/shore/c1.jpg`, `volcano/c3.jpg` (em cima da lava), `lilypads/c2.jpg` e `hightide/c3.jpg` (em cima da água). No voo (`plane/c4.jpg`, `stormflight/c5.jpg`) o bloco fica compacto, mas o rótulo continua em inglês. O código não mudou: `src/game/Hud.ts:52-64` (y `H-86`, r 74, fonte 44 px) e `:111` (a RESERVA vai depois do nome). O nome vem de `playerName()` (`src/game/names.ts:65-69`) por `GameScene.ts:371-373`. Também em `src/scenes/LoadoutScene.ts:148` (`'PLAYER 1' : 'PLAYER 2'` fixo).
- Por quê: é o elemento mais chamativo da tela, não muda decisão nenhuma, disputa o olho com a zona que mata e está em inglês (P5, acabamento). O coop já mostra que dá para fazer certo: "PICO"/"BOLOTA" no mesmo lugar (`arte/rodada-2-depois/coop/coop_boss-luta-2.png`).
- Proposta: no modo história com 1 jogador, rótulo `tr('OSSIAN')` (ou nada), fonte 30 px, r 56. RESERVA colada ao disco (`bx = ax + r + 14 + size/2`), para o bloco não passar de x≈330. No Loadout, usar `tr('JOGADOR 1')`/`tr('JOGADOR 2')`. No versus fica como está.   Dono sugerido: estetica

### VIS-16 (novo, coop) — Textos do HUD do coop na cor do jogador somem no céu: "DE OLHO EM PICO" a 1,55:1
- Lente: Lemarchand / Game Accessibility Guidelines (contraste)   Camada MDA: estética
- Gravidade: S3   Alcance: luta do Troll do Vau (aviso de alvo), "Esperando X…", aviso do balão   Custo estimado: P
- Evidência: em `arte/rodada-2-depois/coop/coop_boss-luta-2.png`, "DE OLHO EM PICO" (x 575-705, y≈158) sai azul `#2f86e0` sobre o céu verde-água `rgb(75,183,176)`. Medi **1,55:1**, em 16 px de `BODY_FONT` com contorno de 5 px, e quase não se lê. O código é `src/ui/coophud.ts:184` (16 px deitado) e `:318` (`setColor(PLAYER_HEX[target])`). O mesmo padrão está em `:261` (aviso do balão) e `:299` ("Esperando…"). `PLAYER_HEX` está em `src/ui/devices.ts:7`.
- Por quê: "de olho em quem" é a informação que diz quem precisa defender. A meta do PLANO §6 é contraste de HUD ≥ 4,5:1, e o texto também depende só de cor.
- Proposta: texto `#fff7dc` com contorno `#10223a` de 6 px, em 20 px deitado. Só o nome vai numa plaquinha na cor do jogador, como a etiqueta dos balões de fala (`src/game/speech.ts:55`), ou ganha o ícone `coop_mark_p1/p2` ao lado. Aplicar o mesmo em `:261` e `:299`.   Dono sugerido: estetica

### VIS-17 (novo, coop) — O "!" do alvo do troll fica em cima da etiqueta P1, e o troll em 1,25× fura a escala
- Lente: Lemarchand (dois sinais no mesmo ponto) / P5 (escala)   Camada MDA: estética
- Gravidade: S3   Alcance: luta do Troll do Vau (coop_boss), em toda investida e pancada   Custo estimado: P
- Evidência: em `arte/rodada-2-depois/coop/coop_boss-luta-2.png`, o "!" de `coop_target` (x≈900, y≈365) fica colado embaixo do "P1" (y≈328). Os dois estão sobre o rosto do troll, e a meia-lua azul (x 830-930) cobre o resto de Pico. O código é `src/game/coopboss.ts:558` (`tv.top - 40`), contra a etiqueta em `src/game/Fighter.ts:1070` (`feet - max(head, labelHeight) - 22`): os dois marcadores disputam a mesma altura acima da cabeça. O troll está em `setScale(1.25)` (`coopboss.ts:477`), com o pixel 1,25× maior que o dos jogadores. A arte da rodada 2 manteve isso no backlog (`docs/arte/rodadas/2/PRIORIDADES.md`, Backlog 1).
- Por quê: o jogador precisa ver num relance "o troll vai em mim". Com o aviso misturado à própria etiqueta e ao corpo do chefe, o sinal perde força (P2). A escala fracionada é o tipo de detalhe que denuncia "outro jogo" (P5).
- Proposta: pôr o `coop_target` acima da etiqueta (`tv.top - 40 - 34`, ou ler `labelHeight` do lutador) **ou** trocar a própria etiqueta do alvo por uma versão piscando em amarelo `0xffe066`, que dá um sinal só, sem empilhar. A escala do troll fica com a equipe do coop (caixa `TROLL`).   Dono sugerido: estetica

### VIS-04 — Mapa do mundo em pé: o anel tapa "ILHAS DA MARÉ" e as áreas da direita saem da tela (3ª rodada)
- Lente: Lemarchand (atenção executiva) / PLAY   Camada MDA: estética
- Gravidade: S3   Alcance: mundo em pé, em toda visita   Custo estimado: P
- Evidência: `qualidade/rodada-3/capturas/telas/world_retrato.jpg`: o anel amarelo corta "ILHAS DA MARÉ" ao meio (y≈1090). "REINO DAS ASAS" e "SANTUÁRIO DO XA…" saem pela borda direita (x≈1080), e o castelo do Reino das Asas também. No código, o anel continua na profundidade 18 (`src/scenes/WorldScene.ts:184`), e em pé o zoom é calculado só pela altura (`WorldScene.ts:150-154`: `Clamp(band / MH, 1, 1.8)`, sem olhar a largura).
- Por quê: fica tapado justamente o nome da área escolhida. As áreas cortadas parecem erro na tela que mais se vê depois do menu.
- Proposta: plaquinha da área selecionada acima do anel (profundidade 19), ou o anel atrás das plaquinhas (10,5). Em pé, `zoom = Math.min(band / MH, this.scale.width / MW)`, com rolagem horizontal se ainda faltar largura.   Dono sugerido: estetica

### VIS-05 — Primeira fase: o figurante rosa tapa a placa "[F] GOLPEIA" e os figurantes parecem Ossian (3ª rodada)
- Lente: Lemarchand (atenção reflexa) / P2   Camada MDA: estética
- Gravidade: S3   Alcance: `p_vila`, a primeira fase do jogo   Custo estimado: P
- Evidência: `qualidade/rodada-3/fases/capturas/p_vila/c4.jpg`: o esqueleto rosa (x 60-130) fica na frente de "[F] GOLPEIA. / [Q] SEGURA O GOLPE." e cobre metade das duas linhas. Em `p_vila/c1.jpg`, quatro figurantes com espada e escudo iguais aos de Ossian ocupam o centro da tela, e o azul-claro (x≈760) é o mais parecido com o jogador. Código: `src/scenes/GameScene.ts:558-570` (tom `0xa0d8ff`, alpha 0,95, `DEPTH.fighters - 3`, acima das placas em `DEPTH.deco`, `src/game/level.ts:4827`).
- Por quê: na fase que ensina a ler a cena, a regra fica tapada e o jogador vê vários "eus".
- Proposta: profundidade `DEPTH.deco - 0.5` (atrás das placas), alpha 0,6, escala 0,85 e sem o `0xa0d8ff`. Pular os tiles a menos de 2 de `level.signSpots`.   Dono sugerido: estetica

### VIS-06 — A placa de dica do voo encosta na montaria e esconde quem entra (3ª rodada)
- Lente: Lemarchand / Fluxo   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases de voo (abertura de cada uma)   Custo estimado: P
- Evidência: em `qualidade/rodada-3/fases/capturas/plane/c4.jpg`, a placa (x 22-466, y 126-226) toca o anel da montaria (topo em y≈212). O inimigo de brasa (x≈330, y≈290) fica colado no anel, atrás da placa e da asa. Código: `src/game/shmup.ts:715-735` (canto de cima à esquerda, `left + 24`, `top + 56`, `DEPTH.hud - 1`, 5,2 s), com a montaria nascendo em `left + 200` (`shmup.ts:690`).
- Por quê: a dica tapa a ação no lugar e no momento em que o jogador começa a se mexer.
- Proposta: centrar a placa no alto (`camX - w/2`, `top + 56`) ou embaixo no centro, acima do MENU, com fundo `#10223a99`.   Dono sugerido: estetica

### VIS-07 — Céu de Brasa monocromático: as nuvens finas onde se pisa são do mesmo pêssego das nuvens do fundo (3ª rodada)
- Lente: Lemarchand (figura e fundo) / P5   Camada MDA: estética
- Gravidade: S3   Alcance: Céu de Brasa (≈10 fases, a pé e de voo)   Custo estimado: M
- Evidência: em `qualidade/rodada-3/fases/capturas/emberclouds/c2.jpg`, as plataformas finas (x 265-890, y 345-490) são pêssego claro sobre as nuvens pêssego do fundo (x 650-1200, y 280-360). Elas se distinguem só pelo contorno fino. Em `plane/c4.jpg` medi o inimigo de brasa `rgb(124,28,30)` contra o céu em **3,2:1**: ele se lê de perto, mas é vermelho-escuro sobre laranja e some atrás do anel. Para comparar, `stormflight/c5.jpg` (abelhas amarelas no azul) se lê de longe.
- Por quê: o chão onde se pisa precisa ganhar da nuvem decorativa, e a ameaça precisa ganhar do céu.
- Proposta: nuvens de fundo do tema 25% mais escuras e dessaturadas (ou alpha 0,7). Borda escura de 2 px embaixo das plataformas finas. Contorno claro `#ffe9b8` de 1 pixel de arte nos inimigos de brasa.   Dono sugerido: estetica

### VIS-18 (novo, coop) — A escada do coop tapa o começo da placa de ensino ("…M SOBE NA CABEÇA DO OUTRO")
- Lente: Lemarchand / Kishōtenketsu (ensinar)   Camada MDA: estética
- Gravidade: S3   Alcance: `coop_1` cenário 2 (a regra do degrau); pode repetir onde a placa caia perto de uma escada   Custo estimado: P
- Evidência: em `arte/rodada-2-depois/coop/coop_1-c2-entrada.png`, a placa (x 118-345, y 345-425) começa embaixo da escada de corda (x 60-130). A primeira linha aparece como "…M SOBE NA CABEÇA DO OUTRO." O texto pedido é "Um sobe na cabeça do outro." (`src/game/coopLevels.ts:65`). A placa vai em `DEPTH.deco` (`src/game/level.ts:4827`) e pode ser empurrada para longe do nascimento (`level.ts:4790-4800`), sem olhar as escadas que `src/game/puzzle.ts:167-173` desenha depois. Em `coop_3-c2-entrada.png` a placa encosta na escada, mas ainda não fica coberta.
- Por quê: é a placa que ensina a regra nova do cenário (o degrau). Com a primeira palavra tapada, a frase vira enigma.
- Proposta: em `puzzle.ts`, depois de pôr as escadas, se alguma escada cair a menos de `w/2 + 40` do centro de uma placa, empurrar a placa para o outro lado. Mais simples: placa em `DEPTH.deco + 1` e a arte da escada abaixo dela, porque a escada no fundo não precisa ficar na frente do texto.   Dono sugerido: estetica

### VIS-10 — As teias do teto continuam atrás dos pontos de cenário e do contador de vidas
- Lente: Lemarchand / PLAY   Camada MDA: estética
- Gravidade: S4   Alcance: Caverna das Teias (`queen`, `webbridge` e as outras do tema `web`)   Custo estimado: P
- Evidência: em `qualidade/rodada-3/fases/capturas/webbridge/c2.jpg`, a teia branca (x 445-640, y 0-150) fica atrás dos pontos de cenário (x 580-700). Em `queen/c3.jpg`, a teia da direita (x 1020-1220) cruza o ícone de caveira do "×∞" (x≈1182), e a do meio fica atrás dos pontos. Código igual: teias sorteadas em y 60-140 em qualquer x (`src/game/backdrop.ts:102`) e pontos sem fundo (`src/game/Hud.ts:88-99`).
- Por quê: a leitura de relance do HUD perde para o enfeite no contraste.
- Proposta: no sorteio de `backdrop.ts:102`, pular x entre `W/2 ± 140` e x > `W - 180`. Ou pôr uma pílula `0x10223a` com alpha 0,55 atrás dos pontos e do contador.   Dono sugerido: estetica

### VIS-14 — Fumaça dos vulcões em pixel 4-6× maior que o resto (mistura de densidade)
- Lente: P5 (coerência com o Tiny Swords)   Camada MDA: estética
- Gravidade: S4   Alcance: Forja Vulcânica (`volcano`, `lavatide` e as outras do tema de lava)   Custo estimado: P
- Evidência: em `qualidade/rodada-3/fases/capturas/volcano/c3.jpg`, a fumaça dos dois vulcões (x 200-330 e x 810-1000, topo) tem "pixels" de ≈8-12 px, contra ≈2-3 px nos personagens e no próprio vulcão. Código: `src/game/level.ts:4097-4105` (partículas `vsmoke_*` com `scale` subindo de 1 até 2), sobre texturas `Px` de 10-22 px (`src/ui/pixelart.ts:425-429`). A escala fracionada e crescente estica o pixel.
- Por quê: um elemento grande e borrado bem no alto da tela é o que mais denuncia "asset de outro jogo" (P5).
- Proposta: gerar `vsmoke_*` já no tamanho final, com `toTexture(..., 3)`, e emitir com `scale` fixo 1, fazendo a fumaça crescer pela troca 2 → 1 → 0 (três tamanhos) em vez de esticar. A arte nomeou o mesmo ponto como EFX2-11 `vsmoke` (backlog).   Dono sugerido: estetica

### VIS-12 — Acabamento: "100%" fora do painel, dica do mapa partida, "EMPÓRIO" na rocha, COMPRAR saindo da caixa, cartões do coop vazios
- Lente: P5 (acabamento) / PLAY   Camada MDA: estética
- Gravidade: S4   Alcance: Configurações (deitado), mapa da área (em pé), Vila (em pé), Empório (em pé), escolha da dupla do coop (em pé)   Custo estimado: P
- Evidência:
  - `qualidade/rodada-3/capturas/telas/settings_paisagem.jpg`: "100%" do Tremor da tela (y≈580) fica em cima da borda de baixo do painel. Valor de `fmt` em `src/scenes/SettingsScene.ts:29`.
  - `qualidade/rodada-3/capturas/telas/map_retrato.jpg`: "…ELE ENCALHA. ◀" numa linha e "▶ ESCOLHER · ENTER / A / TOQUE…" na outra. Em pé, os botões ◀ ▶ grandes já estão embaixo, então a linha de atalhos sobra.
  - `qualidade/rodada-3/capturas/telas/village_retrato.jpg`: a plaquinha "EMPÓRIO" fica na rocha (y≈1158), longe da casa. `src/scenes/VillageScene.ts:350` usa `GY + 70`.
  - `qualidade/rodada-3/capturas/telas/shop_retrato.jpg`: o botão COMPRAR (y 1585-1700) atravessa a borda de baixo do painel de descrição (y≈1700).
  - `arte/rodada-2-depois/coop/cel-em-pe-dupla.png`: Pico e Bolota têm ≈200 px de altura em cartões de 530×1000. Mais de 70% do cartão fica vazio, e a descrição fica longe do bicho.
- Por quê: é nos menus, na Vila e no Empório que o "pequeno e caloroso" aparece como acabamento.
- Proposta: valor do slider na linha do título da opção. Mapa em pé, só a sinopse. "EMPÓRIO" em `GY - 10`. Em pé, o painel do Empório cresce 40 px ou o botão sobe 40 px. Nos cartões do coop em pé, bicho em 3× (escala inteira) e descrição logo abaixo dele.   Dono sugerido: estetica

## Lacunas da evidência (para o coletor, não são achados)
- **O jogador aparece translúcido em quase todas as capturas de fase** (`lizardking/c3.jpg`, `mushrooms/c3.jpg`, `emberclouds/c2.jpg`). O coletor fixa `invulnUntil = 1e12` (`scripts/qualidade/coletar.cjs:85`), e `Fighter.ts:676` pisca o sprite a 0,35 enquanto o jogador está invulnerável. Por isso não dá para medir o contraste do jogador contra cada fundo. Peço que o coletor desligue o piscar (`invulnerable` só na lógica) ou capture no quadro aceso.
- `emberclouds/c4.jpg` pegou o lampejo no meio do fade (plaquinha e texto a ≈40%). Não é defeito do jogo, porque a R2-05 foi conferida, mas a captura não serve para medir o contraste final.
- `stormflight/c5` foi recapturada e está boa (pendência da rodada 2 fechada).
- O coop (`coop_1..3`, `coop_boss`, telas da dupla e do mapa) e o coop online **não estão no pacote da rodada 3**. Usei as capturas da verificação de arte. A coleta da rodada 4 deve incluí-los, em pé e deitado.
- Continuam faltando quadros de combate no meio do golpe inimigo (pose de aviso e brilho). Sem eles, não dá para julgar o aviso contra cada fundo.

## O que está bom
- **Escuro com inimigos legíveis**: os furos de luz por inimigo e projétil da R2-06 funcionam sem matar o clima (`qualidade/rodada-3/fases/capturas/darkmine/c2.jpg`, ladrão em x≈220, e `c4.jpg`, troll em x≈370). Não aumentar o raio.
- **Pele de pixel do coop**: Pico de túnica azul e Bolota de gorro vermelho, balão de caveira com anel em quadradinhos, ossos cruzados no HUD e meia-lua na cor do alvo (`arte/rodada-2-depois/coop/coop_boss-luta-2.png`, `11-balao-reanimar.png`). Tudo segue o Tiny Swords, com contorno e escala inteira. O HUD do coop com "PICO"/"BOLOTA" é o modelo para o VIS-09.
- **Faixa "MARÉ BAIXA: ATAQUE AGORA!" e barras de chefe em 3 partes**, com cor própria por chefe e a fala do Xamã "de longe" já fora da barra (`sharkking/c3.jpg`, `gnollking/c3.jpg`, `lizardking/c3.jpg`).
- **Balões de fala**: creme, contorno escuro, plaquinha na cor de quem fala, presos dentro da tela e fora da faixa do HUD (`src/game/speech.ts:59-93`; `volcano/c3.jpg`, `webbridge/c2.jpg`, `arte/rodada-2-depois/coop/cel-em-pe-fase.png`).
- **Contraste de referência no voo noturno**: abelhas amarelas no céu azul e a lua com halo que não esconde o inimigo (`stormflight/c5.jpg`). Paleta e contorno das fases a pé seguem coerentes em todos os mundos (`mushrooms/c3.jpg`, `wingsgate/c3.jpg`, `lizardking/c3.jpg`).
