# Rodada 3 — Achados de sensação de controle (qa-sensacao)

Lentes: Game Feel (Swink: entrada → resposta → contexto → polimento) e Juice.
Evidência: `validacao/qualidade/rodada-3/sensacao.json` e `dados.json` (coleta no commit 7212a3c), `docs/coop/TESTES-v1.md`
(medidas do degrau e do passe) e o código atual (working tree, depois de 34ff4c9 e 40ddceb). Referências: ápice 0,35–0,5 s;
queda 1,3–2× a gravidade da subida; coyote ~80–120 ms; buffer ~100 ms.

**Conferido no código atual**: nenhuma das SEN2-01..09 entrou na rodada 2 (o RELATORIO só fechou S2; as SEN2 ficaram no
backlog S3/S4 do PRIORIDADES:79 e :87). `grep setGravityY|setMaxVelocity|hitStop|jumpK|accelMs src/` não encontra nada.
As SEN2 abaixo seguem **abertas** e foram conferidas de novo. As novas (SEN3-01..04, SEN3-10) são do **modo coop**.
Continuam abertas sem evidência nova (não repito): SEN2-06 (formas sem peso: `corrida`/`pique` com aceleração e freio
de 0,016 s) e SEN2-09 (coletor mede `troca_quadros` = `controle_volta_quadros` = 21).

### SEN3-01 — Coop: o degrau na cabeça do parceiro só aciona em metade dos pulos
- Lente: Game Feel (entrada → resposta)   Camada MDA: mecânica
- Gravidade: S2   Alcance: todas as fases do coop com degrau (pilar C1)   Custo estimado: P
- Evidência: `docs/coop/TESTES-v1.md:197` (depois do conserto S2-2, "acionou em 5 de 10 pulos"). O teste é **pontual**:
  `src/game/coop.ts:601` só aceita os pés dentro de `[cabeça − 6, cabeça + max(10, vy/60 + 4)]` *no quadro em que o coop
  amostra*. A amostra vem de outro relógio: `coop.tick(delta)` (`src/scenes/GameScene.ts:1281`) acumula e roda 0..4 passos
  por quadro (`src/game/coopscene.ts:354–363`), independente do acumulador da física arcade. Num quadro com 0 passos do
  coop e 1 passo da física (ou 2 passos da física entre duas amostras, comum a 120/144 Hz), os pés andam 20–30 px e
  passam da faixa de ~16 px. Como não há colisão entre os dois (`grep collider` no coop não acha corpo de cabeça), quem
  erra **atravessa** o parceiro e cai no chão: o jogador sente que "apertou e não foi".
- Por quê: GDD-COOP C1 (um precisa do outro) e GDD §6 **Desafio**: uma entrada obrigatória que falha 50% das vezes vira sorte.
- Proposta: teste **varrido**: guardar `feetPrev[p]` no diretor (pés na amostra anterior) e aceitar se
  `feetPrev <= headY + 4 && feet >= headY - 6 && vy > 0` (cruzou a cabeça entre duas amostras), mantendo a janela
  horizontal de `coop.ts:603`. Teste unitário: queda a 900 px/s com uma amostra pulada ainda aciona.   Dono sugerido: mecanica

### SEN3-02 — Coop: o degrau não repõe o pulo duplo e não tem impulso visível
- Lente: Game Feel (resposta / polimento) / Juice   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases do coop   Custo estimado: P
- Evidência: o evento só faz `setVelocityY(e.vy)` e um `sfx('jump', 1.2)` (`src/game/coopscene.ts:783–789`). O
  `MECANICAS.md` §4 pede "repõe o pulo duplo de top (`jumps = 1`)", mas `Fighter.jumps` é privado e só zera no chão
  (`src/game/Fighter.ts:421–424`): quem chega à cabeça já no 2º pulo (`jumps = 2`) sobe sem pulo duplo, e as réguas de
  altura dependem de "degrau + 2º pulo" (`TESTES-v1.md:48`, galhos h3,5 com 0–10 px de folga). Também não há
  esticada (`squash`), poeira, `onJump` nem achatamento da base, e o som (1,2) é quase o do pulo duplo (1,25,
  `Fighter.ts:548`).
