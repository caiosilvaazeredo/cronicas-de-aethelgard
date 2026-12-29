# Achados: qa-interface (rodada 4)

Lentes: Heurísticas PLAY (usabilidade) e Lemarchand (atenção reflexa contra atenção executiva).

**Fontes**
- Pacote `validacao/qualidade/rodada-4/` (coleta no commit 0091dcb): `capturas/telas/*` (36 imagens, 1280×720 e 1080×1920, agora
  com escolha de modo, dupla e mapa do coop, sala online e pausa) e `fases/capturas/*` (21 fases). Os robôs (`robos/`) ainda não
  tinham terminado e não foram usados.
- Código atual (working tree, com coop v1.2 e arte rodada 3 ainda sem commit) em `src/scenes/`, `src/ui/`, `src/game/`. Conferi cada
  item no código atual antes de anotar. O que a arte já trocou (vidas e corações em pixel `UIScene.ts:1092-1165` e `makeLifeArt`,
  discos e pontos do HUD em pixel em `Hud.ts`, nós e trilha do mapa do coop `CoopScene.ts:432-520`, escudo e gomos do grito no voo
  `shmup.ts:117-158`, anel do aviso de balão desviando das falas `coophud.ts:102-123`) não entra aqui como problema.
- Não abri o jogo. Nenhum dos achados depende de uma tela que não esteja no pacote.

**Conferido como corrigido (não repito):** QI3-01 (a placa do passe cita "tecla sob o retrato ou PASSA", `coopLevels.ts:59`;
`buttons.ts:15,34-39` conhece `reserve`) e QI3-02 (aviso de espera do coop fora do banner, R3-06). A sala online já troca
"Player 1" por "Jogador N" (`OnlineScene.ts:43-50`).

**Continuam abertos do backlog da rodada 3:** QI3-03 a QI3-12, quase todos sem mudança de código. Viraram QI4-01 a QI4-04 e
QI4-07 a QI4-12. Os novos são QI4-05 e QI4-06.

---

### QI4-01: HUD solo: "PLAYER 1", em inglês, segue sendo o maior texto da tela (reincidente QI2-03/QI3-07, VIS-09)
- Lente: Lemarchand (atenção reflexa gasta no que não decide nada) / PLAY (estado do jogador visível)   Camada MDA: estética
- Gravidade: S2 (é assim no backlog: VIS-09/QI3-07 "S2 M")   Alcance: todas as fases do modo história e do livre, deitado e em pé   Custo estimado: P
- Evidência:
  - `rodada-4/capturas/telas/pausa_paisagem.jpg`, `fases/capturas/sharkking/c3.jpg`, `finale/c1.jpg`, `stormflight/c3.jpg`: "PLAYER 1"
    em 44 px com contorno (`src/game/Hud.ts:57`, `fontSize … '44px'`, 54 px em pé). Do outro lado da tela, as vidas viraram caveiras de
    pixel 3× (`UIScene.ts:1095-1105`), mas o "x ∞" continua com 24 px.
  - `pausa_retrato.jpg`: em pé, o nome ocupa metade da faixa de cima e as vidas ficam no canto oposto, depois do MENU e da RESERVA.
  - O nome é inglês nas duas línguas. A sala online já trata o "Player 1" como nome padrão e mostra "Jogador N" (`OnlineScene.ts:43-50`),
    então o mesmo jogador aparece com dois nomes diferentes.
- Por quê: sozinho, o nome não informa nada. Vidas e reserva, que mudam a partida, são as menores coisas da tela. O HUD do coop
  (retratos e "×8" no centro) já mostra como resolver.
- Proposta: com `players.length === 1` na história, esconder o nome (ou 22 px) e pôr as vidas ao lado do avatar, no mesmo bloco da
  RESERVA. Para o nome padrão, usar o mesmo `peerLabel` da sala ("Jogador 1" com `tr`). No Versus, manter como está.   Dono sugerido: estetica

