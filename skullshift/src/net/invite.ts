import { CODE_ALPHABET, normalizeCode } from './room';

/** Parâmetro do endereço que leva o código da sala: ...?sala=AB3CD abre o jogo direto nela. */
const PARAM = 'sala';

/** Código da sala no endereço (?sala=), ou null se não houver um válido. */
export function parseInvite(search: string): string | null {
  const raw = new URLSearchParams(search).get(PARAM);
  if (!raw) return null;
  const code = normalizeCode(raw);
  if (code.length !== 5 || [...code].some((c) => !CODE_ALPHABET.includes(c))) return null;
  return code;
}

/** Link para mandar ao amigo: o endereço atual do jogo com ?sala=CÓDIGO (sem o #). */
export function inviteUrl(href: string, code: string): string {
  const u = new URL(href);
  u.hash = '';
  u.searchParams.delete(PARAM);
  u.searchParams.set(PARAM, code);
  return u.toString();
}

const isDefault = (n: string) => !n.trim() || /^Player \d$/.test(n.trim());

/**
 * Nomes [jogador 1, jogador 2] no placar online, iguais nos dois aparelhos. Quem não escolheu
 * nome (o padrão "Player 1") aparece com o nome padrão do lugar onde está.
 */
export function seatNames(seat: 0 | 1, mine: string, peer: string): [string, string] {
  const name = (n: string, s: number) => (isDefault(n) ? `Player ${s + 1}` : n.trim());
  const me = name(mine, seat);
  const other = name(peer, 1 - seat);
  return seat === 0 ? [me, other] : [other, me];
}