- Por quê: GDD-COOP §4 (humor da "cabeçada") e GDD §6 **Sensação**: o momento de dupla mais físico é o mais mudo.
- Proposta: método público `Fighter.springJump(vy)` = `setVelocityY(vy)`, `jumps = 1`, `armJumpCut(true)`,
  `squash(0.8, 1.24, 260)`, `onJump`; na base, `squash(1.15, 0.82, 140)`; som próprio (pitch 0,9 + "clac"). O
  `coopscene.ts:784` chama esse método.   Dono sugerido: mecanica

### SEN3-03 — Coop: pegar o passe (mecânica central) é mudo; os sons do coop são emprestados
- Lente: Juice   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases do coop (pilar C2)   Custo estimado: P
- Evidência: `src/game/coopscene.ts:709–723`: a pegada normal só troca a forma com um sopro de poeira
  (`GameScene.ts:947–954`); som e "PERFEITO!" só na pegada perfeita. Mapa de sons do coop (`src/scenes/GameScene.ts:905`):
  lançar = `attack` (o mesmo do golpe), perfeito = `coin`, reanimar = `select` (som de menu), estourar balão = `hit`.
- Por quê: GDD §6 **Sensação** e GDD-COOP C2: o passe é a ação que a dupla mais repete; sem retorno na pegada, o
  jogador não sabe se pegou ou se o osso caiu no chão (que também tem só o item aparecendo).
- Proposta: pegada normal = som curto (`coin` em pitch 0,8) + `squash(1.1, 0.9, 120)` no recebedor + anel de 6
  quadros na cor do lançador; perfeito mantém o atual e soma 40 ms de hitstop visual (SEN3-05). Lançar com som de
  "vupt" distinto do golpe (pitch 1,5 do `attack` serve). Reanimar sem o som de menu.   Dono sugerido: estetica

### SEN3-04 — Coop: bater na frente do troll não empurra nem solta faísca
- Lente: Game Feel (contexto simulado) / Leitura   Camada MDA: mecânica
- Gravidade: S3   Alcance: `coop_boss` (3 partes, Fácil/Padrão/Difícil)   Custo estimado: P
- Evidência: `MECANICAS.md` §6: "golpe vindo da frente: 0 de dano, faísca, som de pedra, **empurra o atacante 160 px/s
  para trás**". No código, `defended` só toca `guard` (`src/game/coopboss.ts:617–619`) e escreve "DEFENDEU!"
  (`src/game/coopscene.ts:661`); nada mexe na velocidade de quem bateu. O jogador fica colado na frente batendo na
  meia-lua e come a pancada seguinte (aviso 36 f). `TESTES-v1.md` (tabela do chefe): Fácil "28 → 17, depois fica em
  17–18", 7 quedas da dupla.
- Por quê: GDD §6 **Desafio** e P2 (ler e reagir): o "não" do escudo tem de ser sentido no corpo, para o jogador
  entender que é para dar a volta.
- Proposta: em `applyBoss`, no `defended`: `fs[a.p].body.setVelocityX(sign(f.x − troll.x) * 160)` por 6 quadros
  (estado leve sem controle), `sparks` no ponto `a.x/a.y` e `sfx('clack', 0.7)`. Ficar fora do estado da regra (só
  cena), como os outros efeitos.   Dono sugerido: mecanica

### SEN3-05 — Golpe que acerta segue sem hitstop (história, versus e agora o troll do coop)
- Lente: Juice / Game Feel (polimento)   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases com inimigos, Versus, `coop_boss`   Custo estimado: P
- Evidência: SEN2-02 continua igual: os únicos `physics.world.pause()` de `GameScene.ts` são de cutscene/fim (`:3356`,
  `:3423`, `:4755`). No coop: dano no troll = `flashF 12` + `shake(90, 0.004)` (`src/game/coopboss.ts:611–615`);
  **aparar** o troll (o teto de habilidade do chefe) = só "APAROU!" e `clack` (`src/game/coopscene.ts:823–827`), sem
  pausa, tremida nem zoom.
- Por quê: GDD §6 nº 6 **Sensação**: acertar, defender e aparar soam e parecem iguais a errar.
- Proposta: a da SEN2-02 (`hitStop(ms)`: 50 ms em camada/morte, 70 ms quebra de defesa, 30 ms defesa), mais 90 ms no
  aparar do troll e 40 ms no dano. **No coop, só visual** (`anims.pause()` dos sprites + tremida), sem pausar física
  nem o `CoopDirector`, para não mexer no passo fixo do coop online. Pular com `!settings().motionFx`.   Dono sugerido: estetica

