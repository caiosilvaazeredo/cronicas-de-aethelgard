# Achados — qa-combate (rodada 5)

Lentes: Habilidade vs. Sorte (Schell), pilar P2 "Ler e reagir", Game Feel (Swink).
Fontes: `validacao/qualidade/rodada-5/` (coleta do commit 13c8d8c: `sensacao.json`, `capturas/telas/`, `fases/`), comparada
com `rodada-4/` e `rodada-4-depois-v2/`. Li também o código desse commit. As linhas citadas são dele.

**O que mudou desde a R4 e sai da lista:**
- **C4 fechado na história.** R4-10 pôs o `tightBack`. Com ele, o inimigo só alcança atrás inteiro no 1º quadro ativo e fica com 16 px nos outros (`Fighter.ts:311-313`). A regra liga em `mode === 'story'` (`GameScene.ts:873`, `:4533`). O resto que fica no coop está no C4b, abaixo.
- **C20 fechado no coop.** `PARRY_LOCK = 24` passos trava o toque seguinte quando a janela fecha sem aparar (`coop.ts:283`, `:727-737`). A trava entra na cópia e no hash (`:355`, `:392`).

**O que não mudou.** O resto da lógica de combate da história é o mesmo da R4: preparo, contra, defesa, armadura e IA. `Fighter.ts`
só ganhou o R4-10, a picareta (R4-11) e os marcadores. `ai.ts` não mudou. `sensacao.json` dá `contra_janela_ms: 170` e
`golpe_ate_acertar` igual nas duas rodadas. A única mudança é o pulo duplo, que foi de 119 para 117 px, dentro do ruído.

**Limite da evidência.** Os robôs da R5 ainda rodam. `robos/rel_*.json` tem 13 fases e não usei esses arquivos como medida.
O voo e a música são novos nesta rodada. Avaliei os dois pelo código (`src/game/shmup.ts`, `src/game/flight/`, `score.ts`, `music.ts`)
e pelas capturas `fases/capturas/{plane,stormflight,emberclouds}/`.

---

### C17 (sem mudança, agora fura a coerência) — Na história, bater num ritmo constante ainda abre o contra sozinho; o coop já trava
- Lente: Habilidade vs. Sorte   Camada MDA: mecânica
- Gravidade: S3   Alcance: todas as fases da história e o Versus (golpes e tiros)   Custo estimado: P
- Evidência:
  - `Fighter.ts:345-348`: um toque abre a janela se o anterior foi há mais de 300 ms. Nada pune o toque que não aparou.
  - `Fighter.ts:350-353`: a janela é `PARRY_MS (170, :49) + parryBonus`.
  - Um toque a cada 310 ms deixa a janela aberta 55% do tempo, ou 90% com o Reflexo de Osso.
  - O coop resolveu o mesmo furo com `PARRY_LOCK` (`coop.ts:727-737`). Agora os dois modos ensinam regras diferentes para o mesmo gesto.
- Por quê: o contra é a habilidade máxima do P2, e na história ele ainda é ganho pelo ritmo do dedo. A dupla que aprende no coop que "toque errado custa" chega na história e vê o contrário.
- Proposta: espelhar o coop em tempo real. Guardar `parryLockUntil = now + 400` quando a janela fecha sem contra. Enquanto ela vale, `pressAttack` não abre a janela. Teste em `Fighter`: toques a cada 310 ms aparam ≤ 35%; um toque isolado 100 ms antes continua aparando.   Dono sugerido: mecanica

### C10 (revisto: pior do que parecia) — Bater na elite não corta o golpe dela, e o clarão do acerto apaga o único aviso visual
- Lente: Habilidade vs. Sorte (armadura das elites) / P2   Camada MDA: mecânica
- Gravidade: S3   Alcance: elites com armadura, dungeons e Novo Jogo+. Na coleta: `torchgob_chief` (`fases/dossie/darkmine.md`, c4) e os reis de `goblinking`, `lizardking` e `gnollking`   Custo estimado: P
- Evidência:
  - `GameScene.ts:2470`: o golpe na elite chama `knockback(dir, 420)`. `Fighter.ts:356-360` não mexe em `state === 'attack'`, e `knockT` não impede começar um golpe (`Fighter.ts:521-522`).
  - **Novo:** `GameScene.ts:2471` e `:2476` pintam a elite com `setTintFill` (branco ou vermelho) por 90 ms. O aviso do preparo só acende se não houver clarão: `Fighter.ts:890` (`if (!s.tintFill)`). Quando a elite começa o golpe logo depois de levar um, os 60 ms de brilho somem e o aviso fica só no som.
