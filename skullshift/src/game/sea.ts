import Phaser from 'phaser';
import { bakeGfx } from './bake';
import { DEPTH, FLOOR_Y, TILE, W, WATER_Y } from '../config';
import type { Fighter } from './Fighter';
import type { Level } from './level';
import { sfx } from './settings';
import { makeSeaArt, makeShipArt } from './seaart';
import { Px } from '../ui/pixelart';
import { dsin, easeInOut, triBob } from '../net/detmath';
import { STEP_MS } from '../net/stepper';

type At = [screen: number, tile: number, h: number];

/** Fio de teia em pixel (emenda na vertical), na família da `web_plank`: `web_thread` 8×16. */
function makeWebThread(scene: Phaser.Scene): void {
  if (scene.textures.exists('web_thread')) return;
  const p = new Px(4, 8);
  p.rect(0, 0, 1, 8, 0x2a3a44);
  p.rect(1, 0, 1, 8, 0xd6e6ea);
  p.rect(2, 0, 1, 8, 0x9fbcc4);
  p.rect(3, 0, 1, 8, 0x2a3a44);
  p.set(2, 3, 0xd6e6ea);
  p.set(1, 6, 0x9fbcc4);
  p.toTexture(scene, 'web_thread', 2);
}

/**
 * Elementos do mar das Ilhas da Maré: maré (automática ou por alavancas), caixotes que boiam
 * na maré, tábuas que afundam ao pisar, canhões, águas-vivas, corais de fogo e o cenário de
 * navio e farol.
 */
export interface SeaDef {
  /**
   * Maré: até onde a água sobe (px acima do normal). Sem alavancas, sobe e desce sozinha:
   * fica `hold` ms parada em cada ponto e leva `move` ms para subir ou descer. `warn` troca o aviso
   * antes de subir (ex.: lava).
   */
  tide?: { high: number; hold: number; move: number; startHigh?: boolean; manual?: boolean; warn?: string };
  /** Alavancas: um golpe sobe ou baixa a maré (desliga o ciclo automático). */
  levers?: At[];
  /** Caixotes que boiam na superfície e sobem e descem com a maré (plataformas). */
  crates?: Array<[screen: number, tile: number, n: number]>;
  /** Tábuas soltas: afundam um instante depois de pisadas e voltam depois. */
  planks?: Array<[screen: number, tile: number, n: number, h: number]>;
  /** Canhões: disparam balas na direção dir a cada `every` ms. */
  cannons?: Array<[screen: number, tile: number, h: number, dir: 1 | -1, every: number, offset?: number]>;
  /** Águas-vivas: sobem e descem entre duas alturas (encostar derruba). */
  jellies?: Array<[screen: number, tile: number, hTop: number, hBottom: number]>;
  /** Corais de fogo: espinhos fixos no chão (encostar derruba). */
  corals?: At[];
  /** Casco do navio: madeira por baixo das plataformas de convés (só desenho). */
  hulls?: Array<[screen: number, tile: number, n: number, h: number]>;
  /** Mastros com vela (só desenho; os cestos de gávea são plataformas da fase). */
  masts?: Array<[screen: number, tile: number, h: number, height: number]>;
  /** Farol ao fundo, com o facho girando. */
  lighthouse?: At;
  /** Troca a arte dos caixotes (ex.: 'basalt' boiando na lava). */
  crateTex?: string;
  /** Troca a arte das tábuas (ex.: 'web_plank' nas pontes de teia). */
  plankTex?: string;
  /** Troca a arte das águas-vivas por uma imagem parada (ex.: 'cocoon' pendurado). */
  jellyTex?: string;
}

export interface SeaHost {
  scene: Phaser.Scene;
  level: Level;
  player(): Fighter;
  /** Coop: todos os jogadores (alavanca, tábua, ser atingido). Sem isto, só `player()` (história). */
  players?(): Fighter[];
  /** Derruba `p` (sem argumento: o jogador da história). */
  killPlayer(p?: Fighter): void;
  /**
   * R4-02: fere `p` em vez de derrubar (bala, água-viva e coral), empurrando para longe de `fromX`.
   * Só a história (Fácil e Padrão) liga isto; sem ele (coop, Versus, Difícil), o perigo mata como antes.
   */
  hurtPlayer?(p: Fighter, fromX: number): void;
  popText(x: number, y: number, text: string, color: string): void;
}

