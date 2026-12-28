# Achados: qa-chefes (rodada 3)

Lentes: **Fluxo** (Csikszentmihalyi) e **Lente do Problema** (Schell). Fontes: o pacote
`validacao/qualidade/rodada-3/` (coletado no commit 7212a3c: capturas `fases/capturas/{sharkking,gnollking,goblinking,
lizardking,queen,finale}`, `robos/rel_*.json`, `sensacao.json`), as capturas e os registros do testador do coop
em `validacao/coop/v1/volta3/` (feitos às 12:26–12:45 de 27/12, depois do commit 40ddceb) e o código atual (working
tree). O jogo não foi rodado.

**Situação da rodada 2.** Fechados e conferidos no código: CH-13 (ecos do Xamã, `src/game/shamanboss.ts:423-427`),
CH-03 (língua do Rei Lagarto, `src/game/kings.ts:9-15` e `:323-337`) e CH-02 (o chefe guarda a parte da barra,
`src/game/boss.ts:94-97` e `:421-438`). Desde a rodada 2, **nenhum arquivo de chefe solo mudou**
(`git diff --stat f3b654b HEAD`: só `coopboss.ts`, `kingsart.ts` e `GameScene.ts`). Os itens S3 de chefe do backlog
(CH-04, 05, 07, 08, 09, 11, 14, 15, 16, 17) seguem abertos. Abaixo estão os que têm evidência nova ou que
pesam mais, junto com o que o **coop** trouxe de novo: a luta do Troll do Vau.

Números usados: corpo do jogador 30×50 px, agachado 33 px (`src/game/crouch.ts:5`); pulinho de toque 34 px e pulo
segurado 107 px (`sensacao.json`); barra do chefe em y≈80–120, marcas I/II/III em y≈122–142 (capturas,
`src/scenes/UIScene.ts:832-876`).

### CH3-01: Faixas grandes durante a luta caem em cima da barra do chefe (luta final e todas as vidas perdidas no Troll)
- Lente: Fluxo (leitura do progresso)   Camada MDA: estética
- Gravidade: S2   Alcance: `finale` (as 9 barras) e `coop_boss` (cada vida perdida da dupla)   Custo estimado: P
- Evidência: rodada 3, `fases/capturas/finale/c0_entrada.jpg`: "REI TUBARÃO-ARPÃO LUTA AO SEU LADO!" passa por
  cima das marcas II e III (dentro de "ARPÃO" e "AO"). Coop, `validacao/coop/v1/volta3/chefe-normal-forte-aviso-mais-N.png`:
  "VIDAS DA DUPLA: 5" cobre as marcas I/II/III e esconde o "DE OLHO EM BOLOTA", que é o aviso principal da luta (a quem o
  troll está olhando). Código: o título da faixa fica em `worldMidY - 230` (`src/scenes/UIScene.ts:267`), justamente a
  altura das marcas. Quem chama durante a luta: `GameScene.ts:4218` (`spawnFinaleAlly`) e `src/game/coopscene.ts:763`
  (`lifeLost`: faixa a cada vida perdida, também na arena). O "De olho em…" fica em y 146 (`src/ui/coophud.ts:139`).
- Por quê: a meta do PLANO §6 é 0 telas com texto por cima de texto. No coop, a faixa aparece logo depois de um golpe
  sofrido, que é quando a dupla mais precisa ler a quem o troll está olhando (P2).
- Proposta: em `bannerFace`, quando `this.bossBox?.visible` for verdadeiro, descer título e subtítulo 110 px (título
  em `worldMidY - 120`, subtítulo em `worldMidY - 82`). Isso resolve os dois casos sem mexer em quem chama. No coop,
  além disso, `coopscene.ts:763` deve chamar `banner` só quando `!this.state.boss`. Na arena, o ícone de vidas da HUD
  já pula e pisca (`coophud.ts:16`).   Dono sugerido: estetica