- Por quê: o gesto certo (acertar primeiro) é punido duas vezes. O golpe sai igual, e sai sem aviso visual.
- Proposta:
  - No ramo da armadura, se `victim.state === 'attack' && victim.attackFrame() < victim.def.melee.from`, cortar o golpe (`state = 'idle'`, `cooldown = 0.5`). Mostrar "INTERROMPEU!" uma vez por elite.
  - Em `startAttack`, guardar o brilho de aviso para depois do clarão: `delayedCall(restante do clarão, aplicar WARN_TINT)`, em vez de pular.   Dono sugerido: mecanica

### C16 (sem mudança) — O preparo de 300 ms congela o inimigo num quadro igual ao de parado
- Lente: P2 (aviso por pose) / Game Feel   Camada MDA: estética
- Gravidade: S3   Alcance: inimigos corpo a corpo com `melee.from/fps < 0,3 s`, em todos os mundos e no coop   Custo estimado: P
- Evidência:
  - `Fighter.ts:908-912`: a animação pausa no quadro 0, que é praticamente o `*_idle` (rodada 3).
  - O único aviso visual é o brilho de 60 ms (`Fighter.ts:886-899`). `WARN_TINT = 0xfff1a8` (`:30`) é quase o branco do clarão de dano da elite (`GameScene.ts:2471`).
  - O voo novo já faz melhor: o atirador cora **e** incha 14% durante o aviso (`flight/waves.ts:216-224`).
- Por quê: o tempo de aviso existe, mas o desenho mostra "parado → acerto".
- Proposta: segurar o quadro `max(0, m.from − 1)` e acertar `attackT` para manter os 300 ms. Pulsar o brilho 3 vezes em laranja (`0xffb347`) ou inchar 8%, como no voo. O teste de `enemyWindup` segue valendo.   Dono sugerido: mecanica

### C7 (sem mudança) — O jogo ensina o contra segurando a defesa, e isso nunca funciona
- Lente: Habilidade vs. Sorte (aprender o padrão)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: tutorial, placas, dicas, Como Jogar, menu, falas e Empório   Custo estimado: P
- Evidência:
  - `validacao/qualidade/rodada-5/capturas/telas/howto_paisagem.jpg`: a tela continua dizendo "DEFESA: SEGURE O BOTÃO. ATACAR BEM NA HORA DO GOLPE: CONTRA!".
  - `Fighter.ts:351`: `parries()` devolve `false` com `intent.guard`. A janela é **antes** do golpe, e não "na hora".
  - O toque cedo e o toque descartado (`Fighter.ts:346`, `-9999`) seguem sem retorno nenhum.
  - Os outros 6 textos da R4 seguem iguais (placas, dica, menu, fala, Empório).
- Por quê: a regra real (soltar a defesa e atacar um pouco antes) não está escrita em lugar nenhum, e o erro não aparece.
- Proposta: a mesma da R4. Trocar os textos para "Solte a DEFESA e ATAQUE logo ANTES do golpe: CONTRA!". Mostrar "CEDO!" ou "SOLTE A DEFESA!" em cinza quando o jogador é atingido depois de um toque nos 400 ms anteriores. Fazer depois do C17.   Dono sugerido: dinamica

### C15 (sem mudança) — Coop: o inimigo troca de alvo a cada quadro entre os dois jogadores
- Lente: P2 (ler quem vai levar o golpe)   Camada MDA: mecânica
- Gravidade: S3   Alcance: fases do coop com inimigos comuns   Custo estimado: P
- Evidência: `GameScene.ts:1145` e `:2967` mandam o alvo para `nearestPlayer(f)` a cada leitura. `GameScene.ts:3141-3147` escolhe só por `|x|`, sem margem e sem tempo mínimo. O coop v1.2 não mexeu nisso.
- Por quê: com um jogador de cada lado, que é a posição da dupla, ninguém consegue ler quem vai levar o golpe.
- Proposta: histerese. Trocar de alvo só se o outro estiver ≥ 60 px mais perto e já tiverem passado 600 ms. Nunca trocar durante `state === 'attack'`.   Dono sugerido: mecanica

