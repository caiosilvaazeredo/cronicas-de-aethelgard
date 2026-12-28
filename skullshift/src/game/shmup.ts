import Phaser from 'phaser';
import { playFx } from './fx';
import { stageOf, stagePool } from './boss';
import { DEPTH, FONT } from '../config';
import type { Intent } from './controls';
import { settings, sfx } from './settings';
import { Px } from '../ui/pixelart';
import { noTr, tr } from '../i18n';
import type { BossBar } from './boss';

/** O que a cena do jogo oferece à fase de voo. */
export interface ShmupHost {
  scene: Phaser.Scene;
  /** Comprimento da fase (px do mundo). */
  width: number;
  intent(): Intent;
  /** Metade da largura visível (em pé a câmera mostra menos). */
  halfView(): number;
  /** Faixa vertical jogável (topo e base). */
  top: number;
  bottom: number;
  color: number;
  /** Conta a morte; true = acabaram as vidas (a fase recomeça sozinha). */
  died(): boolean;
  win(): void;
  popText(x: number, y: number, text: string, color: string): void;
  /** Chefe no fim: o Diabrete Gigante ou o rei inimigo (depende do acordo). */
  boss?: 'imp' | 'king';
  /**
   * Acordo dos Príncipes: quem a caveira monta.
   * 'bat' = Príncipe dos Morcegos (forte: tiro triplo, grito sônico, escudo) contra o reino das abelhas.
   * 'bee' = Príncipe das Abelhas (só o tiro simples) contra o reino dos morcegos, mais forte e numeroso.
   */
  pact: 'bat' | 'bee';
  bar?: () => BossBar | undefined;
  /** Roteiro das ondas (cada fase de voo tem o seu) e densidade (1 = normal). */
  seed?: string;
  density?: number;
  /** Céu de Brasa: a tropa é a da brasa (abelhas de brasa e diabretes), não a do Reino das Asas. */
  ember?: boolean;
}

/** Onda sônica (morcego) e ferrão (abelha), em pixel art. */
export function makeFlightArt(scene: Phaser.Scene): void {
  if (scene.textures.exists('sonic_wave')) return;
  const ink = 0x1d1a2b;
  const w = new Px(9, 22);
  for (let y = 0; y < 22; y++) {
    const x = Math.round(1 + 5 * Math.sin((Math.PI * y) / 21));
    w.set(x, y, 0xbfe9ff);
    w.set(x + 1, y, 0xffffff);
    if (y > 3 && y < 18) w.set(x - 1, y, 0x7fb8ff);
  }
  w.outline(ink);
  w.toTexture(scene, 'sonic_wave', 2);
  const st = new Px(14, 5);
  st.rect(0, 1, 9, 3, 0xffe066);
  st.rect(2, 1, 2, 3, 0x2a2a3a);
  st.rect(9, 2, 5, 1, 0xe8f0f8);
  st.rect(9, 1, 3, 3, 0xd8e0e8);
  st.outline(ink);
  st.toTexture(scene, 'stinger', 2);
  // Tiros inimigos em pixel art, 2 quadros cada (a cauda tremula), no lugar da faísca genérica.
  // Todos com miolo claro (0xfff2a0) e halo escuro de 2 px (contorno duplo 0x1d1a2b): no céu de
  // brasa e no noturno a cor do tiro some no fundo, o halo e o miolo é que garantem a leitura.
  // `o` = margem de 2 px para o halo não ser cortado na borda da textura.
  const o = 2;
  const halo = (p: Px) => {
    p.outline(ink);
    p.outline(ink, true);
  };
  for (let f = 0; f < 2; f++) {
    // Bola de fogo: cometa com a cabeça à direita (gira na direção do voo).
    const fb = new Px(16 + o * 2, 10 + o * 2);
    const tail = f ? [3, 4, 3, 2, 2, 1] : [4, 3, 4, 3, 1, 2];
    tail.forEach((h, i) => fb.rect(o + i, o + 5 - h / 2, 1, h, i < 3 ? 0xc0301a : 0xff5a1a));
    fb.disc(o + 10, o + 5, 4, 0xff5a1a);
    fb.disc(o + 11, o + 5, 3, 0xffa030);
    fb.disc(o + 11, o + 5, 2, 0xfff2a0);
    fb.set(o + 12, o + 4, 0xffffff);
    fb.set(o + (f ? 7 : 6), o + (f ? 2 : 7), 0xffa030);
    halo(fb);
    fb.toTexture(scene, `fireball${f}`, 3);
    // Bola de mel: gota âmbar com fio de mel escorrendo atrás (cabeça à direita, gira no voo).
    const hb = new Px(16 + o * 2, 10 + o * 2);
    const thread = f ? [1, 2, 1, 2, 2, 3] : [2, 1, 2, 1, 3, 2];
    thread.forEach((h, i) => hb.rect(o + i, o + 5 - Math.floor(h / 2) + (i % 2 ? f : 1 - f), 1, h, i < 3 ? 0xc06a08 : 0xe08a10));
    hb.disc(o + 10, o + 5, 4, 0xc06a08);
    hb.disc(o + 10, o + 5, 3, 0xffb428);
    hb.disc(o + 11, o + 5, 2, 0xfff2a0);
    hb.set(o + 12, o + 4, 0xffffff);
    hb.set(o + 8, o + 8, 0xe08a10);
    hb.set(o + (f ? 6 : 7), o + 9, 0xe08a10);
    halo(hb);
    hb.toTexture(scene, `honey${f}`, 3);
    // Orbe de sangue do morcego: esfera rubra com anel pulsando.
    const ob = new Px(11 + o * 2, 11 + o * 2);
    ob.disc(o + 5, o + 5, f ? 5 : 4, 0x7a1020);
    ob.disc(o + 5, o + 5, 3, 0xff4a5a);
    ob.disc(o + 5, o + 5, 2, 0xfff2a0);
    ob.set(o + 4, o + 4, 0xffffff);
    halo(ob);
    ob.toTexture(scene, `bloodorb${f}`, 3);
    // Céu de brasa: tiro frio (violeta com núcleo branco), para não sumir no laranja do céu.
    const cb = new Px(16 + o * 2, 10 + o * 2);
    const trail = f ? [2, 3, 2, 3, 2, 1] : [3, 2, 3, 2, 1, 2];
    trail.forEach((h, i) => cb.rect(o + i, o + 5 - Math.floor(h / 2), 1, h, i < 3 ? 0x6a3ac0 : 0x8a5ae0));
    cb.disc(o + 10, o + 5, 4, 0x8a5ae0);
    cb.disc(o + 10, o + 5, 3, 0xb07aff);
    cb.disc(o + 11, o + 5, 2, 0xffffff);
    cb.set(o + (f ? 7 : 6), o + (f ? 2 : 8), 0xb07aff);
    halo(cb);
    cb.toTexture(scene, `coldbolt${f}`, 3);
  }
}

