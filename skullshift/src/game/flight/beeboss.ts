import type Phaser from 'phaser';
import { DEPTH } from '../../config';
import { warnSfx } from '../boss';
import type { Difficulty } from '../progress';
import { sfx } from '../settings';
import type { ShotKind } from './art';
import { WARN_LINE } from './bossart';
import { semSombra } from './ridersheets';
import type { FlightWorld, Shot } from './world';

// ---------- contas puras (testadas em beeboss.test.ts) ----------

/** Nenhum aviso dura menos que isto (ms), em parte ou dificuldade nenhuma. */
export const MIN_WARN = 450;
/** Teto de tiros inimigos na tela (celular). */
export const SHOT_CAP = 32;
/** Mira do Mergulho nas partes II e III; trava nos últimos DIVE_LOCK ms. */
export const BEE_DIVE_AIM = [650, 520] as const;
export const DIVE_LOCK = 250;
/** Volta completa do oito (ms) e intervalo entre anéis: um por canto do 8. */
export const DANCE_MS = 3000;
export const DANCE_RINGS = 6;

export type BeePattern = 'favo' | 'ferroes' | 'guarda' | 'mergulho' | 'chuva' | 'danca' | 'misto';
/** Ordem fixa dos ataques em cada parte da luta (o novo vem primeiro). */
export const BEE_POOLS: BeePattern[][] = [
  ['favo', 'ferroes'],
  ['guarda', 'mergulho', 'chuva'],
  ['danca', 'mergulho', 'misto', 'guarda'],
];

/** Aviso ajustado pela dificuldade, sem passar do mínimo. */
export function warnMs(ms: number, diff: Difficulty): number {
  return Math.max(MIN_WARN, Math.round(ms * (diff === 'easy' ? 1.25 : diff === 'hard' ? 0.9 : 1)));
}

/** Avisos (ms) de cada padrão do rei, por parte (0 a 2). */
export function beeWarn(p: Exclude<BeePattern, 'misto'>, stage: number, diff: Difficulty): number {
  const late = stage >= 2;
  const base = { favo: late ? 420 : 500, ferroes: late ? 600 : 700, guarda: late ? 650 : 800, mergulho: BEE_DIVE_AIM[late ? 1 : 0], chuva: 700, danca: 450 }[p];
  return warnMs(base, diff);
}

/** Brecha (ms) depois do padrão: o rei para e não atira. Depois do Mergulho ele fica tonto. */
export function beeBreak(p: BeePattern, stage: number): number {
  if (p === 'mergulho') return stage >= 2 ? 1200 : 1400;
  return [1000, 900, 700][stage];
}

/** As quatro faixas da Guarda (y). */
export const guardLanes = (top: number): number[] => [0, 1, 2, 3].map((i) => top + 100 + i * 114);

/** Faixa que fica vazia: vizinha da do jogador (obriga a mexer, mas sempre dá tempo). */
export function guardEmpty(lane: number, k: number): number {
  const d = k % 2 ? 1 : -1;
  return lane + d >= 0 && lane + d <= 3 ? lane + d : lane - d;
}

/** Colunas da Chuva: uma a cada 90 px, da esquerda até perto da borda direita. */
export function rainColumns(left: number, right: number): number[] {
  const out: number[] = [];
  for (let x = left + 60; x <= right - 90; x += 90) out.push(x);
  return out;
}

/** Primeira coluna vazia de cada onda: a mais perto do jogador, depois anda `step` e volta nas pontas. */
export function rainGaps(cols: number[], px: number, waves: number, gap: number, step: number): number[] {
  // Sempre com coluna dos dois lados: o vão tem a largura inteira.
  const max = cols.length - gap - 1;
  let g = 1;
  const mid = (i: number) => (cols[i] + cols[i + gap - 1]) / 2;
  for (let i = 1; i <= max; i++) if (Math.abs(mid(i) - px) < Math.abs(mid(g) - px)) g = i;
  let d = g + step <= max ? step : -step;
  const out = [g];
  while (out.length < waves) {
    if (g + d > max || g + d < 1) d = -d;
    g = Math.max(1, Math.min(max, g + d));
    out.push(g);
  }
  return out;
}

