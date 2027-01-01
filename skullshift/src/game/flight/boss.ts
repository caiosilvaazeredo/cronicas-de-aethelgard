import Phaser from 'phaser';
import { DEPTH } from '../../config';
import { stageOf, stagePool } from '../boss';
import { getDifficulty, type Difficulty } from '../progress';
import { settings, sfx } from '../settings';
import { shotKind } from './art';
import { BEE_POOLS, BeeFight, fire, MIN_WARN, rain, shards, warnLine, type BossRig, type Pose } from './beeboss';
import { makeBossArt } from './bossart';
import { semSombra } from './ridersheets';
import type { FlightWorld } from './world';

interface BossDef {
  key: string;
  scale: number;
  /** Raio que os tiros acertam e raio que derruba o jogador (px): não dependem da escala do desenho. */
  hitR: number;
  touchR: number;
  name: string;
  title: string;
  color: number;
  shot: number;
  patterns: number;
  /** Padrões de cada parte da vida (sem isto vale stagePool). O Rei das Abelhas tem os dele em beeboss.ts. */
  pools?: number[][];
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
  imp: { key: 'imp_idle', scale: 3, hitR: 150, touchR: 90, name: 'DIABRETE GIGANTE', title: 'Senhor dos Céus', color: 0xe05a2a, shot: 0xff7a1a, patterns: 4, pools: [[0, 5], [2, 3], [5, 2, 6, 3]] },
  bee: { key: 'king_bee_idle', scale: 2, hitR: 105, touchR: 63, name: 'REI DAS ABELHAS', title: 'Soberano da Colmeia', color: 0xb0306a, shot: 0xffd36b, patterns: 4 },
  bat: { key: 'king_bat_idle', scale: 2.3, hitR: 115, touchR: 69, name: 'REI DOS MORCEGOS', title: 'Senhor da Noite Eterna', color: 0xa01e30, shot: 0xff4a5a, patterns: 5, pools: [[0, 1], [5, 1, 3], [4, 5, 2, 6, 3]] },
};

/** Animação de cada pose, da melhor para a que sempre existe (nome sem o prefixo do chefe). */
const POSES: Record<Pose, string[]> = {
  idle: ['idle'],
  attack: ['attack', 'attack_loop', 'idle'],
  aim: ['aim', 'attack', 'attack_start', 'idle'],
  dive: ['dive', 'attack', 'attack_loop', 'idle'],
  dizzy: ['dizzy', 'idle'],
  hurt: ['hurt', 'idle'],
};

/** Pausa da troca de parte e espera depois que o jogador renasce (ms). */
export const STAGE_PAUSE = 1200;
const REVIVE_PAUSE = 900;
/** Atordoado pelo grito sônico: não ataca e cada tiro vale o dobro (ms). */
export const STUN_MS = 1600;
/** Espaço entre um clarão de acerto e o próximo (ms): menos de 3 por segundo. */
export const FLASH_GAP = 350;

/** Baforada: 10 tiros varrendo 50°, da borda oposta ao jogador até 20° antes da outra. `side` = 1: jogador acima. */
export function breathAngles(side: 1 | -1): number[] {
  return Array.from({ length: 10 }, (_, i) => Math.PI - side * (((35 - (i * 50) / 9) * Math.PI) / 180));
}

/** Eco: anel de 14 com 3 tiros a menos; o vão fica centrado em `gap`. */
export function echoAngles(gap: number): number[] {
  const step = (Math.PI * 2) / 14;
  return Array.from({ length: 11 }, (_, i) => gap + (i + 2) * step);
}

/** Onde o Rei dos Morcegos surge: o canto mais longe do jogador (sempre a mais de 270 px). */
export function revoadaSpot(px: number, py: number, left: number, right: number, top: number, bottom: number): { x: number; y: number } {
  let best = { x: right - 200, y: top + 60, d: -1 };
  for (const x of [right - 200, Math.max(left + 110, right - 620)])
    for (const y of [top + 60, bottom - 20]) {
      const d = Math.hypot(x - px, y - py);
      if (d > best.d) best = { x, y, d };
    }
  return { x: best.x, y: best.y };
}