/** Aro em pixel (raio lógico `r`): borda dupla clara/escura, brilho em cima à esquerda, contorno, miolo vazio. */
function ringPx(r: number): Px {
  const n = 2 * (r + 2) + 1;
  const p = new Px(n, n);
  const c = r + 2;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const d = Math.hypot(x - c, y - c);
      if (d > r + 0.5 || d <= r - 1.5) continue;
      const outer = d > r - 0.5;
      // Quarto de cima à esquerda: a borda de fora vira o brilho.
      const lit = x < c - r * 0.35 && y < c - r * 0.35;
      p.set(x, y, outer ? (lit ? 0xffffff : 0xbfe9ff) : 0x7fb8ff);
    }
  p.outline(0x1d1a2b);
  return p;
}

/** Escudo do morcego, gomos do medidor do grito e os 3 quadros do anel do grito (pixel 3×). */
function makeMountFx(scene: Phaser.Scene): void {
  if (scene.textures.exists('bat_shield')) return;
  const ink = 0x1d1a2b;
  const sh = ringPx(23);
  // Reflexo curto dentro da bolha, em cima à esquerda.
  const c = 25;
  for (const [x, y] of [[-15, -9], [-15, -10], [-14, -11], [-13, -12], [-12, -13], [-11, -14], [-10, -14]]) sh.set(c + x, c + y, 0xbfe9ff);
  sh.set(c - 13, c - 11, 0xffffff);
  sh.toTexture(scene, 'bat_shield', 3);
  const pip = (key: string, base: number, light: number) => {
    const p = new Px(6, 6);
    p.rect(1, 1, 4, 4, base);
    if (light !== base) {
      p.rect(1, 1, 3, 1, light);
      p.set(1, 2, light);
    }
    p.outline(ink);
    p.toTexture(scene, key, 3);
  };
  pip('scr_pip_on', 0xffe066, 0xfff7dc);
  pip('scr_pip_off', 0x10223a, 0x10223a);
  [16, 60, 124].forEach((r, i) => ringPx(r).toTexture(scene, `scr_ring${i}`, 3));
}

type ShotKind = 'fireball' | 'honey' | 'bloodorb' | 'coldbolt';

/** Qual arte de tiro cada cor de inimigo usa. */
function shotKind(color: number): ShotKind {
  if (color === 0xffd36b) return 'honey';
  if (color === 0xff4a5a || color === 0xff6a7a) return 'bloodorb';
  return 'fireball';
}

/** Poderes de cada montaria. */
const MOUNT = {
  bat: { key: 'prince_bat_idle', scale: 1.2, speed: 390, rate: 190, spread: true, screech: true, shield: true },
  bee: { key: 'prince_bee_idle', scale: 1.15, speed: 300, rate: 260, spread: false, screech: false, shield: false },
} as const;

