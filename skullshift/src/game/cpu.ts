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
  rand?: () => number;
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

  constructor(private w: CpuWorld) {}

  private r(): number {
    return (this.w.rand ?? Math.random)();
  }

  read(): Intent {
    const it = emptyIntent();
    const me = this.w.self();
    const foe = this.w.foe();
    if (!me?.alive) return it;
    const dt = this.w.dt();
    this.cool -= dt;
    this.react -= dt;
    this.hold -= dt;
    this.jumpHold -= dt;
    this.dodge -= dt;
    const goal = this.w.goal;
    const dx = foe ? foe.x - me.x : 0;
    const dist = Math.abs(dx);
    const level = foe && foe.alive && Math.abs(foe.feet - me.feet) < 90;
    const reach = (me.def.melee?.reach ?? 70) + 10;

    // Direção: rumo ao objetivo; se o outro está no caminho e perto, encara e luta.
    let move = goal;
    let fight = false;
    if (foe && foe.alive && level && dist < 420 && (Math.sign(dx) === goal || dist < reach)) {
      fight = true;
      me.faceTarget = foe.x;
      move = Math.sign(dx) || goal;
    } else me.faceTarget = null;

    if (fight) {
      // O outro começou um golpe: na metade das vezes, responde no tempo do contra.
      if (foe.state === 'attack' && foe.attackId !== this.seen) {
        this.seen = foe.attackId;
        if (dist < reach + 60 && this.r() < 0.45) this.react = 0.12 + this.r() * 0.08;
        else if (this.r() < 0.25) this.dodge = 0.35;
      }
      if (this.react > 0 && this.react <= dt + 0.001) it.attack = true;
      if (this.dodge > 0) {
        it.jump = me.onGround && this.dodge > 0.3;
        it.jumpHeld = true;
        move = Math.sign(dx) || goal; // por cima dele
      }
      if (dist <= reach && this.cool <= 0 && me.state !== 'attack') {
        it.attack = true;
        this.cool = 0.55 + this.r() * 0.6;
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
