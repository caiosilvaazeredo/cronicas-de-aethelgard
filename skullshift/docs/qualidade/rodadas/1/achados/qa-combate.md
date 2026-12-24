# Achados — qa-combate (rodada 1)

Lentes: Habilidade vs. Sorte (Schell), pilar P2 "Ler e reagir", Game Feel (Swink).
Fontes: `validacao/qualidade/rodada-1/` (sensacao.json, robos/rel_*.json, fases/capturas) e `src/`.
Os números de tempo vêm dos dados de animação em `src/game/characters.ts`: o tempo até o golpe acertar é
`melee.from / attack.fps`. Para comparar: o tempo de reação visual de uma pessoa fica em torno de 200 a 250 ms.

Limite da evidência: os robôs jogam só 6 s por fase e não registram a causa da morte. Mesmo assim, o robô
cauteloso morreu 2 vezes nos primeiros 7% da primeira fase (`robos/rel_cauteloso.json`, `lv 0 shore`:
`progresso 7, mortes 2`). Os cenários 0 e 1 de `shore` têm gnoll, lagarto e goblin (`fases/dossie/shore.md`).
Isso combina com C1 e C2.

---

### C1 — A defesa contra inimigos de alcance curto sempre quebra e às vezes leva a uma morte garantida
- Lente: Habilidade vs. Sorte / P2   Camada MDA: mecânica
- Gravidade: S2   Alcance: todas as fases com goblin-tocha, abelha, porco, morcego e lagarto (mundos 1 a 9, Versus contra a CPU)   Custo estimado: P
- Evidência:
  - `src/scenes/GameScene.ts:167`: `POINT_BLANK = 58`. Em `GameScene.ts:1136-1140`, uma defesa a até 58 px do atacante vira `guardBreak` em vez de bloqueio.
  - `src/game/ai.ts:146-151`: a IA só golpeia quando `dist <= reach * 0.85`. Com os alcances de `characters.ts`, isso dá: goblin-tocha 66 → 56 px, abelha 58 → 49 px, porco 64 → 54 px, morcego 68 → 58 px, lagarto 72 → 61 px. Para os três primeiros, todo golpe sai dentro do raio de 58 px, então a defesa nunca segura.
  - Os lutadores não colidem entre si: só existe `collider(f.sprite, level.ground)` em `GameScene.ts:495/811/2484/3742/3937`. Na captura `fases/capturas/shore/c4.jpg`, a caveira aparece sobreposta ao tubarão.
  - `GameScene.ts:1178`: `b.stun(950)` também se aplica ao jogador. O próximo golpe do inimigo vem `fbetween(0.9, 1.5)` s depois do anterior (`ai.ts:151`), mais o preparo de 125 ms. Ele acerta entre 1,025 e 1,625 s, e o atordoamento acaba em 1,075 s. Em cerca de 40% dos sorteios, o jogador ainda está atordoado quando leva o golpe e morre sem poder fazer nada.
- Por quê: fere o P2 ("morrer é culpa do jogador") e a estética Desafio. Defender certo dá morte por sorteio.
- Proposta: aplicar a quebra à queima-roupa só quando quem defende é a IA (`!b.isPlayer`) ou só quando `a.isPlayer`. Também dá para fazer o raio depender do alcance (`POINT_BLANK = min(58, reach * 0.4)`). E baixar o atordoamento do jogador para 600 ms.   Dono sugerido: mecanica

### C2 — Vários golpes inimigos acertam mais rápido do que uma pessoa consegue reagir
- Lente: Game Feel / P2   Camada MDA: mecânica
- Gravidade: S2   Alcance: todos os mundos (inimigos comuns)   Custo estimado: M
- Evidência (`src/game/characters.ts`, `melee.from / attack.fps`):

  | Inimigo | Tempo até acertar |
  |---|---|
  | porco (`pig`, l.408) | 71 ms |
  | ladrão (`thief`, l.354) | 111 ms |
  | goblin (l.182) | 125 ms |
  | lagarto (l.141) | 125 ms |
  | goblin-tocha (l.225) | 125 ms |
  | cobra (l.342) | 125 ms |
  | tubarão-pirata (`pshark`, l.315) | 143 ms |

  O minotauro (428 ms) e o urso (286 ms) mostram que o jogo já sabe dar um preparo legível. As variantes elite herdam os mesmos quadros (`variants.ts:403-415`).
- Por quê: sem um preparo maior que o tempo de reação, defender ou contra-atacar vira adivinhação. Isso fere o P2 e a Lente da Habilidade vs. Sorte.
- Proposta: para `!isPlayer`, segurar o quadro 0 do golpe por um preparo mínimo de 220 ms antes de `attackT` começar a contar (um campo `windup` em `Fighter.startAttack`). Não mexer nos quadros do jogador.   Dono sugerido: mecanica

