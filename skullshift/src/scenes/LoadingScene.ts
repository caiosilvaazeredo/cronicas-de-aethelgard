import Phaser from 'phaser';
import { BODY_FONT, FONT, H, W } from '../config';
import { LEVELS } from '../game/level';
import { areaOfLevel, areaTitle } from '../game/areas';
import { loadingVignette, skipHint, tipCard, type TipCard } from '../ui/loading';
import { fpx, readMs } from '../ui/fit';
import { boxTr } from '../i18n';
import { setButtonDevice } from '../game/buttons';
import type { DeviceId } from '../game/controls';
import type { Tip } from '../data/tips';
import { warmLevel } from '../game/warm';

type Data = { next?: string; data?: Record<string, unknown>; tip?: Tip; left?: number; turned?: boolean };

/**
 * Tela de entrada de fase (como um "carregando"): nome da área e da fase, uma cena curtinha
 * com os personagens e uma dica, curiosidade ou boato. Segue sozinha; qualquer tecla pula.
 */
export class LoadingScene extends Phaser.Scene {
  lastData: Data = {};
  private turned = false;
  private card?: TipCard;
  /** Quando a barra enche (relógio da cena) e quanto dura inteira. */
  private endAt = 0;
  private leaving = false;

  constructor() {
    super('loading');
  }

  init(data: Data): void {
    this.lastData = data;
    this.turned = !!data.turned;
    this.leaving = false;
  }

  /** Girou: a mesma dica e o tempo que faltava. */
  keep(): object {
    return { tip: this.card?.tip, left: Math.max(0, this.endAt - this.time.now) };
  }

  create(): void {
    const { next = 'game', data = {} } = this.lastData;
    const level = typeof data.level === 'number' ? data.level : 0;
    const def = LEVELS[level];
    const area = areaOfLevel(level);
    const t = area ? areaTitle(area) : undefined;
    const HH = this.scale.height;
    const P = HH > H;
    const color = t?.color ?? 0x2f86e0;
    const c = Phaser.Display.Color.IntegerToColor(color);
    const dark = Phaser.Display.Color.GetColor(c.red * 0.22, c.green * 0.22, c.blue * 0.22);
    this.add.rectangle(0, 0, W, HH, dark).setOrigin(0);
    // Faixas diagonais bem leves, na cor da área, deslizando.
    const stripes = this.add.graphics().setAlpha(0.08);
    stripes.fillStyle(color);
    for (let x = -HH; x < W + HH; x += 90) stripes.fillPoints([new Phaser.Math.Vector2(x, 0), new Phaser.Math.Vector2(x + 40, 0), new Phaser.Math.Vector2(x + 40 + HH, HH), new Phaser.Math.Vector2(x + HH, HH)], true);
    this.tweens.add({ targets: stripes, x: -90, duration: 2200, repeat: -1 });

    const idx = area ? area.levels.indexOf(def.id) + 1 : 0;
    const top = P ? HH * 0.16 : 92;
    const hex = '#' + color.toString(16).padStart(6, '0');
    const small = this.add
      .text(W / 2, top, area ? `${t!.name.toUpperCase()}  ·  ${def.bonus ? 'ÁREA BÔNUS' : `FASE ${idx}`}` : 'CARREGANDO', { fontFamily: FONT, fontSize: P ? '44px' : '26px', color: hex, stroke: '#0b1626', strokeThickness: 8 })
      .setOrigin(0.5);
    boxTr(small, W - 80);
    const title = this.add
      .text(W / 2, top + (P ? 80 : 52), def?.name ?? '', { fontFamily: FONT, fontSize: P ? '84px' : '54px', color: '#fff7dc', stroke: '#10223a', strokeThickness: 12 })
      .setOrigin(0.5)
      .setScale(0.6)
      .setAlpha(0);
    boxTr(title, W - 80);
    this.tweens.add({ targets: title, scale: 1, alpha: 1, duration: 420, ease: 'Back.easeOut' });

    const king = def && area && area.levels[area.levels.length - 1] === def.id ? t!.kingAnim : undefined;
    loadingVignette(this, W / 2, P ? HH * 0.44 : 322, P ? 1100 : 760, { area: area?.id, king, scale: P ? 1.3 : 1 });
    // Com um jogador só, a dica cita os botões dele.
    const devices = Array.isArray(data.devices) ? (data.devices as DeviceId[]) : [];
    const device = devices.length === 1 ? devices[0] : undefined;
    setButtonDevice(device);
    this.card = tipCard(this, W / 2, P ? HH * 0.62 : 510, P ? 1120 : 900, area?.id, P ? 1.5 : 1, { device, tip: this.turned ? this.lastData.tip : undefined, hold: true });

    // Barra que enche sozinha; no fim, a fase começa.
    const by = P ? HH * 0.76 : 628;
    this.add.rectangle(W / 2, by, 424, 26, 0x10223a).setStrokeStyle(3, 0xfff7dc, 0.8);
    const full = readMs(this.card.shown, 3200, 4200, 50);
    const ms = this.turned ? Math.min(full, this.lastData.left ?? full) : full;
    this.endAt = this.time.now + ms;
    const bar = this.add.rectangle(W / 2 - 206, by, 412 * (1 - ms / full), 14, color).setOrigin(0, 0.5);
    this.tweens.add({ targets: bar, width: 412, duration: ms, ease: this.turned ? 'Sine.easeOut' : 'Sine.easeInOut', onComplete: () => this.go(next, data) });
    const hint = this.add
      .text(W / 2, by + (P ? 60 : 40), skipHint(), { fontFamily: BODY_FONT, fontSize: fpx(P ? 30 : 17, 11.3), color: '#9fb4c8' })
      .setOrigin(0.5)
      .setAlpha(0);
    this.time.delayedCall(this.turned ? 100 : 500, () => {
      hint.setAlpha(1);
      this.input.keyboard?.once('keydown', () => this.go(next, data));
      this.input.once('pointerdown', () => this.go(next, data));
      this.input.gamepad?.once('down', () => this.go(next, data));
    });
    if (!this.turned) this.cameras.main.fadeIn(250, 14, 26, 43);
    // Enquanto a barra enche: baixa e gera o que a fase usa (inclusive as artes pesadas).
    if (typeof data.level === 'number' && (next === 'game' || next === 'vn')) this.time.delayedCall(300, () => warmLevel(this, level, true));
  }

  private go(next: string, data: Record<string, unknown>): void {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(220, 14, 26, 43);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(next, data));
  }
}
