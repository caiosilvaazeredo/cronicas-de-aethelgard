# Rodada 4 — Achados de sensação de controle (qa-sensacao)

Lentes: Game Feel (Swink: entrada → resposta → contexto → polimento) e Juice.
Evidência: `validacao/qualidade/rodada-4/sensacao.json` e `dados.json` (coleta no commit 0091dcb), as capturas de
`validacao/qualidade/rodada-4/fases/capturas/`, e o **código atual da árvore de trabalho** (coop v1.2 e arte rodada 3
já aplicados: etiquetas/anel em pixel, poeira em escala inteira, `TROLL.chargeH` 160, `coop_2` c2 com vão de 10 tiles).
Os robôs da rodada 4 não estavam prontos e não foram usados. Referências: ápice 0,35–0,5 s; queda 1,3–2× a gravidade
da subida; coyote ~80–120 ms; buffer ~100 ms.

**Rodada 3 → 4 em `sensacao.json`**: só mudou o pulo curto (ápice 0,192 → 0,208 s, queda 0,224 → 0,208 s) e o pulo
duplo (117 → 119 px). Variação de amostragem (um quadro de 16 ms), não mudança de física: `GRAVITY 1500`, `JUMP_V`,
`JUMP_CUT_V 230` e `DOUBLE_JUMP 0.88` estão iguais (`src/game/Fighter.ts:22–24`).

**Conferido no código atual**: das SEN3 da rodada 3, só a SEN3-03 andou (a pegada do passe agora tem som `pick` e fala,
`src/game/coopscene.ts:829–836`; sobra o resto em SEN4-12). `grep hitStop|setGravityY|setMaxVelocity|springJump|feetPrev`
em `src/` continua sem nada (o único "hitstop" é o do golpe final do chefe da história, `src/game/boss.ts:521`).
Seguem abertas sem evidência nova (não repito): SEN2-06 (formas sem peso: aceleração e freio de 0,016 s), SEN2-09
(coletor mede `troca_quadros` = `controle_volta_quadros` = 21), SEN3-11 (câmera lenta do contra só na física,
`src/scenes/GameScene.ts:1550–1551` e `:2823–2826` com `window.setTimeout`) e SEN3-12 (pulo do buffer já solto sai
cortado a 230 px/s, `Fighter.ts:513–531`).

### SEN4-01 — Coop: o degrau na cabeça do parceiro segue acionando em ~metade dos pulos
- Lente: Game Feel (entrada → resposta)   Camada MDA: mecânica
- Gravidade: S2   Alcance: todas as fases do coop com degrau (pilar C1)   Custo estimado: P
- Evidência: `src/game/coop.ts:606` sem mudança (`coop.ts` não está entre os arquivos alterados da v1.2): a janela
  `[cabeça − 6, cabeça + max(10, vy/60 + 4)]` só olha os pés no passo do coop, que roda em outro relógio
  (`coop.tick(delta)`, `src/scenes/GameScene.ts:1307`; 0–4 passos por quadro em `coopscene.ts`). A v1.2 registra isso
  como pendente e diz que é regra, não fase (`docs/coop/FASES.md` §6 item 11). Medida de antes: "acionou em 5 de 10
  pulos" (`docs/coop/TESTES-v1.md:197`). Não há corpo de cabeça: quem passa da faixa atravessa o parceiro.
- Por quê: GDD-COOP C1 e GDD §6 **Desafio**: uma entrada obrigatória que falha metade das vezes vira sorte.
- Proposta: teste varrido no `stepCheck`: guardar `feetPrev[p]` (pés no passo anterior) e aceitar se
  `feetPrev <= headY + 4 && feet >= headY − 6 && vy > 0`, mantendo a janela horizontal (`coop.ts:608`) e o
  `base.grounded` (`:611`). Teste unitário: queda a 900 px/s com um passo pulado ainda aciona; entra no `hash()` se
  `feetPrev` ficar no estado.   Dono sugerido: mecanica

### SEN4-02 — Dois toques rápidos de PULAR (o pulo duplo mais comum) dão um pulo baixo; no troll, quase não passa a investida
- Lente: Game Feel (entrada → resposta)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases a pé (história e coop); `coop_boss` parte 2–3   Custo estimado: P
- Evidência: o 1º pulo é cortado ao soltar (`Fighter.ts:429–437`, `JUMP_CUT_V 230`) e o 2º sai sempre com
  `−JUMP_V × 0,88` (`Fighter.ts:543–546`), sem lembrar quanto o 1º subiu. Toque curto = 34 px (`sensacao.json`
  `pulo_curto`); 34 + o 2º pulo (510²/3000 ≈ 87 px) ≈ 121 px, contra ~190 px segurando o 1º até o alto. A própria
  tabela da v1.2 mede isso no troll: com `chargeH` 160, "toque rápido de 10 f … **±2 f**; menos de ~9 f ainda não
  passa" (`docs/coop/MECANICAS.md:455`), enquanto quem segura tem ±8–9 f. O 160 já foi o remendo pelo lado do chefe;
  o pulo continua punindo o jeito mais natural de apertar.