### C3 — Golpe inimigo não tem som nem brilho de aviso
- Lente: P2 / Juice   Camada MDA: estética
- Gravidade: S2   Alcance: todos os mundos   Custo estimado: P
- Evidência:
  - `src/game/Fighter.ts:783-786`: `sfx('attack')` e `onSwing` só rodam `if (this.isPlayer)`.
  - `GameScene.ts:809`: `onSwing` só é ligado em `addPlayer`.
  - O inimigo começa o golpe só com a animação, sem nenhum `setTint` nem som. O GDD §2 P2 pede "pose, som, brilho".
- Por quê: o aviso depende só de ler a pose num sprite pequeno, às vezes sobreposto ao jogador (C1). Fere o P2 e também a acessibilidade (sem pista sonora).
- Proposta: no início do golpe de um `!isPlayer`, piscar um contorno branco ou amarelo de 1 a 2 quadros (`setTintFill(0xfff1a8)` por 60 ms) e tocar um som curto e grave ("whoosh" com tom mais baixo que o do jogador). Isso combina com o preparo de C2.   Dono sugerido: estetica

### C4 — Inimigos acertam atrás de si: quem pula por cima morre pelas costas
- Lente: P2 (hitbox x desenho)   Camada MDA: mecânica
- Gravidade: S3   Alcance: fases com goblin, lagarto, goblin-tocha, panda e capitão goblin   Custo estimado: P
- Evidência:
  - `characters.ts`: `back` de goblin 70 (l.182), lagarto 64 (l.141), goblin-tocha 62 (l.225), panda 64 (l.329). O capitão goblin com escala 1.3 chega a 91 (`variants.ts:415`).
  - `Fighter.ts:264-271`: a caixa vai de `x - facing*back` até `x + facing*reach`.
  - A direção só muda fora do golpe (`Fighter.ts:422`: `if (this.state !== 'attack' ...)`). Quem salta por cima do inimigo durante o preparo cai dentro da parte de trás da caixa.
- Por quê: é um acerto por trás sem nada desenhado atrás do corpo, o que fere o P2. Pular por cima é a resposta natural de quem joga plataforma.
- Proposta: em `activeHitBox`, para `!isPlayer`, usar `min(m.back, 16)`. As formas do jogador mantêm o valor atual, porque para elas é vantagem.   Dono sugerido: mecanica

### C5 — Caixas de golpe ativas por tempo demais (o golpe continua depois de o desenho terminar)
- Lente: Game Feel (hitbox x desenho)   Camada MDA: mecânica
- Gravidade: S3   Alcance: lagarto, diabrete, panda, abelha e goblin-tocha (todos os mundos)   Custo estimado: P
- Evidência (`characters.ts`):

  | Inimigo | Quadros ativos | Tempo ativo |
  |---|---|---|
  | lagarto (l.141) | 2–6 a 16 fps | 312 ms |
  | diabrete (l.258) | 3–8 a 16 fps | 375 ms |
  | panda (l.329) | 4–10 a 18 fps | 389 ms |
  | goblin-tocha (l.225) | 2–5 | 250 ms |

  A checagem roda em todo quadro ativo (`GameScene.ts:1119-1127`), então entrar na ponta da caixa no fim da animação ainda mata. O golpe de três quadros da caveira (2–4) é a referência.
- Por quê: o jogador vê o golpe "acabar" e morre ao entrar. É dano que não se lê (P2).
- Proposta: limitar os quadros ativos dos inimigos a no máximo 3 (por exemplo, lagarto 2–4, diabrete 4–6, panda 5–7), mantendo os valores das formas do jogador. Ou aplicar `to = min(to, from + 2)` quando `!isPlayer`.   Dono sugerido: mecanica

### C6 — Defender andando vira a meia-lua para o lado errado (não dá para recuar defendendo)
- Lente: P2 (meia-lua de defesa)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todo combate corpo a corpo, campanha e Versus   Custo estimado: P
- Evidência:
  - `Fighter.ts:426-431`: no jogador, andando, `facing = sentido do movimento`. Só parado ele encara `faceTarget`.
  - Com o botão de defesa e o movimento para trás, a meia-lua (`Fighter.ts:593-604`) vira para longe do inimigo, e `blocksFrom` (`Fighter.ts:275-280`) deixa de bloquear o golpe que vem de frente.
  - `GUARD_WALK_SPEED = 110` (`config.ts:17`) existe justamente para andar defendendo.
- Por quê: recuar defendendo é o gesto básico de "ler e reagir", e aqui ele pune. A velocidade de 110 px/s fica sem sentido.
- Proposta: em `Fighter.update`, se `it.guard && faceTarget !== null`, travar a direção no alvo (o jogador anda de costas devagar só enquanto defende).   Dono sugerido: mecanica

