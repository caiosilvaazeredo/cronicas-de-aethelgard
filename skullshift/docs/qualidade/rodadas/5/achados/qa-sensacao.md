# Rodada 5 — Achados de sensação de controle (qa-sensacao)

Lentes: Game Feel (Swink: entrada → resposta → contexto → polimento) e Juice.
Evidência: `validacao/qualidade/rodada-5/sensacao.json`, `dados.json`, `capturas/telas/` e `fases/capturas/`
(coleta no commit 13c8d8c), e o código de `src/`. Os robôs da rodada 5 ainda não estavam prontos e não foram usados.
Referências: ápice 0,35–0,5 s; queda 1,3–2× a gravidade da subida (descida 0,5–0,77× o tempo da subida);
coyote ~80–120 ms; buffer ~100 ms.

**Rodada 4 → 5 em `sensacao.json`**: só o pulo curto (ápice 0,208 → 0,192 s, queda 0,208 → 0,224 s) e o pulo duplo
(119 → 117 px) variaram, os mesmos valores da rodada 3. É ruído de amostragem (um quadro de 16 ms). A física é a
mesma: `DOUBLE_JUMP 0.88`, `JUMP_CUT_V 230`, `COYOTE_MS 100`, `JUMP_BUFFER_MS 120` (`src/game/Fighter.ts:22–35`).

**Conferido no código**: a **SEN4-01 foi resolvida** no coop. Agora há teste varrido com `feetPrev`
(`src/game/coop.ts:620–625`, gravado em `:649`, entra no `hash()` em `:387`) e um teste unitário com queda a 900 px/s
(`src/game/coop.test.ts:425`). Os outros itens de sensação do backlog da R4 continuam abertos e estão abaixo com as
linhas atuais. `grep hitStop|setGravityY|setMaxVelocity|springJump` em `src/` ainda não acha nada: o único "hitstop"
continua sendo o do golpe final do chefe da história (`src/game/boss.ts:521`).
O voo refeito (`src/game/shmup.ts`, `src/game/flight/`) e a música nova (`src/game/score.ts`, `src/game/music.ts`,
`src/game/themes/`) foram avaliados pela primeira vez nesta rodada (SEN5-04, SEN5-05 e "O que está bom").
Seguem abertas sem evidência nova e não são repetidas aqui: SEN2-06 (formas sem peso, aceleração e freio em 0,016 s),
SEN2-09 (`troca_quadros` = `controle_volta_quadros` = 21), SEN3-11 (a câmera lenta do contra só vale na física,
`src/scenes/GameScene.ts:1581–1582` e `:2893–2897`) e SEN3-12 (o pulo do buffer já solto sai cortado).

### SEN5-01 — Dois toques rápidos de PULAR ainda dão um pulo baixo (no troll, quase não passa a investida)
- Lente: Game Feel (entrada → resposta)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases a pé (história e coop); `coop_boss` partes 2–3   Custo estimado: P
- Evidência: o corte ao soltar continua sem altura mínima (`Fighter.ts:444–451`) e o 2º pulo sai sempre com
  `−JUMP_V × 0,88` (`Fighter.ts:559`). `sensacao.json` `pulo_curto.altura_px` 34 (+ ~87 px do 2º ≈ 121 px, contra
  ~190 px segurando o 1º). A folga do troll para quem dá toque rápido segue em ±2 f (`docs/coop/MECANICAS.md:455`).
  Agora que o degrau aciona sempre (SEN4-01), o pulo curto é o elo fraco que sobra no "pula-pula" do coop.
- Por quê: GDD §6 **Desafio** e **Companheirismo**: quem joga pouco aperta duas vezes depressa e o boneco não sobe.
- Proposta (igual à SEN4-02): não cortar nos primeiros 100 ms do pulo (`armJumpCut` guarda `jumpAt`; o ramo
  `!it.jumpHeld` em `Fighter.ts:447` só corta se `now − jumpAt ≥ 100`). O pulo curto vai de ~34 para ~55 px; o
  segurado e as réguas não mudam. Refazer `chargeSlack` em `coopbalance.ts` antes de mexer no `chargeH`.   Dono sugerido: mecanica

### SEN5-02 — A queda do pulo curto agora mede mais lenta que a subida
- Lente: Game Feel (contexto simulado / peso)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases a pé, todas as formas, coop   Custo estimado: P
- Evidência: `validacao/qualidade/rodada-5/sensacao.json`: `pulo_curto` sobe 0,192 s e desce **0,224 s** (razão 1,17;
  a referência é 0,5–0,77); `pulo_segurado` 0,40 / 0,384 (0,96). Há uma só gravidade (`dados.json` `config.GRAVITY`
  1500), sem `setGravityY` nem teto de queda em `src/`. A queda é igual à da R4: o número mudou por amostragem.
