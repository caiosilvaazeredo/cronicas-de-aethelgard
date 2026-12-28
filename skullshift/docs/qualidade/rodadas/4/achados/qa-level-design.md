# Rodada 4: achados de level design (qa-level-design)

Lentes: Kishōtenketsu (ensinar → desenvolver → torcer → concluir), Theory of Fun (Koster) e Fluxo.
Fontes: `validacao/qualidade/rodada-4/` (coleta no commit 0091dcb: `dados.json`, `robos/rel_*.json`, `robos/resumo.txt`,
`fases/dossie/`, `fases/capturas/`), comparada com `validacao/qualidade/rodada-3/` e `rodadas/3/` (achados, PRIORIDADES §4,
RELATORIO "Backlog para a rodada 4"). Li o código da árvore de trabalho atual, que já tem o coop v1.2 e a arte da rodada 3.
Não abri o jogo.

**O que mudou nas fases desde a rodada 3.** `git diff 7212a3c 0091dcb -- src/game/level.ts` só muda o `reef` c0 (R3-09).
`git diff 0091dcb -- src/game/level.ts` é só arte (chão de nuvem em pixel, X das tábuas, partículas): nenhuma geometria nova.
Em `coopLevels.ts`, o coop v1.2 mexe só na placa do `coop_1` c2 e no `coop_2` c2 (vão de 10 tiles, caixotes 5 e 17,
`exitLine` 19). Por isso **LD3-02, LD3-03 (dados), LD3-04, LD3-05, LD3-06, LD3-08 e LD3-09 seguem abertos** e entram abaixo
com os números da rodada 4. O robô mudou em 1e8eb01 (`bot.cjs`: passa por baixo da aranha do teto e pula coral), e isso
explica boa parte da melhora do cauteloso (média 24% → 33%).

**Fechados por medida, sem mudança de fase:** LD3-07 (`forgegate` c0). O aceite era "agressivo ≤ 2 mortes em x < 1280", e
agora o agressivo faz 84% com 2 mortes, as duas depois de x 4480. Nenhum perfil morre em x < 1280. A morte de lá na rodada 3
era variação do robô. O `reef` c0 (R3-09) também melhorou: agressivo 13%/7 → 48%/4, cauteloso 9%/6 → 23%/2.

**Não repito** o que outros testadores desta rodada já escreveram: FOR4-02 (Pico pula o vau novo de arrancada), N23 (placa do
"caixote do meio"), TEC-11 (coop sem robô no pacote), VIS-18 (placa do degrau).

Convenções: `segments`/`floats` = `[tile, n, h]`, tile de 64 px, 20 tiles por cenário (1280 px), início no tile 2 (x≈160).
Robôs: "progresso/mortes" na ordem agressivo, cauteloso, explorador, com 20 s por fase (`scripts/qualidade/coletar.cjs:22`).

---

### LD4-01 — A correção do R2-09 ficou só na `road`: as cópias do c0 em Bosque, Minas e Lagoa ainda põem o inimigo no pouso do 1º vão
- Lente: Kishōtenketsu (ensinar em lugar seguro) / P2 "morrer é culpa do jogador"   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `woods`, `swampedge`, `mineentry` (1ª fase de três mundos)   Custo estimado: P
- Evidência:
  - O c0 `[[0,9,0],[11,9,0]]` (vão de 2 tiles nos tiles 9–10, pouso no 11) é o mesmo em `road` (`level.ts:1579`), `woods`
    (`:2154`), `mineentry` (`:2331`) e `swampedge` (`:2559`). Na `road`, o R2-09 levou o gnoll para o tile 18 (comentário em
    `:1578`, "fora do alcance de quem está na borda do vão"). Nas outras três, o inimigo continua no **tile 15**: `sgnome`,
    `torchgob` e `lizard`.
  - Robô cauteloso, rodada 4: `woods` 9%, **5 mortes na água, todas em x 640–960**; `swampedge` 8%, **5 mortes na água em x
    640–960**. É o vão do c0: o robô para diante do inimigo (`near` < 170 px) e cai. Na `road`, com o gnoll no 18, o mesmo
    robô **não morre na água** (4 mortes "hit" na luta, em x 960–1280). A rodada 3 já mostrava isso: `woods` 10%/3 e
    `swampedge` 8%/4.
  - Contraprova: `wingsgate` (`:3002`) usa o mesmo c0 com o inimigo no 15, mas tem a tábua `[9,2,2]` sobre o vão. Ali o
    cauteloso não morre no c0 (as 3 quedas são em x 1600).
