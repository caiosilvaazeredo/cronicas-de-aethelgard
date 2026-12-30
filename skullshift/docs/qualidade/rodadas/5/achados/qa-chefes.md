# Achados: qa-chefes (rodada 5)

Lentes: **Fluxo** (Csikszentmihalyi) e **Lente do Problema** (Schell). Fontes: o pacote `validacao/qualidade/rodada-5/`
(commit 13c8d8c: `robos/rel_{agressivo,cauteloso,explorador}.json` da passada principal, `rel_*_r1.json` da 2ª
repetição, só nos mundos 1–2, porque a mediana ainda roda; `fases/capturas/{queen,sharkking,gnollking,goblinking,lizardking,finale,plane,stormflight}`;
`sensacao.json`) e o código atual. Comparei com `docs/qualidade/rodadas/4/achados/qa-chefes.md` e o pacote da rodada 4.
O jogo não foi rodado.

**O que mudou desde a R4 nos chefes**
- **R4-06 entrou e funciona.** Em `GameScene.ts:4128-4137`, ao fechar o portão (Fácil e Padrão), `deaths` e `wounds`
  voltam a zero, com `+VIDAS`. O pacote confirma: as 9 entradas em arena da R5 têm `vidasNaArena: 6`. Isso inclui
  quem chegou ao portão com 2–3 mortes (agressivo em `gnollking`, `gnomeking` e `goblinking`; cauteloso na `finale`).
  A regra só vale uma vez (`!this.bossStarted`, `:4112`), então não dá vida infinita.
- **Música dos chefes** (`themes/boss.ts`, `music.ts:111-120`): 3 etapas, uma por parte da barra. A etapa nunca desce
  (`bossMusicHp`, chamado de `UIScene.ts:983`).
- **Voo refeito com o Rei das Abelhas** (`flight/boss.ts`, `flight/beeboss.ts`, `flight/kingbee.ts`): 3 partes com
  ataques próprios (`BEE_POOLS`), aviso mínimo de 450 ms e uma brecha fixa depois de cada ataque.
- **Nos chefes solo, só 1 linha mudou** (`shamanboss.ts`, um import). No coop, `TROLL.chargeH` foi de 170 para 160
  (já registrado na R4). Por isso os achados CH4-02 a CH4-09 continuam abertos, com o mesmo código.

---

### CH5-01: As vidas voltam no portão, mas quase ninguém chega a ele: todas as mortes dos reis ficam na antessala, num vão do cenário 1
- Lente: Fluxo (pico no lugar certo) / PENS (competência)   Camada MDA: dinâmica
- Gravidade: S2 (pilar §7)   Alcance: `sharkking`, `gnollking`, `gnomeking`, `lizardking` (e `goblinking` no cenário 0)   Custo estimado: P
- Evidência:
  - `rodada-5/robos/rel_*.json`: nos 5 reis, nenhuma morte cai depois do portão (todas em x < 2560, campo `lista`).
    Na R4, o agressivo e o explorador morriam dentro da arena (x 3520). Entram na arena: o cauteloso em 0 de 5 reis,
    o agressivo em 3 de 5 e o explorador em 1 de 5.
  - Mortes nos 5 reis, R5 contra R4: agressivo 16 contra 10, cauteloso 18 contra 16, explorador 17 contra 12. É só uma
    passada; as sementes do R4-12 mudaram, então a comparação é indicativa.
  - As mortes se juntam no mesmo vão do cenário 1. Ali há um vão de 2 tiles e, depois dele, um degrau de +1:
    - `sharkking` `[0,5,0],[7,6,1]`: vão em x 1600–1728. O agressivo cai na água 4 vezes em x 1686–1713, e o explorador
      4 vezes em x 1624–1646.
    - `gnollking`, `gnomeking` e `lizardking` `[0,6,0],[8,6,1]` (`level.ts:2311` e os equivalentes): vão em x 1664–1792.
      O agressivo morre em x 1723–1802 no `gnollking`, e o explorador morre por água em x 1702–1777 no
      `gnollking`, no `gnomeking` e no `lizardking`.
  - Quem gasta as vidas ali volta ao cenário 0 e nunca vê o rei. O R4-06 só ajuda quem já chegou ao portão.
