# Rodada 2: achados de level design (qa-level-design)

Lentes: Kishōtenketsu (ensinar → desenvolver → torcer → concluir), Theory of Fun (Koster), Fluxo.
Fontes: `validacao/qualidade/rodada-2/` (`dados.json`, `robos/rel_*.json` parciais, `fases/dossie/`, `fases/capturas/`),
rodada 1 (`rodadas/1/achados/qa-level-design.md`, `PRIORIDADES.md §4`, `RELATORIO.md`), `rodadas/2/achados/qa-formas.md`
(FOR2-01) e o código (`src/game/level.ts`, `src/game/sea.ts`, `src/game/field.ts`, `src/game/ai.ts`, `src/scenes/GameScene.ts`).
Não rodei o jogo.

**Situação da rodada 1.** A rodada 1 não mexeu em dados de fase (regra 2 de `PRIORIDADES.md §3`). `dados.json → fases` da
rodada 2 é idêntico ao da rodada 1 nas 128 fases (comparei entrada por entrada: 0 diferenças). LD-01 a LD-09 seguem abertos.
Os robôs da rodada 2 (20 s por fase) só cobriram até agora `shore`, `cave` e `key1`, mas já confirmam LD-07 e LD-06 com
causa e lugar da morte.

**Conflito com FOR2-01.** Nenhuma mudança abaixo toca as fases e cenários de FOR2-01 (`tallgrass` c3, `hightide` c4,
`forgegate` c3, `sky` c3, `boneyard` c4, `treetops` c4, `anvil` c1, `darkcave` c1–2, `volcano` itens). Os gêiseres que FOR2-01
tira de `forgegate` não são os que LD2-03 põe em `lavatide`. Como FOR2-01 redesenha `hightide` c4, a família da maré já perde
uma cópia por lá; LD2-02 cuida das outras.

Convenções: `segments`/`floats` = `[tile, n, h]`, tile de 64 px, 20 tiles por cenário. `FLOOR_Y` 472, `WATER_Y` 500, maré alta
+80 px (água a 420: h0 alaga e h1, com topo a 408, fica seco). Arremessadores atacam a < 560 px, mas só depois do aggro,
que é a < 520 px (`ai.ts:8`, `:90`, `:128-131`), com 0,45–0,75 s de reação (`ai.ts:99`).

---

### LD2-01: O 1º cenário dos mundos 1 e 2 ainda põe o buraco e o arremessador no mesmo salto (DIF-02 / LD-07)
- Lente: Kishōtenketsu (ensinar sozinho) / Fluxo   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `shore` (a 1ª fase depois do prólogo) e `road` (a 1ª da Pradaria)   Custo estimado: P (2 linhas de dados)
- Evidência:
  - Robôs da rodada 2, `shore`: cauteloso **5 mortes em 20 s** (4 de água, 1 de golpe), todas em x 320–640, ou seja, no 1º buraco
    (`robos/rel_cauteloso.json`, `"hot":[{"from":320,"to":640,"n":5}]`). Agressivo **7 mortes, todas de água**, em x 640–960
    (2º buraco). Explorador 2 de água em 1600–2240 (cenário 1). `key1`, logo depois, dá só 1–2 mortes com 96% de progresso.
  - `level.ts:307`: `shore` c0 = `mirror(SHORE_R2)` → chão `[0,6] [7,2] [12,8]` (buracos nos tiles 6 e 9–11), gnoll no tile 13.
    Conta: o gnoll fica em x≈864. Quando o herói chega à borda do 1º buraco (x≈384), está a 480 px, dentro do aggro: o gnoll
    acorda e arremessa enquanto o herói pula. Captura `fases/capturas/shore/c1.jpg`: herói na ilhota de 2 tiles, gnoll com o osso
    na mão do outro lado.
  - `level.ts:1479`: `road` c0 = chão `[0,9] [11,9]` (buraco nos tiles 9–10), gnoll no tile 15 (x≈992). Na borda (x≈576), 416 px:
    mesmo caso. Captura `fases/capturas/road/c1.jpg`: o gnoll já está na pose de arremesso, do lado de pouso.
  - Contraexemplo bom, no mesmo mundo: `crabs` c0 (`level.ts:1102`), buraco de 2 tiles e nenhum inimigo.
- Por quê: GDD §7 (mundos 1–2 são ensino) e P2 (morrer é culpa do jogador). O jogador não sabe se morreu pelo vão ou pelo osso.
  Pelo Kishōtenketsu, o 1º cenário mostra **uma** regra sozinha.
