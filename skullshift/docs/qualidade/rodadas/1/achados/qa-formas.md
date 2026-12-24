# Rodada 1 — achados de qa-formas (as 11 formas)

Lentes: Interesting choices (Sid Meier), pilar P1 (virar o inimigo), Theory of Fun (Koster).
Fontes: `validacao/qualidade/rodada-1/` (dados.json, robos/, fases/dossie, capturas) e `src/`.

Tabela usada como base (de `dados.json` → `formas` e `src/game/characters.ts`). "Início" = tempo até o
primeiro quadro que acerta (from ÷ fps). Todo golpe vale o mesmo: 1 abate ou 1 camada de armadura
(`src/scenes/GameScene.ts:1997`, `power = 1` fora da dungeon).

| Forma | Vel. | Golpe | Alcance (frente/trás) | Início | Passiva | Gate obrigatório na campanha |
|---|---|---|---|---|---|---|
| caveira (base) | 240 | espada | 80/0 | 111 ms | defesa, + habilidades | — |
| gnoll | 225 | osso em arco | tiro | 5/16 = 313 ms | — | nenhum |
| tubarão | 245 | arpão reto 680 px/s | tiro | 188 ms | não se afoga (salto) — não explicado | nenhum |
| goblin | 230 | lança | **112/70** | 125 ms | arrancada (dash) | nenhum |
| lagarto | 235 | rabo | 72/64 | 125 ms | nada | moss (canal) |
| aranha | 255 | mordida | 80/0 | 250 ms | escala | moss, cloudcastle, wingguard |
| morcego | 265 | asa | 68/30 | 188 ms | voa 2 s | wingguard |
| goblin-tocha | 235 | tocha | 66/62 | 125 ms | luz 300 px no escuro | nenhum (velas acendem com qualquer forma) |
| abelha | 260 | ferrão | **58**/30 | 278 ms | **nenhuma** | nenhum |
| diabrete | 240 | baforada | 94/0 | 188 ms | — | nenhum |
| gnomo | 235 | bolota em arco | tiro | 375 ms | — | nenhum |
| minotauro | **200** | marreta | 100/0 | **429 ms** | — | nenhum |

---

### FOR-01 — Seis das 11 formas não abrem caminho nenhum: P1 vira só "outro golpe"
- Lente: Interesting choices / Theory of Fun   Camada MDA: dinâmica
- Gravidade: S2   Alcance: 9 mundos (≈90 fases da campanha)   Custo estimado: G
- Evidência: os únicos poderes de travessia estão em `src/game/characters.ts` (`swim` no lagarto :151, `climb` na aranha :198, `fly` no morcego :212, `dash` no goblin :184) e o salto na água do tubarão em `src/scenes/GameScene.ts:952`. Gnoll, abelha, diabrete, gnomo e minotauro não têm nenhuma regra própria fora do golpe (busca por `'gnoll'|'bee'|'imp'|'sgnome'|'minotaur'` em `src/game` e `src/scenes` só acha arte, chefes e voo). Só três fases da campanha têm desafio que exige forma, com placa: `moss` (`src/game/level.ts:2172-2173`), `cloudcastle` (`level.ts:2827`) e `wingguard` (`level.ts:3043`). Em `dados.json`, 105 de 128 fases não têm nenhum item de forma colocado (mundos inteiros como Pradaria, Lagoa, Minas, Forja e Bosque dependem só do que os inimigos soltam).
- Por quê: P1 diz "A forma certa abre o caminho" e "nenhuma forma é inútil" (GDD §2). Sem obstáculo que peça a forma, a escolha não tem troca (Sid Meier) e o padrão de cada forma se esgota no primeiro uso (Koster). Estética ferida: Descoberta (GDD §6, 2º lugar).
- Proposta: dar a cada forma sem passiva um verbo de mundo pequeno e reaproveitável: minotauro quebra pedra rachada (reusar a regra das `stones` do Martelo, `src/game/abilities.ts:79`); diabrete atravessa/acende brasa ou não queima na lava rasa; gnoll/gnomo acertam alavancas e sinos altos com o tiro em arco; abelha plana (ver FOR-03). Depois, pelo menos um desafio obrigatório por mundo com a forma do mundo (cenário "ensinar → torcer" no fim da fase).   Dono sugerido: mecanica

