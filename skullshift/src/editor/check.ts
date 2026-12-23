/**
 * Verificador da fase no editor (sem Phaser): avisa o que provavelmente está errado antes de
 * testar, como os avisos dos editores de referência (LDtk, Lönn). É uma versão simples do
 * verificador de alcance (scripts/check-reach.cjs): pulo + pulo duplo, molas, escadas, vento e
 * pontes de árvore, sem os poderes das formas.
 */
import { SCREEN_TILES, groundAtEl, screenCount, type El } from './model';
import { gOf, shownH } from './tools';
import { CHARS, ITEM_TO_CHAR, type ItemId } from '../game/characters';
import { triggerSpots, type TriggerDef } from './triggers';

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyDef = Record<string, any>;

export type Level = 'erro' | 'aviso' | 'dica';
export interface Problem {
  level: Level;
  msg: string;
  /** Elemento com o problema (para selecionar e mostrar). */
  id?: number;
  /** Lugar (tile global) quando não é um elemento. */
  g?: number;
}

const T = 64;
const top = (h: number) => -h * T;
// Mesmos números do verificador do jogo: pulo 580, duplo 510, gravidade 1500, corrida 384 px/s.
const G = 1500;
const V1 = 580;
const V2 = 510;
const VX = 384;

function best(t: number): number {
  let m = -1e9;
  for (let k = 0; k <= 30; k++) {
    const tau = (t * k) / 30;
    const d = t - tau;
    m = Math.max(m, V1 * tau - (G * tau * tau) / 2 + V2 * d - (G * d * d) / 2);
  }
  return m;
}
/** Dá para pular uma distância D (px) subindo H (px)? `boost`: altura extra (mola, escada). */
export function canJump(D: number, H: number, boost = 0, pw: Powers = {}): boolean {
  if (boost) return H <= boost && D <= 380;
  if (pw.climb && D <= 70) return true;
  if (pw.fly && D <= 760 && H <= 220) return true;
  const t0 = D / VX;
  let m = -1e9;
  for (let k = 0; k <= 24; k++) m = Math.max(m, best(t0 + k * 0.05));
  return m >= H - 4 || (H <= 0 && D < 40);
}

/** Poderes de forma que valem num trecho (escalar, voar, nadar). */
export interface Powers {
  climb?: boolean;
  fly?: boolean;
  swim?: boolean;
}
const powersOf = (c: string | undefined): Powers => {
  const d = c ? (CHARS as Record<string, any>)[c] : undefined;
  return d ? { climb: !!d.climb, fly: !!d.fly, swim: !!d.swim } : {};
};

interface Surf {
  x0: number;
  x1: number;
  y: number;
  /** Chão (tem parede até embaixo, dá para escalar); plataforma solta no ar não tem. */
  wall?: boolean;
  id?: number;
}

/** Gatilho com a posição do elemento (a do editor vale mais que a guardada no dado). */
export function triggerOf(e: El): TriggerDef {
  return { ...(e.data as TriggerDef), screen: e.screen, tile: e.tile, h: e.h, n: e.len ?? (e.data as TriggerDef).n ?? 1 };
}

/** Superfícies onde se pisa (px; y para cima é negativo, como no jogo). */
function surfaces(els: El[]): Surf[] {
  const s: Surf[] = [];
  for (const e of els) {
    if (e.kind !== 'seg' && e.kind !== 'float' && e.kind !== 'ghost' && e.kind !== 'block' && e.kind !== 'crumble') continue;
    const x0 = gOf(e) * T;
    s.push({ x0, x1: x0 + (e.len ?? 1) * T, y: top(e.h), id: e.id, wall: e.kind === 'seg' });
  }
  // Ponte de gatilho (item 10): conta como plataforma (aparece quando o herói passa pela zona).
  for (const e of els) {
    if (e.kind !== 'trigger') continue;
    const t = triggerOf(e);
    const tg = triggerSpots(t).target;
    if (t.a !== 'bridge' || !tg) continue;
    s.push({ x0: tg.g * T, x1: (tg.g + (t.w ?? 1)) * T, y: top(tg.h) });
  }
  for (const e of els.filter((x) => x.kind === 'tree')) {
    const len = (e.data as number[])[3] ?? 3;
    const x = gOf(e) * T + T / 2;
    s.push({ x0: x - len * T, x1: x + len * T, y: top(e.h), id: e.id });
  }
  return s;
}

/**
 * Até onde dá para chegar a partir do início (px) e quais superfícies não dá para alcançar.
 * Fases que não são de andar (voo, perseguição, fundo do mar) não são checadas.
 */
