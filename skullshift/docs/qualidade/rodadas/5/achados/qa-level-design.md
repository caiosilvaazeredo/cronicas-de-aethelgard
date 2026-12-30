# Rodada 5: achados de level design (qa-level-design)

Lentes: Kishōtenketsu (ensinar → desenvolver → torcer → concluir), Theory of Fun (Koster) e Fluxo.
Fontes: `validacao/qualidade/rodada-5/` (coleta em 13c8d8c: `dados.json`, `sensacao.json`, `fases/dossie/`, `robos/rel_*.json`
da passada principal nas 128 fases solo; `rel_*_r1.json` parcial; **`robos/mediana.txt` ainda não existe**, então os números
abaixo são da rodada 0 com semente, e os aceites por mediana ficam para conferir). Comparo com `validacao/qualidade/rodada-4/`
(0091dcb, antes das correções), `rodada-4-depois-v2/` (b3734df, 25 fases, mediana de 3) e `rodadas/4/RELATORIO.md`.
Não abri o jogo.

**O que mudou nas fases desde a R4.** `git diff 0091dcb 13c8d8c -- src/game/level.ts` mexe em geometria só no `reef` c1
(R4-04), no `boneyard` c0–c1 (R4-05) e no inimigo do c0 de `woods`, `mineentry` e `swampedge` (R4-03). O resto é arte (chão de
nuvem, X das tábuas, partículas). Fora de `level.ts`, duas mudanças de regra mexem em fases: **R4-11** (picareta sobe só 2
blocos, `Fighter.ts:705-727`) e o caixote que leva quem está em cima (`sea.ts:339-343`, coop v1.2).

**Ressalva para comparar com a R4:** no `bot.cjs` os robôs jogam no modo livre (`setFreePlay(true)`, fora das fases de rei), e
no livre `hasAbility` dá todas as habilidades (`abilities.ts:61`). Na coleta de 0091dcb a picareta subia sem limite, então os
robôs subiam qualquer parede em qualquer fase. Quedas grandes em fases com parede (`floodgates` c1, `mushrooms` c1, `library`)
são em boa parte o atalho que fechou, não piora do desenho. A exceção é LD5-01.

**Fechados por medida:** LD4-01 / R4-03 (cauteloso sem morte de água em x < 1280 em `woods` 24%/1, `swampedge` 24%/3,
`mineentry` 37%/0; R4: 9%/5, 8%/5, 33%/1). LD4-04 / R4-05 na rodada 0 (ver LD5-06). LD4-07 em parte: `nest` cauteloso
44%/2, sem morte em x < 1280 (R4: 14%, 3 mortes em x 640–960), com os mesmos `hangers` (`level.ts:734`).

**Não repito** FOR5-01 (picareta vencendo o limite) nem FOR5-02 (formas sem obstáculo), de qa-formas; LD5-01 depende do FOR5-01.

Convenções: `segments`/`floats` = `[tile, n, h]`, tile de 64 px, 20 tiles por cenário. Robôs: "progresso/mortes" na ordem
agressivo, cauteloso, explorador, 20 s por fase.

---

