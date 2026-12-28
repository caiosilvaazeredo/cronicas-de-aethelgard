# Rodada 4: achados de qa-formas (as 11 formas)

Lentes: Interesting choices (Sid Meier), pilar P1 (virar o inimigo), Theory of Fun (Koster). Inclui o coop (pilar C2).
Fontes: `validacao/qualidade/rodada-4/` (coleta no commit 0091dcb: `dados.json`, `sensacao.json`, `fases/`, `capturas/telas/`;
`robos/` **parcial**: 17–18 fases por perfil no momento da leitura, o resto ainda rodando) e o código da árvore de trabalho
(coop v1.2 e arte rodada 3, ainda sem commit). Não abri o navegador.

**Situação do backlog.** O RELATORIO da rodada 3 mandou FOR3-01, -02 e -04 para "rodadas grandes de formas" e FOR3-05 a -10 para o
polimento em lote. Conferi:
- `git diff 0091dcb -- src/game/characters.ts src/game/abilities.ts src/game/coopscene.ts` está vazio; em `Fighter.ts` só mudaram a
  poeira e as etiquetas/anel em pixel (`Fighter.ts:1004-1021`). As formas em `dados.json` da rodada 4 são idênticas às da rodada 3
  (diff vazio), e as 132 fases têm os mesmos itens, placas, inimigos e cenários (diff vazio). **Nada de FOR3-01, -02, -04 a -10 mudou.**
- **FOR3-03 foi resolvido em parte pela v1.2**: o vau do `coop_2` c2 passou de 5 para 10 tiles (`coopLevels.ts:164-166`,
  `segments: [[0, 5, 1], [19, 1, 1]]`, caixotes 5 e 17), e `docs/coop/FASES.md:35-41` refez a régua com o pique (582 px de centro contra
  610). O pique e o pulo duplo não pulam mais. Fica aberta só a arrancada do Pico (FOR4-02).

Os itens abaixo repetem os abertos com a evidência nova e as linhas atuais (o `level.ts` andou ~100 linhas com o chão de nuvem).

---

### FOR4-01 — Oito formas seguem sem obstáculo; os robôs da rodada 4 terminam tudo de caveira
- Lente: Interesting choices / Theory of Fun   Camada MDA: dinâmica
- Gravidade: S2   Alcance: 8 formas, 7 mundos   Custo estimado: M
- Evidência: `rodada-4/dados.json → fases`: 108 de 132 fases sem item (mesmo número da rodada 3). Só `moss` (`src/game/level.ts:2274`),
  `cloudcastle` (`level.ts:2927-2928`) e `wingguard` (`level.ts:3132`) pedem forma. `rodada-4/robos/rel_*.json` (parciais, 53 relatórios):
  `forma: "skull"` em todos; o agressivo chega a 94% de `sky` (a fase do mel) de caveira. `fases/dossie/hightide.md`: o c2 põe o arpão
  (`itens harpoon`), mas nenhum cenário da fase pede o salto do tubarão (`GameScene.ts:1316-1319`); na captura
  `fases/capturas/hightide/c3.jpg` o arpão está largado sobre a placa enquanto Ossian diz "eu no meio, sem saber nadar", e a maré se vence
  ficando no alto, de caveira.
- Por quê: P1, "a forma certa abre o caminho; nenhuma forma é inútil". Sem pergunta da fase, trocar não é escolha. Estética: Descoberta.
- Proposta: a tabela de FOR2-01/FOR3-01, com as linhas de hoje: `tallgrass` `level.ts:1671` (goblin), `hightide` `:1204` (tubarão:
  uma ilha só alcançável pelo salto da água no c3 ou c4), `forgegate` `:1934` (diabrete), `sky` `:474` (abelha, junto com FOR4-04),
  `boneyard` `:1611` (gnoll), `treetops` `:2189` (gnomo), `anvil` `:2090` (minotauro), `darkcave` `:1801` (tocha; tirar a de `volcano`
  `:515`). Se não couber tudo, as 5 só de dados primeiro (goblin, tubarão, abelha, tocha, diabrete).   Dono sugerido: dinamica + mecanica

