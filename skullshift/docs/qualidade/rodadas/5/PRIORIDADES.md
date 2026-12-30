# Rodada 5 — Prioridades (qa-coordenador)

Fontes: os 16 arquivos de `rodadas/5/achados/` (≈180 achados) e a coleta `validacao/qualidade/rodada-5/` (132 fases, 3 robôs,
3 rodadas com semente nas fases do conjunto do R4-12, `robos/mediana.txt` pronto, 0 erros de página, só o 404 já conhecido em
`erros.txt`). Prioridade = gravidade × alcance ÷ custo. Muitos testadores leram antes de a `mediana.txt` existir. Onde o número
deles e a mediana divergem, vale a mediana (citada abaixo como "med").

Esta rodada tem duas restrições:
- **Voo e música estão com outra sessão do Claude.** Os achados deles vão para a §4, com gravidade e proposta. Nenhum item desta
  rodada mexe nos arquivos dessa sessão.
- **O coop tem dono próprio** (`coop`, v1.3). Os achados dele vão para o backlog. A exceção é o C1 do casulo, pequeno (R5-11).

**Conferido no código** (HEAD `13c8d8c`, árvore limpa em `src/`):
- `Fighter.ts:705-727` (`updateClimb`). O `climbArmed` só volta a valer no chão (`:705`). Depois do pulo da posição presa (`:717-722`),
  a caveira gruda de novo com o `climbFromY` antigo e aceita outro PULAR. O `climbFromY` é a altura dos pés no 1º toque (`:709-712`),
  então cravar no alto do pulo duplo (≈ 199 px) dá 199 + 128 = 327 px. Isso passa o paredão de 5 blocos do `moss` (`level.ts:2282`,
  320 px) e a muralha de 4 blocos do `cloudcastle` (`:2938`) (FOR5-01).
- `level.ts:960-965` (`key5`). O c0 é `[[0,6,0],[6,3,5],[9,11,0]]`, com a chave em `[0,7,5]`, sem escada no c0 e sem degrau. A torre
  tem 5 blocos (320 px). No c1, o pilar `[11,1,5]` fica entre `[8,3,0]` e `[12,8,0]`, com presente em cima `[1,11,5]`. Os robôs da R5
  dão 11/11/11%, com `travadoMax` 24/9/16. Com o FOR5-01 corrigido, a fase fica impossível (LD5-01).
- `level.ts:1536`, `:1752`, `:2310`, `:2545` e `:2795`. Os 5 reis têm o mesmo c0 `[[0,8,0],[10,10,0]]`, com inimigos nos tiles 14 e
  18. O c1 de `gnollking`, `gnomeking`, `goblinking` e `lizardking` é `[[0,6,0],[8,6,1],[16,4,0]]` (vão de 2 tiles e +1). O do `sharkking`
  é `[[0,5,0],[7,6,1],[15,5,0]]`. O c2 é `[[0,20,0]]`, sem inimigo (CH5-01, DIF5-06). Med do cauteloso: `gnollking` 4, `gnomeking` 4,
  `goblinking` 4, `lizardking` 3, `sharkking` 2, quase tudo `hit`. Ele não entra em nenhuma arena.
- `level.ts:1685` (`tallgrass` c0: `[7,'gnoll_stalker']` e `[14,'gnoll_stalker']`) e `:1733` (`windmill` c0: `[19,'gnoll_hunter']`).
  Med do cauteloso: 4/4 nas duas, com 10% e 15% (DIF5-02).
- `puzzle.ts:776`. O beliscão do caranguejo chama `host.killPlayer`, e o `PuzzleHost` (`:90-103`) não tem `hurtPlayer`. O host do
  `GameScene` fica em `:628`, e o do mar já liga o `hurtPlayer` em `:654` (DIF5-05). Med do cauteloso em `crabs`: 3 mortes `hazard`.
- `upgrades.ts:50-54`. A `candle` tem `after: 1`. O `upgrades.test.ts:46` espera a onda 0 = `cloak, goldtooth, magnet` (PR5-02).
- `coopscene.ts:695-704`. O `splitAhead` só devolve quem está na frente se ele estiver numa forma. As falas `coop.ts:95-96` estão em
  `arrive` (C1 do enredo).
- `ShopScene.ts:333-357`. O `select` não muda o COMPRAR para carta trancada, e o cursor abre no índice 0 (VIS-24).

