import type { Controller, Intent } from './controls';
import type { Fighter } from './Fighter';
import type { Level } from './level';

/**
 * Adversário do Versus controlado pelo computador. Quer o mesmo que um jogador: chegar ao fim do
 * lado oposto. Corre para lá; quando o outro bloqueia o caminho, luta (golpeia de perto, às vezes
 * espera o golpe e responde no tempo do contra, pula por cima); pula buracos e degraus, pega itens
 * no caminho e, se ficar preso, pula.
 */
export interface CpuWorld {
  level: Level;
  self: () => Fighter;
  foe: () => Fighter;
  /** Lado do objetivo: 1 = direita (P1), -1 = esquerda (P2). */
  goal: number;
  /** Há item ao alcance de pegar? */
  itemNear: () => boolean;
  dt: () => number;
  /** Sorteio da CPU. Passe o `rand` de net/random (com semente quando há uma): a mesma semente dá a mesma partida (V8). */
  rand?: () => number;
  /** Quem tem a vez (índice do jogador; -1 = ninguém). Sem a vez, a CPU persegue o outro para tomá-la (MVP3-01). */
  leader?: () => number;
  /** Tiros vindo contra a CPU (os dos outros): posição e velocidade horizontal (px/s). */
  shots?: () => ReadonlyArray<{ x: number; y: number; vx: number }>;
  /** Nível da CPU (padrão: o escolhido no Loadout, `cpuSkill()`). */
  skill?: CpuSkill;
}

/** Níveis da CPU do Versus (V8). */
export type CpuSkill = 'easy' | 'normal' | 'hard';
export const CPU_SKILLS: readonly CpuSkill[] = ['easy', 'normal', 'hard'];
export const CPU_SKILL_NAME: Record<CpuSkill, string> = { easy: 'FÁCIL', normal: 'NORMAL', hard: 'DIFÍCIL' };

/**
 * O que muda com o nível: chance de responder ao golpe no tempo do contra, reação (s), pausa entre golpes (s),
 * de que distância persegue quem tem a vez (px), chance de se esquivar por cima e de defender (ou agachar do tiro).
 */
export const CPU_TUNING: Record<CpuSkill, { counter: number; react: number; cool: number; chase: number; dodge: number; guard: number }> = {
  easy: { counter: 0.18, react: 0.22, cool: 0.95, chase: 700, dodge: 0.12, guard: 0.1 },
  normal: { counter: 0.45, react: 0.12, cool: 0.55, chase: 1100, dodge: 0.25, guard: 0.3 },
  hard: { counter: 0.7, react: 0.09, cool: 0.4, chase: 1600, dodge: 0.35, guard: 0.5 },
};

const SKILL_KEY = 'skullshift.cpuSkill';
let skillNow: CpuSkill | null = null;

/** Nível escolhido no Loadout (fica guardado no aparelho). */
export function cpuSkill(): CpuSkill {
  if (skillNow) return skillNow;
  try {
    const v = typeof localStorage !== 'undefined' ? localStorage.getItem(SKILL_KEY) : null;
    skillNow = CPU_SKILLS.includes(v as CpuSkill) ? (v as CpuSkill) : 'normal';
  } catch {
    skillNow = 'normal';
  }
  return skillNow;
}

export function setCpuSkill(v: CpuSkill): void {
  skillNow = v;
  try {
    localStorage.setItem(SKILL_KEY, v);
  } catch {
    /* sem armazenamento: vale só nesta sessão */
  }
}

/** De que distância a forma que atira (sem golpe de perto) dispara (px). */
const SHOT_RANGE = 360;
/** Colado demais, o golpe quebra a defesa: abaixo disto a CPU não levanta a guarda (px). */
const GUARD_MIN = 70;

/** Registro do Versus contra a CPU (só no desenvolvimento): para o teste `versus-cpu.cjs` medir as partidas. */
export interface VersusLog {
  /** Quadros lidos por cada CPU. */
  frames: number;
  /** Vez tomada pela CPU (de quem estava sem ela para com ela) e quadro em que aconteceu. */
  takes: Array<{ cpu: number; f: number }>;
  /** Mortes vistas pela CPU (a própria e a do outro), com o quadro. */
  deaths: Array<{ who: number; f: number }>;
}

