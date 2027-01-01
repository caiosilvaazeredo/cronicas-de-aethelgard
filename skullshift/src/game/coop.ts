/**
 * Regras puras do modo coop "O Elo Partido" (docs/coop/MECANICAS.md; contrato em docs/coop/ARQUITETURA.md).
 *
 * - Sem Phaser, sem Date.now(), sem scene.time, sem Math.random, sem Math.sqrt/Math.sin: tudo em quadros
 *   inteiros da simulação (STEP_MS = 1000/60) e px do mundo. Dá o mesmo resultado nos dois computadores
 *   do online (lockstep) e no teste de determinismo (coop.test.ts).
 * - A GameScene entrega um retrato por quadro (CoopPlayerView x2 + CoopLevelView), chama coopStep() uma vez
 *   por passo de simulação, DEPOIS da física dos lutadores, e traduz os CoopEvent em sprite, som e fala.
 * - Ordem fixa: tudo percorre p = 0 e depois p = 1. Empates seguem regra escrita (P1 ganha).
 * - O estado é um objeto simples (só números, booleanos, strings, tuplas): hashCoop() resume na ordem
 *   declarada; cloneCoop() copia (rollback, testes).
 *
 * Diferenças conscientes em relação ao pseudo-código do MECANICAS.md (decisões do arquiteto):
 * - aimPass usa a fórmula do passo discreto (vy += G; y += vy): vy0 = dy/T − G·(T+1)/2, para o osso
 *   chegar EXATAMENTE em to.y no quadro T (a fórmula contínua erra G·T/2 ≈ 9 px em T = 54).
 * - Mortes entram pelo retrato (lvl.died) e são processadas DEPOIS dos balões do quadro: o balão nasce no
 *   quadro N e o primeiro tique é no N+1 (estoura exatamente `left` quadros depois de nascer).
 * - camWait sai ao começar a espera e a cada segundo cheio (não todo quadro); a UI lê s.cam.pull direto.
 * - O degrau devolve a velocidade inteira (−638 / −493 px/s) em vez de 580·1,1 em ponto flutuante.
 * - Chefe: o troll volta a encarar o PRÓPRIO alvo que passou para as costas depois de REFACE_F quadros
 *   (sem isso, um jogador sozinho só ficaria atrás dele, quebrando o pilar C1). Valor a calibrar com o
 *   coop-mecanicas/coop-testador.
 */
import { hashValues } from '../net/hash';

// ---------------------------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------------------------

export type Pi = 0 | 1;
/** Igual a Difficulty de progress.ts (repetido para este arquivo não puxar Phaser/LEVELS). */
export type CoopDifficulty = 'easy' | 'normal' | 'hard';
export type CoopBase = 'pico' | 'bolota';

export interface CoopPoint {
  x: number;
  y: number;
}

export interface CoopInput {
  reserve: boolean;
  attack: boolean;
  jump: boolean;
  down: boolean;
  dirX: -1 | 0 | 1;
}

/** Retrato do jogador que a cena entrega por quadro (só números; nada de Phaser). */
export interface CoopPlayerView {
  /** Centro x e pés (px do mundo), velocidade vertical (px/s, + para baixo). */
  x: number;
  feet: number;
  vy: number;
  grounded: boolean;
  /** false enquanto é osso-balão ou espera para voltar. */
  alive: boolean;
  /** 'pico' | 'bolota' | id da forma (ex.: 'spider'). */
  form: string;
  base: CoopBase;
  facing: 1 | -1;
  /** Caixa atual (muda com a forma). */
  bodyW: number;
  bodyH: number;
  /** Comandos deste quadro (a cena lê o controle mesmo do jogador caído: ele guia o balão). */
  input: CoopInput;
  inputPrev: { reserve: boolean; attack: boolean; jump: boolean };
  /** Quadros desde o último dano levado (satura; 255 = faz tempo). */
  hurtAgo: number;
}

/** O que a cena sabe da fase neste quadro. */
export interface CoopLevelView {
  /** Quantos cenários a fase tem e em qual a câmera está. */
  screens: number;
  screenIdx: number;
  /** Cada jogador vivo está na faixa de saída (48 px) do cenário atual. */
  edgeReached: [boolean, boolean];
  /** Chão/parede sólido no mapa estático (só leitura). */
  solidAt(x: number, y: number): boolean;
  /** Abaixo disto o osso em voo se perde (DEATH_Y da fase). */
  deathY: number;
  /**
   * Quem morreu NESTE quadro e onde fica o balão (na água ou no buraco: último chão firme, 48 px acima;
   * quem calcula é a cena). undefined = não morreu.
   */
  died?: [CoopPoint | undefined, CoopPoint | undefined];
  /** Só na arena do chefe. */
  boss?: BossView;
  /** Só no cenário do casulo (coop_3 c2). */
  cocoon?: CocoonView;
}

/** O que a cena sabe do cenário do casulo neste quadro. */
export interface CocoonView {
  /** Paredão: x onde começa e y do alto. */
  wallX: number;
  top: number;
  /** A saída de quem fica já está acesa (alavanca golpeada): não há quem resgatar. */
  lit: boolean;
  /** A alavanca virou desde o passo anterior. */
  lever: boolean;
  /** Golpe ou tiro de cada jogador acerta o casulo neste quadro. */
  cut: [boolean, boolean];
  /** Cada um está numa forma que escala parede (aranha). */
  climb: [boolean, boolean];
  /** A forma em voo escala parede. */
  passClimb: boolean;
  /** Cada um está na borda de saída da tela (não está voltando). */
  away: [boolean, boolean];
}

export interface Pass {
  form: string;
  from: Pi;
  to: Pi;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Quadros desde o lançamento. */
  age: number;
  /** Tempo de voo planejado (quadros). */
  T: number;
}

