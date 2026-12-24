# Achados — qa-chefes (rodada 1)

Lentes: **Fluxo** (Csikszentmihalyi) e **Lente do Problema** (Schell). Fontes: pacote
`validacao/qualidade/rodada-1/` (capturas das arenas, `robos/rel_*.json`, `sensacao.json`, `dossie/`) e o
código dos chefes em `src/game/` e `src/scenes/GameScene.ts`. O jogo não foi rodado.

Números usados nas contas: corpo do jogador 30×50 px em pé e 33 px agachado (`src/game/Fighter.ts:15-16`,
`src/game/crouch.ts:5`); pulo simples 107 px, pulo duplo 185 px (`sensacao.json`); a caixa de contato do chefe
começa a 75% da altura da caixa de dano (`src/game/boss.ts:351`).

### CH-01 — Capangas ficam invisíveis, mas vivos e atacando, depois que o jogador cai
- Lente: Problema / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S2   Alcance: Rei Gnoll, Rei Gnomo, Rei Goblin, Rei Lagarto, Aranha-Rainha, Príncipes, Mercador, Xamã (eco)   Custo estimado: P
- Evidência: quando o jogador morre, `onPlayerDied` só esconde o desenho: `src/game/kings.ts:127`
  (`m.sprite.setVisible(false)`), `src/game/gnollking.ts:183`, `src/game/boss.ts:973`, `src/game/princes.ts:195`,
  `src/game/merchantboss.ts:301`. Nenhum código mostra o desenho de novo. A IA continua lendo a intenção deles
  (`src/scenes/GameScene.ts:915-920`: `active = awake && e.f.alive && ...`, sem olhar se estão visíveis), e o
  corpo a corpo também ignora a visibilidade (`src/scenes/GameScene.ts:1115-1127`). Os capangas nascem em
  `x0+90`, ou seja, `a+140` (`kings.ts:27`, `gnollking.ts:136`), a 20 px do ponto onde o jogador renasce,
  `checkpointX = a+160` (`GameScene.ts:3611`). Os invisíveis ainda contam no limite de 3 vivos (`kings.ts:21-22`,
  `gnollking.ts:129-130`), então o rei para de chamar capangas que dá para ver.
- Por quê: fere o P2 ("toda ameaça tem aviso; morrer é culpa do jogador"). O jogador renasce e morre para algo que
  não aparece na tela, e o chefe volta com a vida cheia (CH-02).
- Proposta: em `onPlayerDied`, matar os capangas sem deixar item (fumaça), em vez de escondê-los; ou destruí-los e
  tirá-los de `enemies`. Um ajudante em `Boss` (`dismissMinions(list)`) resolve todos os chefes de uma vez.   Dono sugerido: mecanica

### CH-02 — Uma morte devolve a vida cheia ao chefe, e a vida dos reis não muda com a dificuldade
- Lente: Fluxo   Camada MDA: dinâmica
- Gravidade: S2   Alcance: os 7 reis, a Rainha, o Minotauro e os Príncipes   Custo estimado: P
- Evidência: `refill()` faz `this.hp = this.maxHp` a cada queda (`src/game/boss.ts:388-404`; o comentário em
  `boss.ts:90-91` diz que é de propósito, "como nos clássicos"). O jogador cai com um toque (os perigos chamam
  `killPlayer`, `boss.ts:308` e `boss.ts:425`). Vidas: Rei Tubarão 18 (`sharkking.ts:43`), Rei Gnoll 22
  (`gnollking.ts:18`), Lagarto, Gnomo e Rainha 22, Goblin e Minotauro 24 (`kings.ts:142,211,280`,
  `boss.ts:550,771`). Só o Xamã muda com a dificuldade (`shamanboss.ts:31`: 4, 6 ou 8). As vidas da fase
  (`progress.ts:417-421`: 10, 6 ou 3) valem para a fase toda, então quem morre nos 2 cenários antes da arena chega
  ao rei com menos tentativas; sem vidas, "A FASE RECOMEÇA" do cenário 0 (`GameScene.ts:3235-3243`). Conta de
  duração (estimada; nenhum robô chegou ao chefe, ver CH-10): um padrão dura cerca de 2,5–3 s mais a pausa de
  650 ms (`boss.ts:230`). Acertando 1 a 2 golpes por padrão, são 12 a 24 padrões, ou seja, 40 a 70 s sem levar
  nenhum toque.
