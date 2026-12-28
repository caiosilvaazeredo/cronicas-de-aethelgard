# Rodada 4 — qa-dificuldade (curva de dificuldade)

Lentes: Fluxo (Csikszentmihalyi) e PENS (competência). Fontes: `validacao/qualidade/rodada-4/robos/rel_*.json`
(3 robôs × 128 fases, 20 s por fase, coleta no commit 0091dcb; as 4 `coop_*` saíram da varredura solo pelo R3-11),
comparados com `validacao/qualidade/rodada-3/robos/` (coleta em 7212a3c). Também li o código **atual** (árvore de trabalho
com o coop v1.2 e a arte rodada 3). Não rodei o jogo.

Entre as duas coletas, o solo só mudou no `reef` (`git diff 7212a3c 0091dcb -- src/game/level.ts`, R3-09). Em
`sea.ts`, o seno virou `dsin` (mesmo valor) e o balanço dos caixotes deixou de ser sorteado. O robô mudou no
cauteloso e no agressivo (R3-11). O explorador (`scripts/bots/bot.cjs:158-161`) é **o mesmo código**. Depois de
0091dcb, a árvore de trabalho não mexe em fase, vida nem perigo do solo. O `Fighter.noDash` vale só no coop.

## Leitura rápida: rodada 3 → rodada 4 (mortes por mundo, 10 fases cada)

| Mundo | agressivo | cauteloso | explorador | Fase mais dura (agr/cau/exp) |
|---|---|---|---|---|
| Maré (1) | 40 → 26 | 30 → 28 | 23 → **29** | `reef` 4/2/5, `deck` 4/3/3, `sharkking` 4/2/4 |
| Pradaria (2) | 23 → 18 | 29 → 23 | 16 → 18 | `boneyard` **5/5/4** |
| Lagoa | 36 → 31 | 29 → 27 | 20 → 21 | `deeplagoon` 4/3/3, `poisonmarsh` 3/5/4 |
| Teias | 26 → 16 | 2 → **15*** | 10 → 10 | `darkcave` 4/2/3, `cocoons` 2/4/1 |
| Forja | 40 → 30 | 23 → 22 | 19 → 22 | `lavatide` 3/6/3, `magma` 5/4/2 |
| Bosque | 29 → 22 | 29 → 29 | 16 → 20 | `treetops` 6/4/1, `gnomevillage` 4/4/4 |
| Minas | 23 → 16 | 18 → 18 | 19 → 22 | `treasury` 3/1/5, `flooded` 3/4/3 |
| Céu | 14 → 17 | 18 → 14 | 10 → 17 | `cloudcastle` 4/4/5 |
| Reino | 18 → 11 | 16 → 11 | 17 → 16 | `wingcastle` 2/2/5, `wingguard` 2/4/3 |

\* Com o R3-11, o cauteloso deixou de ficar parado sob as aranhas: agora as Teias têm número dele.

- **0 erros de página** nas 384 execuções. `erros.txt` traz só o 404 de recurso que já se conhecia.
- PLANO §6, meta do explorador (parado ≥ 8 turnos com < 15%): **0 fases**. As 3 em que ele para ≥ 8 turnos
  (`obsidianvault`, `goldpocket`, `cloudnest`) já estão em 96%: são áreas bônus de chave e porta, e o robô não pega
  chave. É de propósito, e o mesmo vale para as 11 do agressivo.
- Meta "cauteloso ≤ 2 mortes por fase nos mundos 1–2": falha em **10 de 20** (12 na rodada 3). As que passam de 2:
  `shore` 3, `hightide` 3, `deck` 4, `undersea` 3, `masts` 3, `sharkking` 4, `road` 4, `stampede` 3, `boneyard` 5,
  `gnollking` 3. Agora o robô mede o jogo (R3-11), então essas mortes são da fase.
- A curva continua **invertida no começo**. A Maré segue sendo o mundo que mais mata o explorador (29, contra 10–22
  nos outros) e o cauteloso (28, empatada com o Bosque).

---

