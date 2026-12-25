# Achados — qa-combate (rodada 2)

Lentes: Habilidade vs. Sorte (Schell), pilar P2 "Ler e reagir", Game Feel (Swink).
Fontes: `validacao/qualidade/rodada-2/` (sensacao.json, robos/rel_*.json, fases/dossie) e `src/`.
Os tempos vêm de `src/game/characters.ts`: tempo até o golpe acertar = `melee.from / attack.fps`; tempo
ativo = `(to − from + 1) / fps`. Referência: o tempo de reação visual de uma pessoa fica entre 200 e 250 ms.

**O que mudou desde a rodada 1.** O C3 foi corrigido (R1-02). O golpe inimigo agora tem som grave e um brilho
de 60 ms no início (`src/game/Fighter.ts:830-844`). C1, C2 e C4 a C12 continuam no código sem mudança:
`POINT_BLANK = 58` (`GameScene.ts:175`), atordoamento de 950 ms (`GameScene.ts:1189`), quadros e `back` iguais
em `characters.ts`, filtro de 300 ms (`Fighter.ts:319`), `parries(_fromX)` (`Fighter.ts:323`) e
`sfx('select')` no contra (`GameScene.ts:1180`). Os IDs da rodada 1 foram mantidos. Os achados novos começam em C13.

**Limite da evidência.** Os robôs desta rodada só chegaram a 2 fases (`shore` e `cave`), mas agora gravam a
causa e o lugar das mortes. Em `shore`, quase todas as mortes são por água (13 de 14). Em `cave`, 5 das 6
mortes são `hit`, e 4 delas caem nas faixas de x onde ficam as aranhas penduradas (ver C9).

**Correção da rodada 1.** O cálculo de "cerca de 40%" do C1 estava errado. Os números certos estão abaixo.

---

### C1 — A defesa contra os inimigos de golpe curto sempre quebra, e as elites deles são mais fáceis de bloquear que os comuns (reavaliado)
- Lente: Habilidade vs. Sorte / P2   Camada MDA: mecânica
- Gravidade: S2   Alcance: goblin-tocha (27 lugares em `level.ts`), morcego (23), lagarto (22), abelha (19) e porco (3), dos mundos 1 a 9, mais o Versus contra a CPU   Custo estimado: P
- Evidência:
  - `GameScene.ts:1147-1151`: uma defesa a até `POINT_BLANK = 58` px (`GameScene.ts:175`) vira `guardBreak`.
  - `ai.ts:146-149`: a IA só golpeia a até `reach × 0.85`. Isso dá goblin-tocha 56 px, abelha 49 px, porco 54 px e morcego 58 px, sempre dentro do raio de 58 px, então **a defesa contra eles nunca segura**. O lagarto golpeia a até 61 px e só é bloqueado na faixa de 58 a 61 px.
  - **Inversão de dificuldade.** A elite multiplica o alcance pela escala (`variants.ts:415`). Chefe Goblin (×1.35): 89 px, que vira 76 px na regra da IA. Abelha da Tempestade (×1.3): 75 px, ou 64 px. Javali (×1.15): 74 px, ou 63 px. Lagarto-Crocodilo (×1.3): 94 px, ou 80 px. Ou seja, a defesa **segura contra a elite e quebra contra o inimigo comum**.
  - **Atordoamento, com o cálculo certo.** O golpe sai em t = 0 e acerta em 125 ms (goblin-tocha). O jogador fica tonto até 125 + 950 = 1075 ms (`Fighter.ts:375`, `GameScene.ts:1189`). O próximo golpe sai em `fbetween(0.9, 1.5)` s (`ai.ts:151`) e acerta entre 1025 e 1625 ms.
    - Golpe ainda durante o atordoamento: 8% dos sorteios.
    - Golpe antes de o jogador ter 250 ms para reagir, ou seja, antes de 1325 ms: **50%**.
    - Defender de novo não adianta, porque quebra outra vez. Revidar (o golpe da caveira leva 111 ms) só ganha se o golpe inimigo sair depois de 1311 ms, o que dá cerca de 32%.
