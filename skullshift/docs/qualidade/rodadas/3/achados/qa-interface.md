# Achados — qa-interface (rodada 3)

Lentes: Heurísticas PLAY (usabilidade) e Lemarchand (atenção reflexa × executiva).

**Fontes**
- Pacote `validacao/qualidade/rodada-3/` (coleta no commit 7212a3c): `capturas/telas/*` (1280×720 e 1080×1920),
  `fases/capturas/*`, `robos/`, `erros.txt` (1 erro, um 404 de recurso que não afeta a interface).
- Coop, que entrou depois da coleta (34ff4c9, 40ddceb): capturas das equipes de coop e multiplayer em
  `validacao/coop/v1/volta2/` e `validacao/coop/v1/volta3/` (estas já com o coop online).
- As telas que nenhum pacote cobre (escolha de modo, abertura do coop e pausa) foram capturadas uma vez em
  http://localhost:5177, com o código atual: `/tmp/claude-0/s/132445148442/scratchpad/qi3/{modes,coop,pause}_{paisagem,retrato}.jpg`.
  Essa pasta é temporária, por isso cada achado também cita o código.
- Código atual (working tree) em `src/scenes/`, `src/ui/`, `src/game/`. Conferi no código atual cada item
  pendente da rodada 2.

**Conferido como corrigido (não repito):** a bandeja dos Controles não corta mais o "ENTER" (`controls_paisagem.jpg`),
o Mapa-múndi em pé ganhou botões ◀ ▶ embaixo (`world_retrato.jpg`), a tela inicial agora aparece na captura
(`menu_*.jpg`) e o balão "de longe" do Xamã não encosta mais na barra do chefe (`sharkking/c3.jpg`).

**Lacuna de evidência (para o coletor):** a escolha de modo (`menu` com `stage: 'modes'`), a pausa e a CoopScene
(abertura, dupla e mapa) não estão em `TELAS` (`scripts/qualidade/coletar.cjs:145`). Todas as capturas de fase
continuam em MODO LIVRE ("x ∞").

---

### QI3-01 — Coop: o passe de forma, a mecânica central da dupla, nunca diz qual é o botão
- Lente: PLAY (o jogador sabe como executar a ação principal) / Lemarchand (atenção executiva sem pista)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: todo o modo coop (4 capítulos, local e online)   Custo estimado: P
- Evidência:
  - A placa que ensina o passe diz "Derrube o bicho, vire ele. RESERVA joga a forma para o parceiro." (`src/game/coopLevels.ts:56`).
    A de reanimar diz "Segure ATACAR perto dele" (`:75`).
  - No coop os textos ficam com o nome da ação, sem a tecla: `setButtonDevice(this.mode === 'story' && this.devices.length === 1 ? … : undefined)`
    (`src/scenes/GameScene.ts:498`). O `buttonize` nem conhece a ação RESERVA (`ACTS = ['jump','attack','guard','pick']`,
    `src/game/buttons.ts:12-13`).
  - A caixa de reserva, a única coisa do HUD que mostra a tecla (R, "," ou SELECT, `src/game/controls.ts:266-274`), fica
    desligada no coop (`reserveOn = this.mode !== 'coop'`, `GameScene.ts:514`). O HUD do coop (`coop2-c1-entrada.png`) só mostra
    os retratos, "×8" e MENU.
  - O coop não passa pela tela COMO JOGAR: o mapa vai direto para `loading` → `game` (`src/scenes/CoopScene.ts:562`). A tela da
    dupla só diz "LADO ESQUERDO: WASD + F" (`controls.ts:58`, `validacao/coop/v1/volta2/pc-dupla.png`).
- Por quê: o coop todo depende do passe ("RESERVA = passar", `docs/coop/MECANICAS.md:486`). Quem nunca jogou a história não sabe
  que RESERVA é R no teclado da esquerda e "," no da direita. No toque e no controle é pior ainda, porque essa tecla não aparece em
  lugar nenhum. Isso quebra o P1 (virar o inimigo) no modo novo.