- Por quê: GDD §6 **Sensação**: a caveira "flutua" no fim do pulo e o pulo curto termina como um balão.
- Proposta (igual à SEN4-03): gravidade ×1,5 na queda com PULAR solto (`body.setGravityY(750)` quando
  `vy > 0 && !jumpHeld`), teto de 1000 px/s; a martelada (1300) fica como está. Segurar mantém o arco atual. No coop,
  o teste varrido da SEN4-01 já cobre a queda mais rápida.   Dono sugerido: mecanica

### SEN5-03 — Golpe que acerta, aparar e defender seguem sem hitstop (história, versus e troll do coop)
- Lente: Juice / Game Feel (polimento)   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases com inimigos, Versus, `coop_boss`   Custo estimado: P
- Evidência: nenhum `hitStop` em `src/`. Dano no troll = `flashF 12` + `hit` + `shake(90, 0.004)`
  (`src/game/coopboss.ts:611–616`); defender = só `guard` 0,7 (`:618–619`); **aparar** = "APAROU!" + `parry`
  (`src/game/coopscene.ts:1016–1020`). Os dois ainda usam o mesmo `clack` (`COOP_SFX`, `coopscene.ts:97–98`; é o
  AU4-01, S2 no backlog do coop).
- Por quê: GDD §6 nº 6 **Sensação**: acertar, aparar e errar parecem iguais, e o aparar não paga o risco.
- Proposta (igual à SEN4-04): `hitStop(ms)` na cena (50 ms no acerto que derruba, 70 na quebra de defesa, 30 na
  defesa; 90 no aparar do troll, 40 no dano ao troll). No coop, **só visual** (pausar as animações dos sprites e tremer
  a tela), sem pausar a física nem o `CoopDirector`. Desligar com `!settings().motionFx`.   Dono sugerido: estetica

### SEN5-04 — Voo: o escudo e o anel do grito parecem o corpo, mas o tiro só acerta um miolo invisível de 16 px
- Lente: Game Feel (contexto: leitura da colisão)   Camada MDA: mecânica / estética
- Gravidade: S3   Alcance: todas as fases de voo (`plane`, `stormflight`, `wingsgate`, `emberclouds` e as demais), as duas montarias   Custo estimado: P
- Evidência: a colisão é um círculo de raio 16 em `(x, y − 14)` mais o raio do tiro, 9–10 px
  (`src/game/shmup.ts:402–404`). O desenho em volta é bem maior: a bolha do escudo tem raio lógico 23 × 3 ≈ 69 px
  (`src/game/flight/mount.ts:34`, `:39`) e os 12 gomos do grito ficam a 86 px (`mount.ts:156–158`). Ver
  `validacao/qualidade/rodada-5/fases/capturas/stormflight/c2.jpg` e `plane/c3.jpg`: a bolha com o anel ocupa
  ~170 px de largura, e nada marca o miolo. Um tiro que passa "dentro" da bolha não faz nada (o escudo não absorve
  pela borda), e um que encosta na caveira estoura. Na abelha, sem escudo, morrer com um toque deixa isso mais caro.
  O balanço `bob(time)` só mexe no desenho (`mount.ts:183`); a colisão fica parada, e o miolo sobe e desce sob o
  sprite.
- Por quê: GDD §6 **Desafio** (morte que parece injusta ou sorte) e P2 (ler o perigo): no shmup, o jogador desvia pelo
  que vê.
- Proposta: escolher uma regra e mostrar. (a) Com o escudo de pé, a colisão passa a ser a borda da bolha
  (`r ≈ 60`): o escudo absorve onde aparece. Sem escudo, vale o miolo de 16 px, marcado por um ponto de 2×2 px em
  pixel (cor clara com contorno) no peito do cavaleiro. Ou (b) manter o miolo e desenhar o ponto sempre. Em
  qualquer das duas, somar `bob(time)` ao `y` da colisão ou tirar o `bob` do desenho.   Dono sugerido: mecanica

### SEN5-05 — Voo: na diagonal anda 1,41× mais rápido, e no controle o vertical é tudo ou nada
- Lente: Game Feel (entrada → resposta)   Camada MDA: mecânica
- Gravidade: S4   Alcance: todas as fases de voo   Custo estimado: P
- Evidência: `this.x += it.move × speed × dt` e `this.y += dy × speed × dt` em separado (`src/game/shmup.ts:224–227`).
  Com o morcego (`speed` 390, `mount.ts:57`), a diagonal anda ~551 px/s. `it.move` é analógico (−1..1,
  `src/game/controls.ts:10`), mas `dy` vem de `up`/`crouch`/`jumpHeld`, que são booleanos (`shmup.ts:222–223`,
  `controls.ts:238`). No controle, um leve toque para cima já sobe a 390 px/s, enquanto o horizontal é dosado.
