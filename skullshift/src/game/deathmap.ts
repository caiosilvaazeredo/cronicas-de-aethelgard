/**
 * Mapa de mortes (para balancear as fases): cada morte da caveira na história fica guardada no
 * navegador — fase, posição e causa. Com ?mortes=1 no endereço, a fase mostra uma marca em cada
 * lugar onde se morreu, e `__skullshiftDeaths()` no console devolve o relatório (por fase, os
 * trechos com mais mortes).
 */
/** `hazard`: perigo de um sistema (coral, água-viva, bala, rocha), separado do golpe de inimigo (R4-02). */
export type Cause = 'hit' | 'water' | 'fall' | 'eaten' | 'hazard';
export type Death = [x: number, y: number, cause: Cause];

const MAX_PER_LEVEL = 300;
/** Tamanho do trecho no relatório (px; uma tela tem 1280). */
export const BUCKET = 320;

interface Store {
  get(): string | null;
  set(v: string): void;
}

export class DeathLog {
  private data: Record<string, Death[]> = {};

  constructor(private store: Store) {
    try {
      const d = JSON.parse(store.get() ?? '{}');
      // Só listas de mortes [x, y, causa]; o resto (guardado estragado) é descartado.
      if (d && typeof d === 'object' && !Array.isArray(d))
        for (const [level, list] of Object.entries(d))
          if (Array.isArray(list)) this.data[level] = list.filter((e): e is Death => Array.isArray(e) && Number.isFinite(e[0]) && Number.isFinite(e[1]) && typeof e[2] === 'string');
    } catch {
      this.data = {};
    }
  }

  add(level: string, x: number, y: number, cause: Cause): void {
    const list = (this.data[level] ??= []);
    list.push([Math.round(x), Math.round(y), cause]);
    if (list.length > MAX_PER_LEVEL) list.splice(0, list.length - MAX_PER_LEVEL);
    try {
      this.store.set(JSON.stringify(this.data));
    } catch {
      /* sem espaço */
    }
  }

  of(level: string): readonly Death[] {
    return this.data[level] ?? [];
  }

  /** Relatório: fases com mais mortes primeiro; em cada uma, os trechos piores e as causas. */
  report(): Array<{ level: string; total: number; causes: Record<string, number>; hot: Array<{ from: number; to: number; n: number }> }> {
    return Object.entries(this.data)
      .map(([level, list]) => {
        const causes: Record<string, number> = {};
        const buckets = new Map<number, number>();
        for (const [x, , c] of list) {
          causes[c] = (causes[c] ?? 0) + 1;
          const b = Math.floor(x / BUCKET);
          buckets.set(b, (buckets.get(b) ?? 0) + 1);
        }
        const hot = [...buckets.entries()]
          .sort((a, b) => b[1] - a[1] || a[0] - b[0])
          .slice(0, 5)
          .map(([b, n]) => ({ from: b * BUCKET, to: (b + 1) * BUCKET, n }));
        return { level, total: list.length, causes, hot };
      })
      .sort((a, b) => b.total - a.total);
  }

  clear(): void {
    this.data = {};
    try {
      this.store.set('{}');
    } catch {
      /* sem armazenamento */
    }
  }
}
