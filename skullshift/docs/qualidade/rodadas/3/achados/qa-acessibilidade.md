# Rodada 3: achados de acessibilidade (qa-acessibilidade)

Lente: Game Accessibility Guidelines (básico e intermediário). Evidência: o pacote
`validacao/qualidade/rodada-3/` (coleta no commit 7212a3c: `capturas/telas/`, `robos/rel_*.json`) e o código
atual em `src/` (working tree, depois de 34ff4c9 e 40ddceb). Antes de escrever, conferi cada linha no código atual.
Não rodei o jogo. O modo coop (`coop*.ts`, `CoopScene`, `ui/coophud.ts`, `docs/coop/`) entrou na lente.

## O que mudou desde a rodada 2 (não repetir)

- **Resolvido (R2-08)**: existe a aba AJUDA com **Tamanho do texto** (100/125/150%) e **Tiro automático (voo)**
  (`SettingsScene.ts:66-72`, `settings.ts:46-48`, `:170-177`). Os balões (`speech.ts:30`, `:50`) e a visual novel
  (`StoryScene.ts:140`) usam `textPx`. Os `SpeechBubble` do coop (`GameScene.ts:972-988`) herdam isso.
- **Resolvido (R2-02)**: o golpe inimigo tem preparo ≥ 300 ms e um brilho com cor própria (`Fighter.ts:28`, `:854-866`).
  Por isso o antigo A11Y-10 (aviso de 60 ms) perdeu força e **não é repetido** aqui: o brilho continua com 60 ms,
  mas a pose de preparo agora dá o aviso.
- **Resolvido (S3-5 do coop)**: a tela da dupla tem um texto de ajuda próprio para toque (`CoopScene.ts:93`).

## O que existe hoje (SettingsScene / RemapScene)

- `SettingsScene.ts:22-73`: abas JOGO (velocidade do texto, comentários, contra-relógio, tremor), TELA (tela cheia,
  resolução, alta resolução, brilho), ÁUDIO (geral, efeitos, música), CONTROLES (correr com toque duplo, tamanho e
  opacidade do toque, vibração), ACESSIBILIDADE (daltonismo, clarões, efeitos de movimento, transição simples) e
  AJUDA (tamanho do texto, tiro automático). **A aba AJUDA tem 2 das 4 linhas que cabem** (o limite é o vão em pé,
  `SettingsScene.ts:244`).
- `RemapScene.ts` + `remap.ts:11-28`: teclado (10 ações, `reserve` incluída como "Soltar reserva") e controle
  (5 ações). Toque: não.
- `buttons.ts`: placas e falas trocam PULAR/ATACAR/DEFESA/PEGAR pela tecla em uso, inclusive a tecla remapeada.
  RESERVA não entra (`buttons.ts:12`).
- Dificuldade: só muda vidas. No coop: Fácil 12, Padrão 8, Difícil 4, e o balão dura 10/8/6 s (`coop.ts:218-224`).

---

### A11Y3-01: Coop no toque não tem como passar a forma (a mecânica central)
- Lente: GAG básico (todas as ações em todos os controles) / PLAY (usabilidade)   Camada MDA: mecânica
- Gravidade: S1   Alcance: coop local e online no celular e no tablet (as 4 fases)   Custo estimado: P
- Evidência:
  - O passe sai só de `Intent.reserve` (`coopscene.ts:207-210`, `:327`).
  - No toque, `reserve` nunca é ligado. O ramo do toque em `controls.ts:219-231` lê move, pulo, ataque, defesa,
    pegar, agachar e subir, mas não `reserve`. `ButtonId` não tem botão de reserva (`touch.ts:5`), nem o layout do
    coop deitado (`touch.ts:84-92`). O modo por gestos também não tem (`controls.ts:233-236`).
  - O contorno da história (agachar + pegar e tocar na caixa da reserva) está desligado no coop:
    `reserveOn = this.mode !== 'coop' && …` (`GameScene.ts:514`), e o HUD do coop não tem nada que se possa tocar
    (`ui/coophud.ts`: nenhum `setInteractive`/`pointerdown`).
  - Num aparelho só de toque, o padrão da dupla é `['touch', 'touch']` (`CoopScene.ts:244`).
  - GDD-COOP §12: "Cada fase tem pelo menos um passe de forma obrigatório". A placa da fase 1 pede isso
    (`coopLevels.ts:56`, "RESERVA joga a forma para o parceiro"). O teste v1 validou o toque só na navegação dos
    menus (`docs/coop/TESTES-v1.md:31`).
