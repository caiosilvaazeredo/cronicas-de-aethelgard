# Achados — qa-chefes (rodada 2)

Lentes: **Fluxo** (Csikszentmihalyi) e **Lente do Problema** (Schell). Fontes: o pacote
`validacao/qualidade/rodada-2/` (capturas `fases/capturas/{sharkking,gnollking,goblinking,lizardking,queen,finale}`,
`sensacao.json`, `robos/rel_*.json`), a rodada 1 (`docs/qualidade/rodadas/1/achados/qa-chefes.md`, `RELATORIO.md`)
e o código em `src/`. O jogo não foi rodado.

**Situação da rodada 1.** CH-01 foi corrigido nos reis, na Rainha, nos Príncipes e no Mercador (`dismissMinions`,
`src/game/boss.ts:350-356`), mas **faltaram o Xamã e o Rei Tubarão** (CH-13 e CH-15). CH-06 está corrigido: a faixa
fica em `BANNER_Y = 230` (`src/game/sharkking.ts:74`) e, na captura `sharkking/c3.jpg`, "MARÉ BAIXA" ocupa y≈215–255,
abaixo das marcas I/II/III (y≈122–140). Seguem sem mudança no código: CH-02, CH-03, CH-04, CH-05, CH-07, CH-08,
CH-09, CH-10, CH-11 e CH-12.

Números usados nas contas: corpo do jogador 30×50 px (`src/game/Fighter.ts:15-16`), 33 px agachado
(`src/game/crouch.ts:5`, ×0,66); pulo segurado 107 px e pulinho de toque 34 px (`sensacao.json`, `pulo_segurado` e
`pulo_curto`, mudança R1-01); `GRAVITY 1500` e `JUMP_V 580` (`src/config.ts:15-16`); a caixa de contato do chefe
começa a 75% da altura da caixa de dano (`src/game/boss.ts:358-363`). Retângulos se tocam com comparação estrita
(Phaser `Rectangle.Overlaps`).

### CH-13 — Ecos do Xamã ficam invisíveis, mas vivos, depois que o jogador cai (o CH-01 não chegou à luta final)
- Lente: Problema / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S2   Alcance: luta final (`finale`), as 9 barras do Xamã   Custo estimado: P
- Evidência: `src/game/shamanboss.ts:423-424`: `onPlayerDied` ainda faz `e.sprite.setVisible(false)` nos ecos, sem
  chamar `dismissMinions` como os outros chefes (`src/game/kings.ts:126-129`, `src/game/gnollking.ts:182-184`,
  `src/game/boss.ts:978-985`). Os ecos nascem em `Between(x0+120, x1-120)` (`shamanboss.ts:330`), com `x0 = a+50`
  (`src/scenes/GameScene.ts:3639`). O jogador renasce em `checkpointX = a+160` (`GameScene.ts:3635`), a 10 px do
  ponto mais à esquerda em que um eco pode nascer. Os invisíveis contam no limite de 3 (`shamanboss.ts:324-325`), então
  o Xamã troca o padrão "ecos" por `slam` e a luta perde variedade depois de uma morte.
- Por quê: é o mesmo defeito do CH-01 (P2: "toda ameaça tem aviso"), justamente na luta mais longa do jogo (9 barras).
  O jogador renasce e morre para algo que não aparece na tela.
- Proposta: em `ShamanBoss.onPlayerDied`, trocar a linha 424 por `this.dismissMinions(this.echoes); this.echoes = [];`.
  Para o verificador: depois de renascer, 0 ecos com `alive && !sprite.visible`.   Dono sugerido: mecanica

### CH-02 — Uma morte ainda devolve a vida cheia ao chefe (reavaliado: proposta com a conta exata)
- Lente: Fluxo   Camada MDA: dinâmica
- Gravidade: S2   Alcance: os 7 reis, a Rainha, o Minotauro, os Príncipes e o Mercador   Custo estimado: P
- Evidência: sem mudança. `refill()` faz `this.hp = this.maxHp` (`src/game/boss.ts:399-400`) e o comentário de
  `boss.ts:89-91` diz que é de propósito. Um toque mata (`boss.ts:310`, `boss.ts:436`). As vidas são da fase
  (`src/game/progress.ts:417-421`: 10/6/3) e a vida dos reis não muda com a dificuldade (18 a 24; só o Xamã muda,
  `shamanboss.ts:31`). Os robôs continuam sem chegar às arenas (`robos/rel_*.json` só traz 7 fases; o melhor na
  `queen` é 44%, sem terminar), então a estimativa de 40–70 s seguidos sem erro, da rodada 1, segue sendo a melhor
  medida disponível.
