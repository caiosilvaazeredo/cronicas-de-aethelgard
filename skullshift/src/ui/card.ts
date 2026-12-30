import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, wantsTouchControls } from '../config';
import { buzz, settings, sfx } from '../game/settings';
import { boxTr } from '../i18n';
import { tagPx, wrapFit } from './boxtext';
import { playerBadge } from './devices';
import { cssScale, legible, onFirstRender, restScale } from './fit';

/**
 * Cartão e botão das telas de entrada: uma peça só, com os mesmos estados em todas (normal, foco,
 * apertado, escolhido, indisponível). Mesma família do pillButton: contorno escuro e base dura.
 */
export type CardTone = 'plain' | 'main' | 'danger';
export interface CardOpts {
  /** Medida de fora do cartão, já com o contorno. A base aparece 8 px abaixo dele (13 em pé). */
  w: number;
  h: number;
  tone?: CardTone;
  act: () => void;
  /** Motivo de estar indisponível: o próprio cartão o escreve numa faixa no pé. */
  off?: string;
  /** Entrada: sobe e aparece depois de tantos ms (use 40 * i). Sem ele, já nasce no lugar. */
  delay?: number;
}
export interface Card extends Phaser.GameObjects.Container {
  /** O conteúdo, com a origem no centro do cartão. Afunda junto. (`body` é da física do Phaser.) */
  inner: Phaser.GameObjects.Container;
  setFocus(on: boolean): this;
  setOff(reason?: string): this;
  isOff(): boolean;
  /** Altura da faixa do motivo no pé do cartão (0 = disponível). */
  offH(): number;
  setTone(tone: CardTone): this;
  setOwners(players: number[]): this;
  press(): void;
}

/** Letra escura do conteúdo dos cartões, a de apoio e a do cartão indisponível. */
export const CARD_INK = '#10223a';
export const CARD_SOFT = '#3c5368';
export const CARD_OFF = '#6b6256';

const NAVY = 0x10223a;
const INK = 0x1d1a2b;
const FOCUS = 0xffb000;
const FACE: Record<CardTone | 'off', [normal: number, focus: number, base: number]> = {
  plain: [0xf4e3bf, 0xfff3d6, 0xc4a678],
  main: [0xffe066, 0xfff09c, 0xc99a2a],
  danger: [0xf0907c, 0xffb3a0, 0xb0503f],
  off: [0xd8ccb4, 0xe6dcc8, 0xa89a80],
};

/** Vale animar a entrada agora? Não, se a pessoa desligou os efeitos ou se a tela só girou. */
export function entering(scene: Phaser.Scene): boolean {
  return settings().motionFx && !(scene.sys.settings.data as { turned?: boolean } | undefined)?.turned;
}

/** Desenho de conteúdo que sabe ficar cinza (deviceArt). */
type Dims = Phaser.GameObjects.GameObject & { setOff?: (on: boolean) => unknown };

