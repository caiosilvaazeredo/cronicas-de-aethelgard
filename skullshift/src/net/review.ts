import { chainAt, seedFrom, sealText, verifySig } from './anticheat';
import type { MatchEvidence, Seal } from './evidence';

/**
 * Rever uma prova (MatchEvidence): junta o que a partida REFEITA deu (src/net/replay.ts) com o que a prova diz.
 *
 * A prova vem de um lado só. Quem denuncia pode tê-la escrito à mão, com comandos e resumos inventados. Por isso:
 *  - o que é de quem mandou (`sums[1]`, comandos) só serve para ver se a história dele fecha;
 *  - o que ele diz do outro só vale assinado pelo outro, com a chave que a SALA guardou (`registered`), ou se a prova
 *    do outro lado disser o mesmo. Sem isso, o máximo é "inconclusivo".
 * E "confirmado" quer dizer "o outro jogo deu outra coisa com os mesmos comandos": trapaça ou defeito. Quem decide é gente.
 */
export type Verdict = 'confirmado' | 'nao-confirmado' | 'inconclusivo';
export interface Replay {
  /** Resumo refeito por quadro. */
  sums: Record<number, number>;
  frames: number;
  result?: { f: number; w: number };
}
export interface ReviewInput {
  ev: MatchEvidence;
  replay: Replay;
  /** Este jogo: se as regras ou a fase não são as da prova, refazer não quer dizer nada. */
  here: { build: string; rules?: number; sig?: number };
  /** Chaves [jogador 0, jogador 1] guardadas pela sala, de fora da prova. */
  registered?: [string, string];
  /** A prova do outro lado, se ele também mandou. */
  other?: MatchEvidence;
}
export interface Review {
  verdict: Verdict;
  why: string[];
  /** O outro assinou os comandos até este quadro (-1: nada assinado de forma que se possa confiar). */
  signedTo: number;
}

async function good(ev: MatchEvidence, s: Seal | undefined, chain: string | undefined, key: string | undefined): Promise<boolean> {
  if (!s || !key || !chain || s.c !== chain) return false;
  return verifySig(key, sealText((1 - ev.me) as 0 | 1, s), s.s);
}

