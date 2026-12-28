# Achados: qa-chefes (rodada 4)

Lentes: **Fluxo** (Csikszentmihalyi) e **Lente do Problema** (Schell). Fontes: o pacote `validacao/qualidade/rodada-4/`
(commit 0091dcb: `fases/capturas/{queen,sharkking,gnollking,goblinking,lizardking,finale}`, `robos/rel_*.json`,
`sensacao.json`), os registros do coop em `validacao/coop/v1/volta3/` e `volta4/`, e o código atual (a árvore de trabalho,
com a coop v1.2). O jogo não foi rodado.

**Situação da rodada 3.** Entraram e foram conferidos:
- CH3-01: a faixa grande desce para baixo da barra quando há chefe (`src/scenes/UIScene.ts`, `low = !VIEW.portrait && !!this.bossBox`).
  Na captura `rodada-4/fases/capturas/finale/c0_entrada.jpg`, "REI TUBARÃO-ARPÃO LUTA AO SEU LADO!" fica abaixo de I/II/III.
- CH3-02: a legenda do troll desce para `worldView.y + 200` (`GameScene.ts`, `capY`).
- CH3-04, só a metade da altura: `TROLL.chargeH` 170 → 160 (`src/game/coopboss.ts:60`, v1.2, `docs/coop/MECANICAS.md` tabela B1).
- QI3-11: a luta final mostra "BARRA 1/9".

Desde 7212a3c, **nenhum arquivo de chefe solo mudou** (`git diff --stat 7212a3c -- src/game/{boss,kings,gnollking,sharkking,shamanboss,merchantboss}.ts`
está vazio). O novo nesta rodada vem dos robôs: pela primeira vez eles **entram nas arenas**. Na arena (x 2610–3790, `GameScene.ts:4048-4060`):
- o agressivo morre em `gnollking` e `goblinking` em x 3520, por "hit";
- o explorador morre em `lizardking` em x 3520.

Mesmo assim, nenhum robô vence um rei. O cauteloso continua morrendo antes da arena.

### CH4-01: A antessala ainda gasta as vidas antes do rei, e agora os robôs mostram a diferença (CH3-07)
- Lente: Fluxo (punição proporcional) / PENS (competência)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `sharkking`, `gnollking`, `gnomeking`, `goblinking`, `lizardking`   Custo estimado: P
- Evidência: `rodada-4/robos/rel_cauteloso.json`. O cauteloso tem 4/3/4/3/2 mortes nessas fases, com 13–26% de progresso,
  e as mortes caem em x 320–960 (`causas.hot`: `sharkking` 320×3, `gnollking` 640×3, `gnomeking` 320×3). Os números da
  rodada 3 eram quase iguais (4/5/4/4/3). O agressivo, que chega à arena com 1–2 mortes, já morre lá dentro
  (`gnollking` e `goblinking`, `hot` 3520). Na arena, quem chega com 1 vida perde tudo no primeiro erro, porque a última
  vida manda de volta ao cenário 0 (`GameScene.ts:3673-3678`). Ao fechar o portão (`GameScene.ts:4049-4056`), o checkpoint
  muda, mas `this.deaths` não volta a zero.
- Por quê: o GDD §7 põe o pico **no rei**. Hoje quem decide a luta são os capangas da antessala.
- Proposta (a mesma da rodada 3): ao fechar o portão, no Fácil e no Padrão, fazer `this.deaths = 0` e
  `this.ui?.setLives(livesLeft(limit, 0), limit - 1)`, com um "+VIDAS" curto. O Difícil fica como está.
  Conferir: o cauteloso e o explorador entram na arena com o orçamento cheio.   Dono sugerido: dinamica

### CH4-02: Régua de alturas: o pulinho não passa pelas ondas, e os ataques "altos" não acertam quem está em pé (CH3-03)
- Lente: Problema / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: Reis Goblin, Gnoll, Gnomo e Lagarto, e o Xamã nas 9 barras   Custo estimado: P
- Evidência: o código não mudou.
  - Onda dos reis: `y: floor - 18, h: 36`, com topo em floor-36 (`src/game/kings.ts:79-84`). A do salto do Gnoll é igual
    (`src/game/gnollking.ts:111`).
  - `rodada-4/sensacao.json`: o `pulo_curto` continua com 34 px. O SEN4-02 (qa-sensacao) mostra que dois toques rápidos
    sobem ~121 px. Ou seja, o toque mais comum do jogador fica abaixo da onda no pulinho e perto do limite no pulo duplo.
  - Os perigos "altos" (osso do Gnoll em floor-92, correntes e rajadas do Xamã em floor-78/-80) não alcançam a cabeça
    em pé (floor-50), mas a dica diz "alto, agacha" (dossiê `fases/dossie/gnollking.md`, capítulo).
