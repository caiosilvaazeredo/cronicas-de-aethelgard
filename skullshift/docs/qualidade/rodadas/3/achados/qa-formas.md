# Rodada 3: achados de qa-formas (as 11 formas)

Lentes: Interesting choices (Sid Meier), pilar P1 (virar o inimigo), Theory of Fun (Koster). Inclui o modo coop (pilar C2).
Fontes: `validacao/qualidade/rodada-3/` (coleta no commit 7212a3c: `dados.json`, `sensacao.json`, `robos/`, `fases/`, `capturas/`),
e o código atual (working tree, depois de 34ff4c9 e 40ddceb). Não abri o navegador.

**Situação do backlog da rodada 2.** O RELATORIO da rodada 2 adiou todos os FOR2-* para esta rodada (PRIORIDADES §6: `characters.ts`
e `abilities.ts` congelados). Conferi no código atual: `git diff f3b654b -- src/game/characters.ts src/game/abilities.ts src/game/Fighter.ts`
está vazio, e não existe `bigStones`, `shotAt`, `SHIFT_TIP` nem `climbFromY` em `src/` ou `scripts/`. **Nada de FOR2-01 a FOR2-09 foi
resolvido.** Os itens abaixo repetem os que continuam abertos só com a evidência nova da rodada 3, e trazem 2 achados novos do coop.
A tabela de obstáculos por forma da rodada 2 (`docs/qualidade/rodadas/2/achados/qa-formas.md`, FOR2-01) continua valendo; atualizei
só as linhas do `level.ts`.

---

### FOR3-01 — Oito formas continuam sem obstáculo, e agora há robôs que provam: 85% das fases acabam de caveira
- Lente: Interesting choices / Theory of Fun   Camada MDA: dinâmica
- Gravidade: S2   Alcance: 8 formas, 7 mundos   Custo estimado: M
- Evidência: `dados.json → fases`: 108 de 132 fases sem nenhum item colocado. Só `moss` (`src/game/level.ts:2158`), `cloudcastle`
  (`level.ts:2819`, cenários 4 e 5) e `wingguard` (`level.ts:3035`) pedem forma, e só lagarto, aranha e morcego. `robos/rel_*.json`:
  a forma final é `skull` em 115 (agressivo), 111 (cauteloso) e 112 (explorador) das 132 fases; goblin e abelha não aparecem em nenhum
  relatório. Mundos inteiros sem item colocado: Lagoa, Minas (`dados.json`, áreas `lagoa` e `minas`).
- Por quê: P1, "a forma certa abre o caminho; nenhuma forma é inútil". Sem pergunta da fase, trocar de forma não é escolha. Estética: Descoberta.
- Proposta: aplicar a tabela de FOR2-01 (um cenário por forma, no padrão de `moss`), com as linhas atuais: `tallgrass` `level.ts:1574`
  (goblin), `hightide` `:1113` (tubarão), `forgegate` `:1837` (diabrete), `sky` `:383` (abelha), `boneyard` `:1514` (gnoll), `treetops`
  `:2092` (gnomo), `anvil` `:1993` (minotauro), `darkcave` `:1704` (tocha; tirar a tocha de `volcano` `:424`). Se a rodada não comportar
  as 8, começar pelas 5 que são só dados (goblin, tubarão, abelha com FOR3-04, tocha, e o diabrete com 1 linha).
  Dono sugerido: dinamica (dados) + mecanica (regras)