### QI4-02: o jogo não pausa quando perde o foco, e no online a pausa não avisa que a partida continua (reincidente QI2-01/QI3-05, 3ª rodada)
- Lente: PLAY (interromper não pode punir; o estado do jogo fica claro)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as fases no celular; Versus e coop online   Custo estimado: P
- Evidência:
  - Ainda não existe `game.events.on(BLUR|HIDDEN)`. Os únicos ouvintes são `touch.ts:160-161` (soltam os toques) e `net/online.ts:37-39`
    (avisam a sala).
  - Online: `if (!g.net) g.scene.pause()` (`UIScene.ts:457`). O painel e o véu escuro (`pausa_paisagem.jpg`) não dizem que o jogo segue
    rodando. No coop online, ficar parado sob o menu gasta as vidas **da dupla**.
- Por quê: uma notificação no meio de um chefe vira morte que não é culpa do jogador (P2). No coop online, a morte é do amigo.
- Proposta: em `UIScene.create`, `this.game.events.on(Phaser.Core.Events.BLUR/HIDDEN, () => !g.net && !this.paused && this.openPause())`,
  e tirar o ouvinte no `shutdown`. No online, uma linha vermelha sob "PAUSA": "A partida continua: o amigo está jogando", e o painel sem
  véu.   Dono sugerido: dinamica

### QI4-03: coop: plaquinha de nome branca sobre creme ("PICO E BOLOTA") e branca sobre verde-claro (TROLL) (reincidente QI3-03)
- Lente: PLAY (quem fala precisa ser legível) / Game Accessibility (contraste)   Camada MDA: estética
- Gravidade: S3 (PLANO §6: contraste ≥ 4,5:1)   Alcance: toda fala `'both'` e toda fala do troll no coop   Custo estimado: P
- Evidência: o nome é sempre `color: '#ffffff'` (`src/game/speech.ts:50`) sobre a cor da placa (`:55`). A fala da dupla passa `0xfff7dc`
  (`GameScene.ts:1006-1011`), o que dá contraste de cerca de 1,05:1. O troll passa `0x7fae5a` (`:1005`), cerca de 2,5:1. Captura
  anterior da dupla: `validacao/coop/v1/volta3/coop2-c2-entrada.png`. O código da plaquinha não mudou desde então.
- Por quê: são as únicas falas do jogo em que não se lê quem está falando, e o troll é o chefe do modo.
- Proposta: o `SpeechBubble` escolhe a cor do nome pela luminância da placa (`#1d1a2b` quando a placa é clara). Para a dupla, também
  serve uma placa metade `PLAYER_TINT[0]`, metade `PLAYER_TINT[1]`.   Dono sugerido: estetica

### QI4-04: escolha de modo: sem VOLTAR no toque, 8 linhas coladas, "LIVRE · testes" à vista e a ajuda agora errada para o coop (reincidente QI3-04)
- Lente: PLAY (saída sempre visível; menu curto; instrução certa para a opção escolhida)   Camada MDA: estética
- Gravidade: S3   Alcance: tela por onde passam todos os modos   Custo estimado: P
- Evidência:
  - `rodada-4/capturas/telas/menu_modos_paisagem.jpg`: oito opções de 36 px com passo de 36 (`MenuScene.ts:20-31`). Elas se tocam, e as
    últimas quatro ficam em cima das casas e do capim. Nenhum botão VOLTAR; só ESC e B voltam (`:387`).
  - "LIVRE · testes", "OFICINA DE FASES" e "EDITOR DE FASES" lado a lado, sem nada que diga a diferença.
  - Novo: a ajuda fixa (`:357-363`) diz "Os dois começam como esqueleto" e "P1 = azul · P2 = vermelho", mesmo com "HISTÓRIA · 1 jogador"
    selecionado. No COOP isso é falso, porque a dupla começa como Pico (goblin) e Bolota (gnoma) (`coop_dupla_paisagem.jpg`). A frase
    "DEFESA no botão (Q, K, B)" ignora o P2 (SHIFT) e o toque.
  - `menu_modos_retrato.jpg`: em pé, o bloco de ajuda tem 7 linhas e passa por cima das pedras da água.
- Por quê: é a tela que decide o modo. Uma lista longa, sem saída no toque e com uma instrução errada para o modo novo confunde justamente
  quem chega pela primeira vez.
- Proposta: um `pillButton` "◀ VOLTAR" (ESC/B) no canto. Esconder "LIVRE" e "EDITOR DE FASES" fora do DEV. `OPT_GAP = 48` com uma faixa
  escura atrás da lista. Trocar a ajuda fixa por uma linha só, que muda com `select(i)`: "1 jogador · salva o progresso",
  "Pico e Bolota · uma dupla, vidas juntas"…   Dono sugerido: estetica