### C7 — Contra que falha não diz nada, e a regra contra apertar sem parar é invisível
- Lente: Habilidade vs. Sorte (aprender o padrão, Koster)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as fases (contra é o centro do P2)   Custo estimado: P
- Evidência:
  - `Fighter.ts:296-297`: um toque menos de 300 ms depois do anterior zera a janela (`-9999`) sem nenhum aviso. Um jogador que golpeia e logo aperta de novo para contra-atacar perde o contra e não sabe por quê.
  - A placa ensina só "ATAQUE na hora do golpe: CONTRA!" (`fases/capturas/shore/c3.jpg`). Ela não diz que vale apertar até 170 ms *antes* do golpe nem que apertar repetido anula.
  - Não há resposta para "cedo" ou "tarde". Só o acerto tem efeito (`GameScene.ts:1155-1174`).
- Por quê: sem retorno do erro, o jogador não ajusta o tempo, e o contra parece sorte.
- Proposta: quando um golpe acerta ou é defendido e houve um toque nos últimos 400 ms fora da janela, mostrar um `popText` pequeno ("CEDO!" ou "REPETIU!", cinza). Baixar o filtro de 300 para 200 ms. Na placa: "ATAQUE logo antes do golpe: CONTRA!".   Dono sugerido: dinamica

### C8 — A investida (`charge`) dos inimigos começa sem aviso
- Lente: P2   Camada MDA: mecânica
- Gravidade: S3   Alcance: aranha saltadora, morcego vampiro, minotauro de lava, goblin do fogo azul, abelha de brasa, urso negro, tubarão pirata e panda-vermelho (mundos 2 a 9)   Custo estimado: P
- Evidência:
  - `ai.ts:139-145`: com `dist < 460` e `attackDelay <= 0.3`, a IA já liga `sprint`, sem pausa e sem pose.
  - Velocidades com o pique de ×1,6 (`Fighter.ts:24`) e o `speedMul` de `variants.ts:145-168`: aranha saltadora cerca de 469 px/s, goblin do fogo azul cerca de 451 px/s e morcego vampiro cerca de 509 px/s. Isso cobre 460 px em menos de 1 s e termina num golpe de 125 a 187 ms (C2).
  - O rastro e a poeira do pique só existem para o jogador (`Fighter.ts:502-532`, `isPlayer`).
- Por quê: é uma ameaça rápida sem nenhum dos três avisos do P2.
- Proposta: antes de investir, parar por 250 ms com um "!" vermelho (como `GameScene.ts:2691`) e o pé raspando o chão (poeira). Durante a investida, deixar rastro também nos inimigos.   Dono sugerido: mecanica

### C9 — A aranha pendurada cai junto com o "!" e a defesa não segura
- Lente: P2   Camada MDA: dinâmica
- Gravidade: S3   Alcance: Caverna das Teias (cave, nest, webbridge, darkcave, cocoons, queen) e fases do editor com aranha no teto   Custo estimado: P
- Evidência:
  - `GameScene.ts:2683-2691`: no mesmo quadro em que o jogador passa por baixo (`|dx| < 110`), ela muda para `drop` e mostra o "!".
  - Com `HANG_FEET = 236` (`GameScene.ts:156`), a queda até a cabeça da caveira (cerca de 136 px, com 120 px/s iniciais e gravidade de 1500) leva uns 350 ms.
  - `GameScene.ts:2694-2697`: "a defesa não segura ataque de cima". Isso não é ensinado em lugar nenhum. O robô cauteloso tem 0 mortes mas só 2% de progresso em `cave` e `nest` (`robos/rel_cauteloso.json`, lv 1 e 3), então ainda não testou isso.
- Por quê: o aviso chega tarde, e a regra da defesa muda em silêncio.
- Proposta: um estado `warn` de 300 ms antes de cair (fio tremendo, "!" e uma sombra no chão embaixo dela), e só depois `drop`. Também aceitar o contra (`parries`) contra a queda.   Dono sugerido: dinamica

### C10 — O golpe na elite não interrompe o golpe dela, e na troca de golpes o jogador sempre perde
- Lente: Habilidade vs. Sorte (armadura das elites)   Camada MDA: mecânica
- Gravidade: S3   Alcance: capitão goblin, tubarão couraçado, minotauro de obsidiana, crocodilo, tartaruga couraçada, inimigos com asas de combo e Novo Jogo+ (todos com `armor`)   Custo estimado: P
- Evidência:
  - `GameScene.ts:1995-2013`: o golpe na elite só tira uma camada e empurra (`knockback(dir, 420)`).
  - `Fighter.knockback` (`Fighter.ts:306-318`) não toca a animação de dano e não para o golpe se `state === 'attack'`. A elite continua o golpe dela.
  - Em `resolveMelee` (`GameScene.ts:1116-1147`), um inimigo comum morre antes de golpear quando os dois acertam no mesmo quadro. A elite sobrevive e mata o jogador no mesmo quadro.
  - Não há marca de quantas camadas faltam além do tremor e da cor (`GameScene.ts:2008-2012`).
