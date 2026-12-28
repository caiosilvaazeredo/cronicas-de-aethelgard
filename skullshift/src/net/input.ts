/**
 * Comandos de um quadro empacotados em 16 bits: é só isso que vai pela rede (2 bytes por quadro).
 * O movimento analógico vira 15 níveis (-7..7), igual nos dois computadores.
 * (Sem import do Phaser: o mesmo formato de Intent de src/game/controls.ts.)
 */
export interface NetIntent {
  move: number;
  jump: boolean;
  guard: boolean;
  attack: boolean;
  pick: boolean;
  crouch: boolean;
  jumpHeld: boolean;
  sprint: boolean;
  attackHeld?: boolean;
  up?: boolean;
  reserve?: boolean;
  climb?: boolean;
}

const FLAGS = ['jump', 'guard', 'attack', 'pick', 'crouch', 'jumpHeld', 'sprint', 'attackHeld', 'up', 'reserve', 'climb'] as const;
const OPTIONAL = new Set(['attackHeld', 'up', 'reserve', 'climb']);
const LEVELS = 7;

export const emptyIntentPure = (): NetIntent => ({ move: 0, jump: false, guard: false, attack: false, pick: false, crouch: false, jumpHeld: false, sprint: false });

export function packIntent(i: NetIntent): number {
  const m = Math.max(-LEVELS, Math.min(LEVELS, Math.round(i.move * LEVELS)));
  let bits = m & 0xf; // complemento de 2 em 4 bits: parado = 0
  FLAGS.forEach((k, n) => {
    if (i[k]) bits |= 1 << (4 + n);
  });
  return bits;
}

export function unpackIntent(bits: number): NetIntent {
  const out = emptyIntentPure();
  const v = bits & 0xf;
  // O nível -8 não sai de packIntent; num pacote mexido viraria andar 14% mais rápido.
  out.move = Math.max(-LEVELS, v > 7 ? v - 16 : v) / LEVELS;
  if (out.move === 0) out.move = 0; // sem -0
  FLAGS.forEach((k, n) => {
    const on = !!(bits & (1 << (4 + n)));
    if (on || !OPTIONAL.has(k)) (out as unknown as Record<string, boolean>)[k] = on;
  });
  return out;
}

/** Bits das bordas (apertou agora): pulo, golpe e pegar. */
export const EDGE_BITS = (1 << 4) | (1 << 6) | (1 << 7);

/**
 * Borda repetida (V9): pulo, golpe ou pegar que vêm ligados em dois quadros seguidos valem uma vez (o segundo sai).
 * Um cliente mexido que mande o golpe em todo quadro não golpeia em todo quadro. São 2 operações de bits por assento.
 */
export function debounceEdges(prev: number, cur: number): number {
  return cur & ~(prev & EDGE_BITS);
}