- Por quê: Fluxo. No Difícil (3 vidas) e no mundo 2 (Rei Gnoll, que pela curva do GDD §7 ainda é ensino), o
  jogador precisa de até 70 s seguidos sem erro, e uma falha na Parte III apaga a Parte I e a Parte II. Isso gera
  ansiedade, e as 3 partes da barra só servem de enfeite para o progresso.
- Proposta: guardar a parte. Em `refill()`, voltar só ao topo da parte em que a luta estava
  (`hp = ceil(maxHp * (3 - stage) / 3)`) no Fácil e no Padrão; no Difícil, manter a vida cheia. E, como no Xamã,
  ajustar a vida pela dificuldade (Fácil ×0,75).   Dono sugerido: dinamica

### CH-03 — Língua do Rei Lagarto: alta ou baixa sai na sorte, e o aviso só aparece quando já está acertando
- Lente: Habilidade vs. Sorte / Problema   Camada MDA: mecânica
- Gravidade: S2   Alcance: Rei Lagarto (`lizardking`)   Custo estimado: P
- Evidência: `src/game/kings.ts:308-341`. O "!" (`exclaim`) aparece igual para os dois casos. A altura é sorteada
  depois do aviso (`kings.ts:315`, `low = Math.random() < 0.5`), e a língua estica 620 px em 360 ms (1.720 px/s).
  Com o jogador a 200–400 px, ela chega em 120–230 ms, menos que o tempo de reação. A língua alta
  (`floor-86`, h 22, de floor-97 a floor-75) nunca pega o jogador em pé (o corpo vai até floor-50). Mas pega quem
  pula, porque a subida e a descida do pulo (784 ms) passam por essa faixa enquanto a língua fica esticada
  (840 ms). O dossiê `fases/dossie/lizardking.md` ensina "baixa, pula; alta, agacha", e agachar não muda nada.
- Por quê: P2. A resposta certa (pular ou ficar parado) é cara ou coroa, sem leitura possível. Pela Lente do
  Problema, a dica do Xamã ensina uma resposta (agachar) que não tem efeito.
- Proposta: sortear `low` antes do `exclaim` e mostrar a altura durante o aviso (uma linha pontilhada rosa na
  altura `y` por 500 ms, ou o "!" desenhado nessa altura). Descer a língua alta para `floor-44` com h 16 (de -52 a
  -36): pega quem está em pé e erra quem está agachado (33 px). Assim "alta, agacha" passa a ser verdade.   Dono sugerido: mecanica

### CH-04 — Osso alto do Rei Gnoll nunca acerta quem está em pé: agachar é inútil e a dica ensina errado
- Lente: Problema   Camada MDA: mecânica
- Gravidade: S3   Alcance: Rei Gnoll (`gnollking`); o mesmo vale para as "rajadas em duas alturas" do Xamã (conferir `shamanboss.ts` gusts)   Custo estimado: P
- Evidência: `src/game/gnollking.ts:53-64`. O osso alto vai em `floor-92` com h 46, ou seja, de floor-115 a
  floor-69, acima da cabeça do jogador em pé (floor-50). O osso baixo (floor-46 a floor-6) pega também quem está
  agachado (33 px). O dossiê `fases/dossie/gnollking.md` traz a fala "Baixo, pula; alto, agacha".
- Por quê: um problema com uma resposta só ("pule no baixo, ignore o alto") não é escolha (Schell e Koster: o
  padrão acaba logo). A meia-lua agachada (P2) nunca é treinada contra um chefe.
- Proposta: osso alto em `floor-46` com h 22 (de -57 a -35): pega quem está em pé e erra quem está agachado. O
  baixo continua pedindo pulo.   Dono sugerido: mecanica