### QI4-05: coop, tela da dupla em pé: as setas ◀ ▶ dos dois cartões se encostam no meio, em cima da borda (novo)
- Lente: PLAY (alvos de toque distintos; está claro em que cartão se mexe)   Camada MDA: estética
- Gravidade: S3   Alcance: tela da dupla no celular em pé (é o caminho do coop no toque)   Custo estimado: P
- Evidência: `rodada-4/capturas/telas/coop_dupla_retrato.jpg`: o "▶" do P1 e o "◀" do P2 ficam colados em x≈525–550, os dois sobre a
  divisa dos cartões, e o "◀" do P1 sai pela borda esquerda. A posição é `cx + dir * max(name.width/2 + 50, colW/2 - 50)`
  (`CoopScene.ts:396-397`). Com o nome "TECLADO · PREDEFINIÇÃO 1" em 32 px, o primeiro termo vence e empurra a seta para fora do cartão.
  A linha de ajuda (`:91`) quebra e deixa "T:" sozinho no fim e "DIFICULDADE" na linha de baixo. Os cartões têm cerca de 1000 px de
  altura, com o bicho em escala 2 no meio e mais de 400 px vazios.
- Por quê: no toque, as setas são o único jeito de trocar o controle (`TEAM_HINT.touch`). Duas setas coladas de cartões diferentes geram
  toque no lugar errado.
- Proposta: em pé, prender as setas dentro do cartão (`min(…, colW/2 - 40)`) e quebrar o nome do aparelho em 2 linhas
  ("TECLADO" / "PREDEFINIÇÃO 1"), ou pôr as setas uma linha abaixo do nome. `TEAM_HINT.kb` em pé com `\n` antes de "X:". Bicho em
  escala 3 em pé.   Dono sugerido: estetica

### QI4-06: COMO JOGAR não ensina RESERVA nem PIQUE, e a placa do passe do coop depende da reserva (novo)
- Lente: PLAY (todas as ações têm explicação antes de serem cobradas)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: modo história e coop (o passe é a tecla de RESERVA)   Custo estimado: P
- Evidência: `rodada-4/capturas/telas/howto_retrato.jpg` e `howto_paisagem.jpg`: a legenda tem 6 ações (mover, pular, agachar, defender,
  atacar, pegar) para cada teclado (`HowToScene.ts:114-121`). RESERVA (R, ",", SELECT; `controls.ts:77,88,99,268-276`) e PIQUE (SHIFT,
  `:76`) não aparecem. As duas existem na troca de botões (`remap.ts:11-12`). A única pista da RESERVA é o selo de 13 px sob a caixinha do
  HUD (`Hud.ts:130`), e a placa do coop manda o jogador olhar para ela ("tecla sob o retrato", `coopLevels.ts:59`).
- Por quê: a reserva é um dos sistemas do P1 (guardar a forma) e, no coop, é o passe (C1). Ensinar só pelo selo do HUD exige atenção
  executiva no meio da ação.
- Proposta: na legenda, uma 7ª linha "Reserva" com a tecla (R / , / SELECT) e, no teclado completo, "Pique: SHIFT" na linha "Também:"
  (`:197`). No controle, SELECT na lista à direita (`:238-243`).   Dono sugerido: estetica

### QI4-07: lutas de chefe: fala do Xamã dentro da janela "MARÉ BAIXA: ATAQUE AGORA!" e "BARRA 1/9" sobre uma barra de 3 partes (reincidentes QI3-06 e QI3-11)
- Lente: Lemarchand (texto para ler competindo com aviso de reflexo) / PLAY (progresso legível)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: chefes com falas em `beats.ts`; luta final   Custo estimado: P
- Evidência:
  - `rodada-4/fases/capturas/sharkking/c3.jpg`: o balão de 3 linhas "NÃO ESCUTES NADA DO QUE ELE DISSER…" aparece junto com a faixa
    amarela do ataque. `updateBeats` só segura a fila na entrada do chefe (`GameScene.ts:1823`). O balão dura `max(2800, len*58)` ms (`:1825`).
  - `rodada-4/fases/capturas/finale/c1.jpg`: "XAMÃ HEX · BARRA 1/9 · ILHAS DA MARÉ" sobre a barra com marcas I/II/III
    (`shamanboss.ts:31`).