**Juntados:**
- LD5-01 + FOR5-01 + DIF5-04 viram um bloco só (R5-01 a R5-03), que vai **primeiro**.
- CH5-01 + DIF5-06 viram o R5-04 (c0 e c1 dos 5 reis).
- DIF5-01 + DIF5-08 (parte de `vidasPerdidas`) viram o R5-09.
- PR5-02 vira o R5-10. O PR5-01 vai para o backlog.
- C1 (enredo) + N17 (parte do casulo) viram o R5-11.
- LD5-03 é o mesmo DIF4-07/LD4-03 de antes.
- VIS-24 vira o R5-12.
- C18 (combate) e AU5-03 (áudio) têm a mesma raiz no voo: o bipe `select`. Vão juntos na §4.

**Descartados nesta rodada:**
- Nenhum por falta de evidência.
- O DIF5-03 (reef c0) e o LD5-06 (boneyard) esperam a mediana desta rodada, porque mexer no mesmo mundo junto com o R5-08 confunde a
  medida. Vão para o backlog.

## 0. Regras que valem

- **Arquivos da sessão do voo e da música:** `src/game/flight/*`, `src/game/shmup.ts`, `src/game/score.ts`, `src/game/themes/*`,
  `src/game/music.ts` e `docs/musica/`. Ninguém da qualidade abre esses arquivos para editar nesta rodada.
  - No `GameScene.ts`, quem mexer não toca nos blocos do voo (`this.shmup`, as falas de voo do `updateBeats`).
  - Se um item precisar desses arquivos, ele para e vai para a §4.
- **Coop:** só o R5-11 toca o coop, nas linhas ditas. Os outros achados do coop ficam no backlog `coop`. `coop.test.ts`,
  `coopscene.test.ts`, `coophooks.test.ts`, `sea-det.test.ts` e `src/net/coopnet.test.ts` continuam verdes. Só o R5-11 pode
  **acrescentar** casos ao `coopscene.test.ts`, sem mudar as expectativas que já existem.
- **Solo muda, Versus não.** A regra nova do R5-08 vale só com `mode === 'story'`, como o R4-02. O R5-01 vale em todo modo (a picareta
  só existe na história), e no coop a picareta já sai (`coopscene.ts:118`).
- **Fases que o robô mostrou como de propósito** não mudam:
  - as bônus de chave e porta (`obsidianvault`, `goldpocket`, `cloudnest`);
  - as fases de descanso (`key1`, `key3`, `farm`, `eggs`, `anvil`, `goldvein`, `skykey`, `wingkey`, `hollowtree`, `sheeppen`,
    `cocoonhall`, `featherspire`);
  - as paradas novas da R5, que são o caminho previsto depois do R4-11: `anvil` (escada), `mushrooms` (cogumelo), `floodgates` c1
    (alavanca).
  - O `key5` **não** está nessa lista: é defeito (S1).
- **Mudança de regra global não passa sem varredura** (lição do R4-11, DIF5-04). Se um item mexe em alcance ou vida em `Fighter.ts`,
  `abilities.ts` ou `GameScene.ts`, o verificador roda os 3 robôs nas 128 fases solo. Ele só aprova se a lista "fase nova parada" do
  R5-03 vier vazia.
- **Textos:** texto novo em PT-BR (e EN) vai para `rodadas/5/i18n-qa-<dono>.json`. O `scripts/i18n/retext.py` roda numa passada só,
  pelo qa-verificador, no fim.
- **GDD mantido.** Os itens seguem P1 ("a forma certa abre o caminho"), P2 e §7 ("nenhuma fase trava o explorador", "pico no rei").
  Nenhum item muda os pilares.
- **Ordem:** R5-01 + R5-02 + R5-03 primeiro e juntos. O aceite do `key5` é medido **com** a picareta já corrigida. Os aceites por
  mediana usam o conjunto do R4-12, que o R5-03 amplia.

## 1. Mudanças desta rodada (12)