export interface Balloon {
  owner: Pi;
  x: number;
  y: number;
  /** Ponto de morte: o balão sobe até baseY − 96 e anda até ±160 px de originX. */
  originX: number;
  baseY: number;
  /** Quadros até estourar. */
  left: number;
  /** Quadros de ATAQUE segurado acumulados pelo parceiro. */
  revive: number;
  /** O reanimador já ganhou os 30 f de proteção deste balão. */
  shield: boolean;
}

export interface CoopStats {
  passes: number;
  passDrops: number;
  perfectCatches: number;
  deaths: [number, number];
  revives: number;
  balloonPops: number;
  wipes: number;
  steps: number;
  pulls: [number, number];
  /** Quadros vivo e sem comando nenhum. */
  idleF: [number, number];
  /** Quadros como balão. */
  balloonF: [number, number];
  /** Quadros seguidos fora do jogo (balão, espera de volta) agora e o máximo da fase (meta ≤ 600). */
  outF: [number, number];
  maxOutF: [number, number];
}

export interface BossCoopState {
  /** Jogador que o troll encara. */
  target: Pi;
  facing: 1 | -1;
  threat: [number, number];
  /** Quadros desde a última borda de ATAQUE de cada um (satura em 255). */
  attackAgo: [number, number];
  /** Passos desde o último toque de ATAQUE de cada um (satura em 255): filtra toques repetidos. */
  lastEdge: [number, number];
  /**
   * Passos de trava do aparar (C20, rodada 4): um toque cuja janela fechou sem aparar trava novos toques por
   * PARRY_LOCK passos. Sem isso, bater num ritmo de ~19 passos deixava a janela aberta 58% do tempo no Padrão.
   */
  parryLock: [number, number];
  /** Atordoado (aparado): não vira, costas levam ×2. */
  stun: number;
  /** Virando: ao chegar a 0 o facing troca. Dano ×1 de qualquer lado. */
  turning: number;
  /** Costas expostas por um padrão (fim de investida): dano ×1 de qualquer lado. */
  exposed: number;
  sinceTurn: number;
  /** Quadros seguidos com o alvo nas costas. */
  behindF: number;
  hp: number;
  maxHp: number;
}

/** Retrato do chefe que a cena (coopboss.ts) entrega por quadro. */
export interface BossView {
  x: number;
  /** y do alto da cabeça (golpe "de cima"). */
  top: number;
  /** Golpes que cada jogador acertou no troll NESTE quadro (defendidos ou não). */
  hitsBy: [number, number];
  /** No meio de um padrão (pancada, investida, pisão): não vira por conta própria. */
  busy: boolean;
}

/**
 * Casulo de coop_3 c2 (MECANICAS §7.1): 'idle' (à espera da separação) → 'warn' (aviso, segue quem ficou) →
 * 'held' (preso) → 'done'. Cai uma vez por tentativa da fase.
 */
export interface CocoonState {
  phase: 'idle' | 'warn' | 'held' | 'done';
  who: Pi;
  x: number;
  floor: number;
  /** Quadros separados no 'idle' (negativo = prazo extra depois de um passe que caiu). */
  apart: number;
  /** Quadros que faltam do aviso ou da prisão. */
  left: number;
  /** Quadros seguidos do parceiro na borda de saída. */
  away: number;
}

/** Por que o casulo abriu. Os três primeiros são resgate do parceiro. */
export type CocoonFree = 'lever' | 'cut' | 'pass' | 'time' | 'mateDown' | 'mateAway';

export interface CoopState {
  diff: CoopDifficulty;
  lives: number;
  pass?: Pass;
  passCooldown: [number, number];
  /** Quadros desde a última borda de RESERVA (satura em 255): pegada perfeita. */
  reservePressedAgo: [number, number];
  balloons: [Balloon | undefined, Balloon | undefined];
  /** Quadros até a volta (0 = nada pendente) e para onde. */
  respawn: [number, number];
  respawnAt: [RespawnAt, RespawnAt];
  stepLock: [number, number];
  /**
   * Pés de cada jogador no passo anterior (SEN4-01): o degrau testa o trecho varrido entre os dois passos, para
   * a queda rápida (ou um passo pulado na cena) não atravessar a cabeça do parceiro. NaN = sem amostra.
   */
  feetPrev: [number, number];
  cam: { left: number; waitFor?: Pi; pull: number; graceUsed: boolean };
  boss?: BossCoopState;
  cocoon: CocoonState;
  stats: CoopStats;
}

export type RespawnAt = 'none' | 'mate' | 'checkpoint';

export type CoopEvent =
  | { k: 'passThrow'; from: Pi; form: string }
  | { k: 'passDenied'; p: Pi; why: 'base' | 'cooldown' | 'mateDown' | 'dead' }
  | { k: 'passCatch'; to: Pi; form: string; perfect: boolean; dropPrev?: string }
  | { k: 'passDrop'; form: string; x: number; y: number }
  | { k: 'balloon'; owner: Pi; x: number; y: number }
  | { k: 'reviverShield'; by: Pi }
  | { k: 'revive'; owner: Pi; by: Pi; x: number; y: number }
  | { k: 'balloonPop'; owner: Pi }
  | { k: 'respawn'; p: Pi; at: 'mate' | 'checkpoint' }
  | { k: 'lifeLost'; left: number }
  | { k: 'wipe' }
  | { k: 'gameOver' }
  | { k: 'step'; top: Pi; base: Pi; vy: number; pushVy: number }
  | { k: 'camWait'; waitFor: Pi; f: number }
  | { k: 'camPull'; who: Pi }
  | { k: 'camAdvance'; left: number }
  | { k: 'bossTurn'; to: Pi }
  | { k: 'bossParry'; by: Pi }
  | { k: 'bossOpen'; f: number }
  | { k: 'cocoonWarn'; who: Pi; x: number; floor: number }
  | { k: 'cocoonCancel' }
  | { k: 'cocoonHold'; who: Pi; x: number; floor: number }
  | { k: 'cocoonFree'; who: Pi; by: Pi; why: CocoonFree };

