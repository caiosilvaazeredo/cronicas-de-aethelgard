# Rodada 2: achados de qa-formas (as 11 formas)

Lentes: Interesting choices (Sid Meier), pilar P1 (virar o inimigo), Theory of Fun (Koster).
Fontes: `validacao/qualidade/rodada-2/` (`dados.json`, `sensacao.json`, `capturas/telas`, `resumo.md`), código em `src/`.
A rodada 2 **não tem `robos/`** (`resumo.md` lista só dados, sensação e 28 telas), então a evidência de fase é o código.

**Situação da rodada 1.** Corrigido e fora desta lista: FOR-07 (a bolota vira item: `src/scenes/GameScene.ts:1866`, `pd.item ?? ...`).
Continuam abertos, sem mudança no código: FOR-01, FOR-02 (`power = 1` em `GameScene.ts:2017`), FOR-03 (abelha sem `fly`,
`src/game/characters.ts:229-241`), FOR-04 (`src/game/Fighter.ts:623`), FOR-05 (`darkcave` sem tocha; tocha em `volcano`,
`level.ts:443`), FOR-06, FOR-08 (`GameScene.ts:3119-3125`), FOR-09 e FOR-11. Os números de `dados.json → formas` são iguais
aos da rodada 1 (minotauro speed 200 e golpe no quadro 6 a 14 fps; abelha alcance 58 e sem `fly`).

Contas usadas abaixo (de `src/config.ts` e `src/game/Fighter.ts`): `JUMP_V` 580, gravidade 1500, pulo duplo 510, pique ×1,6
(`Fighter.ts:39`), tile 64 px, `FLOOR_Y` 472, `WATER_Y` 500. Maior vão que a caveira cruza na mesma altura: **≈ 558 px** com pique
e pulo duplo, **≈ 666 px** com a cambalhota (Habilidade "flip", ×1,28 e ×1,34, `Fighter.ts:501-507`). Maior subida: ≈ 199 px
(pulo duplo) e ≈ 288 px (parada de mão + duplo, h4,5).

---

### FOR2-01: Oito formas ainda não abrem caminho; plano de uma fase e um obstáculo por forma
- Lente: Interesting choices / Theory of Fun   Camada MDA: dinâmica
- Gravidade: S2   Alcance: 8 fases (uma por forma), 7 mundos   Custo estimado: M (dados + 4 regras pequenas)
- Evidência: só `moss` (`level.ts:2172-2173`), `cloudcastle` (`level.ts:2827-2828`) e `wingguard` (`level.ts:3043`) pedem forma, e só
  lagarto, aranha e morcego. Em `dados.json → fases`, 105 de 128 fases continuam sem nenhum item colocado. Os únicos poderes de
  travessia seguem sendo `swim`, `climb`, `fly` e `dash` (`characters.ts`) e o salto do tubarão (`GameScene.ts:963-966`).
- Por quê: P1, "a forma certa abre o caminho; nenhuma forma é inútil" (GDD §2). Sem pergunta, a forma não é escolha (Sid Meier).
  Estética ferida: Descoberta.
- Proposta: copiar o padrão de `moss` (item 2–3 tiles antes, placa curta, obstáculo no mesmo cenário) **num único cenário de uma fase
  por forma**, no mundo da forma. Tudo cabe numa rodada: 5 obstáculos só de dados e 4 regras pequenas, cada uma com menos de 15 linhas.
  Os números de cada linha estão nas contas acima. Cada obstáculo deixa a caveira sem passagem por pelo menos 38 px.