- Por quê: é a 1ª tela de três mundos. Ensina o vão e já cobra a luta na beira dele. O jogador acaba de abrir o mundo novo e
  morre na água por causa de um inimigo que não viu. O defeito foi corrigido uma vez e voltou por cópia, o que também mostra
  o custo de LD4-02.
- Proposta (só dados): nas três fases, o inimigo do c0 vai de `[15, …]` para `[18, …]`, como na `road`. A placa fica onde
  está. Aceite: cauteloso sem morte na água em x < 1280 em `woods`, `swampedge` e `mineentry`.   Dono sugerido: dinamica

### LD4-02 — 38 fases seguem repetindo cenários de outro mundo, e o teste contra cópia não foi criado (LD3-02, 4ª rodada)
- Lente: Theory of Fun (Koster) / P3 "cada mundo, uma regra"   Camada MDA: dinâmica
- Gravidade: S2   Alcance: 38 das 90 fases de mundo (as famílias de LD3-02)   Custo estimado: G no todo; P por família
- Evidência: nenhuma tela de `level.ts` mudou de geometria desde a contagem da rodada 3 (fora o `reef` c0, que não era cópia).
  Contagem direta no código atual: o cenário `segments: [[0, 6, 0], [8, 4, 1], [14, 6, 0]]` aparece **25 vezes** e
  `[[0, 9, 0], [11, 9, 0]]` aparece **7 vezes** (`grep -c` em `level.ts`). Não existe `src/test/level-dups.test.ts` (a
  proposta 3 de LD3-02). LD4-01 e LD4-03 são o efeito prático: um defeito corrigido numa fase continua nas cópias, e a mesma
  luta vale para cinco mundos.
- Por quê: os mundos 3–7 abrem em qualquer ordem, então quem joga mais vê as mesmas telas de novo. A regra do mundo (P3)
  chega em cima de um chão já conhecido.
- Proposta: a de LD3-02, na mesma ordem: (1) `flooded` e `swamptide` c2–c4 (tabela de LD2-02); (2) c1–c3 próprios em `woods`,
  `mineentry` e `swampedge`, com a regra do mundo cedo; (3) o teste de cópias com teto no valor de hoje (38), caindo a cada
  rodada. Aceite desta rodada: o teste existe e o teto é ≤ 33.   Dono sugerido: dinamica

### LD4-03 — Arenas "limpe a área": cinco fases com a mesma sequência de telas e de casas de inimigo, e todas viram parede nos robôs
- Lente: Theory of Fun / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `treasury`, `lizardvillage`, `cloudcastle`, `wingcastle`, `gnomevillage` (e `wingguard`, `magma`,
  `volcano`, que também têm `clearToAdvance`)   Custo estimado: M
- Evidência:
  - c0–c3 iguais nas cinco: chão `[[0,20,0]]` com tábua `[6,3,3]` e inimigos nos tiles 9 e 16; `[[0,6,0],[8,4,1],[14,6,0]]`
    com 10 e 16; `[[0,20,0]]` com um só no 11; `[[0,5,0],[7,6,1],[15,5,0]]` com 9, 12 e 17 (`level.ts:2515-2519`,
    `:2770-2774`, `:2922-2925`, `:3031-3035`; em `gnomevillage`, `:2287-2291`, só o c0 desloca a tábua e os inimigos 2 tiles).
    Só a pele do inimigo muda. A introdução também é a mesma frase
    ("Cada portão só abre quando todos os … caírem"), e a fase tem `placas: 0` (`dados.json`), fora `cloudcastle`.
  - Robôs da rodada 4 nas 8 fases `clearToAdvance`: `volcano` 18/17/18%, `magma` 38/10/18, `gnomevillage` 18/9/17,
    `treasury` 18/25/17, `lizardvillage` 18/12/17, `cloudcastle` 12/18/12, `wingcastle` 17/25/17, `wingguard` 11/15/11. São os
    piores números da campanha fora das tentações. Mortes "hit" concentradas em x 960–1280 (o par de inimigos do fim do c0, com
    o portão atrás): `lizardvillage` 4 de 4 (agressivo e explorador), `wingcastle` 5 de 5 (explorador), `treasury` 4 de 5
    (explorador), `gnomevillage` 4 de 4 (explorador), `wingguard` 4 de 4 (agressivo).
  - Ressalva: com 20 s por fase, uma arena que pede abater todos tende a medir pouco progresso. As mortes no mesmo ponto em
    cinco fases não dependem disso.
