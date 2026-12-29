/** Resumo (FNV-1a, 32 bits) de uma lista de valores do jogo. Números contam até o milésimo. */
export function hashValues(vals: ReadonlyArray<number | boolean | string | null | undefined>): number {
  let h = 2166136261;
  const mix = (n: number) => {
    h = Math.imul(h ^ (n & 0xff), 16777619);
    h = Math.imul(h ^ ((n >>> 8) & 0xff), 16777619);
    h = Math.imul(h ^ ((n >>> 16) & 0xff), 16777619);
    h = Math.imul(h ^ (n >>> 24), 16777619);
  };
  for (const v of vals) {
    if (typeof v === 'number') {
      const k = Math.round(v * 1000);
      mix(1);
      mix(k | 0);
      mix(Math.floor(k / 4294967296) | 0);
    } else if (typeof v === 'boolean') mix(v ? 2 : 3);
    else if (typeof v === 'string') {
      mix(4);
      for (let i = 0; i < v.length; i++) mix(v.charCodeAt(i));
    } else mix(v === null ? 5 : 6);
  }
  return h >>> 0;
}

/** Campos que são só texto (não mudam a partida): fora da assinatura da fase (V9, a regra do `gameplayKey` da oficina). */
const TEXT_KEYS = new Set(['name', 'intro', 'desc', 'tags', 'music', 'light', 'title']);

/**
 * A fase como a partida a vê (V9): chaves em ordem e sem os textos (nome, introdução, o texto da placa; a placa fica
 * pelo lugar). Uma tradução ou uma placa reescrita não dá "fase diferente"; um chão diferente dá.
 */
export function gameplayJSON(v: unknown): string {
  const canon = (x: unknown): unknown => {
    if (Array.isArray(x)) return x.map(canon);
    if (!x || typeof x !== 'object') return x;
    const o = x as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(o).sort()) {
      if (TEXT_KEYS.has(k) || o[k] === undefined) continue;
      out[k] = k === 'sign' && Array.isArray(o[k]) ? [(o[k] as unknown[])[0]] : canon(o[k]);
    }
    return out;
  };
  return JSON.stringify(canon(v));
}

/** Assinatura da fase para conferir nos dois aparelhos antes de começar. */
export const levelSigOf = (def: unknown): number => hashValues([gameplayJSON(def)]);
