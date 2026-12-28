# Achados — qa-combate (rodada 4)

Lentes: Habilidade vs. Sorte (Schell), pilar P2 "Ler e reagir", Game Feel (Swink).
Fontes: `validacao/qualidade/rodada-4/` (coleta do commit 0091dcb: `sensacao.json`, `capturas/telas/`, `fases/`) comparada
com a rodada 3. Li também o código atual da árvore de trabalho, que já tem o coop v1.2 e a arte da rodada 3. Todas as
linhas citadas abaixo são desse código.

**O que já mudou e não entra aqui:**
- A investida do troll baixou para `chargeH: 160` (`coopboss.ts:60`), com o teste de folga do pulo duplo (`coopbalance.test.ts`, `chargeSlack`). Isso fecha o CH3-04 do ponto de vista do combate.
- A etiqueta e o anel P1/P2 agora são em pixel (`Fighter.ts:1004-1021`). Não mudam caixa de golpe nem tempo.
- O aparar do troll com toques metralhados foi corrigido no R3-03 (`coop.ts:698-704`, `PARRY_GAP = 18`, `:271`). Está aprovado.

**O que não mudou.** A lógica de combate em `Fighter.ts`, `ai.ts` e `GameScene.ts` é a mesma da rodada 3. O diff da
árvore em `Fighter.ts` só mexe em poeira e marcadores. Por isso os itens do backlog (C4, C6, C7, C8, C10, C12, C15–C18)
continuam abertos. Conferi cada um no código atual e atualizei as linhas.
- `sensacao.json` igual nas duas rodadas: `contra_janela_ms: 170`, `golpe_ate_acertar: 8 quadros / 0,128 s`.
- A única diferença é o pulo duplo, que foi de 117 para 119 px.

**Limite da evidência.** Os robôs da rodada 4 ainda estavam rodando na hora da coleta. `robos/rel_*.json` tem só as primeiras
18–19 fases e não usei esses arquivos como medida. Uma nota, só como pista: nas mesmas 19 fases, o cauteloso, que agora defende e tenta o
contra (R3-11, `scripts/bots/bot.cjs:113-140`), morreu por `hit` 14 vezes, contra 10 na rodada 3. Ele aperta ATAQUE às
cegas depois de 320 ms de defesa (`bot.cjs:132-134`). Isso combina com C7: o jogo não diz quando o toque foi cedo.

---

### C4 (sem mudança) — Goblin-tocha e panda acertam atrás de si sem nada desenhado ali; no coop isso pune quem bate nas costas
- Lente: P2 (hitbox x desenho)   Camada MDA: mecânica
- Gravidade: S2   Alcance: goblin-tocha e variantes (70 lugares em `level.ts`), panda (5) e coop 1-1 (`torchgob_miner`). A fase `darkmine` da coleta tem `torchgob`, `torchgob_blue`, `torchgob_miner` e `torchgob_chief` (`fases/dossie/darkmine.md`, cenários 0–4)   Custo estimado: P
- Evidência:
  - `Fighter.ts:294-307`: `activeHitBox` usa `m.back` inteiro em **todos** os quadros ativos.
  - `characters.ts:225`: goblin-tocha com `from: 2, to: 5, back: 62`. A chama passa atrás só no quadro 2.
  - `characters.ts:329`: panda com `from: 4, to: 10, back: 64`. O nunchaku cobre atrás só no quadro 4.
  - `variants.ts:512`: as elites escalam o `back`. O `torchgob_chief`, último cenário de `darkmine`, chega a ~84 px atrás.
  - Sem mudança na árvore de trabalho. A sobreposição quadro a quadro está no achado da rodada 3.
- Por quê: é dano por trás sem desenho e sem aviso. Fere o P2 e a regra do coop "bater nas costas é o certo" (`docs/coop/MECANICAS.md`).
- Proposta: em `activeHitBox`, para `!isPlayer`, usar `m.back` só em `frame === m.from` e `Math.min(m.back, 16)` nos outros quadros. Outra opção é um campo `backTo` em `MeleeDef` (`torchgob: 2`, `panda: 4`). As formas do jogador e o Versus ficam como estão.   Dono sugerido: mecanica