### FOR3-02 — A Picareta chega antes do primeiro paredão da aranha, no mesmo mundo
- Lente: Interesting choices / Lente do Problema   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `moss`, `cloudcastle`, toda fase depois de `key4`   Custo estimado: P
- Evidência: a Picareta libera em `key4` (`src/game/abilities.ts:51-56`, `after: 'key4'`, texto "sobe sozinha pela parede, como a aranha"),
  que é a fase 2 do Bosque. `moss`, com o paredão h5 "Paredão: a aranha escala" (`level.ts:2177`), é a fase 8 do mesmo Bosque
  (`dados.json → areas.bosque`). `src/game/Fighter.ts:641`: `if ((d.climb || this.abilities.has('pickaxe')) ...) this.updateClimb(...)`,
  sem limite. O único outro paredão da aranha (`cloudcastle`, `level.ts:2831`, "Muralha: escale com a aranha!") também vem depois.
  O próprio coop já tirou a picareta por esse motivo: `src/game/coopscene.ts:84-88` (`COOP_KIT_DROP = ['pickaxe','flip']`, "a picareta
  escala qualquer paredão ou portão").
- Por quê: a aranha nasce obsoleta: o jogador nunca encontra um paredão que só ela sobe. P1 ferido.
- Proposta: FOR2-02: limitar a picareta a 2 tiles a partir de onde crava (`Fighter.ts`, `updateClimb`: guardar `climbFromY` e soltar se
  `!d.climb && this.feet < climbFromY - 128`). Texto de `abilities.ts:55`: "crava e sobe um pouco (2 blocos)".   Dono sugerido: mecanica

### FOR3-03 — Coop: o vau do `coop_2` se pula com pique e pulo duplo; o passe obrigatório do lagarto vira opcional
- Lente: Interesting choices / pilar C2 do coop   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `coop_2` cenário 2 (o único passe obrigatório sobre água), e as réguas de todas as fases do coop   Custo estimado: P–M
- Evidência: `docs/coop/FASES.md:35`: "Vão de 5 tiles não se pula (o pulo duplo cobre ~3,7 tiles)". 3,7 tiles ≈ 237 px é a conta com a
  velocidade de andar (240 px/s, `sensacao.json → corrida`). O pique vale no coop (`Fighter.ts:49` `SPRINT = 1.6`, `:582`; nada em
  `coop*.ts` desliga `intent.sprint`) e leva a 384 px/s (`sensacao.json → pique`); só o pulo segurado dura 0,784 s (`pulo_segurado.total_s`),
  o que já dá ≈ 300 px, e com o pulo duplo passa de 500 px (a conta da rodada 2 dava ≈ 558 px). O vau (`src/game/coopLevels.ts:155-163`):
  margem até o tile 3, caixotes de 2 tiles nos tiles 5 e 12 (`sea.crates`, `:129-134`), margem a partir do 16. Os vãos são 64, 320 e
  128 px: todos abaixo do pulo com pique. Pior para o Pico, que é o Goblin Lanceiro inteiro (`coopscene.ts:81`) com a arrancada no ar
  (`Fighter.ts:564-570`, não testa o chão, 900 px/s por 200 ms, +180 px por arrancada). `grep -i "pique|arrancada|dash|sprint" docs/coop/`
  não acha nada: as réguas do coop nunca consideraram o pique.
- Por quê: GDD-COOP C2 ("toda fase tem um trecho em que a forma precisa estar com o jogador do outro lado"). Se dá para pular, a dupla
  não precisa passar o leque. Mesmo risco em qualquer "vão de N tiles" de `FASES.md`.
- Proposta: primeiro medir no 5177 (uma corrida com Shift + pulo duplo de caixote a caixote, e o mesmo de Pico com arrancada). Se passar:
  (a) no coop, tirar a arrancada do Pico (cópia do `goblin` com `dash: false` no `spawnPlayer` do coop) e (b) pôr um teto de pedra baixo
  sobre o vau (h3,5 acima dos caixotes) que corta o arco do pulo com pique sem atrapalhar o nado. Atualizar a régua de `FASES.md:35`
  com a conta com pique.   Dono sugerido: mecanica (coop) + dinamica (fase)

### FOR3-04 — A abelha continua sem poder e com o pior golpe (FOR2-04 aberto)
- Lente: Interesting choices / Fantasia   Camada MDA: mecânica
- Gravidade: S2   Alcance: Céu de Brasa, versus   Custo estimado: P
- Evidência: `dados.json → formas.bee`: `reach 58` (o menor), `from 5` a 18 fps (278 ms), sem `fly`; igual a `src/game/characters.ts:229-241`.
  O mel só é colocado em `sky` (`dados.json`, fase 12: `1:honey`, `2:honey`). Nenhum robô terminou nenhuma fase de abelha.
- Por quê: bicho alado que não voa e golpe pior que o da caveira: pegar o mel piora o jogador. É a forma inútil que o P1 proíbe.
- Proposta: `fly: 1000`, alcance 58 → 72, `from` 5 → 4 (FOR2-04). A dica de voo sai de graça (`src/scenes/GameScene.ts:3507-3508`).
  Dono sugerido: mecanica

### FOR3-05 — Goblin e abelha nunca são ensinados: sem sonho, sem prova e sem dica
- Lente: PLAY / Curiosidade   Camada MDA: estética
- Gravidade: S3   Alcance: 1ª vez de cada forma, Vila (Provas), prólogo   Custo estimado: P
- Evidência: os sonhos ensinam 9 formas (`level.ts:3093-3190`: shark, gnoll, lizard, spider, minotaur, sgnome, torchgob, imp, bat) e as
  Provas são cópias dos sonhos (`level.ts:3460`, `TRIAL_LEVELS = PROLOGUE_LEVELS.map(trialOf)`; `dados.json`, fases 116-125). Goblin e
  abelha ficam de fora dos dois. A dica da transformação só existe para `fly`, `climb` e `swim` (`GameScene.ts:3507-3513`), então a
  arrancada do goblin (`Fighter.ts:564`) nunca é explicada. A placa da Lagoa ainda dá ao lagarto o nome da passiva do goblin:
  "Pique dá arrancada" (`level.ts:3120`) e "Toca duas vezes na direção e segura: arrancada!" (`src/data/lore.ts:1564`).
- Por quê: só se escolhe uma forma que se entende (P1, Descoberta). Sem dica, a arrancada (a passiva mais forte do jogo) é sorte.
- Proposta: FOR2-06: tabela `SHIFT_TIP` em `GameScene.ts:3507` para as formas sem `fly/climb/swim` (goblin "PIQUE: arrancada, vale no ar",
  diabrete, tocha, gnoll, gnomo, minotauro, tubarão). Trocar "arrancada" por "corrida" em `level.ts:3120` e `lore.ts:1564`. Prova do Goblin
  e da Abelha ficam para depois (custo G).   Dono sugerido: estetica

### FOR3-06 — O texto ainda promete o "arco" do osso e da bolota, que sobem 26 e 35 px (FOR2-03 aberto)
- Lente: Theory of Fun / PLAY   Camada MDA: mecânica
- Gravidade: S3   Alcance: `p_pradaria`, `p_bosque`, `t_gnoll`, `t_sgnome`, Bosque, versus, `coop_boss`   Custo estimado: P
- Evidência: `characters.ts:156` (osso `arc: { vy: -150, g: 430 }`, topo ≈ 26 px) e `:433` (bolota `vy: -190, g: 520`, topo ≈ 35 px).
  Promessas: "o osso em arco passa por cima" (`level.ts:3110`), "Gnomo: a bolota quica em arco." (`level.ts:3144`), "A bolota sobe alto e
  cai quicando." e "atira a bolota em arco alto" (`lore.ts:1578-1579`). O coop repete: "um gnoll para pegar a forma do osso (arremesso em
  arco)" (`coopLevels.ts:330`).
- Por quê: gnoll, gnomo e tubarão viram três tiros quase retos (Koster: um padrão só) e a placa mente.
- Proposta: FOR2-03: bolota `arc: { vy: -520, g: 900 }` (topo ≈ 150 px); tirar "quica" e "passa por cima" dos textos. Conferir no versus
  e com os gnomos inimigos.   Dono sugerido: mecanica

### FOR3-07 — Minotauro: o golpe "forte" vale 1 na história e 2 no coop, igual a qualquer forma (FOR2-07 aberto)
- Lente: Interesting choices / ludonarrativa   Camada MDA: mecânica
- Gravidade: S3   Alcance: Forja, `p_forja`, `t_minotaur`, versus, coop   Custo estimado: P
- Evidência: `dados.json → formas.minotaur`: speed 200 (a menor), golpe no quadro 6 a 14 fps (429 ms, o mais lento). História:
  `GameScene.ts:2366`, `power = ... dungeon?.power ?? 1`, o mesmo para todas as formas. Coop: `src/game/coopboss.ts:72-73,202`,
  `formDmg: 2` para qualquer forma. A placa diz "golpe lento e forte" (`level.ts:3136`) e Ossian "quando acerta, acerta" (`lore.ts:1573`).
- Por quê: a forma mais lenta não tem nenhuma vantagem; no coop, a aranha bate tão forte quanto o minotauro. A regra muda de um modo
  para o outro e nenhum dos dois paga o "forte".
- Proposta: história: `power = 2` quando `baseOf(killer.def) === 'minotaur'` fora da dungeon (1 linha em `GameScene.ts:2366`). Coop:
  `formDmg` 2 e 3 só para o minotauro (o teto de 3 já existe, `docs/coop/MECANICAS.md:373`).   Dono sugerido: mecanica

### FOR3-08 — O goblin segue dominante (FOR2-08 aberto) e é a forma-base do Pico no coop, contra o que o documento diz
- Lente: Interesting choices / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: campanha, versus, coop inteiro   Custo estimado: P
- Evidência: `dados.json → formas.goblin`: `reach 112` (o maior das 11), `back 70` (bate atrás), `from 2` (125 ms), mais a arrancada.
  `coopscene.ts:81`: `COOP_BASE_CHAR = { pico: 'goblin', ... }`, sem ajuste. `docs/coop/MECANICAS.md:483` descreve o Pico como
  "lança curta, alcance ~70 px" e diz que "nenhum dos dois ... pula alto sozinho".
- Por quê: com o goblin melhor em combate e travessia, a reserva guarda sempre a lança; no coop, o Pico já começa com a melhor forma
  e as outras valem menos (C2).
- Proposta: `goblin.melee.back` 70 → 30 (`characters.ts:182`); no coop, Pico com `reach 72` e sem `dash` (o mesmo ajuste de FOR3-03),
  que é o que `MECANICAS.md:483` já promete.   Dono sugerido: mecanica

### FOR3-09 — Os robôs não testam formas: nunca chegam a um obstáculo de forma
- Lente: Playcentric (Fullerton)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as rodadas; as 3 fases de forma hoje, 11 depois de FOR3-01   Custo estimado: M
- Evidência: `robos/rel_*.json`: progresso máximo em `moss` 23%, `cloudcastle` 13%, `wingguard` 11%. Os obstáculos ficam nos cenários
  5 e 6 de 7 (≈ 70%), então nenhum robô chegou a eles. `scripts/bots/bot.cjs:66-73`: só o explorador aperta PEGAR, ao acaso (40%), e
  ninguém escolhe forma; 20 s por fase (`resumo.md`). `scripts/check-reach.cjs:85` só conhece `climb/fly/swim`, e `:95-96` só modela
  escalar e voar: nada de arrancada, salto do tubarão, lava do diabrete ou pique (FOR2-05).
- Por quê: P1 e C2 continuam sem medida automática; FOR3-01 e FOR3-03 não terão prova.
- Proposta: no `check-reach`, aceitar `dash` (+180 px por arrancada, até 2), `shark`/`imp` (da água/lava, H ≤ 270 px) e o pique (×1,6)
  nos vãos; rodar com e sem `__noPower` nas fases de forma e nas 4 do coop. Perfil de robô "trocador" (pega todo item, 60 s por fase)
  só nas fases com `storyItems`.   Dono sugerido: dinamica

### FOR3-10 — O coop usa 3 das 11 formas
- Lente: Theory of Fun / Descoberta   Camada MDA: dinâmica
- Gravidade: S4   Alcance: modo coop   Custo estimado: M
- Evidência: `coopLevels.ts`, `formSources`: `web` (`:454`, `:543-546`), `crest` (`:503`) e `bone` (`:569`); os inimigos que deixam
  forma são só aranhas, lagarto e um gnoll (`dados.json`, fases 128-131). O GDD-COOP promete "passando um para o outro as formas dos bichos
  que derrotam" (`docs/coop/GDD-COOP.md:11`).
- Por quê: o passe é a mecânica central e só gira em torno de escalar e nadar; morcego, tubarão e tocha dariam passes novos sem regra nova.
- Proposta: para a v2 do coop, um passe de morcego (abismo, como `p_asas`) e um da tocha (escuro, como `p_minas`). Não é para esta rodada.
  Dono sugerido: dinamica

---

## O que está bom

1. **O coop já fez o certo com a picareta e a cambalhota**: `COOP_KIT_DROP` (`src/game/coopscene.ts:84-88`, testado em
   `coopscene.test.ts:383-384`) tira as duas habilidades que furam as réguas de altura. É a prova de que FOR3-02 é necessário e pequeno.
2. **O padrão de `moss`, `cloudcastle` e `wingguard`** (item logo antes, placa curta, obstáculo no mesmo cenário, reserva guardando a forma
   anterior, `level.ts:2175-2177`) é o molde de FOR3-01. Não mexer nessas três fases além do limite da picareta.
3. **A fonte de forma contra trava do coop** (`coopLevels.ts:383-388`): o item só reaparece se a forma sumiu do jogo, e nunca no começo.
   Junto com os itens que voltam ao morrer na história, nenhum obstáculo de forma deixa a fase sem saída.
4. **Transformação rápida e protegida**: `sensacao.json → transformacao`: controle volta em 0,336 s (21 quadros).
5. **Reserva legível**: a caixa RESERVA no HUD (`fases/capturas/shore/c1.jpg`) e o aviso "▼+tecla guardar" no item
   (`GameScene.ts:2850`) explicam a guarda sem tela extra.