- Por quê: pilar C2 ("a forma passa de mão") e C3 ("sem trava"). Uma dupla no celular, ou um jogador online pelo
  celular, não termina a fase. A falha está no controle, não no jogador.
- Proposta:
  1. `touch.ts`: `ButtonId` ganha `'pass'`. Em `LANDSCAPE_COOP` entra `['pass', 402, 562, 34, '']` no lugar do `pick`,
     e o `pick` vai para `['pick', 232, 640, 30, '']`. Assim, os botões continuam abaixo do chão, como diz o
     comentário de `:79-83`. No retrato, o botão entra só quando `coop`.
  2. `TouchState.passPressed`, um toque de cada vez, como `pickPressed`. O rótulo é "PASSA" e o ícone é o osso.
  3. `controls.ts:229`: `reserve = t.passPressed ?? false`.
  - Aceite: com o e2e do coop em `coop_1`, um toque em PASSA lança o osso (`stats.passes` passa de 0 para 1). A
    história e o versus não mudam, porque o botão só existe com `coop`.
  - Dono sugerido: mecanica (`touch.ts`, `controls.ts`)

### A11Y3-02: No coop, nenhum texto diz qual tecla passa a forma, e o aviso de reanimar ignora a troca de botões
- Lente: GAG básico (instruções claras, remapear)   Camada MDA: estética
- Gravidade: S2   Alcance: coop, as 4 fases, teclado e controle   Custo estimado: P
- Evidência:
  - A placa diz "RESERVA joga a forma" (`coopLevels.ts:56`), mas RESERVA não é tecla. `buttonize` só troca 4 ações
    (`buttons.ts:12`), e no coop ele fica sem controle definido (`GameScene.ts:498`, só na história com 1 jogador).
  - A tecla real (R ou TAB no teclado esquerdo, vírgula no direito, SELECT no controle: `controls.ts:77-99`,
    `remap.ts:26`) não aparece em nenhuma tela do coop. Busquei R, TAB, VÍRGULA e SELECT em `CoopScene.ts`,
    `coophud.ts`, `data/coop.ts` e `coopLevels.ts`: nada.
  - "Como jogar" não mostra a ação (`HowToScene.ts:112-121`: 6 ações, sem reserva). Na troca de botões ela se chama
    "Soltar reserva" (`remap.ts:26`), um nome que não serve para o coop.
  - O aviso de reanimar usa teclas fixas (`coophud.ts:39-48`: `'kb-left': 'F'`, `'kb-right': 'ENTER'`,
    `pad0: 'ATAQUE'`). Quem trocou o ATACAR lê "SEGURE F" e segura a tecla errada. `buttons.ts:56-63` já sabe ler
    a troca.
- Por quê: C2 e C3. Quem não descobre o passe ou o reanimar fica parado: é o "jogador fraco > 10 s sem jogar".
- Proposta:
  1. `buttons.ts`: exportar `actionKey(device, act)`, que devolve o nome da tecla (remapeada ou padrão) para
     `jump | attack | guard | pick | reserve`. `KEYS` ganha `reserve` (R, R, `,`, SELECT, SELECT, PASSA).
  2. `coophud.ts:256`: trocar `ATTACK_LABEL` por `actionKey(devices[mate], 'attack')`.
  3. A placa de `coopLevels.ts:56` diz "PASSE (P1: {r1} · P2: {r2}) joga a forma…", com as duas teclas da dupla.
     Também pode haver uma linha fixa no HUD do coop na fase 1.
  4. Em `remap.ts:26`, o rótulo vira "Reserva / passe (coop)".
  - Dono sugerido: estetica (`coophud.ts`, `buttons.ts`), com o `coopLevels.ts` para quem for dono das fases do coop