- Por quê: fere o P2 ("morrer é culpa do jogador"). O gesto certo, defender, é punido. E a inversão com as elites contradiz a curva do GDD, em que a elite é a ameaça maior.
- Proposta (números):
  1. Em `GameScene.ts:1148`, usar `const pb = a.isPlayer ? POINT_BLANK : Math.min(POINT_BLANK, a.def.melee!.reach * 0.5);`. Isso dá goblin-tocha 33, abelha 29, porco 32, morcego 34 e lagarto 36. O raio fica sempre abaixo da distância de golpe da IA, então só quebra quando o jogador entra no inimigo. O jogador contra a IA e o Versus continuam com 58.
  2. Atordoamento do jogador: `b.stun(b.isPlayer ? 600 : 950)`. Para sobrar pelo menos 250 ms entre o fim do atordoamento e o próximo golpe, o atordoamento tem de ser no máximo 0.9 s − 0.25 s = 650 ms. Com 600 ms, ainda sobram 300 ms.
  - Dono sugerido: mecanica

### C2 — Golpes inimigos acertam antes do tempo de reação, mesmo com o brilho novo (reavaliado)
- Lente: Game Feel / Habilidade vs. Sorte / P2   Camada MDA: mecânica
- Gravidade: S2   Alcance: todos os mundos (inimigos comuns e elites, que herdam os quadros, `variants.ts:394`)   Custo estimado: M
- Evidência:
  - O brilho e o som do R1-02 nascem no mesmo quadro em que o golpe começa (`Fighter.ts:830-844`). Ajudam a ver, mas não dão mais tempo: o dano chega no mesmo instante de antes.
  - O contra precisa do toque entre 170 ms antes do acerto e o próprio acerto (`Fighter.ts:325`, `PARRY_MS = 170`). Quem reage ao aviso em R ms só consegue o contra se o golpe acertar entre R e R + 170 ms depois do aviso. Com R = 230 ms, o golpe precisa levar de 230 a 400 ms. Abaixo de R, o contra só sai adivinhando.
  - Tempos atuais (`characters.ts`) e o preparo que falta para chegar a 300 ms:

    | Inimigo | Linha | Até acertar | Somar |
    |---|---|---|---|
    | porco | 408 | 71 ms | +229 ms |
    | ladrão | 354 | 111 ms | +189 ms |
    | goblin | 182 | 125 ms | +175 ms |
    | lagarto | 141 | 125 ms | +175 ms |
    | goblin-tocha | 225 | 125 ms | +175 ms |
    | cobra | 342 | 125 ms | +175 ms |
    | tubarão-pirata | 315 | 143 ms | +157 ms |
    | morcego, diabrete, gnomo, porco-cavaleiro | 211/258/395/421 | 188 ms | +112 ms |
    | troll | 369 | 200 ms | +100 ms |
    | panda | 329 | 222 ms | +78 ms |
    | aranha | 197 | 250 ms | +50 ms |
    | abelha | 239 | 278 ms | +22 ms |
    | urso, tartaruga | 289/383 | 286 ms | +14 ms |
    | minotauro (referência) | 274 | 429 ms | 0 |
  - Muitos desses personagens também são formas do jogador (goblin, lagarto, morcego, aranha), então os quadros não podem mudar em `characters.ts`.
- Por quê: com menos de 230 ms, defender e contra-atacar viram adivinhação, o que fere o P2 e a Lente da Habilidade vs. Sorte.
- Proposta: preparo mínimo de **300 ms só para `!isPlayer`**. Em `Fighter.startAttack` (`Fighter.ts:825`):
  - calcular `extra = Math.max(0, 0.3 − m.from / fps)`;
  - fazer `this.attackT = −extra`, já que `attackFrame()` arredonda para baixo e um quadro negativo não liga a caixa;
  - tocar a animação, fazer `sprite.anims.pause()` no quadro 0 e chamar `resume()` depois de `extra × 1000` ms;
  - deixar o brilho de 60 ms onde está (início do preparo) e repetir o som num tom mais agudo ao soltar.

  Assim o porco, o pior caso, passa de 71 para 300 ms, e o minotauro não muda.   Dono sugerido: mecanica