- Por quê: Fluxo. No Difícil, com 3 vidas, um erro na Parte III apaga as Partes I e II. As 3 partes da barra mudam o
  ataque (bom), mas não servem de marco para o progresso.
- Proposta (pequena e segura): em `refill()`, trocar a linha 400 por
  `this.hp = getDifficulty() === 'hard' ? this.maxHp : Math.floor((this.maxHp * (3 - this.stage)) / 3);`.
  O arredondamento **tem de ser `floor`**, não `ceil`: com 22 de vida, `ceil(22·2/3) = 15` cai de volta na Parte I
  (`stageOf`: 15 > 14,67, `boss.ts:84-86`), enquanto `floor` dá 14 (Parte II) e 7 (Parte III). Conferido também para
  18 (12/6) e 24 (16/8). A barra enche até `this.hp / this.maxHp`: o laço `for` de `boss.ts:407-410` passa a ir até
  `Math.round(SEGMENTS * this.hp / this.maxHp)`. O `loop()` lê `this.stage` ao começar (`boss.ts:233`), então não ruge
  de novo. Os Príncipes (`princes.ts:203`) e o Tubarão (`sharkking.ts:346`) chamam `super.refill()` e herdam a mudança.
  Teste: `stageOf(floor(max·(3−s)/3), max) === s` para max de 18 a 24.   Dono sugerido: dinamica

### CH-03 — Língua do Rei Lagarto: altura sorteada depois do aviso, e a alta nunca acerta quem está em pé
- Lente: Habilidade vs. Sorte / Problema   Camada MDA: mecânica
- Gravidade: S2   Alcance: Rei Lagarto (`lizardking`) e o mundo da Lagoa no `finale`   Custo estimado: P
- Evidência: sem mudança em `src/game/kings.ts:309-341`. O `exclaim()` vem antes (`:312`), e a altura é sorteada
  depois (`:316`, `low = Math.random() < 0.5`). Língua alta: `y = floor-86`, h 22 (de floor-97 a floor-75), acima da
  cabeça em pé (floor-50). Língua baixa: floor-35 a floor-13. A dica continua ensinando "baixa, pula; alta, agacha"
  (`src/data/lore.ts:1055`). Captura `lizardking/c3.jpg`: arena plana de 20 tiles, sem degrau para usar a alta como
  teto.
- Por quê: a resposta certa é cara ou coroa, e o verbo que a dica ensina (agachar) não tem efeito. Fere o P2.
- Proposta: (1) mover as linhas 316-317 para antes do `exclaim()` e desenhar o "!" na altura da língua
  (`t.setY(y)` no texto do `exclaim`, ou uma linha pontilhada rosa em `y` durante a espera de 500/350 ms).
  (2) Língua alta em `floor-44` com h 16 (de floor-52 a floor-36): pega quem está em pé e erra quem está agachado
  (topo em floor-33). Assim a frase de `lore.ts:1055` passa a ser verdade.   Dono sugerido: mecanica

### CH-14 — Com o pulo variável (R1-01), o pulinho de toque não passa mais pelos perigos de chão dos chefes
- Lente: Problema / Game Feel (efeito colateral de uma correção)   Camada MDA: mecânica
- Gravidade: S3   Alcance: Reis Goblin, Gnoll, Gnomo e Lagarto, Xamã (ondas, tora, osso baixo, língua baixa)   Custo estimado: P
- Evidência: o pulinho mede 34 px (`sensacao.json`, `pulo_curto.altura_px`; antes de R1-01 media 107 px,
  `RELATORIO.md` linha R1-01). Topo da caixa de cada perigo de chão: onda dos reis `y floor-18, h 36` → floor-36
  (`src/game/kings.ts:72-73`); onda do salto do Gnoll, a mesma (`src/game/gnollking.ts:111-113`); onda do `slam` do
  Xamã `y floor-20, h 40` → floor-40 (`src/game/shamanboss.ts:362-366`); osso baixo do Gnoll → floor-46
  (`gnollking.ts:54,64`); língua baixa → floor-35 (`kings.ts:317,322`); tora do Gnomo → floor-71
  (`kings.ts:187,192-193`). O pulinho fica 2 a 37 px abaixo de todos. O próprio coletor teve de mudar o robô para
  "segurar o pulo (com o pulo variável, toque rápido = pulinho)" (`RELATORIO.md`, "Ferramentas").