interface State {
  def: BossDef;
  sprite: Phaser.GameObjects.Sprite;
  hp: number;
  max: number;
  /** Parte da luta em curso (0 a 2). */
  stage: number;
  t: number;
  next: number;
  k: number;
  /** Há um padrão em curso (o próximo só vem depois da brecha dele). */
  busy: boolean;
  /** Até quando nada o fere, e até quando encostar nele não derruba. */
  safe: number;
  ghost: number;
  /** Cor de aviso do padrão, por baixo do clarão do acerto. */
  tint?: number;
  flashAt: number;
  alive: boolean;
  dying: boolean;
}

/** Chefe do fim do voo: o Diabrete Gigante ou o rei do reino inimigo. */
export class FlightBoss implements BossRig {
  private readonly state: State;
  private readonly bee?: BeeFight;
  /** Ficha de geração: o que foi agendado com uma ficha velha não acontece mais. */
  private gen = 0;
  private props = new Set<Phaser.GameObjects.GameObject>();
  private poseNow: Pose = 'idle';
  private readonly shown = { hp: 1 };
  private stunUntil = 0;
  private stars: Phaser.GameObjects.Image[] = [];
  readonly diff: Difficulty = getDifficulty();
  goal: BossRig['goal'];
  move?: (dt: number) => void;

  constructor(
    readonly w: FlightWorld,
    kind: 'imp' | 'bee' | 'bat',
  ) {
    const s = w.scene;
    const def = BOSSES[kind];
    makeBossArt(s);
    const now = s.time.now;
    const sky = kind === 'bee' ? def.key : semSombra(s, def.key);
    const sprite = s.add.sprite(w.right + 200, this.mid, sky).setScale(def.scale).setFlipX(true).setDepth(DEPTH.fighters).play(sky);
    const hp = shmupBossHp(kind === 'imp' ? 'imp' : 'king', w.pact);
    const royal = kind === 'bee';
    this.state = { def, sprite, hp, max: hp, stage: 0, t: 0, next: now + (royal ? 3200 : 2200), k: 0, busy: false, safe: now + (royal ? 2800 : 1200), ghost: now + (royal ? 2800 : 0), flashAt: 0, alive: true, dying: false };
    this.goal = this.rest();
    s.cameras.main.shake(400, 0.006);
    sfx('boss');
    w.bar()?.bossWarning();
    if (royal) {
      this.bee = new BeeFight(this);
      this.royalEntry();
    } else {
      s.time.delayedCall(700, () => this.pose('attack'));
      s.time.delayedCall(1200, () => this.fillBar());
      s.time.delayedCall(1600, () => !this.state.busy && this.pose('idle'));
    }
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
  /** Parte da luta (0 a 2). */
  get stage(): number {
    return this.state.stage;
  }
  get sprite(): Phaser.GameObjects.Sprite {
    return this.state.sprite;
  }
  private get mid(): number {
    return (this.w.top + this.w.bottom) / 2;
  }

  // ---------- o que os padrões usam (BossRig) ----------

  after(ms: number, fn: () => void): void {
    const g = this.gen;
    this.w.scene.time.delayedCall(ms, () => g === this.gen && !this.state.dying && fn());
  }

  pose(p: Pose): void {
    const { sprite, def } = this.state;
    if (!sprite.active) return;
    this.poseNow = p;
    const base = def.key.replace('_idle', '');
    const key = POSES[p].map((k) => `${base}_${k}`).find((k) => this.w.scene.anims.exists(k)) ?? def.key;
    // As que não repetem param no último quadro até a próxima pose.
    sprite.play(this.bee ? key : semSombra(this.w.scene, key), true);
  }

  keep<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.props.add(o);
    return o;
  }

  toss(o: Phaser.GameObjects.GameObject): void {
    this.props.delete(o);
    o.destroy();
  }

  done(breakMs: number): void {
    const b = this.state;
    b.busy = false;
    b.next = this.w.scene.time.now + breakMs;
    this.move = undefined;
    this.tint();
    if (this.poseNow === 'dizzy') return;
    this.pose('idle');
    this.goal = this.rest();
  }

  /** Lugar de descanso: o rei quase para (é a brecha); os outros dois seguem flutuando. */
  private rest(): BossRig['goal'] {
    return this.bee ? { dx: 240, y: this.mid + 25, sway: 14 } : { dx: 200, y: this.mid, sway: 150 };
  }