| ID | Título | Achados de origem | Grav. | Dono | Arquivos (exatos) | Critério de aceite |
|---|---|---|---|---|---|---|
| R5-01 | Picareta: 2 blocos acima do chão de onde saiu, sem regrudar depois do pulo | FOR5-01 (FOR4-03) | S2 | qa-mecanica | `src/game/Fighter.ts` (`updateClimb` `:699-740`, mais um campo `climbGroundFeet` gravado com `grounded`), `src/test/hitbox.test.ts` (casos novos junto de `:101-124`) | **(1)** Sem `def.climb`, o limite da subida é `min(climbFromY, climbGroundFeet) − 2 × TILE − 12 px`. O `climbGroundFeet` são os pés no último chão pisado. Os 12 px servem para passar a borda de um degrau de 2 blocos. Cravar no alto do pulo duplo não rende mais. **(2)** Depois do pulo da posição presa, `climbSpent = true`. Com `climbSpent` e sem `def.climb`, não gruda de novo até pisar no chão, e o chão zera a flag. A aranha (`def.climb`) não muda. **Testes:** (a) presa, PULAR a cada 0,3 s segurando a direção por 3 s numa parede de 6 tiles: os pés sobem ≤ 2 blocos + 1 pulo (≤ 128 + 12 + 48 px) acima do chão; (b) cravando a 199 px do chão numa parede de 4 blocos: não chega ao topo (256); (c) degrau de 2 blocos saindo do chão: passa a borda e pisa em cima; (d) com a aranha, chega ao topo de 6. Os casos de hoje (`:101-124`) continuam verdes. **Robôs:** `moss` e `cloudcastle` sem forma não passam do paredão em nenhum perfil. A varredura das 128 fases (R5-03) dá a lista "nova parada" vazia, a não ser o `key5` antes do R5-02. |
| R5-02 | Torre do Escalador (`key5`) em degraus de 2, e teste que proíbe subida > 2 em fase de chave | LD5-01 | **S1** | qa-dinamica | `src/game/level.ts` (`key5`, `:953-972`), **novo** `src/test/climb-reach.test.ts` | **c0:** `segments [[0,5,0],[5,2,2],[7,3,4],[10,10,0]]`, chave `[0,8,4]`, presente `[0,8,5]` → `[0,6,3]`. A tábua `[13,2,3]` fica. Placa: "PICARETA: pule na\nparede e suba\n2 blocos." A intro diz "...encoste na parede e suba 2 blocos de cada vez." **c1:** pilar `[11,1,5]` → `[11,1,2]`, presente `[1,11,5]` → `[1,11,2]`. A escada `[1,1,0,3]` fica. **Teste:** em toda fase com `puzzle.key` e sem `field.mushrooms`, `swim` ou nado, nenhuma subida entre segmentos vizinhos de um cenário passa de 2 blocos sem escada (`puzzle.ladders`) ou tábua (`floats`) intermediária a ≤ 2 blocos do chão e ≤ 3 tiles da parede. O teste também precisa achar uma torre de 5 num caso falso. Se o teste pegar outra fase de chave, ela entra numa lista de exceção comentada só se o robô a passar com ≥ 90% (com o motivo). Se não passar, é achado novo para o relatório. **Robôs (med de 3, com o R5-01 já ligado):** `key5` agressivo e explorador ≥ 90%, cauteloso ≥ 70%, 0 mortes. `travadoMax` < 8 nos três. |
| R5-03 | Robôs avisam fase **nova** parada e medem as fases da picareta | DIF5-04 | S2 | qa-dinamica (ferramenta) | `scripts/qualidade/coletar.cjs` (conjunto das repetições `:178-188` e o `resumo.txt` `:238`) | Flag nova `--anterior validacao/qualidade/rodada-N`. Depois da passada, a lista "pouco progresso (< 15%) e parado (≥ 8)" é comparada com a do `resumo.txt` anterior, e as **novas** saem no topo do `resumo.txt` como `FASES NOVAS PARADAS: …` (ou `nenhuma`). Fases que caíram ≥ 40 pontos de progresso num perfil também saem ali, como `QUEDA GRANDE: fase perfil antes→agora`. O conjunto das 3 repetições ganha `key1`–`key5`, `moss`, `cloudcastle`, `floodgates` e `mushrooms`. Prova: rodar com `--anterior rodada-4` sobre a coleta da R5 lista o `key5` (e as quedas de `anvil`, `mushrooms` e `floodgates`, que a §0 marca como de propósito). |
| R5-04 | Fases de rei: um inimigo por vez no c0 e vão de 1 tile no c1 | CH5-01, DIF5-06 | S2 (§7) | qa-dinamica | `src/game/level.ts` (`sharkking` `:1536-1538`, `gnollking` `:1752-1754`, `gnomeking` `:2310-2312`, `goblinking` `:2545-2547`, `lizardking` `:2795-2797`) | **c0** dos 5: o inimigo do tile 14 vai para o **17**, e o do 18 vai para o c2 (`[[0,20,0]]`), no tile 10. **c1:** `[8,6,1]` → `[7,7,1]` em `gnollking`, `gnomeking`, `goblinking` e `lizardking`, e `[7,6,1]` → `[6,7,1]` em `sharkking`. A arena, o portão e o R4-06 não mudam. **Med de 3:** cauteloso entra em ≥ 2 arenas (`vidasNaArena` não vazio) e faz ≤ 2 mortes em x < 1280 em cada rei. Explorador sem trecho de 320 px com med ≥ 3 em x 1600–1920. |
| R5-05 | Pradaria: a tela que ensina a regra não cobra o inimigo mais forte | DIF5-02 | S2 | qa-dinamica | `src/game/level.ts` (`tallgrass` c0 `:1685`, `windmill` c0 `:1733`) | No `tallgrass` c0, sai o `[14,'gnoll_stalker']` e fica o do 7. No `windmill` c0, `[19,'gnoll_hunter']` → `[19,'gnoll']`. Placas e geometria iguais. **Med do cauteloso:** ≤ 2 mortes nas duas, e Pradaria (soma das med) ≤ Lagoa. |
| R5-06 | Copas do Bosque (`treetops`): 1ª tela com placa e 1º pulo menor | LD5-04 (LD4-11) | S2 | qa-dinamica | `src/game/level.ts` (`treetops` c0, `:2203`) | `sign: [2, 'De copa em copa:\nsem correr!']`. A tábua `[5,3,2]` → `[6,3,1]` e a do meio `[9,3,3]` → `[9,3,2]`. A terceira fica, com o vão de 1 tile no 12. O c1–c4 não muda. **Med de 3** (a fase entra no conjunto do R5-03 nesta coleta): cauteloso e agressivo ≤ 2 mortes em x < 1280. Explorador ≥ 44% (o de hoje). |
| R5-07 | Arenas "limpe a área": um inimigo no c0 e placa que diz que o portão abre | LD5-03 (LD4-03, DIF4-07) | S2 | qa-dinamica | `src/game/level.ts` (c0 de `treasury` `:2524`, `lizardvillage` `:2780`, `cloudcastle` `:2932`, `wingcastle` `:3041`, `gnomevillage` `:2295`) | No c0 das cinco, sai o 2º inimigo (tile 16; 17 no `gnomevillage`). O c1 não muda. Nas que não têm placa no c0, entra `sign: [4, 'Derrote todos:\no portão abre.']`. No `cloudcastle`, a placa vai no c0 só se a atual não estiver nele. **Med de 3:** nenhuma das cinco com > 2 mortes em x 1200–1300, e progresso ≥ 25% no agressivo. |
| R5-08 | O beliscão do caranguejo fere em vez de matar (Fácil e Padrão, história) | DIF5-05 | S3 (coerência do R4-02) | qa-mecanica | `src/game/puzzle.ts` (`PuzzleHost` `:90-103`, `:776`), `src/scenes/GameScene.ts` (host do quebra-cabeça `:628`, como em `:654`), `src/test/sea-hurt.test.ts` | `PuzzleHost.hurtPlayer?(p, fromX)`. O beliscão chama `hurtPlayer?.(q, sp.x) ?? killPlayer?.(q)`. O `GameScene` só liga com `mode === 'story' && getDifficulty() !== 'hard'`, pelo `hurtByHazard` (`:2435`). No coop e no Versus, nada muda. **Teste:** com `hurtPlayer`, o caranguejo chama só ele; sem `hurtPlayer`, chama `killPlayer`. **Med do cauteloso:** `crabs` com 0 mortes `hazard`. |
| R5-09 | Robô grava onde fere, e a meta conta vidas gastas | DIF5-01, DIF5-08 (parte) | S2 (medida) | qa-dinamica (ferramenta) | `scripts/bots/bot.cjs`, `scripts/qualidade/coletar.cjs` (só a coluna da `mediana.txt`), `docs/qualidade/PLANO.md` (§6, uma linha) | **(1)** No `bot.cjs`, `listaFeridas: [x, y]` a cada subida de `wounds`. **(2)** `vidasPerdidas` soma o que o portão do rei zerou (some quando `arena` vira true). Assim, nenhuma execução fica com `mortes > vidasPerdidas`. **(3)** A `mediana.txt` ganha `vidas(med)` (mortes + feridas). **(4)** PLANO §6 ganha a linha "Cauteloso, mundos 1–2: vidas gastas (mortes + feridas) ≤ 3 por fase, pela mediana". O ajuste do `deck` (med de feridas 6) fica para a R6, com o mapa de feridas em mãos. Prova: 3 fases repetidas dão `listaFeridas` no relatório, e `deck` cauteloso mostra os pontos. |
| R5-10 | Vela Extra na primeira onda do Empório, Dente de Ouro depois do 1º rei | PR5-02 | S3 (alcance: todo iniciante) | qa-dinamica | `src/game/upgrades.ts` (`candle` `:54`, `goldtooth` `:85-93`), `src/game/upgrades.test.ts` (`:46`, `:50`, `:61-65`) | `candle` sem `after`, e `goldtooth` com `after: 1`. Teste: com 0 reis, abertos = `candle, cloak, magnet`; com 1 rei, os 5 de hoje. Quem já comprou não perde nada. |
| R5-11 | Coop 3, casulo: a fala sai quando os dois se separam, sem prometer um casulo que não existe | C1 (enredo), N17 (casulo) | S2 | qa-mecanica (gatilho) e qa-roteiro (texto e tipo) | qa-mecanica: `src/game/coopscene.ts` (`splitAhead` `:695-704` e `updateBeats` `:706-730`), `src/game/coopscene.test.ts` (só casos novos). qa-roteiro: `src/data/coop.ts` (tipo `:48`, comentário `:39-45`, falas `:95-96`) | **Gatilho novo `'apart'`:** é o `'split'` sem exigir forma. Os dois vivos, a `COOP_SPLIT_PX` ou mais, e o falante é lido na hora (`'x'` = quem está na frente, `'f'` = quem ficou). O `'split'` de hoje não muda. **Texto (roteiro):** `[2, 'f', 'Fiquei pra trás! Vai na frente, eu...', 'apart']` e `[2, 'x', 'Cala a boca que eu tô voltando. Aqui ninguém fica pra trás.', 'apart']`, ou outra redação que sirva **aos dois**. A palavra "casulo" sai, e o "goblin volta" fica no reanimar (`coop.ts:243`). **Teste:** em `coop_3` c2, na chegada nenhuma das duas sai. Separados sem forma, sai a do `'f'` pela boca de quem ficou. Sem separação até sair do cenário, as duas são descartadas. Os testes de `:527` e `:564` ficam verdes sem mudança. O texto por personagem (`{pico, bolota}`) e o casulo de verdade ficam no backlog `coop`. |
| R5-12 | Empório: o cursor abre numa carta à venda, e a trancada não oferece COMPRAR | VIS-24 | S3 | qa-estetica | `src/scenes/ShopScene.ts` (`select` `:333-357`, `buy` `:361-370`, cursor inicial `:316`) | O cursor inicial vai para a 1ª carta não trancada e não comprada (ou a 0, se todas estiverem). Com `wait > 0`, o botão fica cinza `0x9a8f80` e diz `tr('TRANCADO')`, e a descrição termina em "Chega depois de N reis". O cadeado vai para `iy − 30`, e a metade de baixo do ícone fica à vista. Em pé, a carta escolhida cresce 1,04, e não 1,08. **Capturas** `shop_paisagem` e `shop_retrato` com 0 reis: o cursor numa carta comprável, e nenhuma carta escolhida por cima da vizinha. |

