# Rodada 1 — achados de level design (qa-level-design)

Lentes: Kishōtenketsu (ensinar → desenvolver → torcer → concluir), Theory of Fun (Koster), Fluxo.
Fontes: `validacao/qualidade/rodada-1/` (`dados.json`, `robos/`, `fases/dossie/`, `fases/capturas/`) e
`src/game/level.ts`, `src/scenes/GameScene.ts`, `src/game/escape.ts`. Não rodei o jogo.

Aviso sobre a evidência dos robôs: cada fase rodou só 6 s (`resumo.md`), então o progresso médio é de
10–19% e nenhum robô terminou nenhuma fase. Os números servem para ver o **começo** das fases (o lugar
onde se ensina), não o meio nem o fim.

---

### LD-01 — Fases inteiras copiadas de um mundo para outro (mesmas telas de chão)
- Lente: Theory of Fun (Koster) / Lente da Curiosidade   Camada MDA: dinâmica
- Gravidade: S2   Alcance: ~30 fases em 8 mundos   Custo estimado: G (mas dá para fazer por família)
- Evidência: comparei os `segments`+`floats` de cada cenário em `src/game/level.ts`. Famílias idênticas:
  - **Maré Alta = Mina Alagada = Maré do Pântano**: os 5 cenários iguais (hightide `level.ts:1129-1144`,
    flooded `:2374-2378`, swamptide `:2517-2521`); a Maré de Lava repete 2 dos 5 (`:1886-1887`).
  - **Caverna Submarina = Lagoa Funda**: os 5 cenários iguais (undersea `:1280-1284`, deeplagoon `:2614-2618`).
  - **Pontes de Teia = Ponte de Obsidiana = Nuvens de Brasa**: 4 cenários iguais
    (webbridge `:1689-1692`, obsidian `:1978-1981`, emberclouds `:2726-2729`).
  - **Moinho = Ventos de Fogo = Ventos do Reino**: 4 cenários iguais (windmill `:1626-1629`,
    firewinds `:2805-2808`, wingwinds `:2992-2995`).
  - **Estrada = Bosque = Entrada da Mina** (+ Beira da Lagoa em 2): road `:1479-1482`, woods `:2053-2056`,
    mineentry `:2230-2233`, swampedge `:2458-2461`.
  - **Chegada dos reis**: gnollking, gnomeking, goblinking e lizardking usam as mesmas 2 telas
    (`:1645-1646`, `:2201-2202`, `:2435-2436`, `:2684-2685`).
  - O cenário `[[0,6,0],[8,4,1],[14,6,0]]` aparece em 22 cenários de 20 fases diferentes.
  - Dossiê: `fases/dossie/hightide.md` (cenários 0–4) é o mesmo desenho que swamptide/flooded.
- Por quê: P3 "Cada mundo, uma regra" e Koster: diversão é aprender um padrão novo; quando o jogador
  reconhece o mesmo terreno com outra paleta, o padrão já acabou e vem o tédio. Como os mundos 3–7 são em
  qualquer ordem, quem joga a Lagoa depois das Minas faz a mesma fase de maré pela terceira vez.
- Proposta: manter a original no primeiro mundo em que aparece (Maré, Pradaria) e, nas cópias,
  redesenhar ao menos os cenários 2 a 4 (o "desenvolver" e o "torcer"), juntando a maré/tábua com o
  mecanismo do mundo da cópia (ex.: Mina Alagada = maré + escuridão/tochas; Maré de Lava = maré + gêiseres;
  Maré do Pântano = maré + folhas que afundam). Começar pelas cópias inteiras (flooded, swamptide,
  deeplagoon). Dono sugerido: dinamica