- Proposta: (1) acrescentar `reserve` em `ACTS`/`WORDS`/`KEYS` de `buttons.ts` (R, ",", SELECT, botão do toque). (2) No coop, a placa
  cita as duas teclas: "RESERVA (R · ,)". Basta ter um `buttonizeBoth(devices)` ou chamar `say` para cada aparelho e juntar.
  (3) Pôr um selo "R: PASSAR" / ", : PASSAR" pequeno sob cada retrato no `coophud.ts`.   Dono sugerido: estetica

### QI3-02 — Coop: o aviso de espera é um banner gigante, sem quem fala, e cai por cima dos balões
- Lente: Lemarchand (texto sobre texto; fala de personagem disputando com aviso do sistema)   Camada MDA: estética
- Gravidade: S2 (meta do PLANO §6: "texto por cima de texto = 0 telas")   Alcance: todas as fases do coop, a cada troca de cenário   Custo estimado: P
- Evidência:
  - `validacao/coop/v1/volta3/coop2-c2-entrada.png`: "BORA, BOLOTA! VOU TE PUXAR!" atravessa o balão "PICO E BOLOTA: CAÍMOS JUNTO…",
    a etiqueta P2 e o personagem no alto do pilar. A etiqueta P1 também cobre um dos pontinhos de cenário.
  - `coop2-c1-entrada.png`: "PICO! ESTOU TE ESPERANDO AQUI NA FRENTE." em letra de título (a largura toda da tela), com os dois
    parados lado a lado. Não dá para saber quem fala nem quem está esperando.
  - Código: `camWait` chama `this.host.banner(COOP_WAIT[...], 1000, …)` a cada segundo de espera (`src/game/coopscene.ts:792-796`,
    `src/game/coop.ts:657,664`). O banner é a faixa de sistema (`UIScene.bannerFace`, `src/scenes/UIScene.ts:241`) e não espera
    o balão da fala da dupla (`coopscene.ts:777`, `say('both', …)`).
- Por quê: o banner grande é a voz do jogo ("MARÉ BAIXA: ATAQUE AGORA!"). Usado para uma fala de personagem, ele chama o olho
  (atenção reflexa) para um recado que não é urgente, e tampa o balão que estava sendo lido. Isso fere o P4 (falas curtas, nunca uma
  por cima da outra).
- Proposta: trocar o `banner` do `camWait` por um balão sobre quem chegou (`host.speak(early, COOP_WAIT[…], 4000)` uma vez só, no
  primeiro evento) e deixar no banner só o número 3·2·1 pequeno, perto da borda da tela. Se já houver balão aberto, não abrir o
  aviso (ou fechar o balão antes).   Dono sugerido: estetica

### QI3-03 — Coop: a plaquinha de nome "PICO E BOLOTA" é branco sobre creme
- Lente: PLAY (quem fala tem que ser legível) / Game Accessibility (contraste)   Camada MDA: estética
- Gravidade: S3   Alcance: toda fala da dupla no coop (`'both'`: queda da dupla, falas `dupla` dos capítulos)   Custo estimado: P
- Evidência: `validacao/coop/v1/volta3/online-hold-paisagem-6-queda-convidado.png` e `coop2-c2-entrada.png`: a etiqueta acima de
  "CAÍMOS JUNTO…" quase não se lê. O nome é sempre `color: '#ffffff'` (`src/game/speech.ts:50`), e a fala da dupla passa a cor da
  placa `0xfff7dc` (`src/scenes/GameScene.ts:985`). O contraste fica perto de 1,05:1.
- Por quê: é a única fala do jogo cujo dono não se lê, e o PLANO §6 pede contraste ≥ 4,5:1.
- Proposta: placa da dupla em duas cores (metade azul `PLAYER_TINT[0]`, metade vermelha `PLAYER_TINT[1]`) ou roxo neutro
  `0x6a5acd`. Outra saída é o `SpeechBubble` escolher a cor do nome pela luminância da placa (escuro `#1d1a2b` se a placa for
  clara).   Dono sugerido: estetica

