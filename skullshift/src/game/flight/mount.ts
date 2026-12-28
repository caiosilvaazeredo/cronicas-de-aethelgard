import Phaser from 'phaser';
import { DEPTH } from '../../config';
import { Px } from '../../ui/pixelart';
import { makeFlightArt } from './art';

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

/** Poderes de cada montaria. */
export const MOUNT = {
  bat: { key: 'prince_bat_idle', scale: 1.2, speed: 390, rate: 190, spread: true, screech: true, shield: true },
  bee: { key: 'prince_bee_idle', scale: 1.15, speed: 300, rate: 260, spread: false, screech: false, shield: false },
} as const;

export interface MountMotion {
  /** Posição do cavaleiro no mundo (centro do corpo da montaria). */
  x: number;
  y: number;
  /** Comando deste quadro, de -1 a 1. */
  mx: number;
  my: number;
  /** Piscando (invencível)? */
  blink: boolean;
  /** Escudo do morcego levantado? */
  shield: boolean;
  /** Carga do grito sônico (0 a 1). */
  screech: number;
}

/**
 * Montaria e cavaleiro do voo (só desenho e animação; regras em shmup.ts): Ossian montado no
 * Príncipe dos Morcegos ou das Abelhas, com o escudo e o medidor do grito em volta.
 */
export class FlightMount {
  readonly def: (typeof MOUNT)['bat' | 'bee'];
  readonly container: Phaser.GameObjects.Container;
  private beast: Phaser.GameObjects.Sprite;
  private shield?: Phaser.GameObjects.Image;
  /** 12 gomos do medidor do grito, em volta do morcego. */
  private pips: Phaser.GameObjects.Image[] = [];

  constructor(
    private scene: Phaser.Scene,
    readonly pact: 'bat' | 'bee',
    color: number,
    x: number,
    y: number,
  ) {
    const s = scene;
    this.def = MOUNT[pact];
    makeMountFx(s);
    makeFlightArt(s);
    this.beast = s.add.sprite(0, 0, this.def.key).setScale(this.def.scale).play(this.def.key);
    const skull = s.add.sprite(-4, -58, 'skull_idle').setScale(0.62).play('skull_idle');
    const aura = s.add.image(0, -30, 'aura').setTint(color).setScale(0.9, 0.8).setAlpha(0.5);
    const parts: Phaser.GameObjects.GameObject[] = [aura, this.beast, skull];
    if (this.def.shield) {
      this.shield = s.add.image(0, -20, 'bat_shield');
      parts.unshift(this.shield);
    }
    if (this.def.screech) {
      for (let i = 0; i < 12; i++) {
        const a = -Math.PI / 2 + (i / 12) * Math.PI * 2;
        this.pips.push(s.add.image(Math.round(Math.cos(a) * 86), Math.round(-20 + Math.sin(a) * 86), 'scr_pip_off'));
      }
      parts.push(...this.pips);
    }
    this.container = s.add.container(x, y, parts).setDepth(DEPTH.fighters + 1);
  }

  /** Todo quadro com o jogador vivo. */
  update(time: number, _dt: number, m: MountMotion): void {
    this.beast.setAngle(Phaser.Math.Linear(this.beast.angle, m.my * 12 + m.mx * 6, 0.2));
    this.container.setPosition(m.x, m.y + Math.sin(time / 160) * 4);
    this.container.setAlpha(m.blink && Math.floor(time / 80) % 2 ? 0.35 : 1);
    // Bolha de pixel; pulsa em 2 degraus de alpha (sem degradê).
    this.shield?.setVisible(m.shield).setAlpha(Math.sin(time / 200) > 0 ? 0.9 : 0.7);
    const lit = m.screech >= 1 ? 12 : Math.floor(m.screech * 12);
    this.pips.forEach((p, i) => p.setTexture(i < lit ? 'scr_pip_on' : 'scr_pip_off'));
  }

  /** De onde sai o tiro, em relação a (x, y). */
  muzzle(): { x: number; y: number } {
    const k = this.def.scale;
    return this.def.spread ? { x: 42 * k, y: -12 * k } : { x: 26 * k, y: 30 * k };
  }

  /** Um tiro saiu agora: a reação tem de caber no intervalo entre tiros (def.rate) e nunca atrasar. */
  shot(): void {
    const atk = this.def.key.replace('_idle', '_attack');
    if (this.beast.anims.currentAnim?.key === atk) return;
    this.beast.play(atk);
    this.beast.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.beast.play(this.def.key));
  }

  /** O grito sônico saiu agora. */
  screechPose(): void {}

  /** Levou um golpe no escudo. */
  hurtPose(): void {}

  setVisible(v: boolean): void {
    this.container.setVisible(v);
  }
}
