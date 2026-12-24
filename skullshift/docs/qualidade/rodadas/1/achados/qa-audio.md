# Achados — qa-audio (rodada 1)

Lentes: **Juice** (Jonasson e Purho) e **Lente do Prazer Essencial** (Schell).
Fontes: código em `src/` (o pacote da rodada não tem medida de áudio; a aba ÁUDIO das configurações
não foi capturada — `capturas/telas/settings_paisagem.jpg` mostra só a aba JOGO). Todos os arquivos
de soundfont citados em `src/game/music.ts:490-499` existem em `public/assets/sf/`, então o 404 de
`erros.txt` não é de áudio.

---

### AU-01 — Vinhetas (vitória, nível, memória) são abaixadas por elas mesmas
- Lente: Juice / Recompensa   Camada MDA: estética
- Gravidade: S2   Alcance: todas as fases (vitória), subida de nível, lampejos de memória, créditos   Custo estimado: P
- Evidência: todos os instrumentos são criados com `destination: duckGain` (`src/game/music.ts:508`);
  `playNotes` toca as vinhetas nesses mesmos instrumentos (`src/game/music.ts:755-760`); `jingle()` chama
  `duckMusic(1500|2600, 0.2)` logo antes de tocar (`src/game/music.ts:776-778`) e `memoryTheme()` chama
  `duckMusic(5200, 0.35)` (`src/game/music.ts:766`). Resultado: a harpa/flauta da vitória sai a 20% do volume
  da música (com os padrões master 8, música 6: 0,8×0,6×0,2 ≈ 10%). Além disso `jingle`/`memoryTheme`
  retornam sem tocar nada se `musicVol() <= 0` (`src/game/music.ts:765, 774`): quem zera a música perde
  também o som de vitória e de subida de nível.
- Por quê: a recompensa sonora mais importante (fim de fase, `GameScene.ts:4066, 4188, 4217, 4253`;
  `ui/levelup.ts:23`) quase não se ouve; fere o pilar 6 do GDD (juice) e a estética de Desafio/Recompensa.
- Proposta: criar um `jingleGain` ligado direto ao `bus` (fora do `duckGain`) e um segundo conjunto de
  instâncias `Soundfont` (ou `destination` por nota, se o smplr permitir) para as vinhetas; ou fazer a
  vinheta ir para o `bus` e só o laço da música passar pelo `duckGain`. Usar `master×max(music, sfx)` para
  decidir se a vinheta toca.   Dono sugerido: estetica

### AU-02 — Golpe do inimigo não tem som (ameaça sem aviso sonoro)
- Lente: Juice / Habilidade vs. Sorte   Camada MDA: mecânica→estética
- Gravidade: S2   Alcance: todas as fases com inimigos corpo a corpo   Custo estimado: P
- Evidência: `startAttack()` só toca `sfx('attack')` quando `this.isPlayer` (`src/game/Fighter.ts:783-786`);
  não há nenhum som de preparação (wind-up) em `src/game/ai.ts` nem em `Fighter.ts` (busca por
  `windup|telegraph|aviso` sem resultado no combate).
- Por quê: o GDD P2 diz literalmente "Toda ameaça tem aviso (pose, som, brilho) antes do dano". O contra
  (janela de 170 ms, `sensacao.json: contra_janela_ms`) é muito mais justo com uma deixa auditiva.
- Proposta: no `startAttack()` de inimigo, tocar um som próprio e mais grave (`sfx('attack', 0.7)` ou um
  novo `'swoosh'`), com volume caindo pela distância até o jogador (ex.: só se |dx| < 1 tela). Idealmente
  no início da animação, antes do quadro ativo.   Dono sugerido: mecanica

