# Achados: qa-audio (rodada 4)

Lentes: **Juice** (Jonasson e Purho) e **Lente do Prazer Essencial** (Schell).
Fontes: o pacote `validacao/qualidade/rodada-4/` (coleta no commit 0091dcb; sem medida de áudio, e a aba ÁUDIO de
novo não foi capturada: `capturas/telas/settings_paisagem.jpg` mostra só a aba JOGO; robôs ainda não prontos) e o
código **atual** (working tree com coop v1.2 e arte rodada 3). As mudanças novas da árvore (`git diff src/`) não
mexem em som: nenhuma linha com `sfx(`, `jingle(`, `playMusic` ou `COOP_SFX` mudou; só poeira em escala inteira,
anel/etiquetas em pixel, `chargeH: 160` e o vau do `coop_2` c2.

**Fechado na rodada 3 (R3-05, não repetir):** AU3-01 (trilha por fase `COOP_MUSIC`, `src/game/coopLevels.ts:582`,
lida em `src/scenes/GameScene.ts:534`; `bossMusic` em `src/game/coopscene.ts:747`), AU3-02 (`catch`/`drop`/`deny`,
`coopscene.ts:818-840`), AU3-03 (chaves `guard/slam/wall/rock/defeated`, `src/game/coopboss.ts:612-655`), AU3-04
(uma vinheta, `GameScene.ts:1022`; `lose` e `death 0.7`, `coopscene.ts:898`, `:908`).
**Novos:** AU4-01 a AU4-04 (o R3-05 ligou as chaves, mas três delas tocam sons que não fazem o trabalho).
**Continuam abertos** (conferidos no código atual, linhas novas): AU-03, AU-04, AU-05, AU2-05, AU-06/AU2-06,
AU-07/AU2-09, AU-08/AU2-10, AU-10/AU-11.

---

### AU4-01: No troll, "APAROU!" e "DEFENDEU" tocam o mesmo estalo (sucesso e erro iguais)
- Lente: Juice / Habilidade vs. Sorte   Camada MDA: estética
- Gravidade: S2   Alcance: `coop_boss` (as 3 partes), local e online   Custo estimado: P
- Evidência: `COOP_SFX` mapeia `parry: 'clack'` e `guard: 'clack'` (`src/game/coopscene.ts:98-99`). O aparo
  certo toca `sfx('parry')` (`coopscene.ts:964`); o golpe na frente defendida toca `sfx('guard', 0.7)`
  (`src/game/coopboss.ts:619`). `'clack'` é square 1800→1200 Hz de 20 ms + ruído 25 ms
  (`src/game/settings.ts:309-313`): a diferença é só a altura (0,7×, e cada som já varia ±4%, `settings.ts:241`).
  A especificação pede "faísca, som de pedra" para a defesa (`docs/coop/MECANICAS.md:374`); um estalo agudo de
  20 ms não soa a pedra. E o CONTRA da história toca outro som (`sfx('select')`, `src/scenes/GameScene.ts:1546`):
  o mesmo gesto tem dois timbres conforme o modo.
- Por quê: o "DEFENDEU" é a lição do chefe (ir pelas costas, GDD-COOP C2) e o aparo é o momento de maior
  perícia; com o mesmo som, o ouvido não separa "acertei" de "errei". Fere o pilar P2.
- Proposta: `guard: 'door'` (triangle 180→90 Hz, 0,3 s, já existe e soa a pedra) com rate 0,8; `parry` passa a
  usar o mesmo som do CONTRA da história (quando o AU-03 criar `'parry'`; até lá, `'coin'` com rate 1,2, que não é
  usado por mais nada no troll). Só o mapa `COOP_SFX`, sem tocar em `settings.ts`.   Dono sugerido: estetica

### AU4-02: O osso perdido do passe (`drop`) continua inaudível
- Lente: Juice   Camada MDA: estética
- Gravidade: S3   Alcance: todo passe que cai no coop (pilar C2)   Custo estimado: P
- Evidência: `drop: 'step'` (`src/game/coopscene.ts:92`), tocado em `passDrop` (`coopscene.ts:840`). `'step'` é
  só `noise(0.03, 0.025)` (`src/game/settings.ts:318-320`): 30 ms a 2,5% de volume, o som mais baixo do jogo
  (feito para passos repetidos). O `rate` não muda ruído (`noise` não lê `pitch`, `settings.ts:261-273`), então
  nem aumentar a taxa ajuda. Na prática o osso que cai na água continua mudo, como na rodada 3.
