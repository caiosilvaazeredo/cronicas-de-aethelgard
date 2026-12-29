# Rodada 5: qa-dificuldade (curva de dificuldade)

Lentes: Fluxo (Csikszentmihalyi) e PENS (competência). Fontes: `validacao/qualidade/rodada-5/robos/` (coleta em 13c8d8c).
Usei a passada principal (`rel_*.json`, 128 fases) e a repetição `rel_*_r1.json` (26–27 fases: mundos 1–2 e Forja). **A
`robos/mediana.txt` ainda não existe.** Por isso, uma meta "≤ 2" só conta como falha certa quando as **duas** passadas passam
de 2. Comparei com `validacao/qualidade/rodada-4/` (0091dcb), `rodada-4-depois-v2/` (mediana, 25 fases) e
`rodadas/4/RELATORIO.md`. Não abri o jogo.

Para comparar com a R4, três cuidados:
- O robô joga no **livre** (todas as habilidades, vidas sem fim), menos nas fases de rei, que agora são **história no Padrão**
  (`bot.cjs`, R4-12).
- `mortes` agora vem do mapa de mortes. As feridas do mar (R4-02) ficam à parte e **também gastam vida**
  (`GameScene.ts:56-62`, `:2431-2449`).
- A picareta sobe só 2 blocos (R4-11). Com isso, os atalhos de parede dos robôs fecharam.

## Leitura rápida: mortes por mundo, R4 → R5 (entre parênteses, as feridas da R5)

| Mundo | agressivo | cauteloso | explorador | Comentário |
|---|---|---|---|---|
| Maré (1) | 26 → 31 (5) | 28 → **20** (9) | 29 → **21** (2) | o R4-02 tirou a Maré do topo nas mortes, mas não nas vidas do cauteloso (DIF5-01) |
| Pradaria (2) | 18 → 22 | 23 → **26** | 18 → 21 | agora é o mundo que mais mata o cauteloso (DIF5-02) |
| Lagoa | 31 → 27 (8) | 27 → 25 | 21 → 22 (2) | |
| Teias | 16 → 13 | 15 → 12 (2) | 10 → 13 (2) | `nest` subiu de 14% para 44% |
| Forja | 30 → 14 (1) | 22 → 21 | 22 → 19 (1) | |
| Bosque | 22 → 25 | 29 → 25 | 20 → **31** | `treetops` e `key5` (LD5-04, LD5-01) |
| Minas | 16 → 22 | 18 → 16 | 22 → 19 | |
| Céu | 17 → 10 (3) | 14 → 8 (5) | 17 → 12 (1) | |
| Reino | 11 → 8 (5) | 11 → 6 (5) | 16 → 9 (5) | o mundo do "domínio" é o mais fácil (DIF5-07) |

- **0 erros de página** nas 384 execuções.
- PLANO §6, explorador parado ≥ 8 turnos com < 15%: **1 fase, `key5`** (11%, `travadoMax` 16). Os três perfis param nela, e é
  **defeito** (LD5-01, S1, concordo). As outras paradas novas são de propósito: o robô perdeu o atalho da picareta e agora
  precisa achar o caminho previsto. São elas `anvil` agressivo 95 → 39% (há escada, `level.ts:2109`), `mushrooms` agressivo
  58 → 26% (cogumelo) e `floodgates` cauteloso e explorador em 30% (paredão h4 do quebra-cabeça).
- Meta "cauteloso ≤ 2 mortes nos mundos 1–2":
  - **Falha certa em 6 de 20**, porque as duas passadas passam de 2: `shore` 3/3, `reef` 4/4, `stampede` 3/3, `tallgrass` 4/3,
    `windmill` 4/3, `gnollking` 4/5.
  - Dependem da 3ª passada: `crabs` 2/4, `hightide` 3/2, `undersea` 2/3, `sharkking` 3/2, `road` 2/3, `gun1` 4/1 e `caravan` 1/3.
  - Na R4, falhavam 10 numa passada só.