- Por quê: GDD §6 **Desafio** e **Companheirismo** (coop com quem joga pouco): o jogador apertou "pula-pula" e o boneco
  não subiu o que ele esperava; no troll, a morte parece injusta.
- Proposta: altura mínima do 1º pulo: não aplicar o corte nos primeiros 6 quadros (100 ms) do pulo
  (`armJumpCut` guarda `jumpAt`; o ramo de `!it.jumpHeld` em `Fighter.ts:433` só corta se `now − jumpAt ≥ 100`).
  Pulo curto vai de ~34 para ~55 px; o segurado e as réguas (`check-reach`, degrau + 2º pulo do coop) não mudam.
  Refazer `chargeSlack` em `coopbalance.ts` (o toque de 8–10 f deve chegar a ±5 f) antes de mexer no `chargeH` de novo.   Dono sugerido: mecanica

### SEN4-03 — Queda tão lenta quanto a subida (pulo curto e segurado)
- Lente: Game Feel (contexto simulado / peso)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases a pé, todas as formas, coop   Custo estimado: P
- Evidência: `validacao/qualidade/rodada-4/sensacao.json`: `pulo_segurado` 0,40 s sobe / 0,384 s desce (razão 0,96);
  `pulo_curto` 0,208 / 0,208 (razão 1,0). Referência: descida 0,5–0,77× a subida. Uma só gravidade (`dados.json`
  `config.GRAVITY 1500`), sem `setGravityY` nem teto de queda em `src/` (SEN2-01 / SEN3-06 abertas).
- Por quê: GDD §6 **Sensação** e **Fantasia**: a caveira "flutua" no fim do pulo; o pulo curto termina de balão.
- Proposta: gravidade ×1,5 caindo **com PULAR solto** (`body.setGravityY(750)` quando `vy > 0 && !jumpHeld`), teto
  1000 px/s, martelada 1300 sem mudança. Segurar mantém o arco de hoje (réguas intactas). No coop, conferir que
  `coopbalance.ts` usa a mesma física (a v1.2 passou a simular "a física do jogo", `MECANICAS.md` §6) e o degrau
  (SEN4-01 já cobre queda rápida).   Dono sugerido: mecanica

### SEN4-04 — Golpe que acerta, aparar e defender seguem sem hitstop (história, versus e troll do coop)
- Lente: Juice / Game Feel (polimento)   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases com inimigos, Versus, `coop_boss`   Custo estimado: P
- Evidência: nenhum `hitStop` em `src/`. No troll: dano = `flashF 12` + `hit` + `shake(90, 0.004)`
  (`src/game/coopboss.ts:612–616`); **aparar** (o teto de habilidade da luta, agora com toque isolado, R3-03) = só
  "APAROU!" e `clack` (`src/game/coopscene.ts:961–965`), sem pausa, tremida nem zoom. O backlog da rodada 3 já pede
  ("sem hitstop", `docs/qualidade/rodadas/3/RELATORIO.md`, backlog solo).
- Por quê: GDD §6 nº 6 **Sensação**: acertar, aparar e errar parecem iguais; o aparar não "paga" o risco.
- Proposta: `hitStop(ms)` na cena (50 ms acerto que derruba, 70 ms quebra de defesa, 30 ms defesa; 90 ms aparar do
  troll, 40 ms dano no troll). No coop, **só visual** (`anims.pause()` dos sprites + tremida), sem pausar física nem o
  `CoopDirector` (passo fixo do online). Pular com `!settings().motionFx`.   Dono sugerido: estetica

### SEN4-05 — Coop: bater na frente do troll ainda não empurra nem solta faísca
- Lente: Game Feel (contexto simulado) / Leitura   Camada MDA: mecânica
- Gravidade: S3   Alcance: `coop_boss` (3 partes)   Custo estimado: P
- Evidência: `MECANICAS.md:376` continua prometendo "faísca, som de pedra, **empurra o atacante 160 px/s para trás**";
  no código, `defended` só toca `guard` (`coopboss.ts:618–619`) e escreve "DEFENDEU!" (`coopscene.ts:772`). Nada mexe
  na velocidade de quem bateu. (O "160" da v1.2 é a altura da investida, `coopboss.ts:60`, outra coisa.)