- Por quê: o jogador não tem como saber que a elite tem "superarmadura" durante o golpe. Parece injusto.
- Proposta: um golpe na elite durante o preparo (antes de `melee.from`) cancela o golpe dela (`state = 'idle'`, `cooldown 0.4`). E desenhar trincas no acessório ou capacete por camada perdida.   Dono sugerido: mecanica

### C11 — O retorno do contra usa o som de menu, e a câmera lenta só vale para a física
- Lente: Game Feel / Juice   Camada MDA: estética
- Gravidade: S4   Alcance: todas as fases e o Versus   Custo estimado: P
- Evidência:
  - `GameScene.ts:1169`: `sfx('select')`, o mesmo som de selecionar no menu (também em `GameScene.ts:1766` e `GameScene.ts:1933`). Na lista de sons (`settings.ts:207`) não existe um som de contra.
  - `GameScene.ts:1173-1174`: `physics.world.timeScale = 2.5` por 90 ms. As animações, o `attackT` (`Fighter.ts:408`) e os tweens seguem em velocidade normal, então a "parada" fica sem sincronia com o desenho.
- Por quê: o momento de maior habilidade do P2 merece um som próprio e uma parada de verdade. Acertar o contra precisa soar diferente de apertar um botão no menu.
- Proposta: um `sfx('parry')` (metálico e agudo, com eco curto) e uma parada de golpe de 70 ms que pause também `anims` e `tweens` (`this.anims.pauseAll()` e `tweens.pauseAll()`).   Dono sugerido: estetica

### C12 — O contra ignora a direção e o tamanho da caixa (diverge do GDD "só a frente")
- Lente: P2 (meia-lua só na frente)   Camada MDA: mecânica
- Gravidade: S4   Alcance: todas as fases   Custo estimado: P
- Evidência:
  - `Fighter.ts:301`: `parries(_fromX)` nunca lê `_fromX`, então o contra funciona de costas.
  - `GameScene.ts:1125-1126`: a caixa do contra é a do golpe com mais 60 px de cada lado ("vale mesmo se o golpe ia passar raspando").
  - Já a defesa comum só segura pela frente (`Fighter.ts:275-280`).
- Por quê: não é injusto para o jogador, mas quebra a regra que o GDD ensina e dá contras "de graça" contra golpes que nem iam acertar, o que baixa a estética Desafio.
- Proposta: decisão de GDD para o coordenador. Ou exigir `sign(fromX - x) === facing` no contra, ou registrar no GDD §4 que o contra vale em qualquer direção. E baixar a folga de 60 para 30 px.   Dono sugerido: mecanica

---

## O que está bom (não estragar)

1. **A janela do contra está no lugar certo.** São 170 ms medidos (`sensacao.json: contra_janela_ms`), dentro da meta de 150 a 200 ms, com o bônus do Reflexo de Osso (`Fighter.ts:64`). O acerto tem bastante retorno: meia-lua dourada, "CONTRA!", faíscas, vibração e a quebra da defesa de quem atacou (`GameScene.ts:1150-1175`). O jogador entende que acertou.
2. **Inimigos comuns não causam dano por contato.** Só a caixa ativa do golpe mata (`resolveMelee`). Nos chefes, a caixa de contato é 70% × 75% da caixa de dano, "mais justo" (`boss.ts:347-351`). Manter assim.
3. **A invencibilidade depois de renascer funciona e se vê.** São 1200 ms (`INVULN_TIME`) mais 1 s de graça contra água, lava e queda (`Fighter.ts:889-890`, `GameScene.ts:1991`), e o corpo pisca (`Fighter.ts:615`). Todos os mecanismos checam `p.invulnerable` (`sea.ts:377-385`, `field.ts:173-323`).
4. **O inimigo enterrado se anuncia bem.** O monte de areia ou moita treme enquanto ele está escondido (`ai.ts:44-56`). O minotauro, com 428 ms de preparo, é o exemplo de golpe legível a seguir.
5. **A meia-lua de defesa é clara.** Ela aparece só na frente e vira junto com o corpo (`Fighter.ts:593-604`). A quebra mostra os pedaços voando e "QUEBROU!" (`GameScene.ts:1177-1206`). E o golpe agachado só é segurado pela defesa agachada (`Fighter.ts:275-279`), o que cria uma leitura alto/baixo interessante.
