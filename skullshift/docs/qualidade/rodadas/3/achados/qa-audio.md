# Achados: qa-audio (rodada 3)

Lentes: **Juice** (Jonasson e Purho) e **Lente do Prazer Essencial** (Schell).
Fontes: o pacote `validacao/qualidade/rodada-3/` (coleta no commit 7212a3c; sem medida de áudio, e a aba ÁUDIO de
novo não foi capturada: `capturas/telas/settings_paisagem.jpg` mostra só a aba JOGO) e o código **atual** (working
tree depois de 34ff4c9 e 40ddceb), incluindo o modo coop (`src/game/coop*.ts`, `CoopScene`, `docs/coop/`).

**Fechado na rodada 2 (não repetir):** AU2-01 avisos dos chefes com som (`warnSfx()` com trava, `src/game/boss.ts:102-107`,
chamado em `warnMark` `:496` e `exclaim` `:502`); bote do chefe de voo com som (`src/game/shmup.ts:484`); disparo
inimigo do voo com som e trava de 120 ms (`shmup.ts:558-561`). Rodada 1: AU-01, AU-02, AU-09.
**Novos (coop):** AU3-01, AU3-02, AU3-03, AU3-04. **Continuam abertos** (conferidos no código atual, linhas novas):
AU-03, AU-04, AU-05, AU2-05, AU-06/AU2-06, AU-07, AU-08 (só o tiro do jogador), AU2-09, AU2-10, AU-10, AU-11.

---

### AU3-01: O coop toca a trilha da Maré em todas as fases, inclusive no chefe (novo)
- Lente: Prazer Essencial / Juice (contexto)   Camada MDA: estética
- Gravidade: S2   Alcance: as 4 fases do coop (`coop_1`, `coop_2`, `coop_3`, `coop_boss`), local e online   Custo estimado: P
- Evidência: as fases do coop não estão em nenhuma área (`src/game/areas.ts:186-191` procura em `a.levels`) e não
  têm `prologue`, `trial` nem `mood`; a escolha da trilha cai no padrão `?? 'mare'` (`src/scenes/GameScene.ts:533`).
  `coop_1` e `coop_3` são cavernas (`theme: 'cave'`, `tiles: 'tiles_mine'`, `src/game/coopLevels.ts:39`, `:218`) e
  tocam o tema do mar. No chefe, o Troll do Vau é criado pelo diretor do coop (`src/game/coopscene.ts:623-638`),
  não em `GameScene.boss`, então nem `playMusic('boss')` (`GameScene.ts:4093`, só para chefes da história) nem a
  intensidade `'tense'` (`GameScene.ts:1199` lê `bossFighting()`, `:4330-4332`, que olha só `this.boss`) disparam:
  a luta contra o troll é na trilha calma da praia, igual à da ponte vazia antes dele.
- Por quê: GDD-COOP C5 "Arte, música e regras do Skullshift" (`docs/coop/GDD-COOP.md:38`); o chefe é o clímax da
  campanha e soa igual ao corredor. Mesma regra que a história já segue (chefe = trilha/intensidade própria).
- Proposta: um campo `music` nas 4 definições (`coop_1`/`coop_3` → `'minas'`, `coop_2`/`coop_boss` → `'lagoa'` ou
  `'mare'`) lido por `levelMood` (já é a via da Oficina, `GameScene.ts:527-532`); no `startBoss` do coop
  (`coopscene.ts:623`) chamar `playMusic('boss', 'coop_boss')` e fazer `bossFighting()` também valer para
  `this.coop?.boss` vivo.   Dono sugerido: estetica

### AU3-02: A pegada do passe de forma (mecânica central do coop) é muda; só a "perfeita" toca (novo)
- Lente: Juice / Prazer Essencial   Camada MDA: estética
- Gravidade: S2   Alcance: todo passe no coop (pilar C2), local e online   Custo estimado: P
- Evidência: em `passCatch` (`src/game/coopscene.ts:709-723`) a única chamada de som é `sfx('perfect')`, dentro de
  `if (e.perfect)`. A troca em si usa `host.transform(..., true)` (`coopscene.ts:716`), e o caminho rápido do host
  só faz `applyChar` + poeira, sem `sfx` (`src/scenes/GameScene.ts:948-955`; o `sfx('pick')` fica no `transform`
  normal, `GameScene.ts:3485`, que o passe pula). `passDrop` (osso perdido, `coopscene.ts:724-731`) e `passDenied`
  ("NÃO", `coopscene.ts:706-708`) também são mudos. Resultado: arremesso tem som (`throw` → `'attack'`), a pegada
  comum, que é o pagamento do arremesso, não tem.
- Por quê: GDD-COOP pilar C2 (o passe é "a" mecânica do modo) e GDD P1 (a troca de forma é o coração do jogo).
  Arremesso sem pegada audível deixa o gesto sem fim, e o parceiro de costas para o osso não sabe se pegou.