### QI3-04 — Escolha de modo: sem VOLTAR no toque, 8 linhas coladas por cima do cenário e "LIVRE · testes" à vista
- Lente: PLAY (saída sempre visível; menu curto e consistente)   Camada MDA: estética
- Gravidade: S3   Alcance: tela por onde passam todos os modos (história, versus, coop, online)   Custo estimado: P
- Evidência: `/tmp/claude-0/s/132445148442/scratchpad/qi3/modes_paisagem.jpg` e `modes_retrato.jpg`.
  - Não há nenhum botão nesta tela. Só ESC e o B do controle voltam ao título (`src/scenes/MenuScene.ts:389`, `:566-569`). No celular,
    a pessoa fica sem caminho de volta para CRÉDITOS, idioma, volume e música, que só existem no título (`:257-306`).
  - Oito opções de texto com 36 px de altura e 36 px de passo (`OPT_GAP = 36`, `:31`), contorno de 8: as linhas se tocam, e a
    metade de baixo fica em cima das casas e do capim. É a única tela de menu sem selos de tecla, embora `ONE`/`TWO` funcionem
    (`:394-395`).
  - "LIVRE · testes" (modo de depuração, nada é salvo) e duas entradas de editor, "OFICINA DE FASES" e "EDITOR DE FASES"
    (`:20-29`), sem nada que diga a diferença. O título já tem um "✎ EDITOR" (`:299`).
  - A ajuda de 3 linhas é fixa de teclado: "DEFESA no botão (Q, K, B)" (`:360-362`). Ela ignora o P2 à direita (SHIFT,
    `controls.ts:95`) e o toque. Em pé, ela passa por cima da pedra da água (`modes_retrato.jpg`).
- Por quê: é a tela que decide o modo. Uma lista longa, sem saída no toque e com opções de teste confunde quem chega pela primeira vez.
- Proposta: um `pillButton` "◀ VOLTAR" (ESC/B) no canto, igual ao das outras telas. Esconder "LIVRE" e "EDITOR DE FASES" fora do
  modo dev (o editor continua no título). Com 6 opções, usar `OPT_GAP = 48` e uma faixa escura translúcida atrás da lista. Tirar a
  frase de teclas (a COMO JOGAR já ensina isso) ou escrevê-la com `say()`.   Dono sugerido: estetica

### QI3-05 — Pausa: o jogo não pausa ao perder o foco (reincidente QI2-01), e no online a pausa não avisa que a partida segue
- Lente: PLAY (interrupção não pune; o estado do jogo é claro)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as fases no celular; Versus e coop online   Custo estimado: P
- Evidência:
  - Ainda não existe `game.events.on('blur'|'hidden')`: só `touch.ts:153-154` (solta os toques) e `net/online.ts:37-39` (avisa a sala).
    A pausa só abre por ESC/P/MENU (`UIScene.ts:129-130`) e START (`GameScene.ts:1196`).
  - Online: `if (!g.net) g.scene.pause()` (`UIScene.ts:442-443`). O painel escuro cobre 65% da tela
    (`pause_paisagem.jpg`, véu `0x07040c` a 0,65, `:483`), mas nada diz que o jogo continua. Agora isso vale também para o coop online,
    onde ficar parado sob o menu gasta a vida da **dupla** (`COOP_WIPE`).
- Por quê: uma notificação no meio do chefe vira morte que não é culpa do jogador (P2). No coop online, ela vira morte do amigo.
- Proposta: em `UIScene.create`, `this.game.events.on(Phaser.Core.Events.BLUR/HIDDEN, () => !g.net && this.openPause())`, removido no
  `shutdown`. No online, um subtítulo em vermelho sob "PAUSA": "A partida continua: o amigo está jogando", e o painel menor
  (sem véu), para o jogador ainda ver o próprio boneco.   Dono sugerido: dinamica