- Proposta (dados, `level.ts`):
  - `shore` c0 (`:307`): trocar `...mirror(SHORE_R2)` por `segments: [[0, 10, 0], [12, 8, 0]]` (um buraco de 2 tiles, nos tiles
    10–11) e `enemies: [[18, 'gnoll']]`. Manter `deco: [[6, 'rock2'], [17, 'tree']]` e `storyItems: [[4, 'crest']]`.
    Conta: da borda (x 640) ao gnoll (x≈1184) são 544 px, fora do aggro. Ele só acorda depois do pouso (x≥768, 416 px).
    De quebra, o c0 deixa de ser o espelho do c4 (o "moldes espelhados" de LD-07).
  - `road` c0 (`:1479`): `enemies: [[15, 'gnoll']]` → `[[18, 'gnoll']]`. Da borda (x 576) a x≈1184 são 608 px.
  - Opcional, `shore` c1 (`:308`): lagarto do tile 11 para o 12, para não ficar na borda de pouso do vão 8–9.
  - Aceite: robô cauteloso em `shore` sem morte em x < 1280 (cenário 0) e no máximo 2 mortes em 20 s. O gnoll do c0 não
    arremessa antes de o herói pousar (log ou teste com `groundY`). Fica igual: a placa do contra no c2 e o resto de `road`.
  - Dono sugerido: dinamica

### LD2-02: Mina Alagada e Cheia do Pântano são a Maré Alta tela por tela (LD-01). Redesenho exato dos cenários 2–4
- Lente: Theory of Fun (Koster) / Kishōtenketsu / P3 "cada mundo, uma regra"   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `flooded` (Minas) e `swamptide` (Lagoa), e quem joga Minas ou Lagoa depois da Maré   Custo estimado: M (só dados + 4 textos)
- Evidência: `flooded` (`level.ts:2360-2380`) e `swamptide` (`level.ts:2502-2522`) repetem os 5 `segments`/`floats` de `hightide`
  (`level.ts:1129-1144`) e até os mesmos `crates` `[1,9,2] [3,4,2] [3,9,2] [3,14,2]`. Só trocam o inimigo e a textura. `dados.json`:
  `flooded` e `swamptide` com `placas: 0` e só o mecanismo `sea`. A mecânica do mundo (pedras do teto nas Minas, `field.rockfall`
  em `cavein`, `level.ts:2245`; folhas que afundam na Lagoa, `sea.planks` + `plankTex: 'lily'` em `swampedge`, `level.ts:2456`)
  não aparece.
- Por quê: os mundos 3–7 são em ordem livre. Quem faz Maré, Minas e Lagoa joga a mesma fase três vezes (Koster: o padrão já foi
  aprendido e vira tédio). A proposta mantém o c0–c1 (ensino da maré, útil para quem chega ali sem ter feito a Maré) e troca
  desenvolver, torcer e concluir por **maré + a regra do mundo**. Peças: só sistemas que já existem (`SeaSystem` e `FieldSystem`
  são criados um independente do outro, `GameScene.ts:576-597`).
- Proposta (dados, `level.ts`):

**`flooded`: maré + pedras do teto.** O alto seco também tem perigo. A pedra avisa 700 ms antes, com poeira e sombra
(`field.ts:134-150`), e mata num raio de 30 px (`field.ts:173`). Ilhas de 3 tiles dão espaço para se desviar.

| Cenário | Papel | Mudança exata |
|---|---|---|
| c0 | ensinar | igual; acrescentar `sign: [3, 'A água da mina sobe!\nFique no alto.']` |
| c1 | ensinar | igual |
| c2 | desenvolver | `segments: [[0,4,0],[4,3,1],[7,5,0],[12,3,1],[15,5,0]]`, `floats: [[9,2,3]]`, `enemies: [[10,'torchgob']]`, `sign: [1, 'Pedra no teto:\nnem o alto seco\nestá a salvo!']` (o mineiro de bombas sai: arremessador + pedra seria ameaça dupla) |
| c3 | torcer | `segments: [[0,3,0],[5,3,1],[10,2,2],[14,3,1],[18,2,0]]`, sem floats, `enemies: [[11,'torchgob']]`. Caixotes nos vãos 3–4, 8–9 e 12–13. Subir do caixote ao pilar h2 pede pulo duplo na maré baixa (≈126 px) e pulo simples na alta (caixote a 390, ≈46 px): **esperar a maré vira escolha** |
| c4 | concluir | `segments: [[0,5,0],[5,3,2],[8,4,0],[12,3,2],[15,5,1]]`, sem floats, `enemies: [[17,'torchgob_chief']]`. Os dois pilares são o refúgio da maré e têm pedra em ritmo mais rápido. Termina em chão h1 seguro |