### LD5-01 — Torre do Escalador (`key5`) ficou sem saída: a torre tem 5 blocos e a picareta agora sobe 2
- Lente: Kishōtenketsu (a fase que ensina a ferramenta precisa deixar usá-la) / P2   Camada MDA: mecânica + dinâmica
- Gravidade: **S1**   Alcance: `key5` (fase de chave do Bosque, `areas.ts:100`, 5ª de 10)   Custo estimado: P
- Evidência:
  - `level.ts:960`: o c0 é `[[0, 6, 0], [6, 3, 5], [9, 11, 0]]`. A torre (tiles 6–8, h5 = 320 px) atravessa o caminho, e a chave
    está no topo (`puzzle.key: [0, 7, 5]`, `:965`). O c0 não tem escada (`ladders` só no c1, `:968`). A placa diz "PICARETA: pule
    na parede e a caveira sobe sozinha" (`:960`) e a introdução "encoste na parede no ar e suba" (`:956`).
  - R4-11 (`Fighter.ts:714-727`): sem `def.climb`, a subida para em `climbFromY − 2 × TILE`. Do chão isso dá 128 px. A única
    forma de chegar a 320 é cravar no alto do pulo duplo (≈ 199 px + 128 = 327, 7 px de folga), que é o furo do FOR5-01. Se o
    FOR5-01 for corrigido como proposto (`climbFromY` no chão de onde saiu), a fase fica **impossível**.
  - Robôs: R4 (0091dcb, picareta sem limite) **96%/79%/96%**, 0 mortes. R5: **11%/11%/11%**, 0 mortes, `travadoMax` **24/9/16**.
    11% de 2560 px é x ≈ 440, encostado na torre (x 384). É o único "pouco progresso e parado" nos três perfis
    (`robos/resumo.txt`). A verificação da R4 (`VERIFICACAO.md:41`) olhou `moss` e `cloudcastle`, não esta fase.
  - Varredura de `level.ts` por subidas de 3 blocos ou mais sem plataforma no meio: fora das fases de nado (`undersea`,
    `deeplagoon`), dos cogumelos (`mushrooms`, com `field.mushrooms`) e dos paredões da aranha (`moss`, `cloudcastle`,
    `wingguard`), só sobra `key5` (c0 `:960` e o pilar h5 do presente `[1, 11, 5]` no c1, `:961`).
- Por quê: é a fase que entrega a picareta ao jogador e ela não alcança o que a fase pede. Quem joga a história para diante da
  torre sem saída, e o texto promete o contrário.
- Proposta (só dados): degraus que a picareta vence, um por vez. c0 `[[0, 5, 0], [5, 2, 2], [7, 3, 4], [10, 10, 0]]` (subida de
  2 e de 2, cada uma de um chão), chave em `[0, 8, 4]`, presente `[0, 8, 5]` → `[0, 6, 3]`. c1: pilar `[11, 1, 5]` → `[11, 1, 2]`
  sobre o degrau h3 ou o presente vai para `[1, 11, 2]`. Placa: "PICARETA: pule na\nparede e suba\n2 blocos." Teste novo em
  `src/test/`: em fase com `puzzle` e sem `field.mushrooms`, nenhuma subida > 2 blocos sem escada. Aceite: agressivo e
  explorador ≥ 90% em `key5`, e continua assim com o FOR5-01 corrigido.   Dono sugerido: dinamica

### LD5-02 — 38 fases seguem repetindo cenários, sem teste de cópia (LD4-02, 5ª rodada)
- Lente: Theory of Fun (Koster) / P3 "cada mundo, uma regra"   Camada MDA: dinâmica
- Gravidade: S2   Alcance: 38 das 90 fases de mundo   Custo estimado: G no todo; P por família
- Evidência: `grep -c` em `level.ts` (13c8d8c): `segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]]` **25** vezes e
  `[[0, 9, 0], [11, 9, 0]]` **7** vezes, os mesmos números da R4. Não existe `src/test/level-dups.test.ts`. O R4-03 é o custo
  na prática: a mesma correção (inimigo do 15 para o 18) teve de ser repetida à mão em três cópias (`level.ts:2161`, `:2339`,
  `:2568`, comentário "cópia da correção da road").
- Por quê: os mundos 3–7 abrem em qualquer ordem; quem joga mais vê o mesmo chão de novo, e a regra do mundo chega em cima dele.
- Proposta: a de LD4-02, sem mudança: (1) o teste de cópias com teto 38, caindo a cada rodada; (2) `flooded` e `swamptide`
  c2–c4; (3) c1–c3 próprios em `woods`, `mineentry`, `swampedge`. Aceite: teste existe e teto ≤ 33.   Dono sugerido: dinamica