### QI3-06 — A fala do Xamã "de longe" continua caindo dentro da janela "MARÉ BAIXA: ATAQUE AGORA!" (reincidente QI2-02)
- Lente: Lemarchand (texto para ler competindo com o aviso que pede reflexo)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as lutas de chefe com falas em `beats.ts`   Custo estimado: P
- Evidência: `validacao/qualidade/rodada-3/fases/capturas/sharkking/c3.jpg`: o balão de 3 linhas "NÃO ESCUTES NADA DO QUE ELE
  DISSER…" aparece à direita junto com a faixa amarela do ataque. `updateBeats` só segura a fila na entrada do chefe
  (`if (time < this.bossWarnUntil) return;`, `src/scenes/GameScene.ts:1797`). O balão dura `max(2800, len*58)` ms (`:1799`).
- Por quê: a janela de ataque é o momento mais importante do chefe (P2), e a pista do Xamã (P4) se perde porque o jogador está ocupado.
- Proposta: em `updateBeats`, não soltar falas `x`/`s` enquanto houver faixa do chefe na tela (`ui.bannerUntil`) ou enquanto o
  chefe estiver vulnerável. Soltar na fase de espera ou de nado.   Dono sugerido: dinamica

### QI3-07 — HUD da fase: "PLAYER 1" ainda é o maior texto da tela, e as vidas são o menor (reincidente QI2-03)
- Lente: Lemarchand (atenção reflexa gasta no que não decide nada) / PLAY (estado do jogador visível)   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases do modo história, sozinho   Custo estimado: P
- Evidência: `rodada-3/fases/capturas/shore/c1.jpg`, `sharkking/c3.jpg`, `p_vila/c2.jpg`: o nome tem 44 px com contorno de 8
  (`src/game/Hud.ts:54,75-84`). As vidas são um "x ∞"/coraçõezinhos de 8 px de raio no canto oposto (`UIScene.ts:1138-1165`).
  Em pé (`pause_retrato.jpg`), o nome tem 54 px e as vidas ficam do outro lado da faixa, depois do MENU e da RESERVA.
- Por quê: no solo o nome não muda nada, e vidas e reserva, que mudam, são o que menos aparece. O coop já mostra o caminho certo: o
  "×8" fica no centro, com o MENU (`coop2-c1-entrada.png`).
- Proposta: com `players.length === 1` no modo história, nome com 22 px (ou nada) e vidas junto do avatar, no mesmo bloco da
  RESERVA. No Versus e no coop, fica como está.   Dono sugerido: estetica

### QI3-08 — Dicas de comando fixas no aparelho errado; a placa do voo ainda diz "ATACAR (TIRO)" (reincidente QI2-04)
- Lente: PLAY (instruções certas para o aparelho em uso)   Camada MDA: estética
- Gravidade: S3   Alcance: as 5 fases de voo, Mapa de fases, Saves, Empório, Configurações, Poderes do Duelo e título   Custo estimado: P
- Evidência:
  - `rodada-3/fases/capturas/stormflight/c3.jpg`: "↑ ↓ ← → VOAR / SEGURE ATACAR (TIRO) PARA ATIRAR / PEGAR / DEFENDER (GRITO): GRITO
    SÔNICO". Ela usa `tr(key)` e não `say()` (`src/game/shmup.ts:719-723`). A placa encosta no anel da montaria (fundo da placa em
    y≈226, topo do anel em ≈210).
  - `capturas/telas/map_retrato.jpg`: "◀" solto no fim da lore e "▶ ESCOLHER · ENTER / A / TOQUE: ENTRAR · ESC: MUNDO" dentro do
    `info` (`src/scenes/MapScene.ts:983-984`).
  - No toque, o título continua com "ENTER · ESPAÇO · BOTÃO A · TOQUE" (`MenuScene.ts:309`,
    `validacao/coop/v1/volta2/cel-em-pe-menu-modos.png`). `loadout_paisagem.jpg` ainda mostra "P2: ↑/↓ ESCOLHE, . MARCA".
- Por quê: no voo o jogador lê o nome de uma ação, não o botão. No celular ele lê ENTER/ESC sem ter teclado.
- Proposta: `say(key)` na placa do voo e a placa no centro de cima. A dica do MapScene numa linha própria, escolhida por
  `inputMode()`. A dica do título só com "TOQUE" quando `isTouch`.   Dono sugerido: estetica

