# Skullshift — Modo Coop "O Elo Partido": MECÂNICAS (v1)

Documento do `coop-mecanicas` (dezembro de 2026). Fecha os números que o `GDD-COOP.md` deixou como sugestão e
descreve as **regras puras** que o `coop-programador-jogo` implementa em `src/game/coop.ts` (com `coop.test.ts`).
Vale **só com `mode === 'coop'`**; história e versus não mudam.

## 0. Convenções (valem para tudo abaixo)

- **Unidade de tempo: quadro da simulação** (`STEP_MS = 1000/60`, `src/net/stepper.ts`). Todo timer é um inteiro
  de quadros (`f`) que só decresce dentro de `coopStep()`. Entre parênteses vai o equivalente em segundos.
  Nada de `Date.now()`, `scene.time.now`, `Math.random` ou `delta` variável dentro de `coop.ts`.
- **Distâncias em px do mundo** (cenário 1280×720, `TILE = 64`). Comparação de distância sempre ao quadrado
  (`dx*dx + dy*dy <= R*R`), em inteiros quando der, para não depender de arredondamento de `Math.sqrt`.
- **Ordem fixa**: tudo que percorre os dois jogadores itera `p = 0` e depois `p = 1`. Empate (os dois querem a
  mesma coisa no mesmo quadro) é decidido por regra escrita aqui, nunca por ordem de evento.
- **Sorteio**: só o `rng` do jogo (`src/net/rng.ts`), e o coop v1 não precisa de nenhum.
- `coop.ts` **não importa Phaser**: recebe um retrato dos jogadores (`CoopPlayerView`) e devolve o novo
  `CoopState` + uma lista de **eventos** (`CoopEvent[]`) que a `GameScene` traduz em sprite, som e fala.
- `hash.ts` inclui `hashCoop(state)` (todos os campos de `CoopState`, na ordem declarada).

Constantes de referência do jogo: `JUMP_V = 580`, `GRAVITY = 1500`, `DOUBLE_JUMP = 0.88`, `COYOTE_MS = 100`,
`INVULN_TIME = 1200 ms`, `RESPAWN_DELAY = 1200 ms`; Pico (base `goblin`) `speed 240`, lança curta;
Bolota (base `gnome`) `speed 235`, bolota em arco (`acorn`, `speed 560`, `arc.vy -190`, `g 520`).

## 1. Tipos (contrato mínimo; o `coop-arquiteto` pode mover para `coop.types.ts`)

```ts
export type Pi = 0 | 1;
export type Difficulty = 'easy' | 'normal' | 'hard';

/** Retrato do jogador que a cena entrega por quadro (só números, nada de Phaser). */
export interface CoopPlayerView {
  x: number; feet: number; vy: number;   // posição dos pés e velocidade vertical (px, px/s)
  grounded: boolean;
  alive: boolean;                         // false enquanto é osso-balão
  form: string;                           // 'pico' | 'bolota' | id de forma (ex.: 'spider')
  base: 'pico' | 'bolota';
  facing: 1 | -1;
  bodyW: number; bodyH: number;           // caixa atual (forma)
  input: { reserve: boolean; attack: boolean; jump: boolean; down: boolean; dirX: -1 | 0 | 1 };
  inputPrev: { reserve: boolean; attack: boolean; jump: boolean };
}

export interface Pass {                   // osso de forma em voo
  form: string; from: Pi; to: Pi;
  x: number; y: number; vx: number; vy: number;
  age: number;                            // quadros desde o lançamento
}

export interface Balloon {                // osso-balão de quem caiu
  owner: Pi; x: number; y: number;
  left: number;                           // quadros até sumir
  revive: number;                         // quadros de ATAQUE segurado acumulados
}

export interface CoopState {
  lives: number;
  pass?: Pass;
  passCooldown: [number, number];
  balloons: [Balloon | undefined, Balloon | undefined];
  stepLock: [number, number];             // trava do degrau (quadros) por jogador
  cam: { left: number; waitFor?: Pi; pull: number };
  boss?: BossCoopState;
  stats: CoopStats;                       // métricas para o testador (seção 8)
}

export type CoopEvent =
  | { k: 'passThrow'; from: Pi; form: string }
  | { k: 'passCatch'; to: Pi; form: string; perfect: boolean }
  | { k: 'passDrop'; form: string; x: number; y: number }       // virou item no chão
  | { k: 'balloon'; owner: Pi } | { k: 'revive'; owner: Pi; by: Pi }
  | { k: 'balloonPop'; owner: Pi } | { k: 'lifeLost'; left: number }
  | { k: 'wipe' } | { k: 'gameOver' }
  | { k: 'step'; top: Pi; base: Pi; vy: number }
  | { k: 'camWait'; waitFor: Pi; f: number } | { k: 'camPull'; who: Pi } | { k: 'camAdvance'; left: number }
  | { k: 'bossTurn'; to: Pi } | { k: 'bossParry'; by: Pi } | { k: 'bossOpen'; f: number };
```

Uma função de entrada, chamada uma vez por quadro de simulação, depois da física dos lutadores:

```ts
export function coopStep(s: CoopState, v: [CoopPlayerView, CoopPlayerView], lvl: CoopLevelView): CoopEvent[]
```

`CoopLevelView`: `{ stageW: number; screens: number; screenIdx: number; edgeReached: [boolean, boolean];
solidAt(x, y): boolean; bossView?: BossView }` (a cena preenche; `solidAt` só lê o mapa estático).

---

## 2. Passe de forma (mecânica central, pilar C2)

### Regra

