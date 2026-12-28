import Phaser from 'phaser';
import { DEPTH } from '../../config';
import { Px } from '../../ui/pixelart';
import { settings, sfx } from '../settings';
import { makeFlightArt } from './art';
import { CAPE, REIN_AT, RIDER, WING } from './riderart';
import { approach, batShotFrame, bob, flapRate, flashPoint, frameCount, HURT_MS, hurtKick, kick, KICK, muzzlePoint, POSE, SCREAM_MS, seatOf, type BeastFrame } from './riderpose';
import { makeRiderArt } from './ridersheets';

export { semSombra } from './ridersheets';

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

/** Peso do cavaleiro em cada quadro da batida: afunda quando a asa empurra, flutua quando ela sobe. */
const BEAT: Record<'bat' | 'bee', readonly number[]> = {
  bat: [POSE.base, POSE.heavy, POSE.heavy, POSE.light, POSE.light, POSE.base],
  bee: [POSE.base, POSE.base, POSE.heavy, POSE.heavy, POSE.base, POSE.heavy, POSE.base, POSE.light],
};
/** Batida das asas da abelha: alta, meio, baixa, meio. */
const WING_LOOP = [0, 1, 2, 1] as const;
const NEVER = -1e9;

/**
 * Montaria e cavaleiro do voo (só desenho e animação; regras em shmup.ts): Ossian montado no
 * Príncipe dos Morcegos ou das Abelhas, com o escudo e o medidor do grito em volta.
 *
 * `ride` é o grupo que gira, recua e leva tudo o que é montaria (bicho, manto, cavaleiro, rédeas,
 * asas e clarão), na mesma escala; escudo e gomos ficam fora. O quadro da montaria é escolhido aqui
 * a cada passo (sem animação do Phaser) e o cavaleiro vai para o assento daquele quadro. A animação
 * `_attack` nunca toca no voo: a reação ao tiro começa no mesmo quadro dele (ver riderpose.ts).
 */
export class FlightMount {
  readonly def: (typeof MOUNT)['bat' | 'bee'];
  readonly container: Phaser.GameObjects.Container;
  private ride: Phaser.GameObjects.Container;
  private beast: Phaser.GameObjects.Image;
  private rider: Phaser.GameObjects.Image;
  private cape: Phaser.GameObjects.Image;
  private reins: Phaser.GameObjects.Image;
  private wings: Phaser.GameObjects.Image[] = [];
  private flash: Phaser.GameObjects.Image;
  private shield?: Phaser.GameObjects.Image;
  /** 12 gomos do medidor do grito, em volta do morcego. */
  private pips: Phaser.GameObjects.Image[] = [];
  /** Relógios (em quadros) da batida, das asas da abelha e do manto. */
  private beat = 0;
  private wingBeat = 0;
  private capeBeat = 0;
  /** Inclinação da manobra, em graus (sem o golpe do tiro). */
  private tilt = 0;
  private time = 0;
  private shotAt = NEVER;
  private screamAt = NEVER;
  private hurtAt = NEVER;
  /** O que aconteceu desde o último passo: passa a contar no próximo desenho, com o tempo dele. */
  private pending = { shot: false, scream: false, hurt: false };
  private white = false;
  private shieldOn = true;
  private shieldBackAt = NEVER;