- Por quê: GDD §6 **Desafio** e P2: o "não" do escudo tem de ser sentido no corpo, para a dupla entender que é para
  dar a volta, em vez de ficar colada na meia-lua comendo a pancada seguinte.
- Proposta: no `defended` da cena: `fs[a.p].body.setVelocityX(sign(f.x − troll.x) × 160)` por 6 quadros, `sparks` em
  `a.x/a.y`. Só cena, fora do estado e do hash (como os outros efeitos).   Dono sugerido: mecanica

### SEN4-06 — Coop: o degrau não repõe o pulo duplo e é o momento mais mudo da dupla
- Lente: Game Feel (resposta) / Juice   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases do coop   Custo estimado: P
- Evidência: o evento `step` só faz `setVelocityY(e.vy)`, empurra a base e toca `sfx('jump', 1.2)`
  (`src/game/coopscene.ts:911–918`); `Fighter.jumps` é privado e só zera no chão (`Fighter.ts:101`, `:424–425`).
  Quem chega à cabeça já no 2º pulo sobe sem pulo duplo; sem esticada, sem poeira na cabeça, sem achatar a base. O
  som (1,2) quase não se distingue do pulo duplo (1,25, `Fighter.ts:550`).
- Por quê: GDD-COOP §4 (humor da "cabeçada") e GDD §6 **Sensação**.
- Proposta: `Fighter.springJump(vy)` público = `setVelocityY(vy)`, `jumps = 1`, `armJumpCut(true)`,
  `squash(0.8, 1.24, 260)`, `onJump`; na base `squash(1.15, 0.82, 140)` e um `fx('dust')` na cabeça; som próprio
  (`jump` pitch 0,9 + `clack`). `coopscene.ts:912` chama esse método.   Dono sugerido: mecanica

### SEN4-07 — PULAR apertado durante o golpe (ou junto com ATACAR) é perdido
- Lente: Game Feel (entrada → resposta)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases com inimigos; Pico e Bolota no coop   Custo estimado: P
- Evidência: `startAttack()` vem antes do ramo do pulo (`Fighter.ts:507–508`) e o buffer só grava no ar sem pulo
  sobrando (`:560–562`), dentro do bloco que exclui `attack`/`stun`. "Bate e pula" come o pulo.
- Por quê: GDD §6 **Desafio**.
- Proposta: gravar `jumpBufferAt = now` em qualquer estado no topo do `update()` quando `it.jump`; o pulo sai no 1º
  quadro livre (o buffer de 120 ms já existe).   Dono sugerido: mecanica

### SEN4-08 — Golpe sem cancelamento e sem controle aéreo (formas pesadas travam até 0,86 s)
- Lente: Game Feel (resposta) / Escolhas interessantes   Camada MDA: mecânica
- Gravidade: S3   Alcance: Minotauro, Diabrete, Abelha, golpe no ar de todas as formas, formas passadas no coop   Custo estimado: M
- Evidência: no estado `attack` só há atrito no chão (`Fighter.ts:452–471`), nada de `setVelocityX` no ar; SEN2-05 /
  SEN3-08 sem mudança.
- Por quê: GDD §6 **Desafio**: força com lentidão vira só lentidão.
- Proposta: cancelar a recuperação com PULAR/DEFESA depois de `melee.to`; controle aéreo `lerp` 0,5 no golpe no ar.   Dono sugerido: mecanica

### SEN4-09 — Freio do golpe e do atordoamento depende da taxa de quadros
- Lente: Game Feel (consistência da simulação)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases; 120/144 Hz e 30 Hz; Versus; coop local e online   Custo estimado: P
- Evidência: `Fighter.ts:441` (`velocity.x * 0.85`) e `:471` (`* 0.75`), sem `dt`, rodando por quadro desenhado.
- Por quê: GDD §6 **Desafio** e **Companheirismo**: o avanço do golpe muda conforme a tela; no coop online, cada
  máquina desliza uma distância.
- Proposta: `Math.pow(0.85, dt * 60)` e `Math.pow(0.75, dt * 60)` (idêntico a 60 Hz; teste com 1/144 e 1/30).   Dono sugerido: mecanica