/** Direções das gotas do favo (igualmente espaçadas). */
export const combAngles = (n: number, turn: number): number[] => Array.from({ length: n }, (_, i) => turn + (i / n) * Math.PI * 2);

/** Onde o favo para: o ponto pedido ou, se o jogador estiver a menos de 180 px, para o lado dele. */
export function combSpot(x: number, y: number, px: number, py: number, right: number): number {
  if (Math.hypot(px - x, py - y) >= 180) return x;
  return px + 180 <= right - 60 ? px + 180 : px - 180;
}

/** Posição no oito deitado, em relação ao centro. */
export function danceAt(ms: number, ax: number, ay: number): { x: number; y: number } {
  const a = (ms / DANCE_MS) * Math.PI * 2;
  return { x: Math.sin(a) * ax, y: Math.sin(a * 2) * ay };
}
/** Hora do anel `k`: nos quatro cantos do 8, um a cada 750 ms (o primeiro canto só apresenta a dança). */
export const danceRing = (k: number): number => DANCE_MS / 8 + (k + 1) * (DANCE_MS / 4);

/** Direção do Mergulho: para o jogador, mas sempre para a esquerda (até 54° da horizontal). */
export function diveAngle(x: number, y: number, px: number, py: number): number {
  const off = Math.atan2(py - y, Math.max(1, x - px));
  return Math.PI - Math.max(-0.95, Math.min(0.95, off));
}

/** Gira `a` na direção de `to`, no máximo `max` rad. */
export function turnTo(a: number, to: number, max: number): number {
  const d = Math.atan2(Math.sin(to - a), Math.cos(to - a));
  return a + Math.max(-max, Math.min(max, d));
}

// ---------- a luta ----------

export type Pose = 'idle' | 'attack' | 'aim' | 'dive' | 'dizzy' | 'hurt';
type Img = Phaser.GameObjects.Image;

/** O corpo do chefe, como os padrões o enxergam (quem cuida dele é FlightBoss). */
export interface BossRig {
  readonly w: FlightWorld;
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly stage: number;
  readonly diff: Difficulty;
  /** Onde ele paira: distância da borda direita, altura e balanço vertical. */
  goal: { dx: number; y: number; sway: number };
  /** Movimento próprio do padrão, no lugar de pairar. */
  move?: (dt: number) => void;
  /** Agenda dentro do padrão em curso: cancelado o padrão, não acontece. */
  after(ms: number, fn: () => void): void;
  pose(p: Pose): void;
  /** Enfeite do padrão (aviso, mira...): some se ele for cancelado. */
  keep<T extends Phaser.GameObjects.GameObject>(o: T): T;
  toss(o: Phaser.GameObjects.GameObject): void;
  /** Fim do padrão: começa a brecha. */
  done(breakMs: number): void;
}

/** Tiro inimigo, respeitando o teto; devolve o tiro criado. */
export function fire(w: FlightWorld, x: number, y: number, a: number, speed: number, kind: ShotKind): Shot | undefined {
  let n = 0;
  for (const sh of w.shots) if (sh.enemy && sh.r >= 0) n++;
  if (n >= SHOT_CAP) return undefined;
  w.enemyShot(x, y, a, speed, kind);
  return w.shots[w.shots.length - 1];
}

/** Linha de aviso saindo de (x, y) na direção `a`. */
export function warnLine(rig: BossRig, x: number, y: number, a: number, len = WARN_LINE): Img {
  const o = rig.keep(rig.w.scene.add.image(x, y, 'fb_line0').setOrigin(0, 0.5).setRotation(a).setDepth(DEPTH.fighters - 0.3));
  if (len < WARN_LINE) o.setCrop(0, 0, len, 12);
  return o;
}