- Por quê: são duas respostas falsas, e o jogador não consegue tirar a regra da luta.
- Proposta: a régua única da rodada 3 (`HAZARD = { waveY: 12, waveH: 24, highY: 44, highH: 16 }` em `boss.ts`), com o
  teste `overlaps(em pé) && !overlaps(agachado)`. Se o SEN4-02 entrar (altura mínima do 1º pulo ~55 px), a onda de
  24 px passa a ter folga mesmo para quem só toca.   Dono sugerido: mecanica

### CH4-03: Troll do Vau: a investida ficou mais baixa, mas continua sem ensinar o "o quê" e o "quando" (CH3-04, metade)
- Lente: Problema / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `coop_boss`, partes II e III, local e online   Custo estimado: P
- Evidência:
  - Os 160 px resolvem a altura (MECANICAS B1: o toque rápido de 10 f passa a ±2 f, mas "menos de ~9 f ainda não passa").
  - A fala da parte II, quando a investida aparece, ainda fala de trocar quem segura:
    `B('Eu sei contar até dois. Troca! Agora eu seguro, você bate!')` (`src/data/coop.ts:206-207`).
  - O aviso continua sendo só as 3 setas no chão (`coopboss.ts:574-581`). Nenhum "pula agora" depende da distância.
  - Não há medida nova depois dos 160: a `volta4/` só testa o `coop_2`. A última contagem é a da `volta3/`:
    `chefe-normal-forte-log.txt` tem `deathsBy {"charge":2,"slamRecover":1}`, e `chefe-normal-simples-log.txt` tem `"charge":2`.
- Por quê: o MECANICAS §6.1 quer que a investida "dê para aprender em 1–2 investidas". Com ±2 f para quem toca rápido,
  a pista de **quando** pular vale mais do que antes.
- Proposta: (1) a fala B da parte II vira "Ele baixa a cabeça e corre: pulo duplo quando ele chegar perto!". (2) Só no
  desenho, um "!" sobre quem está no caminho quando `|x − sim.x| / chargeV ≤ 22` quadros (`sim.seen`, fora do hash).
  (3) Rodar de novo o `volta3-chefe.cjs` com 160 e anotar `deathsBy.charge`.   Dono sugerido: dinamica

### CH4-04: A vitória sobre o Troll ainda não tem derrota: ele fica de pé e "De olho em…" continua aceso (CH3-06)
- Lente: Fluxo (conclusão) / Recompensa   Camada MDA: estética
- Gravidade: S3   Alcance: `coop_boss` (o fim do modo coop)   Custo estimado: P
- Evidência:
  - No `defeated`, o troll só ganha som, tremor e a barra zerada (`src/game/coopboss.ts:652-655`). Na fase `dead` ele
    só fica tingido (`setTint(0xff9a9a)`, `coopboss.ts:541`).
  - A HUD mostra o olho enquanto existir `s.boss` (`this.bossEye.setVisible(!!b)`, `src/ui/coophud.ts:481`). O `state.boss`
    não é limpo na vitória (`coopscene.ts:812-817` só esconde a barra), então "De olho em X" fica por cima da cena de vitória.
  - O subtítulo repete o título: `win('Passaram os dois.')` (`coopscene.ts:675`) sob 'PASSARAM OS DOIS!' (`GameScene.ts:1024`).
  - Nos chefes solo, a derrota tem hitstop, 14 explosões, clarão e orbes (`boss.ts:512-560`).
- Por quê: este é o clímax do modo coop inteiro, e a dupla não vê o troll cair.
- Proposta: `coophud.ts:481`: `setVisible(!!b && b.hp > 0)`. Em `defeated`, só no desenho: 3 `fx_boom2` e o troll
  sentando ou saindo pela direita, o que combina com "Passa." (`data/coop.ts:214`). Subtítulo: só o tempo.
  Coordenar com o A11Y4-04 (piscar branco).   Dono sugerido: estetica

