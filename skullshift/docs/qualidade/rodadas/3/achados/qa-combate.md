# Achados — qa-combate (rodada 3)

Lentes: Habilidade vs. Sorte (Schell), pilar P2 "Ler e reagir", Game Feel (Swink).
Fontes: `validacao/qualidade/rodada-3/` (coleta do commit 7212a3c: robos/rel_*.json, sensacao.json,
capturas/telas), as folhas de sprite em `public/assets/chars/` e o código atual (working tree, depois de
34ff4c9 e 40ddceb). Todas as linhas abaixo foram conferidas no código atual.

**O que a rodada 2 fechou e não volta aqui:** C1 (raio de quebra `guardBreakRange`, `GameScene.ts:38`, e
600 ms de tontura, `:43`), C2 (preparo de 300 ms, `enemyWindup`, `Fighter.ts:31` e `:875-879`) e C9 (aranha
pendurada com `warn` e contra, `GameScene.ts:3080-3105`). Do backlog (C4–C8, C10–C12), conferi um por um.
Continuam abertos C4, C6, C7, C8, C10, C11 e C12. O C5 sai da lista: sobrepus a caixa de golpe aos quadros
ativos e o desenho cobre a caixa em todos eles (o rastro do panda dura até o quadro 10, o leque do lagarto
até o 6).

**Limite da evidência.** Os robôs não defendem nem fazem contra. As 348 mortes `hit` (agressivo 96, cauteloso
154, explorador 98) medem o combate de quem só anda e bate. As fases "limpe a área" (`clearToAdvance`) lideram
as mortes `hit`: magma 12, wingcastle 12, wingguard 11, cloudcastle 11 e lizardvillage 10, somando os três
perfis. Defesa e contra foram avaliados pelo código.

---

### C14 (novo) — Coop: apertar ATAQUE sem parar apara toda pancada do Troll do Vau
- Lente: Habilidade vs. Sorte / P2   Camada MDA: mecânica
- Gravidade: S2   Alcance: chefe do coop (as 3 partes), local e online, nas 3 dificuldades   Custo estimado: P
- Evidência:
  - `src/game/coop.ts:693`: `attackAgo` volta a 0 em **qualquer** toque novo de ATAQUE. Não há filtro de toques repetidos.
  - `src/game/coop.ts:727-733`: aparar vale para `attackAgo <= PARRY[diff]`, que é 10 f no Padrão, 14 no Fácil e 8 no Difícil (`:267`).
  - Quem aperta a cada 6 f (10 toques/s, o normal de quem martela o botão) está **sempre** dentro da janela. A pancada (`coopboss.ts:391-404`) é aparada em 100% das vezes, e cada uma deixa o troll 2 s tonto com dano ×2 nas costas.
  - O tanque já tem motivo para bater sem parar na frente do troll: cada golpe soma `T += 3` de atenção, defendido ou não (`docs/coop/MECANICAS.md:375`). Ou seja, o gesto que a luta pede para segurar o troll é o mesmo que apara de graça.
  - O modo história tem esse filtro: toques a menos de 300 ms um do outro não abrem a janela (`Fighter.ts:330-331`).
  - O equilíbrio foi calibrado com erro humano no tempo (`coopbalance.ts:51`, `AVERAGE.timing: 6`, `parryTry: 0.3`). A faixa de 3 a 5,2 tentativas no Padrão (`MECANICAS.md:470`) não vale para quem martela.
- Por quê: o GDD-COOP põe o contra no centro da luta ("um prende a atenção (contra-golpe), o outro bate nas costas", `GDD-COOP.md:49`). Se apertar sem parar dá o mesmo resultado, a habilidade some e a luta fica fácil demais. Fere o P2 e o Desafio (GDD §6, item 1).
- Proposta: guardar em `BossCoopState` o último toque de cada jogador (`lastEdge: [n, n]`). Em `coop.ts:693`, um toque só zera `attackAgo` se o anterior foi há mais de 18 f (300 ms, o mesmo filtro da história). Se não, `attackAgo = SAT`. Pôr `lastEdge` na cópia (`:335`) e no hash (`:371`), porque o online é lockstep. Teste em `coop.test.ts`: toques a cada 6 f não aparam, e um toque isolado 5 f antes do impacto apara. Rodar de novo `coopbalance.test.ts`.   Dono sugerido: mecanica