  constructor(
    private scene: Phaser.Scene,
    readonly pact: 'bat' | 'bee',
    _color: number,
    x: number,
    y: number,
  ) {
    const s = scene;
    this.def = MOUNT[pact];
    makeMountFx(s);
    makeFlightArt(s);
    makeRiderArt(s, pact);
    this.beast = s.add.image(0, 0, `mount_${pact}_idle`, 0);
    this.cape = s.add.image(0, 0, 'rider_cape', 0).setOrigin(0);
    this.rider = s.add.image(0, 0, `rider_${pact}`, 0).setOrigin(0);
    this.reins = s.add.image(0, 0, `rider_reins_${pact}`, 0).setOrigin(0);
    const at = flashPoint(pact);
    const k = this.def.scale;
    this.flash = s.add.image(Math.round(at.x / k), Math.round(at.y / k), `muzzle_${pact}0`).setVisible(false);
    const layers: Phaser.GameObjects.Image[] = [this.beast, this.cape, this.rider, this.reins, this.flash];
    if (pact === 'bee') {
      const [far, near] = ['mount_bee_wing_far', 'mount_bee_wing'].map((key) => s.add.image(0, 0, key, 0).setOrigin(0));
      this.wings = [far, near];
      layers.unshift(far);
      layers.splice(layers.indexOf(this.rider), 0, near);
    }
    this.ride = s.add.container(0, 0, layers).setScale(k);
    const parts: Phaser.GameObjects.GameObject[] = [this.ride];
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
    this.place({ sheet: 'idle', i: 0 }, POSE.base);
  }

  /** Todo quadro com o jogador vivo. */
  update(time: number, dt: number, m: MountMotion): void {
    this.time = time;
    if (this.pending.shot) this.shotAt = time;
    if (this.pending.scream) this.screamAt = time;
    if (this.pending.hurt) this.hurtAt = time;
    this.pending.shot = this.pending.scream = this.pending.hurt = false;
    const shotT = time - this.shotAt;
    const screamT = time - this.screamAt;
    const hurtT = time - this.hurtAt;

    // Inclinação da manobra + golpe do tiro + golpe levado, tudo no grupo.
    this.tilt = approach(this.tilt, m.my * 12 + m.mx * 6, dt, 0.07);
    const k = kick(this.pact, shotT);
    const h = hurtKick(hurtT);
    const zoom = screamT < SCREAM_MS ? 1 + 0.12 * (1 - screamT / SCREAM_MS) ** 2 : 1;
    this.ride.setPosition(k.x + h.x, 0).setAngle(this.tilt + k.angle + h.angle).setScale(this.def.scale * zoom);
    this.container.setPosition(m.x, m.y + bob(time));
    this.container.setAlpha(m.blink && Math.floor(time / 80) % 2 ? 0.35 : 1);

    const frame = this.beastFrame(dt, m, shotT, screamT);
    this.place(frame, this.pose(frame, m, shotT, screamT, hurtT));
    this.capeBeat = (this.capeBeat + dt * (m.mx > 0.2 ? 14 : m.mx < -0.2 ? 7 : 10)) % CAPE.frames;
    this.cape.setFrame(Math.floor(this.capeBeat));

    // Clarão: cheio, depois vazado, e some antes do próximo tiro.
    const on = shotT < KICK[this.pact].flashMs;
    this.flash.setVisible(on);
    if (on) this.flash.setTexture(`muzzle_${this.pact}${shotT < 35 ? 0 : 1}`);
    this.setWhite(hurtT < 60 && settings().flashes);
    this.drawShield(time, hurtT, m.shield);
    const lit = m.screech >= 1 ? 12 : Math.floor(m.screech * 12);
    this.pips.forEach((p, i) => p.setTexture(i < lit ? 'scr_pip_on' : 'scr_pip_off'));
  }

  /** Quadro da montaria agora: grito > tiro > manobra. */
  private beastFrame(dt: number, m: MountMotion, shotT: number, screamT: number): BeastFrame {
    const bat = this.pact === 'bat';
    const n = frameCount(this.pact, 'idle');
    const rate = flapRate(this.pact, m.mx, m.my);
    if (this.wings.length) {
      this.wingBeat = (this.wingBeat + dt * rate * 1.6) % WING_LOOP.length;
      const f = WING_LOOP[Math.floor(this.wingBeat)];
      for (const w of this.wings) w.setFrame(f);
    }
    if (bat) {
      const act: BeastFrame | null = screamT < SCREAM_MS ? { sheet: 'attack', i: 3 } : batShotFrame(shotT);
      if (act) {
        // Quando acabar, a batida segue do quadro 5 (o vizinho do último do tiro).
        this.beat = 5;
        return act;
      }
      // Descendo: abre a asa e plana.
      if (!rate && Math.floor(this.beat) === 5) return { sheet: 'idle', i: 5 };
    }
    this.beat = (this.beat + dt * (rate || 16)) % n;
    return { sheet: 'idle', i: Math.floor(this.beat) };
  }