/** Chuva em colunas com um vão (mel do Rei das Abelhas, brasa do Diabrete). Devolve a duração (ms). */
export function rain(rig: BossRig, o: { waves: number; warn: number; every: number; speed: number; gap: number; kind: ShotKind }): number {
  const w = rig.w;
  const y0 = w.top + 90;
  const cols = rainColumns(w.left, w.right);
  const gaps = rainGaps(cols, w.playerX, o.waves, o.gap, o.gap === 2 && cols.length > 8 ? 2 : 1);
  gaps.forEach((g, i) =>
    rig.after(i * o.every, () => {
      warnSfx();
      const xs = cols.filter((_, c) => c < g || c >= g + o.gap);
      const warn = xs.map((x) => ({
        line: warnLine(rig, x, y0 + 16, Math.PI / 2, w.bottom - y0),
        drop: rig.keep(w.scene.add.image(x, y0, 'fb_drip').setDepth(DEPTH.projectiles)),
      }));
      // A gota incha antes de cair (as linhas seguem tracejadas: cheias, viram uma grade de lasers).
      rig.after(o.warn - 250, () => warn.forEach((d) => d.drop.setTexture(`${w.ember ? 'coldbolt' : o.kind}0`).setRotation(Math.PI / 2)));
      rig.after(o.warn, () => {
        for (const d of warn) {
          rig.toss(d.line);
          rig.toss(d.drop);
        }
        for (const x of xs) {
          const sh = fire(w, x, y0, Math.PI / 2, o.speed, o.kind);
          if (sh) sh.move = (q) => void (q.obj.y > w.bottom + 60 && (q.r = -1));
        }
      });
    }),
  );
  return (o.waves - 1) * o.every + o.warn + ((w.bottom - y0) / o.speed) * 1000;
}

interface Comb {
  obj: Img;
  hp: number;
  t: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  warn: number;
  speed: number;
  angles: number[];
  ticks: Img[];
}
interface Guard {
  obj: Phaser.GameObjects.Sprite;
  spear: Img;
  line: Img;
  hp: number;
  t: number;
  /** Aviso total (ms), já com a vez dele na fila. */
  warn: number;
  speed: number;
}

const COMB_FLY = 600;
const easeOut = (k: number) => 1 - (1 - Math.min(1, k)) ** 3;

/** Os ataques do Rei das Abelhas e o que ele põe no ar (favos, guardas e ferrões têm vida própria). */
export class BeeFight {
  private combs: Comb[] = [];
  private guards: Guard[] = [];
  private stings: Array<{ sh: Shot; hp: number }> = [];
  private aim?: { obj: Img; locked: boolean };
  private flip = 0;

  constructor(private rig: BossRig) {}

  start(p: BeePattern): void {
    const { rig } = this;
    const stage = rig.stage;
    rig.goal = { dx: 240, y: this.mid, sway: 90 };
    const end = (ms: number) => rig.after(ms, () => rig.done(beeBreak(p, stage)));
    if (p === 'favo') end(this.favo());
    else if (p === 'ferroes') end(this.ferroes());
    else if (p === 'misto') {
      this.favo();
      rig.after(500, () => end(this.ferroes()));
    } else if (p === 'guarda') end(this.guarda(stage >= 2 ? 2 : 1));
    else if (p === 'danca') end(this.danca());
    else if (p === 'chuva') {
      // Sobe para o canto e deixa o céu inteiro para o mel.
      rig.goal = { dx: 200, y: rig.w.top + 125, sway: 10 };
      rig.pose('aim');
      end(rain(rig, { waves: rig.diff === 'easy' ? 2 : 3, warn: beeWarn('chuva', stage, rig.diff), every: 1000, speed: 330, gap: 2, kind: 'honey' }));
    } else this.mergulho(0, stage >= 2 ? 2 : 1);
  }

  private get mid(): number {
    return (this.rig.w.top + this.rig.w.bottom) / 2 + 25;
  }
  private get less(): number {
    return this.rig.diff === 'easy' ? 1 : 0;
  }

