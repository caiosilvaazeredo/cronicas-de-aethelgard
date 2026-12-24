# Rodada 1 — Achados de sensação de controle (qa-sensacao)

Lentes: Game Feel (Swink: entrada → resposta → contexto → polimento) e Juice (Jonasson e Purho).
Evidência: `validacao/qualidade/rodada-1/sensacao.json`, `dados.json`, `fases/dossie/`, `fases/capturas/` e o código em `src/`.
Referências usadas: ápice 0,35–0,5 s; gravidade de queda 1,3–2× a da subida; coyote ~80–120 ms; buffer de pulo ~100 ms.

Contas a partir de `dados.json` (`GRAVITY 1500`, `JUMP_V 580`): ápice = 580/1500 = 0,387 s; altura = 580²/(2·1500) = 112 px
(o medido, 107 px e 0,40 s, bate). Queda medida 0,384 s ≈ subida 0,40 s: a parábola é simétrica.

### SEN-01 — Pulo sem altura variável (curto = segurado)
- Lente: Game Feel (entrada → resposta) / Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S2   Alcance: todas as fases a pé (todas as formas)   Custo estimado: P
- Evidência: `sensacao.json` → `pulo_curto` e `pulo_segurado` idênticos (107 px, ápice 0,4 s, total 0,784 s).
  `src/game/Fighter.ts:473` aplica `setVelocityY(-JUMP_V * k)` uma vez e nada lê `jumpHeld` para cortar a subida
  (`jumpHeld` só é usado no voo do morcego, `Fighter.ts:572`, e no nado, `Fighter.ts:663`).
- Por quê: GDD §6 estética nº 1, **Desafio** ("dominar o movimento"). Sem pulo variável o jogador não dosa o salto:
  um toque leve para subir num degrau baixo dá o mesmo pulo de 107 px que bate a cabeça em teto/inimigo. É a forma
  mais básica de expressão no plataforma e o que mais pesa na sensação de controle.
- Proposta: corte do pulo — se `!it.jumpHeld` e `body.velocity.y < 0` (subindo) e não for truque/pulo de mola,
  multiplicar `velocity.y` por 0,5 uma vez (flag por pulo). Pulo mínimo fica ~30–40 px, o máximo continua 112 px.
  Aplicar também ao pulo duplo. Não mexer em `JUMP_V` (as fases foram feitas para 112/185 px).   Dono sugerido: mecanica

### SEN-02 — Sem coyote time: sair da borda e apertar pular gasta o pulo duplo
- Lente: Game Feel (contexto simulado) / Fluxo (frustração injusta)   Camada MDA: mecânica
- Gravidade: S2   Alcance: todas as fases com buracos (ex.: `shore`, chão `[[0,6],[7,2],[12,8]]` no dossiê, `fases/capturas/shore/c3.jpg`: buraco sobre a água)   Custo estimado: P
- Evidência: `sensacao.json` → `"coyote_codigo": "não encontrado no Fighter.ts"`. `src/game/Fighter.ts:459` só dá o pulo cheio
  com `if (grounded)`; um quadro depois da borda cai no ramo `else if (this.jumps < 2 ...)` (`Fighter.ts:485`) e sai o
  pulo duplo (0,88 × força, `DOUBLE_JUMP` em `Fighter.ts:20`) com `jumps = 2`. O jogador "perde" o segundo pulo sem saber por quê
  e cai no buraco que ia atravessar. Com 240 px/s e 0,784 s de voo, o alcance horizontal é ~188 px: um buraco de 3 blocos
  (192 px, ex.: `shore` cenário 0, de 9 a 11) já exige pulo duplo — justamente o que o atraso de 1–5 quadros rouba.
- Por quê: GDD §6 **Desafio** e §7 (mundos 1–2 são ensino, ≤ 2 mortes): morte que o jogador lê como "apertei e não pulou"
  é morte injusta e quebra o fluxo.
- Proposta: guardar `lastGroundedAt` em `update()`; pular cheio se `grounded || now - lastGroundedAt <= 100` e ainda
  `jumps === 0` (zerar `lastGroundedAt` ao pular para não virar pulo triplo). ~6 linhas em `Fighter.ts`.   Dono sugerido: mecanica