| Forma | Fase (área) · cenário · linha | Obstáculo | Mudança exata | Código novo | Por que só ela |
|---|---|---|---|---|---|
| **Goblin** (lança) | `tallgrass` (Pradaria) · cenário 3 · `level.ts:1581` | Vão de 12 tiles (768 px) no capim | `segments: [[0,5,0],[17,3,0]]`; `storyItems: [[2,'spear']]`; `sign: [1,'Vão largo: de goblin,\nPIQUE no ar dá\narrancada (2 vezes!)']`; inimigos `[[3,'gnoll_stalker'],[18,'gnoll_brute']]`; tirar a deco `[9,'stone']` | nenhum (a arrancada já vale no ar, `Fighter.ts:547` não testa `grounded`) | Caveira chega a 666 px. O goblin, com 368 px/s e duas arrancadas (recarga de 650 ms, `Fighter.ts:14`, em 1,5 s de ar), passa de 850 px |
| **Tubarão** (arpão) | `hightide` (Maré) · cenário 4 · `level.ts:1144` | Paredão h4 que sai direto da água | `segments: [[0,6,0],[6,3,1],[9,2,0],[17,3,4]]` (água nos tiles 11–16); tirar `floats: [[11,3,3]]` (dava degrau à caveira); `storyItems: [[4,'harpoon']]`; `sign: [2,'Paredão no mar:\nmergulhe de tubarão\ne salte lá de baixo!']`; inimigos `[[10,'gnoll_wreck'],[18,'lizard_sand'],[4,'goblin_pirate']]` | nenhum, mas é preciso medir antes: o salto (`SHARK_LEAP_V` 1050, `GameScene.ts:163`) sobe ≈ 367 px a partir de ≈ 564 px, ou seja, pés a ≈ 275 px do chão (h4,3). Folga de 19 px. Se o teste não passar, subir para 1150 | Caveira: precisa vencer 384 px na horizontal e 256 px na vertical ao mesmo tempo, e não alcança. O lagarto pula da superfície e só chega a h2,7 |
| **Diabrete** (brasa) | `forgegate` (Forja) · cenário 3 · `level.ts:1853` | Lago de lava de 13 tiles (832 px) | `segments: [[0,4,1],[17,3,1]]`; `storyItems: [[3,'ember']]`; `sign: [1,'Lago de lava:\no diabrete mergulha\ne salta!']`; inimigo `[[18,'lizard_magma']]`; tirar os gêiseres `[3,8,0,2800]` e `[3,10,0,2800,1400]` (`level.ts:1843-1844`) | **1 linha** em `GameScene.ts:963`: `if (baseOf(f.def) === 'imp' && this.level.isLava && f.feet > this.level.waterY + 4 && f.body.velocity.y >= 0) { this.sharkLeap(f); continue; }`, que reaproveita o salto do tubarão (o tubarão continua morrendo na lava) | Só o diabrete não queima. Duas saltadas de ≈ 1,4 s cruzam o lago. Fecha o "Nem de Minotauro" de `lore.ts:1569` |
| **Abelha** (mel) | `sky` (Céu de Brasa) · cenário 3 · `level.ts:400` | Abismo de 11 tiles (704 px), cair é morrer | `segments: [[0,5,0],[16,4,0]]`, sem `floats`; `storyItems: [[2,'honey']]` (no lugar da bolota do tile 16); `sign: [3,'Abismo: o mel dá\nasas curtas. Segure\nPULAR no ar.']`; inimigos `[[18,'bee'],[3,'sgnome']]` | `characters.ts:239`: `fly: 1000` na abelha (o morcego tem 2000). Atenção: forma com `fly` perde o pulo duplo (`Fighter.ts:524`, `!d.fly`) | Caveira chega a 666 px. A abelha, com 416 px/s, 0,77 s de pulo e 1 s de voo, passa de 750 px. O morcego não aparece no Céu de Brasa |
| **Gnoll** (osso) | `boneyard` (Pradaria) · cenário 4 · `level.ts:1531` | "Sino lá embaixo": um sino pendurado sobre a água, mais baixo que a borda; acertá-lo acende uma ponte | `segments: [[0,5,3],[17,3,0]]`; `haunt: { levers: [{screen:4,tile:14,h:1,group:'sino',ms:7000,shot:true}], ghostFloors: [{screen:4,tile:5,n:12,h:0,group:'sino'}] }`; `storyItems: [[2,'bone']]`; `sign: [1,'Sino lá embaixo:\no osso cai longe\ne toca o sino!']`; inimigo `[[18,'gnoll_hunter']]` (a pedra rolante do cenário 4 cai na água: pode ficar) | **Alvo de tiro** (`haunt.ts`): uma alavanca com `shot: true` não liga com o golpe (`haunt.ts:288`) e liga quando um projétil do jogador passa a 40 px dela (`GameScene.updateProjectiles`, chamar `haunt.shotAt(x,y)`). Reaproveita alavanca e ponte-fantasma (`haunt.ts:95-110`, `:283-295`) | O osso (vy −150, g 430, `characters.ts:156`) cai 158 px a ≈ 660 px de distância e acerta o sino lançado da borda. O arpão (vy −30, g 110) passa ≈ 140 px acima. Golpe não alcança |
| **Gnomo** (bolota) | `treetops` (Bosque) · cenário 4 · `level.ts:2098` | "Sino lá no alto": um sino a h5 sobre o rio; acertá-lo acende uma ponte | `segments: [[0,5,0],[17,3,0]]`; `haunt: { levers: [{screen:4,tile:8,h:5,group:'sino',ms:7000,shot:true}], ghostFloors: [{screen:4,tile:5,n:12,h:0,group:'sino'}] }`; `storyItems: [[2,'acorn']]`; `sign: [1,'Sino lá no alto:\na bolota sobe\nem arco alto!']`; inimigos `[[18,'sgnome_red']]` | o mesmo alvo de tiro, mais o arco da bolota (ver FOR2-03): `arc: { vy: -520, g: 900 }` em `characters.ts:433`, com topo de ≈ 150 px | Bolota com pulo: 199 + 60 + 150 ≈ 409 px, passa de h5 (≈ 350 px). Osso com pulo: ≈ 285 px. Arpão: ≈ 263 px. Os dois ficam abaixo. Gnoll = tiro que cai, gnomo = tiro que sobe |
| **Minotauro** (chifre) | `anvil` (Forja) · cenário 1 · `level.ts:2003-2006` | Bloco de obsidiana de 2 tiles na frente da porta, que o martelo não quebra | `puzzle.stones`: deixar só `[0,9,0]` (ensina o martelo); mover `[1,14,0]` e `[1,14,1]` para `puzzle.bigStones`; `storyItems: [[11,'horn']]` no cenário 1; `sign: [9,'Obsidiana: o martelo\nnão quebra. O chifre\ndo Minotauro, sim!']` | `puzzle.ts`: lista `bigStones` igual a `stones`, com tinta escura, que `pound()` (`puzzle.ts:263`) ignora. Novo `smash(f)` que quebra a obsidiana a até 110 px no quadro ativo do golpe quando `baseOf(f.def) === 'minotaur'` (chamar onde o golpe do jogador acerta, perto de `GameScene.ts:2017`) | Dá ao "golpe forte" uma função no mundo, já prometida em `level.ts:3132` e `lore.ts:1568`. O martelo continua com a pedra de ouro |
| **Goblin da Tocha** | `darkcave` (Teias) · cenários 1 e 2 · `level.ts:1709-1710` | Travessia no breu: ilhas sobre a água a 3 tiles (192 px) uma da outra. Com a luz de 140 px a próxima ilha não aparece; com a de 300 px aparece | cenário 1: `storyItems: [[2,'torch']]`; cenário 2: `segments: [[0,4,0],[17,3,0]]`, `floats: [[7,2,1],[12,2,2]]`, inimigo `[[18,'spider_web']]`, `sign: [2,'Breu sobre a água:\na tocha do goblin\nenxerga longe.']`; vela `{screen:2,tile:14}` → `tile:18`; em `volcano`, trocar `storyItems: [[2,'torch']]` (`level.ts:443`) por `[[2,'ember']]` | nenhum (luz de 300 contra 140 px, `haunt.ts:24` e `:373-375`) | Obstáculo "pede, não obriga": a caveira passa decorando o caminho, já que os itens voltam ao morrer. Resolve FOR-05 |