### LD-02 — A "regra do mundo" de Teias, Céu, Lagoa e Forja é a tábua/maré da Maré com outra textura
- Lente: Kishōtenketsu / P3   Camada MDA: mecânica
- Gravidade: S2   Alcance: 13 fases em 5 mundos   Custo estimado: M
- Evidência: o mesmo sistema `sea.planks` ("afunda logo depois de pisado") só troca `plankTex`:
  wreck (Maré), webbridge `plankTex: 'web_plank'` (`level.ts:1669`), obsidian `'obsidian_plank'`,
  emberclouds `'cloud_plank'`, lilypads/swampedge `'lily'`, logriver. As placas dizem a mesma frase:
  "Pontes de teia: não pare em cima!" (`:1689`) e "Folhas afundam: não pare em cima!" (lilypads).
  A maré com caixotes (`sea.tide`+`crates`) vira lava (`lavatide`, `crateTex: 'basalt'`), água da mina
  (`flooded`) e pântano (`swamptide`, `crateTex: 'log_float'`). Os casulos de cocoons são as águas-vivas
  da Maré (`jellyTex`). Os canhões da Maré voltam em obsidian e emberbees. No `dados.json`, o Céu de Brasa
  não tem nenhum mecanismo próprio (sky só tem `ember`, que é visual).
- Por quê: GDD P3 promete "teias", "lava", "vento" como regras novas; hoje a teia se comporta igual à
  tábua do naufrágio. O jogador não aprende nada novo (Koster) e a fantasia do mundo (GDD §6, Descoberta)
  fica só na pele.
- Proposta: dar a cada textura UMA propriedade diferente, por parâmetro no `SeaDef` da tábua:
  teia = estica e arremessa para cima ao pisar (mola fraca) antes de romper; folha = afunda devagar e
  volta à tona; nuvem de brasa = some e reaparece em ciclo visível; obsidiana = racha em 2 tempos
  (aviso de cor). A placa de cada uma diz a diferença. Dono sugerido: mecanica

### LD-03 — Nove fases de "Corrida e tiro" iguais, uma por mundo, sem placa nem mecanismo do mundo
- Lente: Theory of Fun / Lente do Problema   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 9 fases (gun1, gun2, caravan, webgun, forgegun, acorngun, swampgun, embergun, winggun)   Custo estimado: M
- Evidência: o intro é a mesma fórmula "Corrida e tiro! … não param de chegar / sem parar"
  (`level.ts:885, 904, 1592, 1775, 1932, 2140, 2626, 2770, 3017`). Os cenários se repetem entre elas:
  `[[0,4,1],[6,8,0],[16,4,0]]+floats[[14,2,2]]` em 9 fases, `[[0,7,0],[9,3,2],[14,6,0]]` em 7,
  `[[0,20,0]]+floats[[7,3,3]]` em 6. `dados.json`: todas com `placas: 0`, e só forgegun (gêiser) e
  swampgun (maré) usam algo do mundo. O coletor nem lista `gun` em `mecanismos` (`scripts/qualidade/coletar.cjs:60`).
- Por quê: o mesmo padrão volta 9 vezes; depois da 2ª já não há o que aprender. Falta o "torcer".
- Proposta: cada fase de tiro usa o mecanismo do seu mundo em 2 cenários (teias = pendurados que caem
  na linha de tiro; vento = corrente que joga os ossos para cima; escuridão = só vê perto da tocha), e uma
  placa no cenário 0 da primeira (gun1): "Segure ATACAR: tiro". Dono sugerido: dinamica

### LD-04 — Fuga da Forja ensina a tirolesa e o pique sob ameaça de morte, sem placa
- Lente: Kishōtenketsu (ensinar em lugar seguro) / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: chase (Forja) e quem entra na Forja cedo   Custo estimado: P
- Evidência: a tirolesa só existe nesta fase (`zips` só aparece em `level.ts:688`), e o primeiro uso é
  sobre um lago de lava que só ela cruza (`level.ts:696-697`, cenário 2). `dados.json`: chase `placas: 0`.
  A onda corre a `230 × (1 ± 0,2)` px/s (`escape.ts:159-160`), ou seja até 276 px/s, acima da corrida
  normal de 240 px/s (`sensacao.json` corrida) — só o pique (384 px/s) garante folga, e nada na fase
  manda segurar o pique. Robôs: agressivo 2 mortes em 6 s (5% de progresso), cauteloso 1 (`robos/rel_*.json`, chase).