const SCREECH_MS = 6000;
const SHIELD_MS = 12000;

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

interface Foe {
  sprite: Phaser.GameObjects.Sprite;
  kind: 'bat' | 'bee' | 'imp';
  hp: number;
  t: number;
  baseY: number;
  vx: number;
  shootAt: number;
  r: number;
}

interface Shot {
  obj: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
  /** Arte animada (2 quadros) dos tiros inimigos. */
  anim?: string;
  vx: number;
  vy: number;
  r: number;
  enemy: boolean;
}

const SCROLL = 150;

/**
 * Fase de voo (tiro com rolagem automática): a caveira monta o príncipe escolhido no acordo.
 * A tela anda sozinha; dá para voar em todas as direções e atirar ossos para a frente.
 * Ondas de morcegos, abelhas atiradoras e diabretes em zigue-zague. Um toque derruba.
 */
export class ShmupSystem {
  camX: number;
  private x: number;
  private y: number;
  private rider: Phaser.GameObjects.Container;
  private bat: Phaser.GameObjects.Sprite;
  private foes: Foe[] = [];
  private shots: Shot[] = [];
  private waves: Array<{ at: number; spawn: () => void }> = [];
  private nextShot = 0;
  private alive = true;
  private invulnUntil = 0;
  private done = false;
  private readonly mount: (typeof MOUNT)['bat' | 'bee'];
  /** Reino inimigo: o contrário da montaria. */
  private readonly enemy: 'bat' | 'bee';
  /** Com a abelha (acordo recusado) os inimigos são mais fortes e vêm em maior número. */
  private readonly hard: boolean;
  private screechReady = 0;
  private screechWasReady = true;
  private prevSpecial = true;
  private shieldUp = false;
  private shieldAt = 0;
  private shield?: Phaser.GameObjects.Image;
  /** 12 gomos do medidor do grito, em volta do morcego. */
  private pips: Phaser.GameObjects.Image[] = [];
  /** Último som de tiro inimigo (para não empilhar). */
  private shotSfxAt = 0;

  constructor(private host: ShmupHost) {
    const s = host.scene;
    this.mount = MOUNT[host.pact];
    this.enemy = host.pact === 'bat' ? 'bee' : 'bat';
    this.hard = host.pact === 'bee';
    this.camX = host.halfView();
    this.x = this.camX - host.halfView() + 220;
    this.y = (host.top + host.bottom) / 2;
    this.bat = s.add.sprite(0, 0, this.mount.key).setScale(this.mount.scale).play(this.mount.key);
    const skull = s.add.sprite(-4, -58, 'skull_idle').setScale(0.62).play('skull_idle');
    const aura = s.add.image(0, -30, 'aura').setTint(host.color).setScale(0.9, 0.8).setAlpha(0.5);
    const parts: Phaser.GameObjects.GameObject[] = [aura, this.bat, skull];
    makeMountFx(s);
    if (this.mount.shield) {
      this.shield = s.add.image(0, -20, 'bat_shield');
      this.shieldUp = true;
      parts.unshift(this.shield);
    }
    if (this.mount.screech) {
      for (let i = 0; i < 12; i++) {
        const a = -Math.PI / 2 + (i / 12) * Math.PI * 2;
        this.pips.push(s.add.image(Math.round(Math.cos(a) * 86), Math.round(-20 + Math.sin(a) * 86), 'scr_pip_off'));
      }
      parts.push(...this.pips);
    }
    this.rider = s.add.container(this.x, this.y, parts).setDepth(DEPTH.fighters + 1);
    // Um respiro no começo: pisca invencível enquanto as primeiras ondas entram na tela.
    this.invulnUntil = s.time.now + 2000;
    this.planWaves();
  }

  /** Roteiro das ondas ao longo da fase (fica mais apertado no fim). */
  private planWaves(): void {
    const rng = new Phaser.Math.RandomDataGenerator([this.host.seed ?? 'skullshift-night-flight']);
    const dens = this.host.density ?? 1;
    const end = this.host.width - 900;
    // A primeira onda só entra depois da dica (≈5 s de rolagem): antes ela já nascia na tela.
    let at = 1280 + SCROLL * 5.5;
    let k = 0;
    while (at < end) {
      const level = at / end;
      const kind = k % 5;
      const y0 = rng.between(this.host.top + 80, this.host.bottom - 80);
      const more = this.hard ? 2 : 0;
      if (kind === 0) this.waves.push({ at, spawn: () => this.line('bat', 3 + more + Math.round(level * 2), y0) });
      else if (kind === 1) this.waves.push({ at, spawn: () => (this.vee(y0), this.hard && this.line('imp', 2, y0 > 300 ? y0 - 160 : y0 + 160)) });
      else if (kind === 2) this.waves.push({ at, spawn: () => (this.pair('bee'), this.hard && this.spawn('bee', this.right + 60, (this.host.top + this.host.bottom) / 2, 600)) });
      else if (kind === 3) this.waves.push({ at, spawn: () => this.line('imp', 2 + more + Math.round(level * 2), y0) });
      else this.waves.push({ at, spawn: () => (this.pair('bee'), this.line('bat', 3 + more, y0)) });
      at += ((rng.between(380, 520) - level * 120) * (this.hard ? 0.72 : 1)) / dens;
      k++;
    }
  }

