import Phaser from 'phaser';
import { DEPTH } from '../../config';
import { stageOf, stagePool } from '../boss';
import { sfx } from '../settings';
import { shotKind } from './art';
import type { FlightWorld } from './world';

interface BossDef {
  key: string;
  scale: number;
  hp: number;
  name: string;
  title: string;
  color: number;
  shot: number;
  patterns: number;
  crown: boolean;
}

/** Aviso antes do bote do chefe de voo (s). */
export const BOSS_DASH_WINDUP = 0.45;

/**
 * Vida do chefe de voo. A montaria morcego (tiro triplo a cada 190 ms, ~15,8 acertos/s) derrubava
 * o Diabrete em ~4 s; na rota do morcego a vida sobe para a luta durar 15 s ou mais de tiro
 * contínuo (240 ÷ 15,8 ≈ 15 s; 300 ÷ 15,8 ≈ 19 s). Rota da abelha (ferrão a cada 260 ms,
 * ~3,8 acertos/s) fica como era: Diabrete 40 (~10 s), Rei dos Morcegos 60 (~16 s).
 */
export function shmupBossHp(boss: 'imp' | 'king', pact: 'bat' | 'bee'): number {
  if (pact === 'bee') return boss === 'imp' ? 40 : 60;
  return boss === 'imp' ? 240 : 300;
}

const BOSSES: Record<'imp' | 'bee' | 'bat', BossDef> = {
  imp: { key: 'imp_idle', scale: 3, hp: 40, name: 'DIABRETE GIGANTE', title: 'Senhor dos Céus', color: 0xe05a2a, shot: 0xff7a1a, patterns: 4, crown: false },
  bee: { key: 'king_bee_idle', scale: 2.1, hp: 90, name: 'REI DAS ABELHAS', title: 'Soberano da Colmeia', color: 0xb0306a, shot: 0xffd36b, patterns: 4, crown: false },
  bat: { key: 'king_bat_idle', scale: 2.3, hp: 60, name: 'REI DOS MORCEGOS', title: 'Senhor da Noite Eterna', color: 0xa01e30, shot: 0xff4a5a, patterns: 5, crown: false },
};

/** Chefe do fim do voo: o Diabrete Gigante ou o rei do reino inimigo. */
export class FlightBoss {
  private readonly state: { def: BossDef; sprite: Phaser.GameObjects.Sprite; crown?: Phaser.GameObjects.Image; hp: number; max: number; t: number; next: number; k: number; dashing: number; windup: number; hurt: number; dying: boolean };

  constructor(private w: FlightWorld, kind: 'imp' | 'bee' | 'bat') {
    const s = w.scene;
    const def = BOSSES[kind];
    const sprite = s.add.sprite(w.right + 200, (w.top + w.bottom) / 2, def.key).setScale(def.scale).setFlipX(true).setDepth(DEPTH.fighters).play(def.key);
    const crown = def.crown ? s.add.image(sprite.x, sprite.y, 'queen_crown').setAlpha(0).setScale(1.3).setDepth(DEPTH.fighters + 0.1) : undefined;
    const hp = shmupBossHp(kind === 'imp' ? 'imp' : 'king', w.pact);
    this.state = { def, sprite, crown, hp, max: hp, t: 0, next: s.time.now + 2200, k: 0, dashing: 0, windup: 0, hurt: 0, dying: false };
    s.cameras.main.shake(400, 0.006);
    sfx('boss');
    w.bar()?.bossWarning();
    s.time.delayedCall(1200, () => {
      w.bar()?.showBossBar(def.name, def.title, def.color);
      w.bar()?.setBossHp(1);
    });
  }

  get hp(): number {
    return this.state.hp;
  }
  set hp(v: number) {
    this.state.hp = v;
  }
  get max(): number {
    return this.state.max;
  }
  get dying(): boolean {
    return this.state.dying;
  }

  /** Dano fora dos tiros (grito sônico), se o chefe estiver no raio. */
  blast(x: number, y: number, r: number, dmg: number): void {
    const b = this.state;
    if (b.dying || Phaser.Math.Distance.Between(b.sprite.x, b.sprite.y, x, y) >= r + 60) return;
    b.hp = Math.max(0, b.hp - dmg);
    b.hurt = this.w.scene.time.now + 150;
    this.w.bar()?.setBossHp(b.hp / b.max);
    if (b.hp <= 0) this.down();
  }