const INK = 0x1d1a2b;
const topOf = (h: number) => FLOOR_Y - h * TILE;

interface Lever {
  x: number;
  floor: number;
  img: Phaser.GameObjects.Image;
}

export class SeaSystem {
  private tideTarget = 0;
  private tidePhase: 'low' | 'rising' | 'high' | 'falling' = 'low';
  private phaseAt = 0;
  private warned = false;
  private levers: Lever[] = [];
  private crates: Array<{ x: number; w: number; zone: Phaser.GameObjects.Zone; imgs: Phaser.GameObjects.Image[]; phase: number; top: number }> = [];
  private planks: Array<{ x: number; w: number; top: number; zone: Phaser.GameObjects.Zone; imgs: Phaser.GameObjects.Image[]; state: 'up' | 'shaking' | 'down'; at: number; ties?: Phaser.GameObjects.Graphics }> = [];
  private cannons: Array<{ x: number; y: number; dir: number; every: number; next: number; img: Phaser.GameObjects.Image }> = [];
  private balls: Array<{ img: Phaser.GameObjects.Image; vx: number; vy: number; life: number }> = [];
  private jellies: Array<{ sprite: Phaser.GameObjects.Sprite; top: number; bottom: number; t: number }> = [];
  private corals: Array<{ x: number; top: number }> = [];
  /** ATAQUE do quadro anterior, por jogador (borda do golpe na alavanca). */
  private prevAttack: boolean[] = [];
  private beam?: Phaser.GameObjects.Graphics;
  private beamAt?: [number, number];

