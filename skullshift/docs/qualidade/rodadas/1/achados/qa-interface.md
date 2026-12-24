# Achados — qa-interface (rodada 1)

Lentes: Heurísticas PLAY (usabilidade) e Lemarchand (atenção reflexa × executiva).
Fontes: `validacao/qualidade/rodada-1/capturas/telas/*` (1280×720 e 1080×1920), `fases/capturas/*`
(1280×720), `erros.txt`, código em `src/scenes/`, `src/ui/`, `src/game/Hud.ts`. O jogo não foi aberto.

**Lacunas de evidência (para o coletor, não são achados):**
- `menu_paisagem.jpg` e `menu_retrato.jpg` saíram só com a cor de fundo `#0e1a2b` (cor da cortina de
  `src/ui/transition.ts:16`). A tela inicial não pôde ser avaliada. Provável captura antes da cortina abrir
  (o coletor espera 2,2 s, `scripts/qualidade/coletar.cjs:150`); vale capturar com espera maior.
- `howto` não foi capturada: `erros.txt` traz "TypeError ... reading 'length'". O coletor chama
  `howto` com `{ mode: 'versus' }` sem `devices` (`coletar.cjs:144`), e `HowToScene.ts:37` lê
  `this.devices.length`. O jogo sempre passa `devices` (`ControlsScene.ts:362`), então o erro vem do coletor.
- Por causa disso `online_*.jpg` mostra a "COMO JOGAR" vazia que sobrou, e não a tela Online.

---

### QI-01 — Em pé, "TROCAR BOTÕES" fica escondido atrás do painel de Configurações
- Lente: PLAY (usabilidade: os controles ficam visíveis) / Lemarchand   Camada MDA: estética
- Gravidade: S2   Alcance: Configurações em pé (todas as abas com 4 opções)   Custo estimado: P
- Evidência: `capturas/telas/settings_retrato.jpg`: o botão azul "TROCAR BOTÕES" e o selo "T" aparecem
  apagados por baixo do painel, entre "100%" e "RESTAURAR PADRÃO". Código: o botão fica em
  `by - 170 = HH - 320` (`src/scenes/SettingsScene.ts:123,128`), mas o painel ocupa até
  `HH - 300 - 30` (`free = this.scale.height - 300 - py - 30`, `SettingsScene.ts:235`), e as linhas têm no mínimo
  250 px (`:237`). Isso viola a meta "texto por cima de texto = 0 telas" (PLANO §6).
- Por quê: a única porta para remapear os botões fica escondida no celular em pé (GDD §3: em pé e deitado).
  O jogador que usa controle no celular não encontra a função.
- Proposta: em pé, reservar 480 px embaixo (`free = HH - 480 - py`) ou pôr "TROCAR BOTÕES" na aba
  CONTROLES como linha do painel em vez de botão solto.   Dono sugerido: estetica

### QI-02 — O aviso do chefe ("MARÉ BAIXA: ATAQUE AGORA!") cobre as marcas I/II/III da barra de vida
- Lente: Lemarchand (texto por cima de texto) / PLAY (estado do jogo legível)   Camada MDA: estética
- Gravidade: S2   Alcance: Rei Tubarão (todas as trocas de maré); conferir os outros chefes que usam faixa no alto   Custo estimado: P
- Evidência: `fases/capturas/sharkking/c3.jpg`: as marcas "I", "II" e "III" ficam enfiadas nas letras do aviso amarelo.
  Código: a barra fica em y=88 com as marcas em `ch + 10`, ou seja de 122 a 139 px (`src/scenes/UIScene.ts:803,811`), e o
  aviso fica em `cam.scrollY + 150` com 34 px, ou seja de 133 a 167 px (`src/game/sharkking.ts:76`).
- Por quê: o pilar P2 (ler e reagir) pede que o aviso de "agora pode bater" seja o que mais chama o olho, e não
  que ele se misture com o HUD. Também viola a meta de 0 telas com texto por cima de texto.
- Proposta: descer o aviso para `scrollY + 200` (ou ancorar logo abaixo de `bossBox`) e, de preferência, usar o
  `UIScene.banner` comum, que já tem posição reservada.   Dono sugerido: estetica

### QI-03 — O anel de seleção do mapa-múndi risca o nome da área escolhida
- Lente: Lemarchand (o que chama o olho não pode tapar o que se quer ler)   Camada MDA: estética
- Gravidade: S3   Alcance: Mapa-múndi, deitado e em pé, em todas as áreas   Custo estimado: P
- Evidência: `capturas/telas/world_paisagem.jpg` e `world_retrato.jpg`: "ILHAS DA MARÉ" fica cortado pelo traço
  amarelo do anel. Código: o anel é uma elipse de altura `r*1,2` centrada em `y+6`, com depth 18
  (`src/scenes/WorldScene.ts:154,194-195`), e o nome fica em `y+66` com depth 12 (`WorldScene.ts:807`).
  A borda de baixo do anel cai bem em cima do nome.