### QI3-09 — Sete telas até a fase para quem só continua o save (reincidente QI2-06)
- Lente: PLAY ("o jogador entra no jogo rápido"; não repetir telas já vistas)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: toda sessão do modo história   Custo estimado: P
- Evidência: título JOGAR (`menu_paisagem.jpg`) → escolha de modo (`modes_paisagem.jpg`) → ESCOLHA O SAVE (`slots_paisagem.jpg`)
  → ESCOLHA O CONTROLE (`controls_paisagem.jpg`) → COMO JOGAR (`howto_paisagem.jpg`) → Mapa-múndi → Mapa de fases. `SlotsScene.continue`
  ainda manda sempre para `controls` (`src/scenes/SlotsScene.ts:230-237`). O coop já pula a COMO JOGAR na segunda vez
  (`CoopScene.ts:181`, `seenIntro`).
- Por quê: o GDD §3 promete sessões curtas, e o "só mais uma fase" morre na quarta tela de menu.
- Proposta: em `continue(n)` com um único aparelho conectado e um save com progresso, ir direto ao mapa da última área (o destino
  de `HowToScene`). Controles e COMO JOGAR só para save novo ou quando o aparelho mudar.   Dono sugerido: dinamica

### QI3-10 — Mapa-múndi: o anel continua riscando "ILHAS DA MARÉ", e em pé metade do mundo fica de fora (reincidente QI2-05 e QI2-08)
- Lente: Lemarchand (o que chama o olho não pode tapar o que se quer ler) / PLAY (ver as opções)   Camada MDA: estética
- Gravidade: S3   Alcance: Mapa-múndi, deitado e em pé   Custo estimado: P
- Evidência: `capturas/telas/world_paisagem.jpg` e `world_retrato.jpg`: o nome da área escolhida fica ilegível sob o traço amarelo.
  O anel tem depth 18 (`src/scenes/WorldScene.ts:184,224-225`), e o nome fica em `y + 66` com depth 12 (`:839`). Em pé, as Minas,
  o Bosque e as Terras de Fogo continuam fora da tela, e "REINO DAS ASAS"/"SANTUÁRIO DO XA…" saem cortados. Os ◀ ▶ novos ajudam,
  mas não há arraste (só `startFollow`, `:189`).
- Por quê: o nome mais importante da tela é o único que não se lê. O GDD §7 promete os mundos 3 a 7 em qualquer ordem, e em pé
  metade deles não aparece.
- Proposta: nome da área escolhida com depth 19 (ou anel `r*1.0` centrado em `y - 4`). Em pé, arraste horizontal como no MapScene,
  ou zoom inicial que mostre a largura toda.   Dono sugerido: estetica

### QI3-11 — Luta final: "BARRA 1/9" em cima de uma barra de 3 partes (reincidente QI2-07)
- Lente: PLAY (termos consistentes, progresso legível)   Camada MDA: estética
- Gravidade: S3   Alcance: luta final (9 mundos)   Custo estimado: P
- Evidência: o subtítulo continua `Barra ${world + 1}/${FINALE_WORLDS.length} · ${w.name}` (`src/game/shamanboss.ts:31`) e vai para a
  barra comum com as marcas I/II/III (`rodada-3/fases/capturas/finale/c1.jpg`).
- Por quê: na luta mais longa do jogo, o jogador não sabe se faltam 3 partes ou 9 barras.
- Proposta: "MUNDO 1/9 · ILHAS DA MARÉ" e 9 pontinhos sob a barra no lugar de I/II/III.   Dono sugerido: estetica

