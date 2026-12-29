# Rodada 4 — Prioridades (qa-coordenador)

Fontes: os 16 arquivos de `rodadas/4/achados/` (≈180 achados) e a coleta `validacao/qualidade/rodada-4/` (132 fases,
3 robôs × 128 fases, 0 erros de página, só o 404 já conhecido em `erros.txt`). Prioridade = gravidade × alcance ÷ custo.
Esta rodada é a **rodada do solo**. O coop v1.2 está em teste e os achados dele já tratados ficam de fora. O resto do coop vai
para o backlog com o dono `coop`. Os 12 itens abaixo são S2 baratos de grande alcance, quase todos dados ou poucas linhas.

**Conferido no código** (HEAD `2664fed` mais a árvore de trabalho do coop v1.2 e da multiplayer R3, sem commit):
- `src/game/names.ts:45`: `defaultName = (i) => \`Player ${i + 1}\``. `Hud.ts:57` usa fonte de 44 px (54 em pé) com contorno 8, e
  `:80-86` mostra `p.name` na cor do jogador. `UIScene.ts:1090-1106` (`setLives`) põe as vidas no canto oposto (VIS-09, QI4-01).
- `sea.ts:409` (bala), `:430` (água-viva) e `:439` (coral) chamam `host.killPlayer`. `GameScene.ts:885` tem `kill = (p) =>
  this.killFighter(p, null, 'hit')`, e `:2385` tem o tipo da causa `'hit' | 'water' | 'fall' | 'eaten'`, sem `hazard`. O `SeaSystem`
  também é criado no coop (`GameScene.ts:905`, `coophooks.test.ts:116`, `sea-det.test.ts:63`) (DIF4-01, DIF4-05).
- `level.ts:2156` (`woods`, `[15,'sgnome']`), `:2333` (`mineentry`, `[15,'torchgob']`) e `:2561` (`swampedge`, `[15,'lizard']`): o mesmo
  c0 da `road`. A `road` já tem o gnoll no 18, com o comentário do R2-09 em `:1578` (LD4-01).
- `level.ts:1509`: o c1 do `reef` é `[[0,4,1],[6,5,0],[13,2,2],[17,3,1]]`, e os corais do c1 `[1,7,0]` e `[1,9,0]` estão em `:1485-1486` (DIF4-02).
- `level.ts:1619`: rocha `[0,18,3,-1,3800]`. `:1627`: c0 do `boneyard` em degraus, com `[15,'gnoll_hunter']` no h3. `:1628`: c1 com
  `[14,'gnoll_brute']` (DIF4-04, LD4-04).
- `GameScene.ts:3673-3678`: `this.deaths++` e `deathLimit`. `:4040-4056`: o portão do rei muda o `checkpointX` e não zera `deaths` (CH4-01).
- `GameScene.ts:1811-1816`: no voo, as falas vencem aos `6000 + b[0] × 13000` ms. `:1833-1837`: o teste "Ossian no quadro" olha
  `players[0]`, a caveira escondida, e devolve a fala com `unshift`, a cada 400 ms, para sempre. `:1841`: o balão segue `p.x` (VOO-17).
- `upgrades.ts:18-91`: 7 itens só com `price`, e `buyUpgrade` não tem outra condição (PR4-01).
- `level.ts:4865`: placa em `'14px'` fixo. `GameScene.ts:1869`: lembrança em `'25px'` fixo. `textPx` existe em `settings.ts` e é
  testado em `settings.test.ts:66-68` (A11Y4-02).
- `Fighter.ts:296-307` (`activeHitBox`): usa o `m.back` inteiro em todos os quadros ativos (C4). `Fighter.ts:645`: a picareta escala
  sem limite (`d.climb || this.abilities.has('pickaxe')`) (FOR4-03).
- `Fighter.ts` tem **3 linhas do coop v1.2 sem commit** (`noDash`, l.143 e l.569). Quem mexer nele trabalha por cima delas, sem desfazer.

**Juntados:** VIS-09 = QI4-01 = N8 (parte do HUD). DIF4-04 = LD4-04 (fica a proposta menor do DIF4-04, com a placa do LD4-04).
DIF4-05 entra no R4-02 (mesma linha `GameScene.ts:885`). DIF4-08 entra só no texto do R4-02 (a janela do contra por dificuldade
fica para o backlog). C4 do combate não é o C4 do enredo (coop).