Lagarto, aranha e morcego já têm o seu obstáculo (`moss`, `cloudcastle`, `wingguard` e os sonhos) e ficam como estão nesta rodada.
Critério de aceite: em cada uma das 8 fases, `check-reach` dá FALHA com `__noPower` (só a caveira) e passa com o poder do item
(ver FOR2-05). Placas e dicas em PT e EN.   Dono sugerido: dinamica (dados de `level.ts`) + mecanica (as 4 regras)

### FOR2-02: A Picareta derruba os novos obstáculos de subida (o paredão do tubarão), e não só a aranha
- Lente: Interesting choices / Lente do Problema   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `moss`, `cloudcastle`, `wingguard`, o novo `hightide` c4, qualquer fase depois de `key4`   Custo estimado: P
- Evidência: `src/game/Fighter.ts:623`, `if ((d.climb || this.abilities.has('pickaxe')) ...) this.updateClimb(dt, grounded)`, sem mudança
  desde a rodada 1. A Picareta libera em `key4` (`src/game/abilities.ts:50-56`) e vale em qualquer forma. Com ela, a caveira sobe o
  paredão h4 proposto para o tubarão (FOR2-01) e os paredões de `moss` (h5) e `cloudcastle` (h4).
- Por quê: um poder permanente apaga as formas de subida (P1). Cada obstáculo novo de FOR2-01 que sobe fica sem valor depois do Bosque.
- Proposta: limitar a picareta a **2 tiles (128 px) a partir do ponto onde ela crava**. Em `updateClimb` (`Fighter.ts:666`), guardar
  `climbFromY` ao começar e, se `!d.climb && this.feet < climbFromY - 128`, soltar da parede. A aranha (`d.climb`) continua sem limite.
  Texto em `abilities.ts:55`: "crava e sobe um pouco (2 blocos)". Aceite: `check-reach` com a picareta não sobe paredões ≥ h3 vindo do chão.
  Dono sugerido: mecanica