- Proposta: no `passCatch`, sempre `this.host.sfx?.('catch')` (mapear `catch: 'pick'` no `SFX` do host,
  `GameScene.ts:905`; a perfeita continua com `coin` por cima); `passDrop` → `'drop'` mapeado em
  `'step', 0.6`; `passDenied` (fora de `'base'`) → `'deny'` mapeado em `'hit', 0.6`. Só chaves novas no mapa, sem
  mexer em `settings.ts`.   Dono sugerido: estetica

### AU3-03: Troll do Vau: "frente defendida" toca uma chave inexistente e os impactos são mudos (novo)
- Lente: Juice / Habilidade vs. Sorte   Camada MDA: estética
- Gravidade: S2   Alcance: `coop_boss` (as 3 partes)   Custo estimado: P
- Evidência: `defended` chama `this.host.sfx?.('guard')` (`src/game/coopboss.ts:617-619`), mas o mapa do host é
  `{ throw, perfect, revive, pop, parry, boss, jump }` (`src/scenes/GameScene.ts:905`) e o despacho faz
  `SFX[key] && sfx(...)` (`GameScene.ts:961`): `'guard'` não existe, então o golpe na frente defendida é **mudo**.
  A especificação pede "faísca, som de pedra" (`docs/coop/MECANICAS.md:374`). Além disso, `slam`, `wall`, `rock` e
  `defeated` só tremem a tela (`coopboss.ts:623-650`), sem som de pancada, de parede, de pedra caindo nem de queda
  do chefe (os chefes da história têm `boom()` em cadeia, `boss.ts:528-538`).
- Por quê: GDD P2 e a regra do próprio chefe: o "DEFENDEU!" é o que ensina a dupla a ir pelas costas; sem o som de
  pedra o jogador acha que acertou. Impacto sem som contradiz o tremor forte que o acompanha.
- Proposta: no `SFX` do host, `guard: 'door'` (triangle grave 180→90 Hz, soa a pedra) e chaves `slam: 'boom'`,
  `rock: 'boom'` (com `rate` 1,3), `wall: 'door'`; no `play()` do troll, `sfx('slam')`, `sfx('rock')`, `sfx('wall')`
  e `sfx('boss', 0.8)` + `'boom'` em `defeated`. Um teste em `coophooks.test.ts` que toda chave usada por
  `coopboss.ts`/`coopscene.ts` existe no mapa (evita o próximo `'guard'`).   Dono sugerido: estetica

### AU3-04: Vitória do coop toca a vinheta duas vezes; a queda da dupla não tem nenhuma (novo)
- Lente: Juice (recompensa) / Prazer Essencial   Camada MDA: estética
- Gravidade: S3   Alcance: fim de toda fase do coop e todo "A dupla caiu"   Custo estimado: P
- Evidência: `win()` do diretor toca `this.host.sfx?.('win')` → `jingle('win')` (`src/game/coopscene.ts:566-571`,
  `GameScene.ts:961`); `WIN_F = 90` quadros depois (`coopscene.ts:76`, `:378`) `finish()` chama `host.win`, e
  `coopWin` toca `jingle('win')` de novo (`GameScene.ts:991-996`). Duas vinhetas a 1,5 s uma da outra (4,5 s no
  chefe, `coopscene.ts:668`), cada uma abaixando a música por 1,5 s (`music.ts:816`). Na derrota: `gameOver` só
  mostra a faixa "A dupla caiu" (`coopscene.ts:779-781`), `wipe` e `lifeLost` (`:764-778`, `:761-763`) também sem
  som, e `jingle('lose')` continua com 0 chamadas em `src/` (ver AU-07).
- Por quê: a vitória repetida soa como erro e apaga a fala de vitória; a derrota em silêncio não marca o recomeço.
- Proposta: tirar o `jingle('win')` de `coopWin` (fica o do `win()`, que é o momento da vitória) **ou** o do
  `win()`; no `gameOver`, `jingle('lose')`; no `wipe`, `sfx('death', 0.7)` uma vez.   Dono sugerido: estetica

### AU-03: Contra-golpe, REBATEU! e reanimar no coop ainda soam como o cursor do menu
- Lente: Prazer Essencial / Juice   Camada MDA: estética
- Gravidade: S3   Alcance: todo o combate (história, versus, coop) e o voo   Custo estimado: P
- Evidência: `parryFx()` toca `sfx('select')` (`src/scenes/GameScene.ts:1520`); Espada Rebatedora também
  (`GameScene.ts:2302`). Novos usos do mesmo bipe: reanimar o parceiro no coop (`revive: 'select'`,
  `GameScene.ts:905`) e todo disparo inimigo do voo (`sfx('select', 0.55)`, `src/game/shmup.ts:561`). `'select'` é
  quadrado 880 Hz, 50 ms (`src/game/settings.ts:302-304`), com 42 chamadas em `src/`, quase todas de menu.