### DIF4-01 — A Maré (mundo 1) é a mais mortal porque 8 das 10 fases matam na hora por perigo do mar
- Lente: Fluxo (ensino nos mundos 1–2) / PENS (competência)   Camada MDA: mecânica
- Gravidade: S2   Alcance: Maré (10 fases), Lagoa (6 fases de `sea`) e a curva inteira   Custo estimado: M
- Evidência:
  - Tabela acima: Maré 29 (explorador) e 28 (cauteloso), contra 18 e 23 na Pradaria, o mundo 2. Na rodada 2 era
    também a pior. Três rodadas de ajustes por fase (R2-09, R2-10, R3-09) não viraram a curva.
  - `dados.json` `mecanismos`: 8 das 10 fases da Maré têm `sea`. O `SeaSystem` mata com **um toque**: bala de canhão
    não defendida (`src/game/sea.ts:409`), água-viva (`:430`) e coral (`:439`), todos via `killPlayer`. A maré que
    cobre o chão mata como água. Na Pradaria, o único perigo instantâneo é a rocha (`src/game/field.ts:331`).
  - Mortes do cauteloso nos 3 primeiros cenários da Maré: `deck` 3 em x 640, `masts` 3 em 640, `sharkking` 3 em 320,
    `undersea` 2 em 640. Ele defende os inimigos, mas a defesa não segura água-viva nem coral.
  - A dificuldade solo só muda as vidas (DIF4-08). No Fácil, os mesmos toques que matam só ganham mais tentativas.
- Por quê: GDD §7 (mundos 1–2 ensinam) e P2 (morrer é culpa do jogador). No mundo 1, o jogador aprende a regra do
  mar morrendo, sem nenhum estado de "quase". É ansiedade no lugar onde deveria haver competência.
- Proposta: no modo história, **Fácil e Padrão**, os perigos do mar (bala, água-viva, coral) tiram 1 coração e
  empurram, com a invencibilidade normal, em vez de matar. No **Difícil**, continuam matando. Mudança de mecânica:
  `SeaHost` ganha `hurtPlayer(p, from)`, e `GameScene.ts:885` o liga a `hurt` quando `getDifficulty() !== 'hard'`
  e `mode === 'story'`. Coop online e Versus não mudam (lockstep). Água e queda continuam matando. Aceite: cauteloso
  com Maré ≤ 20 e ≤ 2 mortes em `deck`, `masts` e `undersea`; explorador com Maré ≤ Forja.
  Dono sugerido: mecanica

### DIF4-02 — Recife: o R3-09 limpou o c0, mas o pico do explorador estava no c1 e continua lá
- Lente: Fluxo / Kishōtenketsu (uma regra por vez)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `reef` (9ª da Maré, antes do rei)   Custo estimado: P (dados)
- Evidência:
  - O R3-09 funcionou para quem morria no c0. O agressivo foi de 4 para 0 mortes em x 640, e o cauteloso de 5 para 0
    (`rel_*.json`, `reef.causas.hot`).
  - O aceite do R3-09 **não fechou**: o explorador morreu 5 vezes (pedido: ≤ 3), e a Maré dele somou 29 (pedido: ≤ 21).
    Nas duas rodadas, 4 das 5 mortes dele são de **água em x 1600–1920** (r3: `hot` 1600: 4; r4: 1600: 4). Esse
    trecho é o c1, tiles 5–10, e o R3-09 não mexeu nele.
  - `src/game/level.ts:1509`: o c1 é `[[0,4,1],[6,5,0],[13,2,2],[17,3,1]]`. O pouso depois do 1º vão é o **h0 dos tiles
    6–10**. Com a maré `{ high: 70 }` (`:1471`), esse chão fica 34 px debaixo d'água metade do tempo, o mesmo defeito que o
    R3-09 tirou do c0. No mesmo h0 estão 2 corais (`[1,7,0]`, `[1,9,0]`, `:1485-1486`) e o `lizard_tide` (tile 8).
    Para sair dali, o h2 do tile 13 fica 128 px acima, depois de um vão de 2 tiles: só com pulo duplo ou com o caixote.
  - Com isso, a 1ª vez em que a maré cobre o chão no `reef` vem junto com coral, inimigo e pulo duplo. É a mesma pilha de
    regras que o DIF3-01 apontou, agora uma tela adiante.