- Por quê: sob pressão, o jogador aperta o botão rápido. A dica do Xamã para todos esses padrões é "pula"
  (`lore.ts:661`, `:955`, `:1055`), e o pulo que antes bastava agora mata. O jogador não entende por que pulou e morreu.
- Proposta: deixar as ondas mais baixas no desenho e na caixa, para que o pulinho bem cronometrado passe e o pulo
  segurado sobre. Em `groundWave` (`kings.ts:72-81`), na onda do Gnoll (`gnollking.ts:111-120`) e no `slam` do Xamã
  (`shamanboss.ts:364-374`): `y = floor-12`, `h = 24` e o triângulo de 28 px de altura (`h.y-16` até `h.y+12`).
  Conta: o pulinho fica acima de 24 px por cerca de 0,23 s, e a onda leva (40+30)/440 ≈ 0,16 s para passar. A tora e o
  osso continuam pedindo o pulo segurado; nesses dois, a fala do Xamã diz "segura o pulo".   Dono sugerido: mecanica

### CH-15 — Rei Tubarão: os Tubarões de Coral sobrevivem à morte do jogador e nascem no ponto onde ele renasce
- Lente: Problema   Camada MDA: mecânica
- Gravidade: S3   Alcance: Rei Tubarão (`sharkking`)   Custo estimado: P
- Evidência: `SharkKingBoss.onPlayerDied` (`src/game/sharkking.ts:336-344`) reinicia a maré e as plataformas, mas
  não chama `dismissMinions(this.minions)`: os corais continuam vivos e visíveis. O coral da esquerda nasce em
  `x0+110` (`sharkking.ts:290`), ou seja `a+160` (`GameScene.ts:3639`), **exatamente** o `checkpointX`
  (`GameScene.ts:3635`). Como o limite é de 2 vivos (`sharkking.ts:288-289`), os corais que sobraram fazem o rei trocar
  `summon` por `leap`.
- Por quê: P2. Depois da invulnerabilidade de 1,2 s (`src/config.ts:20`), o jogador renasce em cima de um inimigo que
  ficou da tentativa anterior. É o único rei que ficou de fora do R1-03.
- Proposta: em `sharkking.ts:336`, acrescentar `this.dismissMinions(this.minions); this.minions = [];` e nascer o
  coral da esquerda em `x0+150` (40 px longe do ponto de renascer).   Dono sugerido: mecanica

### CH-04 — Ataques "altos" que nunca acertam quem está em pé: osso do Gnoll, correntes e rajadas do Xamã (ampliado)
- Lente: Problema   Camada MDA: mecânica
- Gravidade: S3   Alcance: Rei Gnoll, Xamã (`chains` e `gusts`, em todas as 9 barras)   Custo estimado: P
- Evidência: osso alto `floor-92`, h 46 → de floor-115 a floor-69 (`src/game/gnollking.ts:54,64`), sem mudança. Novo:
  as correntes altas do Xamã ficam em `floor-78`, h 40 → de floor-98 a floor-58 (`src/game/shamanboss.ts:393,400`), e
  as rajadas altas em `floor-80`, h 26 → de floor-93 a floor-67 (`shamanboss.ts:302,308`). Nenhuma alcança a cabeça em
  pé (floor-50). O comentário do código diz "agache nas de cima" (`shamanboss.ts:293,387`), e a dica do Gnoll também
  (`src/data/lore.ts:661`).
- Por quê: um problema com uma resposta só ("ignore o alto") não é escolha. A defesa agachada (P2) nunca é treinada
  contra um chefe, e as correntes alternam baixo e alto (`i % 2`, `shamanboss.ts:391`), um ritmo que hoje é falso.
- Proposta: uma regra só para todos os "altos": centro em `floor-44` e altura 16 (de floor-52 a floor-36). Pega quem
  está em pé e erra quem está agachado (topo em floor-33). Aplicar em `gnollking.ts:54/64` (h 46 → 16),
  `shamanboss.ts:302/308` e `shamanboss.ts:393/400`, com uma constante `HIGH_HAZARD_Y = 44` em `boss.ts` e um teste
  que confira as três alturas.   Dono sugerido: mecanica

