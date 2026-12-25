# Rodada 2 — qa-dificuldade (curva de dificuldade)

Lentes: Fluxo (Csikszentmihalyi) e PENS (competência). Fontes: `validacao/qualidade/rodada-2/robos/rel_*.json`
(3 robôs × 128 fases, **20 s por fase**, pulo segurado de 260 ms, campo `causas` com causa e faixa de x das mortes),
comparados com a rodada 1 (`validacao/qualidade/rodada-1/robos/`, 6 s por fase), mais as capturas
`validacao/qualidade/rodada-2/fases/capturas/` e o código em `src/`. Não rodei o jogo. As contas de alcance usam
`JUMP_V 580` e `GRAVITY 1500` (`src/config.ts:15-16`), corrida 240 px/s e pique 384 (`sensacao.json`) e corpo de 30 px
(`Fighter.ts:15`). Pulo cheio andando: 0,77 s no ar, **188 px**. Vão de N tiles precisa de `N·64 − 30` px.

**Não repito** (já estão em outros achados desta rodada): assistências e dificuldade que só muda vidas (DIF-04 →
A11Y-02), abelha (DIF-03 → VOO-06/FOR2-04), inimigos do voo nascendo na borda (DIF-07 → VOO-05), preparo dos golpes
(C2), aranha pendurada (C9/LD2-04), vida cheia do chefe depois de uma morte (CH-02), shore c0 e road c0 (LD2-01:
proposta de dados que eu **endosso**), Fuga da Forja (LD2-06), maré copiada em swamptide/lavatide (LD2-02/03).
DIF-01 foi resolvido (R1-04).

## Leitura rápida: 6 s × 20 s

| Robô | Rodada 1: mortes / 768 s | Rodada 2: mortes / 2560 s | Mortes por segundo | Causas na rodada 2 |
|---|---|---|---|---|
| agressivo | 111 | 377 | 0,145 → 0,147 | água 252, golpe 114, queda 11 |
| cauteloso | 88 | 280 | 0,115 → 0,109 | água 142, golpe 107, queda 28 |
| explorador | 71 | 256 | 0,092 → 0,100 | **golpe 166**, água 77, queda 11 |

- A taxa por segundo quase não mudou. As mortes não se concentram no começo das fases: o pulo variável (R1-01) não
  mudou o robô, porque 260 ms já é um pulo cheio (o corte só vale acima de −230 px/s, que acontece aos ~233 ms).
- O robô que pula direito (explorador) morre **2× mais por golpe do que por água**. Os "74% quedas" de A11Y-02 vinham
  das 8 primeiras fases e do agressivo, que pula às cegas. Para quem pula bem, o combate (C2) pesa mais que os buracos.
- 0 erros de página nas 384 execuções.

## Curva por mundo (rodada 2, 20 s por fase, 10 fases por mundo)

| Mundo (ordem) | agressivo: mortes / progresso médio | explorador: mortes / progresso | cauteloso: mortes | Causa dominante |
|---|---|---|---|---|
| Maré (1) | **50** / 34% | 26 / 44% | 38 | água (agressivo 40 de 50) |
| Pradaria (2) | 28 / 57% | **18 / 61%** | 40 | golpe (explorador 15 de 20) |
| Lagoa (livre) | 42 / 37% | 26 / 45% | 33 | água (agressivo) |
| Teias (livre) | 33 / 47% | 30 / 44% | 2* | golpe (explorador 20) |
| Forja (livre) | 45 / 36% | 20 / 47% | 27 | água/lava (agressivo 37) |
| Bosque (livre) | 38 / 41% | 30 / 45% | 32 | água |
| Minas (livre) | 33 / 47% | 28 / 47% | 22 | golpe (explorador 20) |
| Céu (livre) | 18 / 54% | 15 / 50% | 25 | golpe, queda |
| Reino (pacto) | 14 / 37% | 19 / 29% | 16 | 5 fases de voo (0% é a rolagem, de propósito) |

\* Teias: o cauteloso fica parado se defendendo (travado 17–19 turnos em 7 fases), artefato já descrito na rodada 1.