function devLog(): VersusLog | null {
  if (!(import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV || typeof window === 'undefined') return null;
  const w = window as unknown as { __versusLog?: VersusLog };
  return (w.__versusLog ??= { frames: 0, takes: [], deaths: [] });
}

const emptyIntent = (): Intent => ({ move: 0, jump: false, guard: false, attack: false, pick: false, crouch: false, jumpHeld: false, sprint: false });

export class CpuController implements Controller {
  private cool = 0.6;
  private react = 0;
  private seen = -1;
  private hold = 0;
  private stuckT = 0;
  private lastX = 0;
  private jumpHold = 0;
  private dodge = 0;
  private guardT = 0;
  private guardLow = false;
  private duckT = 0;
  /** Já decidiu o que fazer com o tiro que vem vindo. */
  private shotSeen = false;
  private readonly tune: (typeof CPU_TUNING)[CpuSkill];
  private readonly me: number;
  private hadLead = false;
  private wasAlive = [true, true];
  private frame = 0;
  private readonly log = devLog();

  constructor(private w: CpuWorld) {
    this.tune = CPU_TUNING[w.skill ?? cpuSkill()];
    this.me = w.goal === 1 ? 0 : 1;
    this.cool = this.tune.cool + 0.05;
  }

  /** Registro (DEV): vez tomada e mortes, sem custo fora do desenvolvimento. */
  private note(me: Fighter, foe: Fighter | undefined): void {
    const log = this.log;
    if (!log) return;
    this.frame++;
    log.frames = Math.max(log.frames, this.frame);
    const lead = this.w.leader?.() === this.me;
    if (lead && !this.hadLead) log.takes.push({ cpu: this.me, f: this.frame });
    this.hadLead = lead;
    const alive = [this.me === 0 ? me.alive : !!foe?.alive, this.me === 1 ? me.alive : !!foe?.alive];
    // Duas CPUs veem a mesma morte: anota uma vez só.
    alive.forEach((a, i) => {
      if (!a && this.wasAlive[i] && !log.deaths.some((d) => d.who === i && Math.abs(d.f - this.frame) <= 1)) log.deaths.push({ who: i, f: this.frame });
    });
    this.wasAlive = alive;
  }

  private r(): number {
    return (this.w.rand ?? Math.random)();
  }

  /** Tiro vindo na altura do corpo: às vezes agacha (tiro alto) ou defende. Decide uma vez por tiro. */
  private dodgeShots(me: Fighter): void {
    const s = this.w.shots?.().find((p) => p.vx && Math.sign(me.x - p.x) === Math.sign(p.vx) && Math.abs(me.x - p.x) < Math.abs(p.vx) * 0.3 && p.y > me.feet - 70 && p.y < me.feet);
    if (!s) this.shotSeen = false;
    else if (!this.shotSeen) {
      this.shotSeen = true;
      if (this.r() >= this.tune.guard) return;
      if (s.y < me.feet - 46) this.duckT = 0.4;
      else {
        this.guardT = 0.4;
        this.guardLow = false;
        me.faceTarget = s.x;
      }
    }
  }

  read(): Intent {
    const it = emptyIntent();
    const me = this.w.self();
    const foe = this.w.foe();
    if (me) this.note(me, foe);
    if (!me?.alive) return it;
    const dt = this.w.dt();
    this.cool -= dt;
    this.react -= dt;
    this.hold -= dt;
    this.jumpHold -= dt;
    this.dodge -= dt;
    this.guardT -= dt;
    this.duckT -= dt;
    const goal = this.w.goal;
    const dx = foe ? foe.x - me.x : 0;
    const dist = Math.abs(dx);
    const level = foe && foe.alive && Math.abs(foe.feet - me.feet) < 90;
    const shooter = !me.def.melee && !!me.def.projectile;
    const reach = (me.def.melee?.reach ?? 70) + 10;

    // Direção: rumo ao objetivo; se o outro está no caminho e perto, encara e luta.
    // Sem a vez (o outro a tem), a CPU vai atrás dele para tomá-la (MVP3-01): sem isso, só corria e esperava.
    // Ninguém tem a vez (começo da rodada): a tela está fechada dos dois lados, e só derrubar o outro abre o caminho.
    const lead = this.w.leader?.() ?? this.me;
    const chasing = lead !== this.me && !!foe?.alive;
    let move = goal;
    let fight = false;
    if (foe && foe.alive && level && dist < 420 && (Math.sign(dx) === goal || dist < reach || chasing)) {
      fight = true;
      me.faceTarget = foe.x;
      move = Math.sign(dx) || goal;
    } else if (chasing && foe && dist < this.tune.chase) {
      me.faceTarget = null;
      move = Math.sign(dx) || goal;
    } else me.faceTarget = null;

    if (fight) {
      // O outro começou um golpe: na metade das vezes, responde no tempo do contra.
      if (foe.state === 'attack' && foe.attackId !== this.seen) {
        this.seen = foe.attackId;
        const close = dist < reach + 60;
        if (close && this.r() < this.tune.counter) this.react = this.tune.react + this.r() * 0.08;
        else if (close && dist > GUARD_MIN && this.r() < this.tune.guard) {
          this.guardT = 0.34;
          // Golpe baixo (o outro agachado) só para na guarda agachada.
          this.guardLow = !!foe.crouching;
        } else if (this.r() < this.tune.dodge) this.dodge = 0.35;
      }
      if (this.react > 0 && this.react <= dt + 0.001) it.attack = true;
      if (this.dodge > 0) {
        it.jump = me.onGround && this.dodge > 0.3;
        it.jumpHeld = true;
        move = Math.sign(dx) || goal; // por cima dele
      }
      const range = shooter ? SHOT_RANGE : reach;
      if (dist <= range && this.guardT <= 0 && this.cool <= 0 && me.state !== 'attack') {
        it.attack = true;
        this.cool = this.tune.cool + this.r() * 0.6;
      }
      // Colado: às vezes espera um pouco (dá chance ao contra) em vez de avançar.
      if (dist < reach * 0.6) {
        if (this.hold <= 0 && this.r() < 0.02) this.hold = 0.4;
        if (this.hold > 0) move = 0;
      }
      if (dist > reach * 0.8) it.sprint = dist > 220;
    } else {
      it.sprint = true;
    }
    this.dodgeShots(me);
    if (this.guardT > 0 && me.onGround) {
      // Defender: parado e de frente para o outro.
      it.guard = true;
      it.crouch = this.guardLow;
      it.sprint = false;
      move = 0;
    } else if (this.duckT > 0 && me.onGround) {
      it.crouch = true;
      it.sprint = false;
      move = 0;
    }
    it.move = move;

    // Terreno à frente: buraco ou degrau → pula (e segura para ir longe).
    if (move && me.onGround) {
      const ahead = this.w.level.groundY(me.x + move * 70);
      const here = me.feet;
      if (ahead === null || ahead < here - 14) {
        it.jump = true;
        this.jumpHold = 0.5;
      }
    }
    // Caindo num buraco: o segundo pulo, na direção do chão mais perto.
    const vy = me.body?.velocity?.y ?? 0;
    const lv = this.w.level;
    if (!me.onGround && vy > 90 && lv.landingY && me['jumps'] < 2) {
      const below = (x: number) => lv.landingY(x, me.feet, me.feet + 500) !== null;
      const dir = move || goal;
      if (!below(me.x) && !below(me.x + dir * vy * 0.12)) {
        it.jump = true;
        this.jumpHold = 0.5;
        if (!below(me.x + dir * 150) && !below(me.x + dir * 260) && below(me.x - dir * 150)) it.move = -dir as -1 | 1;
      }
    }
    // Parede mais alta que um pulo só (2 blocos): o segundo pulo sai no alto do primeiro.
    const wall = move ? lv.groundY(me.x + move * 46) : null;
    if (!me.onGround && wall !== null && wall < me.feet - 4 && vy > -60 && me['jumps'] < 2) {
      it.jump = true;
      this.jumpHold = 0.5;
    }
    // Preso numa parede ou num obstáculo: pula.
    if (move && Math.abs(me.x - this.lastX) < 0.5) this.stuckT += dt;
    else this.stuckT = 0;
    this.lastX = me.x;
    if (this.stuckT > 0.25 && me.onGround && !fight) {
      it.jump = true;
      this.jumpHold = 0.5;
      this.stuckT = 0;
    }
    if (this.jumpHold > 0) it.jumpHeld = true;

    // Item ao alcance: pega (vira outra criatura).
    if (this.w.itemNear() && this.r() < 0.08) it.pick = true;
    return it;
  }
}