  private spawn(kind: Foe['kind'], x: number, y: number, delay = 0): void {
    const s = this.host.scene;
    s.time.delayedCall(delay, () => {
      if (this.done) return;
      // 'bat' = voador em onda, 'bee' = atirador que para na borda, 'imp' = zigue-zague.
      // Voadores e atiradores são do reino inimigo (morcegos ou abelhas, conforme o acordo).
      const ember = this.host.ember && this.enemy === 'bee' ? 'bee_ember_idle' : '';
      const key = kind === 'imp' ? 'imp_idle' : ember && s.textures.exists(ember) && s.anims.exists(ember) ? ember : `${this.enemy}_idle`;
      const scale = kind === 'bee' ? 0.95 : kind === 'bat' ? 0.8 : 0.75;
      const sprite = s.add.sprite(x, y, key).setScale(scale).setFlipX(true).setDepth(DEPTH.fighters).play(key);
      if (kind === 'bee' && key !== 'bee_ember_idle') sprite.setTint(this.enemy === 'bee' ? 0xffe0a0 : 0xffb0b0);
      const hp = (kind === 'bee' ? 3 : 1) + (this.hard ? 1 : 0);
      this.foes.push({ sprite, kind, hp, t: 0, baseY: y, vx: kind === 'bee' ? -SCROLL * 0.2 : kind === 'imp' ? -260 : -200, shootAt: s.time.now + 900, r: kind === 'bee' ? 40 : 28 });
    });
  }

  /** Onde está a montaria com o cavaleiro (para o balão das falas do voo, R4-07). */
  riderPos(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }

  private get right(): number {
    return this.camX + this.host.halfView();
  }
  private get left(): number {
    return this.camX - this.host.halfView();
  }

  private line(kind: Foe['kind'], n: number, y: number): void {
    for (let i = 0; i < n; i++) this.spawn(kind, this.right + 60, y, i * 280);
  }
  private vee(y: number): void {
    for (let i = 0; i < 5; i++) this.spawn('bat', this.right + 60 + Math.abs(i - 2) * 60, y + (i - 2) * 60);
  }
  private pair(kind: Foe['kind']): void {
    const t = this.host.top + 90;
    const b = this.host.bottom - 90;
    this.spawn(kind, this.right + 60, t);
    this.spawn(kind, this.right + 60, b, 300);
  }