### CH-05 — Fala do Xamã "de longe" abre no meio da luta, em cima do lugar onde o rei começa e salta
- Lente: Fluxo (atenção, Lemarchand)   Camada MDA: estética
- Gravidade: S3   Alcance: Rei Tubarão, Rei Gnoll, Rei Lagarto, Rei Goblin, Rei Gnomo (todos com a fala do cenário 2 = arena)   Custo estimado: P
- Evidência: capturas `validacao/qualidade/rodada-1/fases/capturas/goblinking/c3.jpg`, `gnollking/c3.jpg`,
  `lizardking/c3.jpg` e `sharkking/c3.jpg`. O balão ocupa x≈945–1262 e y≈118–220, com a luta já valendo. O código
  só segura a fala durante a faixa PERIGO (`GameScene.ts:1437`, `bossWarnUntil` de 4,2 s, `GameScene.ts:3603`),
  que acaba junto com a entrada do chefe (cerca de 3,9 s, `boss.ts:184-212`). O balão fica aberto por
  `max(2800, len*58)` ms, cerca de 4,3 s (`GameScene.ts:1439`), está numa camada acima dos lutadores
  (`speech.ts:51`, `DEPTH.fx+3`) e fica no canto direito, onde o rei começa (`boss.ts:132`, `x1-220`). No salto do
  Gnoll (vy -1150, ápice de cerca de 300 px, `gnollking.ts:91`) e no do Lagarto, o corpo do rei some atrás do
  balão. Ponto positivo: o balão não cobre a barra (fica a y=130, abaixo das marcas I/II/III).
- Por quê: atenção executiva dividida no momento de maior desafio (GDD §6, estética 1). Texto de lore compete com
  o primeiro padrão do chefe.
- Proposta: nas fases com chefe, a fala do tipo `'x'` do último cenário passa a sair pelo `host.say` no
  `afterIntro` (a luta fica pausada, como nos Príncipes e no Xamã). Ou então segurar a fila de falas enquanto
  `boss.fighting` e soltar depois da vitória.   Dono sugerido: dinamica

### CH-06 — Faixa "MARÉ BAIXA: ATAQUE AGORA!" do Rei Tubarão por cima das marcas I/II/III da barra
- Lente: Fluxo (leitura)   Camada MDA: estética
- Gravidade: S3   Alcance: Rei Tubarão (a faixa aparece a cada ciclo de maré, cerca de 4 vezes por luta)   Custo estimado: P
- Evidência: `validacao/qualidade/rodada-1/fases/capturas/sharkking/c3.jpg`: as letras "I", "II" e "III" aparecem
  dentro de "MARÉ", "ATAQUE" e "AGORA", e o balão do Xamã fica colado ao lado. Código: a faixa fica em
  `cam.scrollY + 150` com fonte de 34 px (`src/game/sharkking.ts:76-80`), e as marcas das partes ficam em
  `y = 88 + ch + 10`, de cerca de 122 a 140 (`src/scenes/UIScene.ts:799-811`). O mesmo vale para "A MARÉ VAI
  SUBIR! SUBA!" (`sharkking.ts:93`).
- Por quê: a meta do PLANO §6 é 0 telas com texto por cima de texto. Esta é justamente a instrução que diz quando
  atacar, e ela fica ilegível.
- Proposta: descer a faixa para `cam.scrollY + 230` (abaixo das marcas e do balão) ou para logo acima da bacia
  (`FLOOR_Y - 260`).   Dono sugerido: estetica

### CH-07 — Investidas que só o pulo duplo vence, sem que nada ensine isso
- Lente: Problema / Fluxo   Camada MDA: mecânica
- Gravidade: S3   Alcance: Rei Goblin (dash), Aranha-Rainha (bote), Minotauro (investida)   Custo estimado: P
- Evidência: o topo da caixa de contato fica em `feet - 0.75*hurtH` (`boss.ts:351`): 120 px no Goblin
  (`kings.ts:211`, hurtH 160), 112,5 px na Rainha (`boss.ts:771`, 150) e 157,5 px no Minotauro (`boss.ts:550`, 210).
  O pulo simples sobe 107 px (`sensacao.json`, `pulo_curto.altura_px`), menos que os três. Só o duplo (185 px) passa.
  A investida vai de parede a parede (`kings.ts:253-265`, `boss.ts:584-607`, `boss.ts:953-965`), então não dá para
  sair do caminho. A dica do dossiê `goblinking.md` diz só "E corre de um lado ao outro".