### A11Y3-03: Faltam as duas assistências motoras: 52% das mortes dos robôs ainda são água ou queda (continua A11Y-02)
- Lente: GAG intermediário (ajuda motora, dificuldade ajustável) / Fluxo   Camada MDA: mecânica
- Gravidade: S2   Alcance: todas as fases da história e os chefes   Custo estimado: M
- Evidência:
  - Robôs da rodada 3 (`robos/rel_*.json`, campo `causas.causes`, 132 fases): 718 mortes, sendo 339 água, 31 queda
    e 348 golpe. No agressivo, 200 de 296 são água ou queda (68%). As piores fases são todas de água:
    `floodgates` 7, `chase` 6, `mangrove` 6, `sheeppen` 6 e `reef` 7 (5 água).
  - Da proposta da rodada 2, entrou só o `autoFire`. `safetyNet` e `boneShield` não existem (`settings.ts:10-50`; a
    busca em `src/` não acha nada).
  - As peças continuam prontas:
    - o sentido aranha (`GameScene.ts:2762-2769`, ainda só `spider`);
    - a bolha de escudo do voo (`shmup.ts:216-238`, `:637-640`);
    - o `parryBonus` (`GameScene.ts:1904`).
  - A aba AJUDA tem 2 linhas livres (`SettingsScene.ts:66-72`).
- Por quê: Fluxo e P2. Para quem joga com uma mão ou tem tremor, a única alavanca continua sendo o número de vidas.
- Proposta: a mesma da rodada 2 (A11Y-02, itens 2 e 3), com as linhas novas:
  - **rede**: em `updateSpiderSense` (`:2764`), aceitar o jogador quando `mode === 'story' && settings().safetyNet`;
  - **escudo**: em `killFighter`, logo depois do bloco do Osso Teimoso (`:2386-2392`);
  - `parryBonus` + 80 em `:1904`.
  - Duas linhas na aba AJUDA.
  - **Nunca no coop online nem no versus**: as regras do coop são lockstep (GDD-COOP §9), e uma opção local quebraria
    a sincronia.
  - Aceite: com `safetyNet`, o agressivo em `floodgates` e `mangrove` cai de 7 e 6 mortes para ≤ 2. Com `boneShield`,
    o 1º golpe não mata e o 2º mata. `settings.test.ts`: as duas chaves voltam a `false` com lixo.
  - Dono sugerido: mecanica

### A11Y3-04: "Tamanho do texto" não chega às placas (14 px), às lembranças nem à visual novel do coop
- Lente: GAG básico (texto legível)   Camada MDA: estética
- Gravidade: S2   Alcance: placas de todas as fases (história e coop), lembranças, capítulos do coop   Custo estimado: P
- Evidência:
  - **Placas**: `level.ts:4785`, `fontSize: '14px'` fixo. É o texto que ensina (P3, kishōtenketsu). No coop as placas
    ensinam o passe, o degrau e o reanimar (`coopLevels.ts:49`, `:56`, `:65`, `:75`). Num celular deitado (fator
    ~0,66), isso dá ~9 px.
  - **Lembrança**: `GameScene.ts:1843`, `'25px'` fixo. A ajuda da opção promete "Falas e lembranças maiores"
    (`SettingsScene.ts:69`), e a lembrança não muda.
  - **Visual novel do coop**: `CoopScene.ts:594-596`, nome com 26/38 px e fala com 26/40 px fixos. A do jogo principal
    escala (`StoryScene.ts:140`).
  - `textPx` só é usado em `speech.ts` e `StoryScene.ts` (grep em `src/`).
- Por quê: P4 e C1. O ensino do coop está nas placas; se a placa não se lê, a dupla não aprende o passe.
- Proposta:
  1. `level.ts:4785`: `fontSize: textPx(14)` (a placa se mede pelo texto, `:4788-4789`, então cresce sozinha).
  2. `GameScene.ts:1843`: `textPx(25, 1.25)` (a largura já tem limite de 820).
  3. `CoopScene.ts:596`: `textPx(P ? 40 : 27, 1.25)`, com o mesmo teto da `StoryScene` (a caixa de 190 px).
  - Aceite: a 100%, os mesmos px de hoje. A 150%, a placa de `coop_1` fica com 21 px e não cobre o spawn (o
    deslocamento de `:4790-4800` usa o `w` novo).
  - Dono sugerido: estetica

