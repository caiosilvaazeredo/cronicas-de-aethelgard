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