  update(time: number, dt: number): void {
    const s = this.host.scene;
    // Rolagem automática até o fim.
    const maxCam = this.host.width - this.host.halfView();
    if (!this.done) this.camX = Math.min(maxCam, this.camX + SCROLL * dt);
    while (this.waves.length && this.waves[0].at <= this.right) this.waves.shift()!.spawn();

    // Jogador.
    if (this.alive) {
      const it = this.host.intent();
      const up = !!it.up || it.jumpHeld || it.jump;
      const dy = (it.crouch ? 1 : 0) - (up ? 1 : 0);
      this.x += it.move * this.mount.speed * dt + SCROLL * dt * (this.done ? 0 : 1);
      this.y += dy * this.mount.speed * dt;
      this.x = Phaser.Math.Clamp(this.x, this.left + 60, this.right - 80);
      this.y = Phaser.Math.Clamp(this.y, this.host.top + 40, this.host.bottom - 20);
      this.bat.setAngle(Phaser.Math.Linear(this.bat.angle, dy * 12 + it.move * 6, 0.2));
      // Tiro enquanto segura ATACAR; com "Tiro automático" (aba AJUDA) atira sozinho.
      // O voo só existe no modo história: Versus e online nunca passam por aqui.
      if ((it.attack || it.attackHeld || settings().autoFire) && time >= this.nextShot) {
        this.nextShot = time + this.mount.rate;
        this.fire();
      }
      // Grito sônico do Príncipe dos Morcegos (PEGAR / DEFENDER / botão GRITO).
      const special = it.pick || it.guard;
      if (this.mount.screech && special && !this.prevSpecial && time >= this.screechReady) this.screech(time);
      this.prevSpecial = special;
      this.drawPowers(time);
      this.rider.setPosition(this.x, this.y + Math.sin(time / 160) * 4);
      this.rider.setAlpha(time < this.invulnUntil && Math.floor(time / 80) % 2 ? 0.35 : 1);
    }

    // Inimigos.
    for (const f of this.foes) {
      f.t += dt;
      if (f.kind === 'bat') {
        f.sprite.x += f.vx * dt;
        f.sprite.y = f.baseY + Math.sin(f.t * 3) * 70;
      } else if (f.kind === 'imp') {
        f.sprite.x += f.vx * dt;
        // Zigue-zague (onda triangular).
        f.sprite.y = f.baseY + 60 * (2 * Math.abs(((f.t * 1.2) % 2) - 1) - 1);
      } else {
        // Abelha: entra e para perto da borda, atirando no jogador.
        // Para em right − 360: a lua fica em x de tela W − 220 com halo de raio 90; right − 260 ainda cobria o disco.
        const stop = this.right - 360;
        if (f.sprite.x > stop) f.sprite.x -= 220 * dt;
        else f.sprite.x += SCROLL * dt;
        f.sprite.y = f.baseY + Math.sin(f.t * 2) * 30;
        if (time >= f.shootAt && this.alive) {
          f.shootAt = time + (this.hard ? 950 : 1300);
          const a = Phaser.Math.Angle.Between(f.sprite.x, f.sprite.y, this.x, this.y);
          for (const da of this.hard ? [-0.22, 0, 0.22] : [0]) {
            this.enemyShot(f.sprite.x - 30, f.sprite.y, a + da, 360, shotKind(this.enemy === 'bee' ? 0xffd36b : 0xff6a7a));
          }
        }
      }
      if (f.sprite.x < this.left - 120) f.hp = -1;
    }

    // Tiros.
    const frame = Math.floor(time / 90) % 2;
    for (const sh of this.shots) {
      sh.obj.x += sh.vx * dt;
      sh.obj.y += sh.vy * dt;
      if (sh.anim) sh.obj.setTexture(`${sh.anim}${frame}`);
      if (sh.obj.x > this.right + 80 || sh.obj.x < this.left - 80 || sh.obj.y < -100 || sh.obj.y > 900) sh.r = -1;
      if (sh.r < 0) continue;
      if (!sh.enemy) {
        for (const f of this.foes) {
          if (f.hp <= 0) continue;
          if (Phaser.Math.Distance.Between(sh.obj.x, sh.obj.y, f.sprite.x, f.sprite.y) < f.r + sh.r) {
            f.hp--;
            sh.r = -1;
            f.sprite.setTintFill(0xffffff);
            s.time.delayedCall(70, () => f.sprite.active && f.sprite.clearTint());
            if (f.hp <= 0) this.pop(f.sprite.x, f.sprite.y);
            break;
          }
        }
      } else if (this.hits(sh.obj.x, sh.obj.y, sh.r, time)) sh.r = -1;
    }
    for (const f of this.foes) if (f.hp > 0 && this.hits(f.sprite.x, f.sprite.y, f.r - 6, time)) f.hp = 0, this.pop(f.sprite.x, f.sprite.y);

    this.foes = this.foes.filter((f) => {
      if (f.hp > 0) return true;
      f.sprite.destroy();
      return false;
    });
    this.shots = this.shots.filter((sh) => {
      if (sh.r >= 0) return true;
      sh.obj.destroy();
      return false;
    });

    // Chefe: no fim da rolagem, o Diabrete Gigante entra.
    if (this.host.boss && !this.bossSpawned && this.camX >= maxCam && this.waves.length === 0 && this.foes.length === 0) this.spawnBoss();
    if (this.boss) this.updateBoss(time, dt);

    // Fim da fase: a rolagem chegou ao fim e o céu ficou limpo.
    if (!this.done && !this.host.boss && this.camX >= maxCam && this.waves.length === 0 && this.foes.length === 0 && this.alive) {
      this.done = true;
      this.host.popText(this.x, this.y - 90, 'CÉU LIMPO!', '#9dffb0');
      s.time.delayedCall(900, () => this.host.win());
    }
  }

  // ---------- chefe: Diabrete Gigante ----------

  private bossSpawned = false;
  private boss?: { def: BossDef; sprite: Phaser.GameObjects.Sprite; crown?: Phaser.GameObjects.Image; hp: number; max: number; t: number; next: number; k: number; dashing: number; windup: number; hurt: number; dying: boolean };