export async function review({ ev, replay, here, registered, other }: ReviewInput): Promise<Review> {
  const why: string[] = [];
  const out = (verdict: Verdict, ...w: string[]): Review => ({ verdict, why: [...w, ...why], signedTo });
  let signedTo = -1;
  if (ev.setup.rules !== here.rules || ev.setup.sig !== here.sig) return out('inconclusivo', 'a prova é de outra versão do jogo (regras ou fase diferentes): reveja com o jogo daquela versão');
  if (ev.build !== here.build) why.push(`versões de build diferentes (${ev.build} e ${here.build}), com as mesmas regras e fase`);
  if (!ev.nonces) why.push('a prova não traz os sorteios da semente');
  else if (seedFrom(ev.nonces[0], ev.nonces[1]) !== ev.seed) return out('nao-confirmado', 'a semente não sai dos sorteios da própria prova: ela foi alterada');
  if (ev.cut !== undefined) why.push(`prova cortada no quadro ${ev.cut}`);

  // A chave que vem DENTRO da prova não vale: quem a inventou inventaria a chave também.
  const key = registered?.[1 - ev.me];
  const endAt = ev.result?.f;
  const chains = chainAt(ev, [ev.seals?.ok?.f, ev.seals?.bad?.f].filter((f): f is number => f !== undefined), endAt);
  if (await good(ev, ev.seals?.ok, chains.get(ev.seals?.ok?.f ?? -2), key)) signedTo = ev.seals!.ok!.f;
  if (!key) why.push('sem a chave guardada pela sala, as assinaturas da prova não provam nada');

  const seen = ev.sums.filter(([f]) => replay.sums[f] !== undefined);
  if (!seen.length) return out('inconclusivo', 'não deu para refazer a partida até o primeiro resumo');
  const mineBad = seen.find(([f, a]) => a !== replay.sums[f])?.[0];
  const peerBad = seen.find(([f, , b]) => b !== replay.sums[f])?.[0];
  if (mineBad !== undefined && mineBad === peerBad && seen.find(([f]) => f === mineBad)![1] === seen.find(([f]) => f === mineBad)![2])
    return out('inconclusivo', `os dois lados concordam no quadro ${mineBad} e a partida refeita não: comandos alterados na prova, ou este jogo é outra versão`);
  if (mineBad !== undefined && (peerBad === undefined || mineBad <= peerBad)) return out('nao-confirmado', `no quadro ${mineBad} quem ficou diferente foi o jogo de quem mandou a prova`);

  if (peerBad !== undefined) {
    const what = `no quadro ${peerBad}, com os mesmos comandos, o jogo do outro deu um resumo diferente do da partida refeita`;
    const claim = seen.find(([f]) => f === peerBad)![2];
    const bad = ev.seals?.bad;
    if (bad && bad.f === peerBad && bad.h === claim && (await good(ev, bad, chains.get(bad.f), key))) return out('confirmado', what, 'o outro assinou esse resumo e esses comandos');
    const o = other ? crossSum(ev, other, replay) : null;
    if (o === 'bad') return out('confirmado', what, 'a prova do próprio outro lado mostra a mesma coisa');
    if (o === 'good') return out('nao-confirmado', 'a prova do outro lado bate com a partida refeita: o resumo diferente só aparece em quem denuncia');
    return out('inconclusivo', what, 'mas só quem denuncia diz que o resumo do outro era esse: pode ter sido inventado. Peça a prova do outro lado');
  }

  const r = ev.result;
  if (r && r.w >= 0) {
    if (!replay.result) {
      // A cena refeita pode ter parado antes (prova cortada).
      if (replay.frames >= r.f) return out('nao-confirmado', `a prova diz que acabou no quadro ${r.f}; refeita, a partida não acaba aí`);
      return out('inconclusivo', 'a partida refeita não chegou ao fim que a prova anuncia');
    }
    if (replay.result.f !== r.f || replay.result.w !== r.w) return out('nao-confirmado', 'o resultado de quem mandou a prova não é o da partida refeita');
    if (r.peer && (r.peer.f !== r.f || r.peer.w !== r.w)) {
      const what = `o outro anunciou outro resultado (jogador ${r.peer.w + 1}, quadro ${r.peer.f}); refeita, vence o jogador ${r.w + 1} no quadro ${r.f}`;
      const end = ev.seals?.end;
      // O anúncio falso pode citar qualquer quadro: basta estar assinado, com a corrente desta partida no fim de verdade.
      if (end && end.w === r.peer.w && end.f === r.peer.f && (await good(ev, end, chains.get(-1), key))) return out('confirmado', what, 'e assinou esse anúncio');
      return out('inconclusivo', what, 'mas só quem denuncia diz isso');
    }
  }
  const cutHard = ev.suspicions.find((s) => s.hard && ev.cut !== undefined && s.frame >= ev.cut);
  if (cutHard) return out('inconclusivo', 'a suspeita forte é depois do corte da prova');
  const rw = ev.suspicions.find((s) => s.hard && s.kind === 'rewrite');
  if (rw) return out('inconclusivo', `comandos diferentes nos dois jogos (quadro ${rw.frame}): refazer não diz qual dos dois trocou`);
  const pace = ev.suspicions.some((s) => !s.hard);
  return out('nao-confirmado', 'refeita, a partida bate do começo ao fim com os dois lados', ...(pace ? ['os sinais fracos (ritmo, saída, mensagem estranha) não se conferem refazendo'] : []));
}

/** A prova do outro lado, com os mesmos comandos até ali: o resumo DELE bate com a partida refeita? */
function crossSum(ev: MatchEvidence, other: MatchEvidence, replay: Replay): 'good' | 'bad' | null {
  if (other.seed !== ev.seed || other.me === ev.me || other.level !== ev.level || JSON.stringify(other.nonces) !== JSON.stringify(ev.nonces)) return null;
  const theirs = other.sums.filter(([f]) => replay.sums[f] !== undefined);
  if (!theirs.length) return null;
  return theirs.some(([f, a]) => a !== replay.sums[f]) ? 'bad' : 'good';
}