- Por quê: o pico do mundo 1 continua caindo na fase antes do rei, e não no rei (`sharkking`: 4/2/4).
- Proposta (`level.ts`, só o c1 do `reef`):
  - Tirar o coral `[1, 7, 0]`. O `[1, 9, 0]` fica.
  - Trocar o `[13, 2, 2]` por `[12, 3, 2]`, com o vão de 1 tile. O caminho h0 → h2 continua pedindo pulo duplo, mas
    não mais um pouso exato.
  - A maré segue cobrindo o h0 do c1, que agora é a única regra nova da tela.
  - Aceite: com 3 repetições (DIF4-03), mediana do explorador no `reef` ≤ 3 e nenhum `hot` com n ≥ 3.
  Dono sugerido: dinamica

### DIF4-03 — Uma corrida de 20 s por fase não decide aceite: o explorador sem mudança variou ±3 mortes por fase
- Lente: Playcentric (medida confiável)   Camada MDA: dinâmica (ferramenta)
- Gravidade: S2   Alcance: todos os aceites "≤ N mortes" do PLANO §6 e das PRIORIDADES   Custo estimado: P
- Evidência:
  - O explorador tem o mesmo código nas duas rodadas (`bot.cjs:158-161`: pulo duplo cego e `e` com
    `Math.random() < 0.4`). Fora o `reef`, as fases também são as mesmas. Mesmo assim, o total dele foi de **195 para
    214** mortes. Por fase: `darkcave` 0 → 3, `crabs` 0 → 3, `deeplagoon` 1 → 3 (progresso 47% → 13%), `caravan` 1 → 3,
    `windmill` 2 → 3, `forgegate` 4 → 4, `undersea` 3 → 4. A Maré foi de 23 para 29 só com o `reef` mudando, e o `reef`
    deu 5 nas duas rodadas.
  - `deeplagoon` passou de 0/54% para 4/11% no agressivo, sem mudança de fase. O R3-11 mudou o pulo dele (`gapIn`),
    mas a fase é debaixo d'água: a mudança não explica sozinha o salto.
  - Com esse ruído, o aceite do R3-09 ("Maré ≤ 21") falhou, mas não dá para saber se a fase piorou.
- Por quê: sem medida estável, a rodada aprova ou desfaz mudanças por sorte (Playcentric: testar com objetivo e prova).
- Proposta (`scripts/bots/bot.cjs`, `scripts/qualidade/coletar.cjs`):
  - Sorteio com semente por fase, `mulberry32(lv * 7919 + rodada)`, no lugar de `Math.random`.
  - **3 repetições** nas 20 fases dos mundos 1–2 e nas fases citadas em aceite. Relatório com mediana e máximo
    (`mortesMed`, `mortesMax`).
  - No PLANO §6, a meta do cauteloso passa a valer pela mediana.
  - Custo: cerca de +25 min por perfil.
  Dono sugerido: dinamica (ferramenta do coletor)

### DIF4-04 — Cemitério de Ossos c0: a rocha que mata na hora desce a escada onde o gnoll caçador espera
- Lente: Fluxo / Kishōtenketsu (ensinar antes de juntar)   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `boneyard` (5ª da Pradaria, mundo 2)   Custo estimado: P (dados)
- Evidência:
  - É a fase mais dura da Pradaria **nos três perfis e nas duas rodadas**: r3 5/4/2, r4 5/5/4. O rei (`gnollking`)
  dá 2/3/2. O cauteloso faz só **9%** (r3: 8%), com 4 de 5 mortes "golpe" em x 640–960, ou seja, no c0.
  - `src/game/level.ts:1619` e `:1627`: o c0 sobe `[8,2,1]`, `[10,2,2]` e `[12,8,3]`. A rocha nasce no tile 18 do h3, a
    cada 3,8 s, e rola para a esquerda, escada abaixo. O `gnoll_hunter` fica no tile 15, **no mesmo h3**, entre a
    rocha e quem sobe.
  - `src/game/field.ts:331`: a rocha mata com um toque e a defesa não a segura. Só o golpe a quebra (`:322`). Quem
    para para defender o gnoll no topo da escada é atropelado. O cauteloso faz exatamente o que o jogo ensinou nos
    mundos 1–2 (defender e contra-atacar) e morre.
