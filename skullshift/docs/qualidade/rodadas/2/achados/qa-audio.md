# Achados — qa-audio (rodada 2)

Lentes: **Juice** (Jonasson e Purho) e **Lente do Prazer Essencial** (Schell).
Fontes: código em `src/` e o pacote `validacao/qualidade/rodada-2/` (sem medida de áudio; a aba ÁUDIO das
configurações de novo não foi capturada: `capturas/telas/settings_paisagem.jpg` mostra só a aba JOGO).

**Rodada 1 já corrigida (não repetir):** AU-01 vinhetas fora do abafamento (`jingleGain`, `src/game/music.ts:584-595`,
`jingleVol` em `music.ts:565-568`); AU-02 aviso sonoro do golpe inimigo (`src/game/Fighter.ts:836-837`);
AU-09 dois `duckMusic` seguidos (`__duckPlan`, `music.ts:735-750`, com teste em `music.test.ts:98`).
**Continuam abertos:** AU-03, AU-04, AU-05, AU-06, AU-07, AU-08, AU-10, AU-11 (reavaliados abaixo, com as linhas
atuais). **Novos:** AU2-01, AU2-05, AU2-06, AU2-09, AU2-10.

---

### AU2-01 — Os avisos dos chefes ("!" e marca no chão) são mudos (novo)
- Lente: Juice / Habilidade vs. Sorte   Camada MDA: mecânica→estética
- Gravidade: S2   Alcance: todos os chefes a pé (Minotauro, Aranha, Príncipes, Reis, Tubarão, Mercador, Xamã) e os chefes de voo   Custo estimado: P
- Evidência: `exclaim()` (`src/game/boss.ts:476-482`) e `warnMark()` (`src/game/boss.ts:471-474`) só desenham;
  são chamados 34 vezes em 7 arquivos (`boss.ts`, `kings.ts`, `princes.ts`, `shamanboss.ts`, `sharkking.ts`,
  `gnollking.ts`, `merchantboss.ts`) e nenhum toca `sfx`. O bote do chefe de voo que a R1-08 criou tem 450 ms
  de aviso só visual: `b.windup = BOSS_DASH_WINDUP` + `popText('!')` (`src/game/shmup.ts:454-457`), pisca em
  `shmup.ts:419-423`, sem som. A R1-02 deu som ao golpe dos capangas, mas os chefes, que batem mais forte,
  ficaram sem.
- Por quê: GDD P2 "Toda ameaça tem aviso (pose, som, brilho) antes do dano". No chefe a atenção visual está
  dividida (barra, capangas, cenário); a deixa auditiva é o que torna a esquiva justa.
- Proposta: um `sfx` dentro de `exclaim()` e de `warnMark()` (um ponto cada, cobre os 34 usos) e no começo do
  `windup` do voo. Som próprio `'warn'` (dois bipes descendentes em triangle, 700→520 Hz, 0,06 s cada) ou,
  sem mexer em `settings.ts`, `sfx('boss', 1.8)` curto.   Dono sugerido: mecanica

### AU-03 — Contra-golpe (CONTRA!) e REBATEU! continuam com o "bip" de menu
- Lente: Prazer Essencial / Juice   Camada MDA: estética
- Gravidade: S3   Alcance: todo o combate   Custo estimado: P
- Evidência: `parryFx()` ainda toca `sfx('select')` (`src/scenes/GameScene.ts:1180`); o rebate de tiro do Empório
  também (`GameScene.ts:1953`). `'select'` = quadrado 880 Hz, 50 ms (`src/game/settings.ts:288-290`), o som mais
  usado do jogo (36 chamadas, quase todas de menu). Marcado para "próximas rodadas" em `rodadas/1/PRIORIDADES.md:68`.
- Por quê: o ápice da perícia (câmera lenta, texto dourado, vibração) soa como mexer no cursor.
- Proposta: `Sfx 'parry'`: "ting" em quinta (1320→1760 Hz triangle + ruído 0,02 s), usado nas duas linhas.
  Dono sugerido: estetica