  update(time: number, dt: number): void {
    const b = this.state;
    const s = this.w.scene;
    if (b.dying) return;
    b.t += dt;
    const homeX = this.w.right - 200;
    // Entra pela direita e flutua; no bote avança até o jogador e volta.
    if (b.windup > 0) {
      // Aviso do bote: recua um pouco piscando em vermelho; depois avança.
      b.windup -= dt;
      b.sprite.x += 140 * dt;
      if (b.windup > 0) b.sprite.setTint(Math.floor(time / 70) % 2 ? 0xff5c5c : 0xffffff);
      else {
        b.sprite.clearTint();
        b.dashing = 0.9;
      }
    } else if (b.dashing > 0) {
      b.dashing -= dt;
      b.sprite.x += -900 * dt;
      if (b.dashing <= 0) b.sprite.x = Math.max(b.sprite.x, this.w.left + 200);
    } else b.sprite.x = Phaser.Math.Linear(b.sprite.x, homeX, 0.04);
    b.sprite.y = (this.w.top + this.w.bottom) / 2 + Math.sin(b.t * 1.3) * 150;
    b.crown?.setPosition(b.sprite.x - 8, b.sprite.y - 30 * b.def.scale);
    // Padrões por parte da vida (barra em 3): parte I e II têm ataques próprios; na III, todos e
    // mais rápidos.
    if (time >= b.next && b.dashing <= 0 && b.windup <= 0 && this.w.playerAlive) {
      const stage = stageOf(b.hp, b.max);
      const angry = stage >= 2;
      b.next = time + (angry ? 1500 : 2200) * (this.w.hard ? 0.85 : 1);
      const pool = stagePool(b.def.patterns, stage);
      const k = pool[b.k++ % pool.length];
      const shoot = (a: number, speed: number) => {
        this.w.enemyShot(b.sprite.x - 80, b.sprite.y, a, speed, shotKind(b.def.shot));
      };
      if (k === 0) for (let i = -3; i <= 3; i++) shoot(Math.PI + i * 0.18, 360);
      else if (k === 1) {
        for (let i = 0; i < (angry ? 5 : 3); i++)
          s.time.delayedCall(i * 160, () => {
            if (b.dying) return;
            shoot(Phaser.Math.Angle.Between(b.sprite.x, b.sprite.y, this.w.playerX, this.w.playerY), 480);
          });
      } else if (k === 2) {
        // Bote em duas etapas: 450 ms de aviso ("!", recuo, piscar) e só então a investida.
        b.windup = BOSS_DASH_WINDUP;
        this.w.popText(b.sprite.x, b.sprite.y - 140, '!', '#ff5c5c');
        // O bote também se ouve (aviso para quem não está olhando o chefe).
        sfx('boss', 1.8);
      } else if (k === 3) {
        const y = Phaser.Math.Between(this.w.top + 60, this.w.bottom - 60);
        this.w.minions(angry ? 4 : 3, y);
      } else {
        // Só o Rei dos Morcegos: anel sônico em todas as direções (duas voltas com raiva).
        for (let r = 0; r < (angry ? 2 : 1); r++)
          s.time.delayedCall(r * 380, () => {
            if (b.dying) return;
            for (let i = 0; i < 14; i++) shoot((i / 14) * Math.PI * 2 + r * 0.22, 300);
          });
      }
    }
    // Tiros do jogador acertam o chefe.
    for (const sh of this.w.shots) {
      if (sh.enemy || sh.r < 0) continue;
      if (Phaser.Math.Distance.Between(sh.obj.x, sh.obj.y, b.sprite.x, b.sprite.y) < 50 * b.def.scale) {
        sh.r = -1;
        this.w.spark(sh.obj.x, sh.obj.y);
        const before = stageOf(b.hp, b.max);
        b.hp--;
        b.hurt = time + 90;
        // Acabou uma parte da barra: clarão vermelho, tremor e uma pausa antes dos ataques novos.
        if (b.hp > 0 && stageOf(b.hp, b.max) !== before) {
          b.sprite.setTintFill(0xff5c5c);
          s.time.delayedCall(240, () => b.sprite.active && b.sprite.clearTint());
          s.cameras.main.shake(400, 0.008);
          sfx('boss');
          b.next = Math.max(b.next, time + 1200);
          b.k = 0;
        }
        this.w.bar()?.setBossHp(b.hp / b.max);
        if (b.hp <= 0) return this.down();
      }
    }
    // Encostar no chefe derruba.
    this.w.hits(b.sprite.x, b.sprite.y, 30 * b.def.scale, time);
  }

  /** Derrota em cadeia: explosões pelo corpo, clarão e orbes em estrela. */
  private down(): void {
    const b = this.state;
    const s = this.w.scene;
    b.dying = true;
    for (const sh of this.w.shots) if (sh.enemy) sh.r = -1;
    this.w.bar()?.setBossHp(0);
    for (let i = 0; i < 14; i++) {
      s.time.delayedCall(i * 100, () => {
        b.sprite.setTintFill(i % 2 ? 0xffffff : 0xff7a1a);
        this.w.pop(b.sprite.x + Phaser.Math.Between(-90, 90), b.sprite.y + Phaser.Math.Between(-90, 90));
      });
    }
    s.time.delayedCall(1500, () => {
      s.cameras.main.flash(500, 255, 255, 255);
      const cx = b.sprite.x;
      const cy = b.sprite.y;
      b.sprite.destroy();
      b.crown?.destroy();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const o = s.add.image(cx, cy, 'orb').setDepth(DEPTH.fx + 2);
        s.tweens.add({ targets: o, x: cx + Math.cos(a) * 600, y: cy + Math.sin(a) * 600, alpha: 0, duration: 1500, onComplete: () => o.destroy() });
      }
      this.w.bar()?.hideBossBar();
      this.w.bossDefeated();
    });
  }
}