## 2. Divisão por dono (um arquivo, um dono)

| Dono | Itens | Arquivos |
|---|---|---|
| `qa-mecanica` | R5-01, R5-08, R5-11 (gatilho) | `src/game/Fighter.ts`, `src/test/hitbox.test.ts`, `src/game/puzzle.ts`, `src/scenes/GameScene.ts` (só o host do quebra-cabeça, `:628`), `src/test/sea-hurt.test.ts`, `src/game/coopscene.ts`, `src/game/coopscene.test.ts`, `rodadas/5/i18n-qa-mecanica.json` |
| `qa-dinamica` | R5-02, R5-03, R5-04, R5-05, R5-06, R5-07, R5-09, R5-10 | `src/game/level.ts`, **novo** `src/test/climb-reach.test.ts`, `scripts/qualidade/coletar.cjs`, `scripts/bots/bot.cjs`, `docs/qualidade/PLANO.md`, `src/game/upgrades.ts`, `src/game/upgrades.test.ts`, `rodadas/5/i18n-qa-dinamica.json` |
| `qa-estetica` | R5-12 | `src/scenes/ShopScene.ts`, `rodadas/5/i18n-qa-estetica.json` |
| `qa-roteiro` | R5-11 (texto e tipo) | `src/data/coop.ts`, `rodadas/5/i18n-qa-roteiro.json` |
| `qa-verificador` | aceites, a varredura das 128 fases com `--anterior rodada-5` depois do R5-01, capturas do Empório e o `retext.py` | só leitura e as medidas |