- Por quê: o GDD §7 põe o pico **no rei**, e hoje o pico é um vão de plataforma repetido em quatro fases de rei.
- Proposta: no cenário 1 das quatro fases, fazer o vão de 1 tile, ou deixar o degrau na mesma altura:
  `[7,6,1]` → `[6,7,1]` no Tubarão, `[8,6,1]` → `[7,7,1]` nos outros três. Aceite: o explorador, pela mediana de 3,
  sem `hot` com n ≥ 3 em x 1600–1920 nesses reis, e o cauteloso entrando em pelo menos 2 arenas.   Dono sugerido: dinamica

### CH5-02: A luta em si continua sem medida: os robôs param no portão, e o Rei das Abelhas nunca é alcançado (CH4-10)
- Lente: Fluxo (duração e justiça da luta)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: as 10 lutas solo, o voo `flight` (Rei das Abelhas/Morcegos) e `plane` (Diabrete)   Custo estimado: P
- Evidência:
  - Quem entra na arena tem progresso de 69–73% (por exemplo, `gnollking` agressivo 70, `goblinking` agressivo 73 e
    explorador 69). Isso é o x do portão: `last*W + 220` = 2780 numa fase de 3840 px (`GameScene.ts:4112`). Os
    robôs cruzam o portão e o tempo acaba (`SECS` = 20, `coletar.cjs:22`). Na arena não há nenhuma morte e nenhum
    dano medido no rei.
  - No voo, `flight` fica em 38–39% e `plane` em 44–46% nos 3 perfis, com 0 mortes. O chefe só nasce com
    `camX >= maxCam` (`shmup.ts:303`), então o Rei das Abelhas novo não aparece nem no robô nem nas capturas: não há
    pasta `flight`, e `plane/c5.jpg` é de modo livre, sem chefe.
  - As capturas de chefe são do modo livre (`x ∞` no HUD em `gnollking/c3.jpg` e `finale/c1.jpg`), então não mostram
    as vidas da arena nem o `+VIDAS`.
- Por quê: sem tempo de luta e sem causa por padrão, não dá para conferir com número o CH5-06 a CH5-12 nem o
  equilíbrio do rei novo (vida 300 na rota do morcego, `flight/boss.ts:31-38`).
- Proposta: no coletor, uma passada só de chefes. Começa no último cenário (`storyStart` da arena) e dura 60 s por rei.
  Ela grava `boss.hp/max` no fim, o tempo até vencer ou perder e a causa de cada morte, com o padrão em curso
  (`causes: {"boss:leap": n}`). No voo, começa com `camX = maxCam`. Uma captura do Rei das Abelhas em cada parte.   Dono sugerido: dinamica

### CH5-03: A música do rei entra muda: a entrada e a derrota tocam a camada "calma"
- Lente: Fluxo (crescendo) / Estética (sensação)   Camada MDA: estética
- Gravidade: S3   Alcance: os 10 reis da história e a luta final   Custo estimado: P
- Evidência:
  - O portão chama `playMusic('boss', def.id)` (`GameScene.ts:4206`). Logo em seguida, `Boss.intro()` faz
    `host.freeze(true)` (`boss.ts:211`), que liga `this.cutscene`. Com `this.cutscene`, o `GameScene.ts:1256` põe
    `setMusicIntensity('calm')`, e no modo calmo só tocam as notas `layer: 'calm'`, "um arpejo lento e baixinho"
    (`music.ts:244`, `score.ts:383-389`).
  - A entrada dura cerca de 3,9 s: 1700 de alerta + 520 de queda + 300 + 30 gomos × 38 ms + 250 (`boss.ts:214-232`).
    O Príncipe e o Xamã ainda somam as falas do `afterIntro`. O rugido, o tremor e a barra enchendo, os maiores momentos
    da luta, saem sobre o arpejo baixinho. O próprio tema diz "A primeira já entra quente" (`themes/boss.ts:7`).
  - O mesmo vale para a derrota: `freeze(true)` em `boss.ts:522` até `:559`, ~3 s com 14 explosões e a música calma.