### C16 (novo) — O preparo de 300 ms congela o inimigo num quadro igual ao de parado
- Lente: P2 (aviso por pose) / Game Feel   Camada MDA: estética
- Gravidade: S3   Alcance: todos os inimigos corpo a corpo com `melee.from/fps < 0,3 s` (porco, ladrão, goblin, lagarto, goblin-tocha, cobra, tubarão-pirata, morcego, diabrete, gnomo, troll, panda, aranha, abelha, urso, tartaruga e as variantes deles), em todos os mundos e no coop   Custo estimado: P
- Evidência:
  - `Fighter.ts:874-879`: o preparo pausa a animação no **quadro 0** (`this.sprite.anims.pause()`) por `extra` segundos. No goblin são 175 ms, no porco 229 ms e no goblin-tocha 175 ms.
  - Comparei as folhas de sprite. O quadro 0 de `goblin_attack.png`, `torchgob_attack.png`, `lizard_attack.png` e `pig_attack.png` é praticamente o quadro 0 de `*_idle.png`. A pose que avisa (lança puxada, crista abrindo) só aparece no quadro 1, cerca de 60 ms antes do acerto. Os 4 quadros do porco são quase iguais entre si.
  - O único sinal visual do preparo é o brilho de 60 ms no começo (`Fighter.ts:856-866`). Depois dele vêm 240 ms em que o inimigo parece só parado, porque a animação de respirar para.
  - O brilho de aviso (`WARN_TINT = 0xfff1a8`, `Fighter.ts:28`) e o clarão de dano da elite (`0xffffff`, `GameScene.ts:2375`) são dois brancos quase iguais quando o `tintFill` pinta o corpo todo (o resto do C13 da rodada 2).
- Por quê: o P2 pede aviso por pose, brilho e som antes do dano. Hoje o tempo de reação existe, mas o desenho não mostra o golpe vindo. Quem olha o inimigo, e não ouve o som, vê "parado → acerto".
- Proposta: em `startAttack`, segurar a pose de antecipação em vez do quadro 0:
  - `const hold = Math.max(0, m.from - 1)`;
  - pôr a animação nesse quadro e pausar;
  - `attackT = hold / fps − extra′`, com `extra′ = 0,3 − (m.from − hold)/fps`, para o tempo do aviso ao acerto continuar em 300 ms (o teste de `enemyWindup` segue valendo).
  - Durante o preparo, repetir o brilho a cada 100 ms, o que dá 3 pulsos. Usar um laranja claro (`0xffb347`), longe do branco do dano.
  - Formas do jogador sem mudança (`isPlayer`).   Dono sugerido: mecanica

### C4 (revisto) — Goblin-tocha e panda acertam atrás de si sem nada desenhado ali; no coop isso pune quem bate nas costas
- Lente: P2 (hitbox x desenho)   Camada MDA: mecânica
- Gravidade: S2 (subiu de S3)   Alcance: goblin-tocha e variantes (70 lugares em `level.ts`: `torchgob` 29, `torchgob_miner` 17, `torchgob_blue` 14, `torchgob_chief` 10), panda (5), coop 1-1 (`torchgob_miner`, `coopLevels.ts:64`)   Custo estimado: P
- Evidência:
  - **Revisão do achado da rodada 2.** Sobrepus a caixa de `activeHitBox` (`Fighter.ts:292-306`) aos quadros ativos. No **goblin** (quadros 2-4), o golpe é um giro de lança com rastro dos dois lados, e no **lagarto** (2-6) o leque da crista é redondo. Nos dois, o `back` de 70 e 64 px está desenhado e é justo.
  - Isso não vale para o **goblin-tocha** (`characters.ts:225`, `back: 62`). A chama passa atrás só no quadro 2. Nos quadros 3 a 5, que são 188 dos 250 ms ativos, só há fogo na frente.
  - No **panda** (`characters.ts:329`, `back: 64`), o nunchaku cobre atrás só no quadro 4. Nos quadros 5 a 10 (333 ms), o rastro fica todo na frente.
  - As elites escalam o `back` (`variants.ts:512`): o Chefe Goblin (×1,35) chega a 84 px atrás.
  - A direção fica travada durante o golpe e o preparo agora dura 300 ms (`Fighter.ts:474`, C2). Pular por cima no aviso é a esquiva natural, e quem pula cai dentro da parte de trás.
  - **Coop:** "Bater nas costas é o certo; não pode ser punido" (`docs/coop/MECANICAS.md:451`). Contra inimigos comuns, quem bate nas costas fica a 30–60 px atrás e cai na caixa de trás.
