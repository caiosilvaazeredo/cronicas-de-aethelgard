import Phaser from 'phaser';
import { DEPTH, H, W } from '../../config';
import { gfx, solid } from '../quality';
import { settings, sfx } from '../settings';
import { BOLT_TOP, PALACE_W, SHADE_FRAMES, makeDuskArt, makePalaceArt, makeShadeArt, makeStormArt, makeWindArt } from './scenery-art';
import { BOLTS, BOLT_HALF, BOLT_WARN, SHADES, WINDS, WIND_PUSH, WIND_W, boltPhase, boltXs, duskAt, palaceX, ramp, sunY, windAt, windSeen, windowsLit } from './scenery-math';
import type { FlightWorld } from './world';

/** Atrás de tudo o que se joga (tropa 10, tiros 12) e na frente do véu da noite (1,5). */
const BACK = DEPTH.clouds + 0.7;

interface Scene1 {
  update(p: number, dt: number, time: number): void;
  quietFor?(ms: number): boolean;
}

/**
 * O acontecimento de cenário de cada voo (só acréscimos; o céu do jogo fica como está).
 * Tudo é criado uma vez no começo da fase e reaproveitado; as contas estão em scenery-math.ts e os
 * desenhos em scenery-art.ts. Imagens presas à tela usam x de tela: em pé só se vê W/2 ± halfView.
 */
export class FlightScenery {
  private act?: Scene1;

  constructor(private w: FlightWorld) {
    const make = { stormflight: Storm, duskflight: Dusk, skyroute: Winds, flight: Palace, plane: Shade }[w.level];
    if (make) this.act = new make(w);
  }

  update(time: number, dt: number): void {
    this.act?.update(this.w.progress, dt, time);
  }

  /** Falso se há (ou vai haver nos próximos `ms`) um aviso de perigo do cenário na tela. */
  quietFor(ms: number): boolean {
    return this.act?.quietFor?.(ms) ?? true;
  }
}

const pin = <T extends Phaser.GameObjects.Image>(o: T, depth: number): T => o.setScrollFactor(0, 1).setDepth(depth) as T;

interface Bolt {
  edge: Phaser.GameObjects.Image;
  fill: Phaser.GameObjects.Image;
  bolt: Phaser.GameObjects.Image;
  x: number;
}

/** Voo na Tempestade: chuva, nuvens carregadas e raios avisados 1 s antes. */
class Storm implements Scene1 {
  private clouds: Phaser.GameObjects.Image[] = [];
  private rain: Phaser.GameObjects.Particles.ParticleEmitter;
  private veil: Phaser.GameObjects.Rectangle;
  private bolts: Bolt[] = [];
  private live = 0;
  /** Tempo do raio atual (ms); negativo = nenhum. */
  private t = -1;
  private struck = false;
  private next = 0;
  private flash = 0;
  /** Último progresso visto e quanto ele anda por segundo (para prever o próximo raio). */
  private seen = 0;
  private rate = 0;

  constructor(private w: FlightWorld) {
    const s = w.scene;
    makeStormArt(s);
    // Teto de nuvens carregadas: os raios saem daqui.
    for (let i = 0; i < 5; i++) {
      this.clouds.push(pin(s.add.image(i * 340 - 40, 0, `cloud_0${[2, 5, 3, 1, 4][i]}`), BACK).setTint(STORM_TINT).setFlipX(i % 2 === 1));
    }
    this.rain = s.add
      .particles(0, 0, 'fly_rain', {
        x: { min: W / 2 - w.halfView, max: W / 2 + w.halfView + 260 },
        y: 40,
        speedY: { min: 760, max: 860 },
        speedX: -250,
        lifespan: 860,
        alpha: 0.5,
        // Opção de clima: chuva leve ou nenhuma (os raios e o aviso deles são regra e ficam).
        frequency: settings().motionFx && gfx().weather === 2 ? 31 : 90,
        maxAliveParticles: settings().motionFx && gfx().weather === 2 ? 28 : 10,
        emitting: gfx().weather > 0,
      })
      .setScrollFactor(0, 1)
      .setDepth(BACK + 0.1);
    this.veil = s.add.rectangle(W / 2, H / 2, W * 2, H * 3, 0xcfd8ff).setScrollFactor(0).setDepth(BACK + 0.15).setAlpha(0).setVisible(false);
    for (let i = 0; i < 2; i++) {
      const at = (key: string, d: number) => pin(s.add.image(0, BOLT_TOP, key), d).setOrigin(0.5, 0).setVisible(false);
      this.bolts.push({ edge: at('fly_boltwarn', 9), fill: at('fly_boltfill', 8.9).setAlpha(0.2), bolt: at(`fly_bolt${i}`, DEPTH.fighters + 1), x: 0 });
    }
  }