- Por quê: P2 "morrer é culpa do jogador" exige que o jogador saiba o que fazer; aqui a regra nova
  (tirolesa) e a exigência (pique) aparecem já com a lava atrás.
- Proposta: placa no cenário 0 "Segure CORRER!" e outra no cenário 2 antes da tirolesa ("Pule na corda");
  na primeira tentativa, `delay` de 3000 → 4500 ms. Dono sugerido: dinamica

### LD-05 — Pradaria, Forja e Bosque não têm nenhum segredo (regra por paridade do índice)
- Lente: Lente da Curiosidade / Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 3 mundos inteiros (30 fases)   Custo estimado: P
- Evidência: `GameScene.ts:1374-1375` só põe pé de feijão/passagem em fase "plain" (sem field, sea,
  puzzle, boss, haunt, chase, shmup…) **e** com `levelIndex % 2 === 0`. Cruzando com `dados.json`, as fases
  que passam são: Maré só shore; Pradaria nenhuma; Forja nenhuma; Bosque nenhuma; Minas só gun2;
  Teias só webgun. `secretItem` existe numa fase só (cave, `level.ts:343`).
- Por quê: GDD §4 (laço da fase) promete "presentes escondidos"; com a regra atual, a existência de
  segredo depende da posição da fase no array, não do design. Mundos inteiros sem nada para achar matam a
  curiosidade.
- Proposta: trocar a paridade por uma lista explícita (2 fases por mundo, escolhidas a dedo) ou um campo
  `secret?: 'vine' | 'hollow'` no `LevelDef`, e permitir segredo em fases `field`/`sea` com chão seco. Dono sugerido: dinamica

### LD-06 — Teias: aranha pendurada logo em cima do início, sem placa; o robô cauteloso fica parado
- Lente: Kishōtenketsu (ensinar) / Fluxo (ansiedade)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 5 fases das Teias (cave, nest, webbridge, cocoons, queen)   Custo estimado: P
- Evidência: robô cauteloso com 2% de progresso e `travadoMax` 4–5 em cave, nest, webbridge, cocoons e
  queen (`robos/rel_cauteloso.json`); em nenhum outro mundo ele trava assim no começo. O início é o tile 2
  e há `hangers` no cenário 0 em todas: nest `[4, 11, 16]` (`level.ts:641`), cave `[6]` (`:348`),
  webbridge `[3, 14]` (`:1689`), cocoons `[4, 16]`, queen `[6, 12, 17]` (`:660`). Cave e nest têm `placas: 0`
  (`dados.json`); só o intro avisa ("Olhe para cima").
- Por quê: a ameaça nova (cai de cima) é a primeira coisa do mundo, a 2 tiles do herói, sem um lugar
  seguro para observar o padrão antes. Como Teias pode ser o 3º mundo, é a primeira vez que o jogador vê.
- Proposta: no cenário 0 de cave, tirar o pendurado de perto do início (primeiro em tile ≥ 9) e pôr
  placa "Aranha no teto: passe rápido ou golpeie para cima"; em nest, primeiro pendurado em tile ≥ 8. Dono sugerido: dinamica

### LD-07 — A primeira fase do mundo 1 começa com buraco mortal, inimigo que arremessa e item, tudo junto
- Lente: Kishōtenketsu / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: shore (primeira fase da campanha depois do prólogo)   Custo estimado: P
- Evidência: shore cenário 0 = `mirror(SHORE_R2)` → chão `[0,6] [7,2] [12,8]` (`level.ts:293, 307`), início
  no tile 2 (`:320`): o 1º buraco ("cair nele mata", `:298`) está a 4 tiles, o gnoll do tile 13 arremessa
  osso (`fases/capturas/shore/c1.jpg`, osso no ar) e há uma crista no tile 4. Robô cauteloso: 2 mortes em
  6 s com 7% de progresso; agressivo também 2 (`robos/rel_*.json`, shore). A única placa da fase está no
  cenário 2 e ensina o contra (`:311`).
- Por quê: GDD §7 quer o mundo 1 como ensino; o primeiro cenário mistura três coisas novas e mata antes
  de ensinar. Além disso, shore é feita de 2 moldes espelhados (`c1.jpg` é o espelho de `c5.jpg`).