- Fechado por medida: R4-05. No `boneyard`, o cauteloso fez 2/1 mortes, com 25% e 30%.

---

### DIF5-01 — A Maré caiu nas mortes, mas não nas vidas: no `deck`, o cauteloso gasta 7 vidas em 20 s, e o Padrão dá 6
- Lente: Fluxo / PENS (competência)   Camada MDA: dinâmica (medida e mecânica)
- Gravidade: S2   Alcance: as fases com `sea` na história (Maré, Lagoa, `obsidian`, `cocoons`, `emberbees`) e a meta do PLANO §6   Custo estimado: P
- Evidência:
  - Vidas gastas (mortes + feridas) na Maré: cauteloso **28 → 29**, explorador 29 → 23, agressivo 26 → 36. A melhora do
    cauteloso, de 28 para 20, é só troca de coluna. A ferida "tira 1 vida do contador" (`GameScene.ts:2431-2441`,
    `hazardOutcome` `:60-62`).
  - No `deck`, o cauteloso fez **0 mortes e 7 feridas** na passada 0, e 1 morte com 6 feridas na r1. No Padrão (6 vidas,
    `progress.ts:460`), isso é "A FASE RECOMEÇA" antes de 20 s, sem nenhuma morte no mapa. No `poisonmarsh`, o agressivo fez
    2 mortes e 8 feridas. Na R4, eram 5 mortes.
  - O robô registra a posição de cada morte (`lista`), mas não a de cada ferida (`bot.cjs`, `feridas`). Por isso não dá para
    saber qual perigo do `deck` fere 7 vezes.
- Por quê: o jogador mede a dificuldade pelas vidas que restam no HUD, não pela causa. O aceite do R4-02 fechou um número que
  o jogador não vê.
- Proposta:
  - No `bot.cjs`, gravar `listaFeridas` [x, y, fonte] quando `s.wounds` sobe. A fonte (`coral`, `jelly` ou `cannon`) vem de um
    parâmetro novo em `hurtByHazard(p, fromX, src)`.
  - No PLANO §6, uma linha a mais: cauteloso, mundos 1–2, **vidas gastas ≤ 3** pela mediana.
  - Com a fonte em mãos, ajustar o `deck` no que mais fere. Aceite: `deck` com vidas gastas ≤ 3 na mediana do cauteloso.
  Dono sugerido: dinamica

### DIF5-02 — A Pradaria virou o pico do cauteloso: 4 das 6 falhas certas da meta são do mundo 2, duas na tela que ensina
- Lente: Fluxo (mundo 2 ensina) / Kishōtenketsu   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `tallgrass`, `windmill`, `stampede`, `gnollking` (Pradaria, mundo 2)   Custo estimado: P (dados)
- Evidência:
  - O cauteloso soma 26 mortes na Pradaria, mais que em qualquer outro mundo (Maré 20, Lagoa 25, Bosque 25). O GDD §7 pede ensino
    nos mundos 1–2.
  - `tallgrass`: **7 de 7** mortes por golpe em x 536–832 nas duas passadas, com 10–11% de progresso (R4: 1). O c0 é
    plano, tem a placa "algo se mexe" no tile 2 e **dois** `gnoll_stalker`, nos tiles 7 e 14 (`level.ts:1685`).
  - `windmill`: **7 de 7** mortes por golpe em x 1000–1171, no h1 (y 408), com 15–16% (R4: 0). O c0 ensina o vento e o planar
    (`level.ts:1733`). Quem sai do vento e pousa no h1 `[13, 7, 1]` encontra ali o `gnoll_hunter` do tile 19.
  - `stampede` 3/3 e `gnollking` 4/5 (ver DIF5-06).
  - As fases não mudaram desde a R4 (`git diff 0091dcb 13c8d8c -- src/game/level.ts`). O salto de 1 → 4 e de 0 → 4 é,
    em parte, a semente nova. Mesmo assim, as duas passadas dão > 2.