### CH4-05: Rei Tubarão: os corais sobrevivem à morte do jogador, e o da esquerda nasce no ponto de renascer (CH3-05)
- Lente: Problema   Camada MDA: mecânica
- Gravidade: S3   Alcance: `sharkking`   Custo estimado: P
- Evidência:
  - `SharkKingBoss.onPlayerDied` (`src/game/sharkking.ts:336-344`) reinicia a maré e as plataformas, mas não chama
    `dismissMinions`. Os outros chefes com capangas chamam.
  - O coral da esquerda nasce em `x0 + 110` (`sharkking.ts:290`) = `a + 160`, exatamente o `checkpointX` (`GameScene.ts:4056`).
  - Na captura `rodada-4/fases/capturas/sharkking/c3.jpg`, a arena é uma ilha estreita entre duas águas: não sobra espaço
    para fugir de um coral que ficou.
- Por quê: P2. O jogador renasce em cima de um inimigo da tentativa anterior.
- Proposta: em `sharkking.ts:336`, `this.dismissMinions(this.minions); this.minions = [];`, e o coral da esquerda vai
  para `x0 + 150`.   Dono sugerido: mecanica

### CH4-06: Avisos de salto que somem antes do golpe, e capangas que nascem sem marca perto do renascer (CH3-08, agora também no Gnoll)
- Lente: Habilidade vs. Sorte (aviso)   Camada MDA: mecânica
- Gravidade: S3   Alcance: Reis Gnoll, Lagarto, Gnomo e Goblin   Custo estimado: P
- Evidência:
  - `warnMark(tx, 700)` no salto do Gnoll (`gnollking.ts:89`) e no do Lagarto (`kings.ts:368`). O salto fica ~1,0–1,05 s
    no ar, então a marca some antes da queda.
  - Os capangas nascem em `x0 + 90` = `a + 140`, a 20 px do renascer (`kings.ts:36` e, igual, `gnollking.ts:136`), sem marca no chão.
  - Na rodada 4, o agressivo morre por "hit" dentro da arena do Gnoll (x 3520, `rel_agressivo.json`), o padrão de salto e capangas.
- Por quê: P2. A mesma ameaça tem de avisar do mesmo jeito em todos os chefes. O Troll e a Rainha já marcam antes.
- Proposta: `warnMark(tx, 1100)` no Gnoll e `warnMark(tx, 1050)` no Lagarto, com `exclaim()` no `leap` do Lagarto. No
  `summon` (dos dois arquivos), `warnMark(x, 500); await wait(350)` antes de cada `spawnEnemy`, e `x0 + 90` → `x0 + 200`.   Dono sugerido: mecanica

### CH4-07: Aranha-Rainha, parte III: teia no chão e queda em seguida, sem saída para quem ficou preso (CH3-09)
- Lente: Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: `queen` (a 1ª luta do jogo) e o mundo das teias no `finale`   Custo estimado: P
- Evidência:
  - Em 40% dos padrões da fase 2, `spit` emenda em `drop` (`src/game/boss.ts:837-841`).
  - A teia fica 3 s no chão (`boss.ts:898`) e prende por 1,3 s (`boss.ts:458`). A queda avisa só 400 ms antes (`boss.ts:865-867`).
  - Os robôs agora chegam mais longe na `queen` (agressivo 45% → 72%, cauteloso 2% → 29%), então a luta vai ser medida em breve.
  - O VIS-21 (qa-visual) mostra que a bola de teia cobre o jogador e o chefe: o jogador preso nem vê a marca da queda.
- Por quê: P2 ("morrer é culpa do jogador"). O erro foi pisar na teia, mas a morte não dá para evitar.
- Proposta: antes de `drop` no combo, `this.hazards.filter(h => h.effect === 'root').forEach(h => h.dead = true)`, ou a
  espera da queda passa a `max(400, rootedUntil − now + 250)`.   Dono sugerido: mecanica

### CH4-08: Barra do Rei Tubarão e do Rei Gnomo quase da cor do trilho vazio (CH3-10)
- Lente: Fluxo (retorno claro)   Camada MDA: estética
- Gravidade: S3   Alcance: Rei Tubarão, Rei Gnomo, Príncipe dos Morcegos   Custo estimado: P
- Evidência: na captura `rodada-4/fases/capturas/sharkking/c3.jpg`, a barra cheia parece vazia (azul-marinho sobre
  roxo-escuro). O trilho é `0x3a2a44` (`UIScene.ts:868`). Contraste com o trilho: Tubarão `0x1e3a8a` 1,27:1; Gnomo
  `0x7a2a8a` (`kings.ts:152`) 1,58:1; Lagarto `0x2a8a7a` (`kings.ts:290`) 3,14:1. Compare com o Goblin e o Gnoll
  (`goblinking/c3.jpg`, `gnollking/c3.jpg`), que se leem bem.