### AU-04 — Defesa, quebra de defesa e rebate continuam mudos
- Lente: Juice   Camada MDA: estética
- Gravidade: S3   Alcance: todo o combate   Custo estimado: P
- Evidência: bloqueio = só `knockback` + `sparks` (`src/scenes/GameScene.ts:1152-1155`); bloqueio de tiro idem
  (`GameScene.ts:1976-1978`); `guardBreak()` sem `sfx` (`GameScene.ts:1188-1215`); `deflect()` sem som
  (`GameScene.ts:2002-2007`).
- Por quê: o jogador não ouve que a defesa segurou; a meia-lua é o segundo verbo do pilar P2.
- Proposta: `'block'` (clang curto: ruído 0,04 s + square 300→200 Hz) no bloqueio e no `deflect`; `'break'`
  (estalo + queda de tom) no `guardBreak`.   Dono sugerido: estetica

### AU-05 — Transformação (pilar P1) continua com o som de pegar item
- Lente: Prazer Essencial   Camada MDA: estética
- Gravidade: S3   Alcance: toda troca de forma (história, Oficina, versus) e o "puf" do Xamã   Custo estimado: P
- Evidência: `transform()` toca `sfx('pick')` (`src/scenes/GameScene.ts:3097`); o Xamã trocando de forma também
  (`GameScene.ts:3000`); `'pick'` é o mesmo de moeda/item/conquista/subida de nível (22 chamadas).
  `sensacao.json` da rodada 2 mede a transformação, mas o clarão do meio do giro não tem som.
- Por quê: a troca de forma é o coração do jogo; merece assinatura sonora reconhecível.
- Proposta: `'shift'`: varredura 220→880 Hz durante o giro + estalo no clarão do meio (callback de troca do
  `shiftSpin`).   Dono sugerido: estetica

### AU2-05 — A música não para quando a aba/app sai de foco e picota em segundo plano (novo)
- Lente: Heurísticas PLAY (controle) / Juice (mixagem)   Camada MDA: estética
- Gravidade: S3   Alcance: o jogo todo, sobretudo celular e quem troca de aba   Custo estimado: P
- Evidência: nenhum `visibilitychange`, `blur` ou `ctx.suspend()` em `src/` (busca sem resultado fora do editor).
  O relógio da música é `window.setInterval(schedule, 50)` (`src/game/music.ts:714`) que agenda só 0,3 s à frente
  (`music.ts:652`) e pula nota atrasada (`t >= a.currentTime - 0.02`, `music.ts:661`). Em aba escondida o
  navegador segura o `setInterval` em ≥1 s: a cada segundo tocam ~0,3 s de notas e o resto é pulado (música em
  pedaços), e o `AudioContext` segue ligado. O Phaser pausa o laço do jogo, mas esse áudio não é do Phaser.
- Por quê: som tocando com o jogo pausado (ou picotado) quebra o "pequeno e caloroso" (P5) e incomoda no celular.
- Proposta: em `settings.ts`, `document.addEventListener('visibilitychange', ...)`: escondido → `ctx.suspend()`;
  visível → `ctx.resume()` e `barStart = currentTime + 0.1` (já existe a lógica de retomar no compasso seguinte
  em `music.ts:647-650`).   Dono sugerido: estetica

### AU-06 + AU2-06 — Efeitos sem barramento: destoam da trilha e estouram em explosões em cadeia
- Lente: Prazer Essencial (coerência) / Juice (mixagem)   Camada MDA: estética
- Gravidade: S3   Alcance: o jogo todo; picos em derrota de chefe e chefe de voo   Custo estimado: M
- Evidência: cada `sfx` liga direto em `a.destination` (`src/game/settings.ts:233`), sem filtro e sem
  compressor, enquanto a trilha passa por passa-baixa de 3600 Hz (`music.ts:575-582`). Aspereza (AU-06, aberto):
  quadrados de 1800 Hz (`'clack'`, `settings.ts:296`) e 1319 Hz (`'coin'`, `settings.ts:301`). Estouro (novo): a
  derrota de chefe chama `boom()` 14 vezes a cada 95 ms + 1 final (`src/game/boss.ts:503-514`); cada `'boom'` é
  ruído de 0,35 s a 0,3 (`settings.ts:276-279`), então ~4 se sobrepõem (≈1,2 de pico só de ruído, mais o
  tom e a música) → corte digital. O chefe de voo faz o mesmo com 14 `pop()` em 100 ms (`src/game/shmup.ts:502-506`).