- Por quê: é dano por trás sem desenho e sem aviso. Fere o P2 e, no coop, a regra de dupla do próprio GDD-COOP.
- Proposta: em `activeHitBox`, para `!isPlayer`, só usar `m.back` no primeiro quadro ativo (`frame === m.from`). Nos outros, usar `Math.min(m.back, 16)`. O goblin e o lagarto continuam justos, porque os quadros deles cobrem atrás no começo do golpe. Se preferir manter os dois iguais, pôr um campo opcional `backTo` em `MeleeDef` (`torchgob: 2`, `panda: 4`). As formas do jogador e o Versus ficam como estão.   Dono sugerido: mecanica

### C17 (novo) — Bater num ritmo constante abre o contra sozinho; com o Reflexo de Osso, quase sempre
- Lente: Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases da história e o Versus, contra golpes corpo a corpo e tiros (o contra devolve o tiro, `GameScene.ts:2314-2323`)   Custo estimado: P
- Evidência:
  - `Fighter.ts:330-331`: um toque abre a janela se o anterior foi há mais de 300 ms. `Fighter.ts:667`: qualquer toque conta, até no meio do próprio golpe.
  - `Fighter.ts:337`: a janela é `PARRY_MS + parryBonus`. O Reflexo de Osso dá `parryBonus = 110` (`GameScene.ts:1904`), o que leva a janela a 280 ms.
  - Quem bate em ritmo, um toque a cada 310 ms, fica com a janela aberta 170/310 = **55%** do tempo sem olhar o inimigo. Com o Reflexo, são 280/310 = **90%**. Quem martela mais rápido que 300 ms tem 0%. O resultado depende do ritmo do dedo, não da leitura do golpe.
- Por quê: o contra é a habilidade máxima do P2. Se ele sai de graça para quem bate no ritmo, a Lente da Habilidade vs. Sorte tomba para a sorte. E o melhor aprimoramento de combate do Empório (`upgrades.ts:50-55`, 35 de ouro) vira automático.
- Proposta: punir o toque que não aparou.
  - Quando a janela fecha sem contra, não aceitar outra durante 400 ms (`parryLockUntil = attackPressAt + PARRY_MS + parryBonus + 400`).
  - Assim, quem bate em ritmo fica no máximo com 170/570 = 30% (Reflexo: 280/680 = 41%), e quem espera o aviso continua com 100%.
  - O filtro de 300 ms pode cair para 200 ms (C7).
  - Teste em `Fighter`: toques a cada 310 ms não aparam um golpe que chega 400 ms depois do 1º toque.   Dono sugerido: mecanica

### C7 (revisto) — O jogo ensina a fazer o contra segurando a defesa, e isso nunca funciona
- Lente: Habilidade vs. Sorte (aprender o padrão, Koster)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as fases (tutorial, placas, dicas e Como Jogar)   Custo estimado: P
- Evidência:
  - `Fighter.ts:336`: `parries()` devolve `false` se `this.intent.guard` estiver apertado. Quem segura DEFENDER e aperta ATAQUE nunca faz o contra.
  - Mesmo assim, a tela Como Jogar põe as duas coisas juntas: "DEFESA: SEGURE O BOTÃO. ATACAR BEM NA HORA DO GOLPE: CONTRA!" (`validacao/qualidade/rodada-3/capturas/telas/howto_paisagem.jpg`). A placa de `level.ts:3097` diz o mesmo, e a de `level.ts:313` diz "ATAQUE na hora do golpe". A janela, na verdade, é de **até 170 ms antes** do acerto. A dica em `data/tips.ts:16` também fala em "bem na hora".
  - O toque descartado pelo filtro (`Fighter.ts:331`, `-9999`) e o toque cedo demais não dão nenhum retorno.