  constructor(
    private host: SeaHost,
    private def: SeaDef,
  ) {
    const s = host.scene;
    const lvl = host.level;
    makeSeaArt(s);
    makeShipArt(s);
    const X = (sc: number, t: number) => lvl.tileX(sc, t);
    const now = s.time.now;

    if (def.tide?.startHigh) {
      lvl.tide = def.tide.high;
      this.tideTarget = def.tide.high;
      this.tidePhase = 'high';
    }
    this.phaseAt = now;

    if (def.lighthouse) this.drawLighthouse(X(def.lighthouse[0], def.lighthouse[1]), topOf(def.lighthouse[2]));
    for (const [sc, t, n, h] of def.hulls ?? []) this.drawHull(X(sc, t) - TILE / 2, n * TILE, topOf(h));
    for (const [sc, t, h, height] of def.masts ?? []) this.drawMast(X(sc, t), topOf(h), height * TILE);

    for (const [sc, t, h] of def.levers ?? []) {
      const x = X(sc, t);
      const img = s.add.image(x, topOf(h) + 2, 'lever_off').setOrigin(0.5, 1).setDepth(DEPTH.deco + 0.5);
      this.levers.push({ x, floor: topOf(h), img });
    }
    // O balanço do caixote é regra (é o chão em que se pisa): a fase é o índice dele na lista, nada de sorteio.
    for (const [k, [sc, t, n]] of (def.crates ?? []).entries()) {
      const x = X(sc, t) - TILE / 2 + (n * TILE) / 2;
      const w = n * TILE;
      const zone = this.ledge(x, 0, w);
      const imgs: Phaser.GameObjects.Image[] = [];
      for (let k = 0; k < n; k++) imgs.push(s.add.image(0, 0, def.crateTex ?? 'crate').setOrigin(0, 0).setDepth(DEPTH.terrain + 0.4));
      this.crates.push({ x, w, zone, imgs, phase: k, top: NaN });
    }
    for (const [sc, t, n, h] of def.planks ?? []) {
      const x = X(sc, t) - TILE / 2 + (n * TILE) / 2;
      const w = n * TILE;
      // Vitória-régia no nível da água boia NA água (não 30px acima dela).
      const top = def.plankTex === 'lily' && h === 0 ? WATER_Y - 10 : topOf(h);
      const zone = this.ledge(x, top, w);
      const imgs: Phaser.GameObjects.Image[] = [];
      for (let k = 0; k < n; k++) imgs.push(s.add.image(x - w / 2 + k * TILE, top - 2, def.plankTex ?? 'plank').setOrigin(0, 0).setDepth(DEPTH.terrain + 0.4));
      // Ponte de teia: fios grossos das pontas até o teto da caverna (ela fica pendurada, não solta
      // no ar). Os fios arrebentam junto com a ponte e voltam com ela.
      let ties: Phaser.GameObjects.Graphics | undefined;
      if (def.plankTex === 'web_plank') {
        ties = s.add.graphics().setDepth(DEPTH.terrain + 0.35);
        const ty = Math.max(24, top - 300);
        // Só 2 fios (um em cada ponta), na família de cor da `web_plank`: escuros e meio
        // transparentes, para não serem o elemento mais claro da caverna.
        for (const [ax, bx] of [[x - w / 2 + 4, x - w / 2 - 70], [x + w / 2 - 4, x + w / 2 + 70]]) {
          ties.lineStyle(4, 0x2a3a44, 0.6).lineBetween(ax, top + 4, bx, ty);
          ties.lineStyle(2, 0x9fbcc4, 0.7).lineBetween(ax, top + 4, bx, ty);
        }
      }
      this.planks.push({ x, w, top, zone, imgs, state: 'up', at: 0, ties });
    }
    for (const [sc, t, h, dir, every, offset] of def.cannons ?? []) {
      const x = X(sc, t);
      const y = topOf(h);
      const img = s.add.image(x, y + 2, 'cannon').setOrigin(0.5, 1).setFlipX(dir < 0).setDepth(DEPTH.deco + 0.6);
      this.cannons.push({ x, y, dir, every, next: now + 1500 + (offset ?? 0), img });
    }
    for (const [sc, t, hTop, hBottom] of def.jellies ?? []) {
      const sprite = def.jellyTex
        ? s.add.sprite(X(sc, t), topOf(hBottom), def.jellyTex).setScale(1.4).setDepth(DEPTH.fighters + 0.2)
        : s.add.sprite(X(sc, t), topOf(hBottom), 'jelly').setDepth(DEPTH.fighters + 0.2).play({ key: 'jelly', startFrame: t % 2 });
      // Casulo pendurado: um fio de teia até o teto.
      if (def.jellyTex === 'cocoon') {
        makeWebThread(s);
        const thread = s.add.tileSprite(sprite.x, 0, 8, 16, 'web_thread').setOrigin(0.5, 0).setAlpha(0.75).setDepth(DEPTH.fighters + 0.1);
        const draw = () => {
          if (!sprite.active || !thread.active) return;
          const h = Math.max(1, Math.round(sprite.y - 30));
          thread.setX(Math.round(sprite.x));
          if (thread.height !== h) thread.setSize(8, h);
        };
        draw();
        s.events.on('update', draw);
        s.events.once('shutdown', () => s.events.off('update', draw));
      }
      this.jellies.push({ sprite, top: topOf(hTop) - 40, bottom: topOf(hBottom) - 40, t: (sc * 7 + t) * 0.9 });
    }
    for (const [sc, t, h] of def.corals ?? []) {
      const x = X(sc, t);
      s.add.image(x, topOf(h) + 4, 'coral').setOrigin(0.5, 1).setDepth(DEPTH.deco + 0.6);
      this.corals.push({ x, top: topOf(h) });
    }
  }

  /** Plataforma que só segura por cima (dá para subir por baixo). */
  private ledge(x: number, top: number, w: number): Phaser.GameObjects.Zone {
    const s = this.host.scene;
    const zone = s.add.zone(x, top + 8, w, 16);
    s.physics.add.existing(zone, true);
    const b = zone.body as Phaser.Physics.Arcade.StaticBody;
    b.checkCollision.down = false;
    b.checkCollision.left = false;
    b.checkCollision.right = false;
    this.host.level.ground.add(zone);
    return zone;
  }

