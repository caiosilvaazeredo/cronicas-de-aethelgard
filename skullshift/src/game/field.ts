import Phaser from 'phaser';
import { bakeGfx } from './bake';
import { DEPTH, FLOOR_Y, TILE, W } from '../config';
import type { Fighter } from './Fighter';
import type { Level } from './level';
import { sfx } from './settings';
import { makeFieldArt } from './fieldart';

/**
 * Elementos da Pradaria dos Ossos: estouro de manada (bois correndo pelo chão baixo, com aviso)
 * e rochas que rolam pelo terreno (caem nos buracos; um golpe as quebra).
 */
export interface FieldDef {
  /** Manada: a cada `every` ms, `count` bois atravessam a tela vindo de `from`, no chão baixo (h0). */
  stampede?: { every: number; count: number; from: 'left' | 'right' };
  /** Rochas: nascem em (cenário, tile, altura) e rolam na direção dir a cada `every` ms. */
  boulders?: Array<[screen: number, tile: number, h: number, dir: 1 | -1, every: number]>;
  /** Gêiseres de fogo: borbulham (aviso) e soltam uma coluna de fogo a cada `every` ms. */
  geysers?: Array<[screen: number, tile: number, h: number, every: number, offset?: number]>;
  /** Arte das rochas que rolam (ex.: 'log_roll', tora no bosque). */
  boulderTex?: string;
  /** Cogumelos saltitantes: quicam quem cai em cima (bem alto). */
  mushrooms?: Array<[screen: number, tile: number, h: number]>;
  /** Desabamento: pedras caem do teto em pontos marcados, a cada `every` ms. */
  rockfall?: Array<[screen: number, tile: number, every: number, offset?: number]>;
  /** Arte do que cai (ex.: 'meteor' no Céu de Brasa). */
  fallTex?: string;
}

export interface FieldHost {
  scene: Phaser.Scene;
  level: Level;
  player(): Fighter;
  /** Coop: todos os jogadores (pisar, ser atingido). Sem isto, só `player()` (história). */
  players?(): Fighter[];
  /** Derruba `p` (sem argumento: o jogador da história). */
  killPlayer(p?: Fighter): void;
  popText(x: number, y: number, text: string, color: string): void;
}

interface Runner {
  sprite: Phaser.GameObjects.Sprite;
  vx: number;
}

interface Boulder {
  img: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  r: number;
  dead?: boolean;
}

export class FieldSystem {
  private nextStampede = 0;
  private warned = false;
  private runners: Runner[] = [];
  private boulders: Boulder[] = [];
  private spawners: Array<{ x: number; y: number; dir: number; every: number; next: number }> = [];
  private mushrooms: Array<{ x: number; top: number; img: Phaser.GameObjects.Image }> = [];
  private falls: Array<{ x: number; every: number; next: number; warned: boolean }> = [];
  private rocks: Array<{ img: Phaser.GameObjects.Image; vy: number; dead?: boolean }> = [];
  private geysers: Array<{ x: number; floor: number; every: number; next: number; state: 'idle' | 'warn' | 'fire'; at: number; g: Phaser.GameObjects.Graphics }> = [];

  constructor(
    private host: FieldHost,
    private def: FieldDef,
  ) {
    const s = host.scene;
    const now = s.time.now;
    makeFieldArt(s);
    for (const [sc, t, h] of def.mushrooms ?? []) {
      const x = host.level.tileX(sc, t);
      const top = FLOOR_Y - h * TILE;
      const img = s.add.image(x, top + 4, 'mushroom').setOrigin(0.5, 1).setDepth(DEPTH.deco + 0.6);
      this.mushrooms.push({ x, top, img });
    }
    for (const [sc, t, every, offset] of def.rockfall ?? []) this.falls.push({ x: host.level.tileX(sc, t), every, next: now + 1500 + (offset ?? 0), warned: false });
    this.nextStampede = now + (def.stampede?.every ?? 0);
    for (const [sc, t, h, every, offset] of def.geysers ?? []) {
      const x = host.level.tileX(sc, t);
      const floor = FLOOR_Y - h * TILE;
      // Boca do gêiser: duas pedras de basalto com a rachadura brilhando entre elas (o jato sai
      // das pedras, como diz a fala da fase).
      const mouth = s.add.graphics().setDepth(DEPTH.deco + 0.6);
      for (const side of [-1, 1]) {
        const rx = x + side * 26;
        mouth.fillStyle(0x1d1a2b, 1).fillRoundedRect(rx - 16, floor - 22, 32, 26, 8);
        mouth.fillStyle(0x4a3a3a, 1).fillRoundedRect(rx - 13, floor - 19, 26, 21, 6);
        mouth.fillStyle(0x6a5050, 1).fillRect(rx - 10, floor - 17, 12, 4);
        mouth.fillStyle(0xd84a2a, 1).fillRect(rx - side * 10 - 2, floor - 8, 4, 8);
      }
      mouth.fillStyle(0x1d1a2b, 1).fillEllipse(x, floor + 2, 46, 12);
      mouth.fillStyle(0xff6a1a, 1).fillEllipse(x, floor + 2, 30, 7);
      bakeGfx(mouth, x - 48, floor - 26, 96, 34);
      const g = s.add.graphics().setDepth(DEPTH.fighters + 0.3);
      this.geysers.push({ x, floor, every, next: now + 1500 + (offset ?? 0), state: 'idle', at: 0, g });
    }
    for (const [sc, t, h, dir, every] of def.boulders ?? []) {
      this.spawners.push({ x: host.level.tileX(sc, t), y: FLOOR_Y - h * TILE - 34, dir, every, next: now + 1200 });
    }
  }