**Descartados nesta rodada:**
- Achados do coop já tratados no v1.2: C20, SEN4-01, FOR4-02, C1/C5, N23, VIS-18, VIS-19, VIS-20, VIS-22, QI4-05 e SOC-19.
- SOC-01 é da multiplayer (V1).

## 0. Regras que valem

- **Arquivos proibidos (coop v1.2 em teste):** `src/game/coop.ts`, `coopscene.ts`, `coopLevels.ts`, `coopboss.ts`,
  `coopbalance.ts`, `coopsave.ts`, `src/data/coop.ts`, `src/ui/coophud.ts` e `src/scenes/CoopScene.ts`.
- **Arquivos da multiplayer R3:** `src/net/*`, `OnlineScene.ts`, `LoadoutScene.ts`, `src/game/cpu.ts`, `MakerScene.ts`, `src/maker/*`
  e `MenuScene.ts`. Ninguém da qualidade mexe neles.
- **Arte rodada 3 fechada** (commit `2664fed`): não reabrir sprites nem folhas.
- **Textos:** `src/i18n/strings.json` e os locales estão alterados pelo coop v1.2, sem commit. Texto novo vai para
  `rodadas/4/i18n-qa-<dono>.json` (PT e EN). O `retext.py` só roda **depois do commit do coop v1.2**, numa passada só,
  pelo qa-verificador.
- **Solo muda, coop e online não.** Toda regra nova do R4-02, R4-06 e R4-10 vale só com `mode === 'story'` (e no livre, se o
  item disser). Coop local, coop online e Versus ficam iguais: `src/test/sea-det.test.ts`, `src/net/coopnet.test.ts`,
  `src/game/coophooks.test.ts`, `coop.test.ts` e `coopscene.test.ts` continuam verdes **sem mudar nenhuma expectativa**.
- **Fases que o robô mostrou como de propósito** não mudam: as bônus de chave e porta (`obsidianvault`, `goldpocket`, `cloudnest`)
  e as fases de descanso (`key1–5`, `farm`, `eggs`, `anvil`, `goldvein`, `skykey`, `wingkey`).
- **GDD mantido:** P2 ("morrer é culpa do jogador") e §7 ("pico no rei") são a razão de R4-02 a R4-06. Nenhum item muda os pilares.
  O R4-02 atualiza o GDD §3 numa linha: "Fácil e Padrão: perigos do mar ferem; Difícil: matam".
- **Ordem:** o R4-12 (robôs com semente) entra **primeiro**. Os aceites "mediana" dos outros itens usam o robô novo, com 3 repetições.

## 1. Mudanças desta rodada (12)