### AU-03 — O contra-golpe (CONTRA!) usa o "bip" de menu
- Lente: Prazer Essencial / Juice   Camada MDA: estética
- Gravidade: S3   Alcance: todo o combate (contra é o ápice da habilidade)   Custo estimado: P
- Evidência: `parryFx()` toca `sfx('select')` (`src/scenes/GameScene.ts:1169`); `'select'` é um quadrado de
  880 Hz por 50 ms (`src/game/settings.ts:288-290`) e é o som mais repetido do jogo (36 chamadas, quase todas
  de navegação de menu: `JournalScene.ts:248`, `LoadoutScene.ts:65`, `SettingsScene.ts:189` etc.).
- Por quê: o momento de maior perícia (câmera lenta, texto dourado, vibração `buzz([20,30,40])`) soa igual a
  mexer no cursor; o som não "vende" o feito.
- Proposta: novo `Sfx 'parry'`: "ting" metálico brilhante (dois tons em quinta, 1320→1760 Hz triangle + ruído
  curto), mais alto que `select`; usar também em `GameScene.ts:1948` (contra de tiro).   Dono sugerido: estetica

### AU-04 — Defesa, quebra de defesa e rebate de tiro são mudos
- Lente: Juice   Camada MDA: estética
- Gravidade: S3   Alcance: todo o combate   Custo estimado: P
- Evidência: bloqueio normal só faz `knockback` + `sparks` (`src/scenes/GameScene.ts:1140-1143`);
  `guardBreak()` tem tremida, pedaços de escudo e "QUEBROU!" mas nenhum `sfx` (`src/scenes/GameScene.ts:1177-1210`);
  `deflect()` não toca nada (`src/scenes/GameScene.ts:1982-1987`); `sparks()` também não (`GameScene.ts:4621`).
- Por quê: o jogador não ouve que a defesa segurou; a meia-lua é o segundo verbo do pilar P2.
- Proposta: `'block'` (clang curto, ruído 0,04 s + square 300→200 Hz) no bloqueio e no rebate; `'break'`
  (estalo + queda de tom, mais forte) no `guardBreak`.   Dono sugerido: estetica

### AU-05 — Transformação (pilar P1) tem o mesmo som de pegar item
- Lente: Prazer Essencial   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases com item de forma, Oficina, versus   Custo estimado: P
- Evidência: `transform()` toca `sfx('pick')` (`src/scenes/GameScene.ts:3075`); `'pick'` é o mesmo de
  moeda/item/conquista/subida de nível (22 chamadas: `achievements.ts:108`, `escape.ts:262`, `levelup.ts:24`,
  `GameScene.ts:1636, 2863, 2978` ...). O giro dura 21 quadros (`sensacao.json: transformacao`) e tem um
  clarão no meio (`shiftSpin`, `GameScene.ts:3113`) sem som próprio.
- Por quê: a troca de forma é o coração do jogo (P1); merece assinatura sonora reconhecível (como o
  "power-up" do Mario).
- Proposta: `'shift'`: varredura ascendente 220→880 Hz durante o giro + estalo no clarão do meio (chamar no
  callback de troca de `shiftSpin`); se possível, uma notinha de harpa no tom da música via `music.ts`.
  Dono sugerido: estetica

### AU-06 — Efeitos 8-bit crus destoam da trilha acústica filtrada
- Lente: Prazer Essencial (coerência)   Camada MDA: estética
- Gravidade: S3   Alcance: o jogo todo   Custo estimado: M
- Evidência: a música passa por passa-baixa de 3600 Hz (2400 no menu) com violão/harpa/flauta reais
  (`src/game/music.ts:563-571`, `STYLES.menu.lp`), mas os efeitos são ondas quadradas/dente-de-serra ligadas
  direto em `a.destination`, sem filtro (`src/game/settings.ts:232-233`), chegando a 1800 Hz de fundamental
  (`'clack'`, `settings.ts:296`) e 1319 Hz (`'coin'`, `settings.ts:301`) — harmônicos bem acima de 3,6 kHz.
- Por quê: GDD P5 "Pequeno e caloroso… música de flauta, violão e harpa… nenhum elemento de outro jogo".
  Chiptune áspero por cima de violão nylon soa como dois jogos.