// ---------------------------------------------------------------------------------------------
// Constantes (quadros a 60/s; px; px/f para o osso em voo)
// ---------------------------------------------------------------------------------------------

export const W = 1280;
export const JUMP_V = 580;
export const RESPAWN_F = 72; // RESPAWN_DELAY 1200 ms

export const LIVES: Record<CoopDifficulty, number> = { easy: 12, normal: 8, hard: 4 };
/** [balão dura, reanimar segurando, raio]. */
export const BAL: Record<CoopDifficulty, readonly [number, number, number]> = {
  easy: [600, 45, 80],
  normal: [480, 60, 72],
  hard: [360, 75, 64],
};
export const BALLOON_RISE = 0.5;
/**
 * Quanto o balão sobe (testes v1, S1-2: com 96 px e a distância medida do centro do vivo, reanimar de pé era
 * impossível). 48 px + distância até o CORPO do vivo (pés..cabeça, `reviveDist2`): de pé ao lado, o balão de
 * uma morte no chão fica a ~23 px da cabeça; o de água/queda (último chão firme − 48 − 48), a ~46 px.
 */
export const BALLOON_UP = 48;
export const BALLOON_ROAM = 160;
export const REVIVE_INVULN = 90;
export const REVIVER_INVULN = 30;

/** Passe de forma. */
export const G = 0.35;
export const T_MIN = 24;
export const T_MAX = 54;
export const R_CATCH = 44;
export const PERFECT_F = 8;
export const PASS_COOLDOWN = 45;
export const PASS_LATE = 40;
export const THROW_INVULN = 30;
export const PERFECT_INVULN = 60;
export const GUIDE_PX = 3;

/** Degrau. */
export const STEP_VY = -638; // −JUMP_V × 1,10
export const STEP_VY_CROUCH = -493; // −JUMP_V × 0,85
export const STEP_LOCK = 20;
/** Folga horizontal do degrau além das meias larguras (era −4; corpos de 30 px → janela de ±36 px). */
export const STEP_REACH = 6;

/** Câmera. */
export const PULL_F = 240;
export const CAM_GRACE = 60;
export const GRACE_BELOW = 120;
export const HURT_RECENT = 60;

/** Casulo (MECANICAS §7.1): separados por isto, ele avisa. */
export const COCOON_APART = 30;
/** Com a aranha na mão de quem subiu (caminho do passe, C2), espera isto antes de avisar. */
export const COCOON_GRACE = 300;
/** Aviso (sombra, fio e casulo descendo) antes de prender; nos últimos COCOON_DROP quadros ele cai (só desenho). */
export const COCOON_WARN = 60;
export const COCOON_DROP = 14;
/** Preso no máximo isto (15 s); parceiro parado na borda de saída por COCOON_AWAY também abre. */
export const COCOON_HOLD = 900;
export const COCOON_AWAY = 120;
/** Golpe no casulo só conta depois disto (o golpe que já estava no ar não abre sem querer). */
export const COCOON_CUT_MIN = 12;
/** Proteção de quem acabou de sair. */
export const COCOON_INVULN = 60;

/** Chefe. */
export const TURN_LOCK = 90;
export const TURN_ANIM = 18;
export const STUN = 120;
export const REFACE_F = 30;
export const NEAR_BOSS = 220;
export const PARRY: Record<CoopDifficulty, number> = { easy: 14, normal: 10, hard: 8 };
/** Passos mínimos entre dois toques de ATAQUE para o segundo contar como aparada (18 passos = 300 ms). */
export const PARRY_GAP = 18;
/** Passos de trava depois de um toque cuja janela fechou sem aparar (C20: 24 passos = 400 ms). */
export const PARRY_LOCK = 24;
export const BOSS_HP: Record<CoopDifficulty, number> = { easy: 28, normal: 36, hard: 44 };
export const BOSS_HIT_CAP = 3;

const SAT = 255;

// ---------------------------------------------------------------------------------------------
// Criação, cópia e resumo
// ---------------------------------------------------------------------------------------------

export function createCoopState(diff: CoopDifficulty, opts: { boss?: boolean; left?: number } = {}): CoopState {
  return {
    diff,
    lives: LIVES[diff],
    pass: undefined,
    passCooldown: [0, 0],
    reservePressedAgo: [SAT, SAT],
    balloons: [undefined, undefined],
    respawn: [0, 0],
    respawnAt: ['none', 'none'],
    stepLock: [0, 0],
    feetPrev: [NaN, NaN],
    cam: { left: opts.left ?? 0, waitFor: undefined, pull: 0, graceUsed: false },
    boss: opts.boss ? createBossCoop(diff) : undefined,
    cocoon: { phase: 'idle', who: 0, x: 0, floor: 0, apart: 0, left: 0, away: 0 },
    stats: {
      passes: 0,
      passDrops: 0,
      perfectCatches: 0,
      deaths: [0, 0],
      revives: 0,
      balloonPops: 0,
      wipes: 0,
      steps: 0,
      pulls: [0, 0],
      idleF: [0, 0],
      balloonF: [0, 0],
      outF: [0, 0],
      maxOutF: [0, 0],
    },
  };
}

export function createBossCoop(diff: CoopDifficulty): BossCoopState {
  return {
    target: 0,
    facing: -1,
    threat: [0, 0],
    attackAgo: [SAT, SAT],
    lastEdge: [SAT, SAT],
    parryLock: [0, 0],
    stun: 0,
    turning: 0,
    exposed: 0,
    sinceTurn: TURN_LOCK,
    behindF: 0,
    hp: BOSS_HP[diff],
    maxHp: BOSS_HP[diff],
  };
}