- Por quê: Koster. É a mesma luta em cinco mundos, sem uma regra do mundo que a mude. E a 1ª tela já cobra dois inimigos de
  uma vez contra o portão, sem uma tela que ensine "o portão abre quando a área fica limpa" com um inimigo só.
- Proposta: (1) c0 das cinco com **um** inimigo só (o do tile 9) e uma placa curta no tile 4 ("Derrote todos:\no portão
  abre."); o do 16 vai para o c1. (2) Uma variação por mundo em c1–c3, junto com LD4-02: `lizardvillage` com água entre as
  cabanas (`sea`), `gnomevillage` com bolotas (`field.boulders`, `boulderTex: 'log_roll'`), `treasury` com pedra do teto
  (`field.rockfall`), `cloudcastle`/`wingcastle` com nuvem que some. (3) Coletor: 40 s por fase quando há `clearToAdvance`, para
  a medida separar tempo de dificuldade. Aceite: explorador ≥ 30% nas cinco e nenhuma com mais de 3 mortes em x < 1280.
  Dono sugerido: dinamica

### LD4-04 — Cemitério de Ossos: a 1ª tela junta rocha rolando, subida em degraus e um caçador no alto
- Lente: Kishōtenketsu (uma regra por vez no ensino)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `boneyard` (a única fase de rochas da Pradaria)   Custo estimado: P
- Evidência: `level.ts:1627`: o c0 sobe em degraus h0 → h1 → h2 → h3, `gnoll_hunter` no tile 15, em cima. A rocha
  `[0, 18, 3, -1, 3800]` (`:1619`) nasce no alto, à direita, e rola ladeira abaixo para o jogador a cada 3,8 s. Robôs da rodada
  4: **13/9/24%**, com **5/5/4 mortes, todas "hit", em x 320–960** (o c0). Na rodada 3, 11/8/48% e 5/4/2. É a mesma parede
  nas duas rodadas e nos três perfis. `dados.json`: `boneyard placas: 0`. Só a introdução explica a rocha.
- Por quê: a rocha é regra nova (P3), e o c0 cobra três coisas juntas: pular a rocha, subir degraus e lutar com um inimigo
  que espera no topo, de onde a rocha vem. Quem morre não sabe qual das três o matou.
- Proposta (só dados): c0 em chão reto `[[0, 20, 0]]` sem inimigo, com a rocha `[0, 18, 0, -1, 3800]` e a placa
  `sign: [3, 'Rocha rolando:\npule ou golpeie!']`. A ladeira e o `gnoll_hunter` passam para o c1, que hoje é a ladeira ao
  contrário (`:1628`). Aceite: nenhum perfil com mais de 2 mortes em x < 1280.   Dono sugerido: dinamica

### LD4-05 — Fuga da Forja: os três robôs ainda morrem para a onda de lava antes do 1º vão (LD3-08, aberto)
- Lente: Kishōtenketsu / P2   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `chase`   Custo estimado: P
- Evidência: `level.ts:777-778` continua com `speed: 230` e `delay: 3000`. O c0 (`:785`) não tem placa (`dados.json`:
  `chase placas: 0`). Rodada 4: os **três** perfis morrem na lava em x 0–320 (agressivo 1 + 2 em 320–640, cauteloso 1,
  explorador 1), num total de 5/3/3 mortes e 43/32/54%. Na rodada 3, o cauteloso também morria em x 0–640.
- Por quê: a regra nova (fugir da onda e usar a tirolesa) chega com a morte já atrás, antes de o jogador ler a tela.
- Proposta: a de LD2-06 e LD3-08, sem mudança: `sign: [3, 'A lava vem!\nSegure CORRER.']` no c0, `sign: [1, 'Pule na corda\nda
  tirolesa!']` no c2 e `delay` 3000 → 4500. Aceite: nenhum perfil morre em x < 640.   Dono sugerido: dinamica

### LD4-06 — Corrida e tiro: as 9 fases seguem sem placa e com o mesmo chão (LD3-09, aberto)
- Lente: Theory of Fun / Lente do Problema   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `gun1`, `gun2`, `caravan`, `webgun`, `forgegun`, `acorngun`, `swampgun`, `embergun`, `winggun`
  Custo estimado: P (1º passo)
- Evidência: `dados.json`: as 9 com `placas: 0`. `gun1` (`level.ts:981-983`) começa com `every: 2100` e sem pausa. Rodada 4:
  `gun1` cauteloso 18% com 2 mortes "hit" em x 640–1280. Quatro "corrida e tiro" de mundos diferentes dão quase o mesmo
  cauteloso: `webgun` 25%, `forgegun` 25%, `embergun` 25% e `winggun` 25% (`travadoMax` 3 em todas, menos `webgun`). É o sinal
  de que a fase é uma só.
- Por quê: Koster. Atirar sem parar é o mesmo padrão nas 9, e a regra do mundo, que daria o padrão novo, não aparece.
- Proposta: a de LD3-09: 1º passo, `gun1` c0 `sign: [2, 'Segure ATACAR:\ntiro sem parar!']` (EN "Hold ATTACK:\nnonstop
  fire!"); 2º passo, um elemento do mundo por fase (`webgun` com `hangers` no c2, `acorngun` com `field.boulders` no c3,
  `embergun` com `field.rockfall` no c3), junto com o teste de LD4-02.   Dono sugerido: dinamica

### LD4-07 — Teias: o robô agora mede o mundo, e o que sobra é a aranha colada ao início sem placa (LD3-03, metade fechada)
- Lente: Kishōtenketsu (ensinar em lugar seguro)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `cave`, `nest`, `queen` (placas 0); `webbridge`, `cocoons`   Custo estimado: P
- Evidência: a parte do coletor fechou em 1e8eb01. Cauteloso: `cave` 2% → 22%, `nest` 2% → 14%, `queen` 2% → 29%,
  `cocoons` 2% → 28%, `webbridge` 9% → 36%. Os dados da fase não mudaram: `cave` c0 `hangers: [6]` e c1 `[9]` (`level.ts:440-441`),
  `nest` c0 `hangers: [4, 11, 16]` (`:733`), e as três com `placas: 0`. Agora que a medida vale: `nest` cauteloso tem **3
  mortes "hit" em x 640–960** (o c0, sob as aranhas dos tiles 11 e 16), e é o pior número da Teia.
- Por quê: a aranha do teto precisa ser vista antes de cair. Com o 1º `hanger` a 2–4 tiles do início e nenhuma placa, a
  regra é cobrada sem ser ensinada.
- Proposta: os dados de LD3-03, sem a parte do coletor: `cave` `hangers [6]` → `[12]` e placa "Aranha no teto:\nela cai em
  quem\npassa por baixo!"; `nest` `[4,11,16]` → `[10,16]`; `webbridge` c0 `[3,14]` → `[9,14]`; `cocoons` c0 `[4,16]` → `[9,16]`.
  Aceite: cauteloso em `nest` com ≤ 1 morte em x < 1280.   Dono sugerido: dinamica

### LD4-08 — Segredos: Pradaria, Forja e Bosque seguem sem nenhum, e metade cai em "corrida e tiro" (LD3-04, aberto)
- Lente: Curiosidade / Recompensa   Camada MDA: dinâmica
- Gravidade: S3   Alcance: 9 mundos   Custo estimado: P
- Evidência: a regra não mudou: `GameScene.ts:1759-1764`, segredo só em fase `plain` com `levelIndex % 2 === 0`, e `gun` e
  `clearToAdvance` não estão na exclusão. A distribuição é a de LD3-04: nenhum segredo na Pradaria, na Forja e no Bosque, 5 de
  10 em fases de corrida e tiro (`swampgun`, `webgun`, `embergun`, `winggun`, `gun2`).
- Por quê: GDD §4 ("presentes escondidos"). O segredo precisa de trecho calmo, com pista, em todo mundo.
- Proposta: a de LD3-04: campo `secret?: 'vine' | 'hollow'` no `LevelDef`, que vale no lugar da paridade; fora de `gun` e
  `clearToAdvance`. Um por mundo onde falta (`tallgrass`, `geysers` ou `obsidian`, `mushrooms`). Aceite: teste com 1–2 segredos
  por mundo e nenhum em `gun`/`clearToAdvance`.   Dono sugerido: dinamica

### LD4-09 — Coop: o "respiro" do `coop_3` ainda tem aranha pendurada sobre tábua que afunda (LD3-05, aberto)
- Lente: Kishōtenketsu (respiro antes do ketsu) / Fluxo   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `coop_3` c3   Custo estimado: P
- Evidência: o coop v1.2 não mexeu no `coop_3`. O c3 segue com `segments [[0,4,0],[16,4,0]]` (água em 12 tiles),
  `hangers: [9]` (`coopLevels.ts:278`) e o presente 2 sobre o galho do tile 9, que pede degrau em cima de tábua de teia que
  afunda. `docs/coop/FASES.md` §4 continua dizendo que a visão "não tem perigo de propósito".
- Por quê: depois do "ten" do c2, o desenho pede uma pausa antes da porta da dupla. Quem para para olhar cai.
- Proposta: a de LD3-05: tirar `hangers: [9]` e trocar a tábua do meio por uma ilha fixa (`[10,3,2]` em `segments`), que vira o
  mirante. Conferir com `scripts/coop/` (robô de dupla) antes e depois.   Dono sugerido: dinamica

### LD4-10 — Coop: o fim do `coop_3` é o mesmo quebra-cabeça do fim do `coop_1` (LD3-06, aberto)
- Lente: Theory of Fun / Kishōtenketsu (concluir combinando)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `coop_3` c4 (o fim da campanha a pé do coop)   Custo estimado: P
- Evidência: sem mudança no v1.2. `coop_3` c4 tem chão inteiro, portão h5 no tile 12 (`coopLevels.ts`, `gates: [[4, 12, 0, 5,
  'g4']]`), chave `[4, 16, 0]` e porta `[4, 18, 0]`, como o `coop_1` c4. O `coop_3` ensina passe sob pressão e "quem vai na
  frente volta", e o fim não usa nenhum dos dois.
- Por quê: com três fases, repetir o fim tira a sensação de conclusão. O ketsu deve juntar o que a fase ensinou.
- Proposta: a de LD3-06: a chave sobe para um galho de degrau **antes** do portão (`floats [6,2,3.5]`, `key: [4, 6, 4.5]`), e o
  botão duplo passa a ser feito carregando a chave. `check-reach` do coop e o robô de dupla no `coop_3`.   Dono sugerido: dinamica

### LD4-11 — Copas do Bosque: o agressivo cai no rio na 1ª tela em duas rodadas seguidas, e a fase não tem placa
- Lente: Kishōtenketsu / Fluxo   Camada MDA: dinâmica
- Gravidade: S4   Alcance: `treetops`   Custo estimado: P
- Evidência: `level.ts` (`treetops` c0): chão `[[0,6,0],[16,4,0]]` com tábuas `[5,3,2]`, `[9,3,3]` e `[13,3,2]` sobre o rio.
  Agressivo: rodada 3, 8% e 5 mortes; rodada 4, **9% e 6 mortes, todas na água em x 320–960**. O explorador passa (61%), e o
  cauteloso cai mais adiante (x 1280–1600). `dados.json`: `treetops placas: 0`.
- Por quê: quem corre e pula com tudo passa da tábua de 3 tiles na subida para h3 e cai no rio. Isso é parte do desafio, mas
  na 1ª tela da fase, sem placa, a regra "o caminho é por cima" só aparece na introdução.
- Proposta: `sign: [2, 'De copa em copa:\nsem correr!']` no c0 e a tábua do meio de `[9,3,3]` para `[9,4,3]` (uma margem a mais
  para o pouso). Aceite: agressivo ≤ 3 mortes em x < 1280.   Dono sugerido: dinamica

---

## O que está bom (não estragar)

1. **Coop v1.2, `coop_2` c2** (`coopLevels.ts:161-172`): o 1º caixote encostado na margem e o 2º encostado na saída tiram os
   dois saltos que não tinham a ver com o quebra-cabeça (a saída do caixote "falhou 3 de 5", FASES §3). Sobra só o desafio do
   passe. O vão de 10 tiles segue a régua de FASES §0. Problemas que ficam: só o Pico (FOR4-02) e a placa (N23).
2. **`road` c0 depois do R2-09** (`level.ts:1579`): o cauteloso não morre na água, e as mortes são na luta, depois do pouso. É o
   molde de LD4-01.
3. **`reef` c0 depois do R3-09** e **`forgegate` c0**: nenhum perfil morre em x < 1280 no `forgegate`, e o recife foi de 7 para
   4 mortes no agressivo. As duas primeiras telas agora ensinam uma coisa por vez.
4. **Fases de chave e salas bônus como respiro**: `key1`–`key5`, `farm`, `anvil`, `eggs`, `goldvein`, `skykey`, `wingkey` e as
   salas bônus (`hollowtree`, `sheeppen`, `cocoonhall`, `goldpocket`, `cloudnest` e outras) dão 89–96% e 0–2 mortes no agressivo
   e no explorador. O ritmo luta → quebra-cabeça entre as fases de ação funciona. Não pôr
   inimigo nelas.
5. **`lavatide` c0–c2** seguem próprios (só a balsa de basalto atravessa). LD4-02 não deve mexer neles.