- Por quê: nas duas fases, a tela que ensina a regra nova (capim ou vento) já cobra combate contra o inimigo mais forte da
  fase. O jogador não sabe se morreu pela regra ou pelo inimigo.
- Proposta (`level.ts`):
  - `tallgrass` c0: tirar o `[14, 'gnoll_stalker']`. Fica um só na tela de ensino, e o c1 já tem três.
  - `windmill` c0: `[19, 'gnoll_hunter']` → `[19, 'gnoll']`. O caçador continua no c2 (`[10, 'gnoll_hunter']`).
  - Aceite: mediana do cauteloso ≤ 2 nas duas e Pradaria ≤ Lagoa.
  Dono sugerido: dinamica

### DIF5-03 — Recife c0: o tubarão ainda espera no pouso do 2º vão; 8 de 8 mortes do cauteloso no mesmo trecho
- Lente: Fluxo / Kishōtenketsu (uma regra por tela)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `reef` (9ª da Maré)   Custo estimado: P (dados)
- Evidência:
  - O cauteloso fez 4/4 mortes, **todas por golpe em x 888–1068**, com 14% nas duas passadas. Na R4 eram 2, e na mediana da
    R4-depois-v2, 3.
  - O c0 é `[[0,8,1],[9,5,1],[16,4,1]]`, e o `shark_coral` está no tile 19 (`level.ts:1509`). O pouso depois do 2º vão
    (tiles 14–15, x 896–1024) tem só 4 tiles, e o tubarão anda até ele. O comentário diz que o tubarão foi "para o fim do h1
    para o pouso não cair em cima dele", mas o fim do h1 fica a 3 tiles do pouso. É o mesmo "inimigo no pouso" que o R4-03
    tirou de `woods`, `mineentry` e `swampedge`, onde fechou.
  - O R4-04 limpou o c1. O explorador caiu de 5 para 2–3 mortes, e nenhum perfil morre na maré do c1.
- Por quê: a tela que ensina o coral (R3-09) volta a juntar duas regras, e quem para para defender perde.
- Proposta: tirar o `shark_coral` do c0, porque o c2 já tem um (`level.ts:1514`). Se a fase precisar dele, `[9, 5, 1]` →
  `[9, 6, 1]`, com o 2º vão de 1 tile. Aceite: mediana do cauteloso ≤ 2 e ≥ 20%.   Dono sugerido: dinamica

### DIF5-04 — Mudança de regra aprovada sem varredura: o R4-11 passou olhando 2 fases e quebrou a fase que ensina a picareta
- Lente: Playcentric (medir antes de aprovar) / GDD §7 ("nenhuma fase trava o explorador")   Camada MDA: dinâmica (processo)
- Gravidade: S2   Alcance: qualquer mudança em `Fighter.ts`, `abilities.ts` ou `GameScene.ts` que mude alcance ou vida   Custo estimado: P
- Evidência:
  - `VERIFICACAO.md:41`: o R4-11 foi aprovado com `check-reach` e robô só em `moss` e `cloudcastle`.
  - Na R5, `key5` deu 96/79/96% → **11/11/11%**, com 0 mortes e `travadoMax` 24/9/16. É a única linha de
    `robos/resumo.txt` em "POUCO PROGRESSO E PARADO", nos três perfis. O detalhe da fase está em LD5-01.
  - A meta do §6 que a R4 tinha cumprido, explorador com 0 fases travadas, voltou a falhar.
  - O `check-reach.cjs` não modela a picareta (FOR5-01 e qa-formas), então nem ele pegaria o problema.
- Por quê: uma regra global muda o alcance de todas as fases. Aprovar com amostra deixa passar a fase que dependia dela.
- Proposta:
  - Em `scripts/qualidade/coletar.cjs`, depois da passada, comparar a lista "parado ≥ 8 e < 15%" com a da rodada anterior e
    imprimir as **novas** no `resumo.txt`.
  - O verificador não aprova uma mudança de regra global se houver fase nova nessa lista.
  - Corrigir `key5` como em LD5-01. Aceite: lista nova vazia, e `key5` ≥ 90% no explorador.
  Dono sugerido: dinamica (ferramenta)

