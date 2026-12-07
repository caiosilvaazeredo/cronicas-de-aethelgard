import Phaser from 'phaser';
import { DEPTH, FONT } from '../config';
import type { Fighter } from './Fighter';
import type { Level } from './level';

/**
 * Escadas (e pés de feijão): subir é uma ação própria (▲), a caveira fica presa nela até sair no
 * pé, no alto ou pulando. Usado nas fases de chave e porta e nos segredos de qualquer fase.
 */
export class Climb {
  private ladders: Array<{ x: number; top: number; bottom: number }> = [];
  private climbing?: { x: number; top: number; bottom: number };

  constructor(
    private scene: Phaser.Scene,
    private level: Level,
    private blocked: () => boolean = () => false,
  ) {}

  /**
   * Escada lógica de `top` (onde se pisa no alto) até `bottom` (o chão). O desenho vai do pé até
   * `artTop` (a parte de baixo da plataforma de cima, encostando de leve). Devolve as peças.
   */
  add(x: number, top: number, bottom: number, art?: { top: string; body: string; artTop: number; depth?: number }): Phaser.GameObjects.GameObject[] {
    this.ladders.push({ x, top, bottom });
    if (!art) return [];
    const s = this.scene;
    const depth = art.depth ?? DEPTH.deco;
    const head = s.add.image(x, art.artTop, art.top).setOrigin(0.5, 0).setDepth(depth);
    const y = art.artTop + head.height;
    const h = Math.max(0, bottom + 10 - y);
    const out: Phaser.GameObjects.GameObject[] = [head];
    if (h > 0) out.push(s.add.tileSprite(x, y, head.width, h, art.body).setOrigin(0.5, 0).setDepth(depth));
    return out;
  }


  /** Seta que aparece sobre a escada quando dá para subir (▲) ou descer (▼). */
  private ladderHint?: Phaser.GameObjects.Text;

  /** Escada que a caveira pode usar agora (ao pé dela ou no alto dela), se houver. */
  ladderFor(p: Fighter): { x: number; top: number; bottom: number; dir: 'up' | 'down' } | undefined {
    if (!p.alive || this.blocked()) return undefined;
    for (const l of this.ladders) {
      if (Math.abs(p.x - l.x) > 40) continue;
      if (p.feet > l.top + 6 && p.feet <= l.bottom + 6) return { ...l, dir: 'up' };
      if (Math.abs(p.feet - l.top) < 12) return { ...l, dir: 'down' };
    }
    return undefined;
  }

  get isClimbing(): boolean {
    return !!this.climbing;
  }

  /**
   * Escadas: subir é uma ação própria (▲, ↑/W, direcional para cima), separada do pulo.
   * Agarrada na escada, a caveira só sai no pé, no alto ou pulando (o lado não solta no meio).
   */
  update(p: Fighter, dt: number): void {
    const it = p.intent;
    const up = !!it.climb;
    const down = it.crouch;
    const s = this.scene;
    if (this.climbing) {
      const l = this.climbing;
      this.ladderHint?.setVisible(false);
      if (!p.alive) {
        this.climbing = undefined;
        return;
      }
      let feet = p.feet;
      feet += ((down ? 1 : 0) - (up ? 1 : 0)) * 240 * dt;
      feet = Phaser.Math.Clamp(feet, l.top, l.bottom);
      const atTop = feet <= l.top + 1;
      const atBottom = feet >= l.bottom - 1;
      const jumpOff = it.jump;
      const leave = jumpOff || (atTop && up) || (atBottom && (down || it.move !== 0));
      p.body.reset(l.x, feet - (p.def.feetY - p.def.frame / 2));
      p.sprite.anims.timeScale = up || down ? 1.4 : 0;
      if (!leave) return;
      this.climbing = undefined;
      p.zipping = false;
      p.body.moves = true;
      p.sprite.anims.timeScale = 1;
      if (atTop && up && !jumpOff) {
        // No alto: passa para o chão mais perto nessa altura (procura dos dois lados).
        const lvl = this.level;
        let dx = 0;
        for (let d = 32; d <= 180 && !dx; d += 16) {
          for (const sgn of [p.facing, -p.facing]) {
            if (!dx && lvl.landingY(l.x + sgn * d, l.top - 4, l.top + 4) !== null) dx = sgn * (d + 8);
          }
        }
        const fy = l.top - 2 - (p.def.feetY - p.def.frame / 2);
        if (dx) {
          // Passo em arco do alto da escada até a plataforma (sem depender do controle).
          p.facing = dx > 0 ? 1 : -1;
          p.zipping = true;
          p.body.moves = false;
          s.tweens.addCounter({
            from: 0,
            to: 1,
            duration: 260,
            ease: 'Sine.easeOut',
            onUpdate: (tw) => {
              const t = tw.getValue() ?? 0;
              if (p.alive) p.body.reset(l.x + dx * t, fy - Math.sin(Math.PI * t) * 40);
            },
            onComplete: () => {
              p.zipping = false;
              p.body.moves = true;
              if (p.alive) {
                p.body.reset(l.x + dx, fy);
                p.body.setVelocity(0, 0);
              }
            },
          });
        } else p.body.setVelocity(0, -300);
        return;
      }
      if (jumpOff) p.body.setVelocity(it.move * 220, -520);
      else p.body.setVelocity(it.move * 160, 0);
      return;
    }
    const near = this.ladderFor(p);
    // Seta sobre a escada: ▲ no pé, ▼ no alto.
    if (near && !p.zipping) {
      if (!this.ladderHint) {
        this.ladderHint = s.add
          .text(0, 0, '', { fontFamily: FONT, fontSize: '34px', color: '#ffe066', stroke: '#1d1a2b', strokeThickness: 8 })
          .setOrigin(0.5)
          .setDepth(DEPTH.fx + 1);
      }
      const bob = Math.sin(s.time.now / 140) * 5;
      this.ladderHint
        .setText(near.dir === 'up' ? '▲' : '▼')
        .setPosition(near.x, near.dir === 'up' ? p.feet - p.labelHeight - 40 + bob : p.feet + 34 + bob)
        .setVisible(true);
    } else this.ladderHint?.setVisible(false);
    if (!near || p.zipping) return;
    const canUp = near.dir === 'up' && up;
    const canDown = near.dir === 'down' && down;
    if (!canUp && !canDown) return;
    this.climbing = { x: near.x, top: near.top, bottom: near.bottom };
    p.zipping = true;
    p.body.setVelocity(0, 0);
    p.body.moves = false;
    if (canDown) p.body.reset(near.x, near.top + 8 - (p.def.feetY - p.def.frame / 2));
  }

}