- Por quê: a janela de ataque é o momento mais importante do chefe (P2), e a pista do Xamã (P4) se perde. Na luta mais longa do jogo,
  não dá para saber se faltam 3 partes ou 9 barras.
- Proposta: em `updateBeats`, não soltar falas `x`/`s` enquanto houver faixa de chefe (`ui.bannerUntil`) ou enquanto o chefe estiver
  vulnerável. No final, "MUNDO 1/9 · ILHAS DA MARÉ" e 9 pontinhos em vez de I/II/III.   Dono sugerido: dinamica

### QI4-08: dicas de comando no aparelho errado: placa do voo, mapa de fases e título (reincidente QI3-08)
- Lente: PLAY (instrução certa para o aparelho em uso)   Camada MDA: estética
- Gravidade: S3   Alcance: as 5 fases de voo, o Mapa de fases e o título   Custo estimado: P
- Evidência:
  - `rodada-4/fases/capturas/stormflight/c3.jpg`: "SEGURE ATACAR (TIRO) PARA ATIRAR / PEGAR / DEFENDER (GRITO)", com `tr(key)` e não `say()`
    (`shmup.ts:760-767`). A placa termina em y≈226, logo acima do aro do morcego. A arte trocou o aro pelos gomos com raio 86
    (`shmup.ts:287-290`), mas a placa continua no mesmo lugar.
  - `map_retrato.jpg`: "◀" solto no fim da lore e "▶ ESCOLHER · ENTER / A / TOQUE: ENTRAR · ESC: MUNDO" dentro do painel
    (`MapScene.ts:983-984`), com os botões ◀ ENTRAR ▶ logo abaixo.
  - Título: "Enter · Espaço · botão A · toque" fixo (`MenuScene.ts:309`).
- Por quê: no voo, o jogador lê o nome da ação, não o botão. No celular, lê ENTER/ESC sem ter teclado.
- Proposta: `say()` na placa do voo. No MapScene, tirar as teclas do `info` e pôr a dica numa linha própria, escolhida por `inputMode()`
  (em pé, a linha "ARRASTE O MAPA…" já existe). No título, só "TOQUE" quando `isTouch`.   Dono sugerido: estetica

### QI4-09: sete telas até a fase para quem só continua o save (reincidente QI2-06/QI3-09)
- Lente: PLAY (entrar rápido no jogo; não repetir telas já vistas)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: toda sessão do modo história   Custo estimado: P
- Evidência: título → `menu_modos_*` → `slots_*` → `controls_*` → `howto_*` → `world_*` → `map_*`. Todas estão no pacote da rodada 4.
  `SlotsScene.continue` ainda vai sempre para `controls` (`SlotsScene.ts:230-237`). O coop já pula a abertura na segunda vez (`seenIntro`).
- Por quê: o GDD §3 promete sessões curtas.
- Proposta: em `continue(n)`, se houver um só aparelho e o save tiver progresso, ir direto ao mapa da última área. Controles e COMO
  JOGAR ficam só para save novo ou troca de aparelho.   Dono sugerido: dinamica

### QI4-10: Mapa-múndi: o anel ainda risca "ILHAS DA MARÉ" (reincidente QI2-05/QI3-10)
- Lente: Lemarchand (o que chama o olho não pode tapar o que se quer ler)   Camada MDA: estética
- Gravidade: S3   Alcance: Mapa-múndi, deitado e em pé   Custo estimado: P
- Evidência: `rodada-4/capturas/telas/world_paisagem.jpg`: o traço amarelo passa sobre a placa "ILHAS DA MARÉ", que fica ilegível. O anel
  tem depth 18 (`WorldScene.ts:184`) e o nome tem depth 12, em `y + 66` (`:839`). Em pé (`world_retrato.jpg`), metade das áreas segue
  fora da tela.
- Por quê: o nome mais importante da tela é o único que não se lê.
- Proposta: nome da área escolhida com depth 19, ou anel menor centrado acima da placa. Em pé, arraste horizontal como no MapScene.   Dono sugerido: estetica

