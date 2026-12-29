# Achados: qa-audio (rodada 5)

Lentes: **Juice** (Jonasson e Purho) e **Lente do Prazer Essencial** (Schell).
Fontes: o pacote `validacao/qualidade/rodada-5/` (commit 13c8d8c). Ele não traz nenhuma medida de áudio, e a aba
ÁUDIO ficou fora da coleta pela terceira rodada (`capturas/telas/settings_paisagem.jpg` mostra só a aba JOGO).
Os robôs ainda não estavam prontos. Li também o código atual e rodei `node scripts/musica/analisar.mjs` nos 17
temas, uma ferramenta de leitura da partitura que não abre o jogo.
**Foco da rodada: a trilha nova** (`src/game/music.ts`, `score.ts`, `themes/`, `docs/musica/GUIA.md`) e o voo
refeito (`src/game/flight/`, `shmup.ts`).

**A trilha nova, em resumo:** a composição está boa. As 132 variantes analisadas ficam na região pedida: a nota
mais alta da melodia é Fá5 em todas, como pede o `GUIA.md:9`. Cada fase da `COVER` (`themes/niveis.ts`) tem o seu
jeito. As voltas passam de 60 s, menos as de chefe e de voo, que são de propósito. Os chefes crescem por parte da
barra (energia 13 → 17 → 24). Os problemas estão no que vem **em volta** da trilha: os efeitos destoam dela, o
voo não chega ao clímax no chefe, a vinheta de derrota sai fora do tom e as configurações descrevem a trilha
errado.

**Fechado desde a R4:** metade do AU-08 (o tiro do jogador no voo agora tem som, `sfx('click')`,
`src/game/flight/mount.ts:275`). Também deixou de existir o despejo de notas atrasadas quando a aba volta
(`music.ts:232-235`), uma parte do AU2-05.
**Continuam abertos** (conferidos com as linhas atuais): AU4-01, AU4-02, AU4-03, AU4-04, AU-03, AU-04, AU-05,
AU2-05, AU-06/AU2-06, AU-07/AU2-09, AU-10/AU-11.

---

### AU5-01: Efeitos chiptune crus por cima do dueto acústico: o "sem agudos estridentes" só vale para a música
- Lente: Prazer Essencial (coerência) / Juice (mixagem)   Camada MDA: estética
- Gravidade: S2   Alcance: o jogo todo (todo `sfx`)   Custo estimado: M
- Evidência: a música passa por um passa-baixa de 3600 Hz (`src/game/music.ts:156-162`; 2400 Hz no menu) e usa
  amostras reais de violão de nylon e ocarina (`music.ts:63-66`). Os efeitos ligam cada som direto em
  `a.destination` (`src/game/settings.ts:249-250`), sem filtro e sem compressor, e quase todos são ondas
  quadradas: `clack` 1800 Hz, `coin` 988/1319 Hz, `select` 880 Hz, `pick` até 1320 Hz (`settings.ts:275-321`).
  Uma onda quadrada a 1800 Hz tem harmônicos até mais de 10 kHz, justamente o que o passa-baixa corta na música.
  O comentário ainda diz "Efeitos sonoros 8-bit" (`settings.ts:206`). O dono pediu "sem agudos estridentes"
  (`docs/musica/GUIA.md:9`), e a trilha já cumpre isso. Os efeitos agudos tocam o tempo todo: cada contra, cada
  moeda, cada inimigo derrubado no voo (AU5-03) e cada estalo da caveira.
- Por quê: GDD P5. Com a trilha nova o choque piorou: antes eram dois chiptunes, agora é um violão clássico
  com um videogame de 1985 por cima. É o achado do AU-06 que a música nova promoveu.
- Proposta: um `sfxBus` em `settings.ts`: Gain → lowpass ~4500 Hz (Q 0,5) → `DynamicsCompressor` (−14 dB,
  ratio 6) → destination. Trocar `square` por `triangle` em `pick`, `coin`, `select` e `clack`, e limitar o
  mesmo `kind` a 1 a cada 40 ms. A música e as vinhetas ficam como estão.   Dono sugerido: estetica

