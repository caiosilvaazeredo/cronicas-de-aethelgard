# Rodada 5: achados de qa-formas (as 11 formas)

Lentes: Interesting choices (Sid Meier), pilar P1 (virar o inimigo), Theory of Fun (Koster). Inclui coop (C2) e o voo refeito.
Fontes: `validacao/qualidade/rodada-5/` (coleta no commit 13c8d8c: `dados.json`, `sensacao.json`, `fases/`, `capturas/telas/`;
`robos/` **parcial**: 15 fases por perfil na hora da leitura) e o código em 13c8d8c. Não abri o navegador.

**Situação do backlog (R4 → R5).**
- `rodada-5/dados.json → formas` é **idêntico** ao da rodada 4, e as 132 fases têm os mesmos itens (só mudaram `placas` do
  `boneyard` e `falaMaior` de dois voos). Seguem sem mudança: FOR4-01, -04 a -10.
- **FOR4-02 resolvido**: `coopscene.ts:344-346` põe `f.noDash = true` nos dois da dupla, `Fighter.ts:580` respeita, teste em
  `coopscene.test.ts:601`. A história e o Versus não mudam.
- **FOR4-03 / R4-11 resolvido em parte**: a picareta para 2 blocos acima de onde crava (`Fighter.ts:711-727`), mas o limite ainda
  é vencido de dois jeitos (FOR5-01).
- O voo refeito (`src/game/flight/`) e a música nova (`score.ts`, `themes/`) entram em FOR5-04 e FOR5-11.

---

### FOR5-01 — A picareta ainda passa os dois paredões da aranha: pulo na parede sem fim e cravada no alto do pulo duplo
- Lente: Interesting choices / P1   Camada MDA: mecânica
- Gravidade: S2   Alcance: `moss` (paredão de 5 blocos), `cloudcastle` (muralha de 4), toda parede depois de `key4`   Custo estimado: P
- Evidência: `src/game/Fighter.ts:715-727`. Quando a caveira está presa no limite, PULAR dá `setVelocity(-wall*160, -380)` e
  `climbHop = 0.25`. Mas o `setVelocityX(it.move * speed)` de `Fighter.ts:598` roda antes, a cada quadro, e devolve a caveira à
  parede se o jogador segura a direção. `climbArmed` só volta a valer no chão (`:705`), então `climbFromY` fica onde estava, a
  caveira cai de novo no ramo "presa" já mais alta e aceita outro PULAR. Cada aperto rende uns 48 px (380² / 2·1500), sem limite.
  Isso é o que um jogador faz preso numa parede. Segundo caminho: `climbFromY` é a altura dos pés no 1º toque na parede
  (`:709-712`). Encostando no alto do pulo duplo (580²/3000 + 510²/3000 ≈ 199 px, `config.ts:15-16`, `Fighter.ts:22`), sobra
  199 + 128 = 327 px. Isso passa a muralha de `cloudcastle` (`level.ts:2938`, `[8, 12, 4]` = 256 px) com folga, e o paredão
  de `moss` (`level.ts:2282`, `[9, 11, 5]` = 320 px) por 7 px. O teste `src/test/hitbox.test.ts:101-122` só cobre a subida que
  começa no chão (`feet: 600`, `jump: false`): nenhum dos dois casos. A verificação da R4 (`VERIFICACAO.md:41`) usou o explorador,
  que não pula na parede.
- Por quê: P1, "a forma certa abre o caminho". A R4 pagou para devolver o paredão à aranha, e o paredão continua aberto a quem
  aperta PULAR duas vezes.
- Proposta: (1) depois do pulo da posição presa, não grudar de novo até pisar no chão: `climbSpent = true` em `:717`, e
  `if (!this.def.climb && this.climbSpent) return` antes de grudar; zera em `grounded`. (2) `climbFromY` é o mais baixo entre os
  pés no 1º toque e `FLOOR_Y` do chão de onde saiu (ou corta o limite a 1 bloco quando crava no ar). Testes em `hitbox.test.ts`:
  "presa + PULAR a cada 0,3 s segurando a direção, 3 s, sobe ≤ 2 blocos + 1 pulo" e "crava a 199 px, não passa de 256".
  Dono sugerido: mecanica