  private moveLedge(zone: Phaser.GameObjects.Zone, x: number, top: number): void {
    zone.setPosition(x, top + 8);
    (zone.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject();
  }

  /** Maré subindo: alguém de fora (o chefe) pode mandar na maré. */
  setTide(target: number): void {
    this.tideTarget = target;
  }

  /** Quem pisa e quem é atingido: os dois no coop, só o jogador na história. */
  private all(): Fighter[] {
    return this.host.players?.() ?? [this.host.player()];
  }

  update(time: number, dt: number): void {
    const p = this.host.player();
    // Quem bateu agora (borda do ATAQUE), vivo: só esses mexem na alavanca.
    const hitters = this.all().filter((q, i) => {
      const edge = q.intent.attack && !this.prevAttack[i];
      this.prevAttack[i] = q.intent.attack;
      return edge && q.alive;
    });
    this.updateTide(time, dt, p, hitters);
    this.updateCrates(time);
    this.updatePlanks(time);
    this.updateCannons(time, dt, p);
    this.updateJellies(dt);
    this.updateCorals();
    if (this.beam && this.beamAt) {
      const [bx, by] = this.beamAt;
      const a = time / 1400;
      const g = this.beam;
      g.clear();
      const spread = 0.16;
      const len = 900;
      const side = Math.cos(a); // só visual (facho do farol)
      // Facho morno em três camadas (miolo mais forte), sem tapar o céu.
      for (const [k, al] of [[1, 0.05], [0.62, 0.06], [0.3, 0.08]] as const) {
        const w = len * spread * Math.abs(side) * k;
        g.fillStyle(0xffe2a0, al * (0.5 + Math.abs(side) * 0.5));
        g.fillTriangle(bx, by, bx + side * len, by - w, bx + side * len, by + w);
      }
    }
  }

  // ---------- maré ----------

  private updateTide(time: number, dt: number, p: Fighter, hitters: Fighter[]): void {
    const lvl = this.host.level;
    const td = this.def.tide;
    if (td && !this.levers.length && !td.manual) {
      // Ciclo automático, com aviso antes de subir.
      const since = time - this.phaseAt;
      if (this.tidePhase === 'low') {
        if (!this.warned && since > td.hold - 1800) {
          this.warned = true;
          // Aviso fixo no alto da tela, longe do balão de fala que fica sobre o herói.
          this.host.popText(this.host.scene.cameras?.main?.worldView?.centerX ?? p.x, (this.host.scene.cameras?.main?.worldView?.y ?? p.feet - 282) + 112, td.warn ?? 'A MARÉ VAI SUBIR!', td.warn ? '#ffb070' : '#bfe9ff');
          sfx('select');
        }
        if (since > td.hold) this.go('rising', time);
      } else if (this.tidePhase === 'rising') {
        lvl.tide = td.high * easeInOut(since / td.move);
        if (since >= td.move) this.go('high', time);
      } else if (this.tidePhase === 'high') {
        if (since > td.hold) this.go('falling', time);
      } else {
        lvl.tide = td.high * (1 - easeInOut(since / td.move));
        if (since >= td.move) {
          this.go('low', time);
          this.warned = false;
        }
      }
      return;
    }
    // Sem maré nesta fase (a água fica onde a fase deixou, ex.: Caverna Submarina).
    if (!td) return;
    // Alavancas (ou o chefe): a maré vai até o alvo.
    for (const h of hitters) {
      const l = this.levers.find((lv) => Math.abs(h.x - lv.x) <= 80 && Math.abs(h.feet - lv.floor) <= 50);
      if (l) {
        this.tideTarget = this.tideTarget > 0 ? 0 : td.high;
        sfx('door');
        this.host.scene.cameras.main.shake(300, 0.004);
        this.host.popText(l.x, l.floor - 120, this.tideTarget > 0 ? 'COMPORTAS ABERTAS: MARÉ ALTA!' : 'COMPORTAS FECHADAS: MARÉ BAIXA', '#bfe9ff');
        break;
      }
    }
    for (const l of this.levers) l.img.setTexture(this.tideTarget > 0 ? 'lever_on' : 'lever_off');
    const speed = td.high / (td.move / 1000);
    const d = this.tideTarget - lvl.tide;
    lvl.tide += Math.sign(d) * Math.min(Math.abs(d), speed * dt);
  }

  private go(phase: SeaSystem['tidePhase'], time: number): void {
    this.tidePhase = phase;
    this.phaseAt = time;
    if (phase === 'rising') this.host.scene.cameras.main.shake(400, 0.003);
  }

  /**
   * Resumo do mar para o online (só inteiros; entra no `hash` a cada 30 quadros): fase da maré, altura da
   * maré arredondada, tábuas afundadas (um bit por tábua) e quantas balas de canhão estão no ar.
   */
  netValues(): number[] {
    const phase = SeaSystem.PHASES.indexOf(this.tidePhase);
    let planks = 0;
    this.planks.forEach((pl, i) => pl.state !== 'up' && (planks |= 1 << (i % 30)));
    return [phase, Math.round(this.host.level.tide), planks, this.balls.length];
  }
  private static readonly PHASES = ['low', 'rising', 'high', 'falling'] as const;

  /** Maré atual chegou ao alto? (para quem quiser saber) */
  get tideHigh(): boolean {
    return this.host.level.tide > (this.def.tide?.high ?? 0) * 0.5;
  }

  // ---------- caixotes e tábuas ----------

  private updateCrates(time: number): void {
    const wy = this.host.level.waterY;
    // Por quadro do passo fixo (no online o `time` é o do passo): onda triangular inteira, igual em todo motor.
    const f = Math.round(time / STEP_MS);
    for (const c of this.crates) {
      const bob = triBob(f + 23 * c.phase);
      const top = wy - 30 + bob;
      // Testes v1, volta 4 (S2-6): quem está em pé no caixote vai junto (subindo e descendo). Sem isto, num
      // quadro em que o caixote sobe mais que a folga da colisão (quadro lento: vários passos de maré de uma
      // vez), os pés ficam dentro da zona de mão única e o lutador atravessa o caixote e cai na água.
      if (!Number.isNaN(c.top) && top !== c.top) this.carry(c.x, c.w, c.top, top - c.top);
      c.top = top;
      this.moveLedge(c.zone, c.x, top);
      c.imgs.forEach((img, k) => img.setPosition(c.x - c.w / 2 + k * TILE + 1, top - 2));
    }
  }

  /**
   * Leva junto quem está em pé no topo `top` (largura `w` centrada em `x`) quando ele anda `dy`: vivo, sem
   * subir (vy ≥ 0), com os pés na faixa [top − 3, top + 8] e o corpo sobre o caixote. Só aritmética do estado
   * dos lutadores: igual nos dois aparelhos do online.
   */
  private carry(x: number, w: number, top: number, dy: number): void {
    for (const q of this.all()) {
      if (!q.alive || q.body.velocity.y < 0) continue;
      if (q.feet < top - 3 || q.feet > top + 8) continue;
      if (Math.abs(q.x - x) > w / 2 + q.body.width / 2) continue;
      // Se a física andou neste quadro, o Phaser ainda vai somar o passo do corpo ao desenho: mover os dois
      // aqui dobraria o passo (v1.3, D3).
      if (!this.host.scene.physics?.world?.stepsLastFrame) q.sprite.y += dy;
      q.body.y += dy;
    }
  }

  private updatePlanks(time: number): void {
    for (const pl of this.planks) {
      const on = this.all().some((q) => q.alive && q.onGround && Math.abs(q.x - pl.x) < pl.w / 2 + 10 && Math.abs(q.feet - pl.top) < 6);
      if (pl.state === 'up' && on) {
        pl.state = 'shaking';
        pl.at = time;
      }
      if (pl.state === 'shaking') {
        const dx = Math.round(Math.sin(time / 30) * 2); // só visual (tremor da tábua)
        pl.imgs.forEach((img, k) => img.setX(pl.x - pl.w / 2 + k * TILE + dx));
        if (time - pl.at > 650) {
          pl.state = 'down';
          pl.at = time;
          (pl.zone.body as Phaser.Physics.Arcade.StaticBody).enable = false;
          sfx('hit');
          this.host.scene.tweens.add({ targets: pl.imgs, y: '+=90', alpha: 0, duration: 600, ease: 'Quad.easeIn' });
          if (pl.ties) this.host.scene.tweens.add({ targets: pl.ties, alpha: 0, duration: 200 });
        }
      } else if (pl.state === 'down' && time - pl.at > 3200) {
        pl.state = 'up';
        (pl.zone.body as Phaser.Physics.Arcade.StaticBody).enable = true;
        pl.imgs.forEach((img, k) => img.setPosition(pl.x - pl.w / 2 + k * TILE, pl.top - 2).setAlpha(0));
        this.host.scene.tweens.add({ targets: pl.ties ? [...pl.imgs, pl.ties] : pl.imgs, alpha: 1, duration: 300 });
      } else if (pl.state === 'up') {
        const bob = Math.round(Math.sin(time / 600 + pl.x) * 1.5); // só visual (balanço da tábua)
        pl.imgs.forEach((img) => img.setY(pl.top - 2 + bob));
      }
    }
  }

  // ---------- canhões ----------

  private updateCannons(time: number, dt: number, p: Fighter): void {
    const s = this.host.scene;
    const lvl = this.host.level;
    const screen = lvl.screenOf(p.x);
    for (const c of this.cannons) {
      if (lvl.screenOf(c.x) !== screen) {
        c.next = Math.max(c.next, time + 900);
        continue;
      }
      // Aviso: o canhão treme e solta uma fagulha antes do tiro.
      if (time > c.next - 450) c.img.setX(c.x + Math.round(Math.sin(time / 25) * 1.5)); // só visual (tremor do canhão)
      if (time < c.next) continue;
      c.next = time + c.every;
      c.img.setX(c.x);
      const mx = c.x + c.dir * 44;
      const my = c.y - 30;
      const ball = s.add.image(mx, my, 'cannonball').setDepth(DEPTH.projectiles);
      this.balls.push({ img: ball, vx: c.dir * 430, vy: -40, life: 5 });
      const puff = s.add.sprite(mx, my, 'dust').setScale(1.1).setDepth(DEPTH.fx).play('dust');
      puff.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => puff.destroy());
      sfx('boom');
      s.tweens.add({ targets: c.img, x: c.x - c.dir * 8, duration: 80, yoyo: true });
    }
    for (const b of this.balls) {
      b.life -= dt;
      b.vy += 90 * dt;
      b.img.x += b.vx * dt;
      b.img.y += b.vy * dt;
      const land = lvl.landingY(b.img.x, b.img.y - b.vy * dt - 12, b.img.y + 12);
      if (land !== null || b.img.y > lvl.waterY + 10) b.life = 0;
      for (const q of this.all()) {
        if (!q.alive || q.invulnerable || Math.abs(q.x - b.img.x) >= 26 || Math.abs(q.feet - 34 - b.img.y) >= 34) continue;
        if (q.blocksFrom(b.img.x - Math.sign(b.vx) * 10)) {
          b.vx = -b.vx * 0.4;
          b.vy = -260;
          sfx('hit');
        } else {
          b.life = 0;
          this.hazard(q, b.img.x);
        }
        break;
      }
    }
    this.balls = this.balls.filter((b) => {
      if (b.life > 0 && Math.abs(b.img.x - p.x) < W * 1.5) return true;
      b.img.destroy();
      return false;
    });
  }