  update(p: number, dt: number, time: number): void {
    // As nuvens passam devagar e, no fim, sobem: o céu abre.
    if (dt > 0) this.rate += ((p - this.seen) / dt - this.rate) * Math.min(1, dt * 4);
    this.seen = p;
    const open = ramp(p, 0.9, 1);
    this.clouds.forEach((c, i) => {
      c.x -= (26 + i * 5) * dt;
      if (c.x < -260) c.x += 1800;
      c.y = Math.round(70 + (i % 2) * 34 - open * 330);
    });
    if (this.rain.emitting && p > 0.93) this.rain.stop();

    while (this.next < BOLTS.length && p >= BOLTS[this.next].p) {
      const b = BOLTS[this.next++];
      if (this.t < 0 && p - b.p < 0.03 && !this.w.done) this.warn(b.aim);
    }
    if (this.t >= 0) this.run(dt, time);
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt / 0.32);
      this.veil.setAlpha(this.flash * 0.18).setVisible(this.flash > 0);
      if (this.flash === 0) for (const c of this.clouds) c.setTint(STORM_TINT);
    }
  }

  /** As falas esperam o raio cair: nenhum balão ou lembrança cobre a coluna avisada. */
  quietFor(ms: number): boolean {
    if (this.t >= 0) return false;
    const b = BOLTS[this.next];
    return !b || b.p - this.seen > (Math.max(0, this.rate) * ms) / 1000;
  }

  private warn(aim: (typeof BOLTS)[number]['aim']): void {
    const h = this.w.halfView;
    const xs = boltXs(aim, this.w.playerX - this.w.left + W / 2 - h, W / 2 - h, W / 2 + h);
    this.live = xs.length;
    this.t = 0;
    this.struck = false;
    xs.forEach((x, i) => {
      const b = this.bolts[i];
      b.x = x;
      b.edge.setX(x).setVisible(true);
      b.fill.setX(x).setCrop(0, 0, b.fill.width, 0).setVisible(true);
      b.bolt.setX(x).setAlpha(1);
    });
    sfx('clack', 0.6);
  }

  private run(dt: number, time: number): void {
    this.t += dt * 1000;
    const phase = boltPhase(this.t);
    if (phase !== 'warn' && !this.struck) this.strike();
    for (let i = 0; i < this.live; i++) {
      const b = this.bolts[i];
      if (phase === 'warn') b.fill.setCrop(0, 0, b.fill.width, (b.fill.height * this.t) / BOLT_WARN);
      else if (phase === 'hit') {
        // A coluna toda machuca: vale só a distância de lado.
        if (Math.abs(this.w.playerX - this.world(b.x)) < BOLT_HALF + 16) this.w.hits(this.w.playerX, this.w.playerY - 14, 0, time);
      } else if (phase === 'fade') b.bolt.setAlpha(0.5);
      else b.bolt.setVisible(false);
    }
    if (phase === 'off') this.t = -1;
  }

  private strike(): void {
    this.struck = true;
    for (let i = 0; i < this.live; i++) {
      const b = this.bolts[i];
      b.edge.setVisible(false);
      b.fill.setVisible(false);
      b.bolt.setVisible(true);
      // Pontos ao longo da coluna: cada inimigo dentro dela leva uns 3 de dano.
      for (let y = this.w.top; y <= this.w.bottom; y += 40) this.w.strike(this.world(b.x), y, 24, 1);
    }
    sfx('boom', 0.8);
    this.w.scene.cameras.main.shake(140, 0.005);
    if (!settings().flashes) return;
    this.flash = 1;
    for (const c of this.clouds) c.setTint(0x8f9cc8);
  }

  /** x de tela para x do mundo. */
  private world(x: number): number {
    return x - W / 2 + this.w.left + this.w.halfView;
  }
}
const STORM_TINT = 0x4a5274;