- Por quê: P2 e Fluxo. A fase junta duas regras na 1ª tela, e uma delas contradiz a outra: a defesa salva do gnoll e
  mata na rocha. O pico do mundo 2 cai na 5ª fase, e não no rei.
- Proposta (`level.ts`, c0 do `boneyard`):
  - O `gnoll_hunter` vai do tile 15 do c0 para o c1, `[16, 'gnoll_hunter']`, que já tem o `gnoll_brute` no 14. A
    rocha do c0 ensina sozinha.
  - `every` do c0: 3800 → 4600.
  - Aceite: mediana do cauteloso ≥ 25% e ≤ 3 mortes. `boneyard` com menos mortes que `gnollking` no explorador.
  Dono sugerido: dinamica

### DIF4-05 — O mapa de mortes chama de "golpe" toda morte por perigo (coral, água-viva, bala, rocha)
- Lente: Playcentric   Camada MDA: dinâmica (ferramenta)
- Gravidade: S3   Alcance: diagnóstico de todas as fases com `sea`, `field` e `puzzle`, e as metas do §6   Custo estimado: P
- Evidência:
  - `src/scenes/GameScene.ts:885`: `kill = (p) => this.killFighter(p, null, 'hit')`. O mesmo vale para os `killPlayer`
    das `:610`, `:622`, `:634`, `:657` e `:979`. O registro sai em `:2440` (`deaths().add(..., cause)`), e o tipo da causa
    (`:2385`) só tem `hit | water | fall | eaten`.
  - Por isso, 134 das 216 mortes do cauteloso e 120 das 214 do explorador são "hit". Não dá para separar o golpe de
    inimigo (defensável) de coral, água-viva, bala ou rocha (não defensáveis). Os achados DIF4-01 e DIF4-04 tiveram de
    ser lidos no código, tela a tela.
- Por quê: a meta do cauteloso existe para medir se a defesa ensina. Sem a causa certa, ela mede outra coisa.
- Proposta: o tipo da causa ganha `'hazard'`. Quando `killer === null` e a morte vem de um sistema, `kill` passa
  `'hazard'`. Opcional: `killPlayer(p, src)` com `src` ∈ `coral | jelly | cannon | boulder`, gravado como `hazard:coral`.
  `bot.cjs` e `resumo.txt` somam por causa. Aceite: um teste de `deaths()` com coral grava `hazard`.
  Dono sugerido: dinamica

### DIF4-06 — Caverna Escura c1: os três robôs param em 25% no mesmo vão, com a aranha saltadora no pouso
- Lente: Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `darkcave` (5ª das Teias)   Custo estimado: P (dados)
- Evidência:
  - r4: progresso de **25/25/25%** e mortes 4/2/3, quase todas de "água" (queda no buraco) em x 1600–1920. Na rodada 3,
    nenhum robô chegava até ali (22/4/18%, 1/0/0 mortes). Com o robô novo, o trecho apareceu.
  - `src/game/level.ts:1809`: o c1 é `[[0,6,0],[8,4,1],[14,6,0]]`, um vão de 2 tiles (x ≈ 1664) subindo para o h1, com o
    `spider_jumper` no tile 10, **em cima do pouso** (4 tiles de largura). No breu (`haunt.dark`), a única luz do trecho é a vela
    `{ screen: 1, tile: 10, h: 1 }` (`:1821`), no próprio pouso: quem pula ainda não a acendeu. Isso eu li no código,
    não vi jogando.
  - Um empurrão no pouso devolve o jogador ao vão. Isso combina com as mortes de queda, e não de golpe.
- Por quê: o 1º vão no escuro, com um inimigo que salta e que não se vê no lugar exato do pouso, é uma morte que o
  jogador não consegue ler (P2).
- Proposta: `[10, 'spider_jumper']` → `[17, 'spider_jumper']`, no h0 depois do pouso. O morcego do tile 16 fica.
  Aceite: mediana dos 3 perfis > 30% no `darkcave`, sem `hot` n ≥ 3 em 1600.
  Dono sugerido: dinamica