- Por quê: a regra real (soltar a defesa e atacar um pouco antes) não é ensinada em lugar nenhum, e o erro não aparece. Sem esse retorno, o jogador não aprende o padrão e acha que o contra é sorte.
- Proposta:
  - Trocar os textos para "Solte a DEFESA e ATAQUE logo ANTES do golpe: CONTRA!" (`level.ts:313` e `:3097`, `tips.ts:16`, Como Jogar, 11 idiomas).
  - Quando o jogador for atingido ou tiver a defesa quebrada tendo tocado ATAQUE nos 400 ms anteriores, mostrar `popText` cinza: "CEDO!" (tocou fora da janela), "SOLTE A DEFESA!" (estava segurando) ou "DEVAGAR!" (o filtro descartou o toque).   Dono sugerido: dinamica

### C15 (novo) — Coop: o inimigo troca de alvo a cada quadro entre os dois jogadores e vira o golpe para quem estiver um pixel mais perto
- Lente: P2 (ler quem vai levar o golpe)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases do coop com inimigos (`coopLevels.ts`: 11 lugares nas fases 1-1 a 3-x)   Custo estimado: P
- Evidência:
  - `GameScene.ts:1091-1092`: no coop, o alvo é `nearestPlayer(f)` a cada leitura da IA.
  - `GameScene.ts:3044-3050`: é o mais perto só por `|x|`, sem margem nenhuma e sem tempo mínimo com o mesmo alvo.
  - `ai.ts:96`: `faceTarget` segue o alvo e o corpo vira a cada quadro (`Fighter.ts:478`, `near && !isPlayer`).
  - Com um jogador de cada lado a distâncias parecidas, que é a posição da dupla ("um na frente, o outro nas costas"), o inimigo treme de um lado para o outro. O golpe sai para o lado em que ele estava no quadro do `startAttack`.
  - O `guardT` da IA também reage ao golpe de quem for o alvo naquele quadro (`ai.ts:105-110`). Com a troca constante, ele defende do lado errado.
- Por quê: nenhum dos dois consegue ler quem vai levar o golpe. A frente e as costas, que o coop usa como regra, deixam de existir contra inimigos comuns.
- Proposta: em `foeTarget` (coop), guardar o alvo atual. Trocar só se o outro estiver pelo menos 60 px mais perto **e** se já tiverem passado 600 ms da última troca. Nunca trocar durante o golpe (`state === 'attack'`). Teste em `coopscene.test.ts`: com jogadores a 80 e 82 px, o alvo não muda em 60 quadros.   Dono sugerido: mecanica

### C10 (sem mudança, mais grave com o preparo) — Bater na elite durante o preparo não interrompe o golpe dela
- Lente: Habilidade vs. Sorte (armadura das elites)   Camada MDA: mecânica
- Gravidade: S3   Alcance: as elites com `hp` (`variants.ts:145-187`, por exemplo Capitão Goblin, Chefe Goblin, Lagarto-Crocodilo, Abelha da Tempestade e Gnoll Brutamontes), mais todas as fases das dungeons e do Novo Jogo+, onde todo inimigo ganha armadura (`GameScene.ts:4700-4706`)   Custo estimado: P
- Evidência:
  - `GameScene.ts:2364-2382`: o golpe na elite tira uma camada e chama `knockback(dir, 420)`.
  - `Fighter.ts:340-346`: `knockback` não mexe em `state === 'attack'`. Com o preparo novo (`attackT < 0`, `Fighter.ts:876-878`), a elite fica 300 ms parada, avisando, e o jogador que acerta nesse tempo não ganha nada: o golpe dela sai do mesmo jeito.
  - O empurrão de cerca de 67 px (420 px/s × 0,16 s) não basta para tirar o jogador da caixa. O Capitão Goblin, por exemplo, alcança 146 px na frente (`variants.ts:512`, ×1,3).
  - As fases com mais mortes `hit` dos robôs são as das elites: wingguard tem 7 `wing_elite` e 11 mortes `hit`, wingcastle tem 12 (`robos/rel_*.json`).