- Por quê: a área escolhida é justamente a que o jogador quer ler, e ela é a única com o nome riscado.
- Proposta: desenhar o nome acima do anel (depth 19) ou achatar o anel (`r*1,0` centrado em `y-4`) para ele passar
  por cima do nome.   Dono sugerido: estetica

### QI-04 — Caminho até jogar: 6 confirmações a cada sessão, até para quem só continua o save
- Lente: PLAY (usabilidade: "o jogador entra no jogo rápido"; não repetir telas já vistas)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as sessões do modo história   Custo estimado: P
- Evidência: título JOGAR → modos HISTÓRIA (`MenuScene.ts:635`) → save (`SlotsScene.ts:225-238`, "continuar" também
  manda para `controls`) → ESCOLHA O CONTROLE CONFIRMAR (`ControlsScene.ts:362`) → COMO JOGAR CONTINUAR
  (`HowToScene.ts:367-369`) → mapa ENTRAR → fala da fase (`StoryScene.ts:357`). Nenhuma dessas telas é pulada
  quando só existe um aparelho ou quando o save já tem progresso.
- Por quê: o GDD §3 promete sessões curtas (fases de 1 a 3 min), e 6 telas antes da primeira fase pesam numa
  sessão de 3 minutos.
- Proposta: em "continuar" (`SlotsScene.continue`) com um único aparelho conectado, ir direto ao destino de
  `HowToScene.ts:367-369` usando o aparelho atual. Mostrar a COMO JOGAR só no save novo ou quando o aparelho mudar.   Dono sugerido: dinamica

### QI-05 — HUD da fase: "PLAYER 1" é o maior texto da tela, enquanto vidas e ouro ficam pequenos ou somem
- Lente: Lemarchand (atenção reflexa gasta em informação inútil) / PLAY (estado do jogador sempre visível)   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases do modo história, sozinho   Custo estimado: P
- Evidência: `fases/capturas/shore/c1.jpg`, `darkmine/c2.jpg` e `goblinking/c2.jpg`: o nome "PLAYER 1" tem 44 px
  com contorno (`src/game/Hud.ts:54,75-84`) e ocupa uns 220 px no canto de baixo. As vidas ficam num
  "x ∞" de 24 px no canto oposto (`UIScene.ts:1017-1028`), e o ouro só aparece quando cai moeda e some
  2,6 s depois (`UIScene.ts:1050-1072`). No modo história solo o nome não diz nada.
- Por quê: o HUD deve mostrar vidas, reserva e ouro sem tirar o olho da ação. Aqui o elemento que mais
  chama o olho não carrega informação, e o que importa para decidir (quantas vidas restam) é o menor.
- Proposta: no modo história com um jogador, esconder o nome (ou reduzir para 22 px) e pôr vidas e ouro ao lado do
  avatar e da reserva, num bloco só. Manter o nome no versus.   Dono sugerido: estetica

### QI-06 — Mapa-múndi em pé mostra só metade do mundo e não deixa arrastar
- Lente: PLAY (navegação; o jogador vê as opções que tem)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Mapa-múndi em pé   Custo estimado: M
- Evidência: `capturas/telas/world_retrato.jpg`: Minas dos Goblins, Bosque dos Gnomos e Terras de Fogo não aparecem,
  e "Santuário do Xa…" e "Reino das As…" estão cortados. A dica de baixo diz "TOQUE NUMA ÁREA PARA ESCOLHER", mas não
  dá para tocar no que não aparece. Código: o zoom fica de 1 a 1,8 e a câmera segue o herói (`WorldScene.ts:119-125,159`).
  Não há tratamento de arrastar (nenhum `drag`/`pointermove` no arquivo). O mapa de fases em pé deixa arrastar
  ("ARRASTE O MAPA PARA OS LADOS", `map_retrato.jpg`).
- Por quê: o jogador perde a noção de "mundos 3 a 7 em qualquer ordem" (GDD §7), porque as escolhas não aparecem.
- Proposta: copiar o arraste horizontal do MapScene para o WorldScene em pé (soltar o `startFollow` enquanto arrasta).
  Opção mais simples: zoom que caiba a largura toda (`zoom = H / MW`) no primeiro quadro.   Dono sugerido: estetica