- Proposta: cenário 0 com chão contínuo (sem buraco) e o gnoll mais longe (tile 16), crista no tile 6;
  o primeiro buraco no cenário 1. Trocar o cenário 4 por um desenho novo em vez de `SHORE_R2`. Dono sugerido: dinamica

### LD-08 — As 5 fases de voo ficam fora do teste: robôs com 0% e "travados" em todas
- Lente: Playtesting (Fullerton)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: plane, flight, skyroute, stormflight, duskflight (4 delas no Reino das Asas)   Custo estimado: P
- Evidência: `robos/resumo.txt` "POUCO PROGRESSO E PARADO": plane, flight, stormflight, duskflight (3 perfis),
  skyroute (2). Progresso 0 e `travadoMax` 7–14 em todas (`rel_*.json`). O robô mede progresso pelo `x` do
  herói (`scripts/bots/bot.cjs:96, 108`), mas no voo a tela rola sozinha — o 0% é do medidor, não da fase.
- Por quê: a meta do PLANO §6 ("0 fases travadas, exceto as listadas") está sendo violada por fases que
  ninguém listou; e 4 de 10 fases do Reino das Asas ficam sem nenhuma evidência de dificuldade.
- Proposta: no robô, medir o voo pelo rolamento da câmera (ou tempo vivo ÷ duração) e listar o voo como
  exceção no PLANO até lá. Dono sugerido: dinamica

### LD-09 — Telas planas demais: 77 cenários são chão liso de ponta a ponta
- Lente: Lente do Problema / ritmo luta × plataforma   Camada MDA: dinâmica
- Gravidade: S4   Alcance: ~60 fases   Custo estimado: M
- Evidência: o cenário `segments: [[0,20,0]]` (sem nada) aparece 77 vezes em `level.ts` (ex.: webbridge
  cenário 4 `:1693`, cocoons `:1761, 1765`, magma `:2034-2036`, lizardvillage `:2671-2673`, wingguard 14 vezes).
  Nas fases `clearToAdvance` (gnomevillage, lizardvillage, treasury, wingcastle, cloudcastle) quase todos os
  cenários são planos ou o molde `[[0,5,0],[7,6,1],[15,5,0]]` (9 fases).
- Por quê: tela plana é bom descanso depois de um trecho difícil (o "concluir"), mas aqui é o padrão; a
  luta fica sem terreno para decidir (subir, usar degrau, fugir do arremesso) e as fases de arena se parecem.
- Proposta: nas arenas `clearToAdvance`, dar a cada cenário um elemento de terreno (degrau, plataforma
  alta, buraco curto) e deixar o chão liso só no cenário que vem depois do trecho mais difícil. Dono sugerido: dinamica

---

## O que está bom (não estragar)

1. **Ensino da maré na Maré Alta**: o cenário 0 tem a placa "A maré sobe! Fique no alto" no tile 3 com
   um degrau alto logo ao lado (`level.ts:1129-1133`) e o checkpoint só avança para chão que fica seco na
   maré cheia (`GameScene.ts:1090-1093`). É o modelo de "ensinar em lugar seguro".
2. **Checkpoints frequentes**: na entrada de cada cenário e a cada 320 px de chão (`GameScene.ts:1024-1026,
   1094-1095`); morrer custa pouco e não quebra o ritmo.
3. **A onda da Fuga da Forja avisa antes de acelerar**: fase "gather" com "A ONDA ESTÁ CRESCENDO!" e a onda
   crescendo antes do "surge" (`escape.ts:154-158`), e brilho na borda quando está fora da tela. O problema
   do LD-04 é só o ensino, não o sistema.
4. **Fases de chave e porta** (key1–5, eggs, anvil, skykey…) são as que os robôs mais avançam sem morrer
   (30–59% e 0 mortes, `rel_*.json`) e funcionam como descanso entre fases de luta dentro de cada mundo.
5. **Placas curtas e no começo**: quando existem, ficam nos tiles 2–5 do cenário 0 e têm uma frase
   (webbridge, lilypads, deck, cocoons), sem disputar a tela com as falas.