| ID | Título | Achados de origem | Grav. | Dono | Arquivos (exatos) | Critério de aceite |
|---|---|---|---|---|---|---|
| R4-01 | HUD solo sem "PLAYER 1": "OSSIAN" pequeno, vidas junto do avatar, "Jogador N" como nome padrão | VIS-09, QI4-01, N8 (HUD) | S2 | qa-estetica | `src/game/Hud.ts`, `src/game/names.ts`, `src/scenes/UIScene.ts` (só `setLives` `:1090-1110` e onde ele é posicionado) | `names.ts:45`: `defaultName(i)` = `trf('Jogador {0}', i + 1)`. Na história e no livre com 1 jogador, o rótulo é `tr('OSSIAN')`, com 26 px deitado, 30 px em pé e 22 px no toque, e as vidas ficam encostadas ao disco, no mesmo bloco da RESERVA. No Versus e com 2 jogadores, só o nome padrão muda. `grep -rn "'Player'\|Player \${" src/game src/scenes/UIScene.ts` dá vazio. Capturas `p_vila/c4`, `volcano/c3`, `stormflight/c2` e `pausa_retrato`: nenhum texto do HUD com mais de 30 px, e nada do HUD sobre o chão onde se pisa (y < 600 deitado). O `LoadoutScene.ts:148` vai em "Pedidos". |
| R4-02 | Perigos do mar ferem em vez de matar (Fácil e Padrão, só na história) e a morte por perigo ganha causa | DIF4-01, DIF4-05, DIF4-08 (texto) | S2 | qa-mecanica | `src/game/sea.ts` (`SeaHost` `:65-72`, `:409`, `:430`, `:439`), `src/scenes/GameScene.ts` (`:885`, `:905`, tipo da causa `:2385`, os `kill` de `:610`, `:622`, `:634`, `:657`), `src/scenes/SlotsScene.ts` (`:24`, texto), **novo** `src/test/sea-hurt.test.ts` | `SeaHost.hurtPlayer?(p, fromX)`. Se existir, bala, água-viva e coral chamam `hurtPlayer` no lugar de `killPlayer`. O `GameScene` só a liga com `mode === 'story' && getDifficulty() !== 'hard'`, pelo mesmo caminho do golpe de inimigo: tira 1 coração, empurra para longe do perigo e dá a invencibilidade normal. Afogar e cair continuam matando. No coop e no Versus o host não tem `hurtPlayer`, e o comportamento é o de hoje. A causa ganha `'hazard'`: `kill` dos sistemas (mar, campo, quebra-cabeça) grava `hazard` no `deaths()`. `sea-hurt.test.ts`: com `hurtPlayer`, coral e água-viva chamam só ele (0 `killPlayer`); sem ele, chamam `killPlayer` como hoje; um coral grava `hazard`. `sea-det.test.ts` e `coophooks.test.ts` verdes sem mudança. Robô cauteloso (mediana de 3, Padrão): Maré ≤ 20 mortes, e `deck`, `masts` e `undersea` ≤ 2 cada. Explorador: Maré ≤ Forja. `SlotsScene.ts:24`: Fácil "10 vidas · perigos do mar ferem", Padrão "6 vidas · perigos do mar ferem", Difícil "3 vidas · tudo mata". |
| R4-03 | 1ª tela de Bosque, Minas e Lagoa sem inimigo no pouso do 1º vão (cópia da correção da `road`) | LD4-01 | S2 | qa-dinamica | `src/game/level.ts` (`:2156`, `:2333`, `:2561`) | Nas três fases, o inimigo do c0 vai de `[15, …]` para `[18, …]`, com o mesmo comentário do R2-09. A placa não muda. Robô cauteloso (mediana de 3): nenhuma morte de água em x < 1280 em `woods`, `mineentry` e `swampedge`. |
| R4-04 | Recife c1: a maré sobre o chão vira a única regra nova da tela | DIF4-02 | S2 | qa-dinamica | `src/game/level.ts` (corais `:1485`, c1 `:1509`) | Sai o coral `[1, 7, 0]` e fica o `[1, 9, 0]`. O segmento `[13, 2, 2]` vira `[12, 3, 2]` (vão de 1 tile). O c0 (R3-09) não muda. Explorador (mediana de 3): `reef` ≤ 3 mortes e nenhum `hot` com n ≥ 3 em x 1600–1920. |
| R4-05 | Cemitério de Ossos c0: a rocha ensina sozinha | DIF4-04, LD4-04 | S2 | qa-dinamica | `src/game/level.ts` (`:1619`, `:1627`, `:1628`) | O `gnoll_hunter` sai do c0 e vai para o c1 como `[16, 'gnoll_hunter']`, ao lado do `gnoll_brute` do 14. A rocha do c0 passa de `every` 3800 para 4600. O c0 ganha `sign: [3, 'Rocha rolando:\npule ou golpeie!']`. Os degraus ficam como estão. Cauteloso (mediana de 3): `boneyard` ≥ 25% e ≤ 3 mortes. Nenhum perfil com mais de 2 mortes em x < 1280. Explorador: `boneyard` com menos mortes que `gnollking`. |
| R4-06 | Antessala do rei: ao fechar o portão, as vidas voltam (Fácil e Padrão) | CH4-01 (CH3-07) | S2 do pilar §7 (S3 na origem) | qa-mecanica | `src/scenes/GameScene.ts` (`:4040-4056`) | No fechamento do portão, com `mode === 'story'` e `getDifficulty() !== 'hard'`: `this.deaths = 0`, `this.ui?.setLives(livesLeft(limit, 0), limit - 1)` e um `popText` "+VIDAS" curto. No Difícil, nada muda. Fora da arena, nada muda. Robôs (mediana de 3): o cauteloso e o explorador entram na arena de `sharkking`, `gnollking`, `gnomeking`, `goblinking` e `lizardking` com o contador cheio (log `vidasNaArena` = limite, gravado pelo R4-12). |
| R4-07 | Falas e lembranças do voo destravadas e no tempo da fase | VOO-17 | S2 | qa-mecanica (código); qa-roteiro (texto) | qa-mecanica: `src/scenes/GameScene.ts` (`updateBeats` `:1806-1850`) e `src/game/shmup.ts` (**novo** `riderPos()`, lendo `this.x`/`this.y` de `:385`). qa-roteiro: `src/data/beats.ts` (`:379-427`, só o texto) | Com `this.shmup`: o teste "no quadro" não vale, e o balão segue `shmup.riderPos()`. Uma fala que não pode sair volta ao **fim** da fila (`push`), nunca com `unshift`. O tempo é `4000 + cenário × 8000` ms. As falas a pé não mudam. Teste ou e2e: em `stormflight`, aos 30 s, `beatsLeft` e `beatQueue` estão vazios. Em `skyroute`, `stormflight` e `duskflight`, a lembrança (`'f'`) aparece antes do fim da fase. Captura de um balão de voo sobre a montaria. qa-roteiro: as 13 falas de voo com ≤ 70 letras cada (cabem num balão de ~2,8 s) e sem citar coisa que o voo não mostra. |
| R4-08 | Empório em ondas: os 7 itens chegam ao longo dos reis | PR4-01 | S2 | qa-dinamica | `src/game/upgrades.ts`, `src/scenes/ShopScene.ts`, `src/test/integrity.test.ts` (só se a forma de `Upgrade` pedir), **novo** `src/game/upgrades.test.ts` | `Upgrade.after?: number` (reis vencidos, contados por `isDone` das fases de rei). Onda 0: Ímã, Manto e Dente de Ouro. Onda 1 (1 rei): Vela e Osso Teimoso. Onda 3 (3 reis): Reflexo de Osso (55) e Rebater. `buyUpgrade` recusa item trancado. A carta trancada mostra cadeado, "Chega depois de {N} reis" e o preço apagado, e o cursor ainda passa por ela. Quem já comprou não perde nada. Teste: com 0 reis, 3 compráveis; com 3, 7; comprar trancado devolve `false`. Captura `shop_paisagem`/`shop_retrato` com 0 reis: 4 cadeados, sem texto fora da carta. Itens novos (Mapa da Ovelha, Bolso Fundo etc.) e "Bolso Pesado" vão para o backlog. |
| R4-09 | "Tamanho do texto" chega às placas e às lembranças (solo) | A11Y4-02 (parte do solo) | S2 | qa-dinamica (`level.ts`) e qa-mecanica (`GameScene.ts`) | qa-dinamica: `src/game/level.ts` (`:4865`, `textPx(14)`). qa-mecanica: `src/scenes/GameScene.ts` (`:1869`, `textPx(25, 1.25)`) | A 100%, os mesmos px de hoje (14 e 25). A 150%, a placa de `p_vila` sai com 21 px e não cobre o ponto de partida (captura). A lembrança sai com ≤ 32 px e cabe na caixa em pé (captura de `stormflight` ou `shore`). `settings.test.ts` verde. A parte do coop (visual novel, selo PASSA) vai para o backlog `coop`. |
| R4-10 | Goblin-tocha e panda só acertam atrás no quadro em que o golpe passa atrás | C4 | S2 | qa-mecanica | `src/game/Fighter.ts` (`activeHitBox` `:296-307`; por cima das 3 linhas do coop, sem desfazê-las), `src/scenes/GameScene.ts` (ligar a regra nos inimigos da história e do livre), **novo** `src/test/hitbox.test.ts` | `Fighter.tightBack = false` por padrão. Com ele ligado, num inimigo (`!isPlayer`) o `back` vale `m.back` só em `frame === m.from` e `Math.min(m.back, 16)` nos outros quadros ativos. O `GameScene` só liga a regra nos inimigos de `mode === 'story'`/`'free'`. Coop, Versus e as formas do jogador não mudam. Teste: o `torchgob` no quadro 3 não acerta um alvo 40 px atrás; no quadro 2, acerta; com `tightBack` desligado, acerta como hoje. `coop.test.ts` e `coopscene.test.ts` verdes. |
| R4-11 | Picareta sobe no máximo 2 blocos: a aranha volta a ter o paredão dela | FOR4-03 (FOR3-02) | S2 | qa-mecanica | `src/game/Fighter.ts` (`updateClimb`, `:645`), `src/game/abilities.ts` (`:51-55`, texto) | `climbFromY`, gravado quando a picareta crava. Sem `d.climb`, a subida para em `climbFromY − 2 × TILE`, e a caveira fica presa ali até soltar ou pular. A aranha (`d.climb`) não muda. Texto: "Crava na parede e sobe um pouco (2 blocos)." Teste: com a picareta, depois de 3 s segurando para cima numa parede de 6 tiles, a subida é ≤ 2 tiles; com a aranha, chega ao topo. Os paredões `level.ts:2274` e `:2928` só passam de aranha (conferir com o explorador). O coop não muda (`coopscene.ts:118` já tira a picareta). |
| R4-12 | Robôs com semente e 3 repetições: aceite pela mediana | DIF4-03, DIF4-05 (soma por causa), CH4-01 (`vidasNaArena`) | S2 | qa-dinamica (ferramenta) | `scripts/bots/bot.cjs`, `scripts/qualidade/coletar.cjs`, `docs/qualidade/PLANO.md` (§6, uma linha) | No `bot.cjs`, `Math.random` sai e entra `mulberry32(lv * 7919 + rodada)`. Há 3 repetições nas 20 fases dos mundos 1–2 e nas citadas nos aceites (R4-02 a R4-06, R4-11). O relatório traz `mortesMed`, `mortesMax`, mortes por causa (`hazard` separado de `hit`) e `vidasNaArena` nas fases de rei. A mesma semente dá o mesmo resultado duas vezes (`mortes` iguais em 3 fases). PLANO §6: a meta do cauteloso vale pela mediana. **Vai primeiro.** |