export function cloneCoop(s: CoopState): CoopState {
  return {
    ...s,
    pass: s.pass ? { ...s.pass } : undefined,
    passCooldown: [...s.passCooldown],
    reservePressedAgo: [...s.reservePressedAgo],
    balloons: [s.balloons[0] ? { ...s.balloons[0] } : undefined, s.balloons[1] ? { ...s.balloons[1] } : undefined],
    respawn: [...s.respawn],
    respawnAt: [...s.respawnAt],
    stepLock: [...s.stepLock],
    feetPrev: [...s.feetPrev],
    cam: { ...s.cam },
    boss: s.boss ? { ...s.boss, threat: [...s.boss.threat], attackAgo: [...s.boss.attackAgo], lastEdge: [...s.boss.lastEdge], parryLock: [...s.boss.parryLock] } : undefined,
    cocoon: { ...s.cocoon },
    stats: {
      ...s.stats,
      deaths: [...s.stats.deaths],
      pulls: [...s.stats.pulls],
      idleF: [...s.stats.idleF],
      balloonF: [...s.stats.balloonF],
      outF: [...s.stats.outF],
      maxOutF: [...s.stats.maxOutF],
    },
  };
}

type Val = number | boolean | string | null | undefined;

/** Lista plana de todos os campos de CoopState, na ordem declarada (entra no resumo do online). */
export function coopValues(s: CoopState): Val[] {
  const o = s.pass;
  const bal = (b?: Balloon): Val[] => (b ? [1, b.owner, b.x, b.y, b.originX, b.baseY, b.left, b.revive, b.shield] : [0]);
  const b = s.boss;
  const st = s.stats;
  return [
    s.diff,
    s.lives,
    ...(o ? [1, o.form, o.from, o.to, o.x, o.y, o.vx, o.vy, o.age, o.T] : [0]),
    ...s.passCooldown,
    ...s.reservePressedAgo,
    ...bal(s.balloons[0]),
    ...bal(s.balloons[1]),
    ...s.respawn,
    ...s.respawnAt,
    ...s.stepLock,
    ...s.feetPrev.map((f) => (Number.isNaN(f) ? -1 : f)),
    s.cam.left,
    s.cam.waitFor ?? -1,
    s.cam.pull,
    s.cam.graceUsed,
    ...(b ? [1, b.target, b.facing, ...b.threat, ...b.attackAgo, ...b.lastEdge, ...b.parryLock, b.stun, b.turning, b.exposed, b.sinceTurn, b.behindF, b.hp, b.maxHp] : [0]),
    s.cocoon.phase,
    s.cocoon.who,
    s.cocoon.x,
    s.cocoon.floor,
    s.cocoon.apart,
    s.cocoon.left,
    s.cocoon.away,
    st.passes,
    st.passDrops,
    st.perfectCatches,
    ...st.deaths,
    st.revives,
    st.balloonPops,
    st.wipes,
    st.steps,
    ...st.pulls,
    ...st.idleF,
    ...st.balloonF,
    ...st.outF,
    ...st.maxOutF,
  ];
}

/** Resumo de 32 bits do estado do coop (somar ao netState() da GameScene no online). */
export function hashCoop(s: CoopState): number {
  return hashValues(coopValues(s));
}

// ---------------------------------------------------------------------------------------------
// Ajudantes
// ---------------------------------------------------------------------------------------------

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const other = (p: Pi): Pi => (p === 0 ? 1 : 0);
const edge = (now: boolean, prev: boolean): boolean => now && !prev;
const dist2 = (a: CoopPoint, b: CoopPoint): number => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
};

/** Centro da caixa do jogador. */
export function center(v: CoopPlayerView): CoopPoint {
  return { x: v.x, y: v.feet - v.bodyH / 2 };
}

/** O corpo de alguém: pés, altura e x. */
export type CoopBody = Pick<CoopPlayerView, 'x' | 'feet' | 'bodyH'>;

/** Distância² do ponto ao corpo do jogador (segmento vertical dos pés à cabeça): o raio de reanimar. */
export function reviveDist2(v: CoopBody, b: CoopPoint): number {
  const y = clamp(b.y, v.feet - v.bodyH, v.feet);
  return dist2({ x: v.x, y }, b);
}

/**
 * Mira do passe: velocidades (px/f) para o osso sair de `from` e estar em `to` no quadro T, com o passo
 * discreto "vy += G; x += vx; y += vy" que stepPass usa.
 */
export function aimPass(from: CoopPoint, to: CoopPoint, fixedT?: number): { vx: number; vy: number; T: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.abs(dx) + Math.abs(dy) * 0.5;
  const T = fixedT ?? clamp(Math.round(dist / 9), T_MIN, T_MAX);
  return { vx: dx / T, vy: dy / T - (G * (T + 1)) / 2, T };
}

/** A cena suprime o golpe de `p` enquanto ele reanima o parceiro (o ATAQUE não "vaza"). */
export function suppressAttack(s: CoopState, p: Pi, at?: CoopBody): boolean {
  const b = s.balloons[other(p)];
  if (!b) return false;
  const r = BAL[s.diff][2];
  return b.revive > 0 || (!!at && reviveDist2(at, b) <= r * r);
}

function spendLife(s: CoopState, ev: CoopEvent[]): void {
  s.lives--;
  ev.push({ k: 'lifeLost', left: s.lives });
  if (s.lives <= 0) {
    ev.push({ k: 'gameOver' });
    s.lives = LIVES[s.diff];
  }
}

// ---------------------------------------------------------------------------------------------
// Vidas da dupla e osso-balão (MECANICAS §3)
// ---------------------------------------------------------------------------------------------

/**
 * Morte de `p` em `at` (ponto do balão). `mateAlive`: o parceiro está de pé neste quadro.
 * Exportada para testes; no jogo entra por lvl.died dentro de coopStep.
 */