### C6 (sem mudança) — Defender andando vira a meia-lua para o lado errado
- Lente: P2 (meia-lua de defesa)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todo o combate corpo a corpo da história e do coop   Custo estimado: P
- Evidência: `Fighter.ts:493`: o jogador andando olha para onde anda. `blocksFrom` (`Fighter.ts:323-328`) só segura o que vem da frente. Quem recua defendendo fica de costas para o golpe.
- Por quê: recuar de defesa erguida é o gesto básico de "ler e reagir", e aqui ele pune.
- Proposta: `it.move === 0 || (near && (!this.isPlayer || it.guard))`.   Dono sugerido: mecanica

### C21 (novo) — Música: o tampo do violão na camada tensa cai na mesma faixa do som de aviso do golpe inimigo
- Lente: P2 (aviso por som)   Camada MDA: estética
- Gravidade: S4   Alcance: todas as lutas de rei e as fugas (camada `tense`, `GameScene.ts:1256`), e as seções com `golpe` escrito nos temas (`src/game/themes/*.ts`)   Custo estimado: P
- Evidência:
  - Aviso do golpe inimigo, `Fighter.ts:887` com `settings.ts:279-282`: `sfx('attack', 0.7)` dá ruído de 80 ms e um quadrado de ~154 a 77 Hz.
  - O tampo da música, `music.ts:70-85`: triângulo de 135 a 72 Hz em 160 ms. Na camada tensa ele toca nos tempos 0, 3 e 6 de todo compasso (`score.ts:379-381`), e mais onde o tema escreve `X` (`score.ts:408-411`).
  - Na luta contra o rei, a música bate um baque grave a cada 3 colcheias. O único aviso sonoro do golpe também é um baque grave e curto.
- Por quê: o P2 pede aviso por pose, brilho **e** som. Em plena luta de rei, o som do preparo se mistura à percussão da trilha. Isso ainda precisa de confirmação de ouvido (qa-audio).
- Proposta: tirar o aviso da faixa da percussão. Por exemplo, tocar `sfx('attack', 1.3)` com um `tone('triangle', 660, 990, 0.06)` por cima, só nos inimigos. Ou abaixar o `golpe` da trilha em 6 dB nos 300 ms de qualquer preparo na tela.   Dono sugerido: estetica

### C18 (revisto: mais lugares) — O bipe de menu ('select') agora significa 5 coisas, entre elas o contra e o tiro inimigo
- Lente: Game Feel / clareza de sinal   Camada MDA: estética
- Gravidade: S4   Alcance: todas as fases, o Versus, o coop e os 5 voos   Custo estimado: P
- Evidência:
  - `settings.ts:302-303`: `select` é um bipe quadrado de 880 Hz e 50 ms, o som do menu.
  - Ele toca no contra acertado (`GameScene.ts:1577`).
  - Ele toca em cada tiro inimigo do voo (`shmup.ts:323`: `sfx('select', 0.55)`).
  - Ele toca no "!" do mergulho (`flight/waves.ts:245`: `sfx('select', 1.6)`).
  - Ele toca em cada queda da formação (`flight/waves.ts:261`).
  - "CONTRA!" (`GameScene.ts:1578`) e "QUEBROU!" (`:1612`) seguem no mesmo `#ffe066`. No coop o gesto se chama "APAROU!" (`coopscene.ts:1018`), e `parry` e `guard` tocam o mesmo `clack` (`coopscene.ts:97-98`).
- Por quê: "acertei o contra", "vem tiro" e "vem mergulho" soam como "mudei de menu". No voo, o aviso do mergulho e o tiro diferem só na altura do mesmo bipe.
- Proposta:
  - Um `sfx('parry')` metálico próprio, nos dois modos, com o nome "CONTRA!".
  - Um `sfx('warn')` (o mesmo do bote do chefe, `boss` agudo) para o "!" do mergulho.
  - Um estalo curto e grave próprio para o tiro inimigo.
  - "QUEBROU!" em vermelho (`#ff6a5a`) quando a vítima é jogador.   Dono sugerido: estetica

