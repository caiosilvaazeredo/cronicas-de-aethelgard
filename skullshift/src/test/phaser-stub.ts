/**
 * Phaser de mentira para testes de dados no Node (sem navegador). Qualquer acesso devolve uma
 * classe/função vazia, então módulos que só usam o Phaser dentro de funções podem ser importados.
 * As contas de Phaser.Math que a lógica do jogo usa são de verdade.
 */
const make = (extra: Record<PropertyKey, unknown> = {}): unknown =>
  new Proxy(function () {}, {
    get: (_t, k) => (k in extra ? extra[k] : k === 'prototype' ? {} : k === Symbol.toPrimitive ? () => 0 : make()),
    apply: () => make(),
    construct: () => make() as object,
  });
const MathReal = {
  Clamp: (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)),
  Between: (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1)),
  Linear: (a: number, b: number, t: number) => a + (b - a) * t,
  Wrap: (v: number, a: number, b: number) => {
    const r = b - a;
    return a + ((((v - a) % r) + r) % r);
  },
  DegToRad: (d: number) => (d * Math.PI) / 180,
  RadToDeg: (r: number) => (r * 180) / Math.PI,
  Distance: { Between: (x1: number, y1: number, x2: number, y2: number) => Math.hypot(x2 - x1, y2 - y1) },
};
const Phaser = make({ Math: make(MathReal) });
export default Phaser;