## 2. Divisão por dono (um arquivo, um dono)

| Dono | Itens | Arquivos |
|---|---|---|
| `qa-mecanica` | R4-02, R4-06, R4-07 (código), R4-09 (lembrança), R4-10, R4-11, **e as linhas da multiplayer no `GameScene`** | `src/scenes/GameScene.ts`, `src/game/sea.ts`, `src/game/shmup.ts`, `src/game/Fighter.ts`, `src/game/abilities.ts`, `src/scenes/SlotsScene.ts`, **novos** `src/test/sea-hurt.test.ts` e `src/test/hitbox.test.ts`, `rodadas/4/i18n-qa-mecanica.json` |
| `qa-dinamica` | R4-03, R4-04, R4-05, R4-08, R4-09 (placa), R4-12 | `src/game/level.ts`, `src/game/upgrades.ts`, `src/scenes/ShopScene.ts`, `src/test/integrity.test.ts`, **novo** `src/game/upgrades.test.ts`, `scripts/bots/bot.cjs`, `scripts/qualidade/coletar.cjs`, `docs/qualidade/PLANO.md`, `rodadas/4/i18n-qa-dinamica.json` |
| `qa-estetica` | R4-01, **e as linhas da multiplayer no `UIScene`** | `src/game/Hud.ts`, `src/game/names.ts`, `src/scenes/UIScene.ts`, `rodadas/4/i18n-qa-estetica.json` |
| `qa-roteiro` | R4-07 (texto) | `src/data/beats.ts`, `docs/qualidade/GDD.md` (a linha do R4-02, §3), `rodadas/4/i18n-qa-roteiro.json` |
| `qa-verificador` | aceites, capturas e o `retext.py` depois do commit do coop v1.2 | só leitura e as medidas |