`sea.crates`: `[[1,9,2],[3,3,2],[3,8,2],[3,12,2]]`.
Novo `field: { rockfall: [[2,5,3600],[2,13,3600,1800],[3,6,3200],[3,15,3200,1600],[4,6,2800],[4,13,2800,1400]] }` (sempre no meio
de uma ilha alta: dá para fugir para a borda dela).
`intro`: "A água da mina sobe e desce, e o teto desaba. Fique no alto, mas olhe a poeira!"

**`swamptide`: maré + tronco que boia × folha que afunda.** O tronco (`crates`, `crateTex: 'log_float'`) segue a água e é seguro.
A folha (`planks`, afunda 650 ms depois de pisada e volta em 3,2 s, `sea.ts:297-307`) não deixa parar.

| Cenário | Papel | Mudança exata |
|---|---|---|
| c0 | ensinar | igual; acrescentar `sign: [3, 'A cheia vem!\nTronco boia,\nfolha afunda.']` |
| c1 | ensinar | igual |
| c2 | desenvolver | `segments: [[0,4,1],[14,6,1]]` (água nos tiles 4–13), sem floats, `enemies: [[17,'lizard_tide']]`. Ordem: tronco 6–7, folha 9–10 (h1), tronco 12–13. Vãos de 128, 64, 64 e 0 px |
| c3 | torcer | `segments: [[0,4,1],[16,4,1]]` (água nos tiles 4–15), `enemies: []` (trecho só de plataforma, pausa da luta). Três folhas e nenhum tronco: 5–6 (h1), 9–10 (h2), 13–14 (h1). Vãos de 64, 128, 128 e 64 px |
| c4 | concluir | `segments: [[0,5,1],[8,4,0],[15,5,1]]`, sem floats, `enemies: [[17,'lizard_croc']]`. Tronco 5–6, ilha baixa 8–11 (alaga na cheia: atravessar na baixa ou correr), folha 12–13 (h1), margem 15 |

`sea`: `{ tide: { high: 80, hold: 4500, move: 2400 }, crateTex: 'log_float', plankTex: 'lily', crates: [[1,9,2],[2,6,2],[2,12,2],[4,5,2]], planks: [[2,9,2,1],[3,5,2,1],[3,9,2,2],[3,13,2,1],[4,12,2,1]] }`.
`intro`: "A água do pântano sobe e desce. Troncos boiam; folhas afundam se você parar."

  - Textos novos em PT e EN (`src/i18n/locales/en.json`, chave = texto PT): "The mine water rises!\nStay up high." /
    "Rocks overhead:\neven dry high ground\nis not safe!" / "The flood is coming!\nLogs float,\nleaves sink." e as duas intros.
  - Aceite: `check-reach` passa nas duas fases. `vitest` com um nível `sea` + `field` juntos (combinação inédita: hoje nenhuma
    fase usa as duas) sem erro e com pedras caindo na ilha alta. Robôs nas duas fases sem `travadoMax` > 6. Nenhum cenário 2–4 de
    `flooded`/`swamptide` igual a outro cenário do jogo (o mesmo script de comparação de LD-01).
  - Dono sugerido: dinamica

### LD2-03: Lagoa Funda e Maré de Lava (o resto da família): mudança menor, para a mesma rodada se sobrar tempo
- Lente: Theory of Fun / P3   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `deeplagoon` (Lagoa), `lavatide` (Forja)   Custo estimado: P–M
- Evidência: `deeplagoon` (`level.ts:2587-2618`) = `undersea` (`level.ts:1243-1284`) nos 5 cenários, e os corais e águas-vivas
  caem quase nos mesmos tiles. `lavatide` c3 (`level.ts:1886`) = `hightide` c3 = `flooded` c3 = `swamptide` c3. O gêiser,
  regra da Forja (`field.geysers`, `field.ts:19`), não aparece em `lavatide`.