---

### DIF2-01 — O robô cauteloso só pula parado: as mortes por água dele medem o robô, não a fase
- Lente: PENS / método (a medida precisa medir o jogo)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: a meta do PLANO §6 ("cauteloso ≤ 2 mortes por fase nos mundos 1–2") e o aceite de LD2-01   Custo estimado: P
- Evidência:
  - `scripts/bots/bot.cjs:63-64`: `kb.down('d'); sleep(260); kb.up('d'); if (Math.random() < 0.25) await hop();`. O pulo
    sai **depois** de soltar a direita. `Fighter.ts:565` aplica `setVelocityX(it.move * speed)` também no ar, então o pulo é
    vertical. O robô só ganha uns 60 px no ar no turno seguinte. Ele não passa um vão de 2 tiles, que pede 98 px.
  - Prova: `crabs` c0 tem **um vão de 2 tiles e nenhum inimigo** (`level.ts`, `[[0,8],[10,10]]`, sem `enemies`). Mesmo
    assim o cauteloso morre **6 vezes, todas na água, em x 320–640**, com 13% de progresso. O agressivo (82%) e o explorador
    (77%) passam. O mesmo padrão aparece em `gun1` (6 de água em 320–640, 7%), `key4` (6, 19%), `woods` (6), `goblinking` e
    `lizardking` (6 de água no c0) e `shore` (5 em 320–640).
  - Por isso o aceite de LD2-01 ("cauteloso em shore sem morte em x < 1280") **não passa nem com a fase consertada**.
- Por quê: a meta mais importante da curva (mundos 1–2) está medindo o robô. A rodada 3 pode mexer em fases que não têm
  defeito, ou aprovar mudanças sem medida.
- Proposta (ferramenta, `scripts/bots/bot.cjs`):
  1. Em `state()` (linha 29), devolver também `gap: !s.level.isGround(pl.x + 70)`. `Level.isGround` existe em `level.ts:3817`.
  2. No `cauteloso` (linhas 63-64): `if (st?.gap) { await kb.down('d'); await hop(); await kb.up('d'); }` antes do passo
     normal. Fazer o mesmo no agressivo (pular quando `st.gap`, mantendo os 30% ao acaso).
  3. No PLANO §6, medir a meta dos mundos 1–2 com o cauteloso corrigido e, enquanto isso, com o explorador (hoje Maré 26
     e Pradaria 18 em 10 fases: Maré passa da meta, ver DIF2-02).
  Dono sugerido: dinamica (ferramenta do coletor)

### DIF2-02 — O mundo 1 é o que mais mata e o mundo 2 o que menos mata: a curva começa no alto e desce
- Lente: Fluxo (desafio cresce com a habilidade) / Kishōtenketsu   Camada MDA: dinâmica
- Gravidade: S2   Alcance: Maré (10 fases) e a passagem Maré → Pradaria   Custo estimado: P (dados)
- Evidência (tabela acima, `robos/rel_*.json`):
  - Agressivo: Maré **50** mortes (40 de água), o maior de todos os mundos. Pradaria 28.
  - Explorador: Maré 26 mortes e 44% de progresso. Pradaria 18 mortes e 61%, o mundo mais fácil do jogo.
  - Os picos da Maré, todos de água e no começo: `shore` (agressivo 7 em x 640–960), `floodgates` (7 em 320–960),
    `reef` (7 em 640), `masts` (6). `hightide`, o "bom exemplo" da rodada 1, mata o explorador 3 vezes na água em 640–1280.
  - O 1º vão letal do jogo (`shore` c0, tiles 9–11, `level.ts:307` com `mirror(SHORE_R2)`) tem **3 tiles**. É o mais
    largo de qualquer cenário comum dos mundos 1–2 até `windmill` (8ª da Pradaria). Andando, sobram 26 px (0,11 s). Com o
    pulo variável, é preciso **segurar PULAR por ≥ 170 ms** dos ~233 ms possíveis. Um toque (34 px de altura, 0,42 s no
    ar) dá só 100 px e cai na água. Na rodada 1, antes do R1-01, qualquer toque dava o pulo cheio.
  - Na mesma Maré, `wreck` c0 tem outro vão de 3 tiles com o `gnoll_wreck` a 2 tiles do pouso.