- Por quê: quem tenta o pulo simples (a resposta natural, que também funciona contra as ondas de chão) morre sem
  entender por quê. O pulo simples passa a 5–13 px da caixa e parece injusto.
- Proposta: durante a investida, baixar a caixa de contato para 60% da altura (sobrescrever `touches` com
  `charging`/`vx !== 0`), para que o pulo simples bem cronometrado passe. Ou manter assim e mudar a dica do Xamã
  para "pula duas vezes".   Dono sugerido: mecanica

### CH-08 — Marca do salto do Gnoll e do Lagarto some antes da queda
- Lente: Habilidade vs. Sorte (aviso)   Camada MDA: mecânica
- Gravidade: S3   Alcance: Rei Gnoll, Rei Lagarto   Custo estimado: P
- Evidência: `warnMark(tx, 700)` (`gnollking.ts:89`, `kings.ts:349`), mas o tempo no ar é `2*|vy|/GRAV`: 1150 e
  2200 dão 1,05 s (`gnollking.ts:91`, `boss.ts:85`); 1100 e 2200 dão 1,0 s no Lagarto (`kings.ts:351`). A marca
  pisca `Math.floor(700/240) = 2` vezes e some de 300 a 350 ms antes do impacto (`boss.ts:460-463`), bem quando
  o jogador decide para onde fugir.
- Por quê: P2. O aviso precisa durar até o golpe; a parte final é a que mais importa.
- Proposta: `warnMark(tx, 1050)` no Gnoll e `warnMark(tx, 1000)` no Lagarto (ou calcular a duração a partir de
  `vy`).   Dono sugerido: mecanica

### CH-09 — Os chefes ignoram a meia-lua e o contra: só desviar conta
- Lente: Problema (os verbos do jogador)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todos os chefes   Custo estimado: M
- Evidência: `updateHazards` só deixa passar quem está `invulnerable` ou `zipping` (`src/game/boss.ts:420`) e
  todo perigo chama `killPlayer` (`boss.ts:425`). O mesmo vale para encostar no chefe (`boss.ts:308`). Não há
  `blocksFrom` nem `parries` em `boss.ts`, ao contrário do corpo a corpo comum (`GameScene.ts:1124-1132`). As
  arenas dos reis não têm item (`dossie/*king.md`, "itens -"), e os robôs entram nelas como `skull`
  (`robos/rel_*.json`).
- Por quê: o GDD §2 (P2) pede "meia-lua de defesa, contra-ataque no tempo certo", e a estética 1 é dominar o
  movimento, o contra e os chefes. Na luta mais importante do mundo, dois dos três verbos de defesa não servem.
  O chefe vira um teste só de esquiva.
- Proposta: deixar a meia-lua de frente bloquear os projéteis leves (ossinhos do `lob`, feitiços do Xamã, bolas
  de teia, `kings.ts:89-119`, `shamanboss.ts:140-170`) com faísca. Os pesados (investida, marreta, ondas)
  continuam letais e ganham contorno vermelho para se distinguir. Um campo `blockable` no `Hazard`
  (`boss.ts:54-65`) basta.   Dono sugerido: mecanica

### CH-10 — Nenhuma evidência dinâmica das lutas: os robôs nunca chegam à arena
- Lente: Playcentric (teste com evidência)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: as 9 arenas de rei, os Príncipes e o Xamã   Custo estimado: M
- Evidência: `validacao/qualidade/rodada-1/resumo.md`: os robôs têm "6 s por fase". Em `robos/rel_*.json`,
  todas as fases de chefe aparecem com `"terminou": false` e progresso de 2–59% (por exemplo `gnollking`
  cauteloso 11%, `queen` cauteloso 2%, `goblinking` explorador 36%). O `fases_log.txt` registra `finale (1 cenários)`,
  mas o dossiê lista 2 cenários: falta a captura do segundo.
- Por quê: sem medir duração, mortes por padrão e quantas tentativas o jogador gasta, CH-02 fica só na estimativa.
  O verificador não consegue comparar antes e depois.