  private pose(f: BeastFrame, m: MountMotion, shotT: number, screamT: number, hurtT: number): number {
    if (screamT < SCREAM_MS) return POSE.scream;
    if (hurtT < HURT_MS + 80) return POSE.hurt;
    // O tranco chega ao cavaleiro logo depois da montaria.
    if (shotT >= 30 && shotT < 120) return POSE.shot;
    if (m.my < -0.3) return POSE.climb;
    if (m.my > 0.3) return POSE.dive;
    return f.sheet === 'idle' ? BEAT[this.pact][f.i] : POSE.base;
  }

  /** Põe a montaria no quadro e senta o cavaleiro no dorso daquele quadro (posições inteiras). */
  private place(f: BeastFrame, pose: number): void {
    this.beast.setTexture(`mount_${this.pact}_${f.sheet}`, f.i);
    const [ax, ay] = seatOf(this.pact, f);
    const x = ax - 96;
    const y = ay - 96;
    this.rider.setPosition(x - RIDER.sx, y - RIDER.sy).setFrame(pose);
    this.cape.setPosition(x - 1 - CAPE.kx, y - 19 - CAPE.ky);
    this.reins.setPosition(x + REIN_AT.x, y + REIN_AT.y).setFrame(f.i + (f.sheet === 'attack' ? frameCount(this.pact, 'idle') : 0));
    this.wings[0]?.setPosition(x - 4 - WING.rx, y + 2 - WING.ry);
    this.wings[1]?.setPosition(x - 9 - WING.rx, y + 4 - WING.ry);
  }

  private setWhite(on: boolean): void {
    if (on === this.white) return;
    this.white = on;
    for (const o of [this.beast, this.cape, this.rider, this.reins, ...this.wings]) on ? o.setTintFill(0xffffff) : o.clearTint();
  }

  /** Bolha: pulsa em 2 degraus de alpha; estoura crescendo ao segurar o golpe; volta piscando 2 vezes. */
  private drawShield(time: number, hurtT: number, up: boolean): void {
    if (!this.shield) return;
    if (up && !this.shieldOn) this.shieldBackAt = time;
    this.shieldOn = up;
    if (up) {
      const back = time - this.shieldBackAt;
      this.shield.setVisible(back >= 320 || Math.floor(back / 80) % 2 === 0).setScale(1).setAlpha(Math.sin(time / 200) > 0 ? 0.9 : 0.7);
    } else if (hurtT < 160) this.shield.setVisible(true).setScale(1 + (0.25 * hurtT) / 160).setAlpha(hurtT < 80 ? 0.9 : 0.45);
    else this.shield.setVisible(false);
  }

  /** De onde sai o tiro, em relação a (x, y): boca do morcego ou ferrão da abelha, já inclinados. */
  muzzle(): { x: number; y: number } {
    return muzzlePoint(this.pact, this.tilt, bob(this.time));
  }

  /** Um tiro saiu agora: a reação aparece neste mesmo quadro e recomeça a cada tiro. */
  shot(): void {
    this.pending.shot = true;
    // Baixo e curto: repete 4 a 5 vezes por segundo.
    sfx('click', this.pact === 'bat' ? 1 : 0.65);
  }

  /** O grito sônico saiu agora. */
  screechPose(): void {
    this.pending.scream = true;
  }

  /** Levou um golpe no escudo. */
  hurtPose(): void {
    this.pending.hurt = true;
  }

  setVisible(v: boolean): void {
    this.container.setVisible(v);
    if (!v) return;
    // Renasceu: sem restos da reação de antes.
    this.shotAt = this.screamAt = this.hurtAt = NEVER;
    this.tilt = 0;
  }
}