### SEN-03 — Sem buffer de entrada no pulo (aperto pouco antes de pousar é perdido)
- Lente: Game Feel (entrada → resposta)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases a pé; mais sentido em sequências de plataformas e no combate   Custo estimado: P
- Evidência: `sensacao.json` → `"buffer_codigo": "não encontrado no Fighter.ts"`. `src/game/controls.ts:177` gera `jump`
  com `JustDown` (verdadeiro num único quadro) e `Fighter.ts:457–497` consome ou descarta no mesmo quadro. Depois do pulo
  duplo (`jumps = 2`), apertar 1–6 quadros antes de tocar o chão não faz nada. Também se perde o pulo apertado durante
  o golpe: no estado `attack` o ramo do pulo nem roda (`Fighter.ts:422`, condição `state !== 'attack'`).
- Por quê: GDD §6 **Desafio**: o jogador avançado encadeia pulo → pouso → pulo; entradas comidas parecem controle "duro".
- Proposta: `jumpBufferedAt = now` quando `it.jump`; no quadro em que houver pulo disponível (chão ou coyote) e
  `now - jumpBufferedAt <= 100`, pular e limpar. Vale para o fim do golpe também (pulo cancela a recuperação).   Dono sugerido: mecanica

### SEN-04 — Queda tão lenta quanto a subida (pulo "flutuante")
- Lente: Game Feel (contexto simulado / peso)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases a pé   Custo estimado: P
- Evidência: `sensacao.json` → `apice_s 0.4` e `queda_s 0.384` (razão ~1,0; referência 1,3–2× de gravidade na queda,
  ou seja queda ~0,28–0,33 s). Uma só `GRAVITY 1500` no mundo (`src/main.ts:104`, `dados.json/config`); não há
  `setMaxVelocity` no `Fighter.ts`, então quedas longas também não têm velocidade terminal.
- Por quê: GDD §6 **Fantasia** e **Sensação**: a caveira (e o Minotauro) caem como balão; o pouso perde impacto e o
  jogador gasta tempo no ar esperando. Com o pulo variável (SEN-01) isso pesa ainda mais.
- Proposta: no `update()` do jogador, se `velocity.y > 0` e não nadando/voando/martelando, somar gravidade extra
  (`body.setGravityY(GRAVITY * 0.5)`, i.e. 1,5× na queda; zerar ao subir) e limitar `velocity.y` a ~900 px/s.
  Ajustar junto com SEN-01 e conferir no robô as fases com buracos longos (`hightide`, `webbridge`, `lavatide`).   Dono sugerido: mecanica