### A11Y3-05: "Clarões na tela" ainda deixa clarões passarem, entre eles o do Troll do coop (continua A11Y-03)
- Lente: GAG básico (evitar e avisar sobre flashes)   Camada MDA: estética
- Gravidade: S3   Alcance: casarão, mapa do mundo, chefes, chefe do coop   Custo estimado: P
- Evidência:
  - `settings.ts:199-203` só filtra `Camera.flash`, não exporta `flashesOn()`, e o padrão é ligado (`settings.ts:59`).
    Não existe nenhum aviso de fotossensibilidade (a busca por "fotossens" e "epilep" não acha nada).
  - Não passam pelo filtro:
    - o relâmpago do casarão, um tween de retângulo de 1280×420 (`level.ts:4045-4050`);
    - os raios do mapa (`WorldScene.ts:813-830`);
    - a `warnMark` de 120 ms com ida e volta (~4 Hz, `boss.ts:498`).
  - **Novo, no coop**: o Troll pisca **branco cheio** em 15 Hz por 200 ms a cada golpe (`coopboss.ts:539-542`,
    `flashF = 12` em `:612`, `% 4 < 2`). Com dois jogadores batendo nas costas, isso se repete várias vezes por
    segundo, num sprite grande.
- Por quê: P5; fotossensibilidade é item básico das GAG.
- Proposta:
  1. `export const flashesOn = () => current.flashes` em `settings.ts`.
  2. Com a opção desligada:
     - o relâmpago do casarão e os raios do mapa não aparecem;
     - a `warnMark` fica fixa, com alfa 0,6, sem piscar;
     - o Troll recebe um `setTint(0xffd0d0)` fixo nos 12 quadros, sem `setTintFill` alternado.
  3. Uma linha de aviso na primeira abertura, apontando a opção.
  - Dono sugerido: estetica (`coopboss.ts` é só visual nesse trecho)

### A11Y3-06: O tempo das falas não lê "Velocidade do texto", na história nem no coop (continua A11Y-04)
- Lente: GAG básico (tempo de leitura)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as fases com falas e o coop   Custo estimado: P
- Evidência:
  - História: são 6 contas fixas, sem `textSpeed`:
    - `GameScene.ts:1799` (2800/58);
    - `:3198` (2400/55);
    - `:3335` (2600/55);
    - `:3380`, `:3444` e `:4054` (2400/60).
  - **Coop**: `coopscene.ts:604-613`, onde a fala dura (90 + 3×letras) quadros, ou seja, 1,5 s + 50 ms por letra
    (~20 letras/s no fim de uma fala longa), e o comentário dura 1400 ms fixos. O público é de 10 anos ou mais
    (GDD §3), e o coop é jogado em dupla no sofá, com atenção dividida.
  - `textSpeed` só vale na visual novel (`settings.ts:165-167`), mas a ajuda diz "falas da história"
    (`SettingsScene.ts:26`).
- Por quê: P4; a pista perdida não volta.
- Proposta:
  1. `readMs(len, perChar, min)` em `settings.ts` (fator 1,6 / 1 / 0,85 / 0,85), usado nas 6 contas.
  2. No coop, aplicar o fator **só no tempo do balão** (`GameScene.ts:987`, `delayedCall(ms * fator)`) e não no
     `beatBusy`, que é estado da simulação. Em partida online, fator 1. Senão, os dois aparelhos ficam diferentes.
  - Dono sugerido: mecanica (`GameScene.ts`, `settings.ts`)

### A11Y3-07: "Cores para daltonismo" não chega ao coop: o HUD fica laranja e Bolota continua vermelha
- Lente: GAG básico (não depender só de cor) / consistência   Camada MDA: estética
- Gravidade: S3   Alcance: o coop inteiro (sprite, marcador, balão, rastro do passe, meia-lua do Troll)   Custo estimado: P
- Evidência:
  - O daltonismo troca `PLAYER_TINT[1]` e `PLAYER_HEX[1]` para laranja (`settings.ts:186-187`), e o HUD do coop usa
    esses valores (`coophud.ts:254`, `:261`, `:299`, `:306`, `:318`).
  - A arte do coop é feita com tons fixos e não lê o daltonismo:
    - `PLAYER_TONES` (`coopart.ts:42-45`), `BOLOTA_PALETTE` (`:33-37`) e `KNOT` do HUD (`coophud.ts:57-60`);
    - esses tons fazem o marcador P2, o laço do balão, o rastro do osso e a meia-lua `guard_arc_p2`
      (`coopart.ts:190`, `:209`, `:313`, `:459`).
  - Com a opção ligada, "Esperando Bolota..." aparece em laranja, mas a Bolota e o marcador dela continuam vermelhos.
  - A meia-lua do Troll mostra **só pela cor** quem ele está vigiando (`coopart.ts:440-470`; o texto "De olho em…",
    `coophud.ts:318`, fica longe, embaixo da barra).
  - O marcador tem número (`coopart.ts:197`), e isso é bom.