## 3. Linhas para a multiplayer

Isto vem de `docs/multiplayer/rodadas/3/PRIORIDADES.md` ("Linhas em GameScene/UIScene"). O `mp-melhoria-versus` **não edita** esses
dois arquivos. Os donos da qualidade aplicam as linhas abaixo junto com os próprios itens, depois de ler o texto completo do item
da multiplayer (V2, V3, V6, V8, O2), e avisam o mp-verificador. Fica tudo atrás de `g.net`/`currentOnline()`/`mode === 'versus'`/`endless`:
nada muda o solo. Os números de linha são os de hoje e andam com as edições da qualidade. Procure pelo trecho, não pelo número.

**`src/scenes/UIScene.ts` → qa-estetica**

| Linhas | Item MP | O que fazer | Necessário? |
|---|---|---|---|
| 457 | V2 (d) | Abrir o menu no online chama `currentOnline()?.away(true)`, e fechar chama `away(false)`. | sim |
| 480 | V2 (c) | SAIR DA PARTIDA pede SIM/NÃO, com NÃO em foco. | sim |
| 506 | V2 (b) | Com `g.net`, o título é "MENU — A PARTIDA CONTINUA". Isso também fecha o lado online do QI4-02. | sim |
| 566-569 | V2 (e) | No ponto `'drop'`, se `currentOnline()?.peerLeft`, chama `leaveOnline(g)`. | sim |
| 575-582 | V3 | "{nome} saiu da tela… esperando (0:12)" e "{nome} ainda está carregando a fase…". | sim |
| depois da ~590 | V6 | Canto "● 48 ms" em verde, amarelo ou vermelho, perto do `netWaitTick`. | sim |
| 1248 | V6 | REVANCHE "✔ {nome} quer!" quando chega `onPeerRematch`. | sim |
| 478 | O2 | Pular no sem fim: "PASSAR FASE (GRÁTIS)" ou "(−1 VIDA)", por `endlessSkipCost()` (de `src/maker/endless.ts`), e "PASSAR E TIRAR DO SORTEIO". | sim |