  // ---------- águas-vivas e corais ----------

  /** Toque num perigo do mar: fere se o host souber ferir (R4-02); senão, derruba. */
  private hazard(p: Fighter, fromX: number): void {
    if (this.host.hurtPlayer) this.host.hurtPlayer(p, fromX);
    else this.host.killPlayer(p);
  }

  private updateJellies(dt: number): void {
    for (const j of this.jellies) {
      j.t += dt;
      // Regra (a posição derruba quem encosta): seno determinístico.
      const k = (dsin(j.t * 0.9) + 1) / 2;
      j.sprite.y = j.top + (j.bottom - j.top) * k;
      j.sprite.x += dsin(j.t * 1.7) * 0.3;
      for (const q of this.all()) if (q.alive && !q.invulnerable && Math.abs(q.x - j.sprite.x) < 30 && Math.abs(q.feet - 30 - j.sprite.y) < 40) this.hazard(q, j.sprite.x);
    }
  }

  private updateCorals(): void {
    for (const p of this.all()) {
      if (!p.alive || p.invulnerable) continue;
      for (const c of this.corals) {
        if (Math.abs(p.x - c.x) < 26 && p.feet > c.top - 40 && p.feet <= c.top + 4) {
          this.hazard(p, c.x);
          break;
        }
      }
    }
  }