- Proposta: no coletor, um modo "arena" que já começa no último cenário das fases de chefe, roda 60 s, registra
  `boss.hp` por segundo, as mortes por padrão (`pattern k`) e o tempo até vencer. Também capturar o cenário 1 do
  `finale`.   Dono sugerido: dinamica

### CH-11 — Bote da Rainha na Parte III: a teia do chão prende e o tombo cai logo em seguida
- Lente: Habilidade vs. Sorte   Camada MDA: dinâmica
- Gravidade: S4   Alcance: Aranha-Rainha (Parte III)   Custo estimado: P
- Evidência: na Parte III, 40% dos padrões são `spit` seguido de `drop` (`boss.ts:801-804`). As bolas de teia ficam
  paradas no chão por até 3 s (`boss.ts:861-871`: `vx *= 0.4`, `vy = 0`) e prendem por 1,3 s
  (`boss.ts:422-424`). O `drop` persegue o jogador pelo teto (`boss.ts:822-826`) e cai cerca de 1,8 s depois do
  fim do `spit`. Quem pisa numa bola nos últimos ~1,3 s fica preso embaixo da queda, sem saída.
- Por quê: a morte vem de uma combinação que não se lê, não de um erro de execução.
- Proposta: no combo, apagar as bolas do chão (`effect: 'root'`) antes de `drop`, ou não perseguir enquanto
  `time < rootedUntil`.   Dono sugerido: mecanica

### CH-12 — Capangas surgem sem marca no chão, às vezes colados no jogador
- Lente: Problema (aviso)   Camada MDA: mecânica
- Gravidade: S4   Alcance: Reis Gnoll, Gnomo, Goblin e Lagarto   Custo estimado: P
- Evidência: `KingBoss.summon` (`kings.ts:20-33`) e `howl` (`gnollking.ts:128-141`) põem o capanga a 90 px da
  parede depois de um `exclaim` no rei. Não há `warnMark` no lugar, ao contrário da Rainha (`boss.ts:890`,
  `warnMark(x, 500)`). Quem está encostado na parede recebe um gnoll ou goblin mineiro em cima.
- Por quê: o padrão já existe na Rainha; falta só a consistência do aviso (P2).
- Proposta: `this.warnMark(x, 500)` e uma espera de 350 ms antes de cada `spawnEnemy` nos reis, e não nascer a
  menos de 120 px do jogador (espelhar para o outro lado).   Dono sugerido: mecanica

## O que está bom

- **As 3 partes mudam de verdade o que o chefe faz.** `stagePool` dá à Parte II ataques novos e à Parte III todos
  eles, mais rápidos e combinados (`boss.ts:74-79`). Há rugido, tremor e uma pausa de 700 ms na troca de parte
  (`boss.ts:253-260`), e a barra racha e fica vermelha (`UIScene.ts:819-841`). Não mexer na estrutura, só na
  punição (CH-02).
- **Derrota satisfatória, no estilo Mega Man**: pausa no golpe final, 14 explosões piscando, clarão, orbes em dois
  anéis e 1,7 s de respiro antes da vitória (`boss.ts:475-525`).
- **Entrada com suspense e sem dano**: faixa PERIGO, queda do teto, rugido e barra enchendo gomo a gomo. Tudo
  congelado (`boss.ts:184-212`), e os perigos só agem com `fighting` (`boss.ts:420`).
- **A barra do chefe fica livre do balão do Xamã**. O balão "de longe" e o `say` do chefe ficam abaixo das marcas
  I/II/III (`GameScene.ts:3624-3628`, `GameScene.ts:1453`; capturas `gnollking/c3.jpg` e `lizardking/c3.jpg`).
  Corrigir só o momento da fala (CH-05).
- **Rei Tubarão tem uma regra própria e bem anunciada**: maré baixa é a janela de ataque, e a maré alta traz
  arpões que viram degraus (`sharkking.ts:87-117`, `sharkking.ts:241-287`), com faixa de aviso 1,6 s antes da
  maré subir. É o melhor exemplo de "cada mundo, uma regra" (P3) aplicado a um chefe.