### SEN4-10 — Poeira em escala única: pisão, pulo duplo e passo de corrida ficaram do mesmo tamanho
- Lente: Juice (hierarquia do retorno)   Camada MDA: estética
- Gravidade: S4   Alcance: todas as fases a pé, coop   Custo estimado: P
- Evidência: a arte rodada 3 (árvore de trabalho) passou toda poeira para escala inteira 1: pisão da martelada
  1,4 → 1 (`src/scenes/GameScene.ts:3692–3693`), pulo duplo 1,3 → 1 (`:1145`), arrancada 1,2 → 1
  (`Fighter.ts:575`), passo de corrida 0,8 → **1** (`Fighter.ts:630`), troca do passe 1,1 → 1 (`GameScene.ts:958`).
  O pisão (que atordoa tudo a 150 px e treme a tela 220 ms) solta a mesma nuvem que um passo; a corrida ficou mais
  "suja" que antes. Só a morte e a onda de chefe subiram para 2 (`GameScene.ts:2455`, `:4241`).
- Por quê: GDD §6 **Sensação**: o tamanho do efeito diz o tamanho da ação; sem escala, a hierarquia some.
- Proposta: manter pixel inteiro, mas variar **quantidade e espalhamento**: pisão = 2 nuvens por lado (±40 e ±70 px)
  ou escala 2; pulo duplo = 2 nuvens a ±10 px; passo de corrida = a cada 200 ms em vez de 130 (`Fighter.ts:628`) e com
  `alpha 0.7`. Conferir com o qa-visual para não brigar com a regra de pixel.   Dono sugerido: estetica

### SEN4-11 — Coop: o primeiro aperto de reanimar ainda dispara o golpe
- Lente: Game Feel (entrada → resposta)   Camada MDA: mecânica
- Gravidade: S4   Alcance: todas as reanimações do coop   Custo estimado: P
- Evidência: a cena lê a supressão antes da regra andar (`GameScene.ts:1253`, depois `coop.tick` em `:1307`), e
  `suppressAttack` exige `b.revive > 0` (`coop.ts:435–438`), que só sobe dentro do passo. No quadro do aperto, Pico dá
  a lançada e Bolota atira (0,44 s em `attack`), contra o `MECANICAS.md` §3 regra 3.
- Por quê: GDD-COOP C3: o resgate tem de ser limpo; a bolota pode acordar o inimigo do lado.
- Proposta: `suppressAttack` também verdadeiro quando o parceiro é balão e `reviveDist2(v[p], b) <= r²`. Teste: aperto
  no 1º quadro perto do balão não gera `attackId` novo.   Dono sugerido: mecanica

### SEN4-12 — Coop: lançar o passe e reanimar ainda usam sons emprestados
- Lente: Juice   Camada MDA: estética
- Gravidade: S4   Alcance: todas as fases do coop   Custo estimado: P
- Evidência: `COOP_SFX` (`src/game/coopscene.ts:88–105`): `throw: 'attack'` (o mesmo do golpe), `revive: 'select'`
  (som de menu), `pop: 'hit'`, `guard`/`parry` = o mesmo `clack`. A pegada já tem `pick` + fala (`:829–836`), mas sem
  `squash` no recebedor; quem lança e quem defende/apara não se distinguem pelo ouvido.
- Por quê: GDD §6 **Sensação** e GDD-COOP C2: o passe é a ação que a dupla mais repete.
- Proposta: `throw` = `attack` em pitch 1,5 (vupt); `revive` = `coin` pitch 0,7 ou o `link` do HUD; `parry` = `clack`
  pitch 1,4 + `boom` baixo (≠ `guard` 0,7); na pegada `squash(1.1, 0.9, 120)` no recebedor.   Dono sugerido: estetica

## O que está bom (não estragar)

1. **Pulo variável, coyote 100 ms e buffer 120 ms** (`Fighter.ts:22–35`, `sensacao.json`): arco segurado 107 px /
   0,40 s, dentro da referência de ápice. A gravidade extra (SEN4-03) e a altura mínima (SEN4-02) não mexem no
   segurado.
2. **Resposta imediata da caveira**: aceleração e freio em 1 quadro, golpe acerta em 0,128 s, contra de 170 ms.
3. **Squash & stretch e pouso** (`Fighter.ts:413–419`, `:539–543`): achata pela queda, "clac" da mandíbula, tudo com
   `motionFx`. O degrau (SEN4-06) deve reaproveitar isso.
4. **Investida do troll com 160** (`coopboss.ts:60`, `MECANICAS.md:455`): o motivo é certo (não punir quem pula
   rápido) e a folga de quem segura ficou boa (±8–9 f). Não subir de novo; o resto se resolve no pulo (SEN4-02).
5. **Pegada do passe com som e fala** (`coopscene.ts:829–836`) e anel/etiqueta em pixel legíveis sobre o corpo
   (`Fighter.ts:1004–1020`; ver `validacao/qualidade/rodada-4/fases/capturas/goblinking/c2.jpg`): o jogador já sabe
   que pegou e quem é quem.
