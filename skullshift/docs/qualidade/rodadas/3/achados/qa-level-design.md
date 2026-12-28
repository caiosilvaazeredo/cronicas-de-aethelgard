# Rodada 3: achados de level design (qa-level-design)

Lentes: Kishōtenketsu (ensinar → desenvolver → torcer → concluir), Theory of Fun (Koster) e Fluxo.
Fontes: `validacao/qualidade/rodada-3/` (`dados.json`, `robos/rel_*.json`, `fases/dossie/`, `fases/capturas/`), coletado no commit
7212a3c; `validacao/coop/v1/` (logs das voltas 2 e 3 do coop); `docs/coop/FASES.md`, `MECANICAS.md` e `TESTES-v1.md`; rodada 2
(`rodadas/2/achados/qa-level-design.md`, `PRIORIDADES.md`, `RELATORIO.md`). Conferi tudo no código atual (working tree, depois de
34ff4c9 e 40ddceb). `git diff 7212a3c HEAD` não mexe em `level.ts` nem em `coopLevels.ts`, então os dados das fases que os robôs
mediram são os de hoje. Não abri o jogo.

**Medida nova desta rodada.** Carreguei `LEVELS`, `BONUS_LEVELS`, `PROLOGUE_LEVELS` e `COOP_LEVELS` de verdade (esbuild com o Phaser
trocado por um stub, no rascunho, fora do repositório) e comparei `segments`+`floats` de cada cenário. Já vale o que vem por
`mirror()` e por espalhamento. Esses números substituem a contagem feita à mão nas rodadas 1 e 2.

**O que a rodada 2 fechou e não repito:** `shore` c0 e `road` c0 (LD2-01, R2-09), o aviso da aranha pendurada (R2-03) e a
`forgegate` c0 sem diabrete (R2-09; mas veja LD3-07). **O que segue aberto e entra abaixo com dados novos:** LD2-02/03 (dentro de
LD3-02), LD2-04 (LD3-03), LD2-06 (LD3-08), LD2-07 (LD3-09) e LD2-08 (LD3-06). LD2-05 (`plankSink` por textura) segue igual:
`sea.ts:349` e `:357` ainda têm 650 ms e 3200 ms fixos, e a proposta da rodada 2 vale como está. LD2-09 (telas planas) fica para
depois.

Convenções: `segments`/`floats` = `[tile, n, h]`, tile de 64 px, 20 tiles por cenário, início no tile 2 (x≈160).

---