export function coopDeath(s: CoopState, p: Pi, at: CoopPoint, mateAlive: boolean, ev: CoopEvent[]): void {
  const m = other(p);
  s.stats.deaths[p]++;
  if (!mateAlive || s.balloons[m]) {
    // Queda da dupla: só uma vida, os dois voltam no marco de controle.
    s.balloons = [undefined, undefined];
    s.respawn = [RESPAWN_F, RESPAWN_F];
    s.respawnAt = ['checkpoint', 'checkpoint'];
    s.stats.wipes++;
    ev.push({ k: 'wipe' });
    spendLife(s, ev);
    return;
  }
  const [dur] = BAL[s.diff];
  s.balloons[p] = { owner: p, x: at.x, y: at.y, originX: at.x, baseY: at.y, left: dur, revive: 0, shield: false };
  ev.push({ k: 'balloon', owner: p, x: at.x, y: at.y });
}

function stepBalloons(s: CoopState, v: [CoopPlayerView, CoopPlayerView], ev: CoopEvent[]): void {
  const [, need, r] = BAL[s.diff];
  for (const p of [0, 1] as Pi[]) {
    const b = s.balloons[p];
    if (!b) continue;
    if (b.y > b.baseY - BALLOON_UP) b.y = Math.max(b.baseY - BALLOON_UP, b.y - BALLOON_RISE);
    b.x = clamp(b.x + v[p].input.dirX, b.originX - BALLOON_ROAM, b.originX + BALLOON_ROAM);
    const m = other(p);
    const mv = v[m];
    const near = mv.alive && reviveDist2(mv, b) <= r * r;
    if (near && mv.input.attack) {
      if (b.revive === 0 && !b.shield) {
        b.shield = true;
        ev.push({ k: 'reviverShield', by: m });
      }
      b.revive++;
    } else b.revive = Math.max(0, b.revive - 2);
    if (b.revive >= need) {
      s.balloons[p] = undefined;
      s.stats.revives++;
      ev.push({ k: 'revive', owner: p, by: m, x: b.x, y: b.y });
      continue;
    }
    if (--b.left <= 0) {
      s.balloons[p] = undefined;
      s.stats.balloonPops++;
      s.respawn[p] = RESPAWN_F;
      s.respawnAt[p] = 'mate';
      ev.push({ k: 'balloonPop', owner: p });
      spendLife(s, ev);
    }
  }
}

function stepRespawn(s: CoopState, ev: CoopEvent[]): void {
  for (const p of [0, 1] as Pi[]) {
    if (s.respawn[p] <= 0) continue;
    if (--s.respawn[p] === 0) {
      const at = s.respawnAt[p];
      s.respawnAt[p] = 'none';
      ev.push({ k: 'respawn', p, at: at === 'checkpoint' ? 'checkpoint' : 'mate' });
    }
  }
}

function stepDeaths(s: CoopState, v: [CoopPlayerView, CoopPlayerView], lvl: CoopLevelView, ev: CoopEvent[]): void {
  const died = lvl.died;
  if (!died) return;
  let wiped = false;
  for (const p of [0, 1] as Pi[]) {
    const at = died[p];
    if (!at) continue;
    if (wiped) {
      s.stats.deaths[p]++;
      continue;
    }
    const m = other(p);
    const mateAlive = v[m].alive && !died[m];
    const before = s.stats.wipes;
    coopDeath(s, p, at, mateAlive, ev);
    wiped = s.stats.wipes > before;
  }
}

// ---------------------------------------------------------------------------------------------
// Passe de forma (MECANICAS §2)
// ---------------------------------------------------------------------------------------------

function stepPass(s: CoopState, v: [CoopPlayerView, CoopPlayerView], lvl: CoopLevelView, ev: CoopEvent[]): void {
  for (const p of [0, 1] as Pi[]) if (s.passCooldown[p] > 0 && !(s.pass && s.pass.from === p)) s.passCooldown[p]--;
  // 1) lançar: P1 antes de P2; o primeiro que lança fecha o quadro.
  if (!s.pass)
    for (const p of [0, 1] as Pi[]) {
      const me = v[p];
      const mate = v[other(p)];
      if (!edge(me.input.reserve, me.inputPrev.reserve)) continue;
      const why = !me.alive ? 'dead' : me.form === me.base ? 'base' : s.passCooldown[p] > 0 ? 'cooldown' : !mate.alive ? 'mateDown' : undefined;
      if (why) {
        ev.push({ k: 'passDenied', p, why });
        continue;
      }
      const c = center(me);
      const a = aimPass(c, center(mate));
      s.pass = { form: me.form, from: p, to: other(p), x: c.x, y: c.y, vx: a.vx, vy: a.vy, age: 0, T: a.T };
      ev.push({ k: 'passThrow', from: p, form: me.form });
      break;
    }
  // 2) voo
  const o = s.pass;
  if (!o) return;
  o.age++;
  const mate = v[o.to];
  if (o.age * 2 >= o.T && o.age < o.T && mate.alive) {
    // Guiado leve: mira de novo no parceiro com o tempo que falta, correção limitada por quadro.
    const want = aimPass(o, center(mate), o.T - o.age + 1);
    const lim = GUIDE_PX / o.T;
    o.vx += clamp(want.vx - o.vx, -lim, lim);
    o.vy += clamp(want.vy - o.vy, -lim, lim);
  }
  o.vy += G;
  o.x += o.vx;
  o.y += o.vy;
  if (mate.alive && dist2(o, center(mate)) <= R_CATCH * R_CATCH) {
    const perfect = s.reservePressedAgo[o.to] <= PERFECT_F;
    const dropPrev = mate.form !== mate.base ? mate.form : undefined;
    ev.push({ k: 'passCatch', to: o.to, form: o.form, perfect, ...(dropPrev ? { dropPrev } : {}) });
    s.passCooldown[o.from] = PASS_COOLDOWN;
    s.pass = undefined;
    s.stats.passes++;
    if (perfect) s.stats.perfectCatches++;
    return;
  }
  if (o.age > o.T + PASS_LATE || lvl.solidAt(o.x, o.y) || o.y > lvl.deathY) {
    ev.push({ k: 'passDrop', form: o.form, x: o.x, y: o.y });
    s.passCooldown[o.from] = PASS_COOLDOWN;
    s.pass = undefined;
    s.stats.passDrops++;
  }
}