- Por quê: GDD §7 diz que os mundos 1–2 ensinam. O jogador novo encontra o mundo mais duro primeiro, e o mundo 2
  parece um alívio. A curva fica invertida. O jogador que ainda não descobriu o pulo segurado morre no 1º vão sem saber
  por quê (PENS: competência).
- Proposta:
  - Aplicar LD2-01 como está: `shore` c0 com um vão de 2 tiles e o gnoll no tile 18. Andando, a folga sobe de 26 px para
    90 px, e um toque com só um pouco de segurar já basta.
  - `wreck` c0: deixar o vão maior para o c3–c4 da fase. A mudança mínima é tirar 1 tile do vão do c0 e passar o
    `gnoll_wreck` do tile 17 para o 19.
  - Não mexer na Pradaria.
  - Aceite (com o robô de DIF2-01): explorador na Maré ≤ 22 mortes (hoje 26) e agressivo ≤ 40 (hoje 50). A Pradaria
    continua ≤ Maré + 20%.
  Dono sugerido: dinamica

### DIF2-03 — Forja abre com ameaça tripla: vão de 3 tiles subindo, gêiser no pouso e diabrete
- Lente: Fluxo / Kishōtenketsu (a regra do mundo sozinha)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `forgegate` (1ª fase da Forja), c0   Custo estimado: P (dados)
- Evidência:
  - `level.ts:1850`: c0 tem chão `[[0,7,0],[10,4,1],[16,4,0]]` e flutuante `[8,2,2]`, além do imp no tile 17 e da placa
    do gêiser. `level.ts:1840`: gêiser `[0, 12, 1, 3200]`, em cima do chão de pouso.
  - Conta: o vão vai do tile 7 ao 9 (192 px) e **sobe 64 px**. Um pulo simples andando pousa a +64 px depois de 0,64 s,
    ou seja, 154 px, mas o vão pede 162. **Faltam 8 px.** Só dá com o pulo no último instante do coyote, com pulo duplo ou
    com pique. A flutuante está a 128 px de altura, acima do pulo simples (112 px).
  - Robôs: agressivo **7 mortes, todas na água em x 320–640**, com 6% de progresso. Cauteloso 4 na água. Explorador 4
    (3 de "golpe" em 640–960, que também conta o gêiser: `GameScene.ts:582`) e 14% de progresso, o menor da Forja tirando
    as fases-portão.
  - Rodada 1: 2/2/1 mortes em 6 s, já o teto.
- Por quê: é a primeira tela de um mundo de ordem livre (GDD §7: "cada um sozinho é justo"). O jogador precisa aprender
  ao mesmo tempo um salto mais difícil que qualquer um dos mundos 1–2, o ritmo do gêiser e um inimigo de longe. Não
  dá para saber o que matou.
- Proposta (`level.ts:1850`, só o c0):
  - `segments: [[0, 7, 0], [9, 5, 1], [16, 4, 0]]`: vão de 2 tiles subindo 64 px, com 56 px de folga andando.
  - Tirar `floats: [[8, 2, 2]]`.
  - `enemies: []`.
  - O gêiser do tile 12 continua no chão h1 (tiles 9–13). A placa ensina só ele. O c1 já traz `lizard_magma` e imp.
  - FOR2-01 só toca o c3 de `forgegate` e não conflita.
  - Aceite: agressivo ≤ 3 mortes de água em x < 1280 na `forgegate`. Explorador com progresso ≥ 30%.
  Dono sugerido: dinamica