| Item | Valor |
|---|---|
| Botão | RESERVA (borda de subida: `reserve && !reservePrev`). No coop não existe caixa de reserva. |
| Quem pode passar | Vivo, em forma ≠ forma-base, `passCooldown[p] === 0`, e não há outro `pass` em voo. |
| Ao lançar | Quem passa volta à forma-base **na hora** (sem a fumaça de 400 ms do modo história; fumaça só visual) e ganha 30 f (0,5 s) de invulnerabilidade. |
| Voo | Arco balístico **mirado no parceiro** (fórmula abaixo), tempo de voo `T = clamp(dist/9, 24, 54)` f (0,4–0,9 s). Gravidade do osso `g = 0,35 px/f²` (~1260 px/s²). |
| Guiado leve | Nos últimos 50% do voo, o alvo é atualizado com a posição atual do parceiro, correção máxima de 3 px/f em x e y (o passe "acha" o amigo que andou um pouco, mas não um que fugiu). |
| Pegar | Automático quando o osso entra no raio `R_CATCH = 44 px` do centro do parceiro vivo. Não precisa apertar nada. |
| Pegada perfeita | Se o parceiro apertou RESERVA nos 8 f (≈133 ms) antes de pegar: ganha 60 f (1 s) de invulnerabilidade e o evento `perfect` (brilho + som). Só bônus, nunca obrigatório. |
| Errou | Se `age > T + 40` f, ou o osso toca chão sólido, ou cai abaixo de `DEATH_Y`: vira **item de forma comum** no chão (como no modo história), que **qualquer um** pega encostando. Na água o item boia 300 f (5 s) e some. |
| Pular do parceiro | Passar para um parceiro que é osso-balão é proibido (o botão faz o "não" do HUD). |
| Recarga | `passCooldown[p] = 45` f (0,75 s) para quem lançou, contados depois que o osso é pego ou cai. |
| Fonte de forma (contra trava) | Cada fase marca fontes por forma (`meta.formSources`, cenário e tile). A forma está **viva** se alguém está nela (de pé ou em balão), se há passe dela no ar, item dela no chão ou inimigo vivo que a solta. A fonte **arma** quando a forma esteve com a dupla (de pé, em balão ou em passe) **ou** (S4-9, volta 4) esteve no cenário da fonte: item dela no chão ou inimigo vivo que a solta. Assim, se o lagarto morre na água sem soltar o leque, a fonte ainda o devolve. Continua sem aparecer no começo da fase: enquanto o inimigo vive ou o item está no chão, a contagem fica zerada. Armada, no cenário que tem fonte dela e fora de transição: com `SOURCE_F` = **180 passos (3 s)** seguidos sem a forma viva, o item volta na fonte do cenário atual mais perto da dupla (média de x dos vivos; empate: a primeira da lista), com `!` amarelo, e fica no chão `DROP_TTL` = 9 s. Na prática a forma perdida volta em ~3 s (+ os 9 s de item caído ou 5 s boiando, se ela caiu). Os contadores entram no `hash()` (`coopscene.ts`, `formSources`). |
| Forma no chão x passe | Item de forma do mapa encostado por quem já está em forma: troca como no modo história (a forma antiga cai como item). Ninguém perde forma sem querer. |
| Dano | Levar dano em forma devolve à forma-base como no modo história; a forma **não** vai para o parceiro (passar é decisão). |

Fórmula do arco (inteira por quadro, posições em px, velocidades em px/f):

```ts
const G = 0.35;
function aimPass(from: {x:number; y:number}, to: {x:number; y:number}): { vx:number; vy:number; T:number } {
  const dx = to.x - from.x, dy = to.y - from.y;
  const dist = Math.abs(dx) + Math.abs(dy) * 0.5;      // métrica barata e determinística
  const T = Math.max(24, Math.min(54, Math.round(dist / 9)));
  return { vx: dx / T, vy: dy / T - (G * T) / 2, T };  // y(T) = to.y exatamente
}
```

Alcance prático: com `T = 54` cobre ~480 px na horizontal; cenário de 1280 px pede no máximo 2 passes ou chegar
perto. Distância vertical acima de 260 px (quatro tiles) também cai em `T = 54` e o arco sobe ~130 px a mais que o
alvo: suficiente para passar de um andar ao outro, que é o uso de fase.

### Pseudo-código

```ts
function stepPass(s, v, lvl, ev) {
  for (const p of [0, 1] as Pi[]) if (s.passCooldown[p] > 0 && !(s.pass && s.pass.from === p)) s.passCooldown[p]--;
  // 1) lançar (p = 0 antes de p = 1; se os dois apertam no mesmo quadro, só P1 lança e o de P2 é ignorado)
  if (!s.pass) for (const p of [0, 1] as Pi[]) {
    const me = v[p], mate = v[1 - p as Pi];
    if (!edge(me.input.reserve, me.inputPrev.reserve)) continue;
    if (!me.alive || me.form === me.base || s.passCooldown[p] > 0 || !mate.alive) { ev.push({ k: 'denied', p }); continue; }
    const a = aimPass(center(me), center(mate));
    s.pass = { form: me.form, from: p, to: (1 - p) as Pi, x: center(me).x, y: center(me).y, vx: a.vx, vy: a.vy, age: 0, T: a.T };
    ev.push({ k: 'passThrow', from: p, form: me.form });  // cena: me vira base, invuln 30 f
    break;
  }
  // 2) voo
  const o = s.pass; if (!o) return;
  o.age++;
  const mate = v[o.to];
  if (o.age * 2 >= o.T && o.age <= o.T && mate.alive) {     // guiado leve
    const want = aimPassFromNow(o, center(mate));           // mesma fórmula com T restante
    o.vx += clamp(want.vx - o.vx, -3 / o.T, 3 / o.T);       // equivale a ≤3 px/f de correção acumulada
    o.vy += clamp(want.vy - o.vy, -3 / o.T, 3 / o.T);
  }
  o.vy += G; o.x += o.vx; o.y += o.vy;
  if (mate.alive && dist2(o, center(mate)) <= 44 * 44) {
    const perfect = s.reservePressedAgo[o.to] <= 8;
    ev.push({ k: 'passCatch', to: o.to, form: o.form, perfect });
    s.passCooldown[o.from] = 45; s.pass = undefined; s.stats.passes++; return;
  }
  if (o.age > o.T + 40 || lvl.solidAt(o.x, o.y) || o.y > DEATH_Y) {
    ev.push({ k: 'passDrop', form: o.form, x: o.x, y: o.y });
    s.passCooldown[o.from] = 45; s.pass = undefined; s.stats.passDrops++;
  }
}
```