- Por quê: o crescendo da música nova começa no rei e termina na derrota. Hoje as duas pontas ficam sem som.
- Proposta: em `GameScene.ts:1256`, `calm` só quando há fala ou pausa de verdade, e não no congelamento do chefe:
  `this.cutscene && !(this.boss && this.bossStarted) ? 'calm' : …`. Se for mais fácil, um `host.freeze(on, { music: 'tense' })`.
  Na derrota, deixar a vinheta `jingle('win')` fechar.   Dono sugerido: estetica (música)

### CH5-04: A barra do rei e a música se desencontram no Difícil e na troca de parte
- Lente: Fluxo (retorno claro)   Camada MDA: estética
- Gravidade: S4   Alcance: reis solo no Difícil; todos na troca de parte   Custo estimado: P
- Evidência: no Difícil, quando o jogador cai, o rei volta com a vida cheia (`refillHp`, `boss.ts:93-96`). Mesmo
  assim, a música fica na fúria, porque a etapa "nunca desce" (`music.ts:115-120`). A troca de etapa espera o
  próximo par de compassos (`music.ts:107-111`, `:268-272`): a 148 bpm, são até ~3,2 s depois de a barra rachar
  (`UIScene.ts:983-990`).
- Por quê: com a barra cheia, a fúria diz "falta pouco" quando falta tudo, e o racha da barra sai sem a música junto.
- Proposta: `bossMusicHp` pode descer só no Difícil, quando a barra enche inteira. A troca de parte do chefe pode valer
  no próximo compasso (1 em vez de 2).   Dono sugerido: estetica (música)

### CH5-05: Barras quase da cor do trilho: Tubarão e Gnomo continuam, e agora entram os reis do voo (CH4-08)
- Lente: Fluxo (retorno claro)   Camada MDA: estética
- Gravidade: S3   Alcance: Rei Tubarão, Rei Gnomo, Rei dos Morcegos, Rei das Abelhas   Custo estimado: P
- Evidência: o trilho é `0x3a2a44` (`UIScene.ts:944`). Contraste com o trilho: Tubarão `0x1e3a8a` 1,27:1
  (`sharkking.ts:43`; em `rodada-5/fases/capturas/sharkking/c3.jpg`, a barra cheia parece vazia), Gnomo `0x7a2a8a`
  1,58:1 (`kings.ts:152`), e no voo Rei dos Morcegos `0xa01e30` 1,71:1 e Rei das Abelhas `0xb0306a` 2,18:1
  (`flight/boss.ts:42-43`). Para comparar: Diabrete `0xe05a2a`, 3,55:1. O Goblin e o Gnoll se leem bem
  (`gnollking/c3.jpg`).
- Por quê: a barra é o único retorno do dano causado, e no voo ela é o que manda nas 3 partes.
- Proposta: em `showBossBar`, clarear só os gomos até ≥ 3:1 contra o trilho, sem mexer na cor do chefe no resto.   Dono sugerido: estetica

### CH5-06: Régua de alturas: a onda passa por cima do pulinho, e os ataques "altos" não acertam quem está em pé (CH4-02)
- Lente: Problema / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: Reis Goblin, Gnoll, Gnomo e Lagarto; Xamã nas 9 barras   Custo estimado: P
- Evidência: o código não mudou. A onda continua com `y: floor - 18, h: 36` (`kings.ts:81`, `gnollking.ts:111`).
  `rodada-5/sensacao.json` dá `pulo_curto` de 34 px, `pulo_duplo` de 117 px (era 119), e o SEN5-01 mostra que dois
  toques rápidos ainda sobem pouco. O osso do Gnoll e as correntes do Xamã passam acima da cabeça de quem está em
  pé, e a dica manda agachar.
- Por quê: são duas respostas falsas, e o jogador não consegue tirar a regra da luta.
- Proposta: a régua única da R3/R4 (`HAZARD = { waveY: 12, waveH: 24, highY: 44, highH: 16 }` em `boss.ts`), com o
  teste `overlaps(em pé) && !overlaps(agachado)`.   Dono sugerido: mecanica

### CH5-07: Rei Tubarão: os corais sobrevivem à morte do jogador, e o da esquerda nasce no ponto de renascer (CH4-05)
- Lente: Problema   Camada MDA: mecânica
- Gravidade: S3   Alcance: `sharkking`   Custo estimado: P
- Evidência: `SharkKingBoss.onPlayerDied` (`sharkking.ts:336-344`) continua sem `dismissMinions`, e o coral da
  esquerda nasce em `x0 + 110` (`:290`), que é exatamente o `checkpointX = a + 160` (`GameScene.ts:4127`).
  `sharkking/c3.jpg` mostra a ilha estreita entre duas águas.