### CH-07 — Investidas que só o pulo duplo vence (reavaliado: ensinar a parada de mão)
- Lente: Problema / Fluxo (kishōtenketsu: usar um verbo já aprendido)   Camada MDA: mecânica
- Gravidade: S3   Alcance: Rei Goblin (dash), Aranha-Rainha (bote), Minotauro (investida)   Custo estimado: P
- Evidência: sem mudança. O topo do contato fica a 120 / 112,5 / 157,5 px (`kings.ts:212`, hurtH 160; `boss.ts:782`,
  150; `boss.ts:561`, 210; `boss.ts:358-363`), e o pulo segurado chega a 107 px. As investidas vão de parede a parede
  (`kings.ts:253-265`, `boss.ts:964-975` e a investida do Minotauro, `boss.ts:590-610`). Ninguém lembra ao jogador que a **parada de mão** existe: agachar e pular dá
  `JUMP_V × 1,34` (`src/game/Fighter.ts:501-504`), cerca de 1,34² × 107 ≈ 190 px, o bastante para os três chefes. Ela é
  liberada cedo (`after: 'key1'`, `src/game/abilities.ts:30-34`). A dica do Goblin continua dizendo só "E corre de um
  lado ao outro" (`src/data/lore.ts:955`).
- Por quê: o jogador já tem a ferramenta certa, mas o chefe não a pede de forma legível. O pulo simples passa a 5–13 px
  da caixa e parece injusto.
- Proposta (sem mexer na física): (1) `lore.ts:955` passa a dizer "...E corre de um lado ao outro: agacha e salta
  por cima." (2) No aviso das três investidas (`kings.ts:256`, `boss.ts:966` e `boss.ts:597` no Minotauro), trocar o "!"
  por "▼+PULAR" quando o jogador tiver `flip`, e manter o "!" quando não tiver. A alternativa da rodada 1 (caixa de
  contato a 60% durante a investida) continua válida se o melhorador preferir.   Dono sugerido: mecanica

### CH-05 — Fala do Xamã "de longe" ainda abre no começo da luta, onde o rei está e salta (reavaliado)
- Lente: Fluxo (atenção dividida)   Camada MDA: estética
- Gravidade: S3   Alcance: Reis Tubarão, Gnoll, Lagarto, Goblin e Gnomo   Custo estimado: P
- Evidência: capturas da rodada 2 `gnollking/c3.jpg`, `lizardking/c3.jpg`, `goblinking/c3.jpg` e `sharkking/c3.jpg`.
  O balão ocupa x≈945–1262 e y≈118–222, e o rei está logo abaixo (Gnoll em x≈940–1150, topo em y≈315). O salto do Gnoll
  (vy −1150, ápice de cerca de 300 px, `gnollking.ts:91`) leva a cabeça do rei para trás do balão. A espera continua
  sendo só a da faixa PERIGO (`GameScene.ts:1456`, `bossWarnUntil` de 4,2 s em `GameScene.ts:3625`), e o balão fica
  aberto por `max(2800, len×58)` ms (`GameScene.ts:1458`).
- Por quê: o texto de lore disputa a atenção com o primeiro padrão do chefe, o momento de maior desafio (GDD §6).
- Proposta: dizer a fala durante a entrada, com o jogo parado. (1) Em `updateBossArena`, quando `bossStarted` vira
  true (`GameScene.ts:3621`), tirar de `beatsLeft`/`beatQueue` a fala `'x'` do último cenário e guardá-la em
  `this.bossLine`. (2) No `host`, expor `introLine: () => this.bossLine`. (3) Em `Boss.intro`, antes de
  `afterIntro()` (`boss.ts:213`), fazer `const l = this.host.introLine?.(); if (l) await this.host.say?.(...)`.
  O `say` já fica abaixo da barra (`GameScene.ts:3657-3666`, y ≥ topo+250). O Xamã final e os Príncipes, que já têm
  fala própria em `afterIntro`, não recebem `introLine`.   Dono sugerido: dinamica