**`src/scenes/GameScene.ts` → qa-mecanica**

| Linhas | Item MP | O que fazer | Necessário? |
|---|---|---|---|
| 1157-1165 | V8 | No `new CpuController({...})`, passar `rand: () => this.rng()` (fora do online), `leader: () => this.leader` e o nível da CPU que o `LoadoutScene` escolheu. São 3 linhas. | sim |
| 4300-4301 | V3 | No Versus, com `leftReason === 'drop'` e `peerAway`: "VITÓRIA POR W.O.! · {nome} saiu da tela do jogo". | opcional |
| 1062-1072 | V6 | Coop online: "{nome} quer a próxima!". | opcional |
| 4615 | O2 | Texto da vitória de fase baixada sem prova (`from === 'code'`). | opcional |

Ordem: a qualidade termina os próprios itens **e depois** aplica as linhas da multiplayer, num bloco à parte, com um comentário
`// MP R3 Vn`. Os textos vão para `i18n-qa-estetica.json`/`i18n-qa-mecanica.json`, marcados "MP". Se uma API da multiplayer
(`away`, `peerLeft`, `onPeerRematch`, `rttNow`, `endlessSkipCost`, `leader`) ainda não existir quando o dono chegar nela, a linha
fica para depois e é anotada no relatório. Não se cria stub.

## 4. Backlog (para depois)

**Solo e geral**
- S2 — A11Y4-01: assistências motoras (rede de segurança e escudo de osso). Custo M, depois do R4-02, que já tira parte das mortes.
- S2 — FOR4-01: oito formas sem obstáculo próprio. Custo M, pede fases novas.
- S2 — FOR4-04: abelha com `fly: 1000`, alcance 72 e `from` 4. É barato, mas mexe no Versus: fica para uma rodada com o Versus medido (V8).
- S2 — LD4-02: 38 fases que copiam cenários de outro mundo, e o teste contra cópia. Custo G (P por família). A próxima família é a do R4-03.
- S2 — VOO-04: voo em pé com menos tempo de reação, e o bote do chefe teleporta. Custo M.
- S2 — TEC-02: folhas de 5120 e 4608 px. Pede `optimize-assets.py`, e a arte acabou de fechar: fica para a próxima rodada de arte.
- S3 — DIF4-08: janela do contra de 200/170/150 ms por dificuldade. Depois de medir o R4-02.
- S3 — DIF4-06 (`darkcave` c1, aranha no pouso), DIF4-07 e LD4-03 (fases-portão), LD4-05 (`chase`), LD4-06 (corrida e tiro sem placa),
  LD4-07 (Teias), LD4-08 (segredos) e LD4-11 (`treetops`).
- S3 — DIF4-09 (solo): "A FASE RECOMEÇA" com retomada no checkpoint.
- S3 — DIF4-10, VOO-16 e VOO-18: medida do voo e capturas.
- S4 — DIF4-11: o `nest` no aceite do cauteloso.
- S3 — CH4-02, CH4-05 a CH4-10: régua de alturas, corais do Tubarão, avisos de salto, teia da Rainha, cor das barras, investidas sem dica
  e o pacote por padrão do rei.