  /** Favo que se abre: para no ar, mostra as direções e solta as gotas. Quebrado antes, não solta nada. */
  private favo(): number {
    const { rig } = this;
    const w = rig.w;
    const warn = beeWarn('favo', rig.stage, rig.diff);
    rig.pose('attack');
    [[0.4, 160], [0.62, 380]].forEach(([fx, dy], i) =>
      rig.after(200 + i * 250, () => {
        sfx('pick', 0.5);
        const y1 = w.top + dy;
        const x1 = combSpot(w.left + (w.right - w.left) * fx, y1, w.playerX, w.playerY, w.right);
        const x0 = rig.sprite.x - 70;
        const y0 = rig.sprite.y;
        const obj = rig.keep(w.scene.add.image(x0, y0, 'fb_comb0').setDepth(DEPTH.projectiles - 0.1));
        this.combs.push({ obj, hp: 5, t: 0, x0, y0, x1, y1, warn, speed: rig.stage >= 2 ? 260 : 230, angles: combAngles(6 - this.less, i ? 0 : Math.PI / 6), ticks: [] });
      }),
    );
    rig.after(900, () => rig.pose('idle'));
    return 450 + COMB_FLY + warn + 300;
  }

  /** Ferrões guiados: a mira segue o jogador, trava, e o ferrão sai em arco. */
  private ferroes(): number {
    const { rig } = this;
    const w = rig.w;
    const warn = beeWarn('ferroes', rig.stage, rig.diff);
    const every = MIN_WARN + 50;
    const n = 2 - this.less;
    const obj = rig.keep(w.scene.add.image(w.playerX, w.playerY - 14, 'fb_aim0').setDepth(DEPTH.fx));
    this.aim = { obj, locked: false };
    rig.pose('aim');
    warnSfx();
    for (let i = 0; i < n; i++) {
      const at = warn + i * every;
      rig.after(at - 200, () => {
        this.aim!.locked = true;
        obj.setTexture('fb_aim1');
        sfx('clack', 1.2);
      });
      rig.after(at, () => {
        rig.pose('attack');
        // Sai para cima ou para baixo da mira e curva: não vem na linha do tiro do jogador.
        const x = rig.sprite.x - 70;
        const y = rig.sprite.y + 20;
        const a0 = Math.atan2(obj.y - y, obj.x - x) + (i % 2 ? -0.5 : 0.5);
        const v = rig.stage >= 2 ? 370 : 340;
        const sh = fire(w, x, y, a0, v, 'honey');
        if (sh) this.arm(sh, a0, v);
        this.aim!.locked = false;
        obj.setTexture('fb_aim0');
        if (i === n - 1) {
          rig.toss(obj);
          this.aim = undefined;
        }
      });
    }
    return warn + (n - 1) * every + 900;
  }

  private arm(sh: Shot, a: number, v: number): void {
    const w = this.rig.w;
    sh.anim = 'fb_sting';
    sh.obj.setTexture('fb_sting0');
    sh.r = 8;
    let free = false;
    sh.move = (q, dt) => {
      // A menos de 140 px na horizontal ele já não curva: cortar para o lado resolve.
      free ||= q.obj.x - w.playerX < 140 || !w.playerAlive;
      if (!free) a = turnTo(a, Math.atan2(w.playerY - 14 - q.obj.y, w.playerX - q.obj.x), 1.6 * dt);
      q.vx = Math.cos(a) * v;
      q.vy = Math.sin(a) * v;
      q.obj.setRotation(a);
    };
    this.stings.push({ sh, hp: 2 });
  }