- Por quê: o mesmo de LD2-02. A Lagoa Funda é a 2ª fase subaquática idêntica, e o "Fundo da Lagoa" não tem nada de lagoa.
- Proposta:
  - `lavatide`: acrescentar `field: { geysers: [[3,7,1,3000],[3,12,1,3000,1500]] }`, um gêiser no meio de cada ilha h1 do c3,
    o refúgio da lava. Assim a "ilha segura" da Forja tem ritmo, como a pedra das Minas em LD2-02. Placa no c3:
    `sign: [2, 'Gêiser na ilha:\nespere o jato\nantes de subir.']`. Os c0–c2 de `lavatide` já são próprios: não mexer.
  - `deeplagoon` c2–c4 (regra "corais no alto, passe por baixo"):
    c2 `segments: [[0,7,0],[7,1,4],[8,4,0],[12,1,4],[13,7,0]]` (dois pilares finos);
    c3 `segments: [[0,3,2],[3,14,0],[17,3,2]]` (salão aberto, mais águas-vivas);
    c4 `segments: [[0,5,0],[5,3,3],[8,4,0],[12,3,3],[15,5,0]]`, `enemies: [[17,'lizard_croc']]`.
    `corals: [[0,10,0],[1,8,0],[1,12,0],[2,4,0],[2,16,0],[3,9,0],[3,11,0],[4,6,3],[4,13,3]]` (no c4, o coral fica **em cima** das
    plataformas: obriga a nadar por baixo, o contrário de `undersea`).
    `jellies: [[0,13,4,1],[1,10,4,1],[2,10,3,1],[3,7,4,1],[3,10,3,0],[3,13,4,1],[4,10,4,1]]`.
  - Aceite: `lavatide` com `sea` + `field` sem erro (mesmo teste de LD2-02). `deeplagoon` atravessável pelo robô (o `check-reach`
    não modela nado livre: medir com robô ou deixar para a rodada 3 se não houver medida). Dono sugerido: dinamica

### LD2-04: Teias: a aranha pendurada continua a 4 tiles do início, sem placa (LD-06)
- Lente: Kishōtenketsu (ensinar em lugar seguro)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `cave` e `nest` (1ª e 2ª fases das Teias, que pode ser o 3º mundo jogado)   Custo estimado: P
- Evidência: robô cauteloso da rodada 2 em `cave`: 2% de progresso e `travadoMax` **18** (de 20 s) (`robos/rel_cauteloso.json`).
  O agressivo e o explorador passam de 46%. `level.ts:348`: `cave` c0 com `hangers: [6]` (x≈416) e início no tile 2 (x≈160),
  sem placa (`dados.json`: `cave placas 0`, `nest placas 0`). `level.ts:641`: `nest` c0 com `hangers: [4, 11, 16]`.
  A aranha cai em quem passa a < 110 px por baixo e mata mesmo com defesa (`GameScene.ts:2705-2719`).
  Parte do travamento vem do robô: o cauteloso para e defende quando há inimigo a < 170 px na horizontal
  (`scripts/bots/bot.cjs:47`), e conta a aranha pendurada no teto. Mas a pergunta de design é a mesma para a pessoa:
  a ameaça nova está colada ao início, sem lugar para observar.
- Por quê: GDD §7 / Kishōtenketsu: a regra nova precisa de um lugar seguro para ser vista antes de ser cobrada.
- Proposta (dados):
  - `cave` c0 (`:348`): `hangers: [6]` → `[12]` (sobre o chão baixo 9–12, visível de cima da plataforma h2 dos tiles 6–8),
    `enemies: [[11, 'bat']]` → `[[17, 'bat']]`, e `sign: [3, 'Aranha no teto:\nela cai em quem\npassa por baixo!']`
    (EN "Spider on the ceiling:\nit drops on whoever\nwalks below!").
  - `nest` c0 (`:641`): `hangers: [4, 11, 16]` → `[10, 16]`.
  - Coletor (não é jogo): o cauteloso deve ignorar inimigos em `hangers` com `state === 'hang'` no cálculo de `near`.
  - Aceite: robô cauteloso em `cave` com `travadoMax` ≤ 6 (depois do ajuste do coletor). A placa aparece antes da 1ª aranha.
  - Dono sugerido: dinamica

### LD2-05: A "regra do mundo" de Teias, Céu, Lagoa e Forja continua a tábua/maré da Maré (LD-02 aberto)
- Lente: P3 / Theory of Fun   Camada MDA: mecânica
- Gravidade: S2   Alcance: 13 fases em 5 mundos   Custo estimado: M
- Evidência: sem mudança desde a rodada 1. `sea.planks` só troca `plankTex` (`level.ts:1669` web_plank, `:2456` lily, obsidian,
  cloud_plank). O tempo de afundar é o mesmo para todas (650 ms + 3,2 s, `sea.ts:299`, `:307`).
- Por quê: P3. LD2-02 usa a folha como "a que afunda" contra o tronco "que boia"; se a teia e a nuvem continuarem iguais a ela,
  a diferença some de novo.