- S3 — C16, C17, C7, C10, C6. S4 — C18, C12, C8. (Combate. O C7 é texto, para o roteiro: o contra não é "segurar a defesa".)
- S3 — SEN4-02 a SEN4-04, SEN4-07 a SEN4-09. S4 — SEN4-10. (Sensação.)
- S3 — AU-03, AU-04, AU-05, AU2-05, AU-06 + AU2-06, AU-07 + AU2-09. S4 — AU-08 + AU2-10, AU-10 + AU-11. (Áudio.)
- S3 — FOR4-05 a FOR4-09. (Formas.)
- S3 — PR4-02 a PR4-08. S4 — PR4-10 a PR4-12. Também os itens novos do Empório (onda 3 em diante) e "Bolso Pesado" → "Freguês da Ovelha".
- S3 — QI4-06 a QI4-10. S4 — QI4-12. (Interface.)
- S3 — A11Y4-03 a A11Y4-06 (parte do solo). S4 — A11Y4-09 a A11Y4-11.
- S3 — VIS-21, VIS-04, VIS-05, VIS-06. S4 — VIS-10, VIS-12.
- S3 — VOO-05 a VOO-08, VOO-10, VOO-13, VOO-14. S4 — VOO-12.
- S3 — E10, E15 a E18, N2 + N7, N3, N14 + N4, N15, N21. S4 — E11 + E12, E13, E14, N22. (Roteiro.)
- S3 — TEC-03, TEC-04, TEC-09. S4 — TEC-06, TEC-08, TEC-10.

**Dono `coop`** (depois do teste do v1.2; nenhum foi tratado nele)
- S2 — AU4-01: no troll, "APAROU!" e "DEFENDEU" tocam o mesmo estalo.
- S3 — AU4-02 (osso perdido mudo), AU4-03 (pancadas do troll iguais), CH4-03 (investida sem "o quê" e "quando"), CH4-04 (o troll não cai),
  SEN4-05 (bater na frente não empurra), SEN4-06 (o degrau não repõe o pulo duplo), SEN4-02 (parte do troll), C15 (inimigo troca de alvo
  a cada quadro), LD4-09 (aranha sobre tábua no `coop_3` c3), LD4-10 (fim do `coop_3` = fim do `coop_1`), PR4-02 (presentes da dupla),
  C3 (conta da Bolota), N17 (falas antes da ação), N18, N19, QI4-03 (plaquinha branca sobre creme), QI4-11 ("O TROLL DO VAU" cortado,
  "SAIR PARA O MENU"), A11Y4-02 (parte do coop: `CoopScene.ts:615/617`, `coophud.ts:295`), A11Y4-03 (tons fixos do coop), A11Y4-04
  (Troll piscando a 15 Hz), A11Y4-07 (PASSA e AGACHAR < 44 px), DIF4-09 (parte do coop: `onWipe` na arena e `BOSS_HP.easy`), TEC-11.
- S4 — AU4-04, SEN4-11, SEN4-12, PR4-09, FOR4-10, C4 do enredo ("esquenta e esfria"), N16 + N20, TEC-12, TEC-15.

## 5. Pedidos a outras equipes (não fazer nesta rodada)

- **Multiplayer** (`LoadoutScene.ts:148`): `'PLAYER 1' : 'PLAYER 2'` vira `defaultName(i)`, que o R4-01 passa a dar como "Jogador N".
  Isso completa o VIS-09, e junto vai o V6 deles. Também da multiplayer: SOC-02 e SOC-14 (Loadout), SOC-13 (CPU, V8), SOC-05 (V6),
  SOC-11, QI4-02 (parte online, V2), TEC-13, SOC-08 e SOC-09 (Oficina).
- **Dono do `MenuScene.ts`** (multiplayer nesta rodada): SOC-18 (o texto do COOP diz "os dois começam como esqueleto"), QI4-04 (escolha
  de modo sem VOLTAR no toque), SOC-12 (EDITOR e LIVRE · testes à vista) e A11Y4-08.
- **Arte** (próxima rodada): TEC-02 (folhas acima de 4096 px).