  /** Guarda real: três lanceiras riscam três das quatro faixas. */
  private guarda(waves: number): number {
    const { rig } = this;
    const w = rig.w;
    const warn = beeWarn('guarda', rig.stage, rig.diff);
    const speed = rig.stage >= 2 ? 580 : 520;
    const lanes = guardLanes(w.top);
    let empty = 0;
    rig.pose('aim');
    for (let k = 0; k < waves; k++) {
      rig.after(k * 1200, () => {
        const lane = lanes.reduce((b, y, i) => (Math.abs(y - w.playerY) < Math.abs(lanes[b] - w.playerY) ? i : b), 0);
        // A segunda onda muda só uma posição em relação à primeira.
        empty = guardEmpty(k ? empty : lane, this.flip++);
        const skip = this.less ? guardEmpty(empty, this.flip) : -1;
        sfx('boss', 1.6);
        let turn = 0;
        lanes.forEach((y, i) => {
          if (i === empty || i === skip) return;
          const s = w.scene;
          const key = semSombra(s, `${w.enemy}_idle`);
          const obj = rig.keep(s.add.sprite(w.right + 60, y, key).setScale(1).setFlipX(true).setDepth(DEPTH.fighters + 0.1).play(key));
          const spear = rig.keep(s.add.image(obj.x - 50, y + 12, 'fb_spear').setDepth(DEPTH.fighters + 0.2));
          const stop = w.right - guardStop(w.right - w.left);
          const line = warnLine(rig, stop - 90, y + 12, Math.PI, Math.min(WARN_LINE, stop - 90 - w.left));
          this.guards.push({ obj, spear, line, hp: 3, t: 0, warn: warn + turn++ * 180, speed });
        });
      });
    }
    return (waves - 1) * 1200 + warn + 360 + 1000;
  }

  /** Mergulho: vai ao canto, mira, trava e atravessa a tela. Só o último o deixa tonto. */
  private mergulho(i: number, n: number, y = 0): void {
    const { rig } = this;
    const w = rig.w;
    const sp = rig.sprite;
    const hi = w.top + 100;
    const lo = w.bottom - 48;
    y = i ? (y === hi ? lo : hi) : w.playerY > (hi + lo) / 2 ? hi : lo;
    if (i) sp.setPosition(w.right + 180, y);
    const x0 = sp.x;
    const y0 = sp.y;
    let t = 0;
    rig.pose('idle');
    rig.move = (dt) => {
      t += dt * 1000;
      const k = easeOut(t / 450);
      sp.setPosition(x0 + (w.right - 150 - x0) * k, y0 + (y - y0) * k);
    };
    const warn = beeWarn('mergulho', rig.stage, rig.diff);
    rig.after(450, () => {
      let a = diveAngle(sp.x, sp.y, w.playerX, w.playerY - 14);
      let locked = false;
      const line = warnLine(rig, sp.x, sp.y, a);
      rig.pose('aim');
      sfx('boss', 1.8);
      rig.move = () => {
        if (!locked) a = diveAngle(sp.x, sp.y, w.playerX, w.playerY - 14);
        line.setRotation(a);
        sp.setRotation(a - Math.PI);
      };
      rig.after(warn - DIVE_LOCK, () => {
        locked = true;
        line.setTexture('fb_line1');
        sfx('clack', 0.7);
      });
      rig.after(warn, () => {
        rig.toss(line);
        rig.pose('dive');
        sfx('attack', 0.6);
        const v = rig.stage >= 2 ? 1050 : 950;
        let trail = 0;
        rig.move = (dt) => {
          sp.x += Math.cos(a) * v * dt;
          sp.y += Math.sin(a) * v * dt;
          trail += v * dt;
          if (trail >= 90) {
            trail -= 90;
            this.drip(sp.x, sp.y);
          }
          if (sp.x > w.left - 170 && sp.y > w.top - 230 && sp.y < w.bottom + 230) return;
          rig.move = undefined;
          sp.setRotation(0);
          if (i + 1 < n) return this.mergulho(i + 1, n, y);
          sp.setPosition(w.right + 180, this.mid);
          rig.goal = { dx: 260, y: this.mid, sway: 0 };
          rig.pose('dizzy');
          let back = 0;
          rig.move = (d) => {
            back += d * 1000;
            sp.x = w.right + 180 - 440 * easeOut(back / 500);
          };
          rig.after(500, () => {
            rig.move = undefined;
            rig.done(beeBreak('mergulho', rig.stage));
          });
        };
      });
    });
  }