- Por quê: acertar primeiro durante o aviso é o gesto certo e é punido. É uma superarmadura que não se vê.
- Proposta: no ramo da armadura de `killFighter`, se `victim.state === 'attack' && victim.attackFrame() < victim.def.melee.from`, interromper o golpe (`victim.state = 'idle'`, `victim.cooldown = 0.5`, `sprite.play(idle)`, o que também tira a pausa). Mostrar o `popText` "INTERROMPEU!" uma vez por elite. Golpe já ativo não é cortado.   Dono sugerido: mecanica

### C6 (sem mudança) — Defender andando vira a meia-lua para o lado errado
- Lente: P2 (meia-lua de defesa)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todo combate corpo a corpo da história e do coop   Custo estimado: P
- Evidência:
  - `Fighter.ts:478`: o jogador andando olha para onde anda (`it.move === 0 || (near && !this.isPlayer)`).
  - `blocksFrom` (`Fighter.ts:309-314`) só segura o que vem da frente. Recuar defendendo, a `GUARD_WALK_SPEED = 110` (`config.ts:17`, `Fighter.ts:582`), deixa as costas para o golpe.
- Por quê: recuar com a defesa erguida é o gesto básico de "ler e reagir", e aqui ele pune.
- Proposta: em `Fighter.ts:478`, usar `it.move === 0 || (near && (!this.isPlayer || it.guard))`.   Dono sugerido: mecanica

### C18 (novo, inclui o C11) — Acertar o contra e ter a defesa quebrada usam o mesmo amarelo, e o contra soa como botão de menu
- Lente: Game Feel / clareza de sinal   Camada MDA: estética
- Gravidade: S4   Alcance: todas as fases, o Versus e o coop   Custo estimado: P
- Evidência:
  - Contra: "CONTRA!" em `#ffe066` (`GameScene.ts:1521`).
  - Defesa do jogador quebrada pela IA: "QUEBROU!" também em `#ffe066`, com o mesmo tremor de tela (`GameScene.ts:1530`, `:1555`).
  - Depois de um contra, os dois textos aparecem juntos e na mesma cor (`:1483-1484`): o "CONTRA!" sobre o jogador e o "QUEBROU!" sobre o inimigo.
  - Som: na história o contra toca `sfx('select')`, o de menu (`GameScene.ts:1520`). No coop, o mesmo gesto se chama "APAROU!" e toca `clack` (`coopscene.ts:824-826`, `GameScene.ts:905`).
- Por quê: o jogador precisa saber na hora se acertou ou errou. Com a mesma cor e o mesmo tremor, "eu acertei" e "me pegaram" ficam parecidos.
- Proposta:
  - "QUEBROU!" na vítima jogador em vermelho (`#ff6a5a`). No inimigo, continua amarelo.
  - Um `sfx('parry')` próprio (metálico e agudo) na história e no coop, com o mesmo nome "CONTRA!" nos dois modos.   Dono sugerido: estetica

### C12 (sem mudança) — O contra vale para golpe vindo de trás e tem 60 px de folga
- Lente: P2 (meia-lua só na frente)   Camada MDA: mecânica
- Gravidade: S4   Alcance: todas as fases   Custo estimado: P
- Evidência: `parries(_fromX)` não usa a direção (`Fighter.ts:335-338`). A caixa do contra é a do golpe com mais 60 px de cada lado (`GameScene.ts:1476`).
- Por quê: diverge do GDD ("meia-lua, só a frente") e dá contra contra golpes que nem iam acertar.
- Proposta: decisão do coordenador. Ou exigir `Math.sign(fromX − x) === facing`, ou escrever no GDD que o contra vale para qualquer lado. Nos dois casos, folga de 30 px.   Dono sugerido: mecanica