### SEN-05 — Golpe que derruba inimigo não tem hitstop
- Lente: Juice / Game Feel (polimento)   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases com inimigos, Versus   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:2048–2052` (morte por golpe): poeira + `sparks` + `shake(120, 0.006)`, sem pausa.
  Armadura de elite (`GameScene.ts:2005–2012`): clarão branco 90 ms + tremida só na última camada, sem pausa.
  Defesa (`GameScene.ts:1142–1144`): faíscas e recuo, sem pausa. O único "congelamento" de golpe comum é o do contra
  (`GameScene.ts:1173–1174`: `physics.world.timeScale = 2.5` por 90 ms), e ele só deixa a física lenta — animações e
  tweens continuam. O hitstop de verdade (`host.freeze`) existe só nos chefes (`src/game/boss.ts:484–485`).
- Por quê: GDD §6 nº 6 (Sensação sustenta tudo) e **Desafio**: o golpe comum é a ação mais repetida do jogo; sem
  2–4 quadros de pausa o acerto não "pesa" e se confunde com o golpe no vazio (`swingWind`).
- Proposta: função `hitStop(ms)` na cena (pausa física + `anims.pause()` dos dois lutadores por 40–60 ms; 80 ms no contra
  e na quebra de defesa), chamada em `killFighter` (causa `hit`), na camada de armadura e em `guardBreak`. Respeitar
  `settings().motionFx` para quem desliga efeitos.   Dono sugerido: estetica

### SEN-06 — Golpe trava o pulo e o movimento por tempo demais nas formas pesadas
- Lente: Game Feel (resposta) / Interesting choices (troca de forma)   Camada MDA: mecânica
- Gravidade: S3   Alcance: formas Minotauro, Diabrete (imp), Abelha; todas as fases dessas áreas   Custo estimado: M
- Evidência: `dados.json/formas`: Minotauro `attack {n:12, fps:14}` = 0,857 s, ativo a partir do quadro 6 (0,43 s de
  preparação); imp `{n:12, fps:16}` = 0,75 s; abelha `{n:11, fps:18}` ativo do 5 ao 8. Caveira: `{n:7, fps:18}` = 0,39 s
  (`src/game/characters.ts:113`). Durante `attack` não há pulo nem troca de direção (`Fighter.ts:422`), no chão a
  velocidade cai ×0,75 por quadro (`Fighter.ts:418`), e ao final há mais `cooldown = 0.12` s (`Fighter.ts:416`).
  No ar, a velocidade X congela (nenhum `setVelocityX` no estado `attack`): sem controle aéreo por até 0,86 s.
- Por quê: GDD §6 **Desafio**: quase 1 s sem resposta, sem cancelamento, faz o jogador sentir que o personagem "não
  obedece"; a troca forte/lenta é boa, mas hoje é só lenta.
- Proposta: permitir cancelar a recuperação (quadros depois de `melee.to`) com pulo ou defesa; manter controle aéreo
  parcial no golpe no ar (lerp a 50% de `it.move * speed`). Não encurtar a preparação (ela é a leitura do golpe forte).   Dono sugerido: mecanica

### SEN-07 — Atrito do golpe e do atordoamento depende da taxa de quadros
- Lente: Game Feel (consistência da simulação)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases; jogadores em monitores 120/144 Hz e celulares a 30 Hz   Custo estimado: P
- Evidência: `src/game/Fighter.ts:394` (`velocity.x * 0.85` no atordoamento) e `Fighter.ts:418` (`velocity.x * 0.75` no golpe)
  rodam uma vez por `update(dtMs)` sem usar `dt`. A 144 Hz o deslize para ~2,4× mais rápido que a 60 Hz; a 30 Hz desliza o dobro.
  O resto do arquivo já usa `dt` (ex.: `Fighter.ts:671`, `Math.min(1, dt * 5)`), então é inconsistência, não escolha.
- Por quê: GDD §6 **Desafio** e **Companheirismo** (Versus): o recuo de quem é atordoado e o avanço do golpe mudam de
  distância conforme a máquina; o contra e a quebra de defesa ficam diferentes em cada tela.
- Proposta: trocar por `Math.pow(0.85, dt * 60)` e `Math.pow(0.75, dt * 60)` (idêntico a 60 Hz).   Dono sugerido: mecanica

### SEN-08 — Todas as formas pulam igual e aceleram em 1 quadro (formas sem peso próprio)
- Lente: Game Feel (contexto simulado) / Descoberta   Camada MDA: dinâmica
- Gravidade: S3   Alcance: as 11 formas, todas as áreas   Custo estimado: M
- Evidência: `Fighter.ts:473` usa o mesmo `JUMP_V` para todas as formas; `Fighter.ts:522` seta a velocidade direto
  (`setVelocityX(it.move * speed)`), por isso `sensacao.json` dá `aceleracao_s 0.016` e `freio_s 0.016` (1 quadro)
  tanto na corrida quanto no pique. A diferença entre formas a pé é só `speed` de 200 a 265 px/s (`dados.json/formas`),
  ±12% em torno da caveira.
- Por quê: GDD §6 **Descoberta** ("cada forma muda o que é possível") e **Fantasia** ("ser a caveira que vira monstro"):
  o Minotauro e o morcego deviam ser sentidos no controle, não só no desenho. A resposta instantânea é ótima na caveira —
  o problema é que é igual em todos.
- Proposta: dois campos opcionais no `CharDef`: `jumpK` (Minotauro 0,9, aranha/morcego 1,05) e `accelMs` (Minotauro 90 ms
  para chegar à velocidade e 60 ms para frear; demais 0). Caveira fica como está. Conferir alcance de pulo nas fases do
  mundo do Minotauro (`forja`) antes de reduzir `jumpK`.   Dono sugerido: mecanica

### SEN-09 — Contra-golpe: "câmera lenta" só na física, sem congelar a imagem
- Lente: Juice / Clareza (Lemarchand: atenção reflexa)   Camada MDA: estética
- Gravidade: S4   Alcance: todas as fases, Versus; ensinado já em `shore` (placa "ATAQUE na hora do golpe: CONTRA!", `fases/capturas/shore/c3.jpg`)   Custo estimado: P
- Evidência: `src/scenes/GameScene.ts:1173–1174`: `physics.world.timeScale = 2.5` por 90 ms. As animações, os tweens do arco
  dourado e as faíscas (`GameScene.ts:1164–1166`) seguem em velocidade normal; o atacante continua o quadro do golpe.
  Janela do contra é 170 ms (`sensacao.json` → `contra_janela_ms`), boa — o retorno é que fica tímido para o momento mais
  hábil do jogo.
- Por quê: GDD §6 **Desafio** (o contra é o ápice de habilidade): a recompensa deve ser inconfundível.
- Proposta: usar o `hitStop` da SEN-05 com 90–110 ms no contra, mais um zoom de câmera de 1,0 → 1,04 → 1,0 em 200 ms.   Dono sugerido: estetica

### SEN-10 — Transformação tira o controle por 0,34 s sem aviso na entrada
- Lente: Game Feel (resposta) / Fluxo   Camada MDA: dinâmica
- Gravidade: S4   Alcance: todas as fases com itens de forma (praticamente todas)   Custo estimado: P
- Evidência: `sensacao.json` → `transformacao.controle_volta_quadros 21` (0,336 s). `GameScene.ts:3079` (`shiftSpin`) gira o
  corpo; pegar o item no meio de um pulo ou perto de um inimigo deixa a caveira parada 21 quadros. Os itens ficam no
  caminho dos inimigos (dossiê `shore`: itens crest/bone/spear/harpoon nos cenários com gnoll, lagarto, tubarão).
- Por quê: GDD §6 **Fantasia** (a troca é o momento-chave) sem punir o **Desafio**: perder o controle perto do inimigo é
  dano "sem culpa do jogador".
- Proposta: manter a animação, mas devolver o movimento horizontal e o pulo a partir do quadro 10 (o clarão do meio), e
  dar invulnerabilidade durante a troca (já existe `protect(ms)`, usado em `GameScene.ts:2021`).   Dono sugerido: mecanica

## O que está bom (não estragar)

1. **Arco do pulo cheio**: ápice 0,40 s e 107/185 px (pulo/pulo duplo) estão dentro da referência e as fases foram
   construídas para essas medidas; mexer em `JUMP_V`/`GRAVITY` base quebra o alcance dos buracos. Corrigir com corte de
   pulo e gravidade extra na queda, não com outra força.
2. **Squash & stretch e pouso**: estica no impulso (`Fighter.ts:482`), achata proporcional à queda e "clac" da mandíbula em
   quedas grandes (`Fighter.ts:378–383`), derrapada ao virar (`Fighter.ts:540–543`), poeira e rastro no pique
   (`Fighter.ts:550–569`). Tudo respeita `settings().motionFx`. Ótimo juice sem atrapalhar a leitura.
3. **Resposta imediata da caveira**: aceleração/freio em 1 quadro e golpe que acerta em 0,128 s (`sensacao.json`) dão
   controle preciso. Manter na caveira mesmo se as formas ganharem inércia (SEN-08).
4. **Contra-golpe bem desenhado**: janela de 170 ms, proteção contra apertar sem parar (`Fighter.ts:295–298`, 300 ms entre
   toques) e área ampliada de 60 px (`GameScene.ts:1124`). Justo e ensinável; só falta mais peso no retorno (SEN-09).
5. **Arrancada do Goblin**: 200 ms sem gravidade, 900 px/s, tremida leve, poeira e fantasmas (`Fighter.ts:504–534`) — é
   a forma com a resposta mais "gostosa" hoje; boa referência de juice para as outras.