### FOR-02 — O Minotauro é dominado: o mais lento em tudo e o golpe "forte" vale o mesmo que os outros
- Lente: Interesting choices   Camada MDA: mecânica
- Gravidade: S2   Alcance: Forja, Escadaria, t_minotaur, p_forja, versus   Custo estimado: P
- Evidência: `src/game/characters.ts:262-276` — speed 200 (a menor das 11), golpe acerta só no quadro 6 a 14 fps (429 ms, o mais lento), alcance 100. O goblin tem alcance 112 + 70 atrás, sai em 125 ms e ainda dá arrancada (`characters.ts:173-185`). O dano é igual para todos (`src/scenes/GameScene.ts:1997`: `power = 1`, só a dungeon muda). Mesmo assim o jogo promete força: "Lento... mas quando acerta, acerta." (`src/data/lore.ts:1568`) e a placa "Minotauro: golpe lento e forte." (`src/game/level.ts:3132`).
- Por quê: forma que perde em todas as colunas não é escolha, é armadilha (P1: "nenhuma forma é inútil"). A promessa do texto não se cumpre (P2 "Ler e reagir" fica sem recompensa por esperar o golpe lento).
- Proposta: o golpe do minotauro tira 2 camadas de armadura (`power = 2` quando `baseOf(killer.def) === 'minotaur'`) e empurra/atordoa quem defende; opcionalmente não sofre recuo (knockback) enquanto golpeia. Mantém o lento, ganha o "forte".   Dono sugerido: mecanica

### FOR-03 — A Abelha não tem poder nenhum e tem o pior golpe corpo a corpo
- Lente: Interesting choices / Fantasia   Camada MDA: mecânica
- Gravidade: S2   Alcance: Céu de Brasa (`sky`, `emberbees` etc.), Bosque (abelhas inimigas), versus   Custo estimado: P
- Evidência: `src/game/characters.ts:229-241` — alcance 58 (o menor das 11), início 5/18 = 278 ms, sem `fly`, `climb`, `swim` ou `dash`. A caveira base tem alcance 80 e início 111 ms (`characters.ts:113-125`), então pegar o mel piora o jogador. O mel só aparece colocado na fase `sky` (dados.json → fases, i=12, `1:honey`, `2:honey`) e a abelha voa no voo (`src/game/shmup.ts:126`), mas não na plataforma. No Céu de Brasa cair é morrer (`lore.ts:1586`: "cair do céu é cair até o fim").
- Por quê: um bicho alado que não voa quebra a fantasia (GDD §6, Fantasia) e é a "forma inútil" que o pilar P1 proíbe.
- Proposta: dar à abelha `fly` curto (ex.: 900 ms, menos que os 2000 ms do morcego) ou planar segurando PULAR (já existe planar no vento, `level.ts:1626`); alcance do ferrão 58 → 76 e `from` 5 → 3.   Dono sugerido: mecanica

### FOR-04 — Com a Picareta, a caveira escala igual à aranha e o desafio da aranha some
- Lente: Interesting choices / Problema   Camada MDA: dinâmica
- Gravidade: S2   Alcance: `moss`, `cloudcastle`, `wingguard`, qualquer paredão depois do Bosque   Custo estimado: P
- Evidência: `src/game/Fighter.ts:580` — `if ((d.climb || this.abilities.has('pickaxe')) ...) this.updateClimb(...)`: a mesma rotina da aranha. A Picareta libera em `key4`, a 2ª fase do Bosque (`src/game/abilities.ts:50-56`; `areas.ts:100`), e a habilidade vale em qualquer forma (`GameScene.ts:1542`). Logo depois, na mesma área, `moss` pede "Paredão: a aranha escala" (`level.ts:2173`), e o Céu (aberto em qualquer ordem, `dados.json` → areas `ceu` `after-pradaria`) pede "Muralha: escale com a aranha!" (`level.ts:2827`).
- Por quê: a habilidade permanente torna a forma redundante e esvazia os únicos desafios que pedem a aranha (P1; Lente do Problema: o problema já vem resolvido).
- Proposta: diferenciar: a picareta só crava e sobe uma altura limitada (ex.: 2 tiles, ou só em paredes de pedra rachada), a aranha sobe qualquer altura e anda no teto; ou a picareta só funciona como caveira (`this.def.id === 'skull'`). Ajustar `updateClimb` com um limite por fonte.   Dono sugerido: mecanica

### FOR-05 — A fase escura da Caverna não oferece a tocha; a tocha aparece onde não há escuridão
- Lente: Interesting choices / Kishōtenketsu   Camada MDA: dinâmica
- Gravidade: S3   Alcance: `darkcave`, `cave`, `queen`, `volcano`, `princes`   Custo estimado: P
- Evidência: o poder da tocha é só o raio de luz no escuro (`src/game/haunt.ts:373-375`: 300 px contra 140 px; as velas acendem com qualquer forma, `haunt.ts:343-345`). `darkcave` (mecanismo `haunt`) não tem item nem nenhum goblin-tocha entre os inimigos (dados.json: spider, spider_jumper, bat, spider_web, bear_black, bat_vampire, thief, spider_widow). A tocha é colocada em `cave`, `queen`, `volcano` e `princes` (dados.json → itens), fases sem escuridão.
- Por quê: "a fase pede a forma que oferece" falha nos dois sentidos; a única regra do goblin-tocha nunca é ensinada onde importa (P1, P3).
- Proposta: em `darkcave` (`level.ts:1700`), pôr `storyItems: [[2, 'torch']]` no 1º cenário e um `torchgob` no 2º; trocar a tocha de `volcano` por outro item útil lá (ou retirar).   Dono sugerido: dinamica

