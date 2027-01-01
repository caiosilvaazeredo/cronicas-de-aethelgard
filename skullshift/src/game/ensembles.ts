import type { Ensemble } from './ensemble';
import { PRAIAS } from './conjuntos/mare-pradaria';
import { CHEFES } from './conjuntos/chefes';
import { VOOS } from './conjuntos/voos-centro';
import { ALTURAS } from './conjuntos/ceu-bosque';
import { SOMBRAS } from './conjuntos/teias-minas';
import { ACAO } from './conjuntos/acao';
import { CORTES } from './conjuntos/lagoa-reino';
import type { Track } from './music';

/**
 * Quem toca cada música. Cada mundo tem uma família de sons e cada fase, o seu conjunto: duo, solo de piano, grupo
 * regional, orquestra, trio de jazz, banda e metal melódico. `null` é o duo da partitura (ocarina e violão).
 *
 * Pedido do dono: pluralidade. Duas fases vizinhas não usam o mesmo cantor, e a ocarina é exceção fora do menu.
 */
export const ENSEMBLES: Record<string, Ensemble | null> = { ...PRAIAS, ...CHEFES, ...VOOS, ...ALTURAS, ...SOMBRAS, ...ACAO, ...CORTES };

/** O conjunto de uma música (fase sem conjunto próprio usa o do mundo; o menu é sempre o duo). */
export function ensembleOf(track: Track, variant?: string): Ensemble | null {
  if (track === 'menu') return null;
  const own = variant ? ENSEMBLES[`${track}:${variant}`] : undefined;
  return own !== undefined ? own : (ENSEMBLES[track] ?? null);
}