  // ---------- cenário ----------

  /** Casco do navio ao fundo (atrás do convés jogável): tábuas em pixel art, mais escuras, até a água. */
  private drawHull(x0: number, w: number, top: number): void {
    const s = this.host.scene;
    const d = DEPTH.terrain - 0.2;
    const bottom = WATER_Y + 56;
    const h = bottom - top - 26;
    if (h <= 0) return;
    s.add.tileSprite(x0, top + 26, w, h, 'ship_hull').setOrigin(0).setDepth(d).setTint(0xb89c88);
    const g = s.add.graphics().setDepth(d + 0.01);
    g.fillStyle(INK, 1).fillRect(x0 - 3, top + 24, w + 6, 3).fillRect(x0 - 3, top + 24, 3, h + 2).fillRect(x0 + w, top + 24, 3, h + 2);
    if (h > 70) {
      g.fillStyle(0x8a2424, 1).fillRect(x0, top + 44, w, 7);
      g.fillStyle(0xb08a30, 1).fillRect(x0, top + 51, w, 2);
    }
    g.fillStyle(0x1a0e06, 0.5).fillRect(x0, bottom - 24, w, 24);
    // Casco partido: tábuas lascadas nas pontas (nada de corte reto de serra).
    for (const side of [-1, 1]) {
      const ex = side < 0 ? x0 : x0 + w;
      for (let y = top + 27, k = 0; y < bottom - 8; y += 13, k++) {
        const len = 4 + ((k * 5 + (side < 0 ? 1 : 3)) % 4) * 5;
        const tx = side < 0 ? ex - 3 - len : ex + 3;
        g.fillStyle(INK, 1).fillRect(tx - 2, y - 1, len + 4, 12);
        g.fillStyle(k % 2 ? 0x8a6a56 : 0x9c7c66, 1).fillRect(tx, y + 1, len, 8);
        // Ponta em lasca: um dente a menos na metade de baixo.
        g.fillStyle(INK, 1).fillRect(side < 0 ? tx : tx + len - 4, y + 6, 4, 3);
      }
    }
    // Amurada (corrimão) em cima do convés.
    const r = s.add.graphics().setDepth(DEPTH.deco - 0.1);
    r.fillStyle(INK, 1).fillRect(x0, top - 34, w, 6);
    r.fillStyle(0xa0703a, 1).fillRect(x0, top - 33, w, 4);
    for (let x = x0 + 8; x < x0 + w; x += 32) {
      r.fillStyle(INK, 1).fillRect(x - 1, top - 30, 6, 30);
      r.fillStyle(0x8a5a2a, 1).fillRect(x, top - 30, 4, 30);
    }
    bakeGfx(r, x0 - 2, top - 34, w + 10, 34);
  }