- Por quê: GDD §6 **Sensação**: o desvio fino (o coração de um shmup) fica mais difícil na vertical, justo onde vêm as
  rajadas.
- Proposta: limitar o vetor (`len = hypot(mx, my); if (len > 1) mx /= len, my /= len`) e, no controle, usar o eixo Y
  analógico do direcional quando houver (com zona morta de 0,2). No teclado nada muda além da diagonal.   Dono sugerido: mecanica

### SEN5-06 — PULAR apertado durante o golpe (ou junto com ATACAR) ainda se perde
- Lente: Game Feel (entrada → resposta)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases com inimigos; Pico e Bolota no coop   Custo estimado: P
- Evidência: `startAttack()` vem antes do ramo do pulo (`Fighter.ts:521–522`), e o buffer só grava no ar sem pulo
  sobrando (`:573–575`), dentro do bloco que exclui `attack`/`stun` (`:489`).
- Por quê: GDD §6 **Desafio**: "bate e pula" engole o pulo.
- Proposta (igual à SEN4-07): gravar `jumpBufferAt = now` em qualquer estado, no topo do `update()`, quando `it.jump`.
  O pulo sai no 1º quadro livre, usando o buffer de 120 ms que já existe.   Dono sugerido: mecanica

### SEN5-07 — Coop: o degrau, agora confiável, não repõe o pulo duplo e continua mudo
- Lente: Game Feel (resposta) / Juice   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases do coop   Custo estimado: P
- Evidência: o evento `step` só faz `setVelocityY(e.vy)` e toca `sfx('jump', 1.2)` (`src/game/coopscene.ts:966–974`).
  `Fighter.jumps` só zera no chão. Quem chega à cabeça já no 2º pulo sobe sem pulo duplo, e não há esticada, poeira
  nem achatamento da base. O som (1,2) mal se distingue do pulo duplo (1,25, `Fighter.ts:562`). Com a SEN4-01
  resolvida, o degrau vira a ação de dupla mais frequente, e esse vazio aparece mais.
- Por quê: GDD-COOP §4 (o humor da "cabeçada") e GDD §6 **Sensação**.
- Proposta (igual à SEN4-06): criar `Fighter.springJump(vy)` público (`setVelocityY`, `jumps = 1`, `armJumpCut(true)`,
  `squash(0.8, 1.24, 260)`, `onJump`); na base, `squash(1.15, 0.82, 140)` e `fx('dust')` na cabeça; som próprio
  (`jump` em pitch 0,9 + `clack`).   Dono sugerido: mecanica

### SEN5-08 — Golpe sem cancelamento e sem controle aéreo (as formas pesadas travam até 0,86 s)
- Lente: Game Feel (resposta) / Escolhas interessantes   Camada MDA: mecânica
- Gravidade: S3   Alcance: Minotauro, Diabrete, Abelha, golpe no ar de todas as formas, formas passadas no coop   Custo estimado: M
- Evidência: no estado `attack` só há atrito no chão (`Fighter.ts:466–486`) e nenhum `setVelocityX` no ar. Sem
  mudança desde a SEN2-05.
- Por quê: GDD §6 **Desafio**: força com lentidão vira só lentidão.
- Proposta: cancelar a recuperação com PULAR/DEFESA depois de `melee.to`; controle aéreo com `lerp` 0,5 no golpe no
  ar.   Dono sugerido: mecanica

### SEN5-09 — O freio do golpe e do atordoamento depende da taxa de quadros
- Lente: Game Feel (consistência da simulação)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases a 120/144 Hz e a 30 Hz; Versus; coop local e online   Custo estimado: P
- Evidência: `Fighter.ts:454` (`velocity.x * 0.85`, atordoado) e `:484` (`* 0.75`, golpe no chão), sem `dt`.
- Por quê: GDD §6 **Desafio** e **Companheirismo**: o avanço do golpe muda conforme a tela, e no coop online cada
  máquina desliza uma distância diferente.
- Proposta: `Math.pow(0.85, dt * 60)` e `Math.pow(0.75, dt * 60)`. Fica idêntico a 60 Hz; testar com 1/144 e 1/30.   Dono sugerido: mecanica

### SEN5-10 — Coop: bater na frente do troll ainda não empurra nem solta faísca
- Lente: Game Feel (contexto simulado) / Leitura   Camada MDA: mecânica
- Gravidade: S3   Alcance: `coop_boss` (3 partes)   Custo estimado: P
- Evidência: `defended` só toca `guard` 0,7 (`coopboss.ts:618–619`) e escreve "DEFENDEU!" (`coopscene.ts:824`). O
  `MECANICAS.md:376` promete "faísca, som de pedra, empurra o atacante 160 px/s para trás".