### AU4-01 (aberto): No troll, "APAROU!" e "DEFENDEU" tocam o mesmo estalo
- Lente: Juice / Habilidade vs. Sorte   Camada MDA: estética
- Gravidade: S2   Alcance: `coop_boss`, local e online   Custo estimado: P
- Evidência: continua `parry: 'clack'` e `guard: 'clack'` (`src/game/coopscene.ts:97-98`). O aparo toca em
  `coopscene.ts:1019` e a defesa em `src/game/coopboss.ts:619`, com rate 0,7. Está no backlog da R4
  ("Coop, dono coop, v1.3", `docs/qualidade/rodadas/4/RELATORIO.md:42`).
- Por quê: o ouvido não separa o acerto do erro na lição principal do chefe (P2).
- Proposta: a mesma da R4: `guard: 'door'`, e `parry` com o som novo do contra (AU-03). Só o mapa.
  Dono sugerido: coop (estetica)

### AU5-02: O voo não "explode" no chefe: a música estaciona no auge, sem a camada tensa
- Lente: Juice / Curva de interesse   Camada MDA: estética
- Gravidade: S3   Alcance: `flight` e `plane`, as duas fases de voo com chefe   Custo estimado: P
- Evidência: energia por etapa medida pelo analisador. Em `flight:plane` fica 7,7 → 11,9 → **23,9** (auge:
  `incendio`/`labareda`, dyn 0,9/1) → **22,6** (chefe 1: `diabrete`, dyn 0,85) → 23,6 → 24,0. Em `flight:flight`
  fica 5,0 → 10,5 → 20,5 → 21,1 → 21,7 → 21,6. A chegada do chefe **baixa** ou mal sobe a música. As etapas do
  chefe ainda alternam com `vitoria`/`aurora`, as seções de triunfo, antes da vitória: `voo-plane.ts:74` e
  `voo-flight.ts:71`. A camada `tense` (rasgueado de dedo, tampo marcando, violão 15% mais forte e andamento
  +8%, `music.ts:244-246`, `:274`; `score.ts:378-381`) nunca liga no voo. `bossFighting()` só olha `this.boss`
  e o troll do coop (`src/scenes/GameScene.ts:4447-4450`), mas o chefe do voo mora em `this.shmup.boss`
  (`src/game/shmup.ts:303`).
- Por quê: o próprio guia pede que o voo "decole, cresça e exploda no chefe" (`GUIA.md:11`). Hoje o auge gasta
  o dyn 1 antes, e o chefe soa como mais um trecho do auge.
- Proposta: (1) no `bossFighting()`, contar também o chefe do voo vivo e sem `dying`, uma linha; (2) baixar o
  auge (`incendio`, `labareda`, `gloria`, `constelacao`) para dyn ~0,75, para que o chefe com a camada tensa
  seja o ponto mais alto; (3) tirar `vitoria`/`aurora` das etapas 3 e 4 e deixá-las só na 5, a parte final do
  chefe.   Dono sugerido: estetica (música)

### AU5-03: Voo refeito: o bipe do menu virou ameaça, aviso e acerto ao mesmo tempo
- Lente: Juice (leitura) / Prazer Essencial   Camada MDA: estética
- Gravidade: S3   Alcance: as 5 fases de voo e o rei abelha   Custo estimado: P
- Evidência: `sfx('select')` (square 880 Hz, 50 ms, `settings.ts:301-303`) toca em quatro situações:
  - no tiro inimigo, com rate 0,55 (`src/game/shmup.ts:323`);
  - no mergulho "!", com rate 1,6 (`src/game/flight/waves.ts:245`);
  - em **cada** inimigo derrubado da formação, com rate de 0,9 a 1,3 (`waves.ts:261`), que já toca `'hit'` no
    `pop` (`shmup.ts:446`);
  - na mira e na chuva do rei abelha, com rates 1,4 e 0,7 (`src/game/flight/beeboss.ts:278`, `:160`).
  As faixas de tom se cruzam, então o ouvido não sabe se o bipe é "cuidado" ou "acertei". O grito sônico do
  jogador toca `sfx('boss')`, o mesmo rugido dos chefes (`shmup.ts:359`).
