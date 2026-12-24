# Rodada 2 — Achados de sensação de controle (qa-sensacao)

Lentes: Game Feel (Swink: entrada → resposta → contexto → polimento) e Juice.
Evidência: `validacao/qualidade/rodada-2/sensacao.json`, `dados.json` e o código em `src/`. Referências: ápice 0,35–0,5 s;
gravidade de queda 1,3–2× a da subida; coyote ~80–120 ms; buffer ~100 ms.

**Conferido da rodada 1 (R1-01), não repetir**: pulo variável funciona (`pulo_curto` 34 px / 0,208 s, `pulo_segurado`
107 px / 0,40 s), coyote 100 ms (`Fighter.ts:24`, `:494`) e buffer 120 ms (`Fighter.ts:26`, `:493`) existem e respeitam
truques (`armJumpCut(!trick)`, `Fighter.ts:513`) e impulsos de fora (`Fighter.ts:419`). Pulo duplo também corta
(`Fighter.ts:528`; medido 119 px com o 1º pulo curto).

**Ficou da rodada 1**: queda simétrica (SEN-04), sem hitstop (SEN-05/09), freio por quadro (SEN-07), golpe que trava
(SEN-06), formas sem peso (SEN-08). **SEN-10 era falso positivo** (ver SEN2-09).

### SEN2-01 — Queda continua tão lenta quanto a subida, e sem velocidade terminal
- Lente: Game Feel (contexto simulado / peso)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases a pé, todas as formas   Custo estimado: P
- Evidência: `sensacao.json` → `pulo_segurado` `apice_s 0.4` / `queda_s 0.384` (razão 0,96) e `pulo_curto` `0.208 / 0.208`
  (razão 1,0); referência é queda ~0,28–0,33 s no pulo cheio. Uma só gravidade (`src/main.ts:104`, `GRAVITY 1500`);
  `grep setGravityY|setMaxVelocity` em `src/` não acha nada. Sem teto, uma queda de 2 s chega a 3000 px/s
  (~50 px por passo de física), o que também deixa o achatamento do pouso saturado (`Fighter.ts:402`, `p` satura em 1150 px/s).
- Por quê: GDD §6 **Sensação** e **Fantasia**: com o pulo curto agora existindo, a descida "de balão" fica ainda mais
  evidente; o pouso perde peso e o jogador espera no ar.
- Proposta: no `update()` do jogador, se `velocity.y > 0` e **não** `it.jumpHeld` (e não nadando, voando, martelando,
  em tirolesa ou arrancada), `body.setGravityY(GRAVITY * 0.5)`; senão `setGravityY(0)`. Limitar `velocity.y` a 1000 px/s
  (exceto a martelada, 1300). Segurar PULAR mantém o arco de hoje (o robô e `check-reach` seguram), então o alcance
  das 117 fases não muda; quem solta cai 1,5× mais rápido.   Dono sugerido: mecanica

### SEN2-02 — Golpe comum que acerta ainda não tem hitstop
- Lente: Juice / Game Feel (polimento)   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases com inimigos, Versus   Custo estimado: P
- Evidência: morte por golpe `src/scenes/GameScene.ts:2076–2079` (poeira, faíscas, `shake(120, 0.006)`); camada de
  armadura `GameScene.ts:2015–2032` (clarão 90 ms, `shake` só na última); defesa `GameScene.ts:1153–1155` (recuo e
  faísca); quebra de defesa `GameScene.ts:1188–1191` (`shake(140)`). Nenhuma pausa. O congelamento de verdade
  (`host.freeze`) segue só nos chefes (`src/game/boss.ts:495–496`, `GameScene.ts:3647`).
- Por quê: GDD §6 nº 6 (Sensação sustenta tudo): o golpe é a ação mais repetida; sem 2–4 quadros de pausa, acertar e
  errar (`swingWind`) soam parecidos.
- Proposta: `hitStop(ms)` na cena: `physics.world.pause()` + `anims.pause()` dos dois lutadores, retomando por
  `time.delayedCall` (tempo da cena). 50 ms na camada de armadura e na morte, 70 ms na quebra de defesa, 30 ms na defesa.
  Pular quando `!settings().motionFx`. Não empilhar (se já há um ativo, só estender).   Dono sugerido: estetica

### SEN2-03 — Freio do golpe e do atordoamento ainda depende da taxa de quadros
- Lente: Game Feel (consistência da simulação)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases; monitores 120/144 Hz e celulares a 30 Hz; Versus   Custo estimado: P
- Evidência: `src/game/Fighter.ts:427` (`velocity.x * 0.85` no atordoamento) e `Fighter.ts:451` (`* 0.75` no golpe),
  sem `dt`. Phaser `^3.90` (`package.json:14`) roda a física arcade em passo fixo de 60 Hz por padrão (`main.ts:104` não
  muda `fps`), mas `Fighter.update(dtMs)` roda a cada quadro desenhado: a 144 Hz o atrito é aplicado ~2,4× por passo de
  física e o deslize do golpe some; a 30 Hz desliza o dobro.