### DIF4-07 — Fases-portão: o molde continua, e `wingcastle` ainda mata mais que `wingguard` (DIF3-07 aberto)
- Lente: Fluxo ("pico só no rei") / Koster   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `lizardvillage`, `gnomevillage`, `treasury`, `cloudcastle`, `wingcastle`, `wingguard`, `darkmine`   Custo estimado: P
- Evidência:
  - Os três robôs dão **o mesmo progresso** nessas fases: `lizardvillage` 18/12/17, `gnomevillage` 18/9/17,
    `treasury` 25/18/17, `wingcastle` 25/17/17, `cloudcastle` 18/12/12, `wingguard` 15/11/11. Isso é a parede do
    `clearToAdvance`, com 4–5 mortes, e é o fundo da curva de cada mundo.
  - Explorador: `wingcastle`, a 3ª do Reino, dá **5** mortes, contra 3 em `wingguard`, a 9ª. Na rodada 3 eram 5 e 4.
  - O código não mudou: `level.ts:3032-3035` ainda tem `wing_fast` no c1 e no c4 do `wingcastle`. `:2773-2774` ainda tem
    `[12,'lizard']` e `[16,'lizard']` (DIF2-06).
- Por quê: a dificuldade de "castelo" é só quantos inimigos o portão prende, e o pico cai antes do rei.
- Proposta: a do DIF3-07, sem mudança: DIF2-06 nas quatro primeiras, `wingcastle` sem os dois `wing_fast`.
  Aceite com 3 repetições: explorador ≥ 25% e ≤ 3 mortes nas sete.   Dono sugerido: dinamica

### DIF4-08 — Solo: Fácil, Padrão e Difícil ainda só mudam vidas (DIF3-04 aberto)
- Lente: Fluxo (desafio ajustável) / PENS   Camada MDA: mecânica
- Gravidade: S3   Alcance: modo história inteiro   Custo estimado: P
- Evidência: `src/game/Fighter.ts:49` (`PARRY_MS = 170`, igual nas três) e `:341`. `src/game/progress.ts:456-461`
  (`deathLimit` 10/6/3) é a única leitura de `getDifficulty()` no combate solo. O coop v1.2 continua com dificuldade
  na habilidade (`src/game/coop.ts:279` `PARRY` 14/10/8 f, `:284` `BOSS_HP`). `SlotsScene.ts:24` diz só "10 vidas",
  então não promete o que não faz.
- Por quê: o DIF4-01 mostra que as mortes dos mundos 1–2 são de toque único. Mais vidas não mudam a habilidade pedida.
- Proposta: a do DIF3-04, a janela do contra em 200/170/150 ms, junto com o DIF4-01 (perigo do mar que tira coração
  fora do Difícil). As duas mudanças são do mesmo dono e usam a mesma leitura. O botão do Fácil passa a dizer
  "10 vidas · perigos ferem".   Dono sugerido: mecanica

### DIF4-09 — "A fase recomeça" volta ao cenário 1, no solo e no coop; o Fácil do Troll melhorou, mas não chega à meta
- Lente: Fluxo (punição do tamanho do erro) / pilar C3 do coop   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 10 fases com rei, fases-portão de 5–8 cenários e `coop_boss`   Custo estimado: M
- Evidência:
  - Solo: `restartMatch()` (`src/scenes/GameScene.ts:1203`), chamado em `:3682` depois de "A FASE RECOMEÇA", ainda não
    tem `resume`. No `wingguard` (8 cenários), perder no c6 devolve ao c0 com os portões fechados.
  - Coop v1.2: o `gameOver` ainda diz "De novo, do começo da fase" (`src/game/coopscene.ts:946-949`) e chama
    `host.restart()` (`:432-435`). As vidas voltam por fase (`coop.ts:461`).
  - O equilíbrio do Troll melhorou com o `chargeH` 160 (`docs/coop/MECANICAS.md:464-470`): Fácil com **1,9**
    tentativas em média (era 2,4) e vitória na 1ª em **26–40%** (era 17%). A meta do DIF3-06 (≤ 2,0 e ≥ 40%) fecha na
    média, mas a vitória na 1ª só chega a 40% na melhor semente.
- Por quê: repetir cenários vencidos para treinar o trecho difícil dá tédio. No coop, a dupla iniciante perde 12 vidas
  e reencontra o troll cheio em 60–74% das vezes.