- Por quê: P2. O jogador renasce em cima de um inimigo da tentativa anterior. Com o R4-06, a arena agora é onde se
  morre mais vezes, e o defeito aparece mais.
- Proposta: `this.dismissMinions(this.minions); this.minions = [];` em `:336`, e o coral da esquerda vai para `x0 + 150`.   Dono sugerido: mecanica

### CH5-08: Avisos de salto que somem antes do golpe, e capangas que nascem sem marca perto do renascer (CH4-06)
- Lente: Habilidade vs. Sorte (aviso)   Camada MDA: mecânica
- Gravidade: S3   Alcance: Reis Gnoll, Lagarto, Gnomo e Goblin   Custo estimado: P
- Evidência: continua `warnMark(tx, 700)` em `gnollking.ts:89` e `kings.ts:368`, com o salto ~1,0 s no ar. Os
  capangas nascem em `x0 + 90` (`kings.ts:36`, `gnollking.ts:136`), a 20 px do renascer, sem marca. O rei novo
  mostra o padrão certo: no voo, nenhum aviso dura menos de 450 ms e a mira trava 250 ms antes
  (`beeboss.ts:13-18`, `:388-392`).
- Por quê: P2. A mesma ameaça tem de avisar do mesmo jeito em todos os chefes.
- Proposta: `warnMark(tx, 1100)` no Gnoll e `warnMark(tx, 1050)` no Lagarto (com `exclaim()`). No `summon`,
  `warnMark(x, 500); await wait(350)` antes de cada `spawnEnemy`, e `x0 + 90` → `x0 + 200`.   Dono sugerido: mecanica

### CH5-09: Investidas que só o pulo duplo ou a parada de mão vencem, sem ninguém dizer isso (CH4-09)
- Lente: Problema (usar um verbo já aprendido)   Camada MDA: mecânica
- Gravidade: S3   Alcance: Rei Goblin (`dash`), Minotauro (`charge`), Aranha-Rainha (`lunge`)   Custo estimado: P
- Evidência: `lore.ts:958` ainda termina em "E corre de um lado ao outro." O Rei das Abelhas mostra o que falta aqui:
  a linha de mira do Mergulho, que trava e muda de textura (`beeboss.ts:378-392`), diz "o quê" e "quando".
- Por quê: o jogador tem a ferramenta, mas a luta não pede por ela de um jeito que se leia.
- Proposta: `lore.ts:958` → "…E corre de um lado ao outro: agacha e salta por cima." O "!" do aviso vira "▼+PULO"
  quando o jogador tem `flip`.   Dono sugerido: mecanica

### CH5-10: Troll do Vau: a vitória continua sem derrota, e "De olho em…" segue aceso (CH4-04)
- Lente: Fluxo (conclusão) / Recompensa   Camada MDA: estética
- Gravidade: S3   Alcance: `coop_boss`   Custo estimado: P
- Evidência: `coophud.ts:481` continua `this.bossEye.setVisible(!!b)`. Na fase `dead`, o troll só fica tingido
  (`coopboss.ts:540`). O subtítulo continua `win('Passaram os dois.')` (`coopscene.ts:679`), embaixo de um título igual.
  O troll agora ganha a música que cresce (`coopboss.ts:616`), e a derrota fica ainda mais muda do que o resto da luta.
- Por quê: este é o clímax do modo coop inteiro, e a dupla não vê o troll cair.
- Proposta: `setVisible(!!b && b.hp > 0)`. Em `defeated`, só no desenho: 3 `fx_boom2` e o troll saindo pela direita.
  Subtítulo: só o tempo.   Dono sugerido: estetica

### CH5-11: Troll do Vau: a investida ainda não ensina o "o quê" e o "quando" (CH4-03)
- Lente: Problema / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `coop_boss`, partes II e III   Custo estimado: P
- Evidência:
  - A fala da parte II ainda é `B('Eu sei contar até dois. Troca! Agora eu seguro, você bate!')` (`data/coop.ts:209`).
  - O aviso continua sendo as 3 setas no chão.
  - SEN5-01: o toque rápido "quase não passa a investida" com `chargeH` 160.
  - Não há medida nova de `deathsBy.charge` neste pacote (TEC-11: coop sem evidência jogada).