  /** Rastro do Mergulho: a gota para um instante, cai devagar e some. */
  private drip(x: number, y: number): void {
    const sh = fire(this.rig.w, x, y, Math.PI / 2, 0, 'honey');
    if (!sh) return;
    let t = 0;
    sh.move = (q, dt) => {
      t += dt * 1000;
      q.vy = t > 250 ? 120 : 0;
      if (t > 1600) q.r = -1;
    };
  }

  /** Dança em oito: um anel de oito gotas em cada canto do 8. */
  private danca(): number {
    const { rig } = this;
    const w = rig.w;
    const sp = rig.sprite;
    const wide = w.halfView > 500;
    const cx = wide ? 380 : 230;
    const ax = wide ? 150 : 70;
    const warn = beeWarn('danca', rig.stage, rig.diff);
    const n = DANCE_RINGS - this.less;
    const x0 = sp.x;
    const y0 = sp.y;
    let t = -500;
    let drop = 0;
    rig.pose('idle');
    rig.move = (dt) => {
      t += dt * 1000;
      const p = danceAt(Math.max(0, t), ax, 95);
      const k = easeOut((t + 500) / 500);
      sp.setPosition(x0 + (w.right - cx + p.x - x0) * k, y0 + (this.mid + p.y - y0) * k);
      // Fio de mel que desenha o oito (enfeite).
      drop += dt * 1000;
      if (t > 0 && drop > 150) {
        drop = 0;
        const o = rig.keep(w.scene.add.image(sp.x, sp.y, 'fb_drip').setDepth(DEPTH.fighters - 0.2));
        rig.after(900, () => rig.toss(o));
      }
    };
    for (let k = 0; k < n; k++) {
      const at = 500 + danceRing(k);
      rig.after(at - warn, () => {
        rig.pose('aim');
        const o = rig.keep(w.scene.add.image(sp.x, sp.y, 'fb_hex0').setDepth(DEPTH.fighters - 0.1));
        const follow = () => o.setPosition(sp.x, sp.y);
        w.scene.events.on('update', follow);
        o.once('destroy', () => w.scene.events.off('update', follow));
        rig.after(warn / 2, () => o.setTexture('fb_hex1'));
        rig.after(warn, () => rig.toss(o));
      });
      rig.after(at, () => {
        rig.pose('attack');
        sfx('pick', 0.6);
        for (const a of combAngles(8, (k % 2) * (Math.PI / 8))) fire(w, sp.x + Math.cos(a) * 80, sp.y + Math.sin(a) * 80, a, 210, 'honey');
      });
    }
    const total = 500 + danceRing(n - 1) + 350;
    rig.after(total, () => (rig.move = undefined));
    return total;
  }

  // ---------- quadro a quadro ----------

  update(time: number, dt: number): void {
    const { rig } = this;
    const w = rig.w;
    if (this.aim && !this.aim.locked) this.aim.obj.setPosition(w.playerX, w.playerY - 14);
    this.stings = this.stings.filter((q) => q.sh.r >= 0);
    this.combs = this.combs.filter((c) => {
      const before = c.t;
      c.t += dt * 1000;
      const k = easeOut(c.t / COMB_FLY);
      c.obj.setPosition(c.x0 + (c.x1 - c.x0) * k, c.y0 + (c.y1 - c.y0) * k);
      if (before < COMB_FLY && c.t >= COMB_FLY) {
        c.obj.setTexture('fb_comb1');
        c.ticks = c.angles.map((a) => rig.keep(w.scene.add.image(c.x1 + Math.cos(a) * 58, c.y1 + Math.sin(a) * 58, 'fb_tick').setRotation(a).setDepth(DEPTH.projectiles - 0.1)));
      }
      if (c.t < COMB_FLY + c.warn) return true;
      for (const a of c.angles) fire(w, c.x1 + Math.cos(a) * 20, c.y1 + Math.sin(a) * 20, a, c.speed, 'honey');
      this.crack(c);
      return false;
    });
    this.guards = this.guards.filter((g) => {
      const before = g.t;
      g.t += dt * 1000;
      const stop = w.right - guardStop(w.right - w.left);
      if (g.t < g.warn) g.obj.x = w.right + 60 + (stop - w.right - 60) * easeOut(g.t / 300);
      else g.obj.x -= g.speed * dt;
      if (before < g.warn - 250 && g.t >= g.warn - 250) g.line.setTexture('fb_line1');
      if (before < g.warn && g.t >= g.warn) {
        rig.toss(g.line);
        sfx('attack', 0.9);
      }
      g.spear.setPosition(g.obj.x - 50, g.obj.y + 12);
      // Entrando e avisando ela não machuca; só na investida.
      if (g.t >= g.warn) w.hits(g.obj.x - 10, g.obj.y, 26, time);
      if (g.hp > 0 && g.obj.x > w.left - 110) return true;
      this.fell(g);
      return false;
    });
  }