- Por quê: os momentos de maior perícia e de laço (contra, reanimar) soam como mexer no cursor.
- Proposta: `Sfx 'parry'` ("ting" em quinta, 1320→1760 Hz triangle + ruído 0,02 s) no contra e no rebate;
  `revive` → `'pick'` (ou `'parry'`); disparo inimigo do voo → `'attack', 0.5`.   Dono sugerido: estetica

### AU-04: Defesa, quebra de defesa e rebate de tiro continuam mudos
- Lente: Juice   Camada MDA: estética
- Gravidade: S3   Alcance: todo o combate   Custo estimado: P
- Evidência: bloqueio = `knockback` + `sparks` (`src/scenes/GameScene.ts:1492-1495`); tiro bloqueado = `sparks` +
  `deflect` (`GameScene.ts:2326-2328`); `guardBreak()` sem `sfx` (`GameScene.ts:1529-1559`, o "QUEBROU!" é só
  texto); `deflect()` sem som (`GameScene.ts:2351-2356`).
- Por quê: a meia-lua é o segundo verbo do pilar P2; o jogador não ouve que a defesa segurou.
- Proposta: `'block'` (ruído 0,04 s + square 300→200 Hz) no bloqueio e no `deflect`; `'break'` (estalo + queda de
  tom) no `guardBreak`.   Dono sugerido: estetica

### AU-05: Transformação (pilar P1) continua com o som de pegar moeda
- Lente: Prazer Essencial   Camada MDA: estética
- Gravidade: S3   Alcance: toda troca de forma (história, Oficina, versus)   Custo estimado: P
- Evidência: `transform()` toca `sfx('pick')` (`src/scenes/GameScene.ts:3485`), antes do giro do `shiftSpin`
  (`:3488`), cujo clarão do meio não tem som; `'pick'` tem 26 chamadas (moeda, item, conquista, nível).
- Por quê: a troca de forma é o coração do jogo; merece assinatura sonora reconhecível (e serviria ao passe do
  coop, AU3-02).
- Proposta: `'shift'`: varredura 220→880 Hz durante o giro + estalo no callback do clarão; o passe do coop usa uma
  versão curta.   Dono sugerido: estetica

### AU2-05: Áudio continua tocando (e picotando) com a aba escondida; pior agora com o coop online
- Lente: Heurísticas PLAY (controle) / Juice (mixagem)   Camada MDA: estética
- Gravidade: S3   Alcance: o jogo todo, celular, e o coop online (quem troca de aba para mandar o convite)   Custo estimado: P
- Evidência: nenhum `visibilitychange` nem `ctx.suspend()` em `src/` (busca só acha CSS do editor). O `sfx`
  só sabe **retomar** o contexto (`src/game/settings.ts:247`). A trilha é agendada por `setInterval` 0,3 s à frente
  (`music.ts`, mesma lógica da rodada 2), que o navegador segura em ≥ 1 s com a aba escondida: música em pedaços.
- Por quê: som com o jogo parado incomoda (P5); no online o jogo segue (lockstep) e a música picota.
- Proposta: em `settings.ts`, `visibilitychange`: escondido → `ctx.suspend()`; visível → `ctx.resume()` e retomar
  no compasso seguinte (lógica já existente em `music.ts`).   Dono sugerido: estetica

### AU-06 + AU2-06: Efeitos sem barramento: destoam da trilha e estouram nas explosões em cadeia
- Lente: Prazer Essencial (coerência) / Juice (mixagem)   Camada MDA: estética
- Gravidade: S3   Alcance: o jogo todo; picos na derrota de chefe e no chefe de voo   Custo estimado: M
- Evidência: cada `sfx` liga direto em `a.destination` (`src/game/settings.ts:249-250`), sem filtro nem compressor;
  quadrados agudos em `'clack'` 1800 Hz e `'coin'` 1319 Hz (`settings.ts:309-317`); derrota de chefe com 14
  `boom()` a cada 95 ms + 1 final (`src/game/boss.ts:528-538`), cada `'boom'` ruído 0,35 s a 0,3
  (`settings.ts:295-297`), ~4 sobrepostos.
- Por quê: GDD P5 (violão, harpa, flauta); chiptune áspero e saturado por cima soa como dois jogos.
- Proposta: `sfxBus` (Gain → lowpass ~4500 Hz → `DynamicsCompressor` −12 dB, ratio 6 → destination); mesmo `kind`
  no máximo 1 a cada 40 ms; `triangle` em `pick`, `coin`, `select`, `clack`.   Dono sugerido: estetica