### DIF5-05 — Caranguejo: o beliscão ainda mata na hora, na 2ª fase do jogo, enquanto o coral e a água-viva já só ferem
- Lente: Fluxo / P2 (regra coerente)   Camada MDA: mecânica
- Gravidade: S3   Alcance: `crabs` (2ª da Maré) e as outras fases com `puzzle.crabs`   Custo estimado: P
- Evidência:
  - `src/game/puzzle.ts:776`: o beliscão chama `host.killPlayer`. O host do quebra-cabeça só tem `killPlayer`
    (`GameScene.ts:628` e `:640`). O `hurtPlayer` do R4-02 existe só no `SeaSystem` (`:654`).
  - O cauteloso fez 2 e 4 mortes `hazard` em x 796–1096 nas duas passadas. Hoje é a única morte por toque do mundo 1, fora a
    água. O SlotsScene promete "perigos do mar ferem" (`SlotsScene.ts:25-26`), e o caranguejo da praia é um perigo do mar
    para quem joga.
- Por quê: a mesma praia ensina duas regras opostas para o toque, e a que mata vem primeiro.
- Proposta: `PuzzleHost.hurtPlayer?(p, fromX)`, ligado como em `GameScene.ts:654`, e o beliscão chama `hurtPlayer ?? killPlayer`.
  Aceite: `sea-hurt.test` ganha o caso do caranguejo, e o `crabs` do cauteloso fica com 0 mortes `hazard`.   Dono sugerido: mecanica

### DIF5-06 — Fases de rei: o c0 é a cópia que o R4-03 não alcançou; o cauteloso morre de golpe nele nos 5 reis e não entra em nenhuma arena
- Lente: Fluxo ("pico só no rei")   Camada MDA: dinâmica
- Gravidade: S3 (complementa CH5-01, que trata do vão do c1)   Alcance: `sharkking`, `gnollking`, `gnomeking`, `goblinking`, `lizardking`   Custo estimado: P (dados)
- Evidência:
  - Os 5 reis têm o mesmo c0, `[[0,8,0],[10,10,0]]`, com dois inimigos nos tiles **14** e 18: `level.ts:1536`, `:1752`,
    `:2310`, `:2545`, `:2795`.
  - Mortes do cauteloso **por golpe no c0**: `gnollking` 4 + 5 em x 470–950 (as duas passadas), `goblinking` 4 em x
    752–952, `gnomeking` 4 em x 472–697, `lizardking` 3 em x 713–784, `sharkking` 3 + 1 em x 744–808.
  - O cauteloso entra na arena em **0 de 9** reis (`vidasNaArena: null`, progresso 14–21%), e o R4-06 não chega a valer para ele.
  - O R4-03 levou o inimigo do tile 15 para o 18 na cópia `[[0,9,0],[11,9,0]]` e zerou as mortes do cauteloso ali (`woods`,
    `mineentry`, `swampedge`, conferido em LD5).
- Por quê: o primeiro combate de cada fase de rei é dois contra um, logo depois do 1º vão, e é ali que vai a maior parte das
  vidas da antessala.
- Proposta: nos 5 c0, um inimigo por vez. O do tile 14 vai para o **17**, e o do 18 vai para o c2 (`[[0,20,0]]`, hoje vazio,
  antes do portão), no tile 10. Junto com a proposta do CH5-01 para o c1. Aceite: cauteloso entrando em ≥ 2 arenas na
  mediana, e ≤ 2 mortes em x < 1280 nos 5 reis.   Dono sugerido: dinamica