### FOR5-02 — Oito formas seguem sem obstáculo; os robôs da R5 terminam tudo de caveira (FOR4-01 aberto)
- Lente: Interesting choices / Theory of Fun   Camada MDA: dinâmica
- Gravidade: S2   Alcance: 8 formas, 7 mundos   Custo estimado: M
- Evidência: `rodada-5/dados.json → fases`: 108 de 132 sem item (igual à R3 e à R4). Só `moss` (`level.ts:2282`), `cloudcastle`
  (`:2938`) e `wingguard` (`:3142`) pedem forma, e FOR5-01 abre duas delas à caveira. `rodada-5/robos/rel_*.json` (45 relatórios):
  `"forma": "skull"` em todos, e o agressivo faz 93% de `sky` (a fase do mel) de caveira. Na `fases/capturas/hightide/c3.jpg`
  Ossian diz "eu no meio, sem saber nadar" com a caixa RESERVA vazia, e o salto do tubarão (`GameScene.ts:1347-1349`, `sharkLeap`
  `:3097`) não é pedido por nenhum cenário da Maré.
- Por quê: P1 ("nenhuma forma é inútil"). Trocar de forma sem a fase perguntar nada não é escolha. Estética: Descoberta.
- Proposta: a mesma tabela de FOR4-01, com as linhas de hoje. `tallgrass` `level.ts:1678` (goblin), `hightide` `:1205` (tubarão:
  ilha só alcançável saltando da água no c3 ou c4), `forgegate` `:1941` (diabrete), `sky` `:475` (abelha, depende de FOR5-03),
  `boneyard` `:1615` (gnoll), `treetops` `:2197` (gnomo), `anvil` `:2097` (minotauro), `darkcave` `:1808` (tocha; tirar a de
  `volcano` `:516`). Se não couber tudo, primeiro as cinco que só pedem dados: goblin, tubarão, abelha, tocha e diabrete.
  Dono sugerido: dinamica + mecanica

### FOR5-03 — A abelha segue sem poder e com o pior golpe (FOR4-04 aberto, adiado na R4 por causa do Versus)
- Lente: Interesting choices / Fantasia   Camada MDA: mecânica
- Gravidade: S2   Alcance: Céu de Brasa, versus   Custo estimado: P
- Evidência: `src/game/characters.ts:229-241` (`bee`: `reach 58`, o menor das 11, golpe no quadro 5 a 18 fps, 278 ms; sem `fly`).
  O mel só aparece em `sky`. Robôs da R5 em `sky`: 93% / 35% / 45%, todos de caveira. O RELATORIO da R4 deixou o item esperando
  "uma rodada com o Versus medido (V8)".
- Por quê: um bicho alado que não voa e bate pior que a caveira. Pegar o mel piora o jogador, e é a forma inútil que o P1 proíbe.
- Proposta: a mesma de FOR4-04 (`fly: 1000`, alcance 72, `from` 4). Se o Versus ainda trava, valer só na história: `fly` na ficha e
  o Versus passa a cópia com `fly: 0`, como o coop fez com `noDash`.   Dono sugerido: mecanica