### FOR4-02 — Coop: o Pico atravessa o vau novo de arrancada; o passe obrigatório do `coop_2` continua opcional para ele
- Lente: Interesting choices / pilar C2   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `coop_2` c2 (o único passe obrigatório sobre água) e todo vão futuro do coop   Custo estimado: P
- Evidência: o próprio documento novo admite: `docs/coop/FASES.md:39-41` ("A arrancada do Pico (+180 px por arrancada, até 2 no ar:
  793 e 955 px) passa de qualquer vão que caiba num cenário: é regra, não fase") e a linha da checagem `FASES.md:216` ("**exceto Pico com
  arrancada**"); o mesmo no comentário de `coopLevels.ts:18-20`. O Pico é o goblin inteiro: `coopscene.ts:111`
  (`COOP_BASE_CHAR = { pico: 'goblin', ... }`) e `Fighter.ts:566-567` (arrancada ao começar o pique, sem testar o chão). `COOP_KIT_DROP`
  (`coopscene.ts:118`) tira picareta e cambalhota, mas não a arrancada. Na prática: a Bolota pega o leque e nada, o Pico pula 793 px
  sobre um vão de 640 + 30; ninguém passa nada.
- Por quê: GDD-COOP C2 ("a forma precisa estar com o jogador do outro lado"). Metade das divisões de papel no vau dispensa o passe, que é
  a mecânica central do modo. A v1.2 já pagou o custo de alargar o vau; sem esta linha, o alargamento só vale para a Bolota.