### FOR2-03: O "arco" do osso e da bolota não existe: o topo fica a 26 e 35 px
- Lente: Theory of Fun / PLAY (o texto promete o que o jogo não faz)   Camada MDA: mecânica
- Gravidade: S3   Alcance: `p_pradaria`, `p_bosque`, `t_gnoll`, `t_sgnome`, Bosque, versus   Custo estimado: P
- Evidência: `characters.ts:156` (osso: `arc: { vy: -150, g: 430 }`, topo 150²/(2·430) ≈ **26 px**) e `characters.ts:433` (bolota:
  `vy: -190, g: 520`, topo ≈ **35 px**). O arpão sobe 4 px (`:169`). Os tiros também atravessam paredes: só pousam por cima, pelo
  `landingY` de `GameScene.ts:1918`. Mesmo assim as placas e falas prometem arco: "Gnoll: o osso voa em arco." (`level.ts:3108`),
  "o osso em arco passa por cima" dos muros (`level.ts:3106`), "Gnomo: a bolota quica em arco." (`level.ts:3140`), "A bolota sobe alto
  e cai quicando." (`lore.ts:1573`) e "ATACAR atira a bolota em arco alto. Boa para acertar quem está lá em cima." (`lore.ts:1574`).
- Por quê: gnoll, gnomo e tubarão viram três tiros quase retos (Koster: um padrão só). A promessa do texto quebra a leitura (P2).
- Proposta: só a bolota muda: `arc: { vy: -520, g: 900 }` (topo ≈ 150 px, alcance na mesma altura ≈ 650 px). Isso dá ao gnomo o
  "tiro que sobe" que o sino alto de FOR2-01 pede. O osso fica como está e passa a ser o "tiro que cai longe" (sino baixo). Tirar
  "quica" de `level.ts:3140` e `lore.ts:1573` (a bolota não quica) e trocar "passa por cima" de `level.ts:3106` por "cai lá longe".
  Vale também para os gnomos inimigos, o que deixa o tiro deles mais legível. Conferir o versus.   Dono sugerido: mecanica

