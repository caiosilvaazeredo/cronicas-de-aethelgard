# Achados — qa-interface (rodada 2)

Lentes: Heurísticas PLAY (usabilidade) e Lemarchand (atenção reflexa × executiva).
Fontes: `validacao/qualidade/rodada-2/capturas/telas/*` (1280×720 e 1080×1920), `fases/capturas/*` (1280×720),
`fases/dossie/*`, `robos/rel_*.json` (0 erros de página), código em `src/scenes/`, `src/ui/`, `src/game/`. O jogo não foi aberto.

**Conferido como corrigido na rodada 1 (não repito):** "TROCAR BOTÕES" inteiro em pé (`settings_retrato.jpg`), faixa
"MARÉ BAIXA" abaixo das marcas I/II/III (`sharkking/c3.jpg`), "Como jogar" abre (`howto_*.jpg`), tela de save diz
"10 / 6 / 3 vidas" (`slots_paisagem.jpg`).

**Lacunas de evidência (para o coletor, não são achados):**
- `menu_paisagem.jpg` e `menu_retrato.jpg` continuam só com a cor de fundo: a tela inicial segue sem avaliação.
- Todas as capturas de fase estão em **MODO LIVRE** (vidas infinitas, `progress.ts:9`; "x ∞" no HUD). O contador de
  caveiras corrigido em R1-04 não aparece em nenhuma captura. Vale capturar ao menos uma fase num save Padrão.
- O pacote não traz `erros.txt` (o `resumo.md` não o cita).

Quando um achado repete um da rodada 1 que ficou no backlog (PRIORIDADES §4), marco **reincidente** e trago a evidência nova.

---

### QI2-01 — A fase não pausa quando o celular perde o foco (reincidente, QI-09)
- Lente: PLAY (o jogador pode parar a qualquer hora; interrupção não pune)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as fases, principalmente no celular   Custo estimado: P
- Evidência: continuam existindo só os tratamentos que soltam os toques (`src/game/touch.ts:139-140`, `blur` e
  `visibilitychange` → `clear`). Os únicos caminhos para `openPause()` são `UIScene.ts:420` (ESC/P/botão MENU) e o START do
  controle (`GameScene.ts:888`). Nenhum `game.events.on('blur' | 'hidden')` em `src/`.
- Por quê: uma notificação ou ligação no meio do chefe vira morte que não é culpa do jogador. Isso fere o pilar P2, e no
  modo Difícil (3 vidas) custa a fase inteira.
- Proposta: em `UIScene.create`, `this.game.events.on(Phaser.Core.Events.BLUR, …)` e `HIDDEN` → `this.openPause()` quando
  houver fase ativa e não for online/replay; tirar o listener no `shutdown`.   Dono sugerido: dinamica

### QI2-02 — A fala do Xamã "de longe" cai bem na janela "MARÉ BAIXA: ATAQUE AGORA!"
- Lente: Lemarchand (texto para ler, que pede atenção executiva, competindo com o aviso que pede reflexo)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as fases de chefe com falas no `beats.ts` (Rei Tubarão confirmado; vale para os outros reis)   Custo estimado: P
- Evidência: `fases/capturas/sharkking/c3.jpg`: o balão de 3 linhas "XAMÃ HEX (DE LONGE): NÃO ESCUTES NADA DO QUE ELE DISSER…"
  aparece no canto de cima, junto da faixa amarela "MARÉ BAIXA: ATAQUE AGORA!", e encosta no fim da barra do chefe (a plaquinha
  do nome começa em y≈115, e a barra termina em ≈118). Código: `GameScene.updateBeats` só segura a fila durante a entrada do
  chefe (`if (time < this.bossWarnUntil) return;`, `GameScene.ts:1455`). Na luta, o balão fica de 2,8 a 4 s
  (`ms = max(2800, len*58)`, `:1457`) e fica a `worldView.y + 130` (`:1474`).
- Por quê: a janela de ataque é o momento mais importante do chefe (P2, ler e reagir). O olho tem que estar no chefe
  encalhado, não lendo lore. Além disso, o jogador perde a fala, porque está ocupado.
- Proposta: em `updateBeats`, não soltar falas `x`/`s` enquanto o chefe estiver vulnerável ou com faixa na tela (expor
  `boss.busy`/`bannerUntil`) e soltá-las na fase de nado/espera. Descer o balão "de longe" para `+ 150` para não encostar na barra.   Dono sugerido: dinamica