### DIF5-07 — O fim da curva desce: Céu e Reino matam menos que qualquer mundo, e o GDD pede "domínio"
- Lente: Fluxo (desafio cresce com a habilidade)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Céu de Brasa e Reino das Asas   Custo estimado: P (dados)
- Evidência:
  - Mortes + feridas do explorador: Bosque 31, Maré 23, Pradaria 21 … Céu **13**, Reino **14**. O cauteloso tem Reino 11 e Céu 13.
  - Das mortes do Reino, 8 de 8 (agressivo), 3 de 6 (cauteloso) e 8 de 9 (explorador) são das duas fases-portão,
    `wingcastle` e `wingguard`, que são a parede do `clearToAdvance` (DIF4-07, LD5-03).
  - As fases solo comuns do Reino dão quase nada: `wingsgate` 0/2/0, `wingkey` 0/0/0, `wingwinds` **0/0/0** (93/39/72%) e
    `winggun` 0/1/1. No Céu, `winds` dá 0/0/0.
  - As 5 fases de voo marcam 0 mortes e 1–2 "feridas" iguais nos três perfis (DIF5-08).
- Por quê: GDD §7, "Reino das Asas e Santuário: domínio". Hoje o fim da campanha só cobra muro de inimigos nos portões. O resto
  é mais fácil que o mundo 1, e o jogador que chegou ali fica sem desafio.
- Proposta (`level.ts`):
  - `wingwinds` c2 `[[18, 'wing']]` → `[[12, 'wing_fast'], [18, 'wing_elite']]` (`:3105`).
  - `wingsgate` c2 `[[12, 'wing']]` → `[[12, 'wing_elite']]` (`:3014`).
  - É pouco de propósito: a medida diz se basta. Aceite: explorador com ≥ 1 morte mediana em `wingwinds` e `wingsgate`, e
    Reino sem portões ≥ Céu sem portões.
  Dono sugerido: dinamica

### DIF5-08 — Medida: duas passadas ainda variam ±4, o voo põe mortes na coluna de feridas e o rei perde mortes no portão
- Lente: Playcentric (medida confiável)   Camada MDA: dinâmica (ferramenta)
- Gravidade: S3   Alcance: todos os aceites por mortes, as 5 fases de voo e as 10 de rei   Custo estimado: P
- Evidência:
  - Variação com a mesma fase entre a passada 0 e a r1: `sharkking` agressivo 4/0 e explorador 4/0, `road` agressivo 1/4,
    `caravan` agressivo 1/4, `chase` explorador 2/5, `volcano` agressivo 0/4, `crabs` cauteloso 2/4. Sem a 3ª, metade das metas
    fica sem decisão.
  - No voo, `bot.cjs` faz `feridas = vidasPerdidas − lista.length` quando `wounds` não sobe. A morte do voo não entra no mapa,
    então vira "ferida": `stormflight` 2/2/2, `skyroute` 1/1/1, `flight` 1/1/1. O progresso continua sendo o relógio,
    38–47% iguais nos três perfis (DIF4-10 aberto).
  - Em 7 execuções, `mortes > vidasPerdidas`: `princes` agressivo 4/3, `sharkking` cauteloso 3/2, `gnollking` cauteloso
    4/3, `goblinking` cauteloso 4/3, `gnomeking` explorador 4/3, `treasury` explorador 5/4, `cocoons` explorador 2/1. Quase todas
    são de rei, onde o portão zera `deaths` (`GameScene.ts:4129-4137`) entre duas leituras do robô.
- Por quê: uma meta que não se decide aprova ou devolve por sorte, e um voo sem medida deixa metade do Reino fora da curva.
- Proposta:
  - Terminar r2 e gerar a `mediana.txt` antes do aceite (já previsto).
  - No `bot.cjs`, `vidasPerdidas` passa a ser `g.livesUsed` lido no fim, mais o que zerou no portão (somar quando `arena` vira
    true). As fases `shmup` ganham a coluna `vooVidas`, fora de `feridas`.
  - Voo até `ended` ou 60 s (DIF4-10).
  Dono sugerido: dinamica (ferramenta)