### FOR5-04 — Voo refeito: a montaria da abelha perde em tudo para a do morcego, e a escolha do acordo não avisa
- Lente: Interesting choices (Sid Meier: "uma escolha óbvia não é escolha")   Camada MDA: dinâmica
- Gravidade: S3   Alcance: as 10 fases do Reino das Asas e as de voo depois do acordo   Custo estimado: P
- Evidência: `src/game/flight/mount.ts:56-59`. Morcego: `speed 390, rate 190, spread, screech, shield`. Abelha: `speed 300,
  rate 260`, e o resto `false`. O próprio código chama isso de caminho difícil: `shmup.ts:41-42` ("só o tiro simples ... contra o
  reino dos morcegos, mais forte e numeroso") e `shmup.ts:94` (`hard = pact === 'bee'`). O lado da abelha enfrenta 252 inimigos
  contra 221 do lado do morcego (soma dos `n` em `flight/scripts.ts`), e o rei ataca a cada 0,85× do tempo (`flight/boss.ts:424`).
  A compensação de vida (`scripts.ts:135-139`) só tira o dobro que foi dado ao tiro triplo. A escolha diz só "ACEITAR: poupar o
  morcego e derrotar a abelha" ou "RECUSAR: derrotar o morcego" (`src/game/princes.ts:133`). Nada fala de montaria nem de
  dificuldade, e a dica do voo da abelha só tem o tiro (`shmup.ts:459-461`).
- Por quê: a forma de abelha (FOR5-03) e agora a montaria de abelha são as duas o lado fraco. Uma escolha de história com custo
  mecânico escondido some quando o jogador descobre o custo. Quem escolheu a abelha foi punido por um motivo que nunca soube.
- Proposta: dar à abelha um poder dela, sem mexer no morcego: o ferrão atravessa (não some no 1º acerto, `shmup.ts:348-349`) ou
  o PEGAR/DEFENDER dá um "enxame" curto a cada 8 s. E uma linha na escolha: "ACEITAR: o morcego (tiro triplo, escudo)" /
  "RECUSAR: a abelha (ferrão; o caminho mais duro)".   Dono sugerido: mecanica + estetica (texto)

### FOR5-05 — Sete formas sem dica na transformação; a Lagoa dá ao lagarto a passiva do goblin (FOR4-05 aberto)
- Lente: PLAY / Curiosidade   Camada MDA: estética
- Gravidade: S3   Alcance: 1ª vez de goblin, tubarão, diabrete, tocha, gnoll, gnomo, minotauro e abelha   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:3609-3615`: só existe dica para `fly`, `climb` e `swim`, e as outras ficam com `''`. A
  arrancada (`Fighter.ts:580`) e o salto do tubarão (`GameScene.ts:1347-1349`) nunca aparecem num texto. A placa do lagarto diz
  "Pique dá arrancada." (`level.ts:3227`), e a fala também: "Toca duas vezes na direção e segura: arrancada!" (`lore.ts:1564`).
- Por quê: o jogador só escolhe uma forma que entende (P1, Descoberta).
- Proposta: a tabela `SHIFT_TIP` de FOR4-05 em `GameScene.ts:3609`. "arrancada" vira "corrida" em `level.ts:3227` e
  `lore.ts:1564`.   Dono sugerido: estetica

### FOR5-06 — O texto promete "arco" no osso e na bolota, que sobem 26 e 35 px (FOR4-06 aberto)
- Lente: Theory of Fun / PLAY   Camada MDA: mecânica
- Gravidade: S3   Alcance: `p_pradaria`, `p_bosque`, Provas, Bosque, versus, `coop_boss`   Custo estimado: P
- Evidência: `characters.ts:156` (osso `arc: { vy: -150, g: 430 }`), `:433` (bolota `vy: -190, g: 520`). A promessa está em
  `level.ts:3217` ("o osso em arco passa por cima") e em `lore.ts:1578-1579`.
- Por quê: gnoll, gnomo e tubarão viram três tiros quase retos, e a placa mente.
- Proposta: a mesma de FOR4-06 (bolota `vy: -520, g: 900`) e conferir o troll do coop.   Dono sugerido: mecanica

### FOR5-07 — Minotauro: o golpe "forte" vale o mesmo de qualquer forma (FOR4-07 aberto)
- Lente: Interesting choices   Camada MDA: mecânica
- Gravidade: S3   Alcance: Forja, Provas, versus, coop   Custo estimado: P
- Evidência: `dados.json → formas.minotaur`: speed 200 (a menor), golpe a 429 ms (o mais lento). `GameScene.ts:2462` dá o mesmo
  `power` para todos fora da dungeon. `coopboss.ts:73,202` usa `formDmg: 2` para toda forma. A placa diz "golpe lento e forte"
  (`level.ts:3241`).
- Por quê: a forma mais lenta não ganha nada em troca. Sem custo-benefício não há escolha.
- Proposta: `power = 2` com `baseOf(killer.def) === 'minotaur'` em `GameScene.ts:2462`; no coop, `formDmg` 3 só para o minotauro.
  Dono sugerido: mecanica

### FOR5-08 — O goblin segue dominante (alcance 112 e bate atrás); no coop o Pico perdeu a arrancada, mas não o alcance (FOR4-08)
- Lente: Interesting choices / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: campanha, versus, coop   Custo estimado: P
- Evidência: `characters.ts:182` (`reach 112`, o maior; `back 70`; `from 2`). O Pico continua sendo o goblin inteiro
  (`coopscene.ts:111`), e `MECANICAS.md` descreve "lança curta, alcance ~70 px".
- Por quê: a reserva sempre guarda a lança. No coop, o Pico começa melhor que as formas que recebe no passe.
- Proposta: `goblin.melee.back` 70 → 30. No coop, o Pico com `reach 72`, junto da cópia que já leva o `noDash`.
  Dono sugerido: mecanica

### FOR5-09 — Os robôs não escolhem forma; o P1 segue sem medida automática (FOR4-09 aberto)
- Lente: Playcentric (Fullerton)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as rodadas   Custo estimado: M
- Evidência: a R4-12 trouxe semente e mediana para `scripts/bots/bot.cjs`, mas nenhum perfil pega item de propósito: as teclas
  de `bot.cjs:150-173` são mover, pular, `q` e `j`. Na R5, 0 de 45 relatórios terminam com outra forma que não `skull`.
  `scripts/check-reach.cjs:85-96` modela só `climb`, `fly` e `swim`, sem arrancada, salto do tubarão, pique ou picareta, e por isso
  não pegou FOR5-01.
- Por quê: sem medida, FOR5-01 a -03 não terão prova antes/depois.
- Proposta: no `check-reach`, aceitar a picareta (2 blocos a partir do ápice do pulo duplo) e o `dash`. Criar o perfil "trocador"
  (pega todo item) só nas fases com `storyItems`.   Dono sugerido: dinamica

### FOR5-10 — O coop usa 3 das 11 formas (FOR4-10 aberto)
- Lente: Theory of Fun / Descoberta   Camada MDA: dinâmica
- Gravidade: S4   Alcance: modo coop   Custo estimado: M
- Evidência: `dados.json`, fases 128-131: só `coop_boss` tem item (`1:bone`). Os passes giram em leque, teia e osso (`coopLevels.ts`).
- Por quê: o GDD-COOP promete passar "as formas dos bichos que derrotam".
- Proposta: para a v2 do coop, um passe de morcego (abismo) e um de tocha (escuro).   Dono sugerido: dinamica

### FOR5-11 — A música nova não marca a forma: transformar-se é mudo na trilha
- Lente: Theory of Fun (retorno do domínio)   Camada MDA: estética
- Gravidade: S4   Alcance: 1ª transformação de cada forma   Custo estimado: P
- Evidência: `src/game/score.ts:20` (as camadas são só `tense` e `calm`) e `music.ts:94-118` (intensidade e etapa, nada por forma).
  A única marca da música na fase é `jingle('flash' | 'win' | ...)` (`music.ts:398`). A troca de forma em `GameScene.ts:3600-3620`
  mostra texto e não chama a música.
- Por quê: a trilha refeita já tem motivo por mundo (`themes/*.ts`). Um motivo curto na 1ª vez de cada forma diria "isto é
  novo" sem texto, e ajuda FOR5-05.
- Proposta: `jingle('shift')` de duas notas de ocarina no tom da fase (`themeFor`), só na 1ª vez de cada forma por save.
  Dono sugerido: estetica

---

## O que está bom

1. **FOR4-02 fechado do jeito certo**: `noDash` no `Fighter` (`Fighter.ts:148,580`), ligado só no `spawnPlayers` do coop
   (`coopscene.ts:344-346`), com teste (`coopscene.test.ts:601`). O vau de 10 tiles do `coop_2` voltou a pedir o passe. A história
   e o Versus não mudaram.
2. **A aranha sobe o paredão inteiro e a picareta tem limite e texto honesto** (`abilities.ts:55`, "sobe um pouco (2 blocos)";
   `hitbox.test.ts:124`). A base está certa: só falta tapar os dois buracos de FOR5-01, sem trocar a regra.
3. **Transformação rápida e estável**: `rodada-5/sensacao.json → transformacao`, controle volta em 0,336 s (21 quadros), igual
   às R3 e R4.
4. **A caixa RESERVA em pixel e o avatar** seguem legíveis na fase (`fases/capturas/hightide/c3.jpg`).
5. **Voo: a dica certa para cada montaria** (`shmup.ts:459-461`, a placa de `fases/capturas/stormflight/c3.jpg` só cita o grito
   quando ele existe) e a música sobe junto com as ondas (`shmup.ts:210`, `setMusicStage`). É o molde para a dica das formas (FOR5-05).