export function card(scene: Phaser.Scene, x: number, y: number, o: CardOpts): Card {
  const { w, h } = o;
  // Em pé a tela encolhe o dobro: traço e base mais grossos, para chegarem iguais ao olho.
  const tall = VIEW.portrait;
  const BASE = tall ? 13 : 8;
  const LINE = tall ? 8 : 5;
  const r = Math.min(tall ? 28 : 18, Math.round(h * 0.24));
  let tone = o.tone ?? 'plain';
  let off = o.off;
  let focus = false;
  let down = false;
  let stripH = 0;

  const under = scene.add.graphics();
  const face = scene.add.graphics();
  const inner = scene.add.container(0, 0);
  const strip = scene.add.container(0, 0);
  const owners = scene.add.container(0, 0);
  /** Tudo o que sobe e afunda; `under` (a base) fica no chão. */
  const lift = scene.add.container(0, 0, [face, inner, strip, owners]);
  const root = scene.add.container(0, 0, [under, lift]);
  const c = scene.add.container(x, y, [root]).setSize(w, h) as Card;
  c.inner = inner;

  const box = (g: Phaser.GameObjects.Graphics, color: number, grow: number, dy = 0, tall = 0) =>
    g.fillStyle(color).fillRoundedRect(-w / 2 - grow, -h / 2 - grow + dy, w + grow * 2, h + grow * 2 + tall, Math.max(4, r + grow));

  const draw = () => {
    const [normal, lit, base] = FACE[off !== undefined ? 'off' : tone];
    under.clear();
    if (!down) {
      box(under, focus ? INK : NAVY, focus ? 6 : 0, focus ? -4 : 0, focus ? BASE + 1 : BASE);
      box(under, base, -LINE, BASE);
    }
    face.clear();
    if (focus) {
      // Três riscos (escuro, laranja, escuro): em preto e branco a moldura continua clara.
      box(face, INK, 6);
      box(face, FOCUS, 3);
      box(face, INK, -LINE);
      box(face, lit, -LINE - 3);
    } else {
      box(face, NAVY, 0);
      box(face, normal, -LINE);
    }
    // Luz do alto: um fio claro por dentro da borda de cima.
    const inset = focus ? LINE + 3 : LINE;
    face.fillStyle(0xffffff, 0.45).fillRect(-w / 2 + r, -h / 2 + inset, w - r * 2, LINE - 2);
  };

  const rest = () => (down ? BASE - 2 : focus && settings().motionFx ? -4 : 0);
  const settle = (ms: number) => {
    scene.tweens.killTweensOf(lift);
    lift.x = 0;
    if (settings().motionFx && ms) scene.tweens.add({ targets: lift, y: rest(), duration: ms, ease: 'Quad.easeOut' });
    else lift.y = rest();
  };
  const sink = () => {
    down = true;
    draw();
    settle(0);
    sfx('click');
    buzz(8);
  };
  const release = () => {
    if (!down || !c.scene) return;
    down = false;
    draw();
    settle(90);
  };
  const shake = () => {
    sfx('hit');
    if (!settings().motionFx) return;
    scene.tweens.killTweensOf(lift);
    lift.y = rest();
    scene.tweens.add({ targets: lift, x: { from: -6, to: 6 }, duration: 45, yoyo: true, repeat: 2, onComplete: () => (lift.x = 0) });
  };
  const go = () => {
    if (off !== undefined) return shake();
    o.act();
  };

  /** Letra e desenho do conteúdo acompanham o cartão indisponível. */
  const inks = new Map<Phaser.GameObjects.Text, string>();
  const dim = () => {
    const on = off !== undefined;
    for (const t of inks.keys()) if (!t.scene) inks.delete(t);
    for (const child of inner.list as Dims[]) {
      child.setOff?.(on);
      if (child.type !== 'Text') continue;
      const t = child as unknown as Phaser.GameObjects.Text;
      if (on && !inks.has(t)) {
        inks.set(t, String(t.style.color));
        t.setColor(CARD_OFF);
      } else if (!on && inks.has(t)) {
        t.setColor(inks.get(t)!);
        inks.delete(t);
      }
    }
  };
  const writeOff = () => {
    strip.removeAll(true);
    stripH = 0;
    if (!off) return;
    const t = scene.add.text(0, 0, off, { fontFamily: BODY_FONT, fontSize: `${legible(20)}px`, color: '#fff7dc', align: 'center' }).setOrigin(0.5);
    wrapFit(t, w - 28, Math.min(h * 0.42, legible(20) * 2.7));
    stripH = Math.ceil(t.height + 12);
    const g = scene.add.graphics();
    const sy = h / 2 - LINE - stripH;
    const rr = Math.max(2, r - LINE);
    g.fillStyle(NAVY).fillRoundedRect(-w / 2 + LINE, sy, w - LINE * 2, stripH, { tl: 0, tr: 0, bl: rr, br: rr });
    t.y = sy + stripH / 2;
    strip.add([g, t]);
  };

  c.setFocus = (on) => {
    if (on !== focus) {
      focus = on;
      draw();
      settle(90);
    }
    return c;
  };
  c.setTone = (t) => {
    tone = t;
    draw();
    return c;
  };
  c.setOff = (reason) => {
    off = reason;
    writeOff();
    draw();
    dim();
    return c;
  };
  c.isOff = () => off !== undefined;
  c.offH = () => stripH;
  c.setOwners = (players) => {
    owners.removeAll(true);
    if (!players.length) return c;
    // Canto de cima à direita: o da esquerda é do selo da tecla.
    const br = Math.max(18, Math.ceil(legible(22, 11.5) / 1.2));
    let right = w / 2 - br + 2;
    for (const n of [...players].reverse()) {
      owners.add(playerBadge(scene, right, -h / 2 + 5, n, br));
      right -= br * 2 + 6;
    }
    const room = right + br + w / 2 - 44;
    if (room > 60) {
      const t = scene.add.text(0, 0, 'EM USO', { fontFamily: FONT, fontSize: tagPx(21), color: '#fff7dc' }).setOrigin(0.5);
      boxTr(t, Math.min(room, tall ? 330 : 190) - 22);
      const [tw, th] = [t.width + 22, br * 2 - 4];
      const tx = right + br - tw / 2 - 2;
      const g = scene.add.graphics();
      g.fillStyle(INK).fillRoundedRect(tx - tw / 2, 7 - h / 2 - th / 2, tw, th, 9);
      t.setPosition(tx, 6 - h / 2);
      owners.add([g, t]);
    }
    return c;
  };
  c.press = () => {
    if (down) return;
    if (off !== undefined) return shake();
    sink();
    scene.time.delayedCall(120, release);
    go();
  };

  let held = false;
  c.setInteractive({ useHandCursor: true })
    .on('pointerdown', () => {
      held = true;
      if (off === undefined) sink();
    })
    .on('pointerout', () => {
      held = false;
      release();
    })
    .on('pointerup', () => {
      if (!held) return;
      held = false;
      release();
      go();
    });
  // Área do dedo: 40 px de CSS de lado, ou o próprio cartão com a base.
  onFirstRender(c, () => {
    if (off !== undefined) dim();
    const area = c.input?.hitArea as Phaser.Geom.Rectangle | undefined;
    const min = wantsTouchControls() ? 40 / (cssScale() * (restScale(c) || 1)) : 0;
    const ex = Math.max(0, (min - w) / 2);
    const ey = Math.max(0, (min - h - BASE) / 2);
    area?.setTo(-ex, -ey, w + ex * 2, h + BASE + ey * 2);
  });

  writeOff();
  draw();
  if (o.delay !== undefined && entering(scene)) {
    c.setAlpha(0);
    root.y = 24;
    scene.tweens.add({ targets: c, alpha: 1, duration: 160, delay: o.delay });
    scene.tweens.add({ targets: root, y: 0, duration: 160, delay: o.delay, ease: 'Quad.easeOut' });
  }
  return c;
}

/** Botão da família: um cartão com o rótulo no meio e, se quiser, um desenho antes dele. */
export function cardButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  o: CardOpts & { font?: number; icon?: Phaser.GameObjects.Image },
): Card & { setLabel(s: string): void } {
  const c = card(scene, x, y, o) as Card & { setLabel(s: string): void };
  const t = scene.add.text(0, 0, label, { fontFamily: FONT, fontSize: `${o.font ?? legible(28, 13)}px`, color: CARD_INK }).setOrigin(0.5);
  const iw = o.icon ? o.icon.displayWidth + 12 : 0;
  boxTr(t, o.w - 36 - iw);
  const place = () => {
    const total = iw + t.width;
    if (o.icon) o.icon.setPosition(Math.round(-total / 2 + o.icon.displayWidth / 2), 0);
    t.x = Math.round(-total / 2 + iw + t.width / 2);
  };
  place();
  c.inner.add(o.icon ? [o.icon, t] : [t]);
  c.setLabel = (s) => {
    t.setText(s);
    place();
  };
  return c;
}