### CH3-02: No chefe do coop, os balões ficam por cima da barra e um em cima do outro
- Lente: Fluxo (atenção dividida, Lemarchand)   Camada MDA: estética
- Gravidade: S2   Alcance: `coop_boss` (falas de entrada, das partes II e III, e queda da dupla)   Custo estimado: P
- Evidência: `validacao/coop/v1/volta3/chefe-normal-forte-aviso-mais-N.png`: o balão de PICO (fala da parte III, "A gente
  brigou o caminho todo também!…") e o da queda ("De novo. E dessa vez ninguém culpa ninguém.") aparecem juntos, um
  por cima do outro, e cobrem os últimos gomos da barra (x≈880–995, y≈62–170). Código: a queda chama
  `this.say('both', …)` direto (`src/game/coopscene.ts:777`), sem olhar `beatBusy`, enquanto a fala da parte ainda está
  aberta (`coopscene.ts:596-600`). As falas do troll saem como `caption` (`coopscene.ts:599`). A legenda nasce em
  `worldView.y` (`src/scenes/GameScene.ts:979`), sem o `+130` que a fala do Xamã ganha quando há chefe
  (`GameScene.ts:1815`). O balão `far` só desce até `HUD_TOP + 22` = y 66 (`src/game/speech.ts:9`, `:72-76`), o que ainda
  fica dentro da barra (y 80–120). Os gomos da direita são os primeiros a apagar, então o balão esconde justamente o
  retorno dos primeiros golpes.
- Por quê: P4 ("falas curtas, nunca por cima de outra") e a meta do PLANO §6. As falas entram na entrada e nas
  trocas de parte, que são os dois momentos em que a barra mais importa.
- Proposta: (1) em `coopscene.ts:777`, se `beatBusy > 0`, pôr a fala da queda na frente da fila
  (`this.bossLines.unshift(D(...))`) em vez de chamar `say` na hora. (2) Em `coopSpeak` (`GameScene.ts:979`), a legenda
  passa a usar `y: cam.worldView.y + (this.coop?.bossStarted ? 130 : 0)`, como a fala do Xamã. (3) Para os balões dos
  jogadores, quando eles estão no osso-balão (no alto), usar um piso de `minTop` de y 175 enquanto houver chefe.
  Para conferir: na mesma captura, nenhum balão com y < 175 e no máximo 1 balão aberto.   Dono sugerido: estetica

### CH3-03: Régua de alturas dos perigos: o pulinho não passa pelas ondas e os ataques "altos" não acertam quem está em pé (CH-14 + CH-04)
- Lente: Problema / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: Reis Goblin, Gnoll, Gnomo e Lagarto, e o Xamã nas 9 barras   Custo estimado: P
- Evidência: sem mudança desde a rodada 2. Onda dos reis: `y floor-18, h 36`, com topo em floor-36
  (`src/game/kings.ts:79-83`). Onda do salto do Gnoll: a mesma (`src/game/gnollking.ts:109-113`). Onda do `slam` do
  Xamã: topo em floor-40 (`src/game/shamanboss.ts:362-366`). O pulinho mede 34 px (`sensacao.json`, `pulo_curto`).
  Nos ataques "altos", o osso alto do Gnoll fica em floor-92, h 46 (`gnollking.ts:54,64`), as correntes altas do Xamã
  em floor-78, h 40 (`shamanboss.ts:393,400`) e as rajadas altas em floor-80, h 26 (`shamanboss.ts:303,308`). Nenhum
  deles alcança a cabeça em pé (floor-50), embora a dica diga "alto, agacha" (`src/data/lore.ts:664`). A língua do
  Lagarto já segue a régua certa (`kings.ts:13-15`: floor-44 com h 16).
- Por quê: são duas respostas falsas. O "pula" da dica mata quem dá o pulinho, e o "agacha" não serve para nada. O
  jogador não consegue tirar a regra da luta (Koster: o padrão tem de ser aprendível).
- Proposta: uma régua só em `boss.ts`, `export const HAZARD = { waveY: 12, waveH: 24, highY: 44, highH: 16 }`.
  Ondas (`kings.ts:79-90`, `gnollking.ts:109-118`, `shamanboss.ts:362-373`): `y = floor-12`, `h = 24`, triângulo com
  28 px de altura. Altos: `gnollking.ts:54/64`, `shamanboss.ts:303/308` e `:393/400` passam a usar `floor-44` e h 16,
  como a `tongueY`. Teste: para cada perigo alto, `overlaps(em pé) && !overlaps(agachado)`; para cada onda,
  `topo da onda ≤ 34 px` acima do chão.   Dono sugerido: mecanica

### CH3-04: Troll do Vau: a investida causa 15 de 24 mortes, e nada ensina o pulo duplo nem a hora de pular
- Lente: Problema / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `coop_boss` (partes II e III), local e online   Custo estimado: P
- Evidência: registros de `validacao/coop/v1/volta3/`. `chefe-normal-forte-log.txt`: `deathsBy {"charge":6,"stompRecover":3}`.
  `chefe-normal-simples-log.txt`: `{"charge":4}`. `chefe-easy-simples-log.txt`: `{"charge":5,"stompRecover":5,"slamRecover":1}`.
  São 15 das 24 mortes. Em `chargeHits`, os robôs **pularam** (`up` de 98 a 165 px) e foram pegos abaixo de
  `TROLL.chargeH = 170` (`src/game/coopboss.ts:56`): pularam cedo demais. O aviso são 3 setas acendendo junto do troll
  (`coopboss.ts:574-581`) durante `chargeWarn = 45` quadros. A hora certa de pular, porém, depende da distância até o
  troll (`chargeV` = 14,2 px/quadro), não do aviso. As falas da parte II, quando a investida entra, falam de trocar
  quem segura (`src/data/coop.ts:195-198`) e não dizem nada sobre o pulo duplo.
- Por quê: o MECANICAS §6.1 calibrou a investida para "dar para aprender em 1–2 investidas". Para isso o jogador tem de
  saber **o quê** (pulo duplo) e **quando** (troll perto). Hoje ele só sabe que algo vai vir.
- Proposta (sem mexer na física nem no hash): (1) a fala B da parte II passa a ser "Ele baixa a cabeça e corre: pulo
  duplo quando ele chegar perto!" (`data/coop.ts:197`). (2) Só no desenho, em `CoopBoss.update`, durante `charge`,
  mostrar um "!" sobre cada jogador no caminho quando `|x − sim.x| / chargeV ≤ 22` quadros (`sim.seen` já tem as
  posições, `coopboss.ts:146-157`). Meta: na volta do testador, menos da metade das mortes por `charge`.   Dono sugerido: dinamica

### CH3-05: Rei Tubarão: os corais sobrevivem à queda do jogador, e o da esquerda fica no ponto de renascer (CH-15)
- Lente: Problema   Camada MDA: mecânica
- Gravidade: S3   Alcance: `sharkking`   Custo estimado: P
- Evidência: `SharkKingBoss.onPlayerDied` (`src/game/sharkking.ts:336-344`) reinicia a maré e as plataformas, mas não
  chama `dismissMinions`. É o único chefe com capangas que ficou sem essa chamada: veja `kings.ts:135-138`,
  `gnollking.ts:182-184`, `merchantboss.ts:300-302` e `boss.ts:1004-1010`. O coral da esquerda nasce em `x0 + 110`
  (`sharkking.ts:289`) = `a + 160` (`GameScene.ts:4028`), que é exatamente o `checkpointX` (`GameScene.ts:4024`).
  Com o limite de 2 vivos (`sharkking.ts:287-288`), os que sobram também fazem o rei trocar `summon` por `leap`.
  Robôs na rodada 3: `sharkking` é a fase de rei com mais mortes por "hit" do cauteloso (4, `rel_cauteloso.json`).
- Por quê: P2. Depois de 1,2 s de invulnerabilidade, o jogador renasce em cima de um inimigo que sobrou da tentativa
  anterior.
- Proposta: em `sharkking.ts:336`, acrescentar `this.dismissMinions(this.minions); this.minions = [];` e passar o coral
  da esquerda para `x0 + 150`.   Dono sugerido: mecanica

### CH3-06: A vitória sobre o Troll não tem derrota: ele fica de pé, e o "De olho em…" fica em cima da faixa de vitória
- Lente: Fluxo (conclusão) / Recompensa   Camada MDA: estética
- Gravidade: S3   Alcance: `coop_boss` (o fim do modo coop)   Custo estimado: P
- Evidência: `validacao/coop/v1/volta3/chefe-normal-forte-vitoria.png`: o troll continua de pé, só tingido de vermelho.
  "DE OLHO EM PICO" está escrito por cima de "PASSARAM OS DOIS!", e o subtítulo repete o título ("PASSARAM OS DOIS. ·
  66.2 S"). Código: `defeated` faz só um tremor e esvazia a barra (`src/game/coopboss.ts:648-651`). O tingido é
  `0xff9a9a` (`coopboss.ts:540`). O `bossEye` fica visível enquanto `s.boss` existir (`src/ui/coophud.ts:310-318`), e o
  `boss` continua no estado depois da vitória. O texto da vitória é `'Passaram os dois.'` (`coopscene.ts:576`) sob o
  título `'PASSARAM OS DOIS!'` (`GameScene.ts:997`). Os chefes solo, por comparação, têm hitstop, 14 explosões,
  clarão e orbes (`boss.ts:512-560`).
- Por quê: o pagamento do clímax do coop é a faixa sobreposta e um troll parado. A estética de desafio (GDD §6) pede
  um fecho claro.
- Proposta: (1) `coophud.ts:311`: `this.bossEye.setVisible(!!b && b.hp > 0)`. (2) Em `defeated`, só no desenho: flash
  branco de 300 ms, 3 `fx_boom2` sobre o corpo e o troll sentando ou saindo pela direita (combina com "Passa.",
  `data/coop.ts:204`). (3) Subtítulo da vitória do chefe: só o tempo (`66,2 s`), ou o título da fase.   Dono sugerido: estetica

### CH3-07: Nas fases de rei, a antessala gasta as vidas antes da luta (dano do chefe x vidas)
- Lente: Fluxo (punição proporcional) / PENS (competência)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: as 5 fases de rei das áreas livres (`sharkking`, `gnollking`, `gnomeking`, `goblinking`, `lizardking`)   Custo estimado: P
- Evidência: rodada 3, `robos/rel_*.json`. O cauteloso morre 4/5/4/4/3 vezes nessas fases, sempre em x 320–960
  (cenário 0, antes da arena, `causas.hot`), com 13–20% de progresso. A média dele nas outras fases da mesma área é
  3,0/3,1/2,9/1,6/2,9. O explorador perde 2–4 vidas nas fases de rei contra 1,0–2,2 nas outras, nas 5 áreas. Com 6
  vidas no Padrão e 3 no Difícil (`src/game/progress.ts:456-460`), o jogador chega ao rei com 1–3 vidas, ou nenhuma.
  Na última vida, a fase volta ao cenário 0 (`GameScene.ts:3644-3652`). Nenhum robô terminou uma fase de rei, e a
  luta em si segue sem medição (CH-10).
- Por quê: o GDD §7 quer o pico de dificuldade **no rei**. Quando a antessala come o orçamento de vidas, o jogador
  perde para os capangas e paga com a luta inteira.
- Proposta: ao fechar o portão da arena (`GameScene.ts:4010-4024`), no Fácil e no Padrão, `this.deaths = 0` e
  `this.ui?.setLives(...)`, com um "+VIDAS" curto: a luta começa com o orçamento cheio. O Difícil fica como está.
  Coordenar com DIF2-05 (do qa-dificuldade, que trata da volta ao cenário 0).   Dono sugerido: dinamica

### CH3-08: Avisos que somem antes do golpe e capangas que nascem sem marca (CH-08, com um detalhe novo)
- Lente: Habilidade vs. Sorte (aviso)   Camada MDA: mecânica
- Gravidade: S3   Alcance: Reis Gnoll, Lagarto, Gnomo e Goblin   Custo estimado: P
- Evidência: sem mudança. `warnMark(tx, 700)` no salto do Gnoll (`gnollking.ts:89`) e no do Lagarto (`kings.ts:368`)
  pisca por cerca de 720 ms (`boss.ts:495-499`), mas o salto fica no ar 1,05 s (vy −1150) ou 1,0 s (vy −1100). O salto do
  Lagarto não tem `exclaim` (`kings.ts:362-366`). Detalhe novo: em `KingBoss.summon` (`kings.ts:29-41`), o segundo
  capanga nasce em `x0 + 90` = `a + 140`, a 20 px do ponto de renascer (`GameScene.ts:4024`), e sem marca no chão. A
  Rainha marca antes (`boss.ts:926-928`).
- Por quê: P2. O mesmo tipo de ameaça tem de avisar do mesmo jeito em todos os chefes.
- Proposta: `warnMark(tx, 1100)` no Gnoll e `warnMark(tx, 1050)` no Lagarto; `this.exclaim()` no começo de
  `LizardKingBoss.leap`; em `summon`, `this.warnMark(x, 500); await this.wait(350);` antes de cada `spawnEnemy`, e
  `x0 + 90` → `x0 + 200`.   Dono sugerido: mecanica

### CH3-09: Aranha-Rainha, Parte III: teia no chão e queda em seguida, sem saída para quem ficou preso (CH-11)
- Lente: Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: `queen` (a 1ª luta do jogo) e o mundo das teias no `finale`   Custo estimado: P
- Evidência: em 40% dos padrões da Parte III, a Rainha faz `spit` e emenda em `drop` (`src/game/boss.ts:837-841`). As
  bolas de teia ficam no chão por 3 s (`boss.ts:898`) e prendem por 1,3 s (`boss.ts:458`). A queda avisa só 400 ms
  antes (`boss.ts:865-867`). Quem pisa numa teia durante a perseguição pelo teto (900 ms) não sai do lugar antes do
  impacto. Captura `fases/capturas/queen/c5.jpg`: a arena é plana, e não há onde subir para escapar. No pacote, o
  melhor robô na `queen` chega a 72% sem entrar na luta.
- Por quê: P2, "morrer é culpa do jogador". O erro foi pisar na teia, mas a punição é uma morte que não dá para
  evitar.
- Proposta: no combo, as teias somem antes da queda (`this.hazards.filter(h => h.effect === 'root').forEach(h => h.dead = true)`
  antes de `drop`) ou a espera da queda passa a `Math.max(400, rootedUntil - now + 250)`. A segunda opção pede
  expor `rootedUntil` no host.   Dono sugerido: mecanica

### CH3-10: Barra de três chefes quase da cor do trilho vazio (CH-17, confirmado na rodada 3)
- Lente: Fluxo (retorno claro)   Camada MDA: estética
- Gravidade: S3   Alcance: Rei Tubarão, Rei Gnomo, Príncipe dos Morcegos   Custo estimado: P
- Evidência: `fases/capturas/sharkking/c3.jpg` (rodada 3): com a luta valendo, a barra cheia parece vazia. Contraste
  gomo/trilho `0x3a2a44` (`UIScene.ts:854`): Tubarão `0x1e3a8a` (`sharkking.ts:43`) 1,27:1; Gnomo `0x7a2a8a`
  (`kings.ts:152`) 1,58:1; Morcegos 1,84:1. Comparar com o Gnoll, 6,17:1 (`gnollking/c3.jpg`), e o Troll do coop,
  4,03:1.
- Por quê: a barra é o único retorno do dano causado, e com 1,3:1 um golpe certo não se vê.
- Proposta: em `showBossBar`, clarear a cor até 3:1 contra o trilho (laço com `Color.ValueToColor(c).lighten(8)`), sem
  mudar a cor do chefe em outros lugares.   Dono sugerido: estetica

### CH3-11: A fala do Xamã "de longe" ainda abre junto com o primeiro padrão do rei (CH-05)
- Lente: Fluxo (atenção dividida)   Camada MDA: estética
- Gravidade: S3   Alcance: Reis Tubarão, Gnoll, Lagarto, Goblin e Gnomo   Custo estimado: P
- Evidência: rodada 3, `gnollking/c3.jpg`, `lizardking/c3.jpg`, `goblinking/c3.jpg` e `sharkking/c3.jpg`: o balão
  (x≈950–1262, y≈115–222) está aberto com o rei já se mexendo logo abaixo, a uns 100 px dele. A única espera é
  `bossWarnUntil` de 4,2 s (`GameScene.ts:1797`, `:4014`), e o balão fica aberto por `max(2800, len×58)` ms
  (`GameScene.ts:1799`). O ponto bom é que ele já **não** cobre a barra (`GameScene.ts:1815`, +130): ver "O que está bom".
- Por quê: o texto de lore disputa a atenção com o primeiro padrão, que é o momento de maior desafio.
- Proposta: a da rodada 2. A fala `'x'` do último cenário passa a ser dita na entrada, com o jogo parado
  (`host.introLine` lido em `Boss.intro` antes de `afterIntro`, `boss.ts:233`), pelo `say` que já fica abaixo da barra
  (`GameScene.ts:4045-4055`).   Dono sugerido: dinamica

### CH3-12: Investidas que só o pulo duplo ou a parada de mão vencem, sem ninguém dizer isso (CH-07)
- Lente: Problema (usar um verbo já aprendido)   Camada MDA: mecânica
- Gravidade: S3   Alcance: Rei Goblin (`dash`), Minotauro (`charge`), Aranha-Rainha (`lunge`)   Custo estimado: P
- Evidência: sem mudança. Investidas de parede a parede: `kings.ts:261-266`, `boss.ts:621-632` e `boss.ts:990-998`.
  O topo do contato fica a 120 px ou mais do chão (`boss.ts:380-386`, 75% da altura de dano), e o pulo segurado chega a
  107 px. A parada de mão (agachar e pular, `JUMP_V × 1,34`, `src/game/Fighter.ts:501-504`) passa por cima, mas a dica
  do Goblin continua dizendo só "E corre de um lado ao outro." (`src/data/lore.ts:958`).
- Por quê: o jogador tem a ferramenta, mas o chefe não pede por ela de um jeito legível. O pulo simples passa a 5–13 px
  da caixa e parece injusto. É a mesma lição do CH3-04 no coop.
- Proposta: `lore.ts:958` passa a terminar com "…E corre de um lado ao outro: agacha e salta por cima." No aviso das três
  investidas, o "!" vira "▼+PULO" quando o jogador tem `flip` (`abilities.ts:30-34`).   Dono sugerido: mecanica

## Pendentes sem evidência nova
- **CH-09** (chefes ignoram defesa e contra): `updateHazards` só deixa passar `invulnerable`/`zipping` e chama
  `killPlayer` (`boss.ts:448-462`). A proposta da rodada 2 (`blockable` só em `lob()` e nos feitiços mirados) continua
  valendo. O coop já tem aparar contra o Troll (`coopboss.ts:392-405`), e isso deixa a diferença mais visível.
- **CH-10** (nenhum robô solo chega a lutar): na rodada 3, os robôs passam por todas as 132 fases, mas nenhum termina
  uma fase de rei. O máximo é 88% (agressivo, `gnollking`). O testador do coop já tem um robô de chefe que registra
  `deathsBy` e `chargeHits` (`validacao/coop/v1/volta3/*-log.txt`). Levar essa ideia ao coletor solo (entrar direto na
  arena e registrar a morte por padrão) destrava a medição de duração e de justiça dos 10 chefes.
- O `pulo_duplo` do `sensacao.json` mede 117 px, enquanto o coop mede ~199 px (`src/game/coopLevels.ts:12`). A medida do
  coletor (`scripts/qualidade/coletar.cjs:100-102`) provavelmente aperta o 2º pulo cedo demais. Isso afeta as contas de
  alcance das investidas.

## O que está bom (não estragar)

- **Barra em 3 partes que muda o chefe e agora também serve de marco**: `stagePool` (`boss.ts:76-81`), rugido de
  700 ms na troca (`boss.ts:278-285`) e `refillHp` com `floor` (`boss.ts:94-97`). No Difícil, a vida volta cheia. O coop
  segue a mesma regra (`coopboss.ts:408-416`) e avisa o "+N / queda da dupla" para o jogador não achar que o troll se
  cura sozinho.
- **A fala do Xamã não cobre mais a barra**: o `+130` de `GameScene.ts:1815` põe o balão logo abaixo da barra e das
  marcas em todas as capturas de rei da rodada 3 (por exemplo, `goblinking/c3.jpg`). Usar o mesmo critério no
  CH3-02.
- **Avisos do Troll do Vau em pixel art e por etapas**: listras da pancada que enchem em 3 quadros, 3 setas da
  investida e sombra das pedras em degraus (`coopboss.ts:560-590`), com som diferente para a investida (`:620-621`).
  É o melhor sistema de aviso do jogo e serve de modelo para o CH3-08.
- **Língua do Rei Lagarto resolvida do jeito certo**: altura sorteada antes do aviso e linha pontilhada piscando na
  altura certa (`kings.ts:323-337`). É a régua que o CH3-03 estende aos outros perigos.
- **Derrota dos chefes solo e a identidade da luta final**: hitstop, 14 explosões, clarão e orbes (`boss.ts:512-560`);
  cada barra do Xamã é um mundo, com o rei libertado ao lado e um golpe com nome (`finale/c1.jpg`, "ARPÃO REAL!").