### DIF2-04 — "Lagoa e Forja mais duras" (DIF-05) não se confirma para quem pula bem; o excesso está em 3 primeiras telas
- Lente: Fluxo   Camada MDA: dinâmica
- Gravidade: S3 (DIF-05 rebaixado)   Alcance: `lilypads` c0, `mangrove` c0, `forgegate` c0 (DIF2-03)   Custo estimado: P
- Evidência:
  - Explorador: Lagoa 26 mortes / 45% e Forja 20 / 47%, contra Teias 30 / 44%, Bosque 30 / 45% e Minas 28 / 47%. Lagoa e
    Forja não são mais duras.
  - Agressivo: Lagoa 42 e Forja 45, contra 33–38 dos outros mundos livres. O excesso vem de primeiras telas em que ele
    morre 6–7 vezes em x 320–640 com ≤ 6% de progresso: `lilypads` 6, `mangrove` 7, `forgegate` 7, `chase` 6 (LD2-06),
    `obsidian` 6. O Bosque tem o mesmo padrão (`treetops` 7, `logriver` 6), então o problema não é só de Lagoa e Forja.
  - A evidência da rodada 1 estava saturada: em 6 s o teto é ~2 mortes, e "4 fases com 2 mortes" era o teto.
  - `mangrove` c0 (`level.ts:2653`): chão `[[0,5,0],[8,3,1],[14,6,0]]` e flutuante `[5,3,2]`. É o mesmo salto de 3 tiles
    subindo 64 px da Forja (faltam 8 px andando). A flutuante, a 128 px, só se alcança com pulo duplo.
  - `lilypads` c0 (`level.ts:2492`): lagarto no tile 16 (x≈1056). Com as folhas em x 400–600, ele fica a menos de 520 px
    (aggro, `ai.ts:8`) e anda até a borda de pouso enquanto o jogador está numa folha que afunda em 650 ms (`sea.ts:297-307`).
    Captura: `fases/capturas/lilypads/c1.jpg` (lagarto colado na borda de pouso, junto do herói).
- Por quê: a impressão de "mundo mais duro" vem de duas ou três telas de entrada, não do mundo inteiro. Corrigir as telas
  sai mais barato e mais certo do que tirar inimigos do mundo todo (proposta da rodada 1).
- Proposta:
  - Trocar a proposta de DIF-05 por estas duas mudanças, além de DIF2-03.
  - `mangrove` c0: flutuante `[5,3,2]` → `[5,3,1]`. A 64 px ela vira degrau de pulo simples e encosta no chão h1 do tile 8.
  - `lilypads` c0: `enemies: [[16,'lizard']]` → `[[19,'lizard']]`. Da última folha (x≈600) até x≈1248 são 648 px, fora do
    aggro. Ele só acorda depois do pouso (x≥768).
  - Aceite: agressivo ≤ 3 mortes de água em x < 1280 nas duas fases.
  Dono sugerido: dinamica

### DIF2-05 — Sem vidas na arena do rei, a fase volta ao cenário 1 (DIF-06, com proposta exata)
- Lente: Fluxo (punição proporcional ao erro) / PENS   Camada MDA: dinâmica
- Gravidade: S3   Alcance: as 10 fases com chefe. As piores são `queen` (5 cenários), `volcano` (5, portões),
  `treasury` (5, portões) e `princes` (4). Também as fases longas `moss` (7), `cloudcastle` (7) e `wingguard` (8)   Custo estimado: M
- Evidência:
  - `GameScene.ts:3256-3264`: na última vida, "A FASE RECOMEÇA" e `restartMatch()`. Em `GameScene.ts:873-875`, a cena
    reinicia só com `level` e `finalePhase` (só a luta final guarda o ponto), e `GameScene.ts:490` volta a `def.storyStart`.
  - A arena é o último cenário (`GameScene.ts:3620`). O checkpoint da arena (`:3635`) só vale enquanto ainda há vidas.
  - Robôs: o explorador chega à arena dos reis de 3 cenários em 20 s (progresso de 69% em `gnollking`, `sharkking`,
    `lizardking` e `goblinking`) e morre lá. No Difícil (3 vidas, `progress.ts:421`), três erros na luta devolvem 2 a 4
    cenários, com portões de "limpe todos" em `volcano` e `treasury` (`clearToAdvance`).
  - Soma com CH-02: o chefe já volta com a vida cheia a cada morte. Aqui o problema é outro: o que acontece quando as
    vidas acabam.