### QI2-03 — HUD da fase: "PLAYER 1" continua sendo o maior texto da tela (reincidente, QI-05)
- Lente: Lemarchand (atenção reflexa gasta em informação inútil) / PLAY (estado do jogador sempre visível)   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases do modo história, sozinho   Custo estimado: P
- Evidência: `fases/capturas/shore/c1.jpg`, `darkmine/c2.jpg`, `gnollking/c2.jpg` e `finale/c1.jpg`: o nome tem 44 px com contorno de 8
  (`src/game/Hud.ts:54,76-84`) e ocupa uns 220 px no canto de baixo. As vidas são um "x ∞"/caveirinhas de 24 px no canto oposto
  (`UIScene.ts:1012-1020`). No escuro da mina (`darkmine/c2.jpg`), "PLAYER 1" é o elemento mais claro da tela.
- Por quê: no solo o nome não decide nada, enquanto vidas e ouro, que decidem, são o que menos aparece.
- Proposta: com `players.length === 1` no modo história, não criar o `label` (ou usar 22 px) e encostar a caixa da reserva no avatar.
  Pôr as vidas ao lado dela, no mesmo bloco. No versus fica como está.   Dono sugerido: estetica

### QI2-04 — Dicas de comando fixas: teclado no toque, e a placa do voo escreve "ATACAR (TIRO)" (reincidente, QI-07 + QI-10)
- Lente: PLAY (instruções certas para o aparelho em uso)   Camada MDA: estética
- Gravidade: S3   Alcance: Mapa de fases, Saves, Empório, Configurações, Poderes do Duelo e as 5 fases de voo   Custo estimado: P
- Evidência:
  - `map_retrato.jpg`: a lore termina com um "◀" solto e a linha de baixo diz "▶ ESCOLHER · ENTER / A / TOQUE: ENTRAR · ESC: MUNDO",
    colada no `this.info` (`src/scenes/MapScene.ts:983-984`).
  - Também fixas: `SlotsScene.ts:53`, `ShopScene.ts:165`, `SettingsScene.ts:131` e `LoadoutScene.ts:74`. Nesta última,
    "P2: ↑/↓ ESCOLHE, . MARCA", e o "." some no texto (`loadout_paisagem.jpg`).
  - `plane/c2.jpg` e `stormflight/c3.jpg`: a placa do voo diz "↑ ↓ ← → VOAR / SEGURE ATACAR (TIRO) PARA ATIRAR". Ela usa
    `tr(key)` (`src/game/shmup.ts:684-689`) e não `say()`/`buttonize`, que os balões já usam (`src/game/speech.ts:28`,
    `buttons.ts:75`). Por isso mostra o nome da ação em vez da tecla, e mostra setas no toque. A placa continua no canto de cima à
    esquerda, colada no anel da montaria (`shmup.ts:694`).
- Por quê: no celular o jogador lê "ENTER / ESC" sem ter teclado. No voo, lê "ATACAR (TIRO)" sem saber qual botão é.
- Proposta: tirar a dica do `info` do MapScene e pôr numa linha própria. Escolher o texto das dicas por `inputMode()`. Na
  placa do voo, trocar `tr(key)` por `say(key)` e posicioná-la no centro de cima (`camX - 180`), longe da montaria.   Dono sugerido: estetica

### QI2-05 — Mapa-múndi em pé mostra metade do mundo e não deixa arrastar (reincidente, QI-06)
- Lente: PLAY (navegação; o jogador vê as opções que tem)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Mapa-múndi em pé   Custo estimado: M
- Evidência: `capturas/telas/world_retrato.jpg`: Minas dos Goblins, Bosque dos Gnomos e Terras de Fogo não aparecem, e "REINO DAS ASAS"
  e "SANTUÁRIO DO XA…" estão cortados. A dica diz "TOQUE NUMA ÁREA PARA ESCOLHER" (`WorldScene.ts:338`). A câmera segue o herói
  (`WorldScene.ts:124,159`) e não há tratamento de `drag`/`pointermove` no arquivo. Já o mapa de fases em pé deixa arrastar
  (`map_retrato.jpg`, `MapScene.ts:248`).
- Por quê: o GDD §7 promete os mundos 3 a 7 em qualquer ordem, mas em pé o jogador não vê metade das escolhas.
- Proposta: reaproveitar o arraste horizontal do MapScene (soltar o `startFollow` enquanto arrasta) ou, no primeiro quadro,
  usar o zoom que mostra a largura toda.   Dono sugerido: estetica

### QI2-06 — 6 confirmações até a fase, até para quem só continua o save (reincidente, QI-04)
- Lente: PLAY ("o jogador entra no jogo rápido"; não repetir telas já vistas)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as sessões do modo história   Custo estimado: P
- Evidência: `SlotsScene.continue` ainda manda sempre para `controls` (`SlotsScene.ts:230-237`), e o fluxo segue
  ESCOLHA O CONTROLE (`controls_paisagem.jpg`) → COMO JOGAR (`howto_paisagem.jpg`, `HowToScene.ts:367-377`) → mapa → fala. Nada é pulado
  quando só existe um aparelho ou quando o save já tem progresso.