**Ordem dentro da rodada:**
1. O qa-mecanica faz o R5-01, e o qa-dinamica faz o R5-02 e o R5-03, ao mesmo tempo.
2. O verificador mede o `key5`, o `moss` e o `cloudcastle` com os dois juntos, e depois faz a varredura completa.
3. Os outros itens não dependem desse bloco e podem andar em paralelo.

## 3. Backlog (para depois)

**Solo e geral**
- S2 — PR5-01: o Empório acaba no 3º rei, e falta a metade de trás da tabela (Bolso Fundo, Vela Extra II, Chapéu da Ovelha,
  "Freguês da Ovelha"). Custo M. É o próximo item de economia, junto com o PR5-04.
- S2 — FOR5-03 (FOR4-04): abelha com `fly`, alcance 72 e `from` 4. O `fly` tira o pulo duplo (`Fighter.ts:557`), e isso muda o Versus.
  Pede uma flag no `Fighter` para valer só na história (como o `noDash`). Custo M. 3ª rodada aberto: entra na R6.
- S2 — FOR5-02 (FOR4-01): oito formas sem obstáculo próprio. Primeiro as cinco que só pedem dados (goblin, tubarão, abelha, tocha,
  diabrete). Custo M.
- S2 — LD5-02 (LD4-02): 38 fases com cenário copiado, mais o teste de cópia com teto. Custo G (P por família).
- S2 — A11Y5-01 (A11Y4-01): rede de segurança e escudo de osso. Custo M.
- S2 — AU5-01: barramento dos efeitos (passa-baixa e compressor). Custo M. Combinar com a sessão da música antes, porque mexe na mixagem.
- S2 — TEC-02: folhas de 5120 e 4608 px. Fica para a próxima rodada de arte.
- S3 — **Picareta × pulo duplo:** com o R5-01, a picareta vence 2 blocos, e o pulo duplo (≈ 199 px) quase também. O papel próprio da
  picareta (ex.: subir 3 blocos a partir do chão, com os paredões da aranha em ≥ 4) é decisão de design para a R6, depois da varredura.
