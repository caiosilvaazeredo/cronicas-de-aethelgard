/**
 * Contas puras do cenário do voo (sem Phaser): quando cada acontecimento começa, onde está e de que
 * cor é, sempre a partir do andamento da rolagem (0 a 1). Testes em scenery-math.test.ts.
 */

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
/** 0 antes de a, 1 depois de b, reto no meio. */
export const ramp = (p: number, a: number, b: number): number => clamp01((p - a) / (b - a));

/** Mistura duas cores 0xRRGGBB. */
export function mixColor(a: number, b: number, t: number): number {
  const ch = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t) << s;
  return ch(16) | ch(8) | ch(0);
}

// ---------- tempestade ----------

/** Aviso antes de cada raio e tempo em que ele machuca (ms). */
export const BOLT_WARN = 1000;
export const BOLT_HIT = 180;
/** Depois de machucar, o raio ainda se apaga por um instante. */
export const BOLT_FADE = 140;
/** Meia largura da coluna do raio (px). */
export const BOLT_HALF = 28;
/** Distância entre os dois raios de um par (px). */
export const BOLT_PAIR = 260;

/** 'far' = longe, só para ensinar; 'player' = onde o jogador estava no aviso; 'pair' = um de cada lado. */
export type BoltAim = 'far' | 'player' | 'pair';
export const BOLTS: ReadonlyArray<{ p: number; aim: BoltAim }> = [
  { p: 0.18, aim: 'far' },
  { p: 0.3, aim: 'player' },
  { p: 0.41, aim: 'player' },
  { p: 0.53, aim: 'pair' },
  { p: 0.64, aim: 'player' },
  { p: 0.84, aim: 'pair' },
];

/** Onde caem os raios, em x de tela (px), dentro da faixa visível [l, r]. */
export function boltXs(aim: BoltAim, player: number, l: number, r: number): number[] {
  const fit = (x: number, m: number) => Math.round(Math.min(r - m, Math.max(l + m, x)));
  if (aim === 'far') {
    // Do lado mais distante do jogador.
    return [player - l > r - player ? l + 110 : r - 110];
  }
  if (aim === 'player') return [fit(player, 50)];
  const c = fit(player, 50 + BOLT_PAIR / 2);
  return [c - BOLT_PAIR / 2, c + BOLT_PAIR / 2];
}

export type BoltPhase = 'warn' | 'hit' | 'fade' | 'off';
export function boltPhase(ms: number): BoltPhase {
  if (ms < BOLT_WARN) return 'warn';
  if (ms < BOLT_WARN + BOLT_HIT) return 'hit';
  return ms < BOLT_WARN + BOLT_HIT + BOLT_FADE ? 'fade' : 'off';
}

// ---------- entardecer ----------

interface DuskStop {
  p: number;
  top: number;
  low: number;
  alpha: number;
}
const DUSK: readonly DuskStop[] = [
  { p: 0, top: 0xffd9a0, low: 0xffb070, alpha: 0.12 },
  { p: 0.4, top: 0x8a62c4, low: 0xff9478, alpha: 0.5 },
  { p: 0.7, top: 0x3a2f7a, low: 0xd05a80, alpha: 0.64 },
  { p: 1, top: 0x0b1030, low: 0x1c2050, alpha: 0.66 },
];
/** Cores do véu do entardecer: em cima, embaixo e a força. */
export function duskAt(p: number): { top: number; low: number; alpha: number } {
  p = clamp01(p);
  const i = Math.max(1, DUSK.findIndex((s) => p <= s.p));
  const a = DUSK[i - 1];
  const b = DUSK[i];
  const t = ramp(p, a.p, b.p);
  return { top: mixColor(a.top, b.top, t), low: mixColor(a.low, b.low, t), alpha: a.alpha + (b.alpha - a.alpha) * t };
}
/** Altura do sol: desce e some embaixo da tela antes de a noite fechar. */
export const sunY = (p: number): number => Math.round(190 + 640 * ramp(p, 0, 0.86));

// ---------- rota do vento ----------

export const WIND_W = 320;
/** Empurrão do vento (px/s): menos da metade da velocidade da montaria mais lenta. */
export const WIND_PUSH = 120;
/** Correntes presas ao mundo: x da borda esquerda e sentido (-1 sobe, 1 desce). */
export const WINDS: ReadonlyArray<{ x: number; dir: -1 | 1 }> = [
  { x: 1000, dir: -1 },
  { x: 1820, dir: 1 },
  { x: 2640, dir: -1 },
  { x: 4000, dir: 1 },
  { x: 4320, dir: -1 },
];
/** Corrente em que o x do mundo está (ou nenhuma). */
export const windAt = (x: number) => WINDS.find((c) => x >= c.x && x < c.x + WIND_W);
/** Correntes que aparecem na tela [l, r]. */
export const windSeen = (c: { x: number }, l: number, r: number): boolean => c.x + WIND_W > l - 20 && c.x < r + 20;

// ---------- palácio do rei ----------

/** x de tela do centro do palácio: entra pela direita e para no meio quando a rolagem acaba. */
export function palaceX(p: number, center: number, halfView: number, width: number): number {
  return Math.round(center + (halfView + width / 2 + 20) * (1 - ramp(p, 0.55, 1)));
}
/** Quantos grupos de janelas já acenderam (0 a 4). */
export const windowsLit = (p: number): number => [0.7, 0.8, 0.9, 0.99].filter((w) => p >= w).length;

// ---------- Diabrete ----------

/** Travessias da sombra: quando, quanto dura (s) e para que lado. */
export const SHADES: ReadonlyArray<{ p: number; secs: number; dir: -1 | 1 }> = [
  { p: 0.4, secs: 5, dir: -1 },
  { p: 0.82, secs: 3.2, dir: 1 },
];