- Por quê: num shmup o som é o radar. Ameaça e recompensa com o mesmo timbre confundem justo a leitura que o
  voo refeito quis criar (formação que sobe de tom).
- Proposta: a queda da formação sobe de tom com `'pick'` curto, rate 0,8 + 0,1·n, sem o `'select'`. O
  mergulho e a mira usam o aviso dos chefes (`warnSfx`, `src/game/boss.ts:102-107`). O tiro inimigo passa a
  `'attack'` com rate 0,5, como já propunha o AU-03. O grito usa `'door'` com rate 1,4 e `'boom'` com rate 1,8.
  Dono sugerido: estetica

### AU-03 (aberto): Contra-golpe, REBATEU!, reanimar ainda soam como o cursor do menu
- Lente: Prazer Essencial / Juice   Camada MDA: estética
- Gravidade: S3   Alcance: todo o combate e o coop   Custo estimado: P
- Evidência: `parryFx()` toca `sfx('select')` (`src/scenes/GameScene.ts:1577`), o REBATEU! também
  (`GameScene.ts:2374`), e o coop tem `revive: 'select'` (`coopscene.ts:94`).
- Por quê: o momento de maior perícia soa como mexer no menu. Agora ainda divide o timbre com três avisos do voo
  (AU5-03).
- Proposta: um `Sfx 'parry'` novo, um "ting" em triangle 1320→1760 Hz com ruído de 0,02 s, que passa pelo
  `sfxBus` do AU5-01. Usá-lo no contra, no rebate e no aparo do troll (AU4-01).   Dono sugerido: estetica

### AU-04 (aberto): Defesa, quebra de defesa e rebate de tiro continuam mudos
- Lente: Juice   Camada MDA: estética
- Gravidade: S3   Alcance: todo o combate   Custo estimado: P
- Evidência: o bloqueio faz só `knockback` + `sparks` (`GameScene.ts:1550-1552`). O tiro bloqueado faz
  `sparks` + `deflect` (`GameScene.ts:2399-2400`), e o `deflect()` não tem som (`GameScene.ts:2423-2428`).
  Não há nenhum `sfx` em `guardBreak`.
- Por quê: a meia-lua é o segundo verbo de P2, e o jogador não ouve que a defesa segurou.
- Proposta: `'block'` (ruído de 0,04 s + triangle 300→200 Hz) no bloqueio e no `deflect`; `'break'` no
  `guardBreak`.   Dono sugerido: estetica

### AU-05 (aberto): A transformação (P1) continua com o som de pegar moeda
- Lente: Prazer Essencial   Camada MDA: estética
- Gravidade: S3   Alcance: toda troca de forma (história, Oficina, versus, passe do coop)   Custo estimado: P
- Evidência: `transform()` toca `sfx('pick')` (`GameScene.ts:3587`). O mesmo `'pick'` toca em
  `GameScene.ts:2069`, `:3375`, `:3490` e `:3839`, e na pegada do passe (`catch: 'pick'`, `coopscene.ts:90`).
- Por quê: a troca de forma é o coração do jogo e não tem assinatura sonora. Com a trilha acústica, valia uma
  nota de ocarina no tom da música, como as vinhetas já fazem (`keyNow()`, `music.ts:375-378`).
- Proposta: `'shift'` com uma varredura de 220→880 Hz em triangle e um estalo no clarão. Uma alternativa mais
  barata e mais bonita: exportar de `music.ts` um `chime()` que toque 1–5–1' na ocarina pelo `jingleGain`, no
  tom de `keyNow()`.   Dono sugerido: estetica