  private spawnBoss(): void {
    const s = this.host.scene;
    this.bossSpawned = true;
    // O rei é o do reino inimigo: com o morcego, o Rei das Abelhas; com a abelha, o Rei dos Morcegos.
    const def = BOSSES[this.host.boss === 'king' ? this.enemy : 'imp'];
    const sprite = s.add.sprite(this.right + 200, (this.host.top + this.host.bottom) / 2, def.key).setScale(def.scale).setFlipX(true).setDepth(DEPTH.fighters).play(def.key);
    const crown = def.crown ? s.add.image(sprite.x, sprite.y, 'queen_crown').setAlpha(0).setScale(1.3).setDepth(DEPTH.fighters + 0.1) : undefined;
    const hp = shmupBossHp(def === BOSSES.imp ? 'imp' : 'king', this.host.pact);
    this.boss = { def, sprite, crown, hp, max: hp, t: 0, next: s.time.now + 2200, k: 0, dashing: 0, windup: 0, hurt: 0, dying: false };
    s.cameras.main.shake(400, 0.006);
    sfx('boss');
    this.host.bar?.()?.bossWarning();
    s.time.delayedCall(1200, () => {
      this.host.bar?.()?.showBossBar(def.name, def.title, def.color);
      this.host.bar?.()?.setBossHp(1);
    });
  }

