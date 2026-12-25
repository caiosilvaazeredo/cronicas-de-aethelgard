import Phaser from 'phaser';
import { DEPTH, FLOOR_Y, FONT, TILE } from '../config';
import type { Fighter } from './Fighter';
import type { Level } from './level';
import { sfx } from './settings';
import { Climb } from './climb';
import type { SecretSpot } from './secrets';
import { makeBeanstalk, Px } from '../ui/pixelart';

const topOf = (h: number) => FLOOR_Y - h * TILE;

export interface SecretHost {
  scene: Phaser.Scene;
  level: Level;
  player(): Fighter;
  earn(n: number, x: number, y: number): void;
  popText(x: number, y: number, text: string, color: string): void;
}

interface Coin {
  img: Phaser.GameObjects.Image;
  x: number;
  y: number;
  got: boolean;
}

/**
 * Segredos das fases (como nos clássicos):
 * - **Pé de feijão**: um lugar escondido no chão brilha de leve de tempos em tempos; golpeado,
 *   brota um pé de feijão que leva a uma plataforma escondida com moedas.
 * - **Passagem**: um monte de terreno que parece maciço, mas dá para entrar pelo lado; lá dentro
 *   a caveira vira uma bola de luz e as moedas escondidas aparecem.
 */
export class SecretSystem {
  readonly climb: Climb;
  private coins: Coin[] = [];
  private found = false;
  private prevAttack = false;
  private nextHint = 0;
  private x: number;
  private ground: number;
  // passagem
  private mound: Phaser.GameObjects.GameObject[] = [];
  private orb?: Phaser.GameObjects.Image;
  private inside = false;

  constructor(
    private host: SecretHost,
    private spot: SecretSpot,
  ) {
    const s = host.scene;
    this.climb = new Climb(s, host.level);
    this.x = spot.tile * TILE + TILE / 2;
    this.ground = topOf(spot.ground);
    if (!s.textures.exists('secret_orb')) {
      // Orbe em pixel 3× (64×64): anéis sólidos com alpha por anel (sem degradê), núcleo
      // branco 3×3 e 4 pixels de cintilação nas diagonais. Usado em ADD.
      const layer = (r: number, c: number): Px => {
        const p = new Px(21, 21);
        p.disc(10, 10, r, c);
        return p;
      };
      const core = new Px(21, 21);
      core.rect(9, 9, 3, 3, 0xffffff);
      for (const [x, y] of [[6, 6], [14, 6], [6, 14], [14, 14]]) core.set(x, y, 0xfff3b0);
      const layers: Array<[Px, number]> = [[layer(10, 0xffd36b), 0.18], [layer(8, 0xffd36b), 0.4], [layer(5, 0xfff3b0), 0.75], [core, 1]];
      const tex = s.textures.createCanvas('secret_orb', 64, 64)!;
      const ctx = tex.getContext();
      for (const [p, a] of layers) {
        ctx.globalAlpha = a;
        p.draw(ctx, 1, 1, 3);
      }
      ctx.globalAlpha = 1;
      tex.refresh();
    }
    if (spot.kind === 'vine') makeBeanstalk(s);
    else this.buildHollow();
  }

  // ---------- passagem por dentro do terreno ----------

  private buildHollow(): void {
    const { scene: s, level } = this.host;
    const sp = this.spot;
    this.mound = level.drawFakeMound(sp.tile, 3, sp.ground, sp.toH - sp.ground, DEPTH.fighters + 1);
    // Moedas lá dentro: só aparecem com a caveira dentro.
    for (let i = 0; i < 4; i++) {
      const x = sp.tile * TILE + 40 + i * 37;
      const y = this.ground - 30 - (i % 2) * 22;
      const img = s.add.image(x, y, 'gold').setScale(0.3).setDepth(DEPTH.fighters + 3).setAlpha(0);
      this.coins.push({ img, x, y, got: false });
    }
  }

  private updateHollow(p: Fighter): void {
    const sp = this.spot;
    const x0 = sp.tile * TILE + 6;
    const x1 = (sp.tile + 3) * TILE - 6;
    const inside = p.alive && p.x > x0 && p.x < x1 && p.feet > topOf(sp.toH) + 12;
    if (inside && !this.inside) {
      if (!this.found) {
        this.found = true;
        sfx('door', 1.3);
        this.host.popText(p.x, this.ground - 170, 'Passagem secreta!', '#ffe066');
      }
      this.orb ??= this.host.scene.add.image(0, 0, 'secret_orb').setDepth(DEPTH.fighters + 2).setBlendMode(Phaser.BlendModes.ADD);
      this.orb.setVisible(true);
    }
    if (!inside && this.inside) this.orb?.setVisible(false);
    this.inside = inside;
    if (inside && this.orb) {
      const t = this.host.scene.time.now;
      this.orb.setPosition(p.x, p.feet - p.labelHeight / 2 + Math.sin(t / 160) * 3).setScale(1.1 + Math.sin(t / 90) * 0.08);
    }
    for (const c of this.coins) if (!c.got) c.img.setAlpha(Phaser.Math.Linear(c.img.alpha, inside ? 1 : 0, 0.2));
  }