- Por quê: repetir 2–4 cenários já vencidos para tentar de novo o rei é tédio, não desafio. A punição cresce com o
  tamanho da fase, não com o erro (Fluxo).
- Proposta:
  - `restartMatch(resume?: number)` passa `resume` em `scene.restart({..., resume})`, e `init` guarda `data.resume`.
  - Em `GameScene.ts:490`: `const [sc, tile] = this.resume != null ? [this.resume, 2] : def.storyStart`.
  - Em `loseLife` (`:3262`): `this.restartMatch(def.boss && this.bossStarted && getDifficulty() !== 'hard' ? this.level.screenCount - 1 : undefined)`.
    Para fases de 6+ cenários sem chefe, usar `Math.floor(n/2)` se `this.screen >= Math.floor(n/2)`.
  - Nada muda em `chase`, `shmup`, versus, Oficina e dungeon. O Difícil continua como hoje.
  - Os inimigos dos cenários anteriores continuam sendo criados, mas ficam atrás. O portão da arena fecha ao passar de
    `x > last·W + 220`, o que já funciona entrando no tile 2.
  - Aceite: teste com `restartMatch(last)` começando na arena, rei com vida cheia e contador de vidas cheio.
  Dono sugerido: dinamica

### DIF2-06 — As fases-portão antes do rei são as mais lentas de cada mundo (DIF-09, agora com dados)
- Lente: Fluxo ("pico só no rei")   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `lizardvillage`, `gnomevillage`, `treasury`, `magma` (9ª ou 8ª do mundo, logo antes do rei)   Custo estimado: P
- Evidência (progresso agressivo / explorador / cauteloso em 20 s, `robos/rel_*.json`):

  | Fase-portão | Progresso | Rei logo depois (explorador) | Média do mundo (explorador) |
  |---|---|---|---|
  | lizardvillage | 18 / 17 / 13% | lizardking 69% | 45% |
  | gnomevillage | 18 / 17 / 12% | gnomeking 41% | 45% |
  | treasury | 18 / 17 / 24% | goblinking 69% | 47% |
  | magma | 17 / 17 / 8% | volcano 17% | 47% |

  O explorador morre 4–5 vezes em cada uma (`hot` em 960 e 0). As quatro têm `clearToAdvance` e 11–14 inimigos, sendo
  3–4 por cenário no c3–c4. As listas por cenário estão em `level.ts:2019`, `:2180`, `:2408` e `:2663`.
- Por quê: a fase mais longa e cheia do mundo vem logo antes do rei. O jogador chega cansado ao chefe, e a luta do rei
  parece mais leve que a fase anterior. Isso inverte "torcer → concluir".
- Proposta (tirar 1 inimigo comum do c3 e 1 do c4 de cada, deixando os de elite):
  - `lizardvillage`: c3 sem `[12,'lizard']` e c4 sem `[16,'lizard']`.
  - `gnomevillage`: c3 sem `[12,'sgnome']` e c4 sem `[18,'sgnome']`.
  - `treasury`: c3 sem `[12,'torchgob_miner']` e c4 sem `[16,'torchgob_miner']`.
  - `magma`: c3 sem `[12,'imp']` e c4 sem `[13,'imp']`.
  - Aceite: explorador com progresso ≥ 25% nas quatro e mortes ≤ 3.
  Dono sugerido: dinamica