- Proposta: a do DIF3-05. No coop, o `gameOver` da arena no Fácil e no Padrão chama `onWipe` (guarda a parte da barra)
  em vez de `restart`. Depois, rodar `attemptsToWin` de novo: a meta de vitória na 1ª no Fácil ≥ 40% nas 3 sementes. Se
  não chegar, `BOSS_HP.easy` 28 → 26. A faixa do `coopbalance.test.ts:10-13` muda junto.   Dono sugerido: dinamica

### DIF4-10 — O voo agora tem número, mas o número é o relógio: 44–47% nos três perfis
- Lente: Playcentric   Camada MDA: dinâmica (ferramenta)
- Gravidade: S3   Alcance: 5 fases de voo (`plane`, `skyroute`, `stormflight`, `duskflight`, `flight`)   Custo estimado: P
- Evidência: o R3-11 cumpriu "voo com progresso > 0": `plane` 47/46/45, `skyroute` 46/44/46, `stormflight` 46/45/45,
  `duskflight` 46/46/46, `flight` 39/37/39. Os perfis empatam porque `x = s.shmup.camX` (`bot.cjs`, `state()`) anda com
  a rolagem fixa, e 20 s cobrem ~46% da fase. Morrer no voo não entra no mapa de mortes (`causas: null` nas 15
  execuções; backlog do coletor, VOO-16). Com isso, a "dificuldade" do voo, que é metade do Reino, continua sem medida.
- Por quê: o Reino aparece como o mundo mais fácil (11/11/16 mortes), mas metade das fases dele não mede mortes.
- Proposta: nas fases com `shmup`, rodar até `ended` (teto de 60 s) e gravar `vidaPerdida` (hp do voo no começo menos
  no fim) e `tempoVivo`. Aceite: as 5 de voo com `terminou` ou `tempoVivo` registrados.
  Dono sugerido: dinamica (ferramenta do coletor)

### DIF4-11 — Aceite do R3-11 no cauteloso: `nest` ainda em 14%
- Lente: Playcentric   Camada MDA: dinâmica (ferramenta)
- Gravidade: S4   Alcance: `nest` (2ª das Teias)   Custo estimado: P
- Evidência: o aceite pedia cauteloso ≥ 20% em `cave` 22, `nest` **14**, `cocoons` 28, `queen` 29 e `princes` 50. No
  `nest`, ele morre 3 vezes por "golpe" em x 640–1280. `level.ts:733`: aranhas penduradas nos tiles 4, 11 e 16, e a do
  11 fica sobre o h1, logo depois do vão de 2 tiles. O robô passa no pique (`above < 240`) e pousa sob a aranha que cai.
- Proposta: no `bot.cjs`, se `gapIn < 150` e `above < 240`, pular **antes** de olhar a aranha, sem pique. Ou aceitar
  14% e tirar o `nest` do aceite. A fase não precisa mudar: o explorador faz 33% com 2 mortes.
  Dono sugerido: dinamica (ferramenta)

---

## O que está bom (não estragar)

1. **O R3-09 limpou a 1ª tela do `reef`**: o agressivo foi de 4 mortes em x 640 para 0, e o cauteloso de 5 para 0. O c0
   todo em h1, acima da maré cheia, ensina o coral sozinho.
2. **O R3-11 deu um robô cauteloso que mede**: fases paradas ≥ 8 turnos de 22 para 3, progresso médio de 24% para 33%,
   Teias de 2 mortes "falsas" para 15 reais. O agressivo **não morre mais na lava do `forgegate` em x < 1280** (r3: 5
   em 320; r4: mortes só em 4480 e 5440). O voo deixou de dar 0%, e o coop saiu da varredura solo.
3. **As fases de descanso continuam no lugar**: `key1–5`, `farm`, `eggs`, `anvil`, `goldvein`, `skykey` e `wingkey` dão
   ~95% com 0 mortes nos três perfis, entre as fases pesadas. O ritmo de tensão e alívio segue bom.
4. **Nenhum erro de página** em 384 execuções, e nenhuma fase trava o explorador sem saída (meta §6 cumprida).
5. **O coop v1.2 calibrou o Troll pela física do jogo** (`chargeH` 160, `coopbalance.test.ts` com `jumpArc`). O Fácil
   foi para 1,9 tentativas sem ficar trivial (Difícil 7,0). É o modelo de "medir antes de mexer" que falta ao solo.