### QI-07 — Dicas de comando fixas no texto: teclado aparece no toque e a ajuda se mistura com a descrição
- Lente: PLAY (instruções certas para o aparelho em uso)   Camada MDA: estética
- Gravidade: S3   Alcance: Mapa de fases, Empório, Saves, Poderes do Duelo, Vila   Custo estimado: P
- Evidência: `capturas/telas/map_retrato.jpg`: a descrição da fase termina com "◀" sozinho no fim da linha e
  "▶ ESCOLHER · ENTER / A / TOQUE: ENTRAR · ESC: MUNDO" na linha de baixo. A dica de comando foi colada na lore
  (`src/scenes/MapScene.ts:983-984`). Também ficam fixas: `ShopScene.ts:165`, `SlotsScene.ts:53` e `LoadoutScene.ts:74`
  ("P2: ↑/↓ ESCOLHE, . MARCA": a tecla "." some no texto, ver `loadout_paisagem.jpg`). Os selos dos botões já mudam com o
  aparelho (`src/ui/hotkey.ts:19-51,115-120`), mas essas linhas não mudam.
- Por quê: no celular deitado o jogador lê "ENTER / ESC" sem ter teclado. A ajuda colada na descrição faz o
  texto da história parecer instrução.
- Proposta: tirar a dica do `this.info` do MapScene e pôr numa linha própria. Escolher o texto das dicas por
  `inputMode()` (teclado, controle ou toque) e escrever as teclas como selos ("[.]") em vez de pontuação solta.   Dono sugerido: estetica

### QI-08 — Vidas: três jeitos diferentes de contar
- Lente: PLAY (terminologia consistente; o jogador entende a regra)   Camada MDA: mecânica
- Gravidade: S3   Alcance: Saves, HUD de todas as fases com limite   Custo estimado: P
- Evidência: `capturas/telas/slots_paisagem.jpg` diz "recomeça a fase após 9 mortes" (Fácil), "após 5 mortes" (Padrão) e
  "na 3ª morte" (Difícil) (`SlotsScene.ts:24-26`). O HUD desenha `limit - 1` caveiras (9, 5 e 2) (`GameScene.ts:679`,
  `UIScene.ts:1021-1024`). O GDD §3 e o código dizem 10, 6 e 3 vidas (`src/game/progress.ts:417-421`). O Difícil é escrito
  de um jeito diferente dos outros dois.