### FOR2-04: A abelha continua sem poder e com o pior golpe (FOR-03 aberto)
- Lente: Interesting choices / Fantasia   Camada MDA: mecânica
- Gravidade: S2   Alcance: Céu de Brasa, versus, rota da abelha no voo   Custo estimado: P
- Evidência: `dados.json → formas.bee`: `reach 58`, `from 5` a 18 fps (278 ms), sem `fly`. Igual a `characters.ts:229-241`. O mel só é
  colocado em `sky` (`dados.json`, fase i=12: `1:honey`, `2:honey`).
- Por quê: um bicho alado que não voa é a forma inútil que o P1 proíbe.
- Proposta: `fly: 1000` (metade do morcego), alcance 58 → 72 e `from` 5 → 4. Assim pegar o mel deixa de piorar a caveira (base: 80 de
  alcance e 111 ms). O obstáculo vem em FOR2-01 (`sky` c3). Dica na 1ª vez sai de graça, porque `GameScene.ts:3119` já mostra a dica
  de voo para qualquer `fly`.   Dono sugerido: mecanica

### FOR2-05: O `check-reach` não sabe arrancada, salto do tubarão, lava do diabrete nem ponte-fantasma
- Lente: Playcentric (Fullerton)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: as 8 fases de FOR2-01 e qualquer fase futura com forma   Custo estimado: P
- Evidência: `scripts/check-reach.cjs:83-89` só registra itens com `climb`, `fly` ou `swim`. `canJump` (`:94-104`) só modela
  escalar (D ≤ 70) e voar (D ≤ 760). Nada de `dash`, `shark`, `imp`, `haunt.ghostFloors` nem `puzzle.bigStones`. A busca por `ghost`,
  `dash` e `shark` no arquivo não acha nada.
- Por quê: sem isso, as 8 fases novas dão FALHA (falso negativo) ou passam sem prova, e P1 fica sem medida automática.
- Proposta: em `powers`, aceitar `dash` (+180 px por arrancada, até 2), `shark` (da água: H ≤ 270 px), `imp` (o mesmo em lava) e `fly`
  pela duração (bee 1000 ms: D ≤ 740). Tratar `ghostFloors` como superfície quando houver alavanca do grupo. Aceite: as 8 fases dão
  FALHA com `__noPower` e passam com os poderes.   Dono sugerido: dinamica

### FOR2-06: Só voo, escalada e nado têm dica: as formas dos obstáculos novos não se explicam
- Lente: PLAY / Curiosidade   Camada MDA: estética
- Gravidade: S3   Alcance: 1ª vez de cada forma, as 8 fases de FOR2-01   Custo estimado: P
- Evidência: `GameScene.ts:3119-3125`: `tip` só existe para `fly`, `climb` e `swim`. A placa do sonho da Lagoa ainda chama o pique de
  "arrancada" (`level.ts:3116`: "Pique dá arrancada", e `lore.ts:1559`: "Toca duas vezes na direção e segura: arrancada!"), que é o
  nome da passiva do goblin.
- Por quê: o jogador só escolhe uma forma se souber o que ela faz (P1, Descoberta). Sem a dica, as placas de FOR2-01 carregam tudo sozinhas.
- Proposta: tabela `SHIFT_TIP: Partial<Record<CharId,string>>` usada em `GameScene.ts:3119` quando não há `fly/climb/swim`: goblin
  "PIQUE no ar: arrancada", tubarão "Caiu na água? Salta de volta", diabrete "Lava não queima: mergulha e salta", gnoll "O osso cai lá
  longe", gnomo "A bolota sobe alto", tocha "Ilumina longe no escuro", minotauro "Quebra obsidiana". Trocar "arrancada" por "corrida"
  em `level.ts:3116` e `lore.ts:1559`. Em PT e EN.   Dono sugerido: estetica

