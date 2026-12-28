import Phaser from 'phaser';
import { DEPTH } from '../../config';
import { shotKind } from './art';
import { SCROLL, type FlightWorld } from './world';

export interface Foe {
  sprite: Phaser.GameObjects.Sprite;
  kind: 'bat' | 'bee' | 'imp';
  hp: number;
  t: number;
  baseY: number;
  vx: number;
  shootAt: number;
  r: number;
  /** Cor própria (volta depois do clarão do acerto). */
  tint?: number;
}

/** Ondas de inimigos do voo: roteiro (sorteado pela semente da fase), entrada e movimento. */
export class FlightSquad {
  foes: Foe[] = [];
  waves: Array<{ at: number; spawn: () => void }> = [];

  constructor(
    private w: FlightWorld,
    private o: { width: number; seed?: string; density?: number },
  ) {
    this.planWaves();
  }

  /** Roteiro das ondas ao longo da fase (fica mais apertado no fim). */
  private planWaves(): void {
    const rng = new Phaser.Math.RandomDataGenerator([this.o.seed ?? 'skullshift-night-flight']);
    const dens = this.o.density ?? 1;
    const end = this.o.width - 900;
    // A primeira onda só entra depois da dica (≈5 s de rolagem): antes ela já nascia na tela.
    let at = 1280 + SCROLL * 5.5;
    let k = 0;
    while (at < end) {
      const level = at / end;
      const kind = k % 5;
      const y0 = rng.between(this.w.top + 80, this.w.bottom - 80);
      const more = this.w.hard ? 2 : 0;
      if (kind === 0) this.waves.push({ at, spawn: () => this.line('bat', 3 + more + Math.round(level * 2), y0) });
      else if (kind === 1) this.waves.push({ at, spawn: () => (this.vee(y0), this.w.hard && this.line('imp', 2, y0 > 300 ? y0 - 160 : y0 + 160)) });
      else if (kind === 2) this.waves.push({ at, spawn: () => (this.pair('bee'), this.w.hard && this.spawn('bee', this.w.right + 60, (this.w.top + this.w.bottom) / 2, 600)) });
      else if (kind === 3) this.waves.push({ at, spawn: () => this.line('imp', 2 + more + Math.round(level * 2), y0) });
      else this.waves.push({ at, spawn: () => (this.pair('bee'), this.line('bat', 3 + more, y0)) });
      at += ((rng.between(380, 520) - level * 120) * (this.w.hard ? 0.72 : 1)) / dens;
      k++;
    }
  }

  private spawn(kind: Foe['kind'], x: number, y: number, delay = 0): void {
    const s = this.w.scene;
    s.time.delayedCall(delay, () => {
      if (this.w.done) return;
      // 'bat' = voador em onda, 'bee' = atirador que para na borda, 'imp' = zigue-zague.
      // Voadores e atiradores são do reino inimigo (morcegos ou abelhas, conforme o acordo).
      const ember = this.w.ember && this.w.enemy === 'bee' ? 'bee_ember_idle' : '';
      const key = kind === 'imp' ? 'imp_idle' : ember && s.textures.exists(ember) && s.anims.exists(ember) ? ember : `${this.w.enemy}_idle`;
      const scale = kind === 'bee' ? 0.95 : kind === 'bat' ? 0.8 : 0.75;
      const sprite = s.add.sprite(x, y, key).setScale(scale).setFlipX(true).setDepth(DEPTH.fighters).play(key);
      if (kind === 'bee' && key !== 'bee_ember_idle') sprite.setTint(this.w.enemy === 'bee' ? 0xffe0a0 : 0xffb0b0);
      const tint = kind === 'bee' && key !== 'bee_ember_idle' ? (this.w.enemy === 'bee' ? 0xffe0a0 : 0xffb0b0) : undefined;
      const hp = (kind === 'bee' ? 3 : 1) + (this.w.hard ? 1 : 0);
      this.foes.push({ tint, sprite, kind, hp, t: 0, baseY: y, vx: kind === 'bee' ? -SCROLL * 0.2 : kind === 'imp' ? -260 : -200, shootAt: s.time.now + 900, r: kind === 'bee' ? 40 : 28 });
    });
  }

  line(kind: Foe['kind'], n: number, y: number): void {
    for (let i = 0; i < n; i++) this.spawn(kind, this.w.right + 60, y, i * 280);
  }
  private vee(y: number): void {
    for (let i = 0; i < 5; i++) this.spawn('bat', this.w.right + 60 + Math.abs(i - 2) * 60, y + (i - 2) * 60);
  }
  private pair(kind: Foe['kind']): void {
    const t = this.w.top + 90;
    const b = this.w.bottom - 90;
    this.spawn(kind, this.w.right + 60, t);
    this.spawn(kind, this.w.right + 60, b, 300);
  }

  /** Solta as ondas que a rolagem alcançou e move a tropa. */
  update(time: number, dt: number): void {
    while (this.waves.length && this.waves[0].at <= this.w.right) this.waves.shift()!.spawn();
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
        const stop = this.w.right - 360;
        if (f.sprite.x > stop) f.sprite.x -= 220 * dt;
        else f.sprite.x += SCROLL * dt;
        f.sprite.y = f.baseY + Math.sin(f.t * 2) * 30;
        if (time >= f.shootAt && this.w.playerAlive) {
          f.shootAt = time + (this.w.hard ? 950 : 1300);
          const a = Phaser.Math.Angle.Between(f.sprite.x, f.sprite.y, this.w.playerX, this.w.playerY);
          for (const da of this.w.hard ? [-0.22, 0, 0.22] : [0]) {
            this.w.enemyShot(f.sprite.x - 30, f.sprite.y, a + da, 360, shotKind(this.w.enemy === 'bee' ? 0xffd36b : 0xff6a7a));
          }
        }
      }
      if (f.sprite.x < this.w.left - 120) f.hp = -1;
    }
  }
}