  private tint(c?: number): void {
    const b = this.state;
    b.tint = c;
    if (c === undefined) b.sprite.clearTint();
    else b.sprite.setTint(c);
  }

  /** Cancela o padrão em curso: avisos, favos, guarda e tudo que estava agendado. */
  private cancel(): void {
    const b = this.state;
    this.gen++;
    this.stunUntil = 0;
    this.stars = [];
    this.bee?.clear();
    for (const o of this.props) o.destroy();
    this.props.clear();
    this.move = undefined;
    b.busy = false;
    b.sprite.setRotation(0).setVisible(true);
    this.tint();
    // Cancelado no meio do Mergulho, já fora da tela: volta pela direita.
    if (b.sprite.x < this.w.left || b.sprite.y > this.w.bottom + 100) b.sprite.setPosition(this.w.right + 180, this.mid);
    this.goal = this.rest();
  }

  /** Os tiros inimigos viram gotinhas (ou faíscas) e somem. */
  private hush(): void {
    const s = this.w.scene;
    let n = 0;
    for (const sh of this.w.shots) {
      if (!sh.enemy || sh.r < 0) continue;
      sh.r = -1;
      if (n++ >= 14) continue;
      const o = s.add.image(sh.obj.x, sh.obj.y, this.bee ? 'fb_drip' : 'hit_spark1').setDepth(DEPTH.projectiles);
      s.tweens.add({ targets: o, y: sh.obj.y + 70, duration: 380, ease: 'Quad.easeIn', onComplete: () => o.destroy() });
    }
  }

  // ---------- entrada ----------

  private fillBar(): void {
    const { def } = this.state;
    const s = this.w.scene;
    this.w.bar()?.showBossBar(def.name, def.title, def.color);
    this.shown.hp = 0;
    this.w.bar()?.setBossHp(0);
    for (let i = 1; i <= 10; i++)
      s.time.delayedCall(i * 60, () => {
        if (this.state.dying) return;
        this.shown.hp = i / 10;
        this.showHp();
      });
  }

  /** A barra mostra a vida, sem passar do ponto a que já encheu na entrada. */
  private showHp(): void {
    this.w.bar()?.setBossHp(Math.min(this.shown.hp, this.state.hp / this.state.max));
  }