- Por quê: o passe que falha é a informação que manda a dupla agir (o item boia 5 s e some,
  `coopLevels.ts` meta `c2_vau`); sem som o parceiro de costas não sabe que tem que voltar.
- Proposta: `drop: 'door'` com rate 1,5 (baque oco curto) ou `'hit'` com rate 0,6; quando cai na água
  (`wet`, `coopscene.ts:843`), opcionalmente `'step'` por cima como respingo.   Dono sugerido: estetica

### AU4-03: Pancada, parede, pedra e queda do troll soam quase iguais; a queda é um só estrondo
- Lente: Juice (impacto e recompensa)   Camada MDA: estética
- Gravidade: S3   Alcance: `coop_boss`   Custo estimado: P
- Evidência: `slam`, `wall`, `rock` e `defeated` são todos `'boom'` (`src/game/coopscene.ts:101-104`).
  `'boom'` = ruído 0,35 s a 0,3 + square 120→40 Hz (`settings.ts:295-298`); o ruído (a maior parte do som) não
  muda com `rate`, e os rates 0,8 / 0,6 / 1,3 / 0,5 (`coopboss.ts:625`, `:629`, `:648`, `:653`) só mexem no tom,
  que a 0,6 e 0,5 cai em 72→30 e 60→30 Hz (`Math.max(30, …)`, `settings.ts:255`): abaixo do que um alto-falante
  de celular toca. A derrota do troll é **um** `boom`, contra 15 `boom()` em cadeia nos chefes da história
  (`src/game/boss.ts:531`, `:540`), e o tremor dela é o maior do chefe (600 ms, 0,014, `coopboss.ts:654`).
- Por quê: os quatro golpes pedem respostas diferentes (pular, sair da parede, sair da sombra); som igual não
  ensina. E o clímax da campanha do coop soa menor que um chefe da história.
- Proposta: `wall: 'door'` rate 0,7 (pedra raspando); `rock` fica `'boom'` rate 1,3; `slam` `'boom'` rate 1,0;
  no `defeated`, `boom` + `'boss'` rate 0,6 e mais 2 `boom` a 150 e 300 ms (`scene.time.delayedCall`, só
  apresentação, fora do hash).   Dono sugerido: estetica

### AU4-04: Falas do coop em jogo sem som e sem abaixar a trilha do chefe
- Lente: Lente da Narrativa / Juice (mixagem)   Camada MDA: estética
- Gravidade: S4   Alcance: balões do coop em jogo (Pico, Bolota, troll, legenda); balões da história   Custo estimado: P
- Evidência: `coopSpeak` só cria `SpeechBubble` (`src/scenes/GameScene.ts:994-1013`) e `src/game/speech.ts` não
  tem nenhum `sfx` nem `duckMusic`. A visual novel do coop tem clique a cada fala (`src/scenes/CoopScene.ts:670`).
  Na arena, as falas do troll e da dupla (`BOSS_LINES`, `coopscene.ts:750`) tocam por cima de
  `playMusic('boss')` a volume cheio; `setMusicIntensity` só acalma com `this.cutscene` (`GameScene.ts:1225`).
- Por quê: a fala do troll é o enredo do chefe (P4); entra sem aviso e some sob a trilha tensa.
- Proposta: no construtor de `SpeechBubble` (ou em `coopSpeak`), `sfx('click', 0,9)` ao abrir; em `coopSpeak`
  com o troll vivo, `duckMusic(ms, 0.6)` (abaixamento leve, `music.ts:741`, que nunca encurta).
  Dono sugerido: estetica

### AU-03: Contra-golpe, REBATEU!, reanimar e tiro inimigo do voo ainda soam como o cursor do menu
- Lente: Prazer Essencial / Juice   Camada MDA: estética
- Gravidade: S3   Alcance: todo o combate (história, versus, coop) e o voo   Custo estimado: P
- Evidência: `parryFx()` toca `sfx('select')` (`src/scenes/GameScene.ts:1546`); REBATEU! também
  (`GameScene.ts:2328`); reanimar no coop `revive: 'select'` (`src/game/coopscene.ts:94`); disparo inimigo do voo
  `sfx('select', 0.55)` (`src/game/shmup.ts:611`). `'select'` é square 880 Hz, 50 ms (`settings.ts:302-304`),
  o bipe dos menus.