### LD5-03 — Arenas "limpe a área": cinco fases morrem no mesmo pixel, x = 1250, contra o portão (LD4-03)
- Lente: Theory of Fun / Fluxo   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `treasury`, `lizardvillage`, `cloudcastle`, `wingcastle`, `gnomevillage`   Custo estimado: M
- Evidência: geometria igual à da R4 (`level.ts:2515-2519`, `:2770-2774`, `:2922-2925`, `:3031-3035`, `:2287-2291`). Na R5 o
  `lista` dos robôs dá a mesma coordenada nas cinco: agressivo `treasury` 4 mortes, `lizardvillage` 4, `cloudcastle` 4,
  `wingcastle` 4, `gnomevillage` 4 de 5, **todas em x 1250**; explorador igual (4, 4, 4 de 4, 5, 2 de 3). É o fim do c0: o
  jogador fica preso no portão fechado com o par de inimigos dos tiles 9 e 16. Progresso 11–18% em todos, como na R4.
  `dados.json`: `placas: 0` em quatro das cinco (`cloudcastle` 2).
- Por quê: a mesma luta em cinco mundos, sem a regra do mundo, e a 1ª tela já cobra dois inimigos contra uma parede sem
  ensinar que o portão abre com a área limpa.
- Proposta: a de LD4-03: c0 com um inimigo só (tile 9) e placa no tile 4 "Derrote todos:\no portão abre."; o do 16 vai para o
  c1; uma variação do mundo em c1–c3 junto com LD5-02; 40 s por fase `clearToAdvance` no coletor. Aceite: nenhuma das cinco
  com mais de 2 mortes em x = 1250 na mediana.   Dono sugerido: dinamica

### LD5-04 — Copas do Bosque (`treetops`) piorou: agora o cauteloso também cai no rio da 1ª tela (LD4-11, 3ª rodada)
- Lente: Kishōtenketsu / Fluxo   Camada MDA: dinâmica
- Gravidade: S2 (era S4)   Alcance: `treetops`   Custo estimado: P
- Evidência: c0 sem mudança: `[[0, 6, 0], [16, 4, 0]]` com tábuas `[5, 3, 2]`, `[9, 3, 3]`, `[13, 3, 2]` (`level.ts`, `treetops`).
  `dados.json`: `placas: 0`. Robôs: agressivo R3 8%/5, R4 9%/6, **R5 11%/6, todas na água em x 550–872**; cauteloso R4 24%/4
  (caía em x 1280–1600), **R5 7%/5, todas na água em x 468–588** (a 1ª tábua, h2, a 1 tile da margem). Só o explorador passa
  o c0 (44%). É a 3ª rodada com o mesmo ponto.
- Por quê: a regra do mundo ("o caminho é por cima") é cobrada na 1ª tela, sobre água, sem placa e sem chão para errar.
- Proposta: a de LD4-11 mais um degrau de ensino: placa `sign: [2, 'De copa em copa:\nsem correr!']`, a 1ª tábua de `[5, 3, 2]`
  para `[6, 3, 1]` (pulo menor, logo depois da margem) e a do meio de `[9, 3, 3]` para `[9, 4, 3]`. Aceite: cauteloso e
  agressivo ≤ 2 mortes em x < 1280.   Dono sugerido: dinamica

### LD5-05 — Comportas do Farol (`floodgates`): o agressivo se afoga 7 vezes no c0, entre a alavanca e os caixotes
- Lente: Kishōtenketsu (a tela que ensina a alavanca)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `floodgates` c0   Custo estimado: P
- Evidência: c0 `[[0, 6, 0], [6, 2, 1], [12, 8, 0]]`, alavanca `[0, 4, 0]`, caixotes `[0, 8, 2]` e `[0, 10, 2]` sobre o vão dos
  tiles 8–11 (`level.ts:1386-1410`). Agressivo R5: **12%/7, as 7 na água em x 441–803**, e na rodada 1 com outra semente
  13%/7 em x 484–803. R4 (0091dcb) 84%/1 e R4-depois-v2 mediana 81% com máximo 7: uma das 3 sementes já caía. O agressivo
  bate sem parar (`bot.cjs`), então troca a maré a cada golpe na alavanca do tile 4, e os caixotes sobem e descem enquanto ele
  pula para eles. O caixote que agora leva quem está em cima (`sea.ts:339-343`) não impede a queda. Cauteloso e explorador param
  em 30% no paredão h4 do c1, que é o quebra-cabeça (antes subiam de picareta).