### FOR-06 — Goblin Lanceiro domina o corpo a corpo e o Tubarão domina à distância
- Lente: Interesting choices / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: campanha inteira e versus   Custo estimado: M
- Evidência: com dano único (`GameScene.ts:1997`), a escolha é só alcance × tempo. Goblin: alcance 112 frente + 70 atrás, início 125 ms, arrancada 900 px/s (`characters.ts:173-185`; `Fighter.ts:12-14`, `503-510`) — vence caveira, lagarto, aranha, morcego, goblin-tocha, abelha, diabrete e minotauro na tabela acima. Tubarão: arpão 680 px/s quase reto, vira item ao cair (`characters.ts:169`; `GameScene.ts:1846`), contra o osso do gnoll a 520 px/s e a bolota do gnomo com 375 ms de início.
- Por quê: com duas formas superiores, as outras viram rebaixamento e a reserva só guarda o goblin/tubarão (Sid Meier: sem troca não há escolha).
- Proposta: dar troca a cada um: arpão do tubarão só sai um por vez (o próximo só depois de o anterior cair, como o osso); goblin perde o alcance de trás (70 → 30). Gnoll e gnomo ganham o que o tiro reto não faz (acertar por cima de cobertura e quem está no alto — já é o texto de `lore.ts`).   Dono sugerido: mecanica

### FOR-07 — Gnomo e Gnoll quase iguais, e a bolota não vira item como o texto ensina
- Lente: Theory of Fun   Camada MDA: mecânica
- Gravidade: S3   Alcance: Bosque, p_bosque, t_sgnome, versus   Custo estimado: P
- Evidência: os dois são tiro em arco que cai (`characters.ts:156` e `:433`). O `ProjectileDef.item` da bolota (`item: 'acorn'`, `characters.ts:433`) é ignorado: o item é decidido pela textura e só osso e arpão viram item (`src/scenes/GameScene.ts:1846`: `pd.tex === 'bone' ? 'bone' : pd.tex === 'harpoon' ? 'harpoon' : undefined`). O prólogo diz "A bolota sobe alto e cai quicando" (`lore.ts:1573`), mas ela some em poeira (`GameScene.ts:1902`).
- Por quê: duas formas com o mesmo padrão não ensinam nada novo (Koster); a promessa do texto quebra a leitura (P2).
- Proposta: usar `pd.item` em `GameScene.ts:1846` (`const kind = pd.item`); fazer a bolota quicar uma vez antes de virar item, o que a separa do osso (o quique acerta quem está atrás de degrau).   Dono sugerido: mecanica

