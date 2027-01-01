import Phaser from 'phaser';
import { BODY_FONT } from '../config';
import { burst, gfx } from '../game/quality';
import { settings, textPx, typeDelay } from '../game/settings';
import { tr } from '../i18n';

/** Medidas da cena da prévia (o resto é escala). */
export const PREVIEW_W = 360;
export const PREVIEW_H = 190;
const FLOOR = 158;

/**
 * Prévia ao lado da opção: um pedacinho de fase que obedece às mesmas opções que a fase de verdade
 * (`gfx()`), ou uma fala de exemplo nas opções de texto. Tudo nasce dentro de um container só.
 */
export function gfxPreview(s: Phaser.Scene, x: number, y: number, scale: number): Phaser.GameObjects.Container {
  const q = gfx();
  const box = s.add.container(x, y).setScale(scale);
  const put = <T extends Phaser.GameObjects.GameObject>(o: T): T => (box.add(o), o);
  const has = (k: string) => s.textures.exists(k);
  const move = (targets: object, o: object) => {
    const t = s.tweens.add({ targets, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', ...o } as Phaser.Types.Tweens.TweenBuilderConfig);
    box.once('destroy', () => t.remove());
  };
  put(s.add.rectangle(-4, -4, PREVIEW_W + 8, PREVIEW_H + 8, 0x1d1a2b).setOrigin(0));
  put(s.add.image(0, 0, 'sky').setOrigin(0).setDisplaySize(PREVIEW_W, PREVIEW_H));
  // Camadas do fundo.
  const far = [[30, 22], [150, 48], [250, 16]] as const;
  far.forEach(([cx, cy], i) => {
    if (!has(`cloud_0${i + 1}`) || q.layers === 0 || (q.layers === 1 && i % 2)) return;
    const c = put(s.add.image(cx, cy, `cloud_0${i + 1}`).setOrigin(0));
    c.setScale(70 / c.width);
  });
  const hills = [[70, 62], [180, 84], [290, 70]] as const;
  hills.forEach(([hx, h], i) => {
    if (q.layers === 0 || (q.layers === 1 && i % 2)) return;
    // Meia colina, sem passar das bordas da prévia.
    const pts = Array.from({ length: 21 }, (_, k) => {
      const a = (k / 20) * Math.PI;
      return { x: Phaser.Math.Clamp(hx - Math.cos(a) * 75, 0, PREVIEW_W), y: FLOOR - Math.sin(a) * h * 0.75 };
    });
    put(s.add.graphics().fillStyle(0x5f9c8c).fillPoints(pts, true));
  });
  // Chão.
  put(s.add.rectangle(0, FLOOR, PREVIEW_W, PREVIEW_H - FLOOR, 0x6a4a34).setOrigin(0));
  put(s.add.rectangle(0, FLOOR - 4, PREVIEW_W, 10, 0x6fb24a).setOrigin(0));
  const shade = (sx: number, w: number) => put(s.add.ellipse(sx, FLOOR + 1, w, 7, 0x10223a, 0.32));
  // Cenário com sombra, balanço e brilho.
  if (q.shadows > 0) shade(300, 74);
  if (has('tree')) {
    const t = put(s.add.sprite(300, FLOOR + 2, 'tree').setOrigin(0.5, 1));
    t.setScale(112 / t.height);
    if (q.decoAnim && s.anims.exists('tree')) t.play('tree');
  }
  put(s.add.rectangle(60, FLOOR - 34, 5, 34, 0x3a2a20).setOrigin(0.5, 0));
  put(s.add.rectangle(60, FLOOR - 38, 14, 16, 0xffd36b).setStrokeStyle(3, 0x1d1a2b));
  if (has('aura')) {
    const g = put(s.add.image(60, FLOOR - 38, 'aura').setTint(0xffb040).setBlendMode(Phaser.BlendModes.ADD).setScale(0.8).setAlpha(0.55));
    if (q.glow) move(g, { alpha: 0.3, duration: 900 });
  }
  // A caveira correndo.
  const hero = 190;
  if (q.shadows === 2) shade(hero, 44);
  const skull = (sx: number, a: number) => {
    const k = has('skull_run') ? 'skull_run' : 'skull_idle';
    if (!has(k)) return undefined;
    const o = put(s.add.sprite(sx, FLOOR - 40, k).setAlpha(a));
    o.setScale(0.9);
    if (s.anims.exists(k)) o.play(k);
    return o;
  };
  if (q.trails && settings().motionFx) for (const i of [3, 2, 1]) skull(hero - i * 15, 0.12 * (4 - i))?.setTintFill(0x9fe3ff);
  skull(hero, 1);
  // Faíscas do golpe: as partículas que a opção deixa nascer.
  const n = burst(10);
  for (let i = 0; i < n && has('spark'); i++) {
    const a = (i / n) * Math.PI * 2;
    const p = put(s.add.image(236, FLOOR - 44, 'spark').setTint(0xffe066).setScale(0.5));
    const t = s.tweens.add({ targets: p, x: 236 + Math.cos(a) * 30, y: FLOOR - 44 + Math.sin(a) * 30, scale: 0, duration: 500, repeat: -1, repeatDelay: 700 });
    box.once('destroy', () => t.remove());
  }
  // Clima: folhas no vento.
  const leaves = [0, 4, 9][q.weather];
  for (let i = 0; i < leaves && has('leaf'); i++) {
    const p = put(s.add.image(8, 20 + ((i * 47) % 120), 'leaf').setScale(0.6));
    const t = s.tweens.add({ targets: p, x: PREVIEW_W - 8, y: `+=${14 + (i % 3) * 8}`, angle: 540, duration: 2600 + (i % 4) * 500, delay: i * 330, repeat: -1 });
    box.once('destroy', () => t.remove());
  }
  return box;
}

/** Fala de exemplo no tamanho e na velocidade escolhidos. */
export function textPreview(s: Phaser.Scene, x: number, y: number, scale: number): Phaser.GameObjects.Container {
  const box = s.add.container(x, y).setScale(scale);
  const full = tr('Assim ficam as falas do jogo.');
  box.add(s.add.rectangle(-4, -4, PREVIEW_W + 8, PREVIEW_H + 8, 0x1d1a2b).setOrigin(0));
  box.add(s.add.rectangle(0, 0, PREVIEW_W, PREVIEW_H, 0xfff7dc).setOrigin(0));
  const t = s.add.text(16, 14, full, { fontFamily: BODY_FONT, fontSize: textPx(24), color: '#10223a', wordWrap: { width: PREVIEW_W - 32 } });
  box.add(t);
  const ms = typeDelay();
  if (ms) {
    let i = 0;
    const ev = s.time.addEvent({ delay: ms, loop: true, callback: () => t.active && t.setText(full.slice(0, (i = i > full.length + 1500 / ms ? 0 : i + 1))) });
    box.once('destroy', () => ev.remove());
  }
  return box;
}
