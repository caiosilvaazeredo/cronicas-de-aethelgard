/**
 * Banco de equilíbrio do Troll do Vau (docs/coop/MECANICAS.md §6.1): uma "dupla humana média" simulada em
 * quadros, sem Phaser, contra as regras reais (`coopStep`, `TrollSim`). Serve para calibrar e para o teste
 * de faixa em coopbalance.test.ts. Determinístico (SeededRng).
 *
 * Modelo (o que uma dupla média faz e erra — números no MECANICAS §6.1):
 * - reage ao que vê com ~18 f (300 ms) de atraso, com ruído;
 * - o alvo do troll ("tanque") fica a ~300 px na frente, mas às vezes chega perto para bater (golpe defendido)
 *   e aí precisa fugir da pancada ou aparar (aparar com erro de tempo);
 * - o outro fica nas costas batendo (Pico: lança a cada 30 f; Bolota: bolota a cada 40 f, de longe);
 * - investida: o tanque tenta o pulo duplo na hora (erro de tempo) ou atravessa o troll se está perto; o pulo
 *   tem a física do jogo (Fighter.ts): segura o 1º pulo `hold` quadros, solta (se ainda sobe a mais de 230 px/s,
 *   o pulo é cortado, `cutJumpVy`) e aperta o 2º 3 quadros depois, segurando até descer;
 * - pisão: sai da sombra (às vezes esquece);
 * - balão: o caído guia o balão até o parceiro e o parceiro reanima quando não há aviso de golpe.
 */
import { SeededRng } from '../net/rng';
import { COOP_BOSS } from './coopLevels';
import { TROLL, TrollSim, type BossAct, type BossPlayer } from './coopboss';
import {
  createCoopState,
  coopStep,
  REVIVE_INVULN,
  REVIVER_INVULN,
  type CoopDifficulty,
  type CoopInput,
  type CoopPlayerView,
  type CoopPoint,
  type Pi,
} from './coop';

const FLOOR = 472;
const X0 = 50;
const X1 = 1270;
// Física do pulo igual à do jogo (config GRAVITY/JUMP_V, Fighter DOUBLE_JUMP/JUMP_CUT_V; Arcade a 60 passos/s:
// vy += g, depois y += vy). Sem importar Fighter.ts, que puxa o Phaser.
const GF = 1500 / 3600; // px/f²
const JV = 580 / 60;
const JV2 = (580 * 0.88) / 60;
const JCUT = 230 / 60; // pulo variável: soltar PULAR subindo mais rápido que isto corta para isto
/** Do soltar o 1º pulo ao apertar o 2º (quadros): o dedo leva ~50 ms. */
export const REPRESS_F = 3;
const RUN = 4; // px/f
const BODY_W = 40;
const BODY_H = 60;

export interface DuoSkill {
  /** Atraso de reação (quadros) e ruído (±). */
  react: number;
  reactNoise: number;
  /** Chance de o tanque chegar perto para bater de frente num ciclo. */
  greed: number;
  /** Chance de tentar aparar (em vez de fugir) quando a pancada vem e está perto. */
  parryTry: number;
  /** Erro (desvio, quadros) do aparar e da hora do pulo da investida. */
  timing: number;
  /** Quadros que segura o 1º pulo antes de soltar para o 2º (média e ruído ±). Menos de ~14 corta o 1º pulo. */
  hold: number;
  holdNoise: number;
  /** Chance de não sair da sombra do pisão. */
  stompMiss: number;
  /** Robôs dos testes: sem desvio nenhum. */
  robot?: boolean;
}

export const AVERAGE: DuoSkill = { react: 18, reactNoise: 6, greed: 0.3, parryTry: 0.3, timing: 6, stompMiss: 0.12, hold: 16, holdNoise: 3 };
export const ROBOT: DuoSkill = { react: 0, reactNoise: 0, greed: 1, parryTry: 0, timing: 0, stompMiss: 1, robot: true, hold: 16, holdNoise: 0 };

/**
 * Altura (px acima do chão) a cada quadro de um pulo duplo com a física do jogo: aperta no quadro 0, segura
 * `hold` quadros, solta, aperta o 2º em `second` e segura. Índice i = altura depois do passo i.
 */