// ---------------------------------------------------------------------------------------------
// Degrau (MECANICAS §4)
// ---------------------------------------------------------------------------------------------

function stepCheck(s: CoopState, v: [CoopPlayerView, CoopPlayerView], t: Pi): boolean {
  if (s.stepLock[t] > 0) return false;
  const top = v[t];
  const base = v[other(t)];
  if (!top.alive || !base.alive || top.vy <= 0) return false;
  const headY = base.feet - base.bodyH;
  // Janela vertical: 10 px abaixo da cabeça ou o que a queda anda num quadro (caindo rápido não "pula" a cabeça).
  // SEN4-01: além disso, teste varrido com os pés do passo anterior: se o trecho [feetPrev, feet] cruzou a faixa
  // da cabeça (passo pulado na cena, queda a 900 px/s), vale também.
  const prev = s.feetPrev[t];
  const swept = !Number.isNaN(prev) && prev <= headY + 4 && top.feet >= headY - 6;
  if (top.feet < headY - 6 || (top.feet > headY + Math.max(10, Math.ceil(top.vy / 60) + 4) && !swept)) return false;
  // Janela horizontal (testes v1, S2-2: com −4 px só ~1 em 3–7 pulos acionava): meia largura dos dois + STEP_REACH.
  if (Math.abs(top.x - base.x) > (top.bodyW + base.bodyW) / 2 + STEP_REACH) return false;
  // Testes v1, volta 2 (S2-4): sem degrau aéreo. Com a base no ar (pulo + degrau + pulo duplo) a dupla passava o
  // paredão h5 sem a forma; só vale com a base pisando no chão (o degrau normal segue chegando a h3,5).
  if (!base.grounded) return false;
  return true;
}

function stepStep(s: CoopState, v: [CoopPlayerView, CoopPlayerView], ev: CoopEvent[]): void {
  const ok: [boolean, boolean] = [stepCheck(s, v, 0), stepCheck(s, v, 1)];
  for (const p of [0, 1] as Pi[]) if (s.stepLock[p] > 0) s.stepLock[p]--;
  // Os dois ao mesmo tempo (erro numérico): vale o mais alto (menor feet), depois P1.
  let t: Pi | undefined = ok[0] ? 0 : ok[1] ? 1 : undefined;
  if (ok[0] && ok[1] && v[1].feet < v[0].feet) t = 1;
  if (t !== undefined) {
    const base = v[other(t)];
    const vy = base.grounded && base.input.down ? STEP_VY_CROUCH : STEP_VY;
    s.stepLock[t] = STEP_LOCK;
    s.stats.steps++;
    // pushVy fica no evento (sempre 0 agora: só havia empurrão no degrau aéreo).
    ev.push({ k: 'step', top: t, base: other(t), vy, pushVy: 0 });
  }
  for (const p of [0, 1] as Pi[]) s.feetPrev[p] = v[p].alive ? v[p].feet : NaN;
}

// ---------------------------------------------------------------------------------------------
// Câmera da dupla (MECANICAS §5)
// ---------------------------------------------------------------------------------------------

function advance(s: CoopState, lvl: CoopLevelView, ev: CoopEvent[]): void {
  s.cam.left = (lvl.screenIdx + 1) * W;
  s.cam.waitFor = undefined;
  s.cam.pull = 0;
  s.cam.graceUsed = false;
  ev.push({ k: 'camAdvance', left: s.cam.left });
}

function stepCam(s: CoopState, v: [CoopPlayerView, CoopPlayerView], lvl: CoopLevelView, ev: CoopEvent[]): void {
  // Último cenário: a borda é a meta da fase (a cena decide); a câmera não avança.
  if (lvl.screenIdx >= lvl.screens - 1) {
    s.cam.waitFor = undefined;
    s.cam.pull = 0;
    return;
  }
  const [a, b] = lvl.edgeReached;
  if (a && b) return advance(s, lvl, ev);
  if (!a && !b) {
    s.cam.waitFor = undefined;
    s.cam.pull = 0;
    return;
  }
  const late: Pi = a ? 1 : 0;
  if (s.cam.waitFor !== late) {
    s.cam.waitFor = late;
    s.cam.pull = PULL_F;
    s.cam.graceUsed = false;
    ev.push({ k: 'camWait', waitFor: late, f: s.cam.pull });
  }
  if (s.cam.pull <= GRACE_BELOW && !s.cam.graceUsed && v[late].hurtAgo < HURT_RECENT) {
    s.cam.pull += CAM_GRACE;
    s.cam.graceUsed = true;
  }
  s.cam.pull--;
  if (s.cam.pull > 0 && s.cam.pull % 60 === 0) ev.push({ k: 'camWait', waitFor: late, f: s.cam.pull });
  if (s.cam.pull <= 0) {
    s.stats.pulls[late]++;
    ev.push({ k: 'camPull', who: late });
    // O balão do atrasado vai junto (mantém left e revive).
    const bl = s.balloons[late];
    const m = v[other(late)];
    if (bl) {
      bl.x = bl.originX = m.x - 32 * m.facing;
      bl.y = m.feet - m.bodyH - 48;
      bl.baseY = bl.y + BALLOON_UP;
    }
    advance(s, lvl, ev);
  }
}