- S3 — DIF5-03 (reef c0, tubarão no pouso; med do cauteloso 4), LD5-06 (rocha do `boneyard`), LD5-05 (`floodgates` c0, med do agressivo 7),
  LD5-07 (`chase`), LD5-08 (corrida e tiro sem placa; `gun1`), LD5-09 (segredos), LD5-11 e DIF5-11 (aranhas de `cave` e `darkcave`).
- S3 — DIF5-07 (Reino e Céu fáceis demais fora dos portões), DIF5-09 (recomeço no checkpoint), DIF5-10 (contra por dificuldade).
  O `deck` (feridas med 6) fica para depois do R5-09.
- S3 — CH5-02 a CH5-09 e CH5-12 (luta dos reis sem medida, régua de alturas, corais do Tubarão, avisos de salto, investidas sem dica,
  Aranha-Rainha). O CH5-03 e o CH5-04 tocam a música: ficam para depois da sessão da música.
- S3 — C17, C10, C16, C7, C6. S4 — C12, C8. (Combate.)
- S3 — SEN5-01 a SEN5-03, SEN5-06, SEN5-08 e SEN5-09. S4 — SEN5-11. (Sensação.)
- S3 — AU-03, AU-04, AU-05, AU5-04, AU-07 + AU2-09. S4 — AU-11 + AU-10. (Áudio fora do voo.)
- S3 — FOR5-05 a FOR5-09. S4 — FOR5-11 (toca a música: depois da sessão da música).
- S3 — PR5-03, PR5-04, PR5-06 a PR5-09. S4 — PR5-11, PR5-12.
- S3 — QI5-02, QI5-05, QI5-06, QI5-09, QI5-10. S4 — QI5-12. Os QI5-03 e QI5-04 são do voo (§4). O QI5-11 entra no AU-11.
- S3 — A11Y5-02 a A11Y5-04 e A11Y5-07 (parte do solo). S4 — A11Y5-10, A11Y5-11. O A11Y5-08 é do voo (§4).
- S3 — VIS-05, VIS-04, VIS-21, VIS-25. S4 — VIS-10, VIS-12.
- S3 — VOO-04, VOO-05, VOO-13, VOO-18 e VOO-22. S4 — VOO-07, VOO-23, VOO-24. (Voo, também na §4 para a outra sessão.)
- S3 — E15 a E18, E10, N24, N21, N14 + N4, N8, N15, N2 + N7, N3 + N25. Do voo: V1 (S3), V2 (S4), V3 (S4). S4 — E11 a E14, N22. (Roteiro.)
- S3 — TEC-03, TEC-04. S4 — TEC-06, TEC-08.