### SEN3-06 — Queda continua tão lenta quanto a subida; no pulo curto ficou mais lenta que a subida
- Lente: Game Feel (contexto simulado / peso)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases a pé, todas as formas, coop   Custo estimado: P
- Evidência: `validacao/qualidade/rodada-3/sensacao.json`: `pulo_segurado` 0,40 s sobe / 0,384 s desce (razão 0,96);
  `pulo_curto` **0,192 / 0,224** (razão 1,17: a descida demora mais que a subida, o inverso da referência 0,5–0,77).
  Uma só gravidade (`dados.json` `config.GRAVITY 1500`); sem `setGravityY` nem teto de velocidade em `src/`.
- Por quê: GDD §6 **Sensação** e **Fantasia**: o pulo curto, feito para ser ágil, termina "de balão".
- Proposta: a da SEN2-01 (gravidade ×1,5 caindo **com PULAR solto**, teto 1000 px/s, martelada 1300). Segurar mantém o
  arco de hoje, então as réguas de altura da história (`check-reach`) e do coop (degrau + 2º pulo, `TESTES-v1.md:48`)
  não mudam se os robôs seguram PULAR; conferir `scripts/coop/degrau3.cjs`.   Dono sugerido: mecanica

### SEN3-07 — PULAR apertado durante o golpe (ou no mesmo quadro que ATACAR) é perdido
- Lente: Game Feel (entrada → resposta)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases com inimigos; Pico e Bolota no coop (golpe 7@16 = 0,44 s + 0,12 s)   Custo estimado: P
- Evidência: SEN2-04 sem mudança: o buffer só é gravado no ar sem pulo sobrando (`src/game/Fighter.ts:560`), dentro do
  bloco que exclui `attack` e `stun`; `startAttack()` vem antes do ramo do pulo (`Fighter.ts:507–508`). Golpe das
  bases do coop: `src/game/characters.ts:180` (goblin) e `:393` (gnomo).
- Por quê: GDD §6 **Desafio**: "bate e pula" come a entrada.
- Proposta: a da SEN2-04 (gravar `jumpBufferAt` em qualquer estado no topo do `update()`; o pulo sai no 1º quadro livre).   Dono sugerido: mecanica

### SEN3-08 — Golpe sem cancelamento e sem controle aéreo (formas pesadas travam até 0,86 s)
- Lente: Game Feel (resposta) / Escolhas interessantes   Camada MDA: mecânica
- Gravidade: S3   Alcance: Minotauro, Diabrete, Abelha, golpe no ar de todas as formas, formas passadas no coop   Custo estimado: M
- Evidência: SEN2-05 sem mudança: no estado `attack` só há atrito no chão (`src/game/Fighter.ts:452–471`), nada de
  `setVelocityX` no ar; Minotauro `attack {n:12, fps:14}` (`characters.ts:270`).
- Por quê: GDD §6 **Desafio**: força com lentidão vira só lentidão.
- Proposta: a da SEN2-05 (cancelar a recuperação com PULAR/DEFESA depois de `melee.to`; controle aéreo `lerp` 0,5).   Dono sugerido: mecanica

### SEN3-09 — Freio do golpe e do atordoamento ainda depende da taxa de quadros
- Lente: Game Feel (consistência da simulação)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases; 120/144 Hz e 30 Hz; Versus; coop local e online   Custo estimado: P
- Evidência: `src/game/Fighter.ts:439` (`velocity.x * 0.85`) e `:469` (`* 0.75`), sem `dt`; `Fighter.update(delta)`
  roda por quadro desenhado (`GameScene.ts:1270`), enquanto a regra do coop roda em passo fixo (`coopscene.ts:354`). No
  coop online, duas máquinas a 60 e 144 Hz deslizam distâncias diferentes no mesmo golpe (a conferir pelo qa-tecnico).
- Por quê: GDD §6 **Desafio** e **Companheirismo**: o avanço do golpe muda conforme a tela.
- Proposta: a da SEN2-03 (`Math.pow(0.85, dt * 60)` e `Math.pow(0.75, dt * 60)`, idêntico a 60 Hz; teste com 1/144 e 1/30).   Dono sugerido: mecanica