- Por quê: os momentos de maior perícia e de laço soam como mexer no cursor.
- Proposta: `Sfx 'parry'` ("ting" 1320→1760 Hz triangle + ruído 0,02 s) no contra, no rebate e no aparo do troll
  (AU4-01); `revive` → `'pick'`; disparo inimigo do voo → `'attack', 0.5`.   Dono sugerido: estetica

### AU-04: Defesa, quebra de defesa e rebate de tiro continuam mudos
- Lente: Juice   Camada MDA: estética
- Gravidade: S3   Alcance: todo o combate   Custo estimado: P
- Evidência: bloqueio = `knockback` + `sparks` (`src/scenes/GameScene.ts:1519-1522`); tiro bloqueado = `sparks` +
  `deflect` (`GameScene.ts:2350-2352`); `guardBreak()` sem `sfx` (`GameScene.ts:1555` em diante);
  `deflect()` sem som (`GameScene.ts:2377-2382`).
- Por quê: a meia-lua é o segundo verbo do pilar P2; o jogador não ouve que a defesa segurou.
- Proposta: `'block'` (ruído 0,04 s + square 300→200 Hz) no bloqueio e no `deflect`; `'break'` (estalo + queda de
  tom) no `guardBreak`.   Dono sugerido: estetica

### AU-05: Transformação (pilar P1) continua com o som de pegar moeda (agora também a pegada do passe)
- Lente: Prazer Essencial   Camada MDA: estética
- Gravidade: S3   Alcance: toda troca de forma (história, Oficina, versus, passe do coop)   Custo estimado: P
- Evidência: `transform()` toca `sfx('pick')` (`src/scenes/GameScene.ts:3516`), antes do `shiftSpin`; a pegada do
  passe usa `catch: 'pick'` (`src/game/coopscene.ts:90`). `'pick'` também é moeda, item, conquista e nível.
- Por quê: a troca de forma é o coração do jogo e do coop; merece assinatura sonora reconhecível.
- Proposta: `'shift'`: varredura 220→880 Hz no giro + estalo no clarão; `catch` usa a versão curta.
  Dono sugerido: estetica

### AU2-05: Áudio continua tocando (e picotando) com a aba escondida
- Lente: Heurísticas PLAY (controle) / Juice (mixagem)   Camada MDA: estética
- Gravidade: S3   Alcance: o jogo todo, celular, coop online   Custo estimado: P
- Evidência: os únicos `visibilitychange` de `src/` são o aviso de ausência do online (`src/net/online.ts:36-38`,
  só `match.away`) e o toque (`src/game/touch.ts:161`); nenhum `ctx.suspend()`. O `sfx` só retoma o contexto
  (`src/game/settings.ts:247`).
- Por quê: som com o jogo parado incomoda (P5); a trilha agendada por `setInterval` picota com a aba escondida.
- Proposta: em `settings.ts`, `visibilitychange`: escondido → `ctx.suspend()`; visível → `ctx.resume()`.
  Dono sugerido: estetica

### AU-06 + AU2-06: Efeitos sem barramento: destoam da trilha e estouram nas explosões em cadeia
- Lente: Prazer Essencial (coerência) / Juice (mixagem)   Camada MDA: estética
- Gravidade: S3   Alcance: o jogo todo; derrota de chefe e voo   Custo estimado: M
- Evidência: cada `sfx` liga direto em `a.destination` (`src/game/settings.ts:250`), sem filtro nem
  compressor; quadrados agudos em `'clack'` 1800 Hz e `'coin'` 1319 Hz (`settings.ts:309-317`), e o `'clack'`
  agora também é a defesa e o aparo do troll (AU4-01); 15 `boom()` na derrota de chefe (`src/game/boss.ts:531-540`).
- Por quê: GDD P5 (violão, harpa, flauta); chiptune áspero e saturado por cima soa como dois jogos.
- Proposta: `sfxBus` (Gain → lowpass ~4500 Hz → `DynamicsCompressor` −12 dB, ratio 6 → destination); mesmo `kind`
  no máximo 1 a cada 40 ms; `triangle` em `pick`, `coin`, `select`, `clack`.   Dono sugerido: estetica