### AU5-04 (AU2-05, aberto em parte): Com a aba escondida o jogo congela, mas a trilha segue tocando
- Lente: Heurísticas PLAY (controle)   Camada MDA: estética
- Gravidade: S3   Alcance: o jogo todo, sobretudo no celular   Custo estimado: P
- Evidência: `src/` só tem `visibilitychange` no aviso de ausência do online (`src/net/online.ts:48`) e no toque
  (`src/game/touch.ts:161`). Não existe nenhum `ctx.suspend()`. O `schedule()` roda por `setInterval`
  (`music.ts:302`) e só corrige o compasso na volta (`music.ts:232-235`). Uma aba que toca áudio não é
  estrangulada pelo navegador, então a música continua inteira enquanto o laço do Phaser para.
- Por quê: trocar de app no celular e continuar ouvindo o violão do jogo parado incomoda, e gasta bateria.
- Proposta: em `settings.ts`, aba escondida → `ctx.suspend()`; visível → `ctx.resume()`. O `music.ts` já sabe
  retomar do compasso seguinte.   Dono sugerido: estetica

### AU-07 + AU2-09 (aberto): Derrota da Oficina sem vinheta; visual novel da história muda
- Lente: Juice / Lente da Narrativa   Camada MDA: estética
- Gravidade: S3   Alcance: falha da Oficina, prólogo, capítulos e finais   Custo estimado: P
- Evidência: `makerFail` ainda toca `sfx('death')` (`GameScene.ts:4591`), e `jingle('lose')` só existe no coop
  (`GameScene.ts:1005`). A `StoryScene` importa `playMusic` e `memoryTheme` (`src/scenes/StoryScene.ts:3`),
  mas nenhum `sfx`. A visual novel do coop tem clique a cada fala (`src/scenes/CoopScene.ts:680`).
- Por quê: P4. A música nova da história (`story`, Si menor, 80 bpm, volta de 132 s) é das mais bonitas, mas
  as falas passam em silêncio por cima dela.
- Proposta: `jingle('lose')` em `makerFail`, depois do AU5-05. Na `StoryScene`, `sfx('click')` ao avançar,
  como no coop.   Dono sugerido: estetica

### AU4-02 + AU4-03 (abertos): Coop: passe perdido inaudível; pancada, parede, pedra e queda do troll iguais
- Lente: Juice   Camada MDA: estética
- Gravidade: S3   Alcance: passes do coop, `coop_boss`   Custo estimado: P
- Evidência: `drop: 'step'` (`coopscene.ts:92`, tocado em `:895`) é `noise(0.03, 0.025)` (`settings.ts:318-320`).
  `slam`, `wall`, `rock` e `defeated` continuam todos `'boom'` (`coopscene.ts:101-104`; tocados em
  `coopboss.ts:625`, `:629`, `:648`, `:653`). A derrota do troll é um só `boom`, enquanto os chefes da história
  disparam `boom()` em cadeia (`src/game/boss.ts:531`).
- Por quê: os golpes do troll pedem respostas diferentes, e o som igual não as ensina.
- Proposta: as da R4: `drop: 'door'` com rate 1,5; `wall: 'door'` com rate 0,7; na derrota, `boom` + `'boss'`
  com rate 0,6 e mais 2 `boom` atrasados. Só o mapa e a apresentação.   Dono sugerido: coop (estetica)

### AU5-05: A vinheta de derrota cai num terço maior por cima de músicas em tom menor
- Lente: Prazer Essencial (coerência harmônica)   Camada MDA: estética
- Gravidade: S4   Alcance: toda derrota com `jingle('lose')` (hoje só o coop; amanhã a Oficina, AU-07)
  Custo estimado: P
