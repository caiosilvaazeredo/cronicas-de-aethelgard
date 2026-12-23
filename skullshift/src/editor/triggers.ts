/**
 * Gatilho de área (item 10 da Oficina): uma faixa da fase que, quando o herói entra, dispara uma
 * ação. Fica em `Editable.triggers` (lista da fase toda, como `winds`), viaja no código SKS1.
 *
 * Cada gatilho traz o próprio alvo (não depende de quebra-cabeça nem de casa assombrada):
 * - `gate`: um portão de pedra, fechado desde o começo, que se abre (desce) ao disparar;
 * - `bridge`: uma ponte (plataforma) apagada, que aparece e fica sólida ao disparar;
 * - `foes`: até 3 inimigos que surgem no alvo ao disparar;
 * - `sign`: uma faixa de texto na tela (sem alvo).
 *
 * Posição do alvo **relativa** ao gatilho (`dx` em tiles, `th` = altura absoluta): mover, copiar,
 * colar, guardar na bolsa, inserir/apagar/trocar cenários levam o alvo junto, sem conta extra.
 *
 * Zona: colunas `tile .. tile+n-1` do cenário `screen`; dispara quando os pés do jogador 0 estão
 * nessas colunas, de `h - 1` até `h + TRIGGER_TALL` tiles de altura. Dispara uma vez por partida
 * (morrer e voltar do ponto de controle não rearma; recomeçar a fase rearma).
 *
 * Módulo puro, sem imports.
 */

export type TriggerAct = 'gate' | 'bridge' | 'foes' | 'sign';

export interface TriggerDef {
  screen: number;
  tile: number;
  /** Altura do pé da zona (tiles acima do chão base), −2 a 9. */
  h: number;
  /** Largura da zona em tiles (1–20, dentro do cenário). */
  n: number;
  /** Ação. */
  a: TriggerAct;
  /** Alvo: deslocamento em tiles desde o começo da zona (−40 a 40). Não existe em `sign`. */
  dx?: number;
  /** Alvo: altura do pé (portão, ponte, inimigos), −2 a 9. Não existe em `sign`. */
  th?: number;
  /** `gate`: altura do portão em tiles (2–6). `bridge`: comprimento da ponte (1–10). */
  w?: number;
  /** `foes`: ids de inimigo (1–3; o jogo troca id desconhecido por goblin). */
  e?: string[];
  /** `sign`: texto (1–80 letras, sem quebras). */
  t?: string;
}

/** Máximo de gatilhos por fase. */
export const TRIGGER_MAX = 12;
/** Altura da zona acima do pé (tiles). */
export const TRIGGER_TALL = 4;
export const TRIGGER_TEXT_MAX = 80;
export const TRIGGER_FOES_MAX = 3;
export const TRIGGER_DX_MAX = 40;

/** Texto do editor, limites e valor inicial de `w` por ação (ordem = ordem no editor). */
export const TRIGGER_ACTS: Record<TriggerAct, { text: string; target: boolean; wMin?: number; wMax?: number; wDef?: number }> = {
  gate: { text: 'Abre um portão', target: true, wMin: 2, wMax: 6, wDef: 3 },
  bridge: { text: 'Liga uma ponte', target: true, wMin: 1, wMax: 10, wDef: 4 },
  foes: { text: 'Solta inimigos', target: true },
  sign: { text: 'Mostra uma placa', target: false },
};
export const TRIGGER_ACT_KINDS = Object.keys(TRIGGER_ACTS) as TriggerAct[];

const int = (v: unknown, lo: number, hi: number, def: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : def);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Gatilho novo (o editor usa ao criar): alvo 4 tiles à frente, no chão. */
export function newTrigger(a: TriggerAct = 'gate'): TriggerDef {
  const d = TRIGGER_ACTS[a];
  return saneTrigger({ screen: 0, tile: 0, h: 0, n: 2, a, dx: 4, th: 0, ...(d.wDef ? { w: d.wDef } : {}), ...(a === 'foes' ? { e: ['goblin'] } : {}), ...(a === 'sign' ? { t: 'Cuidado!' } : {}) })!;
}

/**
 * Um gatilho limpo ou null. Posição/ação malformadas recusam o gatilho; os campos da ação ficam nos
 * limites (ausente → padrão); campos de outra ação saem. `foes` sem nenhum id válido e `sign` sem
 * texto recusam o gatilho. `screens` = cenários da fase (cenário fora dela recusa).
 */
export function saneTrigger(v: unknown, screens = 40): TriggerDef | null {
  if (!isObj(v)) return null;
  const { screen, tile } = v;
  if (typeof screen !== 'number' || !Number.isInteger(screen) || screen < 0 || screen >= screens) return null;
  if (typeof tile !== 'number' || !Number.isFinite(tile)) return null;
  if (typeof v.a !== 'string' || !(v.a in TRIGGER_ACTS)) return null;
  const a = v.a as TriggerAct;
  const t0 = int(tile, 0, 19, 0);
  const out: TriggerDef = { screen, tile: t0, h: int(v.h, -2, 9, 0), n: int(v.n, 1, 20 - t0, 1), a };
  const d = TRIGGER_ACTS[a];
  if (d.target) {
    out.dx = int(v.dx, -TRIGGER_DX_MAX, TRIGGER_DX_MAX, 4);
    out.th = int(v.th, -2, 9, 0);
  }
  if (d.wMin !== undefined && d.wMax !== undefined) out.w = int(v.w, d.wMin, d.wMax, d.wDef ?? d.wMin);
  if (a === 'foes') {
    const e = Array.isArray(v.e) ? v.e.filter((x): x is string => typeof x === 'string' && /^[a-z][a-z0-9_]{1,23}$/.test(x)).slice(0, TRIGGER_FOES_MAX) : [];
    if (!e.length) return null;
    out.e = e;
  }
  if (a === 'sign') {
    const t = typeof v.t === 'string' ? Array.from(v.t.replace(/\s+/g, ' ').trim()).slice(0, TRIGGER_TEXT_MAX).join('').trim() : '';
    if (!t) return null;
    out.t = t;
  }
  return out;
}

/** Lista limpa (só os bons, até `TRIGGER_MAX`) ou undefined se não era lista. */
export function saneTriggers(v: unknown, screens = 40): TriggerDef[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: TriggerDef[] = [];
  for (const x of v) {
    const t = saneTrigger(x, screens);
    if (t && out.length < TRIGGER_MAX) out.push(t);
  }
  return out;
}

/** Tile global do começo da zona e do alvo (20 tiles por cenário). Alvo null em `sign`. */
export function triggerSpots(t: TriggerDef): { g0: number; g1: number; target: { g: number; h: number } | null } {
  const g0 = t.screen * 20 + t.tile;
  return { g0, g1: g0 + t.n, target: t.dx !== undefined ? { g: g0 + t.dx, h: t.th ?? 0 } : null };
}

/** Os pés (tile global `g`, fracionário, e altura `h` em tiles) estão dentro da zona? */
export function triggerInside(t: TriggerDef, g: number, h: number): boolean {
  const { g0, g1 } = triggerSpots(t);
  return g >= g0 && g < g1 && h >= t.h - 1 && h <= t.h + TRIGGER_TALL;
}

/** Gatilhos de uma fase já aplicada em `LEVELS` (limpos de novo: o jogo nunca confia). */
export function levelTriggers(def: Record<string, unknown>): TriggerDef[] {
  const n = Array.isArray(def.screens) ? def.screens.length : 0;
  return saneTriggers(def.triggers, Math.max(1, n)) ?? [];
}