### C4b (resto do C4) — No coop, o goblin-tocha ainda acerta atrás em todos os quadros
- Lente: P2 (hitbox x desenho)   Camada MDA: mecânica
- Gravidade: S4   Alcance: coop 1-1 (`coopLevels.ts:67`, `torchgob_miner`)   Custo estimado: P
- Evidência: `tightBack = this.mode === 'story'` (`GameScene.ts:873`, `:4533`). No coop, `activeHitBox` usa o `m.back` inteiro (`Fighter.ts:312`), e o goblin-tocha tem `back: 62` nos quadros 2 a 5.
- Por quê: é o modo em que "bater nas costas é o certo" (`docs/coop/MECANICAS.md`), e quem faz isso leva o golpe. A exclusão foi de propósito, por causa do hash do lockstep.
- Proposta: para o dono do coop (v1.3). Ligar `tightBack` no coop junto com uma versão nova do protocolo, e rodar `coop.test.ts` e `coopscene.test.ts`.   Dono sugerido: mecanica

### C12 (sem mudança) — O contra vale para golpe vindo de trás e tem 60 px de folga
- Lente: P2 (meia-lua só na frente)   Camada MDA: mecânica
- Gravidade: S4   Alcance: todas as fases   Custo estimado: P
- Evidência: `parries(_fromX)` ignora a direção (`Fighter.ts:350`). A caixa do contra tem +60 px de cada lado (`GameScene.ts:1533`).
- Por quê: diverge do GDD ("meia-lua, só a frente") e dá contra em golpes que nem iam acertar.
- Proposta: decisão do coordenador. Ou exigir a frente, ou escrever no GDD que o contra vale para os dois lados. Nos dois casos, folga de 30 px.   Dono sugerido: mecanica

### C8 (sem mudança) — A investida inimiga começa sem aviso
- Lente: P2   Camada MDA: mecânica
- Gravidade: S4   Alcance: variantes com `ability: 'charge'`. `emberclouds` está na coleta   Custo estimado: P
- Evidência: `ai.ts:140-145` liga `sprint` sem pausa. Já o bote do chefe do voo novo tem 450 ms de aviso, com faixa, "!", recuo, vermelho e som (`flight/boss.ts:473-497`).
- Por quê: o próprio jogo já mostra, no voo e no troll do coop, que esse aviso cabe. Na história, a corrida chega sem pose nem som.
- Proposta: 250 ms parado antes de `sprint`, com poeira nos pés e o brilho de aviso.   Dono sugerido: mecanica

---

## Ordem sugerida para o melhorador de mecânica
1. **C17**: o coop já tem a regra. É a mesma ideia em ms, no `Fighter`.
2. **C10**: as duas partes ficam no ramo da armadura e em `startAttack`.
3. **C16**, depois **C6** e **C15**.
4. **C7** depois do C17, para o texto "CEDO!" sair junto com o filtro novo.
5. **C21 e C18** juntos, para o dono de estética (com o qa-audio ouvindo).

## O que está bom (não estragar)

1. **O R4-10 está no lugar certo.** O `tightBack` é desligado por padrão, liga só nos inimigos da história e tem teste (`hitbox.test.ts`). As formas do jogador e o Versus não mudam (`Fighter.ts:312`).
2. **O C20 do coop foi feito do jeito certo.** A trava conta em passos e entra no hash (`coop.ts:283`, `:355`, `:392`), sem mexer em `PARRY` nem `PARRY_GAP`. É o modelo para o C17.
3. **O voo novo é o combate mais legível do jogo.**
   - Nenhum aviso de chefe dura menos de 450 ms, em parte ou dificuldade nenhuma (`flight/beeboss.ts:13`, `:32-34`, com teste).
   - Atirador sem aviso não atira (`flight/waves.ts:207-210`).
   - Quem ainda não entrou na tela não acerta (`waves.ts:189`, `OFF`).
   - A área de acerto do jogador é só o miolo do cavaleiro, raio 16 (`shmup.ts:404`). O toque do chefe vale 60% do desenho (`flight/boss.ts:42-44`, `touchR`).
   - No céu de brasa, todo tiro inimigo vira o tiro frio, para contrastar com o laranja (`shmup.ts`, `enemyShot`). Dá para ver nas capturas `plane/c3.jpg` e `stormflight/c4.jpg`.
4. **A invencibilidade do voo é clara e justa.** São 2 s no começo, 1,2 s depois do escudo e 2,2 s ao voltar, sempre com a montaria piscando (`shmup.ts:101`, `:409`, `:435`, `:255`). O escudo avisa a volta com "ESCUDO!" e o grito avisa com "GRITO PRONTO!" (`shmup.ts:389-397`).
5. **O retorno do contra acertado segue rico.** Meia-lua dourada, faíscas, vibração e câmera lenta de 90 ms (`GameScene.ts:1570-1582`). Mudar só a cor e o som (C18).