  /** Quem pisa e quem é atingido: os dois no coop, só o jogador na história. */
  private all(): Fighter[] {
    return this.host.players?.() ?? [this.host.player()];
  }

  update(time: number, dt: number): void {
    const p = this.host.player();
    this.updateStampede(time, dt, p);
    this.updateBoulders(time, dt, p);
    this.updateGeysers(time, p);
    this.updateMushrooms();
    this.updateRockfall(time, dt, p);
  }

  // ---------- cogumelos e desabamento ----------

  private updateMushrooms(): void {
    for (const p of this.all()) {
      for (const m of this.mushrooms) {
        if (!p.alive || p.zipping || p.body.velocity.y <= 0) continue;
        if (Math.abs(p.x - m.x) > 34 || p.feet < m.top - 60 || p.feet > m.top - 20) continue;
        p.body.setVelocityY(-1050);
        sfx('jump');
        this.host.scene.tweens.add({ targets: m.img, scaleY: 0.7, scaleX: 1.2, duration: 80, yoyo: true });
      }
    }
  }

  private updateRockfall(time: number, dt: number, p: Fighter): void {
    const s = this.host.scene;
    const lvl = this.host.level;
    const screen = lvl.screenOf(p.x);
    for (const f of this.falls) {
      if (lvl.screenOf(f.x) !== screen) {
        // Fora da tela do jogador, a pedra espera. Ao chegar na tela, a primeira ainda tem o
        // aviso inteiro, e os pontos continuam caindo um depois do outro (o ritmo da fase).
        f.warned = false;
        if (f.every > 0) while (f.next < time + 900) f.next += f.every;
        continue;
      }
      if (!f.warned && time > f.next - 700) {
        f.warned = true;
        // Aviso de onde a pedra vai cair: poeira do teto na caverna, fagulhas laranja grandes no
        // céu de meteoros. Nos dois casos, uma sombra cresce no chão até a pedra chegar.
        const meteor = this.def.fallTex === 'meteor';
        for (let i = 0; i < (meteor ? 6 : 4); i++) {
          const d = s.add.image(f.x + Phaser.Math.Between(-16, 16), 20, 'spark').setTint(meteor ? 0xffb040 : 0xc8b8a0).setScale(meteor ? 0.45 : 0.25).setDepth(DEPTH.fx);
          s.tweens.add({ targets: d, y: 160 + i * 20, alpha: 0, duration: 650, onComplete: () => d.destroy() });
        }
        // (Os testes usam um nível simplificado, sem groundY.)
        const gy = typeof lvl.groundY === 'function' ? lvl.groundY(f.x) : null;
        if (gy != null) {
          const sh = s.add.ellipse(f.x, gy - 2, 70, 14, meteor ? 0x6a1a0a : 0x1d1a2b, 0.45).setDepth(DEPTH.deco + 0.7).setScale(0.2);
          if (meteor) sh.setStrokeStyle(2, 0xffb040, 0.9);
          s.tweens.add({ targets: sh, scale: 1, duration: 700, ease: 'Quad.easeIn', onComplete: () => s.tweens.add({ targets: sh, alpha: 0, duration: 250, onComplete: () => sh.destroy() }) });
        }
      }
      if (time > f.next) {
        f.next = time + f.every;
        f.warned = false;
        this.rocks.push({ img: s.add.image(f.x, -30, this.def.fallTex ?? 'stone2').setScale(this.def.fallTex ? 1.6 : 1.1).setDepth(DEPTH.fighters - 0.1), vy: 200 });
      }
    }
    for (const r of this.rocks) {
      const prev = r.img.y;
      r.vy += 1600 * dt;
      r.img.y += r.vy * dt;
      // A pedra gira; o meteoro não (o rastro de fogo dele fica sempre para cima).
      if (this.def.fallTex !== 'meteor') r.img.angle += 200 * dt;
      const land = lvl.landingY(r.img.x, prev + 24, r.img.y + 24);
      if (land !== null || r.img.y > 800) {
        r.dead = true;
        if (land !== null) {
          s.cameras.main.shake(90, 0.004);
          const d = s.add.sprite(r.img.x, land - 10, 'dust').setScale(1).setDepth(DEPTH.fx).play('dust');
          d.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => d.destroy());
        }
        continue;
      }
      for (const q of this.all()) if (q.alive && !q.invulnerable && Math.abs(q.x - r.img.x) < 30 && Math.abs(q.feet - 40 - r.img.y) < 44) this.host.killPlayer(q);
    }
    this.rocks = this.rocks.filter((r) => {
      if (r.dead) r.img.destroy();
      return !r.dead;
    });
  }

  // ---------- gêiseres de fogo ----------

  private updateGeysers(time: number, p: Fighter): void {
    const s = this.host.scene;
    const H = 230;
    for (const gy of this.geysers) {
      const g = gy.g;
      if (gy.state === 'idle' && time > gy.next - 800) {
        gy.state = 'warn';
        gy.at = time;
      }
      if (gy.state === 'warn') {
        // Borbulha: chamas baixinhas tremendo.
        g.clear();
        const k = Math.sin(time / 50) * 3;
        g.fillStyle(0xff6a1a, 0.9).fillTriangle(gy.x - 14, gy.floor, gy.x + 14, gy.floor, gy.x + k, gy.floor - 22);
        g.fillStyle(0xffe066, 1).fillTriangle(gy.x - 6, gy.floor, gy.x + 6, gy.floor, gy.x - k, gy.floor - 12);
        if (time > gy.next) {
          gy.state = 'fire';
          gy.at = time;
          if (Math.abs(p.x - gy.x) < W) sfx('boom');
        }
      } else if (gy.state === 'fire') {
        const t = (time - gy.at) / 1100;
        const h = H * Math.min(1, t * 5) * (t > 0.8 ? (1 - t) * 5 : 1);
        g.clear();
        // Coluna em pixel art: fatias de 8 px com borda ondulada, contorno escuro e três cores.
        const layers = [[50, 0x1d1a2b], [44, 0xd84a2a], [32, 0xff7a1a], [16, 0xffe066]] as const;
        for (const [w, c] of layers) {
          g.fillStyle(c, 1);
          for (let y = 0; y < h; y += 8) {
            const wob = Math.round(Math.sin(time / 70 + y / 18) * 3);
            const taper = y > h - 40 ? Math.round((y - (h - 40)) * 0.45) : 0;
            const ww = Math.max(4, w - taper * 2);
            g.fillRect(Math.round(gy.x - ww / 2 + wob), Math.round(gy.floor - y - 8), ww, 8);
          }
        }
        if (Math.random() < 0.3) {
          const e = s.add.image(gy.x + Phaser.Math.Between(-14, 14), gy.floor - h, 'spark').setTint(0xffb040).setScale(0.3).setDepth(DEPTH.fx);
          s.tweens.add({ targets: e, y: e.y - 60, alpha: 0, duration: 500, onComplete: () => e.destroy() });
        }
        for (const q of this.all()) if (q.alive && !q.invulnerable && Math.abs(q.x - gy.x) < 26 && q.feet > gy.floor - h - 10 && q.feet <= gy.floor + 4) this.host.killPlayer(q);
        if (t >= 1) {
          g.clear();
          gy.state = 'idle';
          gy.next = time + gy.every;
        }
      }
    }
  }

  // ---------- estouro da manada ----------

  private updateStampede(time: number, dt: number, p: Fighter): void {
    const st = this.def.stampede;
    const s = this.host.scene;
    const cam = s.cameras.main;
    if (st) {
      if (!this.warned && time > this.nextStampede - 1800) {
        this.warned = true;
        // Aviso fixo no alto da tela, longe do balão de fala que fica sobre o herói.
        this.host.popText(this.host.scene.cameras?.main?.worldView?.centerX ?? p.x, (this.host.scene.cameras?.main?.worldView?.y ?? p.feet - 282) + 112, 'ESTOURO DA MANADA! SUBA!', '#ffe066');
        sfx('boss');
        cam.shake(1600, 0.002);
      }
      if (time > this.nextStampede) {
        this.nextStampede = time + st.every;
        this.warned = false;
        const fromLeft = st.from === 'left';
        const x0 = fromLeft ? cam.scrollX - 80 : cam.scrollX + cam.width + 80;
        for (let i = 0; i < st.count; i++) {
          const sprite = s.add
            .sprite(x0 - (fromLeft ? 1 : -1) * i * 110, FLOOR_Y + 6, 'sheep_move')
            .setOrigin(0.5, 0.82)
            .setScale(1.25)
            .setFlipX(fromLeft)
            .setTint(0xa0704a)
            .setDepth(DEPTH.terrain - 0.1)
            .play('sheep_move');
          sprite.anims.timeScale = 2.2;
          this.runners.push({ sprite, vx: (fromLeft ? 1 : -1) * 560 });
        }
      }
    }
    for (const r of this.runners) {
      r.sprite.x += r.vx * dt;
      r.sprite.y = FLOOR_Y + 6 + Math.abs(Math.sin(r.sprite.x / 30)) * -6;
      if (Math.random() < 0.15) {
        const d = s.add.sprite(r.sprite.x - Math.sign(r.vx) * 30, FLOOR_Y, 'dust').setScale(0.6).setDepth(DEPTH.terrain - 0.05).play('dust');
        d.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => d.destroy());
      }
      // Só quem está no chão baixo é atropelado (no alto ou em plataforma, a manada passa por baixo).
      for (const q of this.all()) if (q.alive && !q.invulnerable && Math.abs(q.x - r.sprite.x) < 44 && q.feet > FLOOR_Y - 30) this.host.killPlayer(q);
    }
    this.runners = this.runners.filter((r) => {
      const out = r.vx > 0 ? r.sprite.x > cam.scrollX + cam.width + 300 : r.sprite.x < cam.scrollX - 300;
      if (out) r.sprite.destroy();
      return !out;
    });
  }

  // ---------- rochas rolando ----------

  private updateBoulders(time: number, dt: number, p: Fighter): void {
    const s = this.host.scene;
    const lvl = this.host.level;
    const screen = lvl.screenOf(p.x);
    for (const sp of this.spawners) {
      if (lvl.screenOf(sp.x) !== screen) {
        // Igual à largada da fase: ao chegar na tela, a primeira rocha demora um pouco.
        sp.next = Math.max(sp.next, time + 1200);
        continue;
      }
      if (time < sp.next) continue;
      sp.next = time + sp.every;
      const img = s.add.image(sp.x, sp.y, this.def.boulderTex ?? 'stone1').setScale(this.def.boulderTex ? 1 : 1.1).setDepth(DEPTH.fighters - 0.2);
      this.boulders.push({ img, vx: sp.dir * 230, vy: 0, r: 30 });
    }
    const hbs = this.all().map((q) => (q.alive ? q.activeHitBox() : null));
    for (const b of this.boulders) {
      b.vy += 1500 * dt;
      const prevY = b.img.y;
      b.img.x += b.vx * dt;
      b.img.y += b.vy * dt;
      const land = lvl.landingY(b.img.x, prevY + b.r - 2, b.img.y + b.r);
      if (land !== null && b.vy > 0) {
        b.img.y = land - b.r;
        if (b.vy > 500) s.cameras.main.shake(80, 0.003);
        b.vy = 0;
      }
      b.img.angle += (b.vx * dt * 180) / (Math.PI * b.r);
      if (b.img.y > 900 || Math.abs(b.img.x - p.x) > W * 1.5) b.dead = true;
      // Um golpe quebra a rocha.
      if (hbs.some((hb) => hb && hb.x1 < b.img.x + b.r && hb.x2 > b.img.x - b.r && hb.y1 < b.img.y + b.r && hb.y2 > b.img.y - b.r)) {
        b.dead = true;
        sfx('hit');
        for (let i = 0; i < 5; i++) {
          const c = s.add.image(b.img.x, b.img.y, 'stone2').setScale(0.35).setDepth(DEPTH.fx);
          s.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-70, 70), y: c.y - Phaser.Math.Between(20, 90), alpha: 0, angle: 200, duration: 500, onComplete: () => c.destroy() });
        }
        continue;
      }
      for (const q of this.all()) if (q.alive && !q.invulnerable && Math.abs(q.x - b.img.x) < b.r + 10 && Math.abs(q.feet - 30 - b.img.y) < b.r + 20) this.host.killPlayer(q);
    }
    this.boulders = this.boulders.filter((b) => {
      if (b.dead) b.img.destroy();
      return !b.dead;
    });
  }
}