- Por quê: P2 e C1. No sofá, "quem o troll vigia" decide quem bate. A cor que manda nessa decisão é justamente a que
  a opção quis trocar.
- Proposta:
  1. `coopart.ts`: o 2º tom passa a vir de uma função `p2Tones()` (laranja `0xff9f1c` com o daltonismo ligado). As
     chaves das texturas do P2 ganham o sufixo `_cb` quando o daltonismo está ligado (o recolor de Bolota também).
  2. `coophud.ts:57-60`: o `KNOT[1]` vem da mesma função.
  3. Um "1" ou "2" na ponta da meia-lua (o `glyph` de `coopart.ts:166` já existe).
  - Dono sugerido: estetica

### A11Y3-08: Textos na cor do jogador abaixo de 4,5:1, e o coop depende deles para os avisos (continua A11Y-05)
- Lente: GAG básico (contraste)   Camada MDA: estética
- Gravidade: S3   Alcance: HUD de todas as fases, versus e todos os avisos do coop   Custo estimado: P
- Evidência:
  - O nome no HUD usa a cor do jogador com contorno `#10223a` (`Hud.ts:79-81`). Contraste: `#2f86e0` dá 4,27:1 e
    `#e5463a` dá 4,02:1 (calculado pela fórmula da WCAG). A diferença de luminância entre P1 e P2 é de só 1,06:1.
  - No coop, a mesma cor pinta os avisos que decidem a dupla:
    - "BOLOTA: SEGURE F" (`coophud.ts:261`);
    - "Esperando Bolota... 3" (`:299`);
    - "De olho em Pico" (`:318`, 16 px deitado, `:184`);
    - "DE PÉ!" (`:328`).
  - O quadrado apagado do anel do balão (`RING_OFF 0x445566`, `coophud.ts:55`) tem 2,09:1 contra o contorno. Nos
    últimos 2 s, o anel pisca entre essa cor e a do jogador (`:253-254`), então o "está acabando" quase não se vê.
- Por quê: P2 (ler num relance) e C3 (o aviso de reanimar é o que evita perder vida).
- Proposta:
  1. Criar `PLAYER_TEXT = ['#5aa8ff', '#ff7a6a']` (6,46:1 e 6,28:1), com laranja `#ffb44d` no daltonismo, só para
     **texto**, em `ui/devices.ts`.
  2. Usar essas cores em `Hud.ts:79` e nas 4 linhas do `coophud.ts`.
  3. `RING_OFF` passa para `0x8a98a8`.
  - O disco, o sprite e o marcador não mudam.
  - Dono sugerido: estetica

### A11Y3-09: Botões de toque pequenos no coop deitado, GRANDE é só +15% e não há espelhamento (continua A11Y-06)
- Lente: GAG básico (alvos de toque grandes, remapear)   Camada MDA: mecânica
- Gravidade: S3   Alcance: celular e tablet, mais apertado no coop deitado   Custo estimado: P
- Evidência:
  - `touch.ts:225` ainda usa `[0.82, 1, 1.15][touchSize]`.
  - No coop deitado, os raios são de 28 a 48 px na tela de 1280 (`touch.ts:84-92`). AGACHAR tem 56 px de diâmetro,
    ~37 px CSS num 844×390, abaixo dos 44 px recomendados. DEFENDER (64 px, ~42 px CSS) e PEGAR (68 px) ficam no
    limite.
  - O teste do coop registrou que "os círculos de cima (DEF/PEGA) ainda tocam a faixa do chão"
    (`docs/coop/TESTES-v1.md:200`).
  - `RemapScene` não tem toque.