- Por quê: GDD P5 (flauta, violão, harpa); chiptune áspero e saturado por cima soa como dois jogos e machuca no fone.
- Proposta: `sfxBus` único (Gain → lowpass ~4500 Hz → `DynamicsCompressor` threshold -12 dB, ratio 6 →
  destination) e `gain.connect(sfxBus)`; limite por tipo (mesmo `kind` no máximo 1 a cada 40 ms); trocar `square`
  por `triangle` nos agudos (`pick`, `coin`, `select`, `clack`).   Dono sugerido: estetica

### AU-07 — Derrota continua sem vinheta ("lose" composta e nunca chamada)
- Lente: Juice / Fluxo   Camada MDA: estética
- Gravidade: S3   Alcance: morte na história, falha da Oficina, derrota na dungeon   Custo estimado: P
- Evidência: `jingleNotes('lose')` existe (`src/game/music.ts:770`) e agora já tocaria em volume cheio (AU-01
  corrigido), mas há 0 chamadas a `jingle('lose')` em `src/`. Morte = `sfx('death')` (`GameScene.ts:2053`),
  `makerFail` = `sfx('death')` (`GameScene.ts:4016`); `DungeonScene.showLose()` não toca nada
  (`src/scenes/DungeonScene.ts:779-790`).
- Por quê: morrer é frequente; deve ser breve e gentil (P4/P5), não um bipe seco ou silêncio.
- Proposta: `jingle('lose')` em `makerFail` e `showLose`; na morte comum da história, só depois de N mortes
  seguidas na mesma fase (ou nunca na primeira, para não cansar), mantendo `sfx('death')` como pancada.
  Dono sugerido: estetica

### AU-08 — Voo: tiro do jogador e tiro inimigo continuam sem som
- Lente: Juice   Camada MDA: estética
- Gravidade: S3   Alcance: fases de voo   Custo estimado: P
- Evidência: `fire()` (`src/game/shmup.ts:535-557`) e `enemyShot()` (`shmup.ts:526-533`, chamado em `shmup.ts:335`
  e `445`) sem `sfx`. Só há som em acerto/morte/chefe (`shmup.ts:404, 483, 565, 637, 648, 671`).
- Por quê: num shmup o tiro inimigo é aviso (P2) e o próprio tiro é o ritmo do prazer essencial.
- Proposta: `sfx('attack', 1.6)` baixo no tiro do jogador, no máximo 1 a cada 120 ms; "fiu" grave
  (`sfx('jump', 0.6)` ou `'shot'`) no disparo inimigo dentro da tela.   Dono sugerido: estetica

### AU2-09 — A visual novel (StoryScene) é muda: texto sem "voz", avanço e escolha sem som (novo)
- Lente: Juice / Lente da Narrativa   Camada MDA: estética
- Gravidade: S3   Alcance: prólogo, capítulos, epílogo e escolha de final   Custo estimado: P
- Evidência: `src/scenes/StoryScene.ts` não importa `sfx` (imports em `StoryScene.ts:1-14`); o texto letra a
  letra (`StoryScene.ts:237-248`) não faz som, nem o avanço de fala, nem a escolha do final. Já a MemoryScene
  tem o bip de digitação (`sfx('click', 1.6)` a cada 4 letras, `src/scenes/MemoryScene.ts:153`): incoerente.
- Por quê: P4 (história contada com carinho); a "voz" por personagem (estilo Animal Crossing/Undertale) dá
  personalidade de graça e marca o ritmo da leitura.
- Proposta: no callback de digitação, `if (n % 3 === 0 && ch !== ' ') sfx('click', VOZ[line.who])` com altura
  por falante (caveira aguda 1,8, Xamã grave 0,9...); `sfx('select')` ao avançar e `sfx('pick')` ao confirmar o final.
  Dono sugerido: estetica