export function jumpArc(hold: number, second: number): number[] {
  let feet = 0;
  let vy = 0;
  let grounded = true;
  let jumps = 0;
  let cut = false;
  let prev = false;
  const hs: number[] = [];
  for (let f = 0; f < 120; f++) {
    const held = f < hold || f >= second;
    if (cut) {
      if (vy >= 0) cut = false;
      else if (!held) {
        vy = Math.max(vy, -JCUT);
        cut = false;
      }
    }
    if (held && !prev) {
      if (grounded) [vy, grounded, jumps, cut] = [-JV, false, 1, true];
      else if (jumps < 2) [vy, jumps, cut] = [-JV2, 2, true];
    }
    prev = held;
    if (!grounded) {
      vy += GF;
      feet += vy;
      if (feet >= 0) [feet, vy, grounded, jumps] = [0, 0, true, 0];
    }
    hs.push(-feet);
    if (f > 5 && grounded) break;
  }
  return hs;
}

/** Quadros em que a investida acerta quem está no caminho: da testa encostar até o centro passar (só a frente). */
export const chargeHazardF = (bodyW = BODY_W): number => Math.ceil((TROLL.hurtW + bodyW) / 2 / TROLL.chargeV);

/**
 * Folga do pulo duplo sobre a investida: antecedências `lead` (quadros entre apertar o 1º pulo e a testa do troll
 * encostar) que passam, para o padrão de botão (hold, second). `n` = quantas passam (folga ≈ ±(n − 1)/2).
 */
export function chargeSlack(hold: number, second: number, chargeH: number = TROLL.chargeH, bodyW = BODY_W): { lo: number; hi: number; n: number } {
  const hs = jumpArc(hold, second);
  const L = chargeHazardF(bodyW);
  let lo = Infinity;
  let hi = -Infinity;
  for (let lead = 0; lead < hs.length; lead++) {
    let ok = true;
    for (let k = 0; k < L && ok; k++) ok = (hs[lead + k] ?? 0) >= chargeH;
    if (ok) [lo, hi] = [Math.min(lo, lead), Math.max(hi, lead)];
  }
  return hi < lo ? { lo: 0, hi: -1, n: 0 } : { lo, hi, n: hi - lo + 1 };
}

interface P {
  x: number;
  feet: number;
  vy: number;
  grounded: boolean;
  jumps: number;
  cut: boolean;
  alive: boolean;
  invulnF: number;
  attackT: number;
  attackId: number;
  facing: 1 | -1;
  holdAttack: boolean;
  plan?: { kind: 'jump'; at: number; hold: number; second: number } | { kind: 'parry'; at: number };
  greedy: boolean;
  dodgeFrom?: number;
}

interface Snap {
  phase: string;
  t: number;
  x: number;
  facing: 1 | -1;
  target: Pi;
  rocks: number[];
}

export interface FightResult {
  won: boolean;
  frames: number;
  hpLeft: number;
  wipes: number;
  deaths: number;
  /** Mortes por padrão do troll (fase em que o golpe saiu). */
  causes: Record<string, number>;
}