### FOR2-07: O Minotauro continua perdendo em tudo (FOR-02 aberto); o golpe "forte" vale 1
- Lente: Interesting choices   Camada MDA: mecânica
- Gravidade: S3   Alcance: Forja, `p_forja`, `t_minotaur`, versus   Custo estimado: P
- Evidência: `dados.json → formas.minotaur`: speed 200 (a menor), `melee.from 6` a 14 fps (429 ms, o mais lento). `GameScene.ts:2017`:
  `power = ... dungeon?.power ?? 1`, igual para todos. A placa do sonho diz "golpe lento e forte" (`level.ts:3132`).
- Por quê: sem `bigStones` (FOR2-01) e sem dano maior, a forma é armadilha.
- Proposta: em `GameScene.ts:2017`, `power = 2` quando o jogador é minotauro (`baseOf(killer.def) === 'minotaur'`) fora da dungeon.
  Uma linha. Teste: um `gnoll_brute` com armadura cai num golpe a menos.   Dono sugerido: mecanica

### FOR2-08: Goblin e tubarão continuam dominantes (FOR-06 aberto) e a arrancada no ar vira trunfo
- Lente: Interesting choices / Habilidade × Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: campanha e versus   Custo estimado: P
- Evidência: `dados.json → formas.goblin`: `reach 112`, `back 70`, `from 2` (125 ms), mais a arrancada. É o maior alcance das 11
  formas e atinge também atrás. O arpão vai quase reto a 680 px/s (`characters.ts:169`). Com FOR2-01, a arrancada passa a cruzar
  vãos, o que deixa o goblin ainda mais forte.
- Por quê: com o goblin melhor em combate **e** em travessia, a caixa de reserva guarda sempre a lança.
- Proposta: o mínimo para a rodada é `goblin.melee.back` 70 → 30 (`characters.ts`). Ele mantém a frente e perde a cobertura das costas.
  O arpão "um por vez" fica para depois.   Dono sugerido: mecanica

### FOR2-09: Rodada 2 sem robôs: P1 continua sem nenhuma medida automática (FOR-11 aberto)
- Lente: Playcentric   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as rodadas   Custo estimado: M
- Evidência: `validacao/qualidade/rodada-2/resumo.md` lista só `dados.json`, `sensacao.json` e 28 telas: não há pasta `robos/`.
  Na rodada 1, 107 de 128 fases terminaram em `"forma": "skull"` (FOR-11).
- Por quê: os 8 obstáculos novos não terão prova de que dá para passar com a forma.
- Proposta: até existir o perfil "trocador" no coletor, cobrir com `check-reach` (FOR2-05) e um teste `vitest` por regra nova: arrancada
  no ar, diabrete na lava, alvo de tiro e `bigStones`.   Dono sugerido: dinamica

---

## O que está bom

1. **O padrão de `moss`, `cloudcastle` e `wingguard`** (item logo antes, placa curta, obstáculo no mesmo cenário, caixa de reserva
   guardando a forma anterior, `level.ts:2170-2173`) funciona e é o molde de todo o FOR2-01. Não mexer nessas três fases.
2. **A bolota agora vira item** (`GameScene.ts:1866`, `pd.item ?? ...`). Osso e arpão continuam iguais.
3. **Transformação justa e rápida**: `sensacao.json → transformacao`: controle volta em 0,336 s (21 quadros), com proteção durante o giro.
4. **Itens voltam ao morrer** (`restoreStoryItems`): os obstáculos obrigatórios novos nunca deixam a fase sem saída.
5. **As peças para os obstáculos já existem**: ponte-fantasma e alavanca (`haunt.ts:95-110`), salto do tubarão (`GameScene.ts:2642`),
   pedras do martelo (`puzzle.ts:263`) e o raio da tocha (`haunt.ts:373-375`). As 4 regras novas são reaproveitamento, não sistema novo.