### AU-07 + AU2-09: Derrota sem vinheta e visual novel muda
- Lente: Juice / Lente da Narrativa   Camada MDA: estética
- Gravidade: S3   Alcance: falha da Oficina, derrota da dungeon, fim do coop; prólogo, capítulos e finais   Custo estimado: P
- Evidência: `jingle('lose')` existe (`src/game/music.ts:812`) e tem 0 chamadas; `makerFail` toca só
  `sfx('death')` (`src/scenes/GameScene.ts:4471`). `src/scenes/StoryScene.ts` não importa `sfx` (imports
  `:1-14`): texto letra a letra, avanço e escolha de final em silêncio, enquanto a `MemoryScene` e o próprio
  diálogo do coop (`sfx('click')` a cada fala, `src/scenes/CoopScene.ts:649`) têm som.
- Por quê: P4 (história com carinho) e coerência entre telas de diálogo.
- Proposta: `jingle('lose')` em `makerFail`, na derrota da dungeon e no `gameOver` do coop (AU3-04); na
  StoryScene, `sfx('click', VOZ[line.who])` a cada 3 letras, `'select'` ao avançar e `'pick'` ao confirmar o final.
  Dono sugerido: estetica

### AU-08 + AU2-10: Voo sem som no tiro do jogador; derrubar e tirar armadura soam iguais
- Lente: Juice (ritmo e recompensa)   Camada MDA: estética
- Gravidade: S4   Alcance: fases de voo; elites com armadura   Custo estimado: P
- Evidência: `fire()` do voo sem `sfx` (`src/game/shmup.ts:569-591`; o disparo inimigo já tem, `:558-561`).
  Armadura = `sfx('hit', comboPitch)` (`src/scenes/GameScene.ts:2373`); golpe fatal = o mesmo `sfx('hit', comboPitch)`
  (`GameScene.ts:2406`).
- Por quê: o próprio tiro é o ritmo do prazer essencial do shmup; o ouvido não distingue "falta" de "caiu".
- Proposta: `sfx('attack', 1.6)` baixo no `fire()`, trava 120 ms (igual ao inimigo); na derrubada, `'hit'` +
  `sfx('clack', 0.6)`; na armadura, `sfx('hit', 0.8)`.   Dono sugerido: estetica

### AU-10 + AU-11: Pouso comum mudo; configurações ainda prometem "8-bit"
- Lente: Game Feel / Heurísticas PLAY (consistência)   Camada MDA: estética
- Gravidade: S4   Alcance: todas as fases de plataforma; aba ÁUDIO   Custo estimado: P
- Evidência: som de pouso só se `p > 0.45` (`src/game/Fighter.ts:417`) e `stepFx` só toca para `'step'`
  (`src/scenes/GameScene.ts:1637`). `src/scenes/SettingsScene.ts:45-46`: "sons 8-bit" e "Trilha 8-bit" (a trilha
  é soundfont de violão, harpa e flauta); as traduções já corrigiram em parte (`src/i18n/locales/it.json:2030`
  "Colonna sonora...", sem "8 bit"), o texto-fonte não.
- Por quê: pulo sem pouso audível deixa o arco aberto; promessa errada contradiz P5.
- Proposta: `'land'` → `sfx('step', 0.7)` mais alto; texto "Trilha de violão, harpa e flauta: um tema para cada
  área, chefes e memórias."; coletor capturar a aba ÁUDIO.   Dono sugerido: estetica

---

## O que está bom (não mexer)

1. **Avisos de chefe com som e trava** (`warnSfx`, `src/game/boss.ts:102-107`): um ponto cobre todos os `exclaim`
   e `warnMark`, sem empilhar. O troll do coop segue o padrão no `warn` (`src/game/coopboss.ts:620-621`, tom por
   golpe: investida 1,4, pancada 1,8). Usar a mesma ideia de trava no tiro do jogador (AU-08).
2. **Disparo inimigo do voo com trava de 120 ms** (`src/game/shmup.ts:558-561`): o anel de 14 tiros do chefe não
   estoura. Só trocar o timbre (AU-03), não a trava.
3. **Vinhetas em barramento próprio e abaixamento que nunca encurta** (`jingle`, `src/game/music.ts:812-819`;
   `__duckPlan`, `music.ts:735-750`): base certa para ligar `jingle('lose')` sem mexer na mixagem.
4. **Coop com som ligado a eventos da regra** (`apply()`, `src/game/coopscene.ts:693-833`): arremesso, pegada
   perfeita, reanimar, balão estourando, degrau e virada do troll já têm som, e o online fica determinístico
   porque o som sai do evento, não da simulação. Corrigir só o mapa (`GameScene.ts:905`).
5. **Música por situação na história** (`setMusicIntensity`, `GameScene.ts:1199`): conversa calma, chefe/fuga
   tensa; e o lampejo de memória abaixa a trilha (`GameScene.ts:1831-1832`).
