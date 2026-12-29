/**
 * Contas do cavaleiro do voo (sem Phaser, testadas em riderpose.test.ts): em que quadro a montaria
 * está, onde fica o assento em cada quadro, a reação do tiro e o ponto de onde o tiro nasce.
 *
 * Posições de assento e rédea em px do quadro de 192 das folhas originais. Posições de boca/ferrão
 * em px da tela, relativas ao centro da montaria.
 */
export type Pact = 'bat' | 'bee';

/** Um quadro de folha da montaria. */
export interface BeastFrame {
  sheet: 'idle' | 'attack';
  i: number;
}

/** Quadros do cavaleiro (mesma ordem da folha `rider_*`). */
export const POSE = { base: 0, heavy: 1, light: 2, climb: 3, dive: 4, shot: 5, scream: 6, hurt: 7 } as const;

/** Assento (bacia do cavaleiro) em cada quadro: acompanha o dorso sem suavizar. */
const SEAT: Record<Pact, Record<BeastFrame['sheet'], ReadonlyArray<readonly [number, number]>>> = {
  bat: {
    idle: [[83, 75], [83, 71], [83, 71], [83, 73], [84, 76], [85, 78]],
    attack: [[85, 77], [81, 72], [80, 71], [82, 74]],
  },
  bee: {
    idle: [[75, 77], [74, 78], [75, 78], [74, 80], [75, 79], [74, 80], [75, 79], [74, 78]],
    attack: [],
  },
};

/** Onde a rédea prende: canto da boca do morcego, base das antenas da abelha. */
const BIT: Record<Pact, Record<BeastFrame['sheet'], ReadonlyArray<readonly [number, number]>>> = {
  bat: {
    idle: [[107, 97], [106, 96], [107, 96], [107, 97], [108, 98], [109, 99]],
    attack: [[109, 103], [102, 93], [99, 92], [98, 97]],
  },
  bee: {
    idle: [[103, 78], [102, 80], [102, 80], [101, 80], [103, 79], [104, 79], [105, 78], [105, 77]],
    attack: [],
  },
};

export const seatOf = (pact: Pact, f: BeastFrame): readonly [number, number] => SEAT[pact][f.sheet][f.i];
export const bitOf = (pact: Pact, f: BeastFrame): readonly [number, number] => BIT[pact][f.sheet][f.i];
export const frameCount = (pact: Pact, sheet: BeastFrame['sheet']): number => SEAT[pact][sheet].length;

/** Reação de cada montaria ao atirar (ms, px e graus). */
export const KICK = {
  bat: { recoil: 4, recoilMs: 110, turn: 0, holdMs: 0, turnMs: 0, flashMs: 70 },
  bee: { recoil: 3, recoilMs: 140, turn: -14, holdMs: 40, turnMs: 200, flashMs: 60 },
} as const;

/** Duração do ciclo de tiro do morcego; depois dela a asa volta à batida normal no quadro 5. */
export const BAT_SHOT_MS = 230;
/** O grito segura a boca escancarada por este tempo. */
export const SCREAM_MS = 260;
/** Volta do golpe levado. */
export const HURT_MS = 220;

/** Quadro do morcego `t` ms depois do tiro (a boca já nasce aberta), ou null se já acabou. */
export function batShotFrame(t: number): BeastFrame | null {
  if (t < 0 || t >= BAT_SHOT_MS) return null;
  if (t < 60) return { sheet: 'attack', i: 2 };
  if (t < 100) return { sheet: 'attack', i: 1 };
  return { sheet: 'idle', i: t < 145 ? 3 : 4 };
}

/** 1 no instante 0, 0 em `ms` (rápido no começo). */
const easeBack = (t: number, ms: number): number => (t < 0 || t >= ms ? 0 : (1 - t / ms) ** 2);

/** Recuo (px) e giro (graus) do desenho `t` ms depois do tiro. */
export function kick(pact: Pact, t: number): { x: number; angle: number } {
  const k = KICK[pact];
  const x = -k.recoil * easeBack(t, k.recoilMs);
  const angle = !k.turn || t < 0 ? 0 : t < k.holdMs ? k.turn : k.turn * easeBack(t - k.holdMs, k.turnMs - k.holdMs);
  return { x: x || 0, angle: angle || 0 };
}

/** Batidas de asa por segundo (em quadros) conforme a manobra; 0 = plana, segurando a asa aberta. */
export function flapRate(pact: Pact, mx: number, my: number): number {
  if (my < -0.3) return 18;
  if (my > 0.3) return pact === 'bat' ? 0 : 8;
  if (mx > 0.2) return 14;
  if (mx < -0.2) return pact === 'bat' ? 8 : 10;
  return pact === 'bat' ? 10 : 12;
}

/** Golpe levado: recua, empina e volta passando um pouco do ponto. */
export function hurtKick(t: number): { x: number; angle: number } {
  if (t < 0 || t >= HURT_MS) return { x: 0, angle: 0 };
  const p = t / HURT_MS - 1;
  const left = -(2.7 * p * p * p + 1.7 * p * p);
  return { x: -10 * left, angle: -10 * left };
}

/** Aproximação que não depende do FPS (`tau` em segundos). */
export const approach = (from: number, to: number, dt: number, tau: number): number => to + (from - to) * Math.exp(-dt / tau);

/** Balanço vertical do desenho no ar. */
export const bob = (time: number): number => Math.sin(time / 160) * 4;

/** De onde sai o tiro (px da tela, a partir do centro, com a montaria reta) e o centro do clarão. */
const MUZZLE: Record<Pact, { shot: readonly [number, number]; flash: readonly [number, number] }> = {
  bat: { shot: [40, -6], flash: [29, -6] },
  bee: { shot: [30, 35], flash: [21, 36] },
};

const turn = (x: number, y: number, deg: number): { x: number; y: number } => {
  const a = (deg * Math.PI) / 180;
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
};

/** Nascimento do tiro, com a inclinação (graus) e o balanço de agora. */
export function muzzlePoint(pact: Pact, tilt: number, sway: number): { x: number; y: number } {
  const p = turn(...MUZZLE[pact].shot, tilt);
  return { x: p.x, y: p.y + sway };
}

/**
 * Centro do clarão dentro do grupo que gira (px da tela). Desconta o recuo e o golpe do instante
 * do tiro, para aparecer na boca/ferrão já na posição em que o projétil nasce.
 */
export function flashPoint(pact: Pact): { x: number; y: number } {
  const k = KICK[pact];
  const [x, y] = MUZZLE[pact].flash;
  return turn(x + k.recoil, y, -k.turn);
}
