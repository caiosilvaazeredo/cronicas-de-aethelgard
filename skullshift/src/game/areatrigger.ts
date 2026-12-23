import type Phaser from 'phaser';
import { DEPTH, FLOOR_Y, TILE } from '../config';
import type { Fighter } from './Fighter';
import type { Level } from './level';
import { triggerInside, triggerSpots, type TriggerDef } from '../editor/triggers';

/**
 * Gatilhos de área da Oficina (item 10): monta o alvo de cada gatilho (portão fechado, ponte
 * apagada) no começo da fase e, quando os pés do jogador 0 entram na zona, dispara a ação uma vez
 * por partida (recomeçar a fase cria tudo de novo; morrer e voltar do ponto de controle não rearma).
 *
 * A cena dá as artes (`lock_gate`, `fplank_*` já feitas antes) e o que é dela: inimigos, som, faixa.
 */

/** Pés (px) → tile global (fracionário) e altura em tiles acima do chão base. Puro. */
export function feetTile(x: number, feet: number): { g: number; h: number } {
  return { g: x / TILE, h: (FLOOR_Y - feet) / TILE };
}

/** Pé (px) de uma altura em tiles (a mesma conta do terreno). */
const topOf = (h: number) => FLOOR_Y - h * TILE;

export interface AreaHost {
  scene: Phaser.Scene;
  level: Level;
  player: () => Fighter;
  /** Inimigo novo (a cena troca id desconhecido por goblin e faz a fumaça). */
  spawnEnemy: (id: string, x: number, feet: number) => void;
  /** Faixa de texto do criador na tela (sem tradução). */
  sign: (text: string) => void;
  sfx: (kind: 'door' | 'boom' | 'pick') => void;
}

interface Armed {
  def: TriggerDef;
  fired: boolean;
  /** Portão: desenho e corpo sólido. */
  gate?: { img: Phaser.GameObjects.Image; zone: Phaser.GameObjects.Zone };
  /** Ponte: tábuas e corpo (desligado até disparar). */
  bridge?: { imgs: Phaser.GameObjects.Image[]; zone: Phaser.GameObjects.Zone };
}

export class AreaTriggers {
  private list: Armed[] = [];

  constructor(private host: AreaHost, defs: TriggerDef[]) {
    for (const def of defs) {
      const a: Armed = { def, fired: false };
      const target = triggerSpots(def).target;
      if (def.a === 'gate' && target) a.gate = this.makeGate(target.g, target.h, def.w ?? 3);
      if (def.a === 'bridge' && target) a.bridge = this.makeBridge(target.g, target.h, def.w ?? 4);
      this.list.push(a);
    }
  }

  private solid(x: number, y: number, w: number, h: number): Phaser.GameObjects.Zone {
    const s = this.host.scene;
    const zone = s.add.zone(x, y, w, h);
    s.physics.add.existing(zone, true);
    this.host.level.ground.add(zone);
    return zone;
  }

  /** Portão de pedra fechado: `w` tiles de altura, assentado no pé do alvo. */
  private makeGate(g: number, h: number, w: number): Armed['gate'] {
    const s = this.host.scene;
    const x = g * TILE + TILE / 2;
    const foot = topOf(h);
    const tall = w * TILE;
    const img = s.add.image(x, foot + 4, 'lock_gate').setOrigin(0.5, 1).setTint(0xb8bccb).setDepth(DEPTH.fighters + 1);
    img.setDisplaySize(TILE - 4, tall + 4);
    const zone = this.solid(x, foot - tall / 2, TILE, tall);
    return { img, zone };
  }

  /** Ponte apagada (contorno fraco), sem corpo até disparar. */
  private makeBridge(g: number, h: number, w: number): Armed['bridge'] {
    const s = this.host.scene;
    const top = topOf(h);
    const imgs: Phaser.GameObjects.Image[] = [];
    for (let i = 0; i < w; i++) {
      const col = w === 1 ? 3 : i === 0 ? 0 : i === w - 1 ? 2 : 1;
      imgs.push(s.add.image((g + i) * TILE, top - 2, `fplank_${col}`).setOrigin(0).setDepth(DEPTH.terrain).setAlpha(0.25).setTint(0xcfe8ff));
    }
    const zone = this.solid((g + w / 2) * TILE, top + 7, w * TILE, 14);
    const body = zone.body as Phaser.Physics.Arcade.StaticBody;
    body.checkCollision.down = false;
    body.checkCollision.left = false;
    body.checkCollision.right = false;
    body.enable = false;
    return { imgs, zone };
  }

  update(): void {
    const p = this.host.player();
    if (!p?.alive) return;
    const { g, h } = feetTile(p.x, p.feet);
    for (const a of this.list) {
      if (a.fired || !triggerInside(a.def, g, h)) continue;
      a.fired = true;
      this.fire(a);
    }
  }

  private fire(a: Armed): void {
    const s = this.host.scene;
    const t = a.def;
    const target = triggerSpots(t).target;
    if (a.gate) {
      const { img, zone } = a.gate;
      (zone.body as Phaser.Physics.Arcade.StaticBody).enable = false;
      s.tweens.add({ targets: img, scaleY: 0, duration: 520, ease: 'Quad.easeIn', onComplete: () => img.setVisible(false) });
      s.cameras.main.shake(180, 0.004);
      this.host.sfx('door');
      this.dust(img.x, img.y);
    }
    if (a.bridge) {
      const { imgs, zone } = a.bridge;
      (zone.body as Phaser.Physics.Arcade.StaticBody).enable = true;
      imgs.forEach((im, i) => {
        im.clearTint();
        s.tweens.add({ targets: im, alpha: 1, duration: 220, delay: i * 50 });
        this.sparks(im.x + TILE / 2, im.y + 6, i * 50);
      });
      this.host.sfx('pick');
    }
    if (t.a === 'foes' && target) {
      const ids = t.e ?? ['goblin'];
      const feet = topOf(target.h);
      ids.forEach((id, i) => this.host.spawnEnemy(id, target.g * TILE + TILE / 2 + (i - (ids.length - 1) / 2) * 56, feet));
      this.host.sfx('boom');
    }
    if (t.a === 'sign' && t.t) this.host.sign(t.t);
  }

  private dust(x: number, y: number): void {
    const s = this.host.scene;
    const d = s.add.sprite(x, y - 10, 'dust').setScale(1.6).setDepth(DEPTH.fx);
    d.play('dust');
    d.once('animationcomplete', () => d.destroy());
  }

  private sparks(x: number, y: number, delay: number): void {
    const s = this.host.scene;
    for (let k = 0; k < 3; k++) {
      const sp = s.add.image(x + (k - 1) * 18, y, 'spark').setScale(0.3).setTint(0xfff7a8).setDepth(DEPTH.fx).setAlpha(0);
      s.tweens.add({ targets: sp, alpha: { from: 1, to: 0 }, y: y - 30 - k * 8, delay, duration: 420, onComplete: () => sp.destroy() });
    }
  }
}