- Por quê: o GDD §3 promete sessões curtas (fases de 1 a 3 min), e o "só mais uma fase" morre na 4ª tela.
- Proposta: em `continue(n)` com um único aparelho, pular `controls` e `howto` e ir direto ao destino de `HowToScene.ts:367`.
  A COMO JOGAR fica para o save novo ou para quando o aparelho mudar.   Dono sugerido: dinamica

### QI2-07 — Luta final: o título diz "BARRA 1/9", mas a barra mostra 3 partes I/II/III
- Lente: PLAY (estado do jogo legível; termos consistentes)   Camada MDA: estética
- Gravidade: S3   Alcance: luta final contra o Xamã Hex (9 mundos)   Custo estimado: P
- Evidência: `fases/capturas/finale/c1.jpg`: "XAMÃ HEX · BARRA 1/9 · ILHAS DA MARÉ" acima de uma barra dividida em I, II e III.
  Código: o subtítulo `Barra ${world + 1}/${FINALE_WORLDS.length}` (`src/game/shamanboss.ts:31`) vai para a barra comum de 3 partes
  (`UIScene.ts:803`). A palavra "barra" passa a nomear duas coisas diferentes.
- Por quê: o jogador não sabe se faltam 3 partes ou 9 barras, e a luta mais longa do jogo fica sem noção de progresso.
- Proposta: trocar o subtítulo por "MUNDO 1/9 · ILHAS DA MARÉ" e, na luta final, desenhar 9 pontinhos sob a barra (um aceso
  por mundo vencido) no lugar das marcas I/II/III.   Dono sugerido: estetica

### QI2-08 — O anel de seleção do mapa-múndi continua riscando o nome da área (reincidente, QI-03)
- Lente: Lemarchand (o que chama o olho não pode tapar o que se quer ler)   Camada MDA: estética
- Gravidade: S3   Alcance: Mapa-múndi, deitado e em pé   Custo estimado: P
- Evidência: `world_paisagem.jpg` e `world_retrato.jpg`: "ILHAS DA MARÉ" fica ilegível sob o traço amarelo. O anel está em
  `strokeEllipse(x, y + 6, r*2, r*1.2)` com depth 18 (`WorldScene.ts:154,194-195`), e o nome em `y + 66` com depth 12 (`:807`).
- Por quê: a área escolhida é a única com o nome ilegível, justamente a que o jogador quer ler.
- Proposta: nome da área escolhida com depth 19, ou anel `r*1.0` centrado em `y - 4`.   Dono sugerido: estetica

### QI2-09 — O botão MENU da fase é o único do jogo sem selo de tecla
- Lente: PLAY (consistência; o jogador descobre como pausar)   Camada MDA: estética
- Gravidade: S4   Alcance: todas as fases (teclado e controle)   Custo estimado: P
- Evidência: em todas as capturas de fase (`shore/c1.jpg`, `plane/c2.jpg`…) o "MENU" aparece sem selo, enquanto todo botão de
  menu tem um (`hotkey()`, `src/ui/hotkey.ts`). Código: `pillButton(… 'MENU' …)` sem `hotkey` (`UIScene.ts:167-170`), embora ESC/P e
  START abram a pausa (`UIScene.ts:420`, `GameScene.ts:888`).
- Por quê: quem joga no teclado ou no controle não vê como pausar. Nas outras telas o jogo ensinou que todo botão mostra a tecla.
- Proposta: `hotkey(this, this.menuButton, 'ESC', PAD.START, () => this.togglePause(), { badgeOnly: true })` ou o equivalente que
  só desenha o selo (a tecla já é tratada).   Dono sugerido: estetica

### QI2-10 — "Toque duas vezes" faz coisas diferentes no Mundo e no Mapa de fases
- Lente: PLAY (mesma ação, mesmo resultado entre telas)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: Mapa-múndi e Mapa de fases, no toque   Custo estimado: P
- Evidência: `world_retrato.jpg`: "TOQUE NUMA ÁREA PARA ESCOLHER · TOQUE DE NOVO PARA ENTRAR" (`WorldScene.ts:338`).
  `map_retrato.jpg`: "TOQUE 2× NUMA FASE PARA CORRER ATÉ ELA" (`MapScene.ts:248`), e o `info` da mesma tela diz "TOQUE: ENTRAR"
  (`:984`). São duas telas seguidas, e o mesmo toque duplo uma hora entra e na outra só anda.
- Por quê: o jogador aprende o gesto na primeira tela e erra na segunda (entra sem querer ou fica tocando sem entrar).
- Proposta: igualar os dois: 1 toque escolhe (e anda), 2º toque no mesmo nó entra, com o mesmo texto de dica nas duas telas.   Dono sugerido: dinamica