// ---------------------------------------------------------------------------------------------
// Casulo (MECANICAS §7.1)
// ---------------------------------------------------------------------------------------------

/** Preso no casulo agora: a cena zera os comandos dele e o protege de dano. */
export const cocooned = (s: CoopState, p: Pi): boolean => s.cocoon.phase === 'held' && s.cocoon.who === p;

/** Pés nesta folga do alto do paredão (ou acima dele, nos galhos) contam como "em cima". */
const COCOON_TOP = 8;
/** "Embaixo": pés pelo menos isto abaixo do alto do paredão. */
const COCOON_BELOW = 100;

function stepCocoon(s: CoopState, v: [CoopPlayerView, CoopPlayerView], lvl: CoopLevelView, ev: CoopEvent[]): void {
  const c = s.cocoon;
  if (c.phase === 'done') return;
  const cv = lvl.cocoon;
  const died = (p: Pi) => !v[p].alive || !!lvl.died?.[p];
  if (c.phase === 'held') {
    const m = other(c.who);
    c.left--;
    c.away = cv?.away[m] ? c.away + 1 : 0;
    // A ordem é a prioridade: resgate do parceiro antes das saídas de segurança.
    const why: CocoonFree | undefined = cv?.lever
      ? 'lever'
      : cv?.cut[m] && COCOON_HOLD - c.left >= COCOON_CUT_MIN
        ? 'cut'
        : ev.some((e) => e.k === 'passCatch' && e.to === c.who)
          ? 'pass'
          : died(m)
            ? 'mateDown'
            : !cv || c.away >= COCOON_AWAY
              ? 'mateAway'
              : c.left <= 0 || died(c.who)
                ? 'time'
                : undefined;
    if (!why) return;
    c.phase = 'done';
    c.left = c.away = 0;
    ev.push({ k: 'cocoonFree', who: c.who, by: m, why });
    return;
  }
  const up = (p: Pi) => !!cv && v[p].feet <= cv.top + COCOON_TOP;
  const below = (p: Pi) => !!cv && v[p].feet >= cv.top + COCOON_BELOW && v[p].x < cv.wallX;
  const back = () => {
    if (c.phase === 'warn') ev.push({ k: 'cocoonCancel' });
    c.phase = 'idle';
    c.apart = c.left = 0;
  };
  if (!cv || cv.lit || died(0) || died(1)) return back();
  if (c.phase === 'warn') {
    const m = other(c.who);
    const me = v[c.who];
    // O parceiro desceu, a aranha chegou (ou está a caminho) ou quem ficou também subiu: ninguém ficou para trás.
    if (cv.climb[c.who] || cv.passClimb || (v[m].grounded && !up(m)) || (me.grounded && !below(c.who))) return back();
    c.x = me.x;
    if (c.left > 0) c.left--;
    // Só prende no chão (pulo e escada terminam antes).
    if (c.left > 0 || !me.grounded) return;
    c.phase = 'held';
    c.x = me.x;
    c.floor = me.feet;
    c.left = COCOON_HOLD;
    c.away = 0;
    ev.push({ k: 'cocoonHold', who: c.who, x: c.x, floor: c.floor });
    return;
  }
  // idle: um no alto do paredão, o outro no fundo.
  if (ev.some((e) => e.k === 'passDrop')) c.apart = COCOON_APART - COCOON_GRACE;
  if (cv.passClimb) c.apart = Math.min(c.apart, 0);
  const stay: Pi | undefined = up(0) && v[0].x >= cv.wallX && below(1) ? 1 : up(1) && v[1].x >= cv.wallX && below(0) ? 0 : undefined;
  if (stay === undefined || cv.climb[stay]) {
    c.apart = Math.min(c.apart, 0);
    return;
  }
  if (cv.passClimb) return;
  c.apart++;
  if (c.apart < (cv.climb[other(stay)] ? COCOON_GRACE : COCOON_APART) || !v[stay].grounded) return;
  c.phase = 'warn';
  c.who = stay;
  c.x = v[stay].x;
  c.floor = v[stay].feet;
  c.apart = 0;
  c.left = COCOON_WARN;
  ev.push({ k: 'cocoonWarn', who: stay, x: c.x, floor: c.floor });
}

// ---------------------------------------------------------------------------------------------
// Chefe: Troll do Vau (MECANICAS §6)
// ---------------------------------------------------------------------------------------------

function sideOf(b: BossCoopState, bv: BossView, x: number): 'front' | 'back' {
  return Math.sign(x - bv.x) === b.facing ? 'front' : 'back';
}