### SEN3-10 — Coop: o primeiro aperto de reanimar ainda dispara o golpe (a bolota "vaza")
- Lente: Game Feel (entrada → resposta)   Camada MDA: mecânica
- Gravidade: S4   Alcance: todas as reanimações do coop   Custo estimado: P
- Evidência: a cena lê a supressão **antes** da regra andar: `p.intent = … this.coop.suppress(i) ? …`
  (`src/scenes/GameScene.ts:1227`) e só depois `this.coop.tick(delta)` (`:1281`). `suppressAttack` exige `b.revive > 0`
  (`src/game/coop.ts:430–433`), e `revive` só sobe dentro do passo (`coop.ts:479–485`). No quadro do aperto,
  `revive === 0` → `startAttack()`: Pico dá a lançada e Bolota atira uma bolota (0,44 s em `attack`) ao começar a
  reanimar. Mesma coisa toda vez que `revive` volta a 0 por um tropeço. O `MECANICAS.md` §3 regra 3 diz que não deve atacar.
- Por quê: GDD-COOP C3: o resgate tem de ser limpo; a bolota pode acordar o inimigo do lado.
- Proposta: `suppressAttack` também verdadeiro quando o parceiro é balão e `reviveDist2(v[p], b) <= r²` (perto do
  balão, ATACAR é só reanimar). Teste: aperto no 1º quadro perto do balão não gera `attackId` novo.   Dono sugerido: mecanica

### SEN3-11 — Câmera lenta do contra e do sentido aranha desacelera só a física (e não o coop)
- Lente: Juice / Clareza   Camada MDA: estética
- Gravidade: S4   Alcance: contra (todas as fases, Versus, coop); aranha sobre poço   Custo estimado: P
- Evidência: SEN2-07 sem mudança: `src/scenes/GameScene.ts:1524–1525` (`timeScale 2.5` por 90 ms) e `:2797–2801`
  (`timeScale 2.5` + `anims.globalTimeScale 0.5` por `window.setTimeout(280)`). No coop o `CoopDirector` segue no
  relógio normal: o osso do passe, o balão e o anel de reanimar andam a 100% enquanto os corpos andam a 40%.
- Por quê: GDD §6 **Desafio**: o retorno do contra deve ser limpo e inconfundível.
- Proposta: trocar pelos `hitStop` da SEN3-05 (contra 90–110 ms) + zoom 1,0 → 1,04 → 1,0 em 200 ms; `this.time.delayedCall`
  no lugar de `window.setTimeout`.   Dono sugerido: estetica

### SEN3-12 — Pulo do buffer já solto sai como um pulinho menor que o toque curto
- Lente: Game Feel (entrada → resposta)   Camada MDA: mecânica
- Gravidade: S4   Alcance: todas as fases a pé, sequências de plataformas, coop   Custo estimado: P
- Evidência: SEN2-08 sem mudança: o buffer dispara com `grounded` (`src/game/Fighter.ts:511`) e arma o corte
  (`:531`) sem olhar `jumpHeld`; o corte do quadro seguinte (`:429–436`) baixa para `JUMP_CUT_V 230` (~27 px, menor que o
  `pulo_curto` de 34 px de `sensacao.json`).
- Por quê: GDD §6 **Desafio**: o buffer existe para o pulo sair como o jogador quis.
- Proposta: a da SEN2-08 (no pulo do buffer, adiar o corte 3 quadros).   Dono sugerido: mecanica

## O que está bom (não estragar)

1. **Pulo variável, coyote 100 ms e buffer 120 ms** (`Fighter.ts:22–35`, `sensacao.json`): arco segurado intacto
   (107 px / 0,40 s, dentro da referência de ápice). A gravidade extra da SEN3-06 só com o botão solto.
2. **Resposta imediata da caveira**: aceleração e freio em 1 quadro, golpe acerta em 0,128 s, contra de 170 ms.
3. **Squash & stretch e pouso** (`Fighter.ts:410–417`, `:533–537`): achata pela queda, "clac" da mandíbula, derrapada
   ao virar, tudo respeitando `motionFx`. O degrau (SEN3-02) deve reaproveitar isso, não inventar outro.
4. **Passe de forma mirado e guiado** (`coop.ts` `aimPass`, `R_CATCH 44`): 3/3 pegos a 120–460 px (`TESTES-v1.md:36`);
   o osso gira em passos de 90° e deixa rastro na cor do lançador (`coopscene.ts:889–898`). Só falta o retorno da pegada.
5. **Reanimar de pé** (balão a 48 px, raio medido até o corpo, `coop.ts:412–415`): reanima em 1,1 s ao lado do balão
   (`TESTES-v1.md:193`). Não mexer no raio ao corrigir a SEN3-10.