### QI2-11 — Pequenas sobreposições e cortes fora da fase (reincidente, QI-11, com casos novos)
- Lente: PLAY (polimento visual dos menus)   Camada MDA: estética
- Gravidade: S4   Alcance: Controles, Configurações, Vila, Empório, Como jogar e Mapa-múndi   Custo estimado: P
- Evidência:
  - `controls_paisagem.jpg`: a bandeja (`ControlsScene.ts:329`, y=584 ×0,9) ainda corta o selo do CONFIRMAR ("NTER").
  - `settings_paisagem.jpg`: o "100%" do Tremor ainda fica fora do painel (`SettingsScene.ts:303`, `cy + 30`).
  - `village_retrato.jpg`: o selo "ESC" do MUNDO ainda sai pela esquerda da tela.
  - `shop_paisagem.jpg`: em nomes de duas linhas ("ESPADA REBATEDORA", "REFLEXO DE OSSO", "MANTO DE NUVEM") o preço encosta no nome e
    na borda, e o ícone do manto (branco no creme) quase não aparece.
  - Novo: `controls_retrato.jpg` mostra um "·" solto no fim da linha "…APERTE QUALQUER BOTÃO NELE. ·", porque o separador fica na quebra.
  - Novo: `howto_retrato.jpg`: o ícone do item ("ITEM DE OUTRO PERSONAGEM…") encosta na borda serrilhada da esquerda, e o ícone do
    pulo duplo é só "▲▲" em texto de 16 px (`HowToScene.ts:347-348`), enquanto os outros 5 são sprites.
  - Novo: `world_paisagem.jpg`: o painel de descrição encosta no rótulo "TERRAS DE FOGO", e o título "MODO LIVRE · NÍVEL 1 · FRAGMENTOS 0/9"
    quase toca o botão "VILA · 300 OURO".
- Por quê: são detalhes pequenos, mas juntos deixam os menus menos cuidados que as fases (P5, pequeno e caloroso).
- Proposta: subir a bandeja 20 px; valor do controle deslizante ao lado do rótulo; limitar o x do selo a ≥ 4; preço numa linha fixa
  no pé da carta; quebrar a dica dos Controles em duas linhas em vez de usar "·" no retrato; trocar "▲▲" por um sprite do herói
  com rastro.   Dono sugerido: estetica

### QI2-12 — Oficina em pé ainda tem tamanho de computador e não mostra selos (reincidente, QI-12)
- Lente: PLAY (consistência entre telas)   Camada MDA: estética
- Gravidade: S4   Alcance: Oficina de fases   Custo estimado: M
- Evidência: `maker_retrato.jpg`: botões pequenos numa faixa de ~200 px no alto e mais de 85% da tela vazia; "NENHUMA FASE AINDA" em
  texto pequeno. `maker_paisagem.jpg` sem selos de tecla (a interface é DOM, `MakerScene.ts`, sem `hotkey`).
- Por quê: o pilar de Expressão (GDD §6) depende da Oficina, e no celular em pé ela parece outro produto.
- Proposta: `@media (orientation: portrait)` nas classes `.mk-*` (botões e abas ×1,6; lista centralizada) e "ESC" visível no MENU.   Dono sugerido: estetica

---

## O que está bom (não estragar)

1. **Correções da rodada 1 seguraram**: "TROCAR BOTÕES" inteiro e separado do painel em pé (`settings_retrato.jpg`), faixa do Rei
   Tubarão longe das marcas (`sharkking/c3.jpg`) e tela de save com "10 / 6 / 3 VIDAS" embaixo de cada botão (`slots_paisagem.jpg`).
2. **Como jogar é claro e mostra o aparelho de verdade** (`howto_paisagem.jpg`, `howto_retrato.jpg`): o teclado desenhado tem as
   teclas coloridas na mesma cor do rótulo, os dois jogadores aparecem lado a lado (ou empilhados em pé), e há 6 regras curtas com ícone.
3. **Balões de fala trocam o nome da ação pela tecla** (`say()`/`buttonize`, `speech.ts:28`). Eles deslizam para dentro da tela e não cobrem
   o HUD do alto (`speech.ts:56-87`). O tutorial do prólogo ("◀ ▶ para andar, PULAR…") se adapta ao aparelho por isso.
4. **Objetivo da fase visível e discreto**: "TOCHAS GRANDES 0/3" no canto de cima da mina escura (`darkmine/c2.jpg`), legível sem
   cobrir a ação.
5. **Selos de tecla em todos os menus**, que mudam com o aparelho (`src/ui/hotkey.ts`), e telas em pé que se reorganizam de verdade (Saves,
   Empório, Como jogar, Online, Mapa de fases com arraste).
