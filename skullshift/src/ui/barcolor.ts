/** Trilho vazio das barras de chefe. */
export const BAR_TRACK = 0x3a2a44;

const lin = (v: number): number => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = (c: number): number => 0.2126 * lin(((c >> 16) & 255) / 255) + 0.7152 * lin(((c >> 8) & 255) / 255) + 0.0722 * lin((c & 255) / 255);

/** Contraste entre duas cores (1 a 21, conta do WCAG). */
export function contrast(a: number, b: number): number {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Clareia `color` aos poucos, sem mudar o tom, até ter pelo menos `min`:1 contra o fundo. */
export function liftColor(color: number, bg: number, min = 3): number {
  for (let k = 0; k <= 20; k++) {
    const mix = (s: number) => Math.round(((color >> s) & 255) * (1 - k / 20) + 255 * (k / 20)) << s;
    const c = mix(16) | mix(8) | mix(0);
    if (contrast(c, bg) >= min) return c;
  }
  return 0xffffff;
}