- Evidência: `jingleNotes('lose')` devolve `[7, 6, 5, 4]` semitons acima da tônica e ignora o parâmetro `minor`
  (`src/game/music.ts:355`), enquanto `win` usa `minor ? 3 : 4` (`music.ts:349-352`). A frase termina no **Dó#**
  em Lá menor. As músicas que tocam por baixo são quase todas menores (Am em world, mare, boss e flight; Gbm no
  troll), e a trilha continua soando a 20% durante a vinheta (`duckMusic(1500, 0.2)`, `music.ts:402`). O Dó# da
  ocarina raspa num semitom no Dó do violão.
- Por quê: a derrota é o único momento de tristeza curta do coop, e sai com uma nota errada.
- Proposta: `[7, 6, 5, minor ? 3 : 4]` e, se quiser fechar, mais uma nota na tônica (`0`, len 0,6).
  Dono sugerido: estetica (música)

### AU-11 + AU-10 (aberto): As configurações prometem "8-bit" para uma trilha de violão e ocarina; o pouso comum é mudo
- Lente: Heurísticas PLAY (consistência) / Game Feel   Camada MDA: estética
- Gravidade: S4   Alcance: aba ÁUDIO; todas as fases de plataforma   Custo estimado: P
- Evidência: `src/scenes/SettingsScene.ts:45-46` diz "sons 8-bit" e "Trilha 8-bit: um tema para cada área,
  chefes e memórias." A trilha agora é "um DUETO de ocarina e violão clássico… com amostras de instrumentos de
  verdade" (`music.ts:23-26`; `GUIA.md:3`). O som de pouso só toca com `p > 0.45` (`src/game/Fighter.ts:432`).
  A aba ÁUDIO segue fora da coleta (`capturas/telas/settings_paisagem.jpg`).
- Por quê: o texto descreve a trilha que o dono substituiu, o contrário de P5.
- Proposta: "Trilha de ocarina e violão: um tema para cada área e um jeito para cada fase." Pouso com
  `sfx('step')` sempre. O coletor deve capturar a aba ÁUDIO.   Dono sugerido: estetica (texto: roteiro)

**Fora do top 12, ainda aberto:** AU4-04. As falas em balão do coop e da história continuam sem clique e sem
abaixar a trilha do chefe (`src/game/speech.ts` não tem `sfx` nem `duckMusic`; a calma só liga com
`this.cutscene`, `GameScene.ts:1256`). A armadura e a derrubada soam iguais (AU2-10).

---

## O que está bom (não mexer)

1. **A trilha como relógio único** (`music.ts:223-303`): a troca de música e de etapa espera o fim do
   compasso, e o andamento desliza ±8 bpm por compasso, sem cortes. A etapa nova recomeça do começo dela
   (`:268-273`). Não mexer no `schedule()`.
2. **As regras da partitura são cumpridas e medidas:** a melodia vai no máximo a Fá5 em todas as variantes,
   cada fase da `COVER` tem o seu jeito, há voltas longas (até 132 s) e o violão nunca cobre a melodia
   (`score.ts:395-409`). O analisador (`scripts/musica/analisar.mjs`) dá a curva de energia, que é a
   ferramenta certa para o AU5-02.
3. **Os chefes crescem com a barra e nunca voltam atrás** (`bossMusicHp`, `music.ts:118-120`, via
   `UIScene.ts:983`; vale também para o troll, `coopboss.ts:616`). A energia sobe de ~13 para ~24 em todos os
   11 chefes.
4. **Vinhetas e tema da memória no tom da música que está tocando** (`keyNow()`, `music.ts:375-405`), num
   barramento próprio fora do abaixamento, com volume `max(música, efeitos)` (`:146-149`). Quem zera a música
   ainda ouve a vitória.
5. **Camadas `calm`/`tense` escritas nota a nota** (`score.ts:378-390`; `music.ts:244`): a pausa e as conversas
   ficam só com um arpejo baixinho, e o chefe ganha rasgueado. Falta só ligar o `tense` no voo (AU5-02).