/** Voo ao Entardecer: o sol desce atrás do jogador e a noite chega. */
class Dusk implements Scene1 {
  private sun: Phaser.GameObjects.Image;
  private halo: Phaser.GameObjects.Image;
  private veil: Phaser.GameObjects.Image;
  private stars: Phaser.GameObjects.Image[];
  private wait = 0;

  constructor(private w: FlightWorld) {
    const s = w.scene;
    makeDuskArt(s);
    this.halo = pin(s.add.image(0, 0, 'fly_sunhalo'), 0.4).setAlpha(0.3);
    this.sun = pin(s.add.image(0, 0, 'fly_sun'), 0.42);
    // Um quadrado branco com cor em cima e embaixo: um desenho só, na frente do céu e das nuvens.
    this.veil = pin(s.add.image(W / 2, 200, '__WHITE'), DEPTH.clouds + 0.5).setDisplaySize(W * 1.2, 1400);
    this.stars = [0, 1, 2, 3].map((i) => pin(s.add.image((i % 2) * 642, i < 2 ? -60 : 390, `fly_stars${i === 1 || i === 2 ? 1 : 0}`), DEPTH.clouds + 0.6).setOrigin(0, 0).setFlipX(i > 1).setAlpha(0));
  }

  update(p: number, dt: number): void {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = 0.1;
    const x = Math.round(W / 2 - this.w.halfView * 0.45);
    const y = sunY(p);
    this.sun.setPosition(x, y);
    this.halo.setPosition(x, y);
    const d = duskAt(p);
    this.veil.setTint(d.top, d.top, d.low, d.low).setAlpha(d.alpha);
    this.stars.forEach((o, i) => o.setAlpha(ramp(p, 0.7 + i * 0.05, 0.82 + i * 0.05)));
  }
}

/** Rota do Vento: correntes que sobem e descem e levam o jogador junto. */
class Winds implements Scene1 {
  private lanes: Array<{ band: Phaser.GameObjects.Image; arrows: Phaser.GameObjects.Image[]; air: Phaser.GameObjects.Particles.ParticleEmitter; at: number }> = [];
  private off = 0;

  constructor(private w: FlightWorld) {
    const s = w.scene;
    makeWindArt(s);
    for (let i = 0; i < 2; i++) {
      const band = s.add.image(0, -20, 'fly_windband').setOrigin(0, 0).setAlpha(0.16).setDepth(BACK).setVisible(false);
      const arrows = [0, 1, 2, 3].map(() => s.add.image(0, 0, 'fly_windarrow').setAlpha(0.85).setDepth(BACK + 0.1).setVisible(false));
      // (A faixa de vento é aviso: não muda com a opção de partículas.)
      const air = solid(s.add
        .particles(0, 0, 'streak', { x: { min: 24, max: WIND_W - 24 }, y: { min: 0, max: 620 }, speedY: 520, lifespan: 620, rotate: 90, scaleX: { min: 0.7, max: 1.3 }, alpha: 0.6, frequency: 48, maxAliveParticles: 14, emitting: false })
        .setDepth(BACK + 0.05));
      this.lanes.push({ band, arrows, air, at: -1 });
    }
  }