export function stepBossCoop(
  b: BossCoopState,
  v: [CoopPlayerView, CoopPlayerView],
  bv: BossView,
  ev: CoopEvent[],
  diff: CoopDifficulty = 'normal',
): void {
  for (const p of [0, 1] as Pi[]) {
    b.threat[p] -= b.threat[p] >> 6;
    if (v[p].alive && Math.abs(v[p].x - bv.x) < NEAR_BOSS) b.threat[p] += 1;
    b.threat[p] += 3 * bv.hitsBy[p];
    // Apertar sem parar não apara: o toque só abre a janela se o anterior foi há mais de PARRY_GAP passos
    // (o mesmo filtro de 300 ms do contra da história, Fighter.pressAttack).
    // C20: e um toque cuja janela fechou sem aparar trava o próximo por PARRY_LOCK passos (bater num ritmo
    // constante não apara mais por acaso; quem lê o aviso e toca uma vez segue aparando).
    b.lastEdge[p] = Math.min(SAT, b.lastEdge[p] + 1);
    if (edge(v[p].input.attack, v[p].inputPrev.attack)) {
      b.attackAgo[p] = b.lastEdge[p] > PARRY_GAP && b.parryLock[p] === 0 ? 0 : SAT;
      b.lastEdge[p] = 0;
    } else {
      b.attackAgo[p] = Math.min(SAT, b.attackAgo[p] + 1);
      if (b.attackAgo[p] === PARRY[diff] + 1) b.parryLock[p] = PARRY_LOCK + 1;
    }
    if (b.parryLock[p] > 0) b.parryLock[p]--;
  }
  if (b.exposed > 0) b.exposed--;
  if (b.stun > 0) {
    b.stun--;
    return;
  }
  if (b.turning > 0) {
    if (--b.turning === 0) b.facing = b.facing === 1 ? -1 : 1;
    return;
  }
  b.sinceTurn++;
  if (bv.busy) return;
  const turnTo = (p: Pi) => {
    const want = v[p].x < bv.x ? -1 : 1;
    b.sinceTurn = 0;
    b.behindF = 0;
    if (want !== b.facing) {
      b.turning = TURN_ANIM;
      ev.push({ k: 'bossTurn', to: p });
    }
  };
  const o = other(b.target);
  if (v[o].alive && (b.threat[o] > b.threat[b.target] + 20 || !v[b.target].alive) && b.sinceTurn >= TURN_LOCK) {
    b.target = o;
    return turnTo(o);
  }
  // Mesmo alvo nas costas: volta a encarar (proposta do arquiteto, ver cabeçalho).
  const t = v[b.target];
  b.behindF = t.alive && sideOf(b, bv, t.x) === 'back' ? b.behindF + 1 : 0;
  if (b.behindF >= REFACE_F) turnTo(b.target);
}

/** A cena (coopboss.ts) chama no quadro do impacto de uma pancada do troll no jogador `p`. */
export function bossImpact(b: BossCoopState, p: Pi, diff: CoopDifficulty, ev: CoopEvent[]): 'parry' | 'hit' {
  if (b.attackAgo[p] <= PARRY[diff]) {
    // O toque foi usado: a janela não "fecha sem aparar" (não trava).
    b.attackAgo[p] = SAT;
    b.stun = STUN;
    ev.push({ k: 'bossParry', by: p });
    ev.push({ k: 'bossOpen', f: STUN });
    return 'parry';
  }
  return 'hit';
}

/** Fim de investida etc.: costas expostas por `f` quadros (dano ×1 de qualquer lado). */
export function bossExpose(b: BossCoopState, f: number, ev: CoopEvent[]): void {
  b.exposed = Math.max(b.exposed, f);
  ev.push({ k: 'bossOpen', f });
}

/** Dano que um golpe faria no troll (0 = defendido: faísca + empurrão). `base` já em golpes-base. */
export function bossDamage(b: BossCoopState, bv: BossView, from: { x: number; y: number; vy: number }, base: number): number {
  const dmg = Math.min(BOSS_HIT_CAP, base);
  if (b.turning > 0 || b.exposed > 0) return dmg;
  const behind = sideOf(b, bv, from.x) === 'back';
  const above = from.vy > 0 && from.y < bv.top + 20;
  if (b.stun > 0 && behind) return dmg * 2;
  return behind || above ? dmg : 0;
}

/** Aplica o golpe e devolve o dano feito. */
export function bossHit(b: BossCoopState, bv: BossView, from: { x: number; y: number; vy: number }, base: number): number {
  const d = bossDamage(b, bv, from, base);
  b.hp = Math.max(0, b.hp - d);
  return d;
}

/** Parte da barra (0, 1, 2) — mesma divisão em 3 de boss.ts. */
export function bossStage(b: BossCoopState): 0 | 1 | 2 {
  const lost = b.maxHp - b.hp;
  return lost * 3 >= b.maxHp * 2 ? 2 : lost * 3 >= b.maxHp ? 1 : 0;
}

// ---------------------------------------------------------------------------------------------
// Entrada única por quadro
// ---------------------------------------------------------------------------------------------

function stepStats(s: CoopState, v: [CoopPlayerView, CoopPlayerView]): void {
  const st = s.stats;
  for (const p of [0, 1] as Pi[]) {
    const pv = v[p];
    const i = pv.input;
    if (pv.alive && !cocooned(s, p) && !i.reserve && !i.attack && !i.jump && !i.down && i.dirX === 0) st.idleF[p]++;
    if (s.balloons[p]) st.balloonF[p]++;
    const out = !!s.balloons[p] || s.respawn[p] > 0;
    st.outF[p] = out ? st.outF[p] + 1 : 0;
    if (st.outF[p] > st.maxOutF[p]) st.maxOutF[p] = st.outF[p];
  }
}

/**
 * Um passo da simulação do coop (chamar uma vez por passo fixo, depois da física dos lutadores).
 * Ordem: RESERVA recente → voltas pendentes → balões → mortes do quadro → passe → degrau → casulo → câmera →
 * chefe → métricas. Muda `s` no lugar e devolve os eventos do quadro, na ordem em que aconteceram.
 */
export function coopStep(s: CoopState, v: [CoopPlayerView, CoopPlayerView], lvl: CoopLevelView): CoopEvent[] {
  const ev: CoopEvent[] = [];
  for (const p of [0, 1] as Pi[])
    s.reservePressedAgo[p] = edge(v[p].input.reserve, v[p].inputPrev.reserve) ? 0 : Math.min(SAT, s.reservePressedAgo[p] + 1);
  stepRespawn(s, ev);
  stepBalloons(s, v, ev);
  stepDeaths(s, v, lvl, ev);
  stepPass(s, v, lvl, ev);
  stepStep(s, v, ev);
  stepCocoon(s, v, lvl, ev);
  stepCam(s, v, lvl, ev);
  if (s.boss && lvl.boss) stepBossCoop(s.boss, v, lvl.boss, ev, s.diff);
  stepStats(s, v);
  return ev;
}