- Proposta: o mínimo que cabe numa rodada é um parâmetro por textura no `SeaDef` (`plankSink?: number`, `plankBack?: number`):
  teia 1100 ms (estica, dá tempo), nuvem de brasa 400 ms (some rápido), folha 650 ms (como hoje), obsidiana com aviso de cor.
  As placas dizem a diferença. O resto de LD-02 (teia que arremessa) fica para depois. Dono sugerido: mecanica

### LD2-06: Fuga da Forja continua ensinando tirolesa e pique com a lava atrás (LD-04 aberto)
- Lente: Kishōtenketsu / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `chase`   Custo estimado: P (dados)
- Evidência: `level.ts:684-690`: `speed: 230`, `delay: 3000`, a tirolesa só existe aqui e a 1ª está no c2. `dados.json`:
  `chase placas 0`. A onda pode passar de 240 px/s (corrida), e só o pique garante folga (rodada 1, LD-04).
- Por quê: P2. A regra nova aparece já com a morte atrás.
- Proposta: `sign: [3, 'A lava vem!\nSegure CORRER.']` no c0 e `sign: [1, 'Pule na corda\nda tirolesa!']` no c2. `delay` 3000 → 4500.
  EN: "The lava is coming!\nHold RUN." / "Jump onto\nthe zipline!". Aceite: robô cauteloso com menos mortes em `chase` que na
  rodada 1 (2 em 6 s). Dono sugerido: dinamica

### LD2-07: Nove "Corrida e tiro" sem placa e sem a regra do mundo (LD-03 aberto)
- Lente: Theory of Fun / Lente do Problema   Camada MDA: dinâmica
- Gravidade: S3   Alcance: gun1, gun2, caravan, webgun, forgegun, acorngun, swampgun, embergun, winggun   Custo estimado: M (P para o 1º passo)
- Evidência: sem mudança. `dados.json`: as 9 com `placas: 0`. `gun1` em `level.ts:883`.
- Proposta, 1º passo (P): placa no c0 de `gun1`, `[2, 'Segure ATACAR:\ntiro sem parar!']` (EN "Hold ATTACK:\nnonstop fire!").
  2º passo (rodada 3): em `webgun`, `acorngun` e `embergun`, um cenário com `hangers`, `field.boulders` (`boulderTex: 'log_roll'`)
  e `field.rockfall` (`fallTex: 'meteor'`), respectivamente. Dono sugerido: dinamica

### LD2-08: Pradaria, Forja e Bosque continuam sem nenhum segredo (LD-05 aberto)
- Lente: Curiosidade / Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 3 mundos   Custo estimado: P
- Evidência: `GameScene.ts:1393-1394`: segredo só em fase "plain" e com `levelIndex % 2 === 0`. LD2-02 põe `field` em `flooded`,
  que já não era "plain": nada muda ali.
- Proposta: a mesma da rodada 1, um campo `secret?: 'vine' | 'hollow'` no `LevelDef`, testado antes da paridade. Duas fases por
  mundo, escolhidas a dedo (ex.: Pradaria `farm` e `tallgrass` c0–c2, longe do vão de FOR2-01 no c3). Dono sugerido: dinamica

### LD2-09: Telas planas como padrão nas arenas (LD-09 aberto)
- Lente: Lente do Problema / ritmo luta × plataforma   Camada MDA: dinâmica
- Gravidade: S4   Alcance: ~60 fases   Custo estimado: M
- Evidência: `segments: [[0, 20, 0]]` continua em 77 cenários (`level.ts`, ex.: `road` c4 `:1483`).
- Proposta: sem mudança nesta rodada. Na rodada 3, um elemento de terreno por cenário nas arenas `clearToAdvance`.
  Dono sugerido: dinamica

---

## O que está bom (não estragar)

1. **Ensino da maré na Maré Alta** (`level.ts:1129-1133`): placa e degrau alto no c0, sem inimigo perto, e checkpoint só em chão
   que fica seco na cheia. LD2-02 mantém os c0–c1 de `flooded`/`swamptide` por isso.
2. **`crabs` c0** (`level.ts:1102`): buraco de 2 tiles sem inimigo. É o molde que LD2-01 copia para `shore`/`road`.
3. **Pedras do teto e gêiseres avisam** (poeira, sombra crescendo e 700 ms, `field.ts:134-150`). Por isso dá para usá-los como
   "torção" em `flooded` e `lavatide` sem ferir o P2.
4. **Fases de chave como respiro**: `key1` com 96% de progresso e 1–2 mortes nos robôs da rodada 2, logo depois de `shore`.
5. **O padrão de FOR2-01** (item antes, placa curta, obstáculo no cenário 3–4) cai na posição de "torcer" do Kishōtenketsu
   na maioria das fases. Não mudar a ordem dos cenários dessas fases.
