/**
 * Contra-relógio da história: medalhas por tempo, recorde por fase e o "fantasma" do recorde
 * (a caveira transparente que refaz o melhor caminho). Guardado à parte dos saves (vale para
 * todos), com no máximo MAX_GHOSTS fantasmas — os mais antigos saem.
 */
export type Medal = 'gold' | 'silver' | 'bronze';

export const MEDAL_LABEL: Record<Medal, string> = { gold: 'OURO', silver: 'PRATA', bronze: 'BRONZE' };
export const MEDAL_COLOR: Record<Medal, string> = { gold: '#ffd84a', silver: '#d8e4ee', bronze: '#e0965a' };
const RANK: Record<Medal, number> = { gold: 3, silver: 2, bronze: 1 };

/** Velocidade de corrida da caveira (px/s): o tempo ideal é atravessar correndo. */
const RUN = 240;

/** Metas de tempo (s) de uma fase pelo seu comprimento: ouro, prata e bronze. */
export function pars(widthPx: number): Record<Medal, number> {
  const ideal = widthPx / RUN;
  return { gold: Math.round(ideal * 1.6 + 6), silver: Math.round(ideal * 2.3 + 12), bronze: Math.round(ideal * 3.5 + 25) };
}

export function medalFor(secs: number, widthPx: number): Medal | null {
  const p = pars(widthPx);
  return secs <= p.gold ? 'gold' : secs <= p.silver ? 'silver' : secs <= p.bronze ? 'bronze' : null;
}

export function better(a: Medal | null | undefined, b: Medal | null | undefined): Medal | null {
  return (a ? RANK[a] : 0) >= (b ? RANK[b] : 0) ? (a ?? null) : (b ?? null);
}

/** Uma amostra do caminho: [x, y do sprite, lado (1/-1), textura, quadro]. */
export type GhostSample = [number, number, number, string, string | number];
export const GHOST_STEP_MS = 100;

export interface Record_ {
  ms: number;
  medal: Medal | null;
  ghost?: GhostSample[];
  at: number;
}

interface Store {
  get(): string | null;
  set(v: string): void;
}

const MAX_GHOSTS = 25;

/** Amostra do fantasma no formato certo (posição em números, textura em texto). */
const sample = (g: unknown): boolean =>
  Array.isArray(g) && g.length >= 5 && Number.isFinite(g[0]) && Number.isFinite(g[1]) && Number.isFinite(g[2]) && typeof g[3] === 'string' && (typeof g[4] === 'string' || Number.isFinite(g[4]));

export class TrialBook {
  private data: Record<string, Record_> = {};

  constructor(private store: Store) {
    let raw: unknown;
    try {
      raw = JSON.parse(store.get() ?? '{}');
    } catch {
      raw = {};
    }
    // Guardado estragado: fica só o que é recorde de verdade (tempo numérico; fantasma é lista).
    if (raw && typeof raw === 'object' && !Array.isArray(raw))
      for (const [id, r] of Object.entries(raw as Record<string, Record_>)) {
        // Tempo 0 ou negativo nunca seria batido (e mostraria "recorde 0.0s" para sempre).
        if (!r || typeof r !== 'object' || !Number.isFinite(r.ms) || r.ms <= 0) continue;
        const ok: Record_ = { ms: r.ms, medal: r.medal === 'gold' || r.medal === 'silver' || r.medal === 'bronze' ? r.medal : null, at: Number.isFinite(r.at) ? r.at : 0 };
        if (Array.isArray(r.ghost) && r.ghost.every(sample)) ok.ghost = r.ghost;
        this.data[id] = ok;
      }
  }

  best(id: string): Record_ | undefined {
    return this.data[id];
  }

  /** Fim de fase: guarda se é recorde. Diz se foi recorde e a melhor medalha até agora. */
  submit(id: string, ms: number, widthPx: number, ghost: GhostSample[], now = Date.now()): { record: boolean; medal: Medal | null; best: Medal | null; prevMs?: number } {
    const medal = medalFor(ms / 1000, widthPx);
    const old = this.data[id];
    const record = !old || ms < old.ms;
    if (record) this.data[id] = { ms, medal: better(medal, old?.medal), ghost, at: now };
    else old.medal = better(old.medal, medal);
    this.trim();
    try {
      this.store.set(JSON.stringify(this.data));
    } catch {
      /* sem espaço: fica só na memória */
    }
    return { record, medal, best: this.data[id].medal, prevMs: old?.ms };
  }

  /** Só os fantasmas mais recentes ficam guardados (os tempos e medalhas, todos). */
  private trim(): void {
    const withGhost = Object.entries(this.data)
      .filter(([, r]) => r.ghost)
      .sort((a, b) => b[1].at - a[1].at);
    for (const [, r] of withGhost.slice(MAX_GHOSTS)) delete r.ghost;
  }
}

/** Posição do fantasma no tempo ms (interpola entre amostras). */
export function ghostAt(g: GhostSample[], ms: number): GhostSample | null {
  if (!g.length) return null;
  const i = Math.floor(ms / GHOST_STEP_MS);
  if (i >= g.length - 1) return g[g.length - 1];
  const a = g[Math.max(0, i)];
  const b = g[i + 1];
  const k = (ms - i * GHOST_STEP_MS) / GHOST_STEP_MS;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2], a[3], a[4]];
}