### C20 (novo) — Coop: bater no troll num ritmo de ~3 toques/s apara a maior parte das pancadas sem ler o aviso
- Lente: Habilidade vs. Sorte / P2   Camada MDA: mecânica
- Gravidade: S3   Alcance: chefe do coop (as 3 partes), local e online, nas 3 dificuldades   Custo estimado: P
- Evidência:
  - `coop.ts:700-703`: depois do R3-03, um toque abre a janela se o anterior foi há mais de `PARRY_GAP = 18` passos (`:271`). Ninguém pune um toque que não aparou.
  - `coop.ts:739`: apara se `attackAgo <= PARRY[diff]` (10 / 14 / 8 passos, `:269`).
  - Quem toca a cada 19 passos (3,2 toques/s, o ritmo de quem está batendo) fica com a janela aberta 11/19 = **58%** do tempo no Padrão, 15/19 = **79%** no Fácil e 9/19 = **47%** no Difícil, sem olhar o troll.
  - O tanque ainda tem motivo para bater nesse ritmo. Cada golpe dá `threat += 3` (`coop.ts:697`) e prende a atenção do troll, defendido ou não.
  - O equilíbrio foi calibrado com quem tenta aparar 30% das vezes, com erro de tempo (`coopbalance.ts`, `AVERAGE.parryTry: 0.3, timing: 6`). O ritmo de toques fica fora do modelo.
  - É o mesmo furo do C17 da história, agora no coop, onde o contra é o centro da luta (`GDD-COOP.md:49`).
- Por quê: o R3-03 fechou o "metralhar", mas bater num ritmo constante, que é o gesto natural do tanque, ainda apara mais de metade das pancadas por acaso. A habilidade de ler os 600 ms de aviso vale menos do que o ritmo do dedo.
- Proposta: a mesma regra do C17, contada em passos e entrando no hash.
  - Quando a janela de um toque fecha sem aparar (`attackAgo` passa de `PARRY[diff]`), guardar `parryLock[p] = 24` passos.
  - Enquanto `parryLock > 0`, um toque novo não zera `attackAgo`.
  - `parryLock` entra na cópia (`:340`) e em `coopValues` (`:376`).
  - Teste: toques a cada 19 passos durante 600 passos aparam ≤ 35% das pancadas. Um toque isolado 5 passos antes do impacto continua aparando.
  - Rodar de novo `coopbalance.test.ts`. Se o Padrão sair da faixa 3–5,2, anotar e não recalibrar.   Dono sugerido: mecanica

### C16 (sem mudança) — O preparo de 300 ms congela o inimigo num quadro igual ao de parado
- Lente: P2 (aviso por pose) / Game Feel   Camada MDA: estética
- Gravidade: S3   Alcance: inimigos corpo a corpo com `melee.from/fps < 0,3 s` (porco, goblin, goblin-tocha, lagarto, panda e outros), em todos os mundos e no coop   Custo estimado: P
- Evidência:
  - `Fighter.ts:877-881`: o preparo pausa a animação no quadro 0 (`this.sprite.anims.pause()`). Esse quadro é praticamente o `*_idle` nas folhas de goblin, goblin-tocha, lagarto e porco (rodada 3).
  - O único aviso visual é o brilho de 60 ms no começo (`Fighter.ts:858-870`). Depois dele, o inimigo parece só parado por 240 ms.
  - `WARN_TINT = 0xfff1a8` (`Fighter.ts:30`) é quase o mesmo branco do clarão de dano da elite (`GameScene.ts:2401`, `0xffffff`).
- Por quê: o P2 pede aviso por pose, brilho e som. Hoje o tempo existe, mas o desenho mostra "parado → acerto".
- Proposta (a mesma da rodada 3):
  - Segurar o quadro `max(0, m.from − 1)`, a antecipação, e acertar `attackT` para o aviso continuar em 300 ms.
  - Pulsar o brilho 3 vezes em laranja claro (`0xffb347`).
  - O teste de `enemyWindup` segue valendo.   Dono sugerido: mecanica

### C17 (sem mudança) — Bater num ritmo constante abre o contra sozinho; com o Reflexo de Osso, quase sempre
- Lente: Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases da história e o Versus (golpes e tiros)   Custo estimado: P
- Evidência:
  - `Fighter.ts:331-334`: um toque abre a janela se o anterior foi há mais de 300 ms. Nada pune o toque que não aparou.
  - `Fighter.ts:337-339`: a janela é `PARRY_MS (170, :49) + parryBonus`. O Reflexo de Osso dá 110 (`GameScene.ts:1930`).
  - Um toque a cada 310 ms deixa a janela aberta 55% do tempo, ou 90% com o Reflexo.
- Por quê: o contra é a habilidade máxima do P2, e o aprimoramento de combate mais caro do Empório vira automático.
- Proposta: travar 400 ms quando a janela fecha sem contra (`parryLockUntil`). Teste em `Fighter`. É a mesma regra do C20, para os dois modos ensinarem igual.   Dono sugerido: mecanica