- Por quê: o MECANICAS §6.1 quer que a investida se aprenda em 1–2 tentativas.
- Proposta: a fala vira "Ele baixa a cabeça e corre: pulo duplo quando ele chegar perto!". Só no desenho, um "!" sobre
  quem está no caminho quando faltam ≤ 22 quadros. Rodar de novo o `volta3-chefe.cjs`.   Dono sugerido: dinamica

### CH5-12: Aranha-Rainha, parte III: cuspe e queda em seguida, com a teia ainda no chão (CH4-07)
- Lente: Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: `queen` e o mundo das teias no `finale`   Custo estimado: P
- Evidência:
  - Em 40% dos padrões da fase 2, `spit` emenda em `drop` (`boss.ts:837-841`). O jogador fica preso 1,3 s (`:458`), a teia
    dura 3 s no chão (`:898`) e a queda persegue o jogador pelo teto antes de avisar só 400 ms (`:858-867`).
  - Há uma saída de ~0,5 s se o jogador foi preso logo no cuspe. Se ele pisou na teia depois, não há saída.
  - Os robôs já chegam longe na `queen` (agressivo 82% com 0 mortes e `vidasNaArena` 6; explorador 66%), então isso
    entra na próxima medida da luta.
- Por quê: P2. O erro foi pisar na teia, mas a morte que vem depois não dá para evitar.
- Proposta: antes do `drop` no combo, remover as teias do chão (`effect === 'root'`), ou fazer a espera da queda valer
  `max(400, rootedUntil − now + 250)`.   Dono sugerido: mecanica

## Pendentes (com outro testador)

- **QI5-05 / CH3-11**: a fala "de longe" do Xamã ainda abre junto com o 1º padrão e com "MARÉ BAIXA: ATAQUE AGORA!".
  As capturas são iguais às da R4 (`sharkking/c3.jpg`, `gnollking/c3.jpg`). A balão fica abaixo da barra (`+130`,
  `GameScene.ts:1883`), mas ainda divide a atenção na janela de ataque.
- **AU5-02**: no voo, o chefe não liga a camada `tense` (`bossFighting()` não olha `this.shmup.boss`). Concordo, e
  isso vale também para o Rei das Abelhas.
- **CH-09**: os chefes solo continuam a ignorar a defesa e o contra.

## O que está bom (não estragar)

- **Vidas cheias no portão (R4-06)**: `vidasNaArena = 6` em todas as entradas, só uma vez por luta, fora do Difícil,
  da masmorra e da Oficina (`GameScene.ts:4129`). Não mexer; o que falta é chegar ao portão (CH5-01).
- **A música cresce com a barra e não volta atrás** (`music.ts:118-120`, `UIScene.ts:983`): 3 etapas por rei, com o
  tom e o andamento de cada rei, e na luta final uma etapa a cada 3 mundos (`GameScene.ts:4208`). Basta tirar o
  "calmo" das pontas (CH5-03).
- **O Rei das Abelhas é o modelo de chefe justo**:
  - aviso mínimo de 450 ms em qualquer dificuldade (`MIN_WARN`, `beeboss.ts:13`);
  - uma brecha fixa sem tiros depois de cada ataque (`beeBreak`);
  - o ataque novo vem primeiro em cada parte (`BEE_POOLS`);
  - a Guarda sempre deixa vazia a faixa vizinha (`guardEmpty`);
  - na troca de parte, o céu é limpo, com uma pausa de 1,2 s (`flight/boss.ts:nextStage`), e o ataque para quando o
    jogador cai (`update`, `REVIVE_PAUSE`).
  Os reis a pé deveriam copiar esse modelo (CH5-08, CH5-09).
- **"MARÉ BAIXA: ATAQUE AGORA!"** continua sendo a janela de ataque mais legível (`sharkking/c3.jpg`).
- **Barra em 3 partes com marcos e "BARRA 1/9"** na luta final (`finale/c1.jpg`), com o rei libertado lutando ao lado
  ("ARPÃO REAL!").