- Por quê: GDD §6 **Desafio** e **Companheirismo**: a distância do avanço do golpe e do recuo de quem é quebrado muda
  conforme a tela.
- Proposta: `Math.pow(0.85, dt * 60)` e `Math.pow(0.75, dt * 60)` (idêntico a 60 Hz). Teste unitário com dt 1/144 e 1/30.   Dono sugerido: mecanica

### SEN2-04 — PULAR apertado durante o golpe (ou no mesmo quadro que ATACAR) é perdido
- Lente: Game Feel (entrada → resposta)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases com inimigos; pior nas formas lentas   Custo estimado: P
- Evidência: o buffer só é gravado no ramo "no ar sem pulo sobrando" (`Fighter.ts:539–541`), dentro do bloco
  `state !== 'attack' && state !== 'stun'` (`Fighter.ts:455`). Durante o golpe, o atordoamento e a martelada, `it.jump`
  (verdadeiro num quadro só, `controls.ts:177`) é descartado. E no mesmo quadro ATACAR ganha: `else if (it.attack …)
  startAttack()` (`Fighter.ts:488–489`) vem antes do ramo do pulo. Era a 2ª metade da SEN-03 da rodada 1 e não entrou no R1-01.
- Por quê: GDD §6 **Desafio**: o combo natural "bate e pula para fugir" come a entrada; o jogador sente atraso do controle.
- Proposta: no topo do `update()`, `if (this.isPlayer && it.jump) this.jumpBufferAt = now` (em qualquer estado), e no
  ramo do pulo usar `buffered = isPlayer && (grounded || coyote) && now - jumpBufferAt <= JUMP_BUFFER_MS`. Assim o pulo
  sai no primeiro quadro livre depois do golpe (até 120 ms).   Dono sugerido: mecanica

### SEN2-05 — Golpe sem cancelamento e sem controle aéreo (formas pesadas travam até 0,86 s)
- Lente: Game Feel (resposta) / Escolhas interessantes   Camada MDA: mecânica
- Gravidade: S3   Alcance: Minotauro, Diabrete, Abelha e o golpe no ar de todas as formas   Custo estimado: M
- Evidência: `src/game/characters.ts:270` (Minotauro `attack {n:12, fps:14}` = 0,857 s), `:250` (`12@16` = 0,75 s),
  `:237` (`11@18`); caveira `:113` (`7@18` = 0,39 s). No estado `attack` não há pulo nem virar (`Fighter.ts:455`), e no
  ar nada chama `setVelocityX` (`Fighter.ts:445–453`): a velocidade X congela no valor do início do golpe. Depois ainda
  há `cooldown = 0.12` (`Fighter.ts:449`). Sem mudança desde a SEN-06.
- Por quê: GDD §6 **Desafio**: força com lentidão é uma boa troca, mas hoje é só lentidão; quase 1 s sem resposta lê
  como "não obedece".
- Proposta: depois do último quadro ativo do golpe (`melee.to`), PULAR e DEFESA cancelam a recuperação; no ar,
  `vx = lerp(vx, it.move * speed, 0.5 * min(1, dt*10))`. Não encurtar a preparação (é a leitura do golpe forte).
  Junto com SEN2-04 o pulo do buffer sai no quadro do cancelamento.   Dono sugerido: mecanica

### SEN2-06 — Formas continuam sem peso próprio no controle
- Lente: Game Feel (contexto simulado) / Descoberta   Camada MDA: dinâmica
- Gravidade: S3   Alcance: as 11 formas   Custo estimado: M
- Evidência: `sensacao.json` → `corrida` e `pique` com `aceleracao_s 0.016` e `freio_s 0.016` (1 quadro).
  `Fighter.ts:565` seta a velocidade direto (`it.move * speed`), `Fighter.ts:511` usa o mesmo `JUMP_V` para todos;
  `grep jumpK|accelMs src/` não acha nada. A diferença entre formas a pé é só `speed` (±12%, `dados.json/formas`).
- Por quê: GDD §6 **Fantasia** e **Descoberta**: o Minotauro deve ser sentido pesado na mão, não só no desenho.
- Proposta: igual à SEN-08 (campos opcionais `jumpK` e `accelMs` no `CharDef`; caveira fica 0). Com a SEN2-01 feita,
  começar só por `accelMs` do Minotauro (90 ms para chegar, 60 ms para frear) e conferir `forja` no `check-reach`.   Dono sugerido: mecanica