### LD3-01 — Coop: a "fonte de forma contra trava" não existe no código, e a forma no chão some em 9 s (5 s na água)
- Lente: Lente do Problema / C1–C2 do GDD-COOP ("toda trava tem saída")   Camada MDA: mecânica
- Gravidade: S1   Alcance: `coop_1` c1 e `coop_2` c2 (passes obrigatórios); `coop_3` c1 tem saída só por acaso   Custo estimado: P–M
- Evidência:
  - `formSources` é declarado em `coopLevels.ts:386-400` e preenchido em `:454`, `:503`, `:543-546` e `:569`, mas **nenhum outro
    arquivo o lê** (`grep -rn formSources src` só acha `coopLevels.ts`). `coopscene.ts` lê só `meta.starts` (`:278`) e
    `meta.points[].exitLine` (`:451`).
  - Forma solta tem prazo: `DROP_TTL = 9000` e `DROP_TTL_WATER = 5000` (`coopscene.ts:71-72`). Passe errado vira item com esse prazo
    (`:726-731`), e encostar no portão também tira a forma e solta o item (`:523-528`).
  - `coop_1` c1: paredão h5 (`coopLevels.ts:53`) que "só a aranha sobe" (FASES.md §0: h5 "nem degrau alcança"; o degrau no ar foi
    proibido em `coop.ts`, MECANICAS:276). A única aranha da fase até ali é a `spider_jumper` do tile 5 (`:55`). Se o passe cair no
    vale e ninguém pegar em 9 s, não existe mais aranha, e a alternativa lenta escrita na própria fase ("se a aranha sumir, a teia
    reaparece no tile 4", `:421`) não acontece.
  - `coop_2` c2: o vão de 5 tiles entre os caixotes "não se pula" (`:157-163`, FASES §3), e só o lagarto nada. O único lagarto é o do
    tile 2 (`:161`). Um passe na água boia 5 s e some, e a saída prometida (`:488`, "o leque reaparece no tile 1") não existe. A volta 2
    do coop já viu esse cenário fechar em fim de jogo: `TESTES-v1.md:211` ("no c2 os robôs entram na água → quedas da dupla → fim de
    jogo").
  - A queda da dupla não recria inimigos (`coopscene.ts:765-777` só mexe no chefe e na fala). A única saída é o fim de jogo, que recomeça
    a fase do zero (`:779-781`).
- Por quê: GDD §7 ("nenhuma fase trava sem saída") e C4 do coop (sempre há um caminho lento). Hoje a dupla fica presa sem aviso e só sai
  perdendo todas as vidas. O desenho de FASES §0 conta com essa fonte, e o pedido 3 de FASES §6 nunca foi feito.
- Proposta: em `coopscene.ts`, a cada passo, para cada `meta.formSources[i]` do cenário atual: a forma está "viva" se algum jogador
  está nela, ou há item dela no chão, ou há passe dela no ar. Com 180 passos seguidos sem ela, `host.spawnItem` no `at` com
  `DROP_TTL`, sem prazo de fonte, e um "!" curto. Nunca no começo da fase. Teste em `coopscene.test.ts`: passe que cai na água em
  `coop_2` c2 → o leque aparece no tile 1 da margem esquerda depois de 180 passos, e nunca enquanto o item ainda boia. Determinístico
  (contagem de passos, sem relógio), para não quebrar o coop online.   Dono sugerido: mecanica

### LD3-02 — 38 fases de plataforma repetem 3 ou mais cenários de uma fase de outro mundo (LD-01, aberto há 3 rodadas)
- Lente: Theory of Fun (Koster) / P3 "cada mundo, uma regra"   Camada MDA: dinâmica
- Gravidade: S2   Alcance: 38 das 90 fases da campanha (fora voo e chaves), em todos os mundos   Custo estimado: G no todo; P–M por família
- Evidência (comparação automática; o chão liso `[[0,20,0]]` sem plataforma não conta como cópia):
  - **47 de 90** fases dos mundos têm ≥ 3 cenários com geometria igual à de uma fase de **outro** mundo. Tirando as 5 de voo (chão
    vazio, de propósito) e as 4 de chave (`eggs`, `goldvein`, `skykey`, `wingkey`, em que o quebra-cabeça vem por cima), sobram **38**.
  - Famílias: **maré** `hightide` = `flooded` = `swamptide` (c0–c4) e `lavatide` c3–c4 (`level.ts:1129-1145`, `:2378-2382`,
    `:2521-2525`, `:1890-1891`); **mar** `undersea` = `deeplagoon` (c0–c4); **1ª fase de mundo** `road` = `woods` = `mineentry`
    (c0–c3) e `swampedge` (c0, c1) (`level.ts:1482-1485`, `:2057-2060`, `:2234-2237`, `:2462-2463`). Quem joga Pradaria e depois
    Bosque, Minas ou Lagoa abre o mundo novo com as mesmas 4 telas. **Corrida e tiro** `webgun` = `forgegun` = `acorngun` =
    `swampgun` = `embergun` = `winggun` (c0–c3, `:1784-1787` e `:3025-3028`). **Vento** `windmill` = `firewinds` = `wingwinds`
    (c0, c1, c3). **Pontes** `webbridge` = `obsidian` = `emberclouds` (c0, c1, c3). **Aldeia/castelo** (`clearToAdvance`)
    `treasury` = `lizardvillage` = `cloudcastle` = `wingcastle` (c0, c1, c3; `:2418-2421` e `:2934-2937`). O cenário
    `[[0,6,0],[8,4,1],[14,6,0]]` sozinho é o c1 de **21 fases**.
  - Nas aldeias e castelos, os três robôs param no mesmo lugar, com mortes "hit" em x 960–1280 (o inimigo do tile 16 do mesmo c0):
    `wingcastle` 17/17/17%, `treasury` 18/15/18%, `lizardvillage` 18/9/17% (`robos/rel_*.json`). É a mesma luta em quatro mundos.
- Por quê: os mundos 3–7 vêm em qualquer ordem, então a repetição cai em quem joga mais. Koster: o padrão já foi aprendido e vira
  tédio. A regra de cada mundo (P3) chega em cima de um chão que o jogador já atravessou.
- Proposta (por ordem de custo e retorno; só dados, `level.ts`):
  1. `flooded` e `swamptide` c2–c4: a tabela pronta de LD2-02 (rodada 2), com maré + pedras do teto e tronco × folha.
  2. A 1ª fase dos mundos: trocar c1–c3 de `woods`, `mineentry` e `swampedge` por telas próprias, com a regra do mundo cedo
     (`woods`: cogumelo do `mushrooms`; `mineentry`: uma pedra do teto, `field.rockfall`; `swampedge`: uma folha `lily` a mais).
  3. Teste novo `src/test/level-dups.test.ts`: conta os cenários (fora `[[0,20,0]]`, voo e chaves) com geometria igual à de uma fase de
     outro mundo e falha se passar de um teto. O teto começa no valor de hoje e cai a cada rodada. Aceite desta rodada: 38 → ≤ 33 fases.
  Dono sugerido: dinamica

### LD3-03 — Teias: aranha pendurada colada ao início, sem placa, e o robô cauteloso não mede o mundo inteiro (LD2-04)
- Lente: Kishōtenketsu (ensinar em lugar seguro) / Playcentric (evidência)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `cave`, `nest`, `webbridge`, `cocoons` (dados); 6 fases das Teias sem medida do cauteloso   Custo estimado: P
- Evidência:
  - Cenário 0, início no tile 2: aranha pendurada no tile 6 em `cave` (`level.ts:349`), 4 em `nest` (`:642`), 3 em `webbridge` e
    4 em `cocoons`. `cave` e `nest` continuam com `placas: 0` (`dados.json`). Captura `fases/capturas/webbridge/c1.jpg`: a 1ª aranha
    fica em cima da 1ª tábua de teia, e a fase ensina ali tábua que afunda, água e aranha na mesma tela.
  - Robô cauteloso: `cave` 2% (travado 16), `nest` 2% (17), `queen` 2% (17), `princes` 4% (15), `cocoons` 2% (14), `webbridge` 9% (9).
    O agressivo e o explorador passam de 30% nessas fases (`robos/resumo.txt`).
  - A trava é do coletor, como dizia LD2-04: `scripts/bots/bot.cjs:34` conta a aranha pendurada em `near`, e `:51` faz o cauteloso
    parar e defender a < 170 px. A prova está em `gun2`: pendurada no tile 11 (x≈736), e o cauteloso para em 16%, ou seja x≈570
    (736 − 170). Assim o PLANO §6 ("cauteloso ≤ 2 mortes") não tem medida em nenhuma fase das Teias.
- Por quê: GDD §7 / Kishōtenketsu. A regra nova precisa de um lugar para ser vista antes de ser cobrada. Desde R2-03 o aviso existe,
  mas a primeira aranha continua a 1–4 tiles do início.
- Proposta: os dados de LD2-04 (`cave` `hangers [6]` → `[12]`, bat 11 → 17, placa "Aranha no teto:\nela cai em quem\npassa por
  baixo!"; `nest` `[4,11,16]` → `[10,16]`), mais `webbridge` c0 `hangers [3,14]` → `[9,14]` (a 1ª tábua fica sem aranha) e
  `cocoons` c0 `[4,16]` → `[9,16]`. Coletor (`bot.cjs:34`): pular inimigos com `hanging`/estado `hang` no cálculo de `near`.
  Aceite: cauteloso ≥ 15% em `cave`, `nest` e `queen`, e travado ≤ 6.   Dono sugerido: dinamica

### LD3-04 — Segredos: Pradaria, Forja e Bosque seguem sem nenhum, e metade dos que existem cai em "corrida e tiro" (LD2-08)
- Lente: Curiosidade / Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 9 mundos (10 segredos de fase)   Custo estimado: P
- Evidência: `GameScene.ts:1732-1736`: segredo só em fase "plain" com `levelIndex % 2 === 0`. `gun` não está na lista de exclusão.
  Rodei a regra sobre `LEVELS`, e os segredos dos mundos caem em: Maré `shore`; Lagoa `swampgun`, `lizardvillage`; Teias `webgun`;
  Minas `gun2`; Céu `sky`, `embergun`, `cloudcastle`; Reino `wingwinds`, `winggun`. **Pradaria, Forja e Bosque: zero.** 5 dos 10
  ficam em fases de corrida e tiro, em que os inimigos não param de chegar (`gun: { every: 2100 }`, `level.ts:890`). É o pior lugar
  para parar e procurar o chão que brilha. Mais dois ficam em arena que só abre com todos derrotados.
- Por quê: GDD §4 ("presentes escondidos") e Lente da Curiosidade. O segredo deve estar num trecho calmo, com pista, em todo mundo.
- Proposta: campo `secret?: 'vine' | 'hollow'` no `LevelDef`. Quando existe, vale no lugar da paridade, e a paridade não vale mais para
  fase com `gun` ou `clearToAdvance`. Escolha a dedo, 1 por mundo onde falta: `tallgrass` (vine), `geysers` c0 ou `obsidian`
  (hollow), `mushrooms` (vine). Tirar de `swampgun`, `webgun`, `embergun` e `winggun`, e pôr em `poisonmarsh`, `darkcave`
  (`hollow`), `meteor`, `wingsgate`. Aceite: teste lista 1–2 segredos por mundo e nenhum em `gun`/`clearToAdvance`.
  Dono sugerido: dinamica

### LD3-05 — Coop: o "respiro" de `coop_3` tem três perigos, um deles em cima do presente
- Lente: Kishōtenketsu (ritmo: respiro antes do ketsu) / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `coop_3` cenário 3   Custo estimado: P
- Evidência: `docs/coop/FASES.md:120` e `:123` ("a visão não tem perigo de propósito: a dupla anda devagar pelas teias e olha para o
  horizonte"). Já o código (`coopLevels.ts:264-270`) põe nesse cenário água em 12 tiles (`segments [[0,4,0],[16,4,0]]`), quatro
  tábuas de teia que afundam 650 ms depois de pisadas (`:222-228`, `sea.ts:349`), uma **aranha pendurada no tile 9** (`:268`) e o
  presente 2 no galho `[9,2,4.5]`, que pede **degrau em cima de tábua que afunda, embaixo da aranha** (`:285`). A tela é a da visão
  do Xamã (`vision: [3,14]`, `:550`). Ninguém lê esse campo nem desenha a figura (achado C2 de `qa-enredo`), então o respiro não
  tem nem a imagem que justificaria andar devagar.
- Por quê: depois do "ten" do c2 (casulo, voltar por quem ficou), o desenho pede uma pausa antes da porta da dupla. Pedir calma e
  olhar o horizonte em cima de tábua que afunda é uma contradição: quem para para ver cai.
- Proposta: tirar `hangers: [9]` de `coop_3` c3. A tábua do meio, `[3,10,3,1]`, passa para `[3,10,3,2]` (h2), com um caixote fixo
  de pedra ou uma ilha `[10,3,2]` em `segments` no lugar dela: é o mirante, onde a dupla para sem afundar, de frente para o tile 14.
  O presente fica onde está (degrau a partir do mirante, que não afunda). A figura entra pelo C2 de `qa-enredo`.
  Dono sugerido: dinamica

### LD3-06 — Coop: o ketsu de `coop_3` é o mesmo quebra-cabeça do ketsu de `coop_1`
- Lente: Theory of Fun (Koster) / Kishōtenketsu (concluir combinando)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `coop_3` c4 (e o fim da campanha a pé do coop)   Custo estimado: P
- Evidência: `coop_1` c4 (`coopLevels.ts:80-86`, `:89-111`) e `coop_3` c4 (`:273-278`, `:281-303`) têm o mesmo chão inteiro, portão
  h5 no tile 12, placas nos tiles 10, 3 ou 4 e 14, chave no 16, porta no 18 e presente num galho h3,5 nos tiles 1–3. Só troca a aranha
  pendurada por um casulo. `coop_2` c0 é a mesma porta da dupla em h1. São 3 das 15 telas a pé do coop. FASES §1 diz que `coop_3`
  ensina passe sob pressão e torce com "quem vai na frente precisa voltar", mas o fim não usa nenhum dos dois.
- Por quê: com só três fases, repetir o fim tira a sensação de conclusão. O ketsu deveria juntar o que a fase ensinou.
- Proposta (só dados): em `coop_3` c4, a chave sai de `[4,16,0]` para um galho de degrau **antes** do portão, `floats` `[6,2,3.5]` e
  `key: [4, 6, 4.5]`. O presente vai para `[4,17,4.5]` sobre um galho `[17,2,3.5]` (a ≥ 5 tiles do portão: confirmar com a régua de
  "8 tiles" de FASES §0, ou deixar o galho em 18). Fica assim: degrau para pegar a chave, depois botão duplo **carregando** a chave
  (quem passa primeiro leva a chave, e o outro precisa ser solto por quem já passou, "goblin volta"). `check-reach` do coop e
  `volta2.cjs` em `coop_3`.   Dono sugerido: dinamica

### LD3-07 — Portões da Forja: a 1ª tela ainda cobra um vão de lava subindo, e o aceite de R2-09 não se confirma
- Lente: Kishōtenketsu (uma regra por vez) / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `forgegate` (1ª fase da Forja)   Custo estimado: P
- Evidência: `level.ts:1854`: c0 = `[[0,7,0],[9,5,1],[16,4,0]]`, com dois vãos de 2 tiles. O primeiro (tiles 7–8) sobe para h1, e o
  gêiser `[0,12,1,3200]` (`:1843`) fica na plataforma de pouso. Robô agressivo da rodada 3: **5 mortes na lava, todas em x 320–640**
  (o 1º vão), e 11% de progresso. O aceite de R2-09 era ≤ 3 mortes na água em x < 1280. Os outros perfis não morrem ali. Pode ser
  variação do robô, mas o mesmo agressivo, que já "pula segurando a direita" (`bot.cjs:45`, `:58`), passa os vãos de mesma largura
  em `road` e `shore`, onde não há degrau de subida.
- Por quê: a placa do c0 ensina o gêiser (`:1854`), mas a tela cobra antes um salto de subida sobre lava. São duas regras na tela de ensino.
- Proposta: c0 `segments: [[0, 9, 0], [11, 5, 0], [16, 4, 1]]` (um vão de 2 tiles no mesmo nível; o degrau h1 no fim, sem vão), e o
  gêiser vai de `[0,12,1,3200]` para `[0,13,0,3200]` (chão h0, depois do pouso). Placa igual. Aceite: agressivo ≤ 2 mortes em x < 1280
  em 2 corridas.   Dono sugerido: dinamica

### LD3-08 — Fuga da Forja: tirolesa e pique ensinados com a lava atrás, sem placa (LD2-06, aberto)
- Lente: Kishōtenketsu / P2 ("morrer é culpa do jogador")   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `chase`   Custo estimado: P
- Evidência: `level.ts:685-690`: `speed: 230`, `delay: 3000`, tirolesa só nesta fase (1ª no c2). `dados.json`: `chase placas 0`.
  Robôs da rodada 3: agressivo 6, cauteloso 3 e explorador 3 mortes, todas na lava, e o cauteloso morre já em x 0–640 (antes do 1º vão).
- Por quê: a regra nova (correr da onda, tirolesa) aparece já com a morte atrás.
- Proposta: a de LD2-06, sem mudança: `sign: [3, 'A lava vem!\nSegure CORRER.']` no c0, `sign: [1, 'Pule na corda\nda tirolesa!']` no
  c2 e `delay` 3000 → 4500. Aceite: cauteloso sem morte em x < 1280.   Dono sugerido: dinamica

### LD3-09 — Corrida e tiro: 9 fases sem placa e 6 com o mesmo chão (LD2-07, aberto)
- Lente: Theory of Fun / Lente do Problema   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `gun1`, `gun2`, `caravan`, `webgun`, `forgegun`, `acorngun`, `swampgun`, `embergun`, `winggun`   Custo estimado: P (1º passo)
- Evidência: `dados.json`: as 9 com `placas: 0`. Seis delas têm c0–c3 idênticos (LD3-02). Robôs: `gun1` explorador com 5 mortes "hit"
  em x 1280–1920, `acorngun` 25/9/24% e `swampgun` cauteloso com 5 mortes em x 320–640. O fluxo de inimigos (`every: 2100`) começa
  sem nenhuma pausa para ler o tiro.
- Por quê: Koster. Atirar sem parar é o mesmo padrão nas 9; a regra do mundo, que daria o padrão novo, não aparece.
- Proposta: 1º passo, `gun1` c0 `sign: [2, 'Segure ATACAR:\ntiro sem parar!']` (EN "Hold ATTACK:\nnonstop fire!"). 2º passo, junto
  com o teste de LD3-02: um elemento do mundo por fase, `webgun` com `hangers` só no c2, `acorngun` com `field.boulders`
  (`boulderTex: 'log_roll'`) no c3 e `embergun` com `field.rockfall` (`fallTex: 'meteor'`) no c3, e c1–c3 próprios em cada uma.
  Dono sugerido: dinamica

---

## O que está bom (não estragar)

1. **`coop_2` c3 é um "ten" de verdade** (`coopLevels.ts:164-171`): a maré cobre a placa rápida, e a forma do lagarto, ganha no c2,
   resolve de novo. Torce com uma peça já aprendida, sem regra nova. É o molde para LD3-06.
2. **As primeiras telas de `shore` e `road` depois de R2-09** (`level.ts:308`, `:1482`): o explorador morre 1 e 0 vezes em `shore`
   e `road`, e as mortes do cauteloso em `shore` são só na luta com o gnoll, depois do pouso (x 960–1280). O vão e o arremessador
   não se misturam mais.
3. **Fases de chave como respiro**: `key1`–`key5`, `farm`, `anvil`, `eggs`, `goldvein` e `skykey` dão 89–96% de progresso no agressivo
   e no explorador, com 0–2 mortes. O ritmo luta → quebra-cabeça entre as fases de ação funciona.
4. **`lavatide` c0–c2 são próprios** (`level.ts:1887-1889`): vãos largos que só a balsa de basalto atravessa. Não é a Maré Alta com
   outra cor. LD3-02 não deve mexer neles.
5. **No coop, cada ponto de dupla tem caminho lento e `exitLine`** (`coopLevels.ts` `points`, `coopscene.ts:451`): o puxão da câmera
   não pula o desafio, e quem é fraco sempre tem uma escada ou uma placa segura. Falta só a fonte de forma (LD3-01) para a promessa
   valer em todo ponto.