/** Uma tentativa (até vencer, fim de jogo ou `maxF`). */
export function fightOnce(diff: CoopDifficulty, skill: DuoSkill, seed: number, maxF = 60 * 420): FightResult {
  const rng = new SeededRng(seed);
  const s = createCoopState(diff, { boss: true, left: 0 });
  const troll = new TrollSim({ x0: X0, x1: X1, floor: FLOOR, x: COOP_BOSS.tile * 64 + 32, seed: seed ^ 0x7a011, enterF: 90 });
  s.boss!.facing = COOP_BOSS.facing;
  const ps: P[] = [0, 1].map((i) => ({
    x: (COOP_BOSS.playerTiles[i] ?? 3) * 64 + 32,
    feet: FLOOR,
    vy: 0,
    grounded: true,
    jumps: 0,
    cut: false,
    alive: true,
    invulnF: 0,
    attackT: -1,
    attackId: 0,
    facing: 1 as 1 | -1,
    holdAttack: false,
    greedy: false,
  }));
  const prev = [
    { reserve: false, attack: false, jump: false },
    { reserve: false, attack: false, jump: false },
  ];
  const hist: Snap[] = [];
  const shots: Array<{ p: Pi; x: number; dir: number }> = [];
  let died: [CoopPoint | undefined, CoopPoint | undefined] = [undefined, undefined];
  let lastPhase = '';
  const noise = (k: number) => Math.round((rng.next() * 2 - 1) * k);
  let deaths = 0;
  const causes: Record<string, number> = {};
  for (let f = 0; f < maxF; f++) {
    const b = s.boss!;
    hist.push({ phase: troll.phase, t: troll.t, x: troll.x, facing: b.facing, target: b.target, rocks: [...troll.rocks] });
    if (hist.length > 40) hist.shift();
    const lag = skill.robot ? 0 : Math.max(0, Math.min(hist.length - 1, skill.react + noise(skill.reactNoise)));
    const seen = hist[hist.length - 1 - lag];
    const now = hist[hist.length - 1];
    const newPhase = troll.phase !== lastPhase;
    lastPhase = troll.phase;
    const inputs: CoopInput[] = [];
    for (const i of [0, 1] as Pi[]) {
      const me = ps[i];
      const mate = ps[1 - i];
      const inp: CoopInput = { reserve: false, attack: false, jump: false, down: false, dirX: 0 };
      inputs.push(inp);
      if (me.invulnF > 0) me.invulnF--;
      if (!me.alive) {
        // Balão: guia até o parceiro.
        const bl = s.balloons[i];
        if (bl && mate.alive) inp.dirX = mate.x > bl.x + 4 ? 1 : mate.x < bl.x - 4 ? -1 : 0;
        continue;
      }
      const tank = seen.target === i;
      const fc = seen.facing;
      const dx = me.x - seen.x;
      let want = me.x;
      let attack = false;
      const mateBalloon = s.balloons[1 - i];
      const danger = seen.phase === 'slamWarn' || seen.phase === 'chargeWarn' || seen.phase === 'charge' || seen.phase === 'stompWarn';
      if (mateBalloon && !(tank && danger) && !skill.robot) {
        want = mateBalloon.x;
        if (Math.abs(me.x - mateBalloon.x) < 50) me.holdAttack = true;
      } else me.holdAttack = false;
      if (newPhase && troll.phase === 'idle') me.greedy = !skill.robot && rng.next() < skill.greed;
      if (!me.holdAttack) {
        if (tank) {
          // Na frente do troll.
          const away = Math.sign(dx) || -fc;
          want = me.greedy || skill.robot ? seen.x + fc * 110 : seen.x + fc * 300;
          if (skill.robot) attack = true;
          else if (me.greedy) attack = Math.abs(dx) < 140;
          if (!skill.robot && seen.phase === 'slamWarn' && Math.abs(dx) < 250) {
            if (!me.plan && rng.next() < skill.parryTry) me.plan = { kind: 'parry', at: f + seen.t - lag - 5 + noise(skill.timing) };
            if (!me.plan) want = seen.x + away * 400;
          }
          if (!skill.robot && seen.phase === 'chargeWarn' && !me.plan) {
            if (Math.abs(dx) < 70) want = seen.x - fc * 150; // atravessa
            else {
              // Pulo duplo: mira o meio da folga do seu jeito de apertar (hold); erra a hora e o hold.
              const arrive = Math.max(0, (Math.abs(dx) - (TROLL.hurtW + BODY_W) / 2) / TROLL.chargeV);
              const contact = seen.t - lag + arrive;
              const aim = chargeSlack(skill.hold, skill.hold + REPRESS_F);
              const lead = aim.n ? (aim.lo + aim.hi) / 2 : 20;
              const hold = Math.max(1, skill.hold + noise(skill.holdNoise));
              me.plan = { kind: 'jump', at: f + Math.max(0, Math.round(contact - lead) + noise(skill.timing)), hold, second: hold + REPRESS_F };
            }
          }
        } else {
          // Nas costas.
          const ranged = i === 1;
          want = seen.x - fc * (ranged ? 220 : 60);
          attack = Math.sign(dx) === -fc || troll.phase === 'exposed' || b.exposed > 0 || b.turning > 0 || b.stun > 0;
          if (b.exposed > 0 || b.stun > 0) want = seen.x - Math.sign(seen.x - me.x || 1) * (ranged ? 200 : 60);
          // Indo para as costas pela frente: com a pancada avisada, espera fora da área.
          if (!skill.robot && seen.phase === 'slamWarn' && Math.sign(dx) === fc && Math.abs(dx) < 250) want = seen.x + fc * 300;
        }
        if (!skill.robot && seen.phase === 'stompWarn') {
          const r = seen.rocks.find((x) => Math.abs(x - me.x) < 80);
          if (r !== undefined) {
            if (me.dodgeFrom === undefined) me.dodgeFrom = rng.next() < skill.stompMiss ? NaN : r;
            if (!Number.isNaN(me.dodgeFrom)) want = r + (me.x >= r ? 100 : -100);
          }
        } else me.dodgeFrom = undefined;
      }
      // Planos (pulo / aparar).
      if (me.plan?.kind === 'parry') {
        if (f === me.plan.at) attack = true;
        if (f > me.plan.at + 2) me.plan = undefined;
        want = me.x;
      } else if (me.plan?.kind === 'jump') {
        want = me.x;
        // `jump` aqui é o botão segurado (o aperto é a borda, com `prev`).
        const e = f - me.plan.at;
        inp.jump = (e >= 0 && e < me.plan.hold) || (e >= me.plan.second && e < me.plan.second + 40);
        if (e > 80) me.plan = undefined;
      }
      want = Math.max(X0 + 24, Math.min(X1 - 24, want));
      const d = want - me.x;
      inp.dirX = d > 3 ? 1 : d < -3 ? -1 : 0;
      if (me.holdAttack) inp.attack = true;
      else if (attack) inp.attack = true;
      // Encara o troll para bater.
      if (attack && !me.holdAttack) me.facing = now.x > me.x ? 1 : -1;
      else if (inp.dirX) me.facing = inp.dirX;
    }
    // Física dos jogadores + golpes.
    for (const i of [0, 1] as Pi[]) {
      const me = ps[i];
      const inp = inputs[i];
      if (!me.alive) continue;
      me.x = Math.max(X0 + 20, Math.min(X1 - 20, me.x + inp.dirX * RUN));
      // Pulo variável (Fighter.ts): soltou PULAR ainda subindo rápido → corta (cutJumpVy).
      if (me.cut) {
        if (me.vy >= 0) me.cut = false;
        else if (!inp.jump) {
          me.vy = Math.max(me.vy, -JCUT);
          me.cut = false;
        }
      }
      if (inp.jump && !prev[i].jump) {
        if (me.grounded) {
          me.vy = -JV;
          me.grounded = false;
          me.jumps = 1;
          me.cut = true;
        } else if (me.jumps < 2) {
          me.vy = -JV2;
          me.jumps = 2;
          me.cut = true;
        }
      }
      if (!me.grounded) {
        me.vy += GF;
        me.feet += me.vy;
        if (me.feet >= FLOOR) {
          me.feet = FLOOR;
          me.vy = 0;
          me.grounded = true;
          me.jumps = 0;
          me.cut = false;
        }
      }
      const cycle = i === 0 ? 30 : 40;
      if (me.attackT >= 0) me.attackT++;
      if (me.attackT >= cycle) me.attackT = -1;
      if (inp.attack && !me.holdAttack && me.attackT < 0) {
        me.attackT = 0;
        me.attackId++;
      }
      if (i === 1 && me.attackT === 23) shots.push({ p: 1, x: me.x, dir: me.facing });
    }
    // Tiros de Bolota.
    for (let k = shots.length - 1; k >= 0; k--) {
      const sh = shots[k];
      sh.x += sh.dir * 9.33;
      const bx = troll.box();
      if (sh.x > bx.x1 && sh.x < bx.x2 && troll.phase !== 'enter' && troll.phase !== 'dead') {
        troll.queueShot(sh.p, sh.x, FLOOR - 60, 0);
        shots.splice(k, 1);
      } else if (sh.x < X0 || sh.x > X1 || Math.abs(sh.x - ps[1].x) > 500) shots.splice(k, 1);
    }
    const views = ps.map((me, i): CoopPlayerView => ({
      x: me.x,
      feet: me.feet,
      vy: me.vy * 60,
      grounded: me.grounded,
      alive: me.alive,
      form: i === 0 ? 'pico' : 'bolota',
      base: i === 0 ? 'pico' : 'bolota',
      facing: me.facing,
      bodyW: BODY_W,
      bodyH: BODY_H,
      input: inputs[i],
      inputPrev: prev[i],
      hurtAgo: 255,
    })) as [CoopPlayerView, CoopPlayerView];
    const bp = ps.map(
      (me, i): BossPlayer => ({
        x: me.x,
        feet: me.feet,
        vy: me.vy * 60,
        alive: me.alive,
        invulnerable: me.invulnF > 0,
        bodyW: BODY_W,
        bodyH: BODY_H,
        hit:
          me.alive && i === 0 && me.attackT >= 11 && me.attackT <= 19
            ? { x1: Math.min(me.x, me.x + me.facing * 80), x2: Math.max(me.x, me.x + me.facing * 80), y1: me.feet - 64, y2: me.feet }
            : null,
        attackId: me.attackId,
        formed: false,
      }),
    ) as [BossPlayer, BossPlayer];
    const acts: BossAct[] = [];
    troll.collect(b, bp, acts);
    const ev = coopStep(s, views, { screens: 1, screenIdx: 0, edgeReached: [false, false], solidAt: (_x, y) => y >= FLOOR, deathY: 508, died, boss: troll.view() });
    troll.step(b, bp, diff, ev, acts);
    died = [undefined, undefined];
    for (const i of [0, 1] as Pi[]) prev[i] = { reserve: false, attack: inputs[i].attack, jump: inputs[i].jump };
    if (acts.some((a) => a.k === 'defeated')) return { won: true, frames: f, hpLeft: 0, wipes: s.stats.wipes, deaths, causes };
    for (const a of acts)
      if (a.k === 'hurt' && ps[a.p].alive) {
        ps[a.p].alive = false;
        ps[a.p].plan = undefined;
        deaths++;
        causes[troll.phase] = (causes[troll.phase] ?? 0) + 1;
        died[a.p] = { x: ps[a.p].x, y: ps[a.p].feet - BODY_H / 2 };
      }
    for (const e of ev) {
      if (e.k === 'gameOver') return { won: false, frames: f, hpLeft: b.hp, wipes: s.stats.wipes, deaths, causes };
      if (e.k === 'wipe') troll.onWipe(b);
      if (e.k === 'reviverShield') ps[e.by].invulnF = Math.max(ps[e.by].invulnF, REVIVER_INVULN);
      if (e.k === 'revive') Object.assign(ps[e.owner], { alive: true, x: e.x, feet: FLOOR, vy: 0, grounded: true, invulnF: REVIVE_INVULN });
      if (e.k === 'respawn') {
        const m = ps[1 - e.p];
        const x = e.at === 'mate' && m.alive ? m.x - 40 * m.facing : X0 + 150 + e.p * 60;
        Object.assign(ps[e.p], { alive: true, x, feet: FLOOR, vy: 0, grounded: true, invulnF: 72, plan: undefined });
      }
    }
  }
  return { won: false, frames: maxF, hpLeft: s.boss!.hp, wipes: s.stats.wipes, deaths, causes };
}