### C9 — A aranha pendurada é a maior causa de morte na Caverna (reavaliado, agora com dados dos robôs)
- Lente: P2   Camada MDA: dinâmica
- Gravidade: S2 (subiu de S3)   Alcance: Caverna Úmida e as outras fases com `hangers` (Caverna das Teias, ninho, ponte de teia, mina escura, casulos, rainha)   Custo estimado: P
- Evidência:
  - Robôs em `cave`: o explorador teve 3 mortes `hit`, nas faixas x 320–640, 2880–3200 e 3200–3520. O agressivo teve 1, na faixa 2880–3200 (`robos/rel_explorador.json`, `robos/rel_agressivo.json`).
  - Aranhas penduradas em `level.ts:348-357`, com telas de 1280 px e tile de 64 (`config.ts:4`): cenário 0 no tile 6 (x ≈ 416) e cenário 2 nos tiles 6 e 14 (x ≈ 2976 e 3488). As 4 mortes caem nessas faixas. Na mesma faixa também há uma aranha andando (x ≈ 3168) e um morcego (x ≈ 3424), então a ligação é forte mas não exclusiva.
  - `GameScene.ts:2705-2712`: o "!" e a queda começam no mesmo quadro em que o jogador fica a menos de 110 px de distância. A queda até a cabeça (cerca de 136 px, com 120 px/s iniciais e gravidade de 1500) leva cerca de 350 ms. Sair da caixa a 240 px/s (`sensacao.json: corrida`) leva uns 170 ms. Reação (230 ms) mais saída (170 ms) dá 400 ms, mais que 350 ms. Quem estava parado ou lento embaixo não tem saída.
  - `GameScene.ts:2714-2718`: "a defesa não segura ataque de cima", e isso não é ensinado em lugar nenhum. A introdução da fase só diz "Olhe para cima" (`level.ts:344`).
- Por quê: o aviso chega depois da decisão e a regra muda em silêncio. Fere o P2.
- Proposta: um estado `warn` de 350 ms antes de `drop`, com o fio tremendo, o "!" e uma sombra elíptica no chão embaixo dela. Isso dá 350 + 350 = 700 ms do aviso até o impacto. Também aceitar `parries()` contra a queda. Em `updateHangers`, antes de `killFighter`, se `p.parries(f.x)`, fazer `parryFx` e `guardBreak(f)`.   Dono sugerido: dinamica

### C4 — Inimigos acertam atrás de si: quem pula por cima morre pelas costas (sem mudança)
- Lente: P2 (hitbox x desenho)   Camada MDA: mecânica
- Gravidade: S3   Alcance: goblin (28), goblin-tocha (27), lagarto (22), panda e capitão goblin   Custo estimado: P
- Evidência:
  - `back` de goblin 70 (`characters.ts:182`), lagarto 64 (`:141`), goblin-tocha 62 (`:225`) e panda 64 (`:329`). Com a escala ×1.3 (`variants.ts:415`), o capitão goblin chega a 91 e o Lagarto-Crocodilo a 83.
  - A caixa vai de `x − facing·back` até `x + facing·reach` (`Fighter.ts:286-287`).
  - A direção não muda durante o golpe (`Fighter.ts:455`). Com o preparo de C2, quem pular por cima vai cair dentro dessa parte de trás com mais frequência.
- Por quê: é acerto por trás sem nada desenhado ali. Fere o P2.
- Proposta: em `activeHitBox` (`Fighter.ts:287`), usar `const back = this.isPlayer ? m.back : Math.min(m.back, 16)`.   Dono sugerido: mecanica

### C5 — Caixas de golpe inimigas continuam ativas depois de o desenho do golpe terminar (sem mudança)
- Lente: Game Feel (hitbox x desenho)   Camada MDA: mecânica
- Gravidade: S3   Alcance: panda, diabrete, lagarto, troll, tartaruga e goblin-tocha   Custo estimado: P
- Evidência: tempo ativo em `characters.ts`: panda 389 ms (quadros 4 a 10, l.329), diabrete 375 ms (3 a 8, l.258), lagarto 312 ms (2 a 6, l.141), troll 300 ms (l.369), tartaruga 286 ms (l.383) e goblin-tocha 250 ms (l.225). A caveira fica 167 ms ativa (l.116). A checagem roda em todo quadro ativo (`GameScene.ts:1126-1160`).
- Por quê: o jogador vê o golpe "acabar", entra e morre. É dano que não se lê.
- Proposta: para `!isPlayer`, em `activeHitBox` (`Fighter.ts:283`), usar `const to = this.isPlayer ? m.to : Math.min(m.to, m.from + 2)`, o que limita a 3 quadros (cerca de 190 ms a 16 fps).   Dono sugerido: mecanica