- Por quê: a barra é o único retorno do dano causado.
- Proposta: em `showBossBar`, clarear a cor dos gomos até ≥ 3:1 contra o trilho, sem mudar a cor do chefe em outros lugares.   Dono sugerido: estetica

### CH4-09: Investidas que só o pulo duplo ou a parada de mão vencem, sem ninguém dizer isso (CH3-12)
- Lente: Problema (usar um verbo já aprendido)   Camada MDA: mecânica
- Gravidade: S3   Alcance: Rei Goblin (`dash`), Minotauro (`charge`), Aranha-Rainha (`lunge`)   Custo estimado: P
- Evidência: o código não mudou. A dica do Goblin ainda termina em "E corre de um lado ao outro." (`src/data/lore.ts:958`).
  Na rodada 4, o agressivo morre por "hit" dentro da arena do Goblin (x 3520, `rel_agressivo.json`). O Troll do coop
  ganhou altura própria para a investida (CH4-03), e os reis solo seguem sem regra legível.
- Por quê: o jogador tem a ferramenta, mas a luta não pede por ela de um jeito que se leia.
- Proposta: `lore.ts:958` passa a terminar com "…E corre de um lado ao outro: agacha e salta por cima." No aviso, o "!"
  vira "▼+PULO" quando o jogador tem `flip`.   Dono sugerido: mecanica

### CH4-10: Os robôs entram na arena, mas o pacote não diz que padrão do rei matou (CH-10)
- Lente: Fluxo (medir a duração e a justiça)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: as 10 lutas solo (medida)   Custo estimado: P
- Evidência: em `rel_*.json`, as mortes na arena aparecem só como `"hit"` em `hot` 3520. `robos/log_*.txt` têm uma linha
  só ("fim agressivo 128"). O robô do coop já registra `deathsBy` por fase do troll e `chargeHits`
  (`scripts/coop/volta3-bot.cjs:138`).
- Por quê: sem a causa por padrão, não dá para conferir CH4-02, 05, 06, 07 e 09 com número, e a duração da luta segue sem medida.
- Proposta: no coletor, quando `bossStarted`, anotar `boss.state`/nome do padrão atual em cada morte
  (`causes: {"boss:leap": n}`) e o tempo de luta até vencer ou até a última vida.   Dono sugerido: dinamica

## Pendentes (sem evidência nova ou já com outro testador)

- **CH3-11 / QI4-07**: a fala do Xamã "de longe" ainda abre junto com o 1º padrão e com "MARÉ BAIXA: ATAQUE AGORA!"
  (`sharkking/c3.jpg`, `goblinking/c3.jpg`, `lizardking/c3.jpg`, `gnollking/c3.jpg`). O qa-interface já registrou isso
  (QI4-07). Reforço: a proposta da rodada 3 (dizer a fala `'x'` na entrada, com o jogo parado) resolve as quatro.
- **CH-09**: os chefes solo ignoram defesa e contra (`boss.ts:446-462`: só `invulnerable`/`zipping` passam). Com o aparar
  do troll no coop (e a trava da v1.2), a diferença entre os modos fica maior.

## O que está bom (não estragar)

- **Faixas abaixo da barra quando há chefe** (CH3-01 feito): em `finale/c0_entrada.jpg`, título e subtítulo ficam entre
  as marcas I/II/III e o mundo. Tudo se lê.
- **Barra em 3 partes com marcos e "BARRA 1/9" na luta final** (`finale/c1.jpg`): o golpe com nome ("ARPÃO REAL!") e o
  rei libertado ao lado dão identidade a cada mundo.
- **Janela de ataque do Rei Tubarão legível**: "MARÉ BAIXA: ATAQUE AGORA!" no meio da tela, com a ilha seca
  (`sharkking/c3.jpg`). É o modelo de janela clara para os outros reis.
- **Avisos do Troll em pixel art e por etapas** (listras da pancada, 3 setas da investida, sombra das pedras,
  `coopboss.ts:560-600`), e o `chargeH` 160 calibrado por jeito de apertar (MECANICAS B1). Não mexer nos números sem
  refazer o `chargeSlack`.
- **Fala do Xamã abaixo da barra** (`+130`): em todas as capturas de rei da rodada 4, o balão não cobre a barra nem as marcas.