  /** Seis operárias formam um hexágono; ele racha e o rei atravessa. */
  private royalEntry(): void {
    const { w } = this;
    const s = w.scene;
    const cy = this.mid + 25;
    this.move = () => {};
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const o = this.keep(s.add.sprite(w.right + 80 + i * 40, w.top + 60 + i * 80, semSombra(s, 'bee_idle'))) as Phaser.GameObjects.Sprite;
      o.setScale(0.7).setFlipX(true).setTint(0xffe0a0).setDepth(DEPTH.fighters - 0.5).play(semSombra(s, 'bee_idle'));
      s.tweens.add({ targets: o, x: w.right - 240 + Math.cos(a) * 150, y: cy + Math.sin(a) * 150, delay: i * 90, duration: 900, ease: 'Cubic.easeOut' });
      s.tweens.add({ targets: o, x: w.right - 240 + Math.cos(a) * 900, y: cy + Math.sin(a) * 700, delay: 1700, duration: 600, ease: 'Quad.easeIn', onComplete: () => this.toss(o) });
    }
    this.after(1700, () => {
      s.cameras.main.shake(400, 0.008);
      sfx('boss', 0.8);
      this.ring(w.right - 240, cy);
      const x0 = w.right + 200;
      let t = 0;
      this.state.sprite.setPosition(x0, cy);
      this.move = (dt) => {
        t += dt * 1000;
        // Passa um pouco do ponto e volta.
        const k = Math.min(1, t / 500) - 1;
        this.state.sprite.x = x0 - 440 * (1 + 2.7 * k ** 3 + 1.7 * k ** 2);
        if (t >= 500) this.move = undefined;
      };
    });
    this.after(2200, () => {
      this.pose('attack');
      this.fillBar();
    });
    this.after(2900, () => this.pose('idle'));
  }

  /** Anel hexagonal do rugido, em três tamanhos (só visual). */
  private ring(x: number, y: number): void {
    const s = this.w.scene;
    const o = s.add.image(x, y, 'fb_hex0').setDepth(DEPTH.fx);
    s.time.delayedCall(130, () => o.active && o.setTexture('fb_hex1'));
    s.time.delayedCall(260, () => o.active && o.setTexture('fb_hex2'));
    s.time.delayedCall(400, () => o.destroy());
  }

  // ---------- dano ----------

  /** Grito sônico: fere e atordoa o chefe, se ele estiver no raio. Devolve se atordoou. */
  blast(x: number, y: number, r: number): boolean {
    const b = this.state;
    if (b.dying) return false;
    this.bee?.blast(x, y, r);
    if (!b.sprite.visible || Math.hypot(b.sprite.x - x, b.sprite.y - y) >= r + b.def.hitR) return false;
    // 5% da barra: um golpe grande de verdade.
    this.damage(Math.ceil(b.max * 0.05));
    // Entrando, trocando de parte ou caindo ele não se atordoa.
    if (b.dying || this.w.scene.time.now < b.safe) return false;
    this.stun();
    return true;
  }

  /** O golpe em curso é cortado e o chefe fica tonto, com estrelas na cabeça: hora de atirar. */
  private stun(): void {
    const b = this.state;
    const s = this.w.scene;
    const sp = b.sprite;
    this.cancel();
    b.busy = true;
    this.stunUntil = s.time.now + STUN_MS;
    // Quem chegou perto para gritar não é derrubado por encostar nele.
    b.ghost = Math.max(b.ghost, this.stunUntil + 300);
    this.pose('dizzy');
    this.tint(0xc4d2ff);
    sfx('clack', 0.6);
    this.w.popText(sp.x, Math.max(this.w.top + 40, sp.y - b.def.hitR - 40), 'ATORDOADO!', '#ffe066');
    for (let i = 0; i < 3; i++) this.stars.push(this.keep(s.add.image(sp.x, sp.y, 'fb_star')));
    let t = 0;
    const [x0, y0] = [sp.x, sp.y];
    this.move = (dt) => {
      t += dt;
      // Perde altura, cambaleia e as estrelas giram na frente e atrás da cabeça.
      const y = Math.min(this.w.bottom - 40, y0 + 34 * Math.min(1, t / 0.35));
      sp.setPosition(x0 + Math.sin(t * 7) * 8, y).setRotation(Math.sin(t * 7) * 0.09);
      this.stars.forEach((o, i) => {
        const a = t * 5 + (i / 3) * Math.PI * 2;
        o.setPosition(Math.round(sp.x + Math.cos(a) * b.def.hitR * 0.6), Math.round(sp.y - b.def.hitR * 0.82 + Math.sin(a) * 16)).setDepth(DEPTH.fighters + (Math.sin(a) > 0 ? 0.3 : -0.1));
      });
    };
    this.after(STUN_MS, () => {
      this.dropStars();
      this.stunUntil = 0;
      sp.setRotation(0);
      this.pose('idle');
      this.done(500);
    });
  }

  private dropStars(): void {
    for (const o of this.stars) this.toss(o);
    this.stars = [];
  }

  /** Todo dano passa por aqui, venha do tiro ou do grito. */
  private damage(n: number): void {
    const b = this.state;
    const s = this.w.scene;
    const now = s.time.now;
    if (b.dying || now < b.safe) return;
    b.hp = Math.max(0, b.hp - n);
    this.showHp();
    if (b.hp <= 0) return this.down();
    if (stageOf(b.hp, b.max) !== b.stage) return this.nextStage();
    if (now < b.flashAt) return;
    b.flashAt = now + FLASH_GAP;
    if (settings().flashes) b.sprite.setTintFill(0xfff2d8);
    else b.sprite.setTint(0xffd0e0);
    s.time.delayedCall(55, () => b.sprite.active && !b.dying && this.tint(b.tint));
  }

  /** Acabou uma parte da barra: rugido, céu limpo e uma pausa antes dos ataques novos. */
  private nextStage(): void {
    const b = this.state;
    const s = this.w.scene;
    const now = s.time.now;
    this.cancel();
    this.hush();
    b.stage = stageOf(b.hp, b.max);
    this.showHp();
    b.k = 0;
    b.safe = b.ghost = b.next = now + STAGE_PAUSE;
    this.pose('hurt');
    this.after(350, () => {
      this.pose('attack');
      this.ring(b.sprite.x, b.sprite.y);
      sfx('boss', 0.8);
    });
    this.after(STAGE_PAUSE - 100, () => this.pose('idle'));
    s.cameras.main.shake(300, 0.006);
    sfx('boss');
  }

  // ---------- quadro a quadro ----------

  update(time: number, dt: number): void {
    const b = this.state;
    const w = this.w;
    if (b.dying) {
      // Trégua: capanga que ainda ia entrar também estoura.
      w.strike(w.playerX, w.playerY, 9999, 999);
      this.move?.(dt);
      return;
    }
    b.t += dt;
    // O jogador caiu: larga o ataque e limpa o céu; recomeça um pouco depois que ele volta.
    if (b.alive !== w.playerAlive) {
      b.alive = w.playerAlive;
      if (time >= b.safe) {
        if (!b.alive) {
          this.cancel();
          this.hush();
          this.pose('idle');
        }
        b.next = time + REVIVE_PAUSE;
      }
    }
    // Vida mexida por fora (testes, capturas) também troca de parte.
    if (b.hp > 0 && stageOf(b.hp, b.max) !== b.stage) this.nextStage();
    if (this.move) this.move(dt);
    else {
      const k = 1 - Math.exp(-(this.bee ? 4 : 2.5) * dt);
      b.sprite.x += (w.right - this.goal.dx - b.sprite.x) * k;
      b.sprite.y += (this.goal.y + Math.sin(b.t * 1.3) * this.goal.sway - b.sprite.y) * k;
    }
    if (!b.busy && time >= b.next && w.playerAlive) this.attack();
    this.bee?.update(time, dt);
    // Tiros do jogador: primeiro no que está no ar, depois no chefe.
    for (const sh of w.shots) {
      if (sh.enemy || sh.r < 0) continue;
      const onBoss = () => b.sprite.visible && Math.hypot(sh.obj.x - b.sprite.x, sh.obj.y - b.sprite.y) < b.def.hitR;
      if (this.bee?.hit(sh)) sh.r = -1;
      else if (onBoss()) {
        sh.r = -1;
        this.damage(time < this.stunUntil ? 2 : 1);
      } else continue;
      w.spark(sh.obj.x, sh.obj.y);
      if (this.dying) return;
    }
    // Encostar no chefe derruba.
    if (time >= b.ghost && b.sprite.visible) w.hits(b.sprite.x, b.sprite.y, b.def.touchR, time);
  }

  private attack(): void {
    const b = this.state;
    b.busy = true;
    if (this.bee) {
      const pool = BEE_POOLS[b.stage];
      this.bee.start(pool[b.k++ % pool.length]);
      return;
    }
    const pool = b.def.pools?.[b.stage] ?? stagePool(b.def.patterns, b.stage);
    this.goal = this.rest();
    // Mantém o ritmo de sempre, mas nunca com menos de 700 ms de brecha.
    const every = (b.stage >= 2 ? 1500 : 2200) * (this.w.hard ? 0.85 : 1);
    const ms = this.pattern(pool[b.k++ % pool.length], b.stage >= 2);
    this.after(ms, () => this.done(Math.max(700, every - ms)));
  }

  /** Padrões do Diabrete e do Rei dos Morcegos. Devolve a duração (ms), com o aviso. */
  private pattern(k: number, angry: boolean): number {
    const { w } = this;
    const sp = this.state.sprite;
    const kind = shotKind(this.state.def.shot);
    const shoot = (a: number, speed: number) => void fire(w, sp.x - 80, sp.y, a, speed, kind);
    const atPlayer = () => Math.atan2(w.playerY - sp.y, w.playerX - (sp.x - 80));
    const aimed = (t0: number) => {
      const n = angry ? 5 : 3;
      for (let i = 0; i < n; i++) this.after(t0 + i * 160, () => shoot(atPlayer(), 480));
      return t0 + (n - 1) * 160;
    };
    // Todo ataque abre com a pose de ataque.
    this.pose('aim');
    switch (k) {
      case 0:
        this.after(MIN_WARN, () => {
          this.pose('attack');
          for (let i = -3; i <= 3; i++) shoot(Math.PI + i * 0.18, 360);
        });
        return MIN_WARN + 300;
      case 1:
        return aimed(MIN_WARN) + 200;
      case 2:
        return this.dash();
      case 3:
        this.after(MIN_WARN, () => w.minions(angry ? 4 : 3, Phaser.Math.Between(w.top + 60, w.bottom - 60)));
        return MIN_WARN + 300;
      case 4: {
        // Só o Rei dos Morcegos: anel sônico em todas as direções (duas voltas com raiva).
        const n = angry ? 2 : 1;
        for (let r = 0; r < n; r++)
          this.after(MIN_WARN + r * 380, () => {
            for (let i = 0; i < 14; i++) shoot((i / 14) * Math.PI * 2 + r * 0.22, 300);
          });
        return MIN_WARN + n * 380;
      }
      case 5:
        return this.state.def === BOSSES.imp ? this.breath() : this.revoada(aimed);
      default:
        return this.state.def === BOSSES.imp ? this.emberRain() : this.echo();
    }
  }

  /** Bote em duas etapas: 450 ms de aviso (faixa, "!", recuo, vermelho) e só então a investida reta. */
  private dash(): number {
    const { w } = this;
    const sp = this.state.sprite;
    this.tint(0xff7c7c);
    w.popText(sp.x, sp.y - 140, '!', '#ff5c5c');
    // O bote também se ouve (aviso para quem não está olhando o chefe).
    sfx('boss', 1.8);
    const line = warnLine(this, sp.x, sp.y, Math.PI);
    this.after(BOSS_DASH_WINDUP * 1000 - 250, () => line.setTexture('fb_line1'));
    this.move = (dt) => void (sp.x += 140 * dt);
    this.after(BOSS_DASH_WINDUP * 1000, () => {
      this.toss(line);
      this.tint();
      this.pose('dive');
      this.move = (dt) => {
        sp.x -= 900 * dt;
        if (sp.x <= w.left + 200) this.move = undefined;
      };
      this.after(900, () => (this.move = undefined));
    });
    return BOSS_DASH_WINDUP * 1000 + 900;
  }

  /** Baforada do Diabrete: varre o céu a partir do lado oposto ao do jogador. */
  private breath(): number {
    const { w } = this;
    const sp = this.state.sprite;
    const side = w.playerY < this.mid ? 1 : -1;
    // Fica do outro lado do céu: a borda do jogador é a saída.
    this.goal = { dx: 200, y: this.mid + side * 100, sway: 0 };
    this.tint(0xffb080);
    sfx('boss', 1.4);
    breathAngles(side).forEach((a, i) =>
      this.after(700 + i * 80, () => {
        if (!i) {
          this.pose('attack');
          this.tint();
        }
        fire(w, sp.x - 80, sp.y, a, 420, 'fireball');
      }),
    );
    return 700 + 10 * 80;
  }

  /** Chuva de brasa: a mesma conta da Chuva de mel, mais lenta e com vão de três colunas. */
  private emberRain(): number {
    this.goal = { dx: 150, y: this.w.top + 125, sway: 10 };
    return rain(this, { waves: 2, warn: 700, every: 1100, speed: 300, gap: 3, kind: 'fireball' });
  }

  /** Revoada: desfaz-se em morceguinhos, os olhos marcam o lugar novo, e ele surge atirando. */
  private revoada(aimed: (t0: number) => number): number {
    const { w } = this;
    const s = w.scene;
    const sp = this.state.sprite;
    this.move = () => {};
    this.after(MIN_WARN, () => {
      const at = revoadaSpot(w.playerX, w.playerY, w.left, w.right, w.top, w.bottom);
      sfx('boss', 1.6);
      sp.setVisible(false);
      for (let i = 0; i < 6; i++) {
        const o = this.keep(s.add.sprite(sp.x, sp.y, semSombra(s, 'bat_idle'))) as Phaser.GameObjects.Sprite;
        const a = (i / 6) * Math.PI * 2;
        o.setScale(0.6).setTint(0xff9a9a).setDepth(DEPTH.fighters).play(semSombra(s, 'bat_idle'));
        s.tweens.add({ targets: o, x: sp.x + Math.cos(a) * 130, y: sp.y + Math.sin(a) * 110, duration: 400, onComplete: () => o.active && s.tweens.add({ targets: o, x: at.x, y: at.y, duration: 650, ease: 'Quad.easeIn' }) });
        this.after(1100, () => this.toss(o));
      }
      this.after(400, () => {
        const eyes = this.keep(s.add.image(at.x, at.y - 10, 'fb_eyes').setDepth(DEPTH.fighters + 0.2));
        this.after(700, () => {
          this.toss(eyes);
          sp.setPosition(at.x, at.y).setVisible(true);
          this.pose('attack');
          w.pop(at.x, at.y);
        });
      });
    });
    return aimed(MIN_WARN + 400 + 700 + MIN_WARN) + 200;
  }

  /** Eco: dois anéis com um vão perto do jogador; no segundo o vão muda 25°. */
  private echo(): number {
    const { w } = this;
    const sp = this.state.sprite;
    // Um lado de cada vez (e a luta se repete igual).
    const side = this.state.k % 2 ? 1 : -1;
    let gap = 0;
    this.tint(0xffa0a8);
    for (let r = 0; r < 2; r++)
      this.after(700 + r * 600, () => {
        if (!r) gap = Math.atan2(w.playerY - sp.y, w.playerX - sp.x) + side * 0.22;
        this.pose('attack');
        this.tint();
        for (const a of echoAngles(gap - r * side * 0.44)) fire(w, sp.x, sp.y, a, 260, 'bloodorb');
      });
    return 700 + 600 + 300;
  }

  // ---------- derrota ----------

  /** Derrota: trégua, estouros pelo corpo, um clarão, e o chefe cai girando do céu. */
  private down(): void {
    const b = this.state;
    const { w } = this;
    const s = w.scene;
    const sp = b.sprite;
    this.cancel();
    this.hush();
    b.dying = true;
    w.bar()?.setBossHp(0);
    this.pose('hurt');
    s.cameras.main.shake(160, 0.012);
    sfx('boss', 0.7);
    for (let i = 0; i < 10; i++)
      s.time.delayedCall(260 + i * 100, () => {
        // A cor troca a cada 400 ms: bem abaixo de 3 clarões por segundo.
        if (i % 4 === 0) sp.setTintFill(0xfff2d8);
        else if (i % 4 === 1) sp.clearTint();
        const x = sp.x + Phaser.Math.Between(-90, 90);
        const y = sp.y + Phaser.Math.Between(-90, 90);
        w.pop(x, y);
        if (this.bee && i % 2) shards(w, x, y, 5);
      });
    s.time.delayedCall(1300, () => {
      sp.clearTint();
      if (settings().flashes) s.cameras.main.flash(300, 255, 255, 255);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const o = s.add.image(sp.x, sp.y, 'orb').setDepth(DEPTH.fx + 2);
        s.tweens.add({ targets: o, x: sp.x + Math.cos(a) * 600, y: sp.y + Math.sin(a) * 600, alpha: 0, duration: 1200, onComplete: () => o.destroy() });
      }
    });
    s.time.delayedCall(1400, () => {
      const x0 = sp.x;
      const y0 = sp.y;
      let t = 0;
      let drop = 0;
      sfx('death', 0.6);
      this.move = (dt) => {
        t += dt;
        const k = Math.min(1, t / 0.9);
        // Um soluço para cima e a queda, girando.
        sp.setPosition(x0 - 60 * k, y0 - 160 * k + (980 - y0 + 160) * k * k).setAngle(200 * k);
        drop += dt;
        if (drop > 0.08 && k < 1) {
          drop = 0;
          const o = s.add.image(sp.x, sp.y - 40, this.bee ? 'fb_drip' : 'hit_spark0').setDepth(DEPTH.fighters - 0.1);
          s.tweens.add({ targets: o, y: o.y + 90, duration: 700, onComplete: () => o.destroy() });
        }
      };
    });
    s.time.delayedCall(2350, () => {
      this.move = undefined;
      s.cameras.main.shake(260, 0.01);
      sfx('boom', 0.7);
      sp.destroy();
    });
    s.time.delayedCall(2400, () => {
      w.bar()?.hideBossBar();
      w.bossDefeated();
    });
  }
}