### CH-16 — Na luta final, a faixa "REI … LUTA AO SEU LADO!" cai em cima das marcas I/II/III da barra
- Lente: Fluxo (leitura)   Camada MDA: estética
- Gravidade: S3   Alcance: `finale`, nas 9 barras (a faixa aparece uma vez por mundo)   Custo estimado: P
- Evidência: captura `finale/c0_entrada.jpg`: as marcas "II" e "III" aparecem dentro de "ARPÃO" e "AO", e o
  subtítulo "o selo dele foi quebrado…" fica logo abaixo. Código: `spawnFinaleAlly` chama
  `this.ui?.banner(...)` com a barra do chefe já na tela (`GameScene.ts:3829`, chamado por `onFightStart`,
  `GameScene.ts:3655`). A faixa fica em `worldMidY - 230` ≈ y 130 (`src/scenes/UIScene.ts:253`), justamente onde
  ficam as marcas (`UIScene.ts:799-808`: y = 88 + 24 + 10, de cerca de 122 a 140). É o mesmo defeito do CH-06 (já
  corrigido no Tubarão) em outra faixa.
- Por quê: a meta do PLANO §6 é 0 telas com texto por cima de texto, e esta é a primeira tela de cada mundo da luta
  final.
- Proposta: em `bannerFace`, quando `this.bossBox` existir, descer título e subtítulo 110 px (título em
  `worldMidY - 120`, subtítulo em `worldMidY - 82`). Assim vale para qualquer faixa durante uma luta de chefe. Ou,
  só aqui, trocar o `banner` por `signText` em y 250.   Dono sugerido: estetica

### CH-17 — Barra do chefe quase da cor do trilho vazio: Tubarão 1,27:1, Gnomo 1,58:1, Príncipe dos Morcegos 1,84:1
- Lente: Fluxo (retorno claro do progresso)   Camada MDA: estética
- Gravidade: S3   Alcance: Rei Tubarão, Rei Gnomo, Príncipe dos Morcegos   Custo estimado: P
- Evidência: captura `sharkking/c3.jpg`: com a luta já valendo ("MARÉ BAIXA"), a barra cheia parece vazia (gomos
  azul-marinho sobre roxo-escuro). Comparar com `gnollking/c3.jpg`, onde a barra laranja se lê de longe. Código: o
  trilho vazio é `0x3a2a44` (`UIScene.ts:789`) e cada gomo usa a cor do chefe (`UIScene.ts:793`). Contraste WCAG
  gomo/trilho, calculado: Tubarão `0x1e3a8a` (`sharkking.ts:43`) 1,27:1; Gnomo `0x7a2a8a` (`kings.ts:143`) 1,58:1;
  Morcegos `0x2f4fb8` (`princes.ts:7`) 1,84:1. Os outros ficam entre 2,6 e 6,2:1 (Gnoll 6,17; Lagarto 3,14).
- Por quê: a barra é o único retorno do dano causado (Fluxo: retorno imediato). Com 1,3:1, cada golpe certo não se vê.
  Isso também fere a acessibilidade (meta de 3:1 para elementos de interface).
- Proposta: em `showBossBar`, clarear a cor do gomo até chegar a 3:1 contra o trilho (laço com
  `Phaser.Display.Color.ValueToColor(c).lighten(10)`), sem mexer na cor de cada chefe em outros lugares. Ou trocar só
  as três cores: Tubarão `0x3f7fe0`, Gnomo `0xb050d0`, Morcegos `0x5a7ae8`.   Dono sugerido: estetica

### CH-09 — Os chefes ainda ignoram a defesa e o contra (reavaliado: proposta mínima)
- Lente: Problema (os verbos do jogador)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todos os chefes com projéteis leves   Custo estimado: M
- Evidência: sem mudança. `updateHazards` só deixa passar quem está `invulnerable`/`zipping` e chama `killPlayer`
  (`src/game/boss.ts:424-437`). Já existem `blocksFrom(fromX, low)` e `parries(fromX)` no jogador
  (`src/game/Fighter.ts:297-302`, `:323`), e o comentário do contra diz "Tiro: volta para quem atirou"
  (`Fighter.ts:305-308`). O boss já aceita dano de projétil (`tryProjectile`, `boss.ts:366-370`).