  /** Mastro de madeira com vela enfunada (pixel art), vergas, cesto de gávea, cordas e bandeira. */
  private drawMast(x: number, base: number, height: number): void {
    const s = this.host.scene;
    // Topo nunca sob o HUD; se não há convés embaixo, o mastro desce até a água (não termina no ar).
    const top = Math.max(140, base - height);
    const g0 = this.host.level.groundY(x);
    const foot = g0 != null && g0 >= base - 4 ? Math.min(g0, base) : WATER_Y + 20;
    const d = DEPTH.terrain - 0.4;
    const g = s.add.graphics().setDepth(d);
    // Cordas (enxárcias) dos lados até o convés, atrás do mastro.
    const sy = top + 46;
    const sh = Math.max(90, Math.min(252, foot - sy - 90));
    const sw = Math.round(sh * (216 / 252));
    g.lineStyle(2, 0x5a3c22, 0.9);
    for (const side of [-1, 1]) {
      const ex = x + side * (sw / 2 + 6);
      for (let k = 0; k < 3; k++) g.lineBetween(ex, sy + 2, x + side * (30 + k * 26), foot - 2);
      g.lineBetween(ex, sy + sh + 8, x + side * (sw / 2 + 30), foot - 2);
    }
    // Mastro.
    g.fillStyle(INK, 1).fillRect(x - 9, top, 18, foot - top);
    g.fillStyle(0x8a5a2a, 1).fillRect(x - 7, top, 14, foot - top);
    g.fillStyle(0xb07c44, 1).fillRect(x - 7, top, 4, foot - top);
    for (let y = top + 30; y < foot; y += 70) g.fillStyle(INK, 1).fillRect(x - 9, y, 18, 3);
    bakeGfx(g, x - sw / 2 - 40, top - 2, sw + 80, foot - top + 4);
    // Vela enfunada entre duas vergas.
    s.add.image(x, sy, 'ship_sail').setOrigin(0.5, 0).setDisplaySize(sw, sh).setDepth(d + 0.01);
    for (const yy of [sy - 4, sy + sh - 6]) {
      s.add.tileSprite(x, yy, sw + 24, 16, 'ship_beam').setOrigin(0.5, 0.5).setDepth(d + 0.02);
    }
    // Cesto de gávea e bandeira.
    s.add.image(x, top + 14, 'ship_nest').setOrigin(0.5, 0.5).setDepth(d + 0.03);
    // Mastaréu fino acima do cesto, com a bandeira presa na ponta (antes ela boiava ao lado).
    // O topo do mastaréu (e a bandeira) fica abaixo das bolinhas de progresso do HUD.
    const pt = top - 36;
    const pole = s.add.graphics().setDepth(d + 0.025);
    pole.fillStyle(INK, 1).fillRect(x - 4, pt - 4, 8, top - pt + 8);
    pole.fillStyle(0x8a5a2a, 1).fillRect(x - 2, pt - 2, 4, top - pt + 6);
    pole.fillStyle(0xe0b040, 1).fillCircle(x, pt - 4, 4);
    const flag = s.add.image(x + 3, pt, 'ship_flag').setOrigin(0, 0).setDepth(d + 0.03);
    s.tweens.add({ targets: flag, scaleX: 0.85, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** Farol listrado ao fundo, com o facho de luz girando. */
  private drawLighthouse(x: number, base: number): void {
    const s = this.host.scene;
    // Uma única torre do Tiny Swords (a mesma arte do resto do jogo), assentada no chão com
    // sombra, e uma fogueira-farol acesa no terraço de cima, de onde sai o facho.
    const d = DEPTH.terrain - 0.5;
    const FEET = 230 / 256; // base da torre dentro do quadro
    const DECK = 168; // do chão até o piso do terraço, em px do desenho
    const sc = 1.25;
    s.add.ellipse(x, base - 2, 170, 20, 0x10223a, 0.25).setDepth(d);
    s.add.image(x, base + 4, 'bld_red_tower').setOrigin(0.5, FEET).setScale(sc).setDepth(d);
    const fy = base + 4 - DECK * sc;
    const glow = s.add.image(x, fy - 16, 'aura').setTint(0xffd36b).setBlendMode(Phaser.BlendModes.ADD).setScale(1.3).setDepth(d).setAlpha(0.75);
    s.tweens.add({ targets: glow, alpha: 0.4, scale: 1.1, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // Só a chama aparece por cima da mureta do terraço (o cabo fica escondido atrás dela).
    const fire = s.add.sprite(x, fy + 30, 'torch_item', 0).setOrigin(0.5, 0.85).setScale(1.2).setDepth(d - 0.01);
    if (s.anims.exists('torch_flame')) fire.play('torch_flame');
    this.beam = s.add.graphics().setDepth(DEPTH.terrain - 0.45).setBlendMode(Phaser.BlendModes.ADD);
    this.beamAt = [x, fy - 20];
  }
}