### C7 (revisto: mais lugares) — O jogo ensina a fazer o contra segurando a defesa, e isso nunca funciona
- Lente: Habilidade vs. Sorte (aprender o padrão)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: tutorial, placas, dicas, Como Jogar, menu, falas e Empório   Custo estimado: P
- Evidência:
  - `Fighter.ts:338`: `parries()` devolve `false` com `intent.guard` apertado.
  - Os textos continuam juntando defesa e contra, ou dizendo "bem na hora", quando a janela é de até 170 ms **antes** do golpe:
    - `validacao/qualidade/rodada-4/capturas/telas/howto_paisagem.jpg`: "DEFESA: SEGURE O BOTÃO. ATACAR BEM NA HORA DO GOLPE: CONTRA!" (`HowToScene.ts:322`).
    - Placa do tutorial (`level.ts:3194`) e a de `level.ts:404`.
    - Dica (`data/tips.ts:16`) e menu (`MenuScene.ts:370`).
    - Fala (`data/lore.ts:1541`): "Segura DEFESA para bloquear. E se apertares ATACAR bem na hora...". A frase sugere apertar os dois juntos.
    - Empório (`upgrades.ts:54`).
  - O toque cedo demais e o toque descartado pelo filtro (`Fighter.ts:333`, `-9999`) não dão retorno nenhum.
- Por quê: a regra real (soltar a defesa e atacar um pouco antes) não está escrita em lugar nenhum, e o erro não aparece. Sem retorno, o jogador acha que o contra é sorte.
- Proposta:
  - Trocar os 7 textos para "Solte a DEFESA e ATAQUE logo ANTES do golpe: CONTRA!" (o roteiro edita `src/i18n`).
  - Ao ser atingido, ou ter a defesa quebrada, com um toque de ATAQUE nos 400 ms anteriores, mostrar `popText` cinza: "CEDO!", "SOLTE A DEFESA!" ou "DEVAGAR!".   Dono sugerido: dinamica

### C10 (sem mudança) — Bater na elite durante o preparo não interrompe o golpe dela
- Lente: Habilidade vs. Sorte (armadura das elites)   Camada MDA: mecânica
- Gravidade: S3   Alcance: elites com `hp` (`GameScene.ts:4410`), dungeons e Novo Jogo+ (`GameScene.ts:4738`, `armor += min(2, ngPlus())`). Na coleta: `torchgob_chief` (`darkmine` c4) e os reis das fases `goblinking`/`lizardking`/`gnollking`   Custo estimado: P
- Evidência:
  - `GameScene.ts:2388-2410`: o golpe na elite tira uma camada e chama `knockback(dir, 420)` (`:2400`).
  - `Fighter.ts:342-348`: `knockback` não mexe em `state === 'attack'`. Durante os 300 ms de preparo (`attackT < 0`), o golpe dela sai do mesmo jeito.
- Por quê: acertar primeiro durante o aviso é o gesto certo e é punido. É uma superarmadura que não se vê.
- Proposta: no ramo da armadura, se `victim.state === 'attack' && victim.attackFrame() < victim.def.melee.from`, cortar o golpe (`state = 'idle'`, `cooldown = 0,5`, tocar `idle`). Mostrar "INTERROMPEU!" uma vez por elite.   Dono sugerido: mecanica

### C15 (sem mudança) — Coop: o inimigo troca de alvo a cada quadro entre os dois jogadores
- Lente: P2 (ler quem vai levar o golpe)   Camada MDA: mecânica
- Gravidade: S3   Alcance: fases do coop com inimigos comuns (`coopLevels.ts`)   Custo estimado: P
- Evidência:
  - `GameScene.ts:1116-1118`: no coop, `foeTarget` = `nearestPlayer(f)` a cada leitura. A IA também é criada com `nearestPlayer` (`:2896`).
  - `GameScene.ts:3070-3076`: o alvo é o mais perto só por `|x|`, sem margem e sem tempo mínimo.
  - `ai.ts:97`: `faceTarget = t.x`, e o corpo vira a cada quadro (`Fighter.ts:480`).
  - `ai.ts:105-110`: a defesa da IA reage ao golpe de quem for o alvo naquele quadro.
  - O anel novo dos jogadores (`ring_p1/p2`) mostra quem é quem, mas não mostra quem o inimigo está mirando.
- Por quê: com um jogador de cada lado, a posição da dupla, ninguém consegue ler quem vai levar o golpe.
- Proposta: histerese em `foeTarget`. Trocar de alvo só se o outro estiver ≥ 60 px mais perto **e** já tiverem passado 600 ms da última troca, e nunca durante `state === 'attack'`. Teste em `coopscene.test.ts`.   Dono sugerido: mecanica

### C6 (sem mudança) — Defender andando vira a meia-lua para o lado errado
- Lente: P2 (meia-lua de defesa)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todo combate corpo a corpo da história e do coop   Custo estimado: P
- Evidência: `Fighter.ts:480`: o jogador andando olha para onde anda (`it.move === 0 || (near && !this.isPlayer)`). `blocksFrom` (`Fighter.ts:311-316`) só segura o que vem da frente. Recuar defendendo deixa as costas para o golpe.
- Por quê: recuar com a defesa erguida é o gesto básico de "ler e reagir", e aqui ele pune.
- Proposta: `it.move === 0 || (near && (!this.isPlayer || it.guard))`.   Dono sugerido: mecanica