- Por quê: quem aperta ATACAR perto da alavanca é castigado na tela que ensina a alavanca, sem saber que foi o próprio golpe.
- Proposta: alavanca do c0 no tile 1 (antes do degrau), longe do vão, e placa "Alavanca: maré alta\nsobe os caixotes." no tile
  3; o 1º caixote encosta no degrau (`[0, 8, 2]` com o degrau `[6, 2, 1]` indo até o 8). Aceite: agressivo ≤ 2 mortes em x <
  1280 na mediana.   Dono sugerido: dinamica

### LD5-06 — Cemitério de Ossos (`boneyard`): R4-05 passa no limite, mas a rocha ainda mata na tela que a ensina
- Lente: Kishōtenketsu (ensinar em lugar seguro)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `boneyard` c0   Custo estimado: P
- Evidência: o c0 novo (`level.ts:1633-1635`) tem só a rocha (6000 ms) e a placa. Robôs R5: 52%/3, **25%/2**, 32%/3 (R4 13/9/24%
  com 5/5/4). O aceite do R4-05 (cauteloso ≥ 25% e ≤ 3 mortes) passa **raspando** na rodada 0. As mortes do c0 agora são da
  rocha: cauteloso `hazard` em x 520 e 624, agressivo em 669 e 997. O explorador se afoga em x 476, no vão de 1 tile (o 7)
  aberto pelo R4-05 para a rocha cair nele.
- Por quê: a rocha desce os degraus e acerta quem está subindo; o comentário do código diz que o começo fica a salvo, mas os
  degraus h1–h2 (x 512–768) não ficam.
- Proposta: conferir na mediana. Se o cauteloso ficar abaixo de 25%, a rocha do c0 nasce no h1 da direita (`[0, 18, 3, -1,
  6000]` → `[0, 14, 3, -1, 6000]`, a 4 tiles do topo) e o vão do 7 vira chão (`[0, 8, 0]`), com a rocha quebrando no 1º degrau.
  Aceite: nenhum perfil com mais de 1 morte em x < 1280.   Dono sugerido: dinamica

### LD5-07 — Fuga da Forja (`chase`): ainda há morte antes de x 640 (LD4-05, 4ª rodada)
- Lente: Kishōtenketsu / P2   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `chase`   Custo estimado: P
- Evidência: `level.ts:778-779` segue `speed: 230`, `delay: 3000`; `dados.json` `chase placas: 0`. R5: 70%/2, 31%/2, 49%/2;
  agressivo morre em x 549 e 594, cauteloso em 620 (as três na faixa 0–640, como na R3 e na R4).
- Por quê: a regra nova (fugir da onda) chega com a morte atrás antes de o jogador ler a tela.
- Proposta: a de LD4-05: placa "A lava vem!\nSegure CORRER." no c0, "Pule na corda\nda tirolesa!" no c2, `delay` 3000 → 4500.
  Aceite: nenhuma morte em x < 640.   Dono sugerido: dinamica

### LD5-08 — Corrida e tiro: as 9 fases seguem sem placa, e o `gun1` piorou no c0 (LD4-06)
- Lente: Theory of Fun / Lente do Problema   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `gun1`, `gun2`, `caravan`, `webgun`, `forgegun`, `acorngun`, `swampgun`, `embergun`, `winggun`
  Custo estimado: P (1º passo)
- Evidência: `dados.json`: `placas: 0` nas 9. `gun1` (`level.ts:981-983`, `every: 2100`): cauteloso R4 18%/2 → **R5 11%/4, as 4 em
  x 664–836** (c0). Cauteloso dá **25%** cravado em `webgun`, `forgegun`, `embergun` e `winggun`, como na R4: a mesma fase.
- Por quê: atirar sem parar é o mesmo padrão nas 9; a 1ª já cobra sem ensinar a segurar ATACAR.
- Proposta: a de LD4-06: `gun1` c0 `sign: [2, 'Segure ATACAR:\ntiro sem parar!']` e 1ª leva com `every` 3000 no c0; depois um
  elemento do mundo por fase.   Dono sugerido: dinamica