- Proposta: criar em `settings.ts` um `sfxBus` (Gain → BiquadFilter lowpass ~4500 Hz → DynamicsCompressor
  → destination) e ligar `gain` nele em vez de `a.destination`; trocar `square` por `triangle` nos sons
  agudos (`pick`, `coin`, `select`, `clack`). Mantém o caráter, tira a aspereza.   Dono sugerido: estetica

### AU-07 — Derrota não tem vinheta (a de "lose" existe e nunca é chamada)
- Lente: Juice / Fluxo (morte como parte do ciclo)   Camada MDA: estética
- Gravidade: S3   Alcance: toda morte em história, falha da Oficina, derrota na dungeon   Custo estimado: P
- Evidência: `jingleNotes('lose')` está composto (`src/game/music.ts:740`), mas nenhuma chamada a
  `jingle('lose')` existe (as únicas são `'win'`, `'seal'`, `'flash'`: `GameScene.ts:1471, 4066, 4188, 4217,
  4253`, `ui/levelup.ts:23`). Morte do jogador = só `sfx('death')`, uma varredura quadrada de 0,5 s
  (`GameScene.ts:2033`, `settings.ts:266-268`), igual em toda morte; `DungeonScene.ts:260` (`showLose`) e
  `GameScene.ts:3971` (`makerFail`) também. Os robôs morreram 71–111 vezes em 128 fases
  (`robos/resumo.txt`): é um som que o jogador ouve muito.
- Por quê: morrer é frequente e deve ser breve e gentil (P4/P5, humor leve), não um bipe seco repetido.
- Proposta: chamar `jingle('lose')` na morte do jogador em história e na derrota da dungeon (depois de
  corrigir AU-01) e manter `sfx('death')` só para a pancada; variar levemente o `pitch` da morte.
  Dono sugerido: estetica

### AU-08 — Fases de voo: tiro do jogador e tiro inimigo sem som
- Lente: Juice   Camada MDA: estética
- Gravidade: S3   Alcance: fases de voo (plane, flight, stormflight, duskflight, skyroute, wingsgate, emberclouds…)   Custo estimado: P
- Evidência: `fire()` (`src/game/shmup.ts:512-540`) cria ondas sônicas/ferrões sem `sfx`; os disparos de
  inimigos (`shmup.ts:317-322`) e `enemyShot()` (`shmup.ts:503-510`) também. Só há som em acerto/explosão
  (`shmup.ts:614, 625, 648`) e chefe (`shmup.ts:391, 460, 542`). As 5 fases de voo são justamente as em que
  os três robôs ficam parados (`robos/resumo.txt`, "POUCO PROGRESSO E PARADO").
- Por quê: num shmup, o som do tiro inimigo é aviso (P2) e o do próprio tiro é o "ritmo" do prazer essencial.
- Proposta: `sfx('attack', 1.6)` bem baixinho no tiro do jogador, limitado a 1 a cada 120 ms; um "fiu" grave
  (`'jump'` com pitch 0,6 ou novo `'shot'`) no disparo inimigo quando ele está na tela.   Dono sugerido: estetica

### AU-09 — Lampejo de memória: dois `duckMusic` seguidos, o segundo apaga o primeiro
- Lente: Juice (mixagem)   Camada MDA: estética
- Gravidade: S4   Alcance: lampejos de memória na história   Custo estimado: P
- Evidência: `memoryFlash()` chama `jingle('flash')` → `memoryTheme()` → `duckMusic(5200, 0.35)`, e logo
  depois `duckMusic(ms)` (`src/scenes/GameScene.ts:1471-1472`). `duckMusic` faz `cancelScheduledValues`
  (`src/game/music.ts:710`), então a duração vira `ms` e o alvo 0,3: se `ms` < 5,2 s a música volta no meio do
  tema de piano (que dura ~5,7 s, `MEMORY_THEME`, `music.ts:740-744`).