**Dono `coop`** (v1.3)
- S2 — AU4-01: no troll, "APAROU!" e "DEFENDEU" tocam o mesmo estalo.
- S3 — o resto do C1 (texto por personagem `{pico, bolota}` e o casulo de verdade com `coop_cocoon_bolota`), N17 (`coop.ts:69-70`,
  `:94` para `'pass'`), N18, N19, C3, CH5-10, CH5-11, LD5-10, PR5-05, SEN5-07, SEN5-10, A11Y5-02 (troll a 15 Hz), A11Y5-03 (parte do coop),
  A11Y5-05, A11Y5-06, QI5-07, QI5-08, C15, AU4-02 + AU4-03, TEC-11, SOC-20.
- S4 — C4 (enredo), N16 + N20, C4b (combate), FOR5-10, PR5-10, SEN5-12, VIS-28, TEC-12, TEC-15.

**Multiplayer e menu** (dono do `MenuScene.ts`, `LoadoutScene.ts` e `src/net/*`)
- S3 — SOC-18 + QI5-01 (menu de modos e o texto errado do COOP), SOC-12, SOC-02, SOC-13, SOC-14, SOC-11, SOC-09, SOC-08, VIS-25.
- S4 — SOC-16, A11Y5-09, TEC-13.

## 4. Para a sessão do voo e da música

Nenhum destes vai para os melhoradores da qualidade nesta rodada. Estão em ordem de prioridade. As propostas são as dos testadores,
conferidas só na leitura.