### FOR-08 — Só voo, escalada e nado têm dica ao virar; tubarão, goblin e tocha nunca explicam a passiva
- Lente: PLAY (usabilidade) / Curiosidade   Camada MDA: estética
- Gravidade: S3   Alcance: 1ª vez de cada forma (11 formas)   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:3097-3103` — a dica só existe para `fly`, `climb` e `swim`. O salto do tubarão na água (`GameScene.ts:952-955`) não aparece em nenhuma dica nem no prólogo da Maré (`lore.ts:1541-1550`). A arrancada do goblin (`Fighter.ts:503`) não é dita em lugar nenhum; o prólogo da Lagoa chama o pique comum de "arrancada" (`lore.ts:1559`; placa `level.ts:3116` "Pique dá arrancada"), o nome da passiva do goblin. Depois da 1ª vez, a fala da forma é só piada e some se as falas estiverem desligadas (`GameScene.ts:2918`, `SHIFT_QUIPS` em `lore.ts`).
- Por quê: o jogador não descobre o que a forma faz e não escolhe por ela (P1; GDD §6 Descoberta).
- Proposta: tabela `SHIFT_TIP` por forma (1 linha, mostrada na 1ª vez, independente de `quips`): tubarão "Na água, você salta de volta", goblin "Pique: arrancada", tocha "Ilumina longe no escuro", minotauro/abelha conforme FOR-02/03. Trocar "arrancada" por "corrida" em `lore.ts:1559` e `level.ts:3116`.   Dono sugerido: estetica

### FOR-09 — Goblin Lanceiro e Abelha não têm sonho nem prova de domínio
- Lente: PENS (competência) / Theory of Fun   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Vila dos Ossos (provas), prólogo   Custo estimado: M
- Evidência: `PROLOGUE_SCENES` (`src/data/lore.ts:1530-1597`) ensina tubarão, gnoll, lagarto, aranha, minotauro, gnomo, tocha, diabrete e morcego. As provas são geradas dos sonhos (`src/game/level.ts:3450`, `trial: { world: d.prologue!.world, char, par }`), então existem `t_shark … t_bat` mas não `t_goblin` nem `t_bee` (dados.json → fases). Robôs: `robos/rel_*.json` mostram as 10 provas e nenhuma de goblin ou abelha.
- Por quê: duas formas ficam sem ensino guiado e sem meta de domínio, justamente as que o FOR-03 aponta como sem identidade.
- Proposta: depois de FOR-03, criar `t_goblin` (Pradaria, mundo da lança) e `t_bee` (Céu) reaproveitando o gerador de provas; dica curta no 1º contato (FOR-08).   Dono sugerido: dinamica

### FOR-10 — A primeira fase de verdade entrega 4 formas em 4 cenários, sem obstáculo que peça nenhuma
- Lente: Kishōtenketsu / Fluxo   Camada MDA: dinâmica
- Gravidade: S4   Alcance: `shore` (1ª fase da campanha)   Custo estimado: P
- Evidência: `validacao/qualidade/rodada-1/fases/dossie/shore.md` — cenário 0 crista, 1 osso, 2 lança, 3 arpão; nenhuma placa sobre forma (a única placa é sobre o contra). Captura `fases/capturas/shore/c1.jpg`: ilhas com água entre elas (o lagarto nada), mas nada pede o nado para seguir.
- Por quê: oferta sem pergunta: o jogador troca por troca e não aprende por que uma forma serve (Koster; escolha sem troca).
- Proposta: deixar dois itens em `shore` (crista no cenário 0 com um baú/presente do outro lado da água; arpão no cenário 3 contra o tubarão na ilha distante) e levar osso e lança para as fases da Maré que têm alvo alto ou corredor (ex.: `crabs`, `deck`).   Dono sugerido: dinamica

### FOR-11 — Os robôs nunca pegam item: P1 fica sem nenhuma evidência automática
- Lente: Playcentric (Fullerton)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as rodadas de qualidade   Custo estimado: M
- Evidência: `validacao/qualidade/rodada-1/robos/rel_explorador.json` (e agressivo, cauteloso): 107 de 128 fases terminam com `"forma": "skull"`; as 21 restantes são exatamente as fases que já começam transformadas (`p_*`, `t_*`, `undersea`, `deeplagoon`, `finale`). `grep -ic "item|pega|forma" robos/log_*.txt` = 0. Mesmo `moss`, `cloudcastle` e `wingguard`, que exigem forma, terminam em skull com 7–11% de progresso.
- Por quê: o pilar P1 não é testado; um defeito de alcance em canal/paredão (GDD §7) passaria despercebido.
- Proposta: no coletor (`scripts/qualidade/coletar.cjs`), um 4º perfil "trocador" que aperta PEGAR ao passar por item e registra `formas_usadas` e `trocas` por fase; métrica nova no PLANO §6: "fases com desafio de forma concluídas pelo trocador = 100%".   Dono sugerido: dinamica

---

## O que está bom

1. **Caixa de reserva bem resolvida** (`src/scenes/GameScene.ts:2857-2880`): pegar com caixa vazia guarda a forma atual (como a flor do Mario), agachar + pegar guarda sem trocar, e ao renascer o item cai sozinho (`GameScene.ts:2303`). A placa de `wingguard` ("Voe, escale, voe", `level.ts:3043`) usa isso como desafio. Não mexer.
2. **Itens da fase voltam ao morrer** (`GameScene.ts:2299-2301`, `restoreStoryItems`): nenhum desafio obrigatório fica sem saída.
3. **Toda variante solta o item da base e vira a própria variante** (`src/game/variants.ts:410-413`): ~30 variantes por mundo viram formas com cor e ataque próprios, boa profundidade sem custo de conteúdo.
4. **Transformação justa**: o giro protege o jogador durante a troca (`GameScene.ts:3119`, `p.protect(DUR + 250)`) e devolve o controle em 0,336 s (`sensacao.json` → `transformacao`).
5. **Fases-modelo de combinação** (`moss`, `cloudcastle`, `wingguard`): ensinam e depois torcem (canal → paredão; voa → escala → voa), com placa curta e o item logo antes do desafio. São o padrão a copiar para FOR-01.