/** Primeira vez na luta: mais lenta, mais gulosa, erra mais o tempo. */
export const NOVICE: DuoSkill = { react: 24, reactNoise: 8, greed: 0.6, parryTry: 0.15, timing: 10, stompMiss: 0.25, hold: 14, holdNoise: 4 };

/** Habilidade na tentativa `k` (0 = primeira): aprende de NOVICE até AVERAGE em 3 tentativas. */
export function learned(k: number): DuoSkill {
  const a = Math.min(1, k / 3);
  const mix = (x: number, y: number) => x + (y - x) * a;
  return {
    react: Math.round(mix(NOVICE.react, AVERAGE.react)),
    reactNoise: Math.round(mix(NOVICE.reactNoise, AVERAGE.reactNoise)),
    greed: mix(NOVICE.greed, AVERAGE.greed),
    parryTry: mix(NOVICE.parryTry, AVERAGE.parryTry),
    timing: Math.round(mix(NOVICE.timing, AVERAGE.timing)),
    stompMiss: mix(NOVICE.stompMiss, AVERAGE.stompMiss),
    hold: Math.round(mix(NOVICE.hold, AVERAGE.hold)),
    holdNoise: Math.round(mix(NOVICE.holdNoise, AVERAGE.holdNoise)),
  };
}

/**
 * Tentativas até a primeira vitória de `n` duplas que aprendem (learned), no máximo `cap` cada (quem não
 * venceu conta `cap + 1`). Devolve a média e a taxa de vitória na 1ª tentativa e com a dupla já "média".
 */
export function attemptsToWin(diff: CoopDifficulty, n = 60, cap = 10, seed0 = 1): { mean: number; first: number; steady: number } {
  let sum = 0;
  let first = 0;
  let steady = 0;
  let steadyN = 0;
  for (let d = 0; d < n; d++) {
    let k = 0;
    for (; k < cap; k++) {
      const r = fightOnce(diff, learned(k), seed0 + d * 7919 + k * 104729);
      if (k >= 3) {
        steadyN++;
        if (r.won) steady++;
      }
      if (r.won) break;
    }
    if (k === 0) first++;
    sum += k + 1;
  }
  return { mean: sum / n, first: first / n, steady: steadyN ? steady / steadyN : 1 };
}