| Achado | Grav. | O que é | Proposta |
|---|---|---|---|
| VOO-19 | **S2** | Na rota do morcego, quem fica parado atirando vence o voo e os dois reis (o leque e o escudo cobrem tudo). | (1) Fechar o leque para `vy` ±70. (2) Fora do `plane`, atirador com leque `[-0,18, 0, 0,18]` também no morcego. (3) `SHIELD_MS` de 12 000 para 20 000 durante o chefe. Teste: parado no morcego, ≥ 3 toques em `skyroute` e ≥ 5 em `flight`. |
| FOR5-04 | S3 | A montaria da abelha perde em tudo para a do morcego, e a escolha do acordo não avisa o custo (`flight/mount.ts:56-59`, `princes.ts:133`). | Dar à abelha um poder próprio (o ferrão atravessa, `shmup.ts:348-349`, ou um "enxame" a cada 8 s). A escolha ganha uma linha: "ACEITAR: o morcego (tiro triplo, escudo)" / "RECUSAR: a abelha (ferrão; o caminho mais duro)". Junto: VOO-22 (esquadrão com 75% na abelha). |
| VOO-20 | S3 | A curva do Reino sai invertida: o `duskflight` é o mais brando. | No `duskflight`, um par de atiradores em `t: 20,5/20,8` (y 160/470), e o capitão final com `host: 'C'` e voadores. No `skyroute`, o `stay` da pipa-capitão passa para 8. Teste: parado na abelha, as mortes crescem de fase em fase. |
| VOO-21 | S3 | Atirador e voador têm a mesma cara, e o aviso do atirador (300 ms) é menor que o piso do chefe. | Silhueta própria para o atirador (acessório de elite de `variants.ts` ou o 1º quadro de `_attack`). O `warn` de A sobe para 0,45 e o de C para 0,5. |
| SEN5-04 | S3 | O escudo e o anel do grito parecem o corpo, mas o tiro só acerta um miolo invisível de 16 px. O `bob` desloca o desenho. | Escolher uma regra e mostrar: escudo = colisão na borda da bolha (`r ≈ 60`), sem escudo = miolo com um ponto de 2×2 px no peito. Somar `bob(time)` ao `y` da colisão. |
| VIS-23 | S3 | O medidor do grito é uma coroa dourada de 12 gomos, o ponto mais forte da tela e da cor das abelhas. | Gomos em `0xbfe9ff` (luz `0xffffff`), com alpha 0,55 cheio e 0,35 apagado, e uma piscada só ao encher. Só `mount.ts`. |
| AU5-02 | S3 | No chefe do voo, a música fica parada no auge, sem a camada tensa. | `bossFighting()` conta o chefe do voo vivo. O auge (`incendio`, `labareda`, `gloria`, `constelacao`) desce para dyn ~0,75. `vitoria`/`aurora` ficam só na etapa 5. |
| AU5-03 + C18 | S3 / S4 | O bipe do menu (`select`) virou ameaça, aviso, acerto, contra e tiro inimigo ao mesmo tempo. | Queda da formação com `'pick'` curto (rate 0,8 + 0,1·n). Mergulho e mira com o `warnSfx` dos chefes (`boss.ts:102-107`). Tiro inimigo com `'attack'` rate 0,5 (ou um estalo grave próprio). Grito com `'door'` 1,4 + `'boom'` 1,8. Fora do voo (C18): `sfx('parry')` metálico próprio com "CONTRA!", e "QUEBROU!" em `#ff6a5a` quando a vítima é jogador. Isso conversa com o AU-03 do backlog. |
| TEC-09 | S3 | As amostras de violão e ocarina são baixadas e decodificadas duas vezes (trilha e vinhetas). | As vinhetas tocam nos mesmos `inst` da trilha, com `destination` por nota, ou o `jinst[i]` é criado só na 1ª vinheta. |
| AU5-05 | S4 | A vinheta de derrota cai num terço maior por cima de músicas em tom menor. | `[7, 6, 5, minor ? 3 : 4]`, e se quiser, a tônica no fim (len 0,6). |
| C21 | S4 | O tampo do violão da camada tensa cai na faixa do som de aviso do golpe inimigo. | Tirar o aviso da faixa da percussão (`sfx('attack', 1.3)` com um `tone('triangle', 660, 990, 0.06)` só nos inimigos), ou abaixar o `golpe` da trilha em 6 dB nos 300 ms de qualquer preparo na tela. |
| SEN5-05 | S4 | Na diagonal o voo anda 1,41× mais rápido, e no controle o eixo vertical é tudo ou nada. | Limitar o vetor (`len = hypot(mx, my); if (len > 1) mx /= len, my /= len`) e usar o eixo Y analógico do controle. |
| TEC-16 | S4 | Montaria, cavaleiro, folhas "sem sombra" e cenário do voo nunca são liberados. | Grupo `flight:<pacto>` em `registerLazy` (chaves `*_ceu`, `mount_*`, `rider_*`, `fly_*`, `fb_*`), para sair no `releaseLevelArt`. |
| TEC-17 | S4 | `Math.random` no ataque "Eco" do chefe do voo. | Passar o `rng` com semente das ondas ao `FlightBoss`, ou alternar o lado. |

Também do voo, para a mesma sessão quando couber: VOO-13 (o grito tira 3 de 240/300 do chefe), VOO-04 (em pé), VOO-05 (borda direita),
VOO-18 (o pacote não mostra o voo nem o chefe, junto com o DIF5-08 `vooVidas`), QI5-03 + VIS-26 (o título passa por cima do cavaleiro),
QI5-04 + A11Y5-08 (a placa de comandos com setas fixas e "segure ATACAR" com o tiro automático), N24 e V1–V3 (texto do voo: ver o
qa-roteiro depois da sessão), VOO-07, VOO-23, VOO-24 e FOR5-11 (`jingle('shift')`, música).