  update(_p: number, dt: number): void {
    const moving = settings().motionFx;
    if (moving) this.off = (this.off + dt * 170) % 210;
    WINDS.forEach((c, n) => {
      const l = this.lanes[n % 2];
      const seen = windSeen(c, this.w.left, this.w.right);
      if (seen && l.at !== n) {
        l.at = n;
        l.band.setX(c.x).setVisible(true);
        l.air.setPosition(c.x, 0).setParticleSpeed(0, c.dir * 520);
        l.air.forEachAlive((q) => q.kill(), this);
        l.air.particleRotate = c.dir * 90;
        if (moving) l.air.start();
        for (const a of l.arrows) a.setFlipY(c.dir > 0).setVisible(true);
      } else if (!seen && l.at === n) {
        l.at = -1;
        l.band.setVisible(false);
        l.air.stop();
        for (const a of l.arrows) a.setVisible(false);
      }
      if (l.at === n) l.arrows.forEach((a, i) => a.setPosition(c.x + WIND_W / 2, Math.round(c.dir < 0 ? 760 - i * 210 - this.off : i * 210 + this.off - 60)));
    });
    const here = windAt(this.w.playerX);
    if (here && this.w.playerAlive && !this.w.done) this.w.gust(0, here.dir * WIND_PUSH, 60);
  }
}

/** Voo do rei: o palácio do reino inimigo chega, acende as janelas e vira o palco do chefe. */
class Palace implements Scene1 {
  private all: Phaser.GameObjects.Image[];
  private wins: Phaser.GameObjects.Image[];
  private mist: Phaser.GameObjects.Image[];
  private t = 0;
  private lit = 0;
  /** Segundos desde a queda do rei. */
  private fall = 0;

  constructor(private w: FlightWorld) {
    const s = w.scene;
    makePalaceArt(s, w.enemy);
    const key = `fly_palace_${w.enemy}`;
    const base = pin(s.add.image(0, 0, key), BACK);
    this.wins = [0, 1, 2, 3].map((i) => pin(s.add.image(0, 0, `${key}_w${i}`), BACK + 0.01).setVisible(false));
    this.all = [base, ...this.wins];
    this.mist = ['cloud_03', 'cloud_05'].map((k, i) => pin(s.add.image(0, 0, k), BACK + 0.05).setTint(0x8088a4).setScale(0.8).setFlipX(i === 1));
    for (const o of [...this.all, ...this.mist]) o.setVisible(false);
  }

  update(p: number, dt: number): void {
    if (p < 0.53) return;
    this.t += dt;
    const x = palaceX(p, W / 2, this.w.halfView, PALACE_W);
    const y = Math.round(330 + (settings().motionFx ? Math.sin(this.t * 1.1) * 5 : 0));
    for (const o of this.all) o.setPosition(x, y);
    this.mist.forEach((o, i) => o.setPosition(x + (i ? 130 : -120), 452 + i * 26).setVisible(true));
    this.all[0].setVisible(true);
    let n = windowsLit(p);
    // Rei derrotado: as janelas se apagam uma a uma.
    if (this.w.done && this.w.bossOn) n = Math.max(0, 4 - Math.floor((this.fall += dt) / 0.3));
    if (n === this.lit) return;
    this.lit = n;
    this.wins.forEach((o, i) => o.setVisible(i < n));
  }
}

/** Céu de Brasa: a sombra enorme do Diabrete cruza o fundo duas vezes antes da luta. */
class Shade implements Scene1 {
  /** Atrás das ilhas (0,5) e das nuvens: longe e enorme. */
  private img: Phaser.GameObjects.Image;
  private next = 0;
  private t = 0;
  private run?: (typeof SHADES)[number];

  constructor(private w: FlightWorld) {
    makeShadeArt(w.scene);
    this.img = pin(w.scene.add.image(0, 0, 'fly_shade0'), 0.45).setAlpha(0.6).setVisible(false);
  }

  update(p: number, dt: number): void {
    while (this.next < SHADES.length && p >= SHADES[this.next].p) {
      const c = SHADES[this.next++];
      if (this.run || p - c.p > 0.05) continue;
      this.run = c;
      this.t = 0;
      this.img.setFlipX(c.dir < 0).setVisible(true);
      sfx('boss', 0.7);
    }
    if (!this.run) return;
    this.t += dt;
    const k = this.t / this.run.secs;
    const span = this.w.halfView + 220;
    this.img.setPosition(Math.round(W / 2 + this.run.dir * span * (2 * k - 1)), Math.round(250 + Math.sin(this.t * 2.2) * 14)).setTexture(`fly_shade${Math.floor(this.t * 8) % SHADE_FRAMES}`);
    if (k < 1) return;
    this.run = undefined;
    this.img.setVisible(false);
  }
}