- Proposta: no coop, Pico sem `dash` (no `spawnPlayer` de `coopscene.ts:333`, uma cópia do `goblin` com `dash: false`, ou
  `COOP_KIT_DROP` ganhar um filtro de passiva). É o que `FASES.md` §6.10 sugere e o que `MECANICAS.md:492` já descreve ("nenhum dos dois
  ... pula alto sozinho"). Medir depois no robô de dupla do vau. Entra no hash? Não: é o `CharDef` na criação, igual nos dois aparelhos.
  Dono sugerido: mecanica (coop)

### FOR4-03 — A Picareta chega 6 fases antes do primeiro paredão da aranha (FOR3-02 aberto)
- Lente: Interesting choices / Lente do Problema   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `moss`, `cloudcastle`, toda fase depois de `key4`   Custo estimado: P
- Evidência: `src/game/abilities.ts:54-55` (`after: 'key4'`, "a caveira sobe sozinha pela parede, como a aranha"); `Fighter.ts:643`
  (`d.climb || this.abilities.has('pickaxe')`, sem limite de altura). Os dois paredões de aranha (`level.ts:2274`, "Paredão: a aranha
  escala", e `:2928`, "Muralha: escale com a aranha!") vêm depois. O coop já tirou a picareta pelo mesmo motivo (`coopscene.ts:118`).
- Por quê: a aranha nasce obsoleta. P1 ferido.
- Proposta: FOR2-02/FOR3-02: picareta sobe no máximo 2 tiles a partir de onde crava (`climbFromY` em `updateClimb`); texto de
  `abilities.ts:55` "crava e sobe um pouco (2 blocos)".   Dono sugerido: mecanica

### FOR4-04 — A abelha segue sem poder e com o pior golpe (FOR3-04 aberto)
- Lente: Interesting choices / Fantasia   Camada MDA: mecânica
- Gravidade: S2   Alcance: Céu de Brasa, versus   Custo estimado: P
- Evidência: `rodada-4/dados.json → formas.bee`: `reach 58` (o menor), `from 5` a 18 fps (278 ms), sem `fly` (`characters.ts:230-241`).
  O mel só aparece em `sky` (`1:honey`, `2:honey`); robôs da rodada 4 em `sky`: 94% / 35% / 49% de progresso, todos de caveira.
- Por quê: bicho alado que não voa e bate pior que a caveira: pegar o mel piora o jogador. É a forma inútil que o P1 proíbe.
- Proposta: `fly: 1000`, alcance 58 → 72, `from` 5 → 4. A dica de voo sai de graça (`GameScene.ts:3538-3539`).   Dono sugerido: mecanica

### FOR4-05 — Sete formas sem dica na transformação; a Lagoa ainda dá ao lagarto a passiva do goblin (FOR3-05 aberto)
- Lente: PLAY / Curiosidade   Camada MDA: estética
- Gravidade: S3   Alcance: 1ª vez de goblin, tubarão, diabrete, tocha, gnoll, gnomo, minotauro, abelha   Custo estimado: P
- Evidência: a dica só existe para `fly`, `climb` e `swim` (`GameScene.ts:3538-3544`, as outras recebem `''`). A arrancada
  (`Fighter.ts:566`) e o salto do tubarão (`GameScene.ts:1316-1319`) nunca são ditos. "Pique dá arrancada" na placa do lagarto
  (`level.ts:3217`) e "Toca duas vezes na direção e segura: arrancada!" (`src/data/lore.ts:1564`). Goblin e abelha não têm sonho nem Prova.
- Por quê: só se escolhe uma forma que se entende (P1, Descoberta). O salto do tubarão é a resposta da Maré e ninguém conta.
- Proposta: tabela `SHIFT_TIP` em `GameScene.ts:3538` (goblin "PIQUE: arrancada, vale no ar"; tubarão "Caia na água: ela te lança";
  diabrete, tocha, gnoll, gnomo, minotauro com uma linha). "arrancada" → "corrida" em `level.ts:3217` e `lore.ts:1564`.
  Dono sugerido: estetica (texto no `i18n-<dono>.json`)

### FOR4-06 — O texto promete "arco" no osso e na bolota, que sobem 26 e 35 px (FOR3-06 aberto)
- Lente: Theory of Fun / PLAY   Camada MDA: mecânica
- Gravidade: S3   Alcance: `p_pradaria`, `p_bosque`, Provas, Bosque, versus, `coop_boss`   Custo estimado: P
- Evidência: `characters.ts:156` (osso `arc: { vy: -150, g: 430 }`) e `:433` (bolota `vy: -190, g: 520`). Promessas: `level.ts:3207`
  ("o osso em arco passa por cima"), `lore.ts:1578-1579` ("sobe alto e cai quicando", "em arco alto"), `coopLevels.ts:336`
  ("arremesso em arco"). A Bolota do coop atira essa mesma bolota (`coopscene.ts:111`, `bolota: 'gnome'`) e `MECANICAS.md:492` a chama
  de "bolota em arco".
- Por quê: gnoll, gnomo e tubarão viram três tiros quase retos (um padrão só) e a placa mente.
- Proposta: bolota `arc: { vy: -520, g: 900 }` (topo ≈ 150 px); tirar "quica" e "passa por cima". Conferir no versus e no troll do coop
  (a Bolota base também muda).   Dono sugerido: mecanica

### FOR4-07 — Minotauro: o golpe "forte" vale o mesmo que o de qualquer forma (FOR3-07 aberto)
- Lente: Interesting choices / ludonarrativa   Camada MDA: mecânica
- Gravidade: S3   Alcance: Forja, `p_forja`, Provas, versus, coop   Custo estimado: P
- Evidência: `dados.json → formas.minotaur`: speed 200 (a menor), golpe no quadro 6 a 14 fps (429 ms, o mais lento). História:
  `GameScene.ts:2392` (`power = ... dungeon?.power ?? 1`, igual para todos). Coop: `coopboss.ts:73,202` (`formDmg: 2` para toda forma).
  Placa: `level.ts:3231` ("golpe lento e forte").
- Por quê: a forma mais lenta não paga nada em troca. Escolha sem custo-benefício não é escolha.
- Proposta: `power = 2` quando `baseOf(killer.def) === 'minotaur'` fora da dungeon (1 linha em `GameScene.ts:2392`); coop `formDmg` 3
  só para o minotauro.   Dono sugerido: mecanica

### FOR4-08 — O goblin segue dominante (alcance 112 e bate atrás) e é a base do Pico (FOR3-08 aberto)
- Lente: Interesting choices / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: campanha, versus, coop   Custo estimado: P
- Evidência: `dados.json → formas.goblin`: `reach 112` (o maior das 11), `back 70`, `from 2` (125 ms), mais a arrancada.
  `characters.ts:182`. `MECANICAS.md:22` e `:492` descrevem o Pico com "lança curta, alcance ~70 px".
- Por quê: com a lança melhor em combate e travessia, a reserva guarda sempre ela; no coop o Pico já começa melhor que as formas que
  recebe no passe (C2).
- Proposta: `goblin.melee.back` 70 → 30; no coop, Pico com `reach 72` junto com o `dash: false` de FOR4-02 (mesma cópia do `CharDef`).
  Dono sugerido: mecanica

### FOR4-09 — Os robôs não escolhem forma; P1 continua sem medida automática (FOR3-09 aberto)
- Lente: Playcentric (Fullerton)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as rodadas   Custo estimado: M
- Evidência: `scripts/bots/bot.cjs:161` (só o explorador aperta PEGAR, `Math.random() < 0.4`); o R3-11 melhorou leitura de câmera e
  perigos (`bot.cjs:64-73`), mas nenhum perfil pega item de propósito. Rodada 4 parcial: 0 de 53 relatórios com forma diferente de `skull`.
  `scripts/check-reach.cjs` ainda só modela escalar e voar (sem arrancada, salto do tubarão, lava do diabrete, pique).
- Por quê: FOR4-01, -02 e -04 não terão prova antes/depois.
- Proposta: no `check-reach`, aceitar `dash` (+180 px, até 2), tubarão/diabrete (da água/lava, H ≤ 270) e pique (×1,6) nos vãos; perfil
  "trocador" (pega todo item, 60 s) só nas fases com `storyItems`.   Dono sugerido: dinamica

### FOR4-10 — O coop usa 3 das 11 formas (FOR3-10 aberto)
- Lente: Theory of Fun / Descoberta   Camada MDA: dinâmica
- Gravidade: S4   Alcance: modo coop   Custo estimado: M
- Evidência: `dados.json`, fases 128-131: só `coop_boss` tem item (`1:bone`); os passes giram em leque, teia e osso
  (`coopLevels.ts`, `formSources`). A v1.2 não mudou isso.
- Por quê: o GDD-COOP promete passar "as formas dos bichos que derrotam"; morcego, tubarão e tocha dariam passes novos sem regra nova.
- Proposta: para a v2 do coop, um passe de morcego (abismo) e um de tocha (escuro).   Dono sugerido: dinamica

---

## O que está bom

1. **O vau novo do `coop_2`** (`coopLevels.ts:164-166`, `FASES.md:35-41` e a tabela antes → depois): régua refeita com o pique, os dois
   caixotes encostados nas margens (nenhum vão de saída) e a fonte do leque a um degrau. Só falta a linha do Pico (FOR4-02); não mexer
   na geometria.
2. **O padrão de `moss`, `cloudcastle` e `wingguard`** (item logo antes, placa curta, obstáculo no mesmo cenário, reserva guardando a
   forma anterior) é o molde de FOR4-01.
3. **`COOP_KIT_DROP`** (`coopscene.ts:118`) e a fonte de forma contra trava (`MECANICAS.md`, `SOURCE_F` 180 passos): nenhum obstáculo
   de forma deixa a dupla sem saída.
4. **Transformação rápida**: `rodada-4/sensacao.json → transformacao`, controle volta em 0,336 s (21 quadros), igual à rodada 3.
5. **HUD mostra a forma de cada um**: o avatar troca no passe (`Hud.ts:174-186`, com a arte própria de Pico/Bolota só na forma-base) e a
   caixa RESERVA nova em pixel (`Hud.ts:107-134`) segue legível (`fases/capturas/shore/c2.jpg`).