### AU2-10 — Tirar armadura e derrubar o inimigo soam iguais; fim do chefe de voo sem estrondo (novo)
- Lente: Juice (recompensa)   Camada MDA: estética
- Gravidade: S4   Alcance: elites com armadura, todos os inimigos, chefes de voo   Custo estimado: P
- Evidência: camada de armadura = `sfx('hit', comboPitch)` (`src/scenes/GameScene.ts:2024`); golpe fatal no
  inimigo = o mesmo `sfx('hit', comboPitch)` (`GameScene.ts:2053`). No voo, o clarão final do chefe
  (`shmup.ts:508`) não tem som; só os `pop()` com `'hit'`.
- Por quê: o ouvido não distingue "ainda falta" de "caiu"; a derrubada merece o "pop" de recompensa.
- Proposta: na derrubada, `sfx('hit')` + `sfx('clack', 0.6)` (ou um `'ko'` curto); na armadura, `sfx('hit', 0.8)`
  mais grave/metálico; `sfx('boom')` no clarão final do chefe de voo.   Dono sugerido: estetica

### AU-10 — Pouso comum continua mudo
- Lente: Game Feel / Juice   Camada MDA: estética
- Gravidade: S4   Alcance: todas as fases de plataforma   Custo estimado: P
- Evidência: som no pouso só se `p > 0.45` (`src/game/Fighter.ts:405`); `stepFx` só toca para `kind === 'step'`
  (`src/scenes/GameScene.ts:1296`), nunca para `'land'`/`'skid'`. Pulo tem dois sons (`Fighter.ts:519-530`).
- Por quê: pulo sem pouso audível deixa o arco aberto.
- Proposta: em `stepFx`, `'land'` → `sfx('step', 0.7)` mais alto; `'skid'` → `sfx('step', 1.4)`.
  Dono sugerido: estetica

### AU-11 — Configurações ainda dizem "Trilha 8-bit"; aba ÁUDIO sem captura
- Lente: Heurísticas PLAY (consistência)   Camada MDA: estética
- Gravidade: S4   Alcance: configurações, aba ÁUDIO   Custo estimado: P
- Evidência: `src/scenes/SettingsScene.ts:46` — `'Trilha 8-bit: um tema para cada área, chefes e memórias.'`; a
  trilha é soundfont de violão nylon, harpa, flauta (`src/game/music.ts:495-504`). O coletor da rodada 2 de novo
  só capturou a aba JOGO (`capturas/telas/settings_paisagem.jpg`).
- Por quê: promessa errada; contradiz P5.
- Proposta: "Trilha de violão, harpa e flauta: um tema para cada área, chefes e memórias."; ao mexer no slider
  de Música, tocar uma notinha de harpa (prévia no volume novo) em vez de `sfx('select')` (`SettingsScene.ts:222`);
  coletor capturar a aba ÁUDIO.   Dono sugerido: estetica

---

## O que está bom (não mexer)

1. **Vinhetas em barramento próprio** (`music.ts:584-595`, `jingleVol` em `565-568`): a vitória agora soa cheia
   e ainda toca para quem zerou só a música; `__duckPlan` (`music.ts:735-750`) nunca encurta um abaixamento.
   Base certa para ligar `jingle('lose')` (AU-07) sem mexer na mixagem.
2. **Música que nunca corta**: troca só no fim do compasso, andamento deslizando ±8 bpm e versão alternativa a
   cada volta (`music.ts:670-694`); aba escondida retoma no compasso seguinte (`music.ts:647-650`).
3. **Intensidade por situação**: conversa = camada calma, chefe/fuga = rasgueado e +8% (`GameScene.ts:891`,
   `music.ts:661-664, 692`); pausa e vila também (`UIScene.ts:429`, `VillageScene.ts:697`).
4. **Aviso do golpe inimigo** (R1-02, `Fighter.ts:836-844`): som grave + brilho de 60 ms, no início do golpe,
   antes dos quadros ativos. Usar o mesmo padrão nos avisos de chefe (AU2-01).
5. **Variação natural**: ±4% em todo `sfx` (`settings.ts:225`), combo subindo de tom (`comboPitch`), moedas em
   escadinha (`ui/juice.ts:51`) e o "clac" da mandíbula da caveira (`Fighter.ts:405, 522`).