### C10 — O golpe na elite não interrompe o golpe dela, e na troca de golpes o jogador sempre perde (sem mudança)
- Lente: Habilidade vs. Sorte (armadura das elites)   Camada MDA: mecânica
- Gravidade: S3   Alcance: as 10 variantes com `hp` em `variants.ts:138-180` e o Novo Jogo+   Custo estimado: P
- Evidência:
  - `GameScene.ts:2015-2033`: o golpe na elite tira uma camada e chama `knockback(dir, 420)`.
  - `Fighter.ts:328-338`: `knockback` não cancela `state === 'attack'`, então a elite termina o golpe dela.
  - Com o C1 corrigido, a elite vai ser bloqueável, mas continua ganhando a troca de golpes.
- Por quê: é uma "superarmadura" invisível. Parece injusto.
- Proposta: em `killFighter`, no ramo da armadura, se `victim.state === 'attack'` e o quadro atual for menor que `melee.from`, fazer `victim.state = 'idle'` e `victim.cooldown = 0.4`. Isso fica mais fácil de acertar com o preparo de 300 ms de C2.   Dono sugerido: mecanica

### C13 (novo) — O aviso do golpe e o "levou dano" da elite são o mesmo clarão branco
- Lente: P2 / clareza de sinal   Camada MDA: estética
- Gravidade: S3   Alcance: todas as fases com elites (10 variantes) e, em menor grau, os itens que brilham   Custo estimado: P
- Evidência:
  - Aviso de golpe: `setTintFill(0xfff1a8)` (branco-amarelado) por 60 ms (`Fighter.ts:840-841`).
  - Elite atingida: `setTintFill(0xffffff)` por 90 ms (`GameScene.ts:2026-2031`).
  - O brilho do item também usa 0xfff1a8 (`GameScene.ts:1609`).
  - Logo depois de um golpe do jogador, a elite pisca branco por ter levado o golpe e pode piscar quase igual por estar começando o dela. Os dois sinais se confundem, um logo atrás do outro.
- Por quê: o P2 pede um aviso que não se confunda com outra coisa. "Vou te atacar" e "levei dano" precisam de cores diferentes.
- Proposta: trocar o aviso de golpe para vermelho-alaranjado, `setTintFill(0xff5c3a)` por 80 ms, a cor do "!" das ameaças em `GameScene.ts:2711`. Deixar o branco para o dano. Com o preparo de C2, repetir o clarão a cada 150 ms enquanto ele durar.   Dono sugerido: estetica

### C6 — Defender andando vira a meia-lua para o lado errado (sem mudança)
- Lente: P2 (meia-lua de defesa)   Camada MDA: mecânica
- Gravidade: S3   Alcance: todo combate corpo a corpo   Custo estimado: P
- Evidência: em `Fighter.ts:459-463`, o jogador andando olha para onde anda, e só parado encara o alvo. `blocksFrom` (`Fighter.ts:296-300`) passa a falhar contra o golpe que vem de frente. `GUARD_WALK_SPEED = 110` (`config.ts:17`) existe justamente para andar defendendo e hoje não faz sentido.
- Por quê: recuar defendendo é o gesto básico de "ler e reagir", e aqui ele pune.
- Proposta: em `Fighter.ts:460`, trocar a condição por `it.move === 0 || (near && (!this.isPlayer || it.guard))`.   Dono sugerido: mecanica

### C7 — Contra que falha não dá nenhum retorno, e a placa ensina a regra errada (sem mudança)
- Lente: Habilidade vs. Sorte (aprender o padrão, Koster)   Camada MDA: dinâmica
- Gravidade: S3   Alcance: todas as fases   Custo estimado: P
- Evidência:
  - `Fighter.ts:319`: um toque menos de 300 ms depois do anterior zera a janela (`−9999`) sem nenhum aviso.
  - A placa continua "ATAQUE na hora do golpe: CONTRA!" (`level.ts:312`, `dossie/shore.md`, cenário 2). Na verdade a janela é de **até 170 ms antes** do acerto.
- Por quê: sem retorno do erro, o jogador não consegue ajustar o tempo, e o contra parece sorte.
- Proposta:
  - baixar o filtro de 300 para 200 ms;
  - quando o jogador for atingido ou defender, e tiver tocado ATAQUE nos 400 ms anteriores fora da janela, mostrar `popText` cinza "CEDO!" ou "REPETIU!";
  - trocar a placa para "ATAQUE logo ANTES do golpe: CONTRA!".

  Dono sugerido: dinamica

