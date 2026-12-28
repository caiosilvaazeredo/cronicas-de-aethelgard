import { defaultName } from '../game/names';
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

/**
 * Nome padrão (o jogador não escolheu um): vazio, ou o "Player N"/"Jogador N" de versões anteriores. Desde a rodada 3
 * o jogo manda '' no 'hello' quando o nome é o padrão (o padrão traduzido de um aparelho não seria reconhecido no outro).
 */
export const isDefaultName = (n: string): boolean => !n.trim() || /^(Player|Jogador) \d$/.test(n.trim());

/** Nome padrão do lugar (MPJ3-01): "Jogador N", traduzido (`defaultName` de game/names.ts, R4-01). */
export const seatDefault = (seat: number): string => defaultName(seat);

/**
 * Nomes [jogador 1, jogador 2] no placar online, iguais nos dois aparelhos. Quem não escolheu
 * nome aparece com o nome padrão do lugar onde está ("Jogador 1" quem criou, "Jogador 2" quem entrou).
 */
export function seatNames(seat: 0 | 1, mine: string, peer: string): [string, string] {
  const name = (n: string, s: number) => (isDefaultName(n) ? seatDefault(s) : n.trim());
  const me = name(mine, seat);
  const other = name(peer, 1 - seat);
  return seat === 0 ? [me, other] : [other, me];
}