- Por quê: autonomia motora (canhotos, uma mão, tremor).
- Proposta:
  - GRANDE = 1,3 (`fitRadii`, `touch.ts:227` e `:240`, já evita sobreposição e borda);
  - no coop, raio mínimo de 34 px antes da escala.
  - O espelhamento (`touchMirror`) fica para quando a aba CONTROLES tiver espaço. A AJUDA tem 2 linhas livres, mas
    o A11Y3-03 usa as duas.
  - Dono sugerido: mecanica (dono de `touch.ts` com A11Y3-01)

### A11Y3-10: Dica do voo com setas fixas e "segure ATACAR" mesmo com o tiro automático ligado (continua A11Y-07)
- Lente: GAG básico (remapear, instrução correta)   Camada MDA: estética
- Gravidade: S4   Alcance: 5 fases de voo   Custo estimado: P
- Evidência: `shmup.ts:716-720` usa um texto fixo, "↑ ↓ ← →  voar  ·  segure ATACAR (ou TIRO) para atirar",
  que não passa por `say()`. Com `autoFire` (`shmup.ts:326`), a frase manda segurar um botão que não precisa
  mais ser segurado. As 5 fases de voo são as que travam os 3 robôs (`robos/resumo.txt`).
- Proposta: "MOVER  voar"; com `settings().autoFire`, a segunda parte vira "tiro automático". Passar o texto por
  `say()`.
  - Dono sugerido: mecanica (dono de `shmup.ts`)

### A11Y3-11: "Como jogar": as teclas do desenho só se distinguem pela cor, e falta RESERVA/PASSE (continua A11Y-09)
- Lente: GAG básico (não depender só de cor)   Camada MDA: estética
- Gravidade: S4   Alcance: Como jogar (teclado)   Custo estimado: P
- Evidência:
  - `capturas/telas/howto_paisagem.jpg`: as teclas do desenho são quadrados coloridos sem letra
    (`HowToScene.ts:127-131`).
  - Verde (PULAR), ocre (PEGAR) e laranja (ATACAR) ficam lado a lado (W, E, F).
  - A lista `rows` (`:112-121`) não tem a 7ª ação, a reserva, que no coop é o passe.
- Proposta: escrever a letra dentro de cada tecla colorida e acrescentar a linha "Reserva / passe" (R, `,`).
  - Dono sugerido: estetica

### A11Y3-12: O valor do controle deslizante ainda sai do painel (continua A11Y-08)
- Lente: PLAY (usabilidade)   Camada MDA: estética
- Gravidade: S4   Alcance: Configurações deitado (JOGO, TELA, CONTROLES)   Custo estimado: P
- Evidência: `capturas/telas/settings_paisagem.jpg`: o "100%" do Tremor da tela fica abaixo da borda do painel
  (y ≈ 580). O código é o mesmo: `SettingsScene.ts:274` (`rowH - 32`) e `:311` (`cy + 30`).
- Proposta: na linha compacta, o valor fica à direita do título (`x = pw - 30`, `y = y + 8`, origem `(1, 0)`).
  - Dono sugerido: estetica

---

## O que está bom (não estragar)

1. **A aba AJUDA nasceu do jeito certo**: um ponto só (`textScale`/`textPx`, `settings.ts:170-177`), 100% igual a
   antes (teste em `settings.test.ts:66-73`) e no máximo 4 linhas para não cobrir "TROCAR BOTÕES". As novas opções
   (A11Y3-03) devem caber nas 2 linhas que sobram.
2. **Os avisos do coop não dependem só de cor**: o marcador tem número (`coopart.ts:186-200`); "SEGURE F",
   "Esperando Bolota... 3" e "De olho em…" escrevem o nome; o anel do balão mostra o tempo por forma, não só por
   cor (`coophud.ts:236-266`).
3. **O coop é generoso por padrão**: tem balão para reanimar sem gastar vida, de 10/8/6 s, e reanimar segurando
   0,75 a 1,25 s (`coop.ts:218-224`), com 12 vidas no Fácil. Não tirar isso para "dar desafio".
4. **`buttons.ts` troca a ação pela tecla em uso, até a tecla remapeada** (`buttons.ts:56-63`). Basta estender essa
   peça para o coop e para RESERVA (A11Y3-02), sem criar outra.
5. **Filtro único de câmera** (`settings.ts:192-204`): tremor e clarões passam por um ponto só. As correções de
   A11Y3-05 devem usar o mesmo `flashesOn()`, e não espalhar condições.