export function reach(def: AnyDef, els: El[]): { maxX: number; unreachable: number[]; endX: number } | null {
  // Voo, fundo do mar, perseguição, coisas que boiam (toras, teias, folhas), casas assombradas
  // (portas que levam longe) e cogumelos que lançam não são de pulo comum: não dá para checar só
  // com o chão.
  if (def.shmup || def.undersea || def.chase || def.sea || def.haunt || def.field) return null;
  // Forma da fase (prólogo, prova) e objetos de forma no caminho: o poder vale dali em diante.
  const base = powersOf(def.prologue?.char ?? def.trial?.char);
  const got = els
    .filter((e) => e.kind === 'story')
    .map((e) => ({ x: gOf(e) * T, p: powersOf(ITEM_TO_CHAR[(e.data as [number, ItemId])[1]]) }))
    .filter((o) => o.p.climb || o.p.fly || o.p.swim);
  const powersAt = (x1: number): Powers => {
    const g = got.filter((o) => o.x <= x1 + 32);
    return { climb: base.climb || g.some((o) => o.p.climb), fly: base.fly || g.some((o) => o.p.fly), swim: base.swim || g.some((o) => o.p.swim) };
  };
  const surf = surfaces(els);
  const endX = def.screens.length * SCREEN_TILES * T;
  const start = els.find((e) => e.kind === 'start');
  if (!start || !surf.length) return { maxX: 0, unreachable: [], endX };
  const sx = gOf(start) * T + T / 2;
  let si = -1;
  let sy = 1e9;
  surf.forEach((u, i) => {
    if (u.x0 <= sx && u.x1 >= sx && u.y < sy) {
      sy = u.y;
      si = i;
    }
  });
  if (si < 0) return { maxX: 0, unreachable: [], endX };
  const lifts: Array<{ x: number; from: number; up: number }> = [];
  for (const e of els) {
    const x = gOf(e) * T + T / 2;
    if (e.kind === 'ladder') lifts.push({ x, from: top(e.h), up: top(e.h) - top((e.data as number[])[3] ?? e.h) + 10 });
    if (e.kind === 'spring') lifts.push({ x, from: top(e.h), up: 380 });
  }
  const winds = els.filter((e) => e.kind === 'wind').map((e) => [gOf(e) * T, (gOf(e) + (e.len ?? 1)) * T]);
  const seen = surf.map(() => false);
  seen[si] = true;
  const q = [si];
  while (q.length) {
    const A = surf[q.shift()!];
    for (let j = 0; j < surf.length; j++) {
      if (seen[j]) continue;
      const B = surf[j];
      const D = Math.max(0, Math.max(A.x0, B.x0) - Math.min(A.x1, B.x1));
      const H = A.y - B.y;
      const pw = powersAt(A.x1);
      // Nadar: de um chão baixo a outro pela água.
      // Escalar só sobe parede: a de um chão mais alto. Plataforma solta no ar só se alcança pulando.
      let ok = canJump(D, H, 0, B.wall ? pw : { ...pw, climb: false }) || (!!pw.swim && A.y >= -T && B.y >= -T * 2 && D <= 20 * T);
      for (const l of lifts)
        if (!ok && l.x >= A.x0 - 10 && l.x <= A.x1 + 10 && Math.abs(l.from - A.y) < 8) {
          const D2 = Math.max(0, Math.max(l.x - 40, B.x0) - Math.min(l.x + 40, B.x1));
          if (canJump(D2, H, l.up + 110)) ok = true;
        }
      for (const [w0, w1] of winds)
        if (!ok && Math.max(0, Math.max(A.x0, w0) - Math.min(A.x1, w1)) <= 200) {
          const D3 = Math.max(0, Math.max(w0, B.x0) - Math.min(w1, B.x1));
          if (B.y >= -320 && D3 <= 460) ok = true;
        }
      if (ok) {
        seen[j] = true;
        q.push(j);
      }
    }
  }
  const maxX = Math.max(...surf.filter((_, i) => seen[i]).map((u) => u.x1));
  const unreachable = surf.filter((u, i) => !seen[i] && u.id !== undefined && u.x1 <= endX).map((u) => u.id!) as number[];
  return { maxX, unreachable, endX };
}