`reservePressedAgo[p]`: contador de quadros desde a última borda de RESERVA de `p` (satura em 255), atualizado no
começo de `coopStep`. O osso em voo **atravessa** inimigos e projéteis (não é ataque; evita "perdi a forma porque um
morcego passou").

### Por que é divertido (MDA)
- **Mecânica**: um botão, mira automática, pegada automática. **Dinâmica**: "passa a aranha!" — a dupla negocia
  quem precisa da forma agora; surge revezamento (um abre a parede, devolve, o outro sobe). **Estética**:
  Companheirismo e Desafio de tempo (a pegada perfeita é o teto de habilidade).

### Riscos e respostas
- *Um carrega o outro (fica com a forma sempre)*: as fases (FASES.md) põem o uso da forma do lado de quem não a tem
  (C2); e a forma **não** acompanha o dano, então o "dono" a perde ao errar.
- *Confusão visual*: o osso em voo leva a cor de quem lançou (`PLAYER_TINT`), rastro de 6 quadros e o ícone da forma;
  o alvo recebe um anel na cor do lançador enquanto o osso voa.
- *Perder a forma no buraco*: o arco é mirado, guiado e tem raio largo; no pior caso vira item no chão.

**Custo**: médio (regra pura ~120 linhas + teste; cena: sprite do osso, trocar forma por evento). **Arquivos**:
`src/game/coop.ts` (`stepPass`, `aimPass`), `GameScene.ts` bloco `mode === 'coop'` (troca de forma via evento),
`coopart.ts` (textura do osso de forma).

---

## 3. Vidas da dupla e osso-balão (pilar C3)

### Números

| Dificuldade | Vidas da dupla | Balão dura | Reanimar segurando | Raio de reanimar |
|---|---|---|---|---|
| Fácil | 12 | 600 f (10 s) | 45 f (0,75 s) | 80 px |
| Padrão | 8 | 480 f (8 s) | 60 f (1,0 s) | 72 px |
| Difícil | 4 | 360 f (6 s) | 75 f (1,25 s) | 64 px |

Regras:
1. Quando um jogador morre (dano letal, espinho, água), **não gasta vida**: vira **osso-balão** na posição da
   morte (se morreu na água ou abaixo de `DEATH_Y`: no último chão firme dele, guardado pela cena, 48 px acima).
2. O balão sobe 0,5 px/f até 48 px acima do ponto (era 96: testes v1, S1-2) e flutua (seno só visual na cena; no estado `y` é fixo depois
   de subir, para o hash não depender de `Math.sin`).
3. O parceiro **vivo** segura ATAQUE dentro do raio (medido do balão ao **corpo** dele, dos pés à cabeça, não ao
   centro: de pé ao lado do balão alcança): `revive` sobe 1 por quadro; sair do raio ou soltar ATAQUE faz
   `revive` cair 2 por quadro (não zera de vez: tolera um tropeço). Segurar ATAQUE perto do balão **não ataca**
   (a cena suprime o golpe enquanto `revive > 0`), para o golpe não "vazar".
4. `revive` chega ao alvo → o caído volta **no ponto do balão**, forma-base, 90 f (1,5 s) de invulnerabilidade.
   Não há corações: um golpe derruba (vira osso-balão); invencibilidade só ao renascer, reanimar e passar a forma
   (`coop.ts:233-245`). Não gasta vida da dupla.
5. `left` chega a 0 → o balão estoura: **gasta 1 vida** e o caído reaparece ao lado do parceiro (32 px atrás dele,
   no chão dele) depois de `RESPAWN_DELAY` (72 f). Assim ninguém fica mais de 10 s sem jogar (C3).
6. **Os dois caídos ao mesmo tempo** (o segundo morre com o balão do primeiro ainda no ar) = **queda da dupla**:
   gasta 1 vida (só uma, não duas), os dois voltam no último marco de controle (checkpoint) da fase após 72 f.
7. `lives === 0` ao gastar → `gameOver`: volta ao começo da fase (não da campanha), vidas restauradas ao valor da
   dificuldade. Sem tela de "culpa": o texto fala da dupla ("A dupla caiu").
8. O jogador em balão pode **mexer o balão** com o direcional a 1 px/f, até 160 px do ponto de morte (presença
   ativa: ele vai até o parceiro em vez de esperar). O balão é intocável por inimigos.
9. Fases sem chão (cena de nado/rio): igual, o balão segue a regra 8.

### Pseudo-código

```ts
const BAL = { easy: [600, 45, 80], normal: [480, 60, 72], hard: [360, 75, 64] } as const;

function onDeath(s, p: Pi, at: {x; y}, mateAlive: boolean, ev) {
  if (!mateAlive || s.balloons[1 - p]) {          // queda da dupla
    s.balloons = [undefined, undefined];
    spendLife(s, ev); ev.push({ k: 'wipe' }); s.stats.wipes++; return;
  }
  const [dur] = BAL[s.diff];
  s.balloons[p] = { owner: p, x: at.x, y: at.y, baseY: at.y, left: dur, revive: 0 };
  ev.push({ k: 'balloon', owner: p }); s.stats.deaths[p]++;
}

function stepBalloons(s, v, ev) {
  const [, need, r] = BAL[s.diff];
  for (const p of [0, 1] as Pi[]) {
    const b = s.balloons[p]; if (!b) continue;
    if (b.y > b.baseY - 96) b.y -= 0.5;
    b.x = clamp(b.x + v[p].input.dirX, b.originX - 160, b.originX + 160);
    const m = v[1 - p as Pi];
    const near = m.alive && dist2(center(m), b) <= r * r;
    b.revive = near && m.input.attack ? b.revive + 1 : Math.max(0, b.revive - 2);
    if (b.revive >= need) { s.balloons[p] = undefined; ev.push({ k: 'revive', owner: p, by: 1 - p as Pi }); s.stats.revives++; continue; }
    if (--b.left <= 0) { s.balloons[p] = undefined; ev.push({ k: 'balloonPop', owner: p }); spendLife(s, ev); }
  }
}

function spendLife(s, ev) {
  s.lives--; ev.push({ k: 'lifeLost', left: s.lives });
  if (s.lives <= 0) { ev.push({ k: 'gameOver' }); s.lives = LIVES[s.diff]; }
}
```

`LIVES = { easy: 12, normal: 8, hard: 4 }`. Por que mais que no história (10/6/3)? Dois jogadores morrem cerca de
1,6× mais que um, e o balão já absorve a maioria das mortes; o número só pesa em quedas da dupla e balões perdidos.

### MDA, risco, custo
- **Dinâmica**: resgate vira momento de jogo ("vem cá, vem cá!"), e o caído participa guiando o balão. Errar custa
  tempo do parceiro, não expulsa. **Estética**: Companheirismo.
- **Risco**: reanimar no meio de inimigos pode virar armadilha → o reanimado ganha 90 f de invulnerabilidade e o
  reanimador fica 30 f invulnerável ao começar a segurar (só uma vez por balão). Risco de "fraco nunca joga": rega 5
  garante volta em ≤ 10 s + 1,2 s.
- **Custo**: baixo/médio. **Arquivos**: `coop.ts` (`onDeath`, `stepBalloons`, `spendLife`), `GameScene.ts`
  (morte → `onDeath` no lugar do respawn da história quando `mode === 'coop'`), `coopart.ts` (osso-balão: caveira de
  osso + fio, recolor do `skull` com a cor do jogador), HUD da dupla (`Hud.ts`, bloco coop: contador de vidas com
  dois ossos entrelaçados e anel de progresso do reanimar).

---

## 4. Degrau (pulo na cabeça do parceiro)

### Regra

| Item | Valor |
|---|---|
| Condição | Jogador `top` caindo (`vy > 0`) com os pés dentro da faixa `[headY - 6, headY + max(10, vy/60 + 4)]` do parceiro `base` vivo, e `|top.x - base.x| <= (top.bodyW + base.bodyW)/2 + 6` (era −4 e `+10`: testes v1, S2-2). |
| Efeito | `top.vy = -JUMP_V * 1,10` (= -638 px/s, pulo ~136 px vs. ~112 px do pulo normal). Repõe o pulo duplo de `top` (`jumps = 1`, ele ainda tem o 2º pulo). |
| Segurar PULAR | Não precisa: o degrau é automático ao cair na cabeça. Se `top` estiver com PULAR segurado no contato, vale o mesmo valor (sem pulo variável para baixo: o corte `JUMP_CUT_V` só aplica se soltar depois). |
| Base agachada | Se `base` está agachado (`down` + no chão): degrau **baixo** ×0,85 (pular por cima dele, não dele) — evita degrau acidental quando o parceiro só queria passar por baixo. |
| Base no ar | **Não vale** (testes v1, volta 2, S2-4). (v1.1: o campo `airStepUsed`, que sobrou no estado e no hash, foi tirado; R5.) O degrau aéreo (base no meio do pulo + degrau + pulo duplo de `top`) passava de 400 px e subia o paredão h5 sem a forma. Só vale com `base.grounded` (chão, caixote, plataforma); o degrau normal segue chegando a h3,5. `pushVy` fica no evento, sempre 0. |
| Pulo duplo (v1.3) | O degrau repõe o pulo duplo de `top` (`Fighter.springJump`). A altura do degrau não muda. |
| Trava | `stepLock[top] = 20` f (0,33 s): não repete o degrau logo em seguida (sem quicar parado na cabeça). |
| Dano | Degrau **nunca** fere o parceiro (não há fogo amigo no coop em geral: golpes e bolotas atravessam o parceiro). |
| Teste varrido (SEN4-01) | O coop amostra os pés 0–4 passos por quadro, e caindo a 20–30 px por amostra a faixa de ~16 px era pulada (degrau em só metade dos pulos). Agora vale também se o trecho entre os pés da amostra anterior (`feetPrev`, no estado e no `hash()`) e os de agora cruzou a cabeça: `feetPrev <= cabeça + 4 && feet >= cabeça − 6`. Sem amostra anterior (estado novo) ou já abaixo da cabeça antes, não vale (não "puxa" quem está ao lado). Testes: queda a 900 px/s com um passo pulado e 10 pulos com 0–4 passos por quadro (`coop.test.ts`). |
| Ficar em pé em cima | Sem velocidade ou PULAR, `top` pousa e fica de pé na cabeça (plataforma de 1 tile móvel que segue `base`) — é a "plataforma viva", só 1 por vez. `base` anda com 85% da velocidade enquanto carrega. |

### Pseudo-código

```ts
const STEP_K = 1.10, STEP_K_CROUCH = 0.85, STEP_LOCK = 20;

function stepStep(s, v, ev): Array<{ p: Pi; vy: number } | { p: Pi; pushVy: number }> {
  const out = [];
  for (const t of [0, 1] as Pi[]) {
    if (s.stepLock[t] > 0) { s.stepLock[t]--; continue; }
    const top = v[t], base = v[1 - t as Pi];
    if (!top.alive || !base.alive || top.vy <= 0) continue;
    const headY = base.feet - base.bodyH;
    if (top.feet < headY - 6 || top.feet > headY + 10) continue;
    if (Math.abs(top.x - base.x) > (top.bodyW + base.bodyW) / 2 + 6) continue;
    if (!base.grounded) continue;                              // sem degrau aéreo (S2-4)
    const crouch = base.grounded && base.input.down;
    const vy = -JUMP_V * (crouch ? STEP_K_CROUCH : STEP_K);
    out.push({ p: t, vy });                                  // cena: setVelocityY, jumps = 1
    s.stepLock[t] = STEP_LOCK; s.stats.steps++;
    ev.push({ k: 'step', top: t, base: 1 - t as Pi, vy });
  }
  return out;
}
```

Os dois "caindo na cabeça um do outro" no mesmo quadro é impossível pela geometria (só um tem os pés acima); se
os dois testes passarem por erro numérico, vale o de menor `feet` (o mais alto), depois `p = 0`.

### MDA, risco, custo
- **Mecânica** simples, emergente: um vira escada; fases põem gemas e presentes a ~200 px (fora do pulo duplo solo,
  dentro de degrau + duplo). **Estética**: Companheirismo + humor (cabeçada).
- **Risco**: degrau acidental atrapalha → trava de 20 f, agachar desliga o degrau forte, nunca fere. Risco C4: todo
  degrau obrigatório tem alternativa lenta (escada/mola) — regra para o level designer.
- **Custo**: baixo. **Arquivos**: `coop.ts` (`stepStep`), `GameScene.ts` (aplica `vy`, repõe pulo; collider de
  cabeça para "ficar em pé" com `Arcade.Body` como `platform.ts` faz com plataformas móveis).

---

## 5. Câmera da dupla

Princípio: deitado, o cenário de 1280×720 inteiro já cabe; a câmera **não segue** jogador, só troca de cenário.

| Item | Valor |
|---|---|
| Avançar | Quando os **dois** tocam a borda de saída (`edgeReached`, faixa de 48 px na borda) — imediato. |
| Um só chegou | Começa a espera: banner "Esperando Bolota…" (nome do outro) por 60 f; depois contagem visível de 3 s. Total `PULL_F = 240` f (4 s). |
| Fim da espera | O atrasado é **puxado**: vira bolha (osso-balão sem timer, sem gastar vida) que voa até o parceiro em 30 f, e a câmera avança. |
| Puxão cancela | Se o atrasado chegar à borda antes do fim, avança normal. Se o adiantado **sair** da borda, a espera zera. |
| Atrasado em balão | O balão é puxado junto (mantém `left` e `revive`). |
| Atrasado em perigo | Se estiver a menos de 120 f de terminar e o atrasado estiver em combate (levou dano nos últimos 60 f), a espera pausa 60 f uma única vez (não arrancar quem está lutando). |
| Limite lateral | Ninguém sai pela borda de **entrada** do cenário atual nem passa da de saída sem o outro (parede invisível no `x` do cenário). |
| Online em pé | Mesma regra; a cena só muda o `zoom` para caber (visual, fora do estado). |
| Tela dividida | **Não** no coop v1 (o GDD pede cenário inteiro); a segunda vista do versus fica desligada. |

```ts
const PULL_F = 240, CAM_GRACE = 60;
function stepCam(s, v, lvl, ev) {
  const [a, b] = lvl.edgeReached;
  if (a && b) { advance(s, lvl, ev); return; }
  if (!a && !b) { s.cam.waitFor = undefined; s.cam.pull = 0; return; }
  const late: Pi = a ? 1 : 0;
  if (s.cam.waitFor !== late) { s.cam.waitFor = late; s.cam.pull = PULL_F; s.cam.graceUsed = false; }
  if (s.cam.pull <= 120 && !s.cam.graceUsed && v[late].hurtAgo < 60) { s.cam.pull += CAM_GRACE; s.cam.graceUsed = true; }
  ev.push({ k: 'camWait', waitFor: late, f: s.cam.pull });
  if (--s.cam.pull <= 0) { ev.push({ k: 'camPull', who: late }); s.stats.pulls[late]++; advance(s, lvl, ev); }
}
function advance(s, lvl, ev) {
  s.cam.left = (lvl.screenIdx + 1) * W; s.cam.waitFor = undefined; s.cam.pull = 0;
  ev.push({ k: 'camAdvance', left: s.cam.left });
}
```

**MDA**: tira a briga com a câmera (atrito ruim) e dá pressão leve e justa ao atrasado. **Risco**: o forte "puxa" o
fraco sempre → conta-se `stats.pulls` (meta do testador: ≤ 1 puxão por fase para a dupla forte+fraca); pontos de
dupla bloqueiam a saída até os dois passarem, então puxar não pula desafio. **Custo**: baixo. **Arquivos**:
`coop.ts` (`stepCam`), `GameScene.ts` (paredes invisíveis por cenário, transição), `UIScene.ts` (banner, bloco coop).

---

## 6. Chefe: Troll do Vau com frente defendida (`coopboss.ts`)

Base: `troll_swamp` + `Boss` (`boss.ts`). A regra de frente e de atenção fica **pura** em `coop.ts`
(`stepBossCoop`); `coopboss.ts` só aplica.

> Atenção do programador: `boss.ts` hoje usa `Math.random` e `this.player` (um só alvo) em vários padrões. No coop,
> `coopboss.ts` passa o alvo vindo de `bossTarget(s)` e troca os sorteios pelo `rng` da simulação; não mexer no
> caminho da história.

### Regras e números

| Item | Valor |
|---|---|
| Vida | 36 golpes-base no Padrão (Fácil 28, Difícil 44); 3 partes (`stageOf`). Lança de Pico = 1, bolota de Bolota = 1, golpe de forma = o dano normal da forma (cap 3 por golpe). |
| Frente defendida | Meia-lua de 150° à frente (`guard_arc` já desenhado). Golpe vindo da frente: 0 de dano, faísca, som de pedra, empurra o atacante 160 px/s para trás. Atrás (ou de cima, `vy > 0` caindo em cima): dano ×1. |
| Atenção | O troll vira para o jogador com mais **ameaça** `T[p]`. `T[p] += 3` por golpe que ele dá (defendido ou não), `+1` por quadro a menos de 220 px; `T[p] *= 0,98` por quadro (inteiro: `T = T - (T >> 6)`, decai ~1,5%/f). Troca de alvo só se `T[outro] > T[alvo] + 20` e passou 90 f (1,5 s) da última virada (`TURN_LOCK`). Virar leva 18 f (0,3 s) de animação em que as costas ficam meio expostas (dano ×1 de qualquer lado). |
| Contra-golpe (aparar) | O alvo aperta ATAQUE nos 10 f (≈167 ms) antes do impacto de uma pancada do troll → **aparou**: sem dano, troll fica **atordoado** 120 f (2 s), não vira nesse tempo, costas recebem dano ×2. Fora da janela: dano normal. Janela Fácil 14 f, Difícil 8 f. **Toque isolado:** o aperto só abre a janela se o aperto anterior de ATAQUE foi há mais de `PARRY_GAP` = **18 passos** (300 ms, o mesmo filtro do contra da história, `Fighter.pressAttack`); apertar sem parar (botão "metralhado") nunca apara. **Trava depois de errar** (C20): um toque cuja janela fechou sem aparar trava o próximo por `PARRY_LOCK` = **24 passos** (0,4 s); sem isso, bater num ritmo de ~19 passos deixava a janela aberta 58% do tempo no Padrão. Quem lê o aviso e toca uma vez segue aparando (`coop.ts`, `stepBossCoop`: `lastEdge`/`attackAgo`/`parryLock`). |
| Atenção sem aparar | Mesmo sem aparar, quem está na frente "segura" o troll: ele só bate em quem olha. As bolotas de Bolota à distância contam como ameaça (`+3`), então Bolota pode chamar a atenção de longe. |
| Ataques do troll (por parte) | P1: pancada frontal (aviso 36 f, impacto área 220×200 à frente). P2: + investida (`vx 850`, aviso 45 f, cabeça baixa: acerta só até 160 px do chão (`TROLL.chargeH`, v1.2 B1; era 170) e só quem está à frente do centro), atravessa a arena e se vira no fim (expõe as costas 60 f). P3: + pisão que solta 2 pedras de cima (posições pelo `rng`, aviso de sombra 50 f), uma sobre cada jogador. |
| Sozinho não dá | Um jogador sozinho só faz dano de costas durante viradas (18 f), fim de investida e quedas em cima: possível mas ~4× mais lento — cumpre C1 sem trava total (o robô "sozinho" do testador não deve fechar no tempo limite de 6 min). |
| Morte na arena | Regras de balão valem; reanimar perto do troll é o grande risco da luta. Queda da dupla volta ao começo da **parte** atual da barra (não da luta toda). É de propósito; a cena mostra `+N: queda da dupla` sobre o troll e a barra sobe junto (S3-6: o "17 → 18" do Fácil era isso, não `refillHp`). |

```ts
const TURN_LOCK = 90, TURN_ANIM = 18, STUN = 120;
const PARRY = { easy: 14, normal: 10, hard: 8 } as const;

function stepBossCoop(b: BossCoopState, v, bv: BossView, s, ev) {
  for (const p of [0, 1] as Pi[]) {
    b.threat[p] -= b.threat[p] >> 6;
    if (v[p].alive && Math.abs(v[p].x - bv.x) < 220) b.threat[p] += 1;
    for (const hit of bv.hitsBy[p]) b.threat[p] += 3;          // golpes neste quadro
    b.attackAgo[p] = edge(v[p].input.attack, v[p].inputPrev.attack) ? 0 : Math.min(255, b.attackAgo[p] + 1);
  }
  if (b.stun > 0) { b.stun--; return; }
  if (b.turning > 0) { if (--b.turning === 0) b.facing = -b.facing as 1 | -1; return; }
  b.sinceTurn++;
  const o = (1 - b.target) as Pi;
  if (v[o].alive && (b.threat[o] > b.threat[b.target] + 20 || !v[b.target].alive) && b.sinceTurn >= TURN_LOCK) {
    b.target = o; b.sinceTurn = 0;
    const want = v[o].x < bv.x ? -1 : 1;
    if (want !== b.facing) { b.turning = TURN_ANIM; ev.push({ k: 'bossTurn', to: o }); }
  }
}

/** A cena chama no quadro do impacto de uma pancada no alvo. */
function bossImpact(b, p: Pi, diff): 'parry' | 'hit' {
  if (b.attackAgo[p] <= PARRY[diff]) { b.stun = STUN; ev.push({ k: 'bossParry', by: p }); return 'parry'; }
  return 'hit';
}

/** Dano recebido pelo troll: lado do golpe em relação à frente. */
function bossDamage(b, bv, from: { x: number; y: number; vy: number }, base: number): number {
  if (b.turning > 0) return base;
  const behind = Math.sign(from.x - bv.x) !== b.facing;
  const above = from.vy > 0 && from.y < bv.top + 20;
  if (b.stun > 0 && behind) return base * 2;
  return behind || above ? base : 0;                    // 0 = defendido (faísca + empurrão)
}
```

**MDA**: papéis que se trocam sozinhos (quem chama a atenção vira escudo; o outro vira espada), leitura clara pela
meia-lua azul. **Risco**: sempre o mesmo jogador "tanca" → a investida da P2 inverte posições e o pisão da P3 mira os
dois; o atordoado ×2 recompensa aparar, mas a luta fecha sem aparar nenhuma vez (só mais lenta). Confusão de quem é o
alvo: o troll tem um olho/indicador na cor do jogador-alvo (`PLAYER_TINT`) enquanto mira. **Custo**: médio/alto (o
maior do pacote). **Arquivos**: `coop.ts` (`stepBossCoop`, `bossImpact`, `bossDamage`), `coopboss.ts` (padrões, alvo,
`rng`), `coopart.ts` (indicador de alvo).

---

### 6.1 Calibração (testes v1, volta 2)

**Problema.** Os robôs não venciam nem no Fácil (28 → 17 e fim de jogo). Dois motivos, achados na simulação
`coopbalance.ts` (mesmas regras de `coopStep`/`TrollSim`, dupla em quadros, sem Phaser):

1. **Investida impossível de desviar.** Acertava a caixa inteira do troll (180 px de altura): o pulo duplo chega a
   ~190 px (198 na física antiga da simulação), então só passava com o 2º pulo no ápice e ~±3 f de folga. Era ~45% das mortes da parte 2.
2. **Investida pegava pelas costas.** Quem batia encostado atrás (Pico a 60 px) era acertado no 1º quadro da
   investida, que vai para o outro lado.

Com isso, toda queda da dupla na parte 2 devolvia o troll a 18/28 e a dupla ficava presa em 17–18 até o fim de jogo
(é o S3-6).

**Dupla média simulada** (`AVERAGE`/`NOVICE` em `coopbalance.ts`): reação 18 ± 6 f (24 ± 8 na 1ª tentativa); o
alvo fica a ~300 px, mas em 30% dos ciclos (60% na 1ª) chega perto para bater de frente; tenta aparar 30% das
pancadas com erro de ±6 f; pulo duplo na investida com a física do jogo (v1.2, B1: gravidade 1500, pulo 580, 2º ×0,88,
corte do 1º pulo `cutJumpVy` ao soltar subindo a mais de 230 px/s): erra a hora do 1º aperto em ±6 f (±10 na 1ª) e
segura o 1º pulo 16 ± 3 f (14 ± 4 na 1ª) antes de soltar e apertar o 2º 3 f depois; quem solta antes de ~12 f tem o
1º pulo cortado e não passa. Esquece de sair da sombra do pisão 12%; o caído
guia o balão e o outro reanima fora dos avisos. Sem passe de forma e sem plataformas (a dupla humana tem os dois a
mais). Aprende da 1ª para a 4ª tentativa.

| Mudança | Antes | Agora | Por quê |
|---|---|---|---|
| Altura da investida (`TROLL.chargeH`) | 180 (caixa toda); 170 (v1) | **160** (v1.2, B1) | A investida só acerta enquanto o jogador está à frente do centro: **6 quadros** (75–80 px a 14,2 px/f), não os ~10,6 da passagem inteira. Folga do pulo duplo (`chargeSlack`, física do jogo) por jeito de apertar, **com 170 → com 160**: segura o 1º até o alto e 2º no alto (pico 190) ±6–7 → **±9 f**; segura 16 f e 2º 3 f depois (pico 187, a dupla média) ±6 → **±8–9 f**; solta assim que vy > −230 e aperta já (robô da volta 3, pico 178) ±3 → **±6–7 f**; segura 12 f ±2 → **±5–6 f**; toque rápido de 10 f **não passava → ±2 f**; menos de ~9 f ainda não passa. A simulação antiga (sem corte) dava ±7 f com 170. **Por que 160:** com 170 o Padrão ficava em 3,8–3,9 tentativas, mas quem dá dois toques rápidos (o jeito mais comum de pulo duplo) nunca passava a investida, e isso é ruim demais num coop; com 160 os toques rápidos passam. O Padrão cai para 3,2–3,4 tentativas, dentro da faixa do teste. 110–150 deixa fácil demais (sem aprender nada); 180 é o problema acima. |
| Quem a investida acerta | qualquer um que encosta | só quem está **à frente do centro**, no sentido dela | Bater nas costas é o certo; não pode ser punido. |
| Vida (Fácil/Padrão/Difícil) | 28 / 36 / 44 | **igual** | Com as duas correções a vida já cai na faixa; subir a vida mexia pouco no Fácil (a investida decide). |
| Dano por forma (`baseDmg`/`formDmg`) | 1 / 2 | **igual** | A simulação nem usa forma; o passe fica como bônus da dupla boa. |
| Costas expostas (`exposeF`) | 60 f | **igual** | 90 f aliviava demais: com a investida antiga já levava o Padrão de 28% para 59% de vitória por tentativa. |
| Virar para o próprio alvo (`REFACE_F`) | 30 f | **igual** | Testei uma espera depois de virar (45/30 f): deixou mais difícil (mais viradas no ócio) e não era o que matava. |
| Vidas | 12 / 8 / 4 | **igual** | São da campanha inteira (`LIVES`); a luta fecha sem mexer. |
| Queda da dupla | volta ao começo da parte | **igual**, agora com aviso `+N` | É o que dá peso à queda; o tester leu como cura porque não havia aviso. |

**Resultado** (`attemptsToWin`, 100 duplas, até 10 tentativas, 3 sementes; v1.2 com a física de pulo do jogo e
`chargeH` 160, B1. Antes (v1, física antiga, 170): Fácil 2,4, Padrão 3,8, Difícil 7,9. Física nova com 170: 2,4–2,6 /
3,8–3,9 / 7,7):

| Dificuldade | Tentativas até vencer (média) | Vence na 1ª | Luta vencida em |
|---|---|---|---|
| Fácil | **1,9** (1,86–1,94) | 26–40% | ~70 s |
| Padrão | **3,3** (3,22–3,35) | 0–5% | ~88 s |
| Difícil | 7,0 (6,98–7,17) | 0% | ~72 s |

A investida passou de ~19% para ~9% das mortes no Padrão (dupla média); a pancada continua sendo a maior causa.
| Robôs dos testes (não desviam nem aparam) | não vencem | — | — |

Os robôs simples (P1 parado na frente batendo, P2 atrás) continuam perdendo: não pulam a investida nem saem da
pancada. Isso é "robô fraco", não chefe difícil; o testador precisa de um robô que pule no aviso laranja.
`coopbalance.test.ts` segura a faixa (Fácil 1,7–3,2; Padrão 3–5,2): mexeu no troll, rode e atualize esta tabela.

**Corpo da dupla na simulação (revisão v1, R4).** `coopbalance.ts` usa corpo **40×60** para Pico e Bolota; no jogo o
corpo é **30×50** (`Fighter.ts`). É de propósito e conservador: o corpo maior é acertado mais vezes pela pancada, pela
investida e pelas pedras, então a luta no jogo fica um pouco **mais fácil** que a tabela acima. Não recalibre o troll
"corrigindo" esse número sem rodar de novo `coopbalance.test.ts` e atualizar a tabela; se for trocar para 30×50,
troque a faixa do teste junto.

## 7. Outras regras alteradas em relação ao modo história

| Regra | História | Coop |
|---|---|---|
| Fogo amigo | n/a | Nenhum: golpes, bolotas, bombas de forma atravessam o parceiro. Explosões de forma empurram o parceiro 200 px/s (física, sem dano) — vira "canhão" proposital. |
| Formas-base | Caveira | Pico (lança curta, alcance ~70 px, 7 quadros de ataque a 16 fps) e Bolota (bolota em arco, 1 a cada 30 f). Nenhum dos dois quebra parede/pula alto sozinho: precisa de forma ou de degrau. |
| Corações por jogador | Do personagem | Nenhum: um golpe derruba (vira osso-balão); invencibilidade só ao renascer, reanimar e passar a forma (`coop.ts:233-245`). |
| Itens de forma no mapa | Pega quem encosta | Igual; mais o passe. |
| Arrancada do Pico | O goblin tem `dash` (900 px/s por 200 ms sem gravidade): pulo de 793 px com uma, 955 px com duas | **Não existe** no coop (FOR4-02): os dois nascem com `noDash` (`coopscene.ts`, `spawnPlayer`), senão nenhum vão de 20 tiles segurava o passe. Só o coop; a história e o Versus seguem com a arrancada. Pique + pulo duplo: 582 px de centro (Pico 558). |
| Caixote na maré | Plataforma que sobe e desce | Leva junto quem está em pé em cima (S2-6, volta 4; `sea.ts`, `carry`): vivo, sem subir (vy ≥ 0), pés em [topo − 3, topo + 8] e corpo sobre o caixote anda o mesmo `dy` do caixote. Sem isso, num quadro lento (vários passos de maré) o caixote subia mais que a folga da colisão e o lutador o atravessava e caía na água. Só aritmética do estado: igual nos dois aparelhos do online (`sea-carry.test.ts`). |
| Caixa de reserva | 1 por jogador | Não existe; RESERVA = passar. |
| Botões duplos / portas seguradas | n/a | Usam `puzzle.ts` como está: placa de pressão mantida enquanto alguém pisa; portão fecha 90 f depois de sair da placa (se o mecanismo existente já tem tempo próprio, vale o dele). Cada ponto de dupla tem alternativa lenta (C4): por exemplo caixote empurrável que mantém a placa (+20–40 s). |
| Ouro/gemas | Do jogador | Contador **da dupla** (um só número). Divisão de ouro fica para depois (GDD). |
| Pausa | Do jogador | Qualquer um pausa os dois; local = pausa real; online = pausa só se os dois confirmarem (lockstep). |
| CPU parceira (testes) | n/a | `CpuController` segue o humano a ≤ 200 px, faz degrau quando o humano para embaixo de plataforma, reanima balão a < 300 px, passa a forma quando ouve `passThrow`… (detalhe com o `coop-testador`). |

### 7.1 Casulo (`coop_3`, cenário 2; v1.4)

Um subiu o paredão e o outro ficou: um casulo cai sobre quem ficou e só quem subiu pode soltar. Regra em
`stepCocoon` (`coop.ts`), estado `CoopState.cocoon` (no `cloneCoop` e no `hashCoop`), medidas do cenário em
`COOP_COCOON` (`coopscene.ts`, iguais às da fase; um teste confere).

| Item | Valor |
|---|---|
| Separados | Um com os pés no alto do paredão (tile 13 em diante, h3,5) e o outro no fundo, os dois vivos. |
| Quando avisa | 30 f separados (`COCOON_APART`). Vale para os dois personagens. |
| Aviso | 60 f (`COCOON_WARN`): sombra no chão e um casulo descendo pelo fio, que segue quem ficou; nos últimos 14 f ele cai. Só prende com o pé no chão (pulo e escada terminam antes). |
| O aviso desiste | Quem subiu desceu, quem ficou também subiu, ou a aranha chegou (ou está no ar) para quem ficou. Não gasta a vez. |
| Preso | Sem comandos, parado, sem dano nenhum (protegido a cada passo). Não é balão, não gasta vida, não conta no tempo parado. Um `!` pisca na alavanca. |
| Quem solta | (1) o parceiro golpeia a alavanca do galho, que também acende a escada azul; (2) o parceiro golpeia ou atira no casulo, depois de 12 f; (3) uma forma passada pelo parceiro chega ao preso e rasga a seda. |
| Nunca trava | Abre sozinho se o parceiro cai (na hora), se ele fica 120 f na borda de saída ou o cenário muda, ou depois de 900 f (15 s; a seda treme nos 2 s finais). |
| Depois | 60 f de proteção para quem saiu. |
| Quantas vezes | Uma por tentativa da fase: depois de prender, não cai de novo nem com a queda da dupla; recomeçar a fase (fim de jogo) devolve. |
| Alavanca já golpeada | O casulo não cai: a saída de quem ficou já está aberta. |

**Caminho da aranha (C2).** Quem chega de aranha sobe sozinho e passa a forma para o outro subir. Isso é jogar bem,
então não é punido: com a aranha na mão de quem subiu, o aviso espera 300 f (5 s, `COCOON_GRACE`); com o passe no ar
ou a aranha na mão de quem ficou, não há casulo. Se o passe cai no chão, o prazo de 5 s volta. Passados os 5 s sem
passe, quem subiu deixou o outro para trás, e o casulo vale como para todos. No resgate pela forma, quem jogou ganha
fala própria (gatilho `lift`).

### 7.2 Gatilhos das falas da fase (`CoopBeat[3]`)

| Gatilho | Quando sai | 'x' / 'f' |
|---|---|---|
| `arrive` (padrão) | A câmera chega no cenário. | maior x / o outro |
| `pass` | Depois do 1º passe pego no cenário. | quem jogou / quem pegou |
| `split` | Os dois vivos, a 384 px ou mais (`COOP_SPLIT_PX`, 6 tiles), **e quem está na frente está numa forma**. Serve para pedir a forma: sem forma na frente não há o que passar, e a fala não sai. | na frente / atrás, lidos na hora da fala |
| `apart` | A mesma distância, **sem exigir forma**. Serve para "fiquei para trás" sem pedir nada. Hoje nenhuma fala de `coop_1` a `coop_3` usa. | na frente / atrás |
| `held` | O casulo: a de 'f' já no aviso, a de 'x' depois que prendeu. Passa na frente das falas de chegada. | quem volta / o preso |
| `freed` | O parceiro soltou o preso. Se o casulo abriu sozinho, não sai. | quem soltou / quem saiu |
| `lift` | No cenário do casulo, quem subiu passou a forma para quem ficou embaixo. | quem jogou / quem pegou |

A fala com gatilho que não aconteceu até a câmera sair do cenário é descartada. Uma fala de 'x' ou 'f' pode ter o
texto em duas vozes, `{ pico, bolota }`: sai a de quem fala na hora. Cada voz é um texto inteiro entre aspas em
`data/coop.ts`, para a coleta de textos (`scripts/i18n/extract.py`) achar, e passa por `tr()` ao mostrar.

### 7.3 Escuro e portão (`coop_4`)

- `haunt: { dark: true }` funciona no coop (só desenho, fora do resumo). Cada jogador tem a sua luz: 140 px, ou 300 px
  na forma do goblin da tocha. Também brilham a tocha no chão (130), a forma no ar (200 a tocha, 70 as outras), o
  osso-balão (90), itens, a chave e os inimigos perto de qualquer um dos dois. Portas, alavancas e pisos do `haunt`
  não servem no coop (só enxergam o P1 e não entram no resumo): use o `puzzle`.
- Porta da dupla: a forma que voa (morcego) cai no portão fechado em qualquer altura; a que escala, ao encostar.
- "De pé! Goblin volta, lembra?" vale em toda fase depois de `coop_3` (`reviveLate`).

---

## 8. Métricas (para `coop-testador`, em `CoopState.stats`)

`passes`, `passDrops`, `perfectCatches`, `deaths[2]`, `revives`, `balloonPops`, `wipes`, `steps`, `pulls[2]`,
`idleF[2]` (quadros vivo e sem input), `balloonF[2]` (quadros em balão). Metas de aceite da v1:

| Métrica | Meta (dupla forte+fraca, Padrão) |
|---|---|
| Passe pego / lançado | ≥ 85% |
| Tempo máximo contínuo sem jogar (balão ou puxão) do fraco | ≤ 10 s (600 f) |
| Reanimados / mortes que viraram balão | ≥ 60% |
| Puxões por fase | ≤ 1 |
| Quedas da dupla na campanha | ≤ 4 |
| Robô sozinho (o parceiro parado) | não conclui nenhuma fase em 6 min |

## 9. Determinismo: teste obrigatório (`coop.test.ts`)

1. Duas instâncias de `CoopState` com a mesma semente e a mesma fita de `CoopPlayerView`/inputs (600 quadros
   aleatórios gerados pelo `rng` com semente fixa) → `hashCoop` igual em todo quadro.
2. Passe: `aimPass` com `G` aterrissa em `to.y` exato em `T` quadros (tolerância 0,5 px); pegada no raio; queda vira
   `passDrop`; recarga 45 f; P1 ganha empate de lançamento.
3. Balão: reanima em exatamente `need` quadros; soltar 1 quadro tira 2; estoura em `left` e gasta 1 vida; queda da
   dupla gasta 1 (não 2); `gameOver` repõe vidas.
4. Degrau: vy = −638 em cima; ×0,85 com base agachada; trava 20 f; base no ar não vale.
5. Câmera: avança com os dois; puxa em 240 f; carência de 60 f uma vez.
6. Chefe: golpe de frente = 0; de costas = base; atordoado de costas = 2×; aparar dentro da janela; virada respeita
   `TURN_LOCK`.

## 10. Escolhidas x descartadas (v1)

| Ideia | v1? | Motivo |
|---|---|---|
| Passe de forma | **Sim (vitrine)** | Pilar C2, um botão, só existe em dupla. |
| Vidas da dupla + osso-balão | **Sim (infra)** | Pilar C3; resolve o "fraco fora do jogo". |
| Degrau / plataforma viva | **Sim (infra)** | Custo baixo, gera uso de fase e humor. |
| Câmera que espera e puxa | **Sim (infra)** | Necessária para cenário inteiro sem briga. |
| Chefe com frente defendida e atenção | **Sim** | Papéis de dupla na luta. |
| Ataque combinado (um lança, o outro rebate) | Depois | Precisa de rebatida em projétil e física nova; bom para v1.1 com a bolota de Bolota. |
| Corda/elo de distância | Depois | Tematicamente perfeito (o elo!), mas pune o fraco (C4) e exige física de corda; guardar para o mundo 2 do coop como mecânica de fase, não global. |
| Divisão de ouro | Depois | Sem Empório do coop na v1. |

## 11. O que muda de mecânica e de dinâmica em relação ao modo história

- **Mecânica**: forma deixa de ser posse e vira recurso da dupla (RESERVA = passar); morte vira estado (balão) antes
  de custar vida; o corpo do parceiro é peça de cenário (degrau, plataforma viva); a câmera depende dos dois; o chefe
  tem frente invulnerável e escolhe alvo por ameaça.
- **Dinâmica**: surge comunicação obrigatória (quem precisa da forma, quem chama o troll), revezamento de papéis
  (escudo/espada, escada/escalador), resgates como mini-objetivos e uma pressão leve de ritmo (o puxão) que mantém a
  dupla junta sem algemas. O jogo solo premia domínio individual das formas; o coop premia **timing entre duas
  pessoas** (passe no ar, aparar para o outro bater).