### DIF2-07 — "Mundos que abrem no pico" (DIF-08): o Céu sai da lista, as Teias ficam com o Ninho
- Lente: Fluxo / Kishōtenketsu   Camada MDA: dinâmica
- Gravidade: S4   Alcance: `areas.ts:76` (Teias)   Custo estimado: P
- Evidência:
  - Com 20 s, `sky` (1ª do Céu) dá 50% / 60% de progresso (agressivo / explorador) e 2 e 1 mortes. `winds` dá 66% / 65%
    e 1 e 1. A "fase mais baixa do mundo" da rodada 1 (5%) era efeito dos 6 s. **Retirar a parte do Céu de DIF-08.**
  - Teias: `nest` (2ª) é o pico das primeiras do mundo: agressivo 6 mortes (5 de água em 320–960) e 21%, explorador 4 e
    22%. Fica entre `cave` (2 e 3 mortes, 50% e 46%) e `webbridge` (4 e 2, 23% e 46%). O c0 de `nest` (`level.ts:641`) tem
    3 aranhas penduradas (tiles 4, 11, 16), um vão de 2 tiles subindo e uma aranha andando no pouso (tile 17).
- Proposta: em `areas.ts:76`, trocar `nest` e `webbridge` de lugar (`cave, webbridge, nest, …`). A aranha pendurada vai
  ter placa e aviso (LD2-04/C9) antes de virar o pico.   Dono sugerido: dinamica

### DIF2-08 — A causa "golpe" mistura inimigo com gêiser, pedra e rolo, e o placar de causas não bate com as mortes
- Lente: método   Camada MDA: dinâmica
- Gravidade: S4   Alcance: o mapa de mortes (`window.__skullshiftDeaths`) e os robôs   Custo estimado: P
- Evidência:
  - `GameScene.ts:582` e `:594` fazem os perigos de `field.ts` (gêiser `:222`, pedra `:173`, rolo `:273`, `:323`) chamarem
    `killFighter(..., 'hit')`. No `forgegate`, as 3 mortes de "golpe" do explorador podem ser do gêiser.
  - `mausoleum`: agressivo `mortes 0` com `causes {hit:1}`, e cauteloso `mortes 1` com `hit:2`. As causas contam mortes
    que o contador de vidas não conta (ou ficam do turno anterior).
- Proposta: aceitar `'hazard'` em `killFighter` (`GameScene.ts:2009`, tipo da causa) e usá-lo nos dois `killPlayer` do
  `field`, com o mesmo tratamento de `'hit'`. No robô (`bot.cjs:104`), zerar o mapa da fase antes de começar
  (`window.__skullshiftDeaths?.reset?.()`, se existir) ou gravar a diferença.   Dono sugerido: dinamica

---

## Limites da evidência

- O cauteloso só pula parado (DIF2-01) e, nas Teias e nas arenas, fica se defendendo parado (travado 17–19 turnos em 7
  fases das Teias e em `volcano`). As mortes de água dele não servem para julgar fases.
- O agressivo corre com pique e pula ao acaso (30% por turno). As mortes de água dele medem quantos vãos e de que largura a
  fase tem, não a dificuldade para uma pessoa. Por isso os achados acima usam o explorador para comparar mundos e as contas
  de alcance para os vãos.
- Fases de voo: 0% de progresso e "travado" vêm da rolagem automática (de propósito).
- 20 s ainda não chegam ao fim das fases: só 1–2 fases terminadas por robô, todas de quebra-cabeça. As arenas só são
  medidas nos reis de 3 cenários.

## O que está bom (não estragar)

1. **Pradaria como degrau de consolidação**: o mundo 2 é o mais regular (explorador 18 mortes e 61%), com morte por golpe e
   não por buraco. Deixar como está e trazer a Maré para perto dele.
2. **Respiros funcionam**: as fases de chave e quebra-cabeça (`key1–5`, `farm`, `anvil`, `goldvein`, `eggs`, `skykey`,
   `wingkey`) têm 0–2 mortes com 95–96% de progresso. É o vale de ritmo entre picos.
3. **Checkpoints honestos**: na entrada de cada cenário e a cada 320 px, só em chão seco (`GameScene.ts:1037`,
   `:1100-1106`). Na Fuga da Forja, a onda recua e o chão volta ao renascer (`escape.ts:138-148`).
4. **Taxa de morte estável**: com 3,3× mais tempo, as mortes por segundo ficaram iguais (0,145 → 0,147 no agressivo). As
   fases não têm parede escondida no meio que os 6 s não viam.
5. **Estabilidade**: 0 erros de página em 384 execuções de 20 s.