### C18 (sem mudança) — Acertar o contra e ter a defesa quebrada usam o mesmo amarelo; história e coop dão nomes e sons diferentes ao mesmo gesto
- Lente: Game Feel / clareza de sinal   Camada MDA: estética
- Gravidade: S4   Alcance: todas as fases, o Versus e o coop   Custo estimado: P
- Evidência:
  - "CONTRA!" (`GameScene.ts:1547`) e "QUEBROU!" na vítima jogador (`:1581`) usam o mesmo `#ffe066`.
  - O contra da história toca `sfx('select')`, o som de menu (`:1546`).
  - No coop, o mesmo gesto se chama "APAROU!" (`coopscene.ts:963`) e o som `parry` é mapeado para `clack` (`coopscene.ts:97`), o mesmo da defesa (`:98`).
- Por quê: "eu acertei" e "me pegaram" ficam parecidos. A dupla que vem da história não reconhece o gesto.
- Proposta: "QUEBROU!" em vermelho (`#ff6a5a`) quando a vítima é jogador; um `sfx('parry')` metálico próprio, nos dois modos, com o nome "CONTRA!".   Dono sugerido: estetica

### C12 (sem mudança) — O contra vale para golpe vindo de trás e tem 60 px de folga
- Lente: P2 (meia-lua só na frente)   Camada MDA: mecânica
- Gravidade: S4   Alcance: todas as fases   Custo estimado: P
- Evidência: `parries(_fromX)` ignora a direção (`Fighter.ts:337`). A caixa do contra tem +60 px de cada lado (`GameScene.ts:1502`).
- Por quê: diverge do GDD ("meia-lua, só a frente") e dá contra em golpes que nem iam acertar.
- Proposta: decisão do coordenador. Ou exigir a frente, ou escrever no GDD que o contra vale para qualquer lado. Nos dois casos, folga de 30 px.   Dono sugerido: mecanica

### C8 (sem mudança) — A investida inimiga começa sem aviso
- Lente: P2   Camada MDA: mecânica
- Gravidade: S4   Alcance: variantes com `ability: 'charge'` (`shark_hammer`, `minotaur_lava`, `bee_ember` e outras). `emberclouds` está na coleta   Custo estimado: P
- Evidência: `ai.ts:140-145` liga `sprint` sem pausa (pique de 384 px/s em `sensacao.json`). O dano vem do golpe no fim, que já tem os 300 ms de preparo. A diferença é o troll do coop, que tem `chargeWarn` de 45 f com aviso que pisca (`coopboss.ts:56`, `:563-575`).
- Por quê: a corrida em si chega sem pose nem som, enquanto o troll mostra que o mesmo aviso cabe no jogo.
- Proposta: 250 ms parado, com poeira nos pés e o brilho de aviso, antes de `sprint`.   Dono sugerido: mecanica

---

## Ordem sugerida para o melhorador de mecânica
1. **C20 e C17 juntos.** É a mesma regra nos dois modos: travar depois de um toque que não aparou. A do coop é contada em passos e entra no hash.
2. **C4.** Uma linha em `activeHitBox`.
3. **C16 e C10.** Os dois ficam em `startAttack` e no estado do preparo.
4. **C6 e C15.** Depois vem o C7, que depende do C17: o texto "DEVAGAR!" só faz sentido com o filtro novo.

## O que está bom (não estragar)

1. **O R3-03 fechou o "metralhar" no coop sem mexer no resto.** `PARRY_GAP` e `lastEdge` estão no estado e no hash (`coop.ts:698-704`, `:340`, `:376`), e `PARRY` e `STUN` não mudaram. O C20 só acrescenta uma trava depois do toque perdido. Não mexer nos números.
2. **A investida do troll em 160 está bem justificada.** O teste mede a folga do pulo duplo com a física do jogo (`coopbalance.test.ts`, `chargeSlack`). Toques rápidos agora passam e o Padrão fica em 3,2–3,4 tentativas. A investida acerta só da testa ao centro, em 6 quadros (`chargeHazardF`). Não voltar a 170.
3. **O preparo de 300 ms continua certo no tempo** (`Fighter.ts:33`, `enemyWindup`). As formas do jogador ficam de fora. O C16 muda só o quadro parado.
4. **O retorno do contra acertado é rico.** Meia-lua dourada, faíscas, vibração, câmera lenta de 90 ms, defesa de quem atacou quebrada e tiro devolvido (`GameScene.ts:1533-1553`). Mudar só a cor e o som (C18).
5. **A defesa contra golpe curto é justa e isolada.** `guardBreakRange` e `guardStunMs` estão em `GameScene.ts:1513-1517` e no topo do arquivo, e o Versus tem números próprios.