  /** Tiro do jogador em favo, guarda ou ferrão? (gasta o tiro) */
  hit(sh: Shot): boolean {
    const { x, y } = sh.obj;
    const near = (ox: number, oy: number, r: number) => Math.hypot(ox - x, oy - y) < r + sh.r;
    const c = this.combs.find((q) => near(q.obj.x, q.obj.y, 22));
    if (c) {
      if (--c.hp <= 0) this.breakComb(c);
      return true;
    }
    const g = this.guards.find((q) => q.hp > 0 && near(q.obj.x, q.obj.y, 28));
    if (g) {
      if (--g.hp <= 0) this.rig.w.pop(g.obj.x, g.obj.y);
      return true;
    }
    const s = this.stings.find((q) => q.hp > 0 && q.sh.r >= 0 && near(q.sh.obj.x, q.sh.obj.y, 8));
    if (!s) return false;
    if (--s.hp <= 0) s.sh.r = -1;
    return true;
  }

  /** Grito sônico: quebra os favos e derruba a guarda no raio (os ferrões somem como todo tiro). */
  blast(x: number, y: number, r: number): void {
    for (const c of [...this.combs]) if (Math.hypot(c.obj.x - x, c.obj.y - y) < r) this.breakComb(c);
    for (const g of this.guards)
      if (g.hp > 0 && Math.hypot(g.obj.x - x, g.obj.y - y) < r) {
        g.hp = 0;
        this.rig.w.pop(g.obj.x, g.obj.y);
      }
  }

  /** Padrão cancelado: tudo que estava no ar some (a guarda estoura). */
  clear(): void {
    for (const g of this.guards) {
      this.rig.w.pop(g.obj.x, g.obj.y);
      this.fell(g);
    }
    for (const c of this.combs) this.crack(c);
    this.guards = [];
    this.combs = [];
    this.stings = [];
    this.aim = undefined;
  }

  private breakComb(c: Comb): void {
    this.combs = this.combs.filter((q) => q !== c);
    this.crack(c);
    sfx('clack', 0.6);
  }

  private crack(c: Comb): void {
    shards(this.rig.w, c.obj.x, c.obj.y, 5);
    this.rig.toss(c.obj);
    c.ticks.forEach((o) => this.rig.toss(o));
  }

  private fell(g: Guard): void {
    this.rig.toss(g.obj);
    this.rig.toss(g.spear);
    this.rig.toss(g.line);
  }
}

/** Onde a guarda para antes de investir, a partir da borda direita (em pé, mais perto dela). */
export const guardStop = (width: number): number => Math.min(360, width * 0.3);

/** Cacos de cera espalhados (enfeite). */
export function shards(w: FlightWorld, x: number, y: number, n: number): void {
  const s = w.scene;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4;
    const o = s.add.image(x, y, 'fb_shard').setDepth(DEPTH.fx);
    s.tweens.add({ targets: o, x: x + Math.cos(a) * 90, y: y + Math.sin(a) * 70 + 50, angle: 180, duration: 420, onComplete: () => o.destroy() });
  }
}