### C8 (rebaixado) — A investida inimiga começa sem aviso
- Lente: P2   Camada MDA: mecânica
- Gravidade: S4 (era S3)   Alcance: variantes com `ability: 'charge'` (`shark_hammer`, `minotaur_lava`, `bee_ember` e outras; `bee_ember` aparece em emberbees ×7 e cloudcastle ×3)   Custo estimado: P
- Evidência: `ai.ts:140-145` liga `sprint` sem pausa. A investida não tem caixa de dano própria. O dano vem do golpe no fim, que agora tem o preparo de 300 ms (C2). Sobra só a falta de aviso da corrida em si (×1,6, `sensacao.json: pique` 384 px/s).
- Por quê: a ameaça fica menor do que na rodada 2, mas ainda chega sem pose nem som.
- Proposta: 250 ms parado com poeira nos pés e o mesmo brilho de aviso antes de `sprint`.   Dono sugerido: mecanica

### C19 (novo) — O MECANICAS do coop promete corações e invencibilidade depois do dano que não existem
- Lente: P2 (invencibilidade depois do dano)   Camada MDA: dinâmica (documento)
- Gravidade: S4   Alcance: coop (documentação e expectativas de teste)   Custo estimado: P
- Evidência:
  - `docs/coop/MECANICAS.md:484`: "3 corações cada (Fácil 4), mesmo `INVULN_TIME`".
  - `MECANICAS.md:203`: "1 de vida-coração".
  - No código, um golpe derruba: `hitPlayer` chama `killFighter` (`GameScene.ts:957`). Não há corações em `Fighter.ts` nem em `Hud.ts`, e a invencibilidade só existe ao renascer, reanimar ou passar a forma (`coop.ts:233-245`).
  - O GDD-COOP fala só em vidas da dupla (`GDD-COOP.md:46`), e a tela Como Jogar diz "UM GOLPE MATA".
- Por quê: o testador e o melhorador do coop calibram contra uma regra que não existe.
- Proposta: corrigir o `MECANICAS.md:203` e `:484` para "um golpe derruba (vira balão); invencibilidade de 90 f ao reanimar". Não mudar o jogo.   Dono sugerido: dinamica

---

## Ordem sugerida para o melhorador de mecânica
C14, que é pequeno e isolado em `coop.ts`. Depois C16 e C10 juntos, os dois em `startAttack` e no estado do
preparo. Em seguida C4 (uma linha em `activeHitBox`) e C17 com C6 (os dois em `Fighter.ts`, no lado do
jogador). O C15 fica em `GameScene.foeTarget`. O C7 depende do C17: o texto "DEVAGAR!" só faz sentido com o
filtro novo.

## O que está bom (não estragar)

1. **O preparo de 300 ms da rodada 2 está certo no tempo.** `enemyWindup` (`Fighter.ts:31-34`) não mexe nas formas do jogador, deixa o minotauro igual e põe um som mais agudo ao soltar (`Fighter.ts:452-459`). Quem reage a 230 ms ainda tem 70 ms de janela do contra. O C16 muda só **qual quadro** fica parado, não o tempo.
2. **A defesa contra golpe curto ficou justa.** `guardBreakRange` e `guardStunMs` (`GameScene.ts:38-45`) estão isolados e testáveis. O Versus continua com 58 px e 950 ms.
3. **O desenho do golpe cobre a caixa de golpe na maioria dos inimigos.** O giro do goblin, o leque do lagarto e o rastro do panda vão até o último quadro ativo. Não encurtar a caixa no tempo (o C5 saiu): só o `back` do goblin-tocha e do panda está errado.
4. **O retorno do contra acertado é rico.** Meia-lua dourada, faíscas, vibração, câmera lenta e defesa de quem atacou quebrada (`GameScene.ts:1508-1526`). O contra também devolve tiros e vale contra a aranha que cai (`GameScene.ts:3097-3101`). Mudar só a cor e o som (C18).
5. **No coop, o troll já faz o que o P2 pede.** Pancada com 600 ms de aviso laranja, investida que só acerta quem está à frente do centro, pedras com sombra de 830 ms e nenhum fogo amigo (`coopboss.ts:46-67`, `:330-337`). O C14 só fecha o atalho de apertar sem parar e não mexe nesses números.