### DIF5-09 — "A fase recomeça" ainda volta ao cenário 0, e quem gasta as vidas na antessala do rei refaz tudo (DIF4-09 aberto)
- Lente: Fluxo (punição do tamanho do erro)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: fases de 5–8 cenários e as 10 de rei, no Fácil e no Padrão   Custo estimado: M
- Evidência: `restartMatch()` (`GameScene.ts:1233-1241`) ainda reinicia a cena sem `resume`. O R4-06 (`:4128-4137`) devolve as
  vidas só a quem chega ao portão. O cauteloso não chega em nenhum rei (DIF5-06), e as mortes ficam todas antes de x 2560
  (CH5-01). Quem perde as 6 vidas no c1 do `gnollking` volta ao c0 com os dois inimigos de novo.
- Proposta: a do DIF3-05. No Fácil e no Padrão, "A FASE RECOMEÇA" volta ao último `checkpointX` de cenário, com as vidas cheias.
  O Difícil continua do começo.   Dono sugerido: dinamica

### DIF5-10 — Fácil e Padrão ainda só diferem em vidas; o R4-02 separou só o Difícil (DIF4-08 em parte)
- Lente: Fluxo (desafio ajustável) / PENS   Camada MDA: mecânica
- Gravidade: S3   Alcance: modo história   Custo estimado: P
- Evidência: `Fighter.ts:49` `PARRY_MS = 170` nas três dificuldades (`sensacao.json` `contra_janela_ms: 170`). Na história,
  `getDifficulty()` só aparece em `GameScene.ts:654` (o mar fere, menos no Difícil), em `:4129` (as vidas do portão) e em
  `progress.ts:460` (10/6/3). Os botões agora dizem a verdade (`SlotsScene.ts:25-27`), mas Fácil e Padrão pedem a mesma
  habilidade. O coop já varia o contra (14/10/8 f).
- Proposta: janela do contra em 200/170/150 ms por dificuldade (DIF3-04). O botão do Fácil fica "10 vidas · contra mais fácil
  · o mar fere".   Dono sugerido: mecanica

### DIF5-11 — Caverna Escura c1: a aranha saltadora continua no pouso, e ninguém passa de 28% (DIF4-06 aberto)
- Lente: Fluxo   Camada MDA: dinâmica
- Gravidade: S4   Alcance: `darkcave` (Teias)   Custo estimado: P (dados)
- Evidência: R5 28/**6**/26%, mortes 0/3/2 (R4: 25/25/25%). `level.ts:1816` ainda tem `[10, 'spider_jumper']` no pouso do
  h1 `[8, 4, 1]`. O aceite do DIF4-06 (> 30% nos três) não fecha.
- Proposta: `[10, 'spider_jumper']` → `[17, 'spider_jumper']`, a mesma do DIF4-06.   Dono sugerido: dinamica

---

## O que está bom (não estragar)

1. **O R4-02 funcionou onde podia.** Nas fases do mar não há mais morte por coral, bala ou água-viva. O explorador fez a Maré
   com 23 vidas, contra 29 na R4, e deixou de ser o mundo que mais mata. O botão diz exatamente o que o modo faz.
2. **R4-03 e R4-05 fecharam na medida.**
   - `woods`, `mineentry` e `swampedge` ficaram sem morte de água no 1º vão.
   - No `boneyard`, o cauteloso foi de 9% e 5 mortes para 25–30% e 1–2 mortes, nas duas passadas.
   - No `nest`, o cauteloso foi de 14% para 44%.
3. **O robô com semente mede de verdade.** `lista` com [x, y, causa], `hazard` separado de `hit`, feridas em coluna própria e as
   fases de rei jogadas na história. Os achados acima foram lidos direto do relatório, sem adivinhar no código.
4. **As fases de respiro seguem no lugar**: `farm`, `key1`, `key3`, `eggs`, `goldvein`, `skykey`, `wingkey` e `winds` dão
   ~95% com 0 mortes entre as fases pesadas. Fora o `key5`, o ritmo de tensão e alívio do mundo está bom.
5. **0 erros de página em 384 execuções**, e a picareta limitada devolveu aos robôs o caminho previsto em `anvil`, `mushrooms` e
   `floodgates` (escada, cogumelo, alavanca), em vez do atalho de parede.
