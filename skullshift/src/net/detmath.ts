/**
 * Seno e cosseno determinísticos para a REGRA do jogo online (lockstep). `Math.sin`/`Math.cos` não têm
 * resultado fixado pela especificação do JavaScript: V8 (Chrome) e JavaScriptCore (Safari) podem diferir
 * no último bit, e no lockstep um bit diferente vira desync. Aqui só há `+`, `-`, `*`, `%` e `Math.round`
 * (exatos pelo IEEE 754, iguais em qualquer motor): redução de faixa em quartos de volta
 * (Cody-Waite, π/2 em duas partes) e polinômio de Taylor de grau 7 (seno) e 8 (cosseno) em |r| ≤ π/4.
 * Erro < 1e-6 contra `Math.sin` para |x| até ~1e6. Efeito só visual pode continuar com `Math.sin`.
 */

const TWO_OVER_PI = 0.6366197723675814;
/** π/2 = PIO2_HI + PIO2_LO; PIO2_HI tem os últimos bits zerados, então k * PIO2_HI é exato. */
const PIO2_HI = 1.5707963267341256;
const PIO2_LO = 6.077100506506192e-11;

const S3 = -1 / 6;
const S5 = 1 / 120;
const S7 = -1 / 5040;
const C2 = -1 / 2;
const C4 = 1 / 24;
const C6 = -1 / 720;
const C8 = 1 / 40320;

const sinPoly = (r: number): number => {
  const z = r * r;
  return r + r * z * (S3 + z * (S5 + z * S7));
};
const cosPoly = (r: number): number => {
  const z = r * r;
  return 1 + z * (C2 + z * (C4 + z * (C6 + z * C8)));
};

/** Quarto de volta (0 a 3) e resto em [-π/4, π/4]. */
function reduce(x: number): [number, number] {
  const k = Math.round(x * TWO_OVER_PI);
  const r = x - k * PIO2_HI - k * PIO2_LO;
  return [((k % 4) + 4) % 4, r];
}

/** Seno determinístico (mesmo resultado em todo motor). */
export function dsin(x: number): number {
  const [q, r] = reduce(x);
  return q === 0 ? sinPoly(r) : q === 1 ? cosPoly(r) : q === 2 ? -sinPoly(r) : -cosPoly(r);
}

/** Cosseno determinístico (mesmo resultado em todo motor). */
export function dcos(x: number): number {
  const [q, r] = reduce(x);
  return q === 0 ? cosPoly(r) : q === 1 ? -sinPoly(r) : q === 2 ? -cosPoly(r) : sinPoly(r);
}

const PI = 3.141592653589793;

/** Suave na ida e na volta (a mesma curva de `Phaser.Math.Easing.Sine.InOut`), de 0 a 1, determinística. */
export function easeInOut(v: number): number {
  if (v <= 0) return 0;
  if (v >= 1) return 1;
  return 0.5 - 0.5 * dcos(PI * v);
}

/**
 * Onda triangular inteira de −2 a 2 com período de 188 quadros (o ritmo do antigo `sin(ms / 500)`):
 * balanço dos caixotes que boiam, por quadro do passo fixo.
 */
export const BOB_PERIOD = 188;
export function triBob(f: number): number {
  const t = ((Math.round(f) % BOB_PERIOD) + BOB_PERIOD) % BOB_PERIOD;
  const half = BOB_PERIOD / 2;
  const v = t < half ? t : BOB_PERIOD - t; // 0 a 94
  return Math.round((v * 4) / half) - 2;
}