- Por quê: o tema da memória é a assinatura da história (P4); ele é cortado pela própria trilha.
- Proposta: em `memoryFlash`, `duckMusic(Math.max(ms, 5800), 0.3)` e remover o `duckMusic` de dentro de
  `memoryTheme` quando chamado daqui (ou fazer `duckMusic` nunca encurtar um abaixamento em curso).
  Dono sugerido: estetica

### AU-10 — Pouso comum é mudo; só queda grande tem "clac"
- Lente: Game Feel / Juice   Camada MDA: estética
- Gravidade: S4   Alcance: todas as fases de plataforma   Custo estimado: P
- Evidência: `Fighter.update` só toca som no pouso se `p > 0.45` (`src/game/Fighter.ts:379-384`);
  `stepFx` só toca `sfx('step')` para `kind === 'step'` (`src/scenes/GameScene.ts:1283`), nunca para `'land'`
  ou `'skid'`. Pulo tem dois sons (`Fighter.ts:480-483`), o pouso de um pulo normal (107 px, `sensacao.json`)
  não tem nenhum.
- Por quê: pulo sem pouso audível deixa o arco "aberto"; o pouso fecha o ciclo de game feel.
- Proposta: em `stepFx`, `if (kind === 'land') sfx('step', 0.7)` com volume maior que o passo; `'skid'`
  com `sfx('step', 1.4)`.   Dono sugerido: estetica

### AU-11 — Texto das configurações diz "Trilha 8-bit", mas a trilha é acústica
- Lente: Heurísticas PLAY (consistência)   Camada MDA: estética
- Gravidade: S4   Alcance: tela de configurações, aba ÁUDIO   Custo estimado: P
- Evidência: `src/scenes/SettingsScene.ts:46` — `help: 'Trilha 8-bit: um tema para cada área, chefes e
  memórias.'`; a trilha usa soundfont FluidR3 de violão nylon, harpa, flauta (`src/game/music.ts:4-6, 490-499`).
- Por quê: promessa errada ao jogador; contradiz P5.
- Proposta: "Trilha de violão, harpa e flauta: um tema para cada área, chefes e memórias."
  (e capturar a aba ÁUDIO no coletor na próxima rodada).   Dono sugerido: estetica

---

## O que está bom (não mexer)

1. **Música que nunca corta** (`src/game/music.ts:617-667, 670-694`): troca de faixa só no início do
   compasso, andamento deslizando ±8 bpm por compasso, uma versão alternativa a cada volta. É o "música que
   respira" do GDD §6 — preservar o relógio único e o `pending`.
2. **Música por mundo e por fase**: 18 faixas com família, modo e solista próprios (flauta de Pã na maré,
   clarinete nas minas, celesta no céu, ocarina em dueto no menu — `music.ts:63-82`) e variação por id de fase
   (`variantOf`, `music.ts:108-122`). Prólogo usa a faixa de cada mundo (`level.ts:3080`).
3. **Intensidade por situação sem corte**: conversa = camada calma (piano e harpa baixinho), chefe/fuga =
   rasgueado cheio e +8% de andamento (`music.ts:524, 638-641`; `GameScene.ts:880`; pausa em `UIScene.ts:429`).
   Responde "a música abaixa nas falas?" com sim, de forma musical.
4. **Variação de altura nos efeitos**: ±4% aleatório em todo `sfx` (`settings.ts:225`) e combo que sobe de tom
   (`comboPitch`, `GameScene.ts:2004, 2033`), moedas em escadinha (`ui/juice.ts:51`) — evita som mecânico.
5. **Volumes separados** geral/efeitos/música (0–10) aplicados ao vivo a cada 50 ms (`music.ts:623`,
   `settings.ts:226`; `SettingsScene.ts:44-46`), e a mandíbula "clac" no pulo e na queda dá personalidade à
   caveira (`Fighter.ts:383, 483`).