### LD5-09 — Segredos: Pradaria, Forja e Bosque ainda sem nenhum, metade em corrida e tiro (LD4-08)
- Lente: Curiosidade / Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 9 mundos   Custo estimado: P
- Evidência: `GameScene.ts:1792`, segredo só em fase `plain` com `i % 2 === 0`; `gun` e `clearToAdvance` fora da exclusão.
  `LevelDef` ainda não tem campo para escolher (`level.ts:311` só tem `secret?: boolean`, da fase secreta).
- Por quê: GDD §4 ("presentes escondidos"): o segredo precisa de trecho calmo, com pista, em todo mundo.
- Proposta: a de LD4-08: `secretSpot?: 'vine' | 'hollow'` no `LevelDef`, no lugar da paridade, fora de `gun`/`clearToAdvance`; um
  em `tallgrass`, `geysers` ou `obsidian`, `mushrooms`. Teste: 1–2 por mundo.   Dono sugerido: dinamica

### LD5-10 — Coop 3: aranha no respiro e o mesmo fim do coop 1 (LD4-09 + LD4-10, sem mudança no v1.2)
- Lente: Kishōtenketsu (respiro antes do ketsu; concluir combinando)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `coop_3` c3 e c4   Custo estimado: P
- Evidência: o diff do coop v1.2 em `coopLevels.ts` mexe só no `coop_1` (placa) e no `coop_2` c2. Seguem `hangers: [9]` no c3
  (`coopLevels.ts:278`) e o portão h5 + chave + porta do c4 (`:308-312`), igual ao fim do `coop_1`.
- Proposta: as de LD4-09 (tirar o `hanger`, ilha fixa `[10, 3, 2]` como mirante) e LD4-10 (chave num galho antes do portão,
  botão duplo carregando a chave). Conferir com `scripts/coop/`.   Dono sugerido: dinamica

### LD5-11 — Caverna (`cave`): aranha do teto a 4 tiles do início, sem placa (resto do LD4-07)
- Lente: Kishōtenketsu (ensinar em lugar seguro)   Camada MDA: dinâmica
- Gravidade: S4   Alcance: `cave` (e `webbridge`, `cocoons`)   Custo estimado: P
- Evidência: `level.ts:441` `hangers: [6]` e `dados.json` `cave placas: 0`. R5: agressivo morre em x 387 (antes do tile 6), cauteloso
  em 657, os dois "hit" no c0. `nest` melhorou (acima), então o que sobra é a 1ª fase do mundo.
- Proposta: `hangers [6]` → `[12]` e placa "Aranha no teto:\nela cai em quem\npassa por baixo!". Aceite: nenhuma morte em x < 640.
  Dono sugerido: dinamica

---

## O que está bom (não estragar)

1. **R4-03 nas três cópias do c0** (`level.ts:2161`, `:2339`, `:2568`): o cauteloso não se afoga mais no 1º vão de Bosque,
   Minas e Lagoa (5/5 mortes de água na R4 → 0). É o molde para LD5-03 e LD5-05: um perigo por vez, longe da borda.
2. **Picareta com limite (R4-11)**: os paredões de `floodgates` c1 e `mushrooms` c1 voltaram a pedir o que a fase ensina (maré e
   cogumelo) em vez da parede. Corrigir LD5-01 nos dados da `key5`, não desfazendo o limite.
3. **`reef` depois de R4-04**: c1 com uma regra só; nenhum perfil morre na maré do c1 (mortes em x 888–1080 são do tubarão).
4. **Fases de chave e salas bônus como respiro**: `key1`, `key3`, `farm`, `eggs`, `goldvein`, `skykey`, `wingkey`, `hollowtree`,
   `sheeppen`, `cocoonhall`, `cloudnest`, `featherspire` dão 86–96% e 0–2 mortes. Não pôr inimigo nelas.
5. **`lavatide`, `obsidian` e `forgegun`** subiram (agressivo 27→76%, 44→90%, 56→91%) sem mudança de dados: os c0–c2 próprios da
   Forja seguem bons; LD5-02 não deve mexer neles.