### AU-07 + AU2-09: Derrota da Oficina sem vinheta e visual novel da história muda
- Lente: Juice / Lente da Narrativa   Camada MDA: estética
- Gravidade: S3   Alcance: falha da Oficina, derrota da dungeon; prólogo, capítulos e finais   Custo estimado: P
- Evidência: `jingle('lose')` agora toca só no coop (via `host.sfx('lose')`, `GameScene.ts:982`); `makerFail`
  continua com `sfx('death')` (`GameScene.ts:4504`). `src/scenes/StoryScene.ts` não importa `sfx` (imports `:1-14`),
  enquanto a visual novel do coop tem clique (`src/scenes/CoopScene.ts:670`).
- Por quê: P4 (história com carinho) e coerência entre telas de diálogo; o coop já tem o que a história não tem.
- Proposta: `jingle('lose')` em `makerFail` e na derrota da dungeon; na StoryScene, `sfx('click')` a cada 3 letras,
  `'select'` ao avançar e `'pick'` ao confirmar o final.   Dono sugerido: estetica

### AU-08 + AU2-10: Voo sem som no tiro do jogador; derrubar e tirar armadura soam iguais
- Lente: Juice (ritmo e recompensa)   Camada MDA: estética
- Gravidade: S4   Alcance: fases de voo; elites com armadura   Custo estimado: P
- Evidência: `fire()` do voo sem `sfx` (`src/game/shmup.ts:619-641`; o disparo inimigo tem, `:608-612`). Armadura
  = `sfx('hit', comboPitch)` (`src/scenes/GameScene.ts:2399`); golpe fatal = o mesmo (`GameScene.ts:2432`).
- Por quê: o próprio tiro é o ritmo do shmup; o ouvido não distingue "falta" de "caiu".
- Proposta: `sfx('attack', 1.6)` no `fire()` com trava de 120 ms (como o inimigo); na derrubada, `'hit'` +
  `sfx('clack', 0.6)`; na armadura, `sfx('hit', 0.8)`.   Dono sugerido: estetica

### AU-10 + AU-11: Pouso comum mudo; configurações ainda prometem "8-bit"
- Lente: Game Feel / Heurísticas PLAY (consistência)   Camada MDA: estética
- Gravidade: S4   Alcance: todas as fases de plataforma; aba ÁUDIO   Custo estimado: P
- Evidência: som de pouso só se `p > 0.45` (`src/game/Fighter.ts:419`); `stepFx` não toca som
  (`src/scenes/GameScene.ts:1635-1645`). `src/scenes/SettingsScene.ts:45-46`: "sons 8-bit" e "Trilha 8-bit"
  (a trilha é de violão, harpa e flauta). A aba ÁUDIO segue fora da coleta (`capturas/telas/settings_paisagem.jpg`).
- Por quê: pulo sem pouso audível deixa o arco aberto; promessa errada contradiz P5.
- Proposta: `'land'` → `sfx('step')` sempre (e `clack` acima de 0,45 como hoje); texto "Trilha de violão, harpa e
  flauta: um tema para cada área, chefes e memórias."; coletor capturar a aba ÁUDIO.   Dono sugerido: estetica

---

## O que está bom (não mexer)

1. **Trilha por fase e de chefe no coop** (`COOP_MUSIC`, `src/game/coopLevels.ts:582`; `bossMusic`,
   `src/game/coopscene.ts:747`; `GameScene.ts:983`): minas nas cavernas, lagoa no vau, `boss` no troll.
2. **Uma vinheta por vitória e derrota com `lose`** (`coopscene.ts:655`, `:908`; `GameScene.ts:1022`): o
   abaixamento da música não se repete. Usar o mesmo caminho para a Oficina (AU-07).
3. **Mapa `COOP_SFX` único com teste** (`coopscene.ts:88-106`, teste em `coophooks.test.ts`): toda chave existe;
   os achados AU4-01 a AU4-03 são só troca de valor no mapa.
4. **Avisos com som e trava** (`warnSfx`, `src/game/boss.ts:102-107`; `warn` do troll com tom por golpe,
   `coopboss.ts:621-622`; disparo inimigo do voo com trava de 120 ms, `shmup.ts:608-612`).
5. **Som vem do evento, não da simulação** (`apply()`, `coopscene.ts:804-970`): o online segue determinístico.
   As correções acima devem continuar só na apresentação (nada no hash).