- Por quê: o GDD (P2) pede defesa e contra no tempo certo, mas na luta mais importante de cada mundo só a esquiva serve.
- Proposta mínima, em 3 passos: (1) `blockable?: boolean` em `Hazard` (`boss.ts:56-66`), marcado só em `lob()`
  (`kings.ts:103`: bolotas, tochas, veneno) e nos feitiços mirados do Xamã. (2) Em `updateHazards`, antes do
  `killPlayer`: `if (h.blockable && p.parries(h.x)) { h.dead = true; this.hit(time); continue; }` e
  `if (h.blockable && p.blocksFrom(h.x)) { h.dead = true; faísca + sfx('block'); continue; }`. (3) Os perigos que não
  se defendem (ondas, investidas, quedas) ganham um contorno vermelho de 2 px no desenho, para o jogador saber a
  diferença. Teste: um `lob` contra um jogador defendendo não chama `killPlayer`.   Dono sugerido: mecanica

### CH-08 — Avisos que somem antes do golpe: marca do salto (Gnoll/Lagarto) e capangas sem marca (CH-08 + CH-12)
- Lente: Habilidade vs. Sorte (aviso)   Camada MDA: mecânica
- Gravidade: S3   Alcance: Reis Gnoll, Lagarto, Gnomo e Goblin   Custo estimado: P
- Evidência: sem mudança. `warnMark(tx, 700)` (`gnollking.ts:89`, `kings.ts:350`) dura (⌊700/240⌋+1)×240 = 720 ms
  (`boss.ts:471-474`), mas o salto fica no ar 2×1150/2200 = 1,05 s (Gnoll) ou 1,0 s (Lagarto). A marca some 280 a 330 ms
  antes do impacto. O salto do Lagarto nem tem `exclaim` (`kings.ts:345-348`), ao contrário do Gnoll
  (`gnollking.ts:85`). Os capangas dos reis nascem sem marca no chão (`kings.ts:25-28`, `gnollking.ts:134-137`),
  enquanto a Rainha marca o lugar antes (`boss.ts:900-903`).
- Por quê: o P2 pede que o aviso dure até o golpe, e o mesmo tipo de ameaça precisa avisar do mesmo jeito em todos os
  chefes.
- Proposta: `warnMark(tx, 1100)` no Gnoll e `warnMark(tx, 1050)` no Lagarto; `this.exclaim()` no começo de
  `LizardKingBoss.leap`; em `summon` e `howl`, `this.warnMark(x, 500); await this.wait(350);` antes de cada
  `spawnEnemy`.   Dono sugerido: mecanica

## Pendentes da rodada 1, sem mudança e sem evidência nova
- **CH-10** (robôs nunca chegam à arena): na rodada 2, `robos/rel_*.json` só traz 7 fases, e a única fase de chefe é
  `queen`, com no máximo 44% e sem terminar. A duração das lutas e as mortes por padrão continuam estimadas. Um modo
  "arena" no coletor segue sendo o que destrava a medição do CH-02.
- **CH-11** (teia no chão + queda da Rainha na Parte III): o código é o mesmo (`boss.ts:812-816`, `:833-837`,
  `:861-871`). A proposta continua valendo.

## O que está bom

- **CH-06 resolvido de verdade**: as faixas da maré ficam em `BANNER_Y = 230` (`sharkking.ts:74`), abaixo da barra
  e das marcas. Na captura `sharkking/c3.jpg`, "MARÉ BAIXA: ATAQUE AGORA!" se lê inteira, sem tocar o balão do Xamã.
  Usar o mesmo critério no CH-16.
- **`dismissMinions` com fumaça** (`boss.ts:350-356`, `GameScene.ts:3972-3977`) é o ajudante certo e já está nos
  reis, na Rainha, nos Príncipes e no Mercador. Basta ligá-lo no Xamã (CH-13) e no Tubarão (CH-15).
- **As 3 partes da barra mudam o que o chefe faz** (`stagePool`, `boss.ts:76-81`), com rugido, tremor e pausa de
  700 ms na troca (`boss.ts:254-261`). O CH-02 mexe só na punição, não nessa estrutura.
- **Entrada e derrota no estilo clássico**: faixa PERIGO, queda do teto e barra enchendo gomo a gomo com tudo
  congelado (`boss.ts:184-215`); na derrota, hitstop, 14 explosões, clarão e orbes (`boss.ts:486-535`). Não mexer.
- **A luta final tem identidade**: cada barra é um mundo, com o rei libertado lutando ao lado e um golpe especial
  com nome ("ARPÃO REAL!", captura `finale/c1.jpg`; `GameScene.ts:3806-3828`), e a vida do Xamã já muda com a
  dificuldade (4/6/8, `shamanboss.ts:31`). Esse é o modelo para o CH-02 nos outros chefes.