  // ---------- pé de feijão ----------

  private sprout(): void {
    const { scene: s, level } = this.host;
    const sp = this.spot;
    this.found = true;
    sfx('door', 0.9);
    this.host.popText(this.x, this.ground - 120, 'Segredo!', '#ffe066');
    // Plataforma escondida aparece no alto, com moedas.
    const start = sp.tile - 2;
    const tiles = level.addSecretFloat(start, 4, sp.toH);
    for (const img of tiles) {
      const y = img.y;
      img.setAlpha(0).setY(y + 20);
      s.tweens.add({ targets: img, alpha: 1, y, duration: 420, delay: 500, ease: 'Back.easeOut' });
    }
    const top = topOf(sp.toH);
    for (let i = 0; i < 5; i++) {
      const x = start * TILE + 32 + i * 48;
      const y = top - 34 - (i % 2) * 14;
      const img = s.add.image(x, y, 'gold').setScale(0.3).setDepth(DEPTH.items).setAlpha(0);
      s.tweens.add({ targets: img, alpha: 1, duration: 300, delay: 900 + i * 80 });
      this.coins.push({ img, x, y, got: false });
    }
    // O pé de feijão brota do chão (cresce de baixo para cima) e vira escada.
    const artTop = level.undersideAt(this.x, top) - 12;
    const parts = this.climb.add(this.x, top, this.ground, { top: 'beanstalk_top', body: 'beanstalk', artTop, depth: DEPTH.deco }) as Array<Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite>;
    const rise = this.ground + 10 - artTop;
    const shape = s.make.graphics({}, false).fillRect(this.x - 60, -200, 120, this.ground + 200);
    const mask = shape.createGeometryMask();
    let left = parts.length;
    for (const o of parts) {
      o.setMask(mask);
      const y = o.y;
      o.y = y + rise;
      s.tweens.add({
        targets: o,
        y,
        duration: 900,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          o.clearMask();
          if (--left === 0) (mask.destroy(), shape.destroy());
        },
      });
    }
    // terra voando
    for (let i = 0; i < 10; i++) {
      const d = s.add.circle(this.x, this.ground, 4, 0x7a5232).setDepth(DEPTH.fx);
      s.tweens.add({ targets: d, x: this.x + Phaser.Math.Between(-60, 60), y: this.ground - Phaser.Math.Between(20, 70), alpha: 0, duration: 520, ease: 'Quad.easeOut', onComplete: () => d.destroy() });
    }
  }

  /** Brilho rápido no lugar escondido, de vez em quando (dica). */
  private hint(time: number): void {
    if (time < this.nextHint) return;
    this.nextHint = time + 3200;
    const s = this.host.scene;
    const y = this.spot.kind === 'vine' ? this.ground - 6 : topOf(this.spot.toH) + 40;
    const x = this.spot.kind === 'vine' ? this.x : this.spot.tile * TILE + 10;
    for (let i = 0; i < 3; i++) {
      const st = s.add
        .text(x + Phaser.Math.Between(-14, 14), y, '✦', { fontFamily: FONT, fontSize: '14px', color: '#fff3b0' })
        .setOrigin(0.5)
        .setDepth(DEPTH.fighters + 2)
        .setAlpha(0);
      s.tweens.add({ targets: st, alpha: { from: 0, to: 0.9 }, y: y - 26 - i * 6, duration: 500, delay: i * 140, yoyo: true, onComplete: () => st.destroy() });
    }
  }

  update(time: number, dt: number): void {
    const p = this.host.player();
    if (!p) return;
    const attackEdge = p.intent.attack && !this.prevAttack;
    this.prevAttack = p.intent.attack;
    if (!this.found) this.hint(time);
    if (this.spot.kind === 'vine') {
      if (!this.found && attackEdge && p.alive && Math.abs(p.x - this.x) < 80 && Math.abs(p.feet - this.ground) < 30) this.sprout();
      this.climb.update(p, dt);
    } else this.updateHollow(p);
    for (const c of this.coins) {
      if (c.got || c.img.alpha < 0.5 || !p.alive) continue;
      if (Math.abs(p.x - c.x) < 34 && Math.abs(p.feet - p.labelHeight / 2 - c.y) < 60) {
        c.got = true;
        sfx('coin');
        this.host.earn(1, c.x, c.y);
        c.img.destroy();
      }
    }
  }
}