- Por quê: GDD §6 **Desafio** e P2: o "não" do escudo tem de se sentir no corpo, para a dupla dar a volta.
- Proposta (igual à SEN4-05): no `defended` da cena, `setVelocityX(sign(f.x − troll.x) × 160)` por 6 quadros e
  `sparks` em `a.x/a.y`. Só na cena, fora do estado e do hash.   Dono sugerido: mecanica

### SEN5-11 — Poeira em escala única: o pisão, o pulo duplo e o passo de corrida têm o mesmo tamanho
- Lente: Juice (hierarquia do retorno)   Camada MDA: estética
- Gravidade: S4   Alcance: todas as fases a pé, coop   Custo estimado: P
- Evidência: o pisão da martelada = 2 nuvens de escala 1 (`src/scenes/GameScene.ts:3763–3764`); pulo duplo = 1
  (`:1172`); arrancada = 1 (`Fighter.ts:588`); passo de corrida = 1, a cada 130 ms (`Fighter.ts:641–643`). Só a morte
  usa 2 (`GameScene.ts:2525`).
- Por quê: GDD §6 **Sensação**: o tamanho do efeito diz o tamanho da ação.
- Proposta (igual à SEN4-10): pixel inteiro, variando **quantidade e espalhamento**. Pisão = 2 nuvens por lado
  (±40 e ±70 px) ou escala 2; pulo duplo = 2 nuvens a ±10 px; passo de corrida a cada 200 ms com `alpha 0.7`.
  Combinar com o qa-visual.   Dono sugerido: estetica

### SEN5-12 — Coop: o 1º aperto de reanimar ainda dispara o golpe, e passe e reanimar usam sons emprestados
- Lente: Game Feel (entrada → resposta) / Juice   Camada MDA: mecânica / estética
- Gravidade: S4   Alcance: todas as fases do coop   Custo estimado: P
- Evidência: `suppressAttack` exige `b.revive > 0` (`src/game/coop.ts:451–454`), que só sobe dentro do passo
  (`coop.tick` em `GameScene.ts:1338`, depois da leitura da entrada). No quadro do aperto, Pico dá a lançada e Bolota
  atira. Os sons do `COOP_SFX` não mudaram (`coopscene.ts:88–106`): `throw: 'attack'`, `revive: 'select'` (o som do
  menu), `pop: 'hit'`.
- Por quê: GDD-COOP C2/C3: o resgate e o passe são as ações que a dupla mais repete e precisam soar como delas.
- Proposta (SEN4-11 + SEN4-12): `suppressAttack` também verdadeiro quando o parceiro é balão e
  `reviveDist2(v[p], b) <= r²`. Sons: `throw` = `attack` em pitch 1,5; `revive` = `coin` em 0,7; `parry` = `clack` em
  1,4 + `boom` baixo; na pegada, `squash(1.1, 0.9, 120)` em quem recebe.   Dono sugerido: mecanica (supressão), estetica (sons)

## O que está bom (não estragar)

1. **Degrau do coop com teste varrido** (`coop.ts:620–649`, teste em `coop.test.ts:425`): a correção da SEN4-01 está
   certa, mantém a janela horizontal e `base.grounded`, e entra no hash do online. Não afrouxar mais as janelas.
2. **Pulo variável, coyote de 100 ms e buffer de 120 ms** (`Fighter.ts:22–35`), com arco segurado de 107 px em
   0,40 s, dentro da referência. A SEN5-01 e a SEN5-02 não devem mexer no pulo segurado.
3. **Juice do voo refeito**: o tiro tem coice e clarão com tempos próprios por montaria (`flight/riderpose.ts:48–51`,
   `mount.ts:179–194`). A inclinação segue a manobra com suavização (`mount.ts:178`), a asa bate mais rápido ao subir
   e plana ao descer (`riderpose.ts:80–86`), e o inimigo acertado pisca em branco 60 ms com faísca e um som
   limitado a ~11 por segundo (`shmup.ts:184–191`, `:276–281`). O escudo quebra com som duplo, tremida e bolha
   crescendo (`shmup.ts:405–414`, `mount.ts:262`). O tiro com buffer de 120 ms (`shmup.ts:239`) não perde aperto.
4. **Música que acompanha a ação sem cortes**: a etapa sobe com o progresso do voo e com cada parte da barra do chefe
   (`shmup.ts:205–211`, `music.ts:111–120`, `UIScene.ts:983`), mas a troca espera o próximo par de compassos
   (`music.ts:268`; ~3 s a 156 bpm). A camada tensa também vale para o troll do coop (`GameScene.ts:4447–4449`).
5. **Resposta imediata da caveira e squash/stretch** (aceleração e freio em 1 quadro, golpe acerta em 0,128 s,
   `Fighter.ts:550–557`): a SEN5-07 deve reaproveitar esses squashes no degrau.