- Por quê: o jogador não sabe se a 2ª caveira apagada no Difícil é a última chance, e isso fere P2 ("morrer é
  culpa do jogador", então a regra precisa ser clara).
- Proposta: usar uma regra só: "N vidas" na tela de save (10, 6 e 3) e N caveiras no HUD (`setLives(limit - deaths, limit)`), com a
  última caveira piscando.   Dono sugerido: mecanica

### QI-09 — A pausa não abre sozinha quando a janela perde o foco, e o MENU no toque deitado fica entre os botões
- Lente: PLAY (o jogador pode parar a qualquer momento; interrupção não pune)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as fases, principalmente no celular   Custo estimado: P
- Evidência: só existem tratamentos de `blur`/`visibilitychange` que soltam os toques (`src/game/touch.ts:139-140`).
  Nada chama `openPause()` nesses casos: os únicos que abrem a pausa são ESC/P (`UIScene.ts:116-117`), START
  (`GameScene.ts:877`) e o botão MENU. Quando o celular volta de outro app, a fase continua no meio de um pulo ou
  de um chefe. Além disso, o MENU fica em `720 - 34` no centro de baixo mesmo quando o HUD sobe por causa do toque
  (`UIScene.ts:129,166`), justamente entre os direcionais e os botões de ação.
- Por quê: perder uma vida por causa de uma ligação ou de uma notificação é morte que não é culpa do jogador (P2).
- Proposta: em `game.events.on('blur' | 'hidden')`, chamar `ui.openPause()` (fora do online). No estilo `top`
  (toque deitado), pôr o MENU no alto ao lado das vidas.   Dono sugerido: dinamica

### QI-10 — O painel de instruções do voo cobre a área do jogador
- Lente: Lemarchand (o texto vai para onde o olho não precisa estar)   Camada MDA: estética
- Gravidade: S4   Alcance: as 5 fases de voo (plane, flight, stormflight, duskflight, skyroute)   Custo estimado: P
- Evidência: `fases/capturas/plane/c2.jpg`: a placa escura com "↑ ↓ ← → VOAR / SEGURE ATACAR…" fica no canto de cima à
  esquerda e encosta no anel da montaria, que é onde o jogador está. Código: `src/game/shmup.ts:670` posiciona a placa a 24 px da
  borda esquerda, porque "os inimigos entram pela direita". Mas no tiro lateral a esquerda é a casa do jogador. A placa
  também mostra setas no toque.
- Por quê: nos primeiros 5 s do voo o jogador precisa ver a própria nave.
- Proposta: placa no centro de cima, abaixo dos pontos de cenário, com o texto de `inputMode()` (no toque:
  "manche: voar · TIRO: atirar").   Dono sugerido: estetica

### QI-11 — Pequenas sobreposições e cortes nas telas de fora da fase
- Lente: PLAY (polimento visual dos menus)   Camada MDA: estética
- Gravidade: S4   Alcance: Controles, Configurações, Vila, Mapa-múndi e Empório   Custo estimado: P
- Evidência:
  - `controls_paisagem.jpg`: a bandeja de aparelhos (`ControlsScene.ts:329`, y=584 ×0,9) cobre o selo "ENTER" do CONFIRMAR
    (`ControlsScene.ts:114`, y=668); só aparece "NTER".
  - `settings_paisagem.jpg`: o "100%" do Tremor da tela passa da borda do painel (`SettingsScene.ts:301`, `cy + 30`).
  - `village_retrato.jpg`: o selo "ESC" do botão MUNDO sai pela esquerda da tela, e "VILA DOS OSSOS" fica espremido entre MUNDO e NÍVEL 1.
  - `world_paisagem.jpg`: o título "MODO LIVRE · NÍVEL 1 · FRAGMENTOS 0/9" quase encosta no botão "VILA · 300 OURO".
  - `shop_paisagem.jpg` e `shop_retrato.jpg`: a moldura da carta escolhida invade a carta vizinha, e em nomes de duas
    linhas o preço fica colado na borda. O ícone do "Manto de nuvem" (branco no creme) quase não aparece.
- Por quê: cada caso é pequeno, mas juntos fazem o menu parecer menos cuidado que o jogo (P5, pequeno e caloroso).
- Proposta: subir a bandeja dos Controles 20 px; pôr o valor do controle deslizante dentro do painel (`cy - 34`, ao lado do
  rótulo); tirar o selo de borda fora da tela (limitar o x do selo a ≥ 4); no Empório, encolher a moldura escolhida
  para dentro da carta e contornar o ícone do manto.   Dono sugerido: estetica

### QI-12 — Oficina: tela em pé não adaptada e sem selos de tecla
- Lente: PLAY (consistência entre telas)   Camada MDA: estética
- Gravidade: S4   Alcance: Oficina de fases   Custo estimado: M
- Evidência: `maker_retrato.jpg`: os botões continuam do tamanho de computador numa faixa de 130 px no alto, e
  mais de 85% da tela fica vazia. `maker_paisagem.jpg` não tem os selos de tecla que todas as outras telas têm
  (`grep hotkey( src/scenes/MakerScene.ts` = 0; a interface é DOM, `MakerScene.ts:111-158`). O ESC funciona
  (`MakerScene.ts:132-137`), mas nada na tela mostra isso.
- Por quê: o pilar de Expressão (GDD §6) depende da Oficina, e no celular em pé ela parece outro produto.
- Proposta: no CSS da `.mk-*`, uma regra `@media (orientation: portrait)` que aumente botões e abas (×1,6);
  pôr "ESC" visível no botão MENU.   Dono sugerido: estetica

---

## O que está bom (não estragar)

1. **Selos de tecla que mudam com o aparelho** (`src/ui/hotkey.ts`): todo botão de menu tem tecla e botão de controle
   e mostra o selo certo (teclado, controle ou nada no toque). Dá para navegar os menus sem mouse.
2. **Telas em pé de verdade**: Saves, Diário, Poderes do Duelo, Empório e Mapa de fases reorganizam o layout em vez de
   só esticar (`slots_retrato.jpg`, `journal_retrato.jpg`, `shop_retrato.jpg`). O mapa de fases em pé tem setas grandes e
   arraste ("ARRASTE O MAPA PARA OS LADOS").
3. **Barra do chefe em 3 partes com nome e título** (`sharkking/c3.jpg`): fácil de ler e coerente com o GDD §5. A
   caixa da reserva fica no canto, longe do centro, como pede o comentário em `Hud.ts:103-104`.
4. **Pausa completa e navegável** (`UIScene.ts:424-481`): continuar, configurações, reiniciar e sair, por teclado,
   controle e toque, com versão própria para online e Oficina.
5. **Configurações organizadas em abas** (Jogo, Tela, Áudio, Controles, Acessibilidade), com explicação curta em cada
   opção e "Restaurar padrão" (`settings_paisagem.jpg`). O remapeamento separa teclado e controle (`remap_paisagem.jpg`).
