/**
 * Trocar botões: cada ação pode ir para outra tecla (por predefinição de teclado) ou outro botão
 * do controle. O que o jogador muda fica nas configurações; o resto segue o padrão.
 * Ao pôr uma tecla que já era de outra ação, as duas trocam (nada fica sem tecla).
 */
export type KeyAct = 'left' | 'right' | 'up' | 'crouch' | 'jump' | 'attack' | 'guard' | 'pick' | 'sprint' | 'reserve';
export type PadAct = 'jump' | 'attack' | 'guard' | 'pick' | 'reserve';
export type Layout = Partial<Record<KeyAct, number[]>>;
export type PadLayout = Record<PadAct, number[]>;

export const KEY_ACTS: KeyAct[] = ['left', 'right', 'up', 'crouch', 'jump', 'attack', 'guard', 'pick', 'sprint', 'reserve'];
export const PAD_ACTS: PadAct[] = ['jump', 'attack', 'guard', 'pick', 'reserve'];

export const ACT_LABEL: Record<KeyAct, string> = {
  left: 'Esquerda',
  right: 'Direita',
  up: 'Subir (escada)',
  crouch: 'Agachar',
  jump: 'Pular',
  attack: 'Atacar',
  guard: 'Defesa',
  pick: 'Pegar',
  sprint: 'Correr',
  reserve: 'Reserva / passe (coop)',
};

/** Botões do controle (padrão Xbox): A=0 B=1 X=2 Y=3 LB=4 RB=5 LT=6 RT=7 SELECT=8. */
export const PAD_DEFAULT: PadLayout = { jump: [0], attack: [2], guard: [1, 4, 5, 6, 7], pick: [3], reserve: [8] };
export const PAD_NAME: Record<number, string> = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'SELECT', 9: 'START', 10: 'L3', 11: 'R3' };

/** Layout em uso: o padrão com as trocas do jogador por cima. */
export function merged(base: Layout, custom: Layout | undefined): Layout {
  const out: Layout = { ...base };
  // Só troca o que é lista de teclas (configuração estragada não muda nem quebra os controles).
  if (custom && typeof custom === 'object')
    for (const [k, v] of Object.entries(custom)) if (Array.isArray(v) && v.every((c) => Number.isInteger(c))) (out as Record<string, number[]>)[k] = v;
  return out;
}

/**
 * Ações que podem dividir a mesma tecla de propósito: no padrão, W e ↑ pulam e também sobem a
 * escada (perto dela sobem em vez de pular). Trocar uma delas não tira a tecla da outra.
 */
const SHARED = new Set(['jump|up', 'up|jump']);

/**
 * Põe `code` como tecla de `act`. Quem já usava `code` fica com a tecla que era de `act` (troca).
 * Devolve só o que difere do padrão (o que vai para as configurações).
 */
export function bind<A extends string>(base: Partial<Record<A, number[]>>, custom: Partial<Record<A, number[]>> | undefined, act: A, code: number): Partial<Record<A, number[]>> {
  const cur = merged(base as Layout, custom as Layout | undefined) as Partial<Record<A, number[]>>;
  const old = cur[act] ?? [];
  const next: Partial<Record<A, number[]>> = { ...cur, [act]: [code] };
  for (const k of Object.keys(cur) as A[]) {
    if (k === act || SHARED.has(`${act}|${k}`)) continue;
    const list = cur[k] ?? [];
    if (!list.includes(code)) continue;
    const rest = list.filter((c) => c !== code);
    // Sem outra tecla, a ação fica com a antiga tecla de quem mudou.
    next[k] = rest.length ? rest : old.filter((c) => c !== code).slice(0, 1);
  }
  const out: Partial<Record<A, number[]>> = {};
  for (const k of Object.keys(next) as A[]) {
    const v = next[k] ?? [];
    const b = base[k] ?? [];
    if (v.length !== b.length || v.some((c, i) => c !== b[i])) out[k] = v;
  }
  return out;
}

const NAMES: Record<number, string> = {
  8: 'BACKSPACE', 9: 'TAB', 13: 'ENTER', 16: 'SHIFT', 17: 'CTRL', 18: 'ALT', 20: 'CAPS', 27: 'ESC', 32: 'ESPAÇO',
  33: 'PGUP', 34: 'PGDN', 35: 'END', 36: 'HOME', 37: '←', 38: '↑', 39: '→', 40: '↓', 45: 'INS', 46: 'DEL',
  186: ';', 187: '=', 188: ',', 189: '-', 190: '.', 191: '/', 192: '`', 219: '[', 220: '\\', 221: ']', 222: "'",
};

/** Nome curto de uma tecla (código do navegador). */
export function keyName(code: number): string {
  if (NAMES[code]) return NAMES[code];
  if (code >= 65 && code <= 90) return String.fromCharCode(code);
  if (code >= 48 && code <= 57) return String.fromCharCode(code);
  if (code >= 96 && code <= 105) return `NUM ${code - 96}`;
  if (code >= 112 && code <= 123) return `F${code - 111}`;
  return `#${code}`;
}

/** Teclas que não podem ser usadas (abrem menus/pausa). */
export const RESERVED = new Set([27]);