### QI3-12 — Polimento em lote: cortes, selos e saídas (reincidente QI2-09 a QI2-12, com casos novos)
- Lente: PLAY (consistência e polimento)   Camada MDA: estética
- Gravidade: S4   Alcance: Configurações, Empório, Oficina, Mapa-múndi/Mapa de fases, pausa, mapa do coop   Custo estimado: P
- Evidência:
  - `settings_paisagem.jpg`: "100%" do Tremor fora do painel (`SettingsScene.ts:311`, `cy + 30 * dot`).
  - `shop_paisagem.jpg`: em "ESPADA REBATEDORA", "REFLEXO DE OSSO" e "MANTO DE NUVEM" o preço encosta no nome.
  - `maker_retrato.jpg`: Oficina em pé ainda com 85% da tela vazia. Não existe regra `portrait` para as classes `.mk-*`.
  - O MENU da fase ainda é o único botão sem selo (`UIScene.ts:182`), e as linhas da pausa não têm selo nem confirmação.
    "REINICIAR FASE" age no primeiro toque (`UIScene.ts:460,501`).
  - "Toque de novo para entrar" (`WorldScene.ts:368`) contra "toque 2× para correr até ela" (`MapScene.ts:248`).
  - Novo, coop: a pausa de uma fase coop diz "SAIR PARA O MENU" e volta à escolha de modo, não ao mapa do coop
    (`UIScene.ts:461`, só `story` vai para o mapa; a vitória do coop já volta ao mapa, `GameScene.ts:1002`). Em pé,
    "O TROLL DO VAU" sai cortado na borda serrilhada (`validacao/coop/v1/volta2/cel-em-pe-mapa.png`).
  - Novo, online: na sala, as três linhas ◀ ▶ (modo, fase, dificuldade) não dizem como trocar de linha (↑ ↓) nem o nome de cada
    uma (`validacao/coop/v1/volta3/online-fim-paisagem-1-anfitriao-escolhendo.png`, `OnlineScene.ts:339-359`).
- Por quê: cada item é pequeno, mas juntos deixam os menus menos cuidados que as fases (P5).
- Proposta: valor do controle deslizante ao lado do rótulo; preço numa linha fixa no pé da carta; `@media (orientation: portrait)`
  na Oficina; selo "ESC" no MENU; REINICIAR pede um segundo toque ("TOQUE DE NOVO PARA REINICIAR"); mesmo gesto e mesma dica nos
  dois mapas; no coop, "SAIR PARA O MAPA DO COOP" → `scene.start('coop', { stage: 'map' })`; rótulo à esquerda de cada linha da
  sala ("MODO", "FASE", "DIFICULDADE") e "↑ ↓ LINHA · ◀ ▶ TROCA" embaixo.   Dono sugerido: estetica

---

## O que está bom (não estragar)

1. **Tela da dupla do coop** (`validacao/coop/v1/volta2/pc-dupla.png`): cada jogador tem um cartão com a sua cor, nome, papel e aparelho
   (◀ ▶ para trocar). Os quatro botões têm selo (ESC, X, T, ENTER) e a linha de dicas fala dos dois jogadores. É o melhor exemplo de
   tela para dois do jogo.
2. **HUD do coop** (`coop2-c1-entrada.png`): os dois retratos ficam nos cantos, as vidas da dupla num só contador no centro (×8) e o MENU
   logo abaixo. É legível e fica fora da ação. É o modelo para o QI3-07.
3. **Sala online com Versus ou Coop** (`online-fim-paisagem-1-anfitriao-escolhendo.png` e `-2-convidado-ve-escolha.png`): o código da
   sala é enorme, o convidado vê a escolha do anfitrião ("COOP · CHEFE · O TROLL DO VAU · FÁCIL · 12 VIDAS") e o CONVIDAR fica à mão.
4. **Tela inicial** (`menu_paisagem.jpg`, `menu_retrato.jpg`): JOGAR grande e pulsando, todos os botões com selo e, em pé, uma
   reorganização de verdade (ajustes no alto, EDITOR no canto de baixo).
5. **Correções antigas que seguraram**: a bandeja dos Controles não corta mais o selo, a tela de save diz "10 / 6 / 3 VIDAS"
   (`slots_paisagem.jpg`) e as placas das fases trocam a ação pela tecla com `say()` (`level.ts`, `addSign`). Falta só estender
   isso ao coop (QI3-01).