### C8 — A investida dos inimigos começa sem aviso (sem mudança)
- Lente: P2   Camada MDA: mecânica
- Gravidade: S3   Alcance: as variantes com `ability: 'charge'` (minotauro de lava, javali e outras dos mundos 2 a 9)   Custo estimado: P
- Evidência: `ai.ts:140-145` liga `sprint` já com `attackDelay <= 0.3`, sem pausa. O pique é ×1.6 (`sensacao.json`: 240 → 384 px/s na caveira). No minotauro de lava, com `speedMul` 1.2, fica cerca de 384 px/s e cobre 460 px em 1.2 s. O rastro do pique só existe no jogador (`Fighter.ts`, bloco do pique com `isPlayer`).
- Por quê: é uma ameaça rápida sem nenhum dos três avisos do P2.
- Proposta: antes de investir, parar 300 ms com um "!" vermelho e poeira nos pés. Durante a investida, deixar rastro também nos inimigos.   Dono sugerido: mecanica

### C11 — O contra usa o som de menu, e a câmera lenta só vale para a física (sem mudança)
- Lente: Game Feel / Juice   Camada MDA: estética
- Gravidade: S4   Alcance: todas as fases e o Versus   Custo estimado: P
- Evidência: `GameScene.ts:1180` (e `:1785` e `:1953`) toca `sfx('select')`. `GameScene.ts:1184-1185` deixa `physics.world.timeScale = 2.5` por 90 ms, mas a animação e `attackT` (`Fighter.ts:441`) seguem em velocidade normal.
- Por quê: o momento de maior habilidade do P2 soa como um botão de menu.
- Proposta: criar `sfx('parry')` (metálico, agudo, com eco curto) e uma parada de golpe de 70 ms com `anims.pauseAll()` e `tweens.pauseAll()`.   Dono sugerido: estetica

### C12 — O contra ignora a direção e tem 60 px de folga (sem mudança, decisão de GDD)
- Lente: P2 (meia-lua só na frente)   Camada MDA: mecânica
- Gravidade: S4   Alcance: todas as fases   Custo estimado: P
- Evidência: `parries(_fromX)` nunca lê a direção (`Fighter.ts:323-326`). A caixa do contra é a do golpe com mais 60 px de cada lado (`GameScene.ts:1136`).
- Por quê: diverge do GDD ("só a frente") e dá contras contra golpes que nem iam acertar. Isso baixa o Desafio.
- Proposta: decisão do coordenador. Exigir `Math.sign(fromX − x) === facing` ou registrar no GDD que o contra vale em qualquer direção. Nos dois casos, baixar a folga para 30 px.   Dono sugerido: mecanica

---

## Ordem sugerida para o melhorador de mecânica
C1 e C2 juntos, depois C4 e C5, que são uma linha cada em `activeHitBox`. O C2 aumenta o efeito de C4 e C5,
porque com mais preparo o jogador vai mais vezes por cima e para perto. O C10 fica mais fácil com o C2 pronto.

## O que está bom (não estragar)

1. **O aviso do R1-02 funciona como sinal.** O som grave (`sfx('attack', 0.7)`) e o brilho estão em todo golpe de `!isPlayer`, e a cor anterior volta sem estragar o tom da morte (`Fighter.ts:836-847`). Mude a cor (C13) e o tempo (C2), mas mantenha o lugar no código.
2. **A janela do contra e o retorno do acerto.** São 170 ms medidos (`sensacao.json: contra_janela_ms`), com meia-lua dourada, "CONTRA!", faíscas, vibração e a defesa de quem atacou quebrada (`GameScene.ts:1167-1186`). O contra também rebate tiros (`GameScene.ts:1967`).
3. **Os inimigos comuns não causam dano por contato.** Só a caixa ativa do golpe mata (`resolveMelee`, `GameScene.ts:1125`). Manter assim.
4. **Os golpes do jogador e as formas não precisam mudar.** A caveira acerta em 111 ms e fica 167 ms ativa (`characters.ts:116`). Todas as propostas acima valem só para `!isPlayer` e deixam o Versus com as regras atuais.
5. **Os golpes lentos e legíveis são o modelo.** Minotauro (429 ms), urso (286 ms), tartaruga (286 ms) e abelha (278 ms) já estão perto da meta de C2, e a IA só ataca depois de um tempo de reação ao ver o jogador (`ai.ts:96-99`, 0.45 a 0.75 s).