### QI4-11: mapa e pausa do coop: "O TROLL DO VAU" cortado em pé e "SAIR PARA O MENU" leva para fora do coop (reincidente, parte de QI3-12)
- Lente: PLAY (saída leva para onde se espera; nada cortado)   Camada MDA: estética
- Gravidade: S3   Alcance: modo coop inteiro (4 capítulos)   Custo estimado: P
- Evidência:
  - `rodada-4/capturas/telas/coop_mapa_retrato.jpg`: "O TROLL DO VAU" vai até x≈1065 e passa por cima da borda serrilhada. O nó do chefe
    fica a `W/2 + span/2` com `span = 1000` (`CoopScene.ts:432-433`). Na mesma tela, cerca de 500 px vazios em cima e 300 px entre a
    linha "8 VIDAS DA DUPLA" e os botões.
  - Pausa de uma fase coop: `story = g.mode === 'story'` (`UIScene.ts:462`), então o coop cai em "SAIR PARA O MENU" →
    `menu {stage:'modes'}` (`:475`). A vitória do coop já volta ao mapa do coop.
- Por quê: quem quer sair de um capítulo perde a dupla e o mapa e precisa refazer modo → dupla → mapa (3 telas).
- Proposta: em pé, `span = 900` (ou nomes com `wordWrap` de 220 px), e o mapa descido para o meio da área livre. Na pausa:
  `coop ? 'SAIR PARA O MAPA' → scene.start('coop', { stage: 'map' })`.   Dono sugerido: estetica

### QI4-12: polimento em lote (reincidente QI3-12, com casos novos)
- Lente: PLAY (consistência e polimento)   Camada MDA: estética
- Gravidade: S4   Alcance: Configurações, Mapa de fases, pausa, sala online   Custo estimado: P
- Evidência:
  - `settings_paisagem.jpg`: o "100%" do Tremor fica fora do painel (`SettingsScene.ts:311`, `cy + 30 * dot`).
  - `map_retrato.jpg` e `MapScene.ts:997`: o botão "DUNGEON · NV 1" está em inglês, ao lado de "◀ MUNDO" e "ILHAS DA MARÉ · LIVRE".
  - `pausa_paisagem.jpg`: o MENU da fase continua sem selo (`UIScene.ts:185`), e "REINICIAR FASE" age no primeiro toque (`:474`).
  - Sala online: as linhas ◀ ▶ (modo, fase, dificuldade) agora ficam numa coluna com margem (`OnlineScene.ts`, `EDGE`), mas seguem sem
    rótulo e sem "↑ ↓ linha".
- Por quê: são pequenos, mas juntos deixam os menus menos cuidados que as fases (P5).
- Proposta: valor do controle deslizante ao lado do rótulo; "MASMORRA · NV 1" via `tr`; selo "ESC" no MENU; REINICIAR pede um segundo
  toque; rótulos "MODO / FASE / DIFICULDADE" à esquerda das linhas da sala.   Dono sugerido: estetica

---

## O que está bom (não estragar)

1. **Tela da dupla do coop deitada** (`rodada-4/capturas/telas/coop_dupla_paisagem.jpg`): cartões na cor do jogador, nome, papel e aparelho;
   os quatro botões têm selo (ESC, X, T, ENTER) e a linha de dicas fala dos dois. É o modelo para a versão em pé (QI4-05).
2. **Mapa do coop deitado** (`coop_mapa_paisagem.jpg`): 4 nós legíveis, painel da fase e "PADRÃO · 8 VIDAS DA DUPLA" à vista, cada botão
   com selo (ESC, H, O, ENTER). A arte nova dos nós e da trilha em pixel (`CoopScene.ts:432-520`) mantém isso.
3. **Tela inicial do online** (`online_paisagem.jpg`): três botões grandes com selo (C, E, ESC) e uma frase que diz o que é e o que não é
   (sem ranking). O caminho até jogar com um amigo é curto.
4. **Placas e dicas que trocam a ação pela tecla** (`say()`/`buttonize`, agora com `reserve` em `buttons.ts:15,34-39`): a placa do passe no
   coop já mostra a tecla certa. Falta estender isso ao voo (QI4-08).
5. **Vidas e corações em pixel na escala inteira do HUD** (`UIScene.ts:1092-1165`): cheias e vazias se distinguem pela cor, sem alfa.
   É a base certa para juntar as vidas ao avatar (QI4-01).