/** Tudo o que o editor avisa sobre a fase. */
export function checkLevel(def: AnyDef, els: El[]): { problems: Problem[]; unreachable: Set<number> } {
  const P: Problem[] = [];
  const name = (e: El) => e.kind;
  const n = screenCount(def);
  const real = def.screens.length;
  // 1) Dá para chegar ao fim?
  const r = reach(def, els);
  const unreachable = new Set<number>();
  if (r) {
    if (r.maxX < r.endX - T * 1.5) P.push({ level: 'erro', msg: `O fim da fase não é alcançável: o caminho para por volta do cenário ${Math.floor(r.maxX / (SCREEN_TILES * T)) + 1}, tile ${Math.floor((r.maxX % (SCREEN_TILES * T)) / T)}.`, g: Math.floor(r.maxX / T) });
    for (const id of r.unreachable) {
      unreachable.add(id);
      const e = els.find((x) => x.id === id)!;
      if (e.screen < real) P.push({ level: 'aviso', msg: `${e.kind === 'float' ? 'Plataforma' : 'Chão'} fora de alcance (cenário ${e.screen + 1}, tile ${e.tile}).`, id });
    }
  }
  // 2) Início em cima de buraco.
  const start = els.find((e) => e.kind === 'start');
  const walk = !(def.shmup || def.undersea || def.chase);
  if (walk && start && groundAtEl(els, start.screen, start.tile) === null && !els.some((e) => e.kind === 'float' && e.screen === start.screen && start.tile >= e.tile && start.tile < e.tile + (e.len ?? 1))) P.push({ level: 'erro', msg: 'O início da história está em cima de um buraco.', id: start.id });
  // 3) Inimigos e enfeites (que ficam no chão) em cima de buraco.
  for (const e of els) {
    if (e.kind !== 'enemy' && e.kind !== 'deco') continue;
    if (groundAtEl(els, e.screen, e.tile) !== null) continue;
    if (e.kind === 'enemy') P.push({ level: 'aviso', msg: `Inimigo em cima de um buraco (cenário ${e.screen + 1}, tile ${e.tile}): vai cair.`, id: e.id });
    else P.push({ level: 'dica', msg: `Enfeite em cima de um buraco (cenário ${e.screen + 1}, tile ${e.tile}): fica na água/no vão.`, id: e.id });
  }
  // 4) Itens enterrados no chão.
  for (const e of els) {
    if (e.kind !== 'story' && e.kind !== 'versus' && e.kind !== 'key' && e.kind !== 'gift' && e.kind !== 'secret') continue;
    // Item de história/versus sem altura própria aparece em cima do chão.
    if ((e.kind === 'story' || e.kind === 'versus') && (e.data as unknown[])[2] == null) continue;
    const g = groundAtEl(els, e.screen, e.tile);
    if (g !== null && shownH(els, e) < g) P.push({ level: 'aviso', msg: `Item dentro do chão (cenário ${e.screen + 1}, tile ${e.tile}, altura ${e.h} < chão ${g}).`, id: e.id });
  }
  // 5) Quebra-cabeça: chave e porta.
  if (def.puzzle) {
    if (!els.some((e) => e.kind === 'key')) P.push({ level: 'erro', msg: 'Falta a chave do quebra-cabeça.' });
    if (!els.some((e) => e.kind === 'door')) P.push({ level: 'erro', msg: 'Falta a porta do quebra-cabeça.' });
  }
  // 6) Casa assombrada: portas com destino que não existe, sem saída.
  if (def.haunt) {
    const doors = els.filter((e) => e.kind === 'hdoor');
    const ids = new Set(doors.map((d) => (d.data as any).id));
    for (const d of doors) {
      const to = (d.data as any).to;
      if (to && !ids.has(to)) P.push({ level: 'erro', msg: `A porta ${(d.data as any).id} leva até "${to}", que não existe.`, id: d.id });
    }
    if (doors.length && !doors.some((d) => (d.data as any).exit)) P.push({ level: 'aviso', msg: 'Nenhuma porta é a saída.' });
  }
  // 7) Cenário sem inimigos nas fases de "limpar o cenário".
  if (def.clearToAdvance)
    for (let s = 0; s < real; s++) if (!els.some((e) => e.kind === 'enemy' && e.screen === s)) P.push({ level: 'dica', msg: `Cenário ${s + 1} sem inimigos numa fase de limpar o cenário (libera na hora).`, g: s * SCREEN_TILES });
  // 8) Dois elementos iguais no mesmo lugar.
  const spot = new Map<string, El>();
  for (const e of els) {
    if (e.kind === 'seg' || e.kind === 'float') continue;
    const k = `${name(e)}:${gOf(e)}:${e.h}:${JSON.stringify(e.data)}`;
    if (spot.has(k)) P.push({ level: 'dica', msg: `Dois elementos iguais no mesmo lugar (cenário ${e.screen + 1}, tile ${e.tile}).`, id: e.id });
    else spot.set(k, e);
  }
  // 9) Muitos inimigos num cenário.
  for (let s = 0; s < n; s++) {
    const c = els.filter((e) => e.kind === 'enemy' && e.screen === s).length;
    if (c > 8) P.push({ level: 'dica', msg: `Cenário ${s + 1} com ${c} inimigos: pode ficar pesado no celular.`, g: s * SCREEN_TILES });
  }
  // 10) Gatilhos de área: alvo fora da fase; portão antes da zona (o herói não chega ao gatilho).
  for (const e of els) {
    if (e.kind !== 'trigger') continue;
    const t = triggerOf(e);
    const { g0, target } = triggerSpots(t);
    if (!target) continue;
    const where = `cenário ${e.screen + 1}, tile ${e.tile}`;
    if (target.g < 0 || target.g >= real * SCREEN_TILES) P.push({ level: 'aviso', msg: `Gatilho com alvo fora da fase (${where}).`, id: e.id });
    else if (t.a === 'gate' && target.g < g0) P.push({ level: 'aviso', msg: `Portão fecha o caminho sem gatilho antes dele (${where}): o herói não chega à zona.`, id: e.id });
  }
  const order: Record<Level, number> = { erro: 0, aviso: 1, dica: 2 };
  return { problems: P.sort((a, b) => order[a.level] - order[b.level]), unreachable };
}