  private updateBoss(time: number, dt: number): void {
    const b = this.boss!;
    const s = this.host.scene;
    if (b.dying) return;
    b.t += dt;
    const homeX = this.right - 200;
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
      if (b.dashing <= 0) b.sprite.x = Math.max(b.sprite.x, this.left + 200);
    } else b.sprite.x = Phaser.Math.Linear(b.sprite.x, homeX, 0.04);
    b.sprite.y = (this.host.top + this.host.bottom) / 2 + Math.sin(b.t * 1.3) * 150;
    b.sprite.setAlpha(time < b.hurt ? 0.6 : 1);
    b.crown?.setPosition(b.sprite.x - 8, b.sprite.y - 30 * b.def.scale);
    // Padrões por parte da vida (barra em 3): parte I e II têm ataques próprios; na III, todos e
    // mais rápidos.
    if (time >= b.next && b.dashing <= 0 && b.windup <= 0 && this.alive) {
      const stage = stageOf(b.hp, b.max);
      const angry = stage >= 2;
      b.next = time + (angry ? 1500 : 2200) * (this.hard ? 0.85 : 1);
      const pool = stagePool(b.def.patterns, stage);
      const k = pool[b.k++ % pool.length];
      const shoot = (a: number, speed: number) => {
        this.enemyShot(b.sprite.x - 80, b.sprite.y, a, speed, shotKind(b.def.shot));
      };
      if (k === 0) for (let i = -3; i <= 3; i++) shoot(Math.PI + i * 0.18, 360);
      else if (k === 1) {
        for (let i = 0; i < (angry ? 5 : 3); i++)
          s.time.delayedCall(i * 160, () => {
            if (!this.boss || this.boss.dying) return;
            shoot(Phaser.Math.Angle.Between(b.sprite.x, b.sprite.y, this.x, this.y), 480);
          });
      } else if (k === 2) {
        // Bote em duas etapas: 450 ms de aviso ("!", recuo, piscar) e só então a investida.
        b.windup = BOSS_DASH_WINDUP;
        this.host.popText(b.sprite.x, b.sprite.y - 140, '!', '#ff5c5c');
        // O bote também se ouve (aviso para quem não está olhando o chefe).
        sfx('boss', 1.8);
      } else if (k === 3) {
        const y = Phaser.Math.Between(this.host.top + 60, this.host.bottom - 60);
        this.line('bat', angry ? 4 : 3, y);
      } else {
        // Só o Rei dos Morcegos: anel sônico em todas as direções (duas voltas com raiva).
        for (let r = 0; r < (angry ? 2 : 1); r++)
          s.time.delayedCall(r * 380, () => {
            if (!this.boss || this.boss.dying) return;
            for (let i = 0; i < 14; i++) shoot((i / 14) * Math.PI * 2 + r * 0.22, 300);
          });
      }
    }
    // Tiros do jogador acertam o chefe.
    for (const sh of this.shots) {
      if (sh.enemy || sh.r < 0) continue;
      if (Phaser.Math.Distance.Between(sh.obj.x, sh.obj.y, b.sprite.x, b.sprite.y) < 50 * b.def.scale) {
        sh.r = -1;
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
        this.host.bar?.()?.setBossHp(b.hp / b.max);
        if (b.hp <= 0) return this.bossDown();
      }
    }
    // Encostar no chefe derruba.
    this.hits(b.sprite.x, b.sprite.y, 30 * b.def.scale, time);
  }

  /** Derrota em cadeia: explosões pelo corpo, clarão e orbes em estrela. */
  private bossDown(): void {
    const b = this.boss!;
    const s = this.host.scene;
    b.dying = true;
    for (const sh of this.shots) if (sh.enemy) sh.r = -1;
    this.host.bar?.()?.setBossHp(0);
    for (let i = 0; i < 14; i++) {
      s.time.delayedCall(i * 100, () => {
        b.sprite.setTintFill(i % 2 ? 0xffffff : 0xff7a1a);
        this.pop(b.sprite.x + Phaser.Math.Between(-90, 90), b.sprite.y + Phaser.Math.Between(-90, 90));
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
      this.host.bar?.()?.hideBossBar();
      this.done = true;
      s.time.delayedCall(1700, () => this.host.win());
    });
  }

  /** Tiro inimigo com arte própria. O raio de acerto é o miolo visível do desenho (justo). */
  private enemyShot(x: number, y: number, a: number, speed: number, kind: ShotKind): void {
    const s = this.host.scene;
    makeFlightArt(s);
    // Céu de brasa: todo tiro inimigo vira o tiro frio (o quente some no laranja).
    if (this.host.ember) kind = 'coldbolt';
    // Som curto do disparo, no máximo um a cada 120 ms (o anel do chefe solta 14 de uma vez).
    if (s.time.now - this.shotSfxAt > 120) {
      this.shotSfxAt = s.time.now;
      sfx('select', 0.55);
    }
    const o = s.add.image(x, y, `${kind}0`).setDepth(DEPTH.projectiles);
    if (kind !== 'bloodorb') o.setRotation(a);
    else s.tweens.add({ targets: o, angle: { from: -12, to: 12 }, duration: 260, yoyo: true, repeat: -1 });
    this.shots.push({ obj: o, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: kind === 'fireball' || kind === 'coldbolt' ? 10 : 9, enemy: true, anim: kind });
  }

  private fire(): void {
    const s = this.host.scene;
    makeFlightArt(s);
    // A montaria ataca de verdade: o morcego abre a boca e solta ondas sônicas (três em leque);
    // a abelha dobra o ferrão para a frente e dispara um ferrão.
    const atk = this.mount.key.replace('_idle', '_attack');
    if (this.bat.anims.currentAnim?.key !== atk) {
      this.bat.play(atk);
      this.bat.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.bat.play(this.mount.key));
    }
    const k = this.mount.scale;
    if (this.mount.spread) {
      const mx = this.x + 42 * k;
      const my = this.y - 12 * k;
      for (const vy of [-140, 0, 140]) {
        const o = s.add.image(mx, my, 'sonic_wave').setScale(0.6).setDepth(DEPTH.projectiles).setAngle(Math.atan2(vy, 900) * (180 / Math.PI));
        s.tweens.add({ targets: o, scale: 1.3, duration: 500 });
        this.shots.push({ obj: o, vx: 900, vy, r: 16, enemy: false });
      }
    } else {
      const o = s.add.image(this.x + 26 * k, this.y + 30 * k, 'stinger').setDepth(DEPTH.projectiles);
      this.shots.push({ obj: o, vx: 820, vy: -20, r: 12, enemy: false });
    }
  }

  /** Grito sônico: anel que apaga os tiros inimigos por perto e machuca quem estiver nele. */
  private screech(time: number): void {
    const s = this.host.scene;
    this.screechReady = time + SCREECH_MS;
    this.screechWasReady = false;
    sfx('boss');
    s.cameras.main.shake(180, 0.006);
    const R = 380;
    for (let k = 0; k < 3; k++) {
      // 3 quadros pré-desenhados (aro pequeno, médio, grande), em degraus de alpha.
      const ring = s.add.image(this.x, this.y - 20, 'scr_ring0').setDepth(DEPTH.fx + 1).setVisible(false);
      const st = { t: 0 };
      s.tweens.add({
        targets: st,
        t: 1,
        delay: k * 90,
        duration: 520,
        onStart: () => ring.setVisible(true),
        onUpdate: () => {
          const f = Math.min(2, Math.floor(st.t * 3));
          ring.setTexture(`scr_ring${f}`).setAlpha([1, 0.75, 0.45][f]).setPosition(Math.round(this.x), Math.round(this.y - 20));
        },
        onComplete: () => ring.destroy(),
      });
    }
    for (const sh of this.shots) if (sh.enemy && Phaser.Math.Distance.Between(sh.obj.x, sh.obj.y, this.x, this.y) < R) sh.r = -1;
    for (const f of this.foes) {
      if (f.hp <= 0 || Phaser.Math.Distance.Between(f.sprite.x, f.sprite.y, this.x, this.y) > R) continue;
      f.hp -= 2;
      if (f.hp <= 0) this.pop(f.sprite.x, f.sprite.y);
    }
    const b = this.boss;
    if (b && !b.dying && Phaser.Math.Distance.Between(b.sprite.x, b.sprite.y, this.x, this.y) < R + 60) {
      b.hp = Math.max(0, b.hp - 3);
      b.hurt = time + 150;
      this.host.bar?.()?.setBossHp(b.hp / b.max);
      if (b.hp <= 0) this.bossDown();
    }
  }

  /** Escudo (bolha azul) e carga do grito, desenhados em volta da montaria. */
  private drawPowers(time: number): void {
    if (this.shield) {
      if (!this.shieldUp && time >= this.shieldAt) {
        this.shieldUp = true;
        this.host.popText(this.x, this.y - 110, 'ESCUDO!', '#bfe9ff');
      }
      // Bolha de pixel; pulsa em 2 degraus de alpha (sem degradê).
      this.shield.setVisible(this.shieldUp).setAlpha(Math.sin(time / 200) > 0 ? 0.9 : 0.7);
    }
    if (!this.mount.screech) return;
    const left = Math.max(0, this.screechReady - time);
    const frac = 1 - left / SCREECH_MS;
    const lit = frac >= 1 ? 12 : Math.floor(frac * 12);
    this.pips.forEach((p, i) => p.setTexture(i < lit ? 'scr_pip_on' : 'scr_pip_off'));
    if (frac >= 1 && !this.screechWasReady) {
      this.screechWasReady = true;
      this.host.popText(this.x, this.y - 130, 'GRITO PRONTO!', '#ffe066');
    }
  }

  /** Algo encostou no jogador? (com o tempo de invencibilidade depois de renascer). */
  private hits(x: number, y: number, r: number, time: number): boolean {
    if (!this.alive || time < this.invulnUntil || this.done) return false;
    // Corpo do cavaleiro + montaria (miolo), não a caixa inteira do desenho.
    if (Phaser.Math.Distance.Between(x, y, this.x, this.y - 14) > r + 16) return false;
    if (this.shieldUp) {
      // O escudo do morcego segura um golpe e volta depois de um tempo.
      this.shieldUp = false;
      this.shieldAt = time + SHIELD_MS;
      this.invulnUntil = time + 1200;
      sfx('hit');
      this.host.scene.cameras.main.shake(120, 0.006);
      return true;
    }
    this.die(time);
    return true;
  }

  private die(time: number): void {
    const s = this.host.scene;
    this.alive = false;
    sfx('death');
    for (let i = 0; i < 5; i++) {
      s.time.delayedCall(i * 90, () => playFx(s, i === 0 ? 'fx_boom2' : 'fx_boom1', this.x + Phaser.Math.Between(-30, 30), this.y + Phaser.Math.Between(-50, 10), i === 0 ? 0.9 : 1.1));
    }
    s.cameras.main.shake(200, 0.01);
    this.rider.setVisible(false);
    if (this.host.died()) return;
    s.time.delayedCall(1400, () => {
      this.x = this.left + 200;
      this.y = (this.host.top + this.host.bottom) / 2;
      this.rider.setVisible(true).setPosition(this.x, this.y);
      this.alive = true;
      this.invulnUntil = s.time.now + 2200;
      if (this.mount.shield) {
        this.shieldUp = true;
        this.shieldAt = 0;
      }
      void time;
    });
  }

  private pop(x: number, y: number): void {
    const s = this.host.scene;
    sfx('hit');
    playFx(s, 'fx_boom1', x, y, 0.9);
  }

  /** Dica no começo da fase. */
  hint(): void {
    const s = this.host.scene;
    // Espera o título e a frase de abertura saírem da tela (antes ficava por cima deles).
    s.time.delayedCall(3700, () => this.showHint());
  }

  private showHint(): void {
    const s = this.host.scene;
    const key = this.mount.screech
      ? '↑ ↓ ← →  voar  ·  segure ATACAR (TIRO) para atirar  ·  PEGAR / DEFENDER (GRITO): grito sônico'
      : '↑ ↓ ← →  voar  ·  segure ATACAR (ou TIRO) para atirar';
    // Linhas curtas numa plaquinha escura no canto: não atravessa a tela por cima dos
    // inimigos e dos castelos, e some sozinha.
    const lines = tr(key).split(/\s+·\s+/).join('\n');
    const t = noTr(s.add.text(0, 0, lines, { fontFamily: FONT, fontSize: '18px', color: '#fff7dc', align: 'left', lineSpacing: 6, backgroundColor: '#10223acc', padding: { x: 14, y: 10 } }))
      .setOrigin(0, 0)
      .setDepth(DEPTH.hud - 1);
    // Canto de cima à esquerda: os inimigos entram pela direita e o retrato do HUD fica embaixo.
    const place = () => t.active && t.setPosition(this.camX - this.host.halfView() + 24, this.host.top + 56);
    place();
    t.setAlpha(0);
    s.tweens.add({ targets: t, alpha: 1, duration: 250 });
    s.tweens.add({ targets: t, alpha: 0, delay: 5200, duration: 600, onComplete: () => t.destroy() });
    s.events.on('update', place);
    t.once('destroy', () => s.events.off('update', place));
  }
}