### SEN2-07 — Câmera lenta do contra e do sentido aranha: só a física desacelera, e os dois se atropelam
- Lente: Juice / Clareza   Camada MDA: estética
- Gravidade: S4   Alcance: contra (todas as fases, Versus); aranha sobre poço   Custo estimado: P
- Evidência: contra `GameScene.ts:1184–1185` (`physics.world.timeScale = 2.5`, volta em 90 ms); sentido aranha
  `GameScene.ts:2439–2444` (`timeScale 2.5` + `this.anims.globalTimeScale = 0.5`, volta por `window.setTimeout(280)`).
  Os relógios do lutador não desaceleram (`attackT += dt`, `Fighter.ts:446`; `stunUntil`/janela do contra pelo
  `scene.time.now`, `Fighter.ts:325`, `:397`), então o golpe anda em velocidade normal enquanto o corpo anda devagar.
  Um contra durante o sentido aranha devolve a física a 1 aos 90 ms com as animações (globais, de todas as cenas) ainda a 0,5.
  O `window.setTimeout` não respeita pausa nem fim da cena.
- Por quê: GDD §6 **Desafio**: o contra é o ápice da habilidade e o retorno dele deve ser limpo e inconfundível.
- Proposta: trocar os dois pelo `hitStop` da SEN2-02 (contra 90–110 ms) mais zoom 1,0 → 1,04 → 1,0 em 200 ms; no sentido
  aranha, usar `this.time.delayedCall` e um contador de "lentidões ativas" em vez de escrever 1 direto.   Dono sugerido: estetica

### SEN2-08 — Pulo do buffer já solto sai como um pulinho menor que o toque curto
- Lente: Game Feel (entrada → resposta)   Camada MDA: mecânica
- Gravidade: S4   Alcance: todas as fases a pé, sequências de plataformas   Custo estimado: P
- Evidência: o buffer dispara com `grounded` (`Fighter.ts:493`) sem olhar `jumpHeld`; no quadro seguinte o corte vê o
  botão solto e baixa para `JUMP_CUT_V 230` (`Fighter.ts:22`, `:420–422`). Conta: 580·0,016 + 230²/3000 ≈ 27 px, menor
  que o `pulo_curto` medido (34 px, toque de 2 quadros). Quem toca PULAR rápido antes de pousar (o caso típico do buffer)
  ganha o menor pulo do jogo.
- Por quê: GDD §6 **Desafio**: o buffer existe para o pulo "sair como eu queria"; um pulinho de 27 px num encadeamento
  de plataformas parece falha.
- Proposta: no pulo vindo do buffer, adiar o corte por 3 quadros (`jumpCutAfter = now + 50`), igualando ao toque curto
  normal; ou, se o aperto foi solto há mais de 60 ms, não cortar.   Dono sugerido: mecanica

### SEN2-09 — A medida da transformação não mede perda de controle (SEN-10 da rodada 1 era falso positivo)
- Lente: Game Feel (resposta) / qualidade da evidência   Camada MDA: dinâmica
- Gravidade: S4   Alcance: ferramenta de coleta (`scripts/qualidade/coletar.cjs`)   Custo estimado: P
- Evidência: `sensacao.json` → `transformacao.troca_quadros 21` = `controle_volta_quadros 21`: o coletor só espera
  `!cutscene && !world.isPaused` (`coletar.cjs:131–134`), e a troca acontece em `t ≥ 0,5` de `DUR 640` ms = 20 quadros
  (`GameScene.ts:3137`, `:3173`). Durante o giro o lutador continua recebendo `update()` (o `shiftHide` só zera o alfa,
  `Fighter.ts:658`) e ganha `protect(DUR + 250)` (`GameScene.ts:3141`). Ou seja: o controle não é tirado e já há
  invulnerabilidade — o que a SEN-10 pedia já existe.
- Por quê: evidência errada gasta trabalho do melhorador (PLANO §3: nada sem evidência concreta).
- Proposta: tirar a SEN-10 do backlog. No coletor, medir "quadros entre pegar o item e `vx` responder a `d`"
  (`controle_volta_quadros`) separado de `troca_quadros`.   Dono sugerido: dinamica (coletor)

## O que está bom (não estragar)

1. **Pulo variável, coyote e buffer da R1-01**: limiar por velocidade (`cutJumpVy`, `Fighter.ts:32`) em vez de multiplicar,
   detecção de impulso externo (`vy < jumpCutVy - 1`, `Fighter.ts:419`) e truques sem corte. Arco segurado intacto
   (107 px / 0,40 s). Corrigir a queda pela gravidade extra **só com o botão solto** para não mexer nisso.
2. **Resposta imediata da caveira**: aceleração/freio em 1 quadro, golpe acerta em 0,128 s (`sensacao.json`). Inércia
   (SEN2-06) só nas formas pesadas.
3. **Squash & stretch e pouso**: estica no impulso (`Fighter.ts:521`), achata pela queda e "clac" (`Fighter.ts:401–406`),
   derrapada ao virar (`Fighter.ts:585–590`), tudo respeitando `settings().motionFx`.
4. **Contra-golpe bem desenhado**: janela de 170 ms (`Fighter.ts:37`), proteção contra apertar sem parar e área ampliada.
   Só o retorno visual precisa de peso (SEN2-07).
5. **Transformação**: giro de 640 ms com controle mantido e invulnerável (`GameScene.ts:3136–3141`), troca no clarão do
   meio. Não acrescentar trava de controle.
