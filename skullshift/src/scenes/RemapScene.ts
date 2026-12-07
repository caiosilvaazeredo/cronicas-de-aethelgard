import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, W } from '../config';
import { KEY_LAYOUTS, type DeviceId } from '../game/controls';
import { ACT_LABEL, KEY_ACTS, PAD_ACTS, PAD_DEFAULT, PAD_NAME, RESERVED, bind, keyName, merged, type KeyAct, type Layout, type PadAct } from '../game/remap';
import { setSetting, settings, sfx } from '../game/settings';
import { noTr, tr } from '../i18n';
import { backdrop } from '../ui/backdrop';
import { pillButton } from '../ui/devices';
import { hotkey, PAD } from '../ui/hotkey';

/**
 * Trocar botões: escolhe o teclado (história, versus P1, versus P2) ou o controle, escolhe a
 * ação e aperta a tecla/botão novo. Tecla que já era de outra ação troca com ela.
 */
type Target = { id: DeviceId | 'pad'; name: string };
const TARGETS: Target[] = [
  { id: 'kb-full', name: 'Teclado · história' },
  { id: 'kb-left', name: 'Teclado · versus P1' },
  { id: 'kb-right', name: 'Teclado · versus P2' },
  { id: 'pad', name: 'Controle' },
];
const INK = 0x10223a;

export class RemapScene extends Phaser.Scene {
  private t = 0;
  private row = 0;
  private waiting = false;
  private panel?: Phaser.GameObjects.Container;
  lastData: { from?: string } = {};

  constructor() {
    super('remap');
  }

  init(data: { from?: string }): void {
    this.lastData = data;
    this.row = 0;
    this.waiting = false;
  }

  private get target(): Target {
    return TARGETS[this.t];
  }

  private get acts(): string[] {
    return this.target.id === 'pad' ? PAD_ACTS : KEY_ACTS.filter((a) => KEY_LAYOUTS[this.target.id as DeviceId]?.[a]);
  }

  private current(): Partial<Record<string, number[]>> {
    const id = this.target.id;
    return id === 'pad' ? merged(PAD_DEFAULT, settings().pad) : merged(KEY_LAYOUTS[id] as Layout, settings().keys?.[id]);
  }

  create(): void {
    backdrop(this, 'TROCAR BOTÕES');
    const P = VIEW.portrait;
    const HH = this.scale.height;
    const by = P ? HH - 150 : 668;
    hotkey(this, pillButton(this, P ? 330 : 400, by, 'PADRÃO', () => this.reset(), 240, 0xe7eef2).setScale(P ? 1.7 : 0.85), 'R', PAD.Y, () => this.reset(), { when: () => !this.waiting });
    hotkey(this, pillButton(this, P ? 960 : W - 170, by, '◀  VOLTAR', () => this.back(), 230, 0xffe066).setScale(P ? 1.7 : 1), 'ESC', PAD.B, () => this.back(), { when: () => !this.waiting });
    if (!P)
      this.add
        .text(W / 2 - 60, 612, '↑ ↓ ação  ·  Enter trocar  ·  Q / E (LB / RB) teclado ou controle  ·  R padrão  ·  Esc voltar', { fontFamily: BODY_FONT, fontSize: '15px', color: '#fff7dc' })
        .setOrigin(0.5);
    const kb = this.input.keyboard!;
    kb.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.input.gamepad?.on('down', (_p: Phaser.Input.Gamepad.Gamepad, b: Phaser.Input.Gamepad.Button) => this.onPad(b.index));
    this.draw();
  }

  private onKey(e: KeyboardEvent): void {
    if (this.waiting) {
      e.preventDefault?.();
      if (e.keyCode === 27) return this.stopWaiting();
      if (this.target.id === 'pad') return;
      if (RESERVED.has(e.keyCode)) return;
      this.assign(e.keyCode);
      return;
    }
    const k = e.keyCode;
    if (k === 38 || k === 87) this.move(-1);
    else if (k === 40 || k === 83) this.move(1);
    else if (k === 13 || k === 32) this.startWaiting();
    else if (k === 81) this.switchTarget(-1);
    else if (k === 69) this.switchTarget(1);
  }

  private onPad(i: number): void {
    if (this.waiting) {
      if (this.target.id === 'pad' && i !== 9) this.assign(i);
      else if (i === 9) this.stopWaiting();
      return;
    }
    if (i === 12) this.move(-1);
    else if (i === 13) this.move(1);
    else if (i === 0) this.startWaiting();
    else if (i === 4) this.switchTarget(-1);
    else if (i === 5) this.switchTarget(1);
  }

  private move(d: number): void {
    this.row = Phaser.Math.Wrap(this.row + d, 0, this.acts.length);
    sfx('select');
    this.draw();
  }

  private switchTarget(d: number): void {
    this.t = Phaser.Math.Wrap(this.t + d, 0, TARGETS.length);
    this.row = 0;
    sfx('select');
    this.draw();
  }

  private startWaiting(): void {
    // A tecla que abriu a espera não vale como a nova.
    this.time.delayedCall(0, () => {
      this.waiting = true;
      this.draw();
    });
  }

  private stopWaiting(): void {
    this.waiting = false;
    this.draw();
  }

  private assign(code: number): void {
    const act = this.acts[this.row];
    const id = this.target.id;
    if (id === 'pad') setSetting('pad', bind(PAD_DEFAULT, settings().pad, act as PadAct, code));
    else setSetting('keys', { ...settings().keys, [id]: bind(KEY_LAYOUTS[id] as Layout, settings().keys?.[id], act as KeyAct, code) });
    this.waiting = false;
    sfx('pick');
    this.draw();
  }

  private reset(): void {
    const id = this.target.id;
    if (id === 'pad') setSetting('pad', {});
    else {
      const k = { ...settings().keys };
      delete k[id];
      setSetting('keys', k);
    }
    sfx('select');
    this.draw();
  }

  private back(): void {
    if (this.waiting) return this.stopWaiting();
    this.scene.start('settings', { from: this.lastData.from });
  }

  private draw(): void {
    this.panel?.destroy();
    const P = VIEW.portrait;
    const HH = this.scale.height;
    const pw = P ? W - 100 : 900;
    const px = (W - pw) / 2;
    const top = P ? 300 : 110;
    const acts = this.acts;
    const rowH = P ? Math.min(110, (HH - top - 520) / acts.length) : Math.min(46, 420 / acts.length);
    const fs = P ? 40 : 21;
    const items: Phaser.GameObjects.GameObject[] = [];
    // Teclado / controle: ◀ nome ▶
    const head = noTr(this.add.text(pw / 2, 0, '', { fontFamily: FONT, fontSize: `${P ? 46 : 26}px`, color: '#ffe066', stroke: '#10223a', strokeThickness: 7 }).setOrigin(0.5)).setText(tr(this.target.name));
    items.push(head);
    for (const d of [-1, 1]) {
      const a = this.add
        .text(pw / 2 + d * (head.width / 2 + (P ? 70 : 44)), 0, d < 0 ? '◀' : '▶', { fontFamily: FONT, fontSize: `${P ? 52 : 30}px`, color: '#fff7dc', stroke: '#10223a', strokeThickness: 7 })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.switchTarget(d));
      items.push(a);
    }
    const y0 = P ? 80 : 40;
    const bg = this.add.graphics();
    bg.fillStyle(INK, 0.92).fillRoundedRect(0, y0, pw, acts.length * rowH + 24, 18);
    bg.lineStyle(3, 0xfff7dc, 0.7).strokeRoundedRect(0, y0, pw, acts.length * rowH + 24, 18);
    items.push(bg);
    const cur = this.current();
    const pad = this.target.id === 'pad';
    acts.forEach((a, i) => {
      const y = y0 + 12 + i * rowH;
      const on = i === this.row;
      if (on) {
        const hl = this.add.graphics();
        hl.fillStyle(this.waiting ? 0xb46bff : 0x2a5bb8, 0.6).fillRoundedRect(8, y, pw - 16, rowH - 4, 10);
        items.push(hl);
      }
      items.push(
        this.add
          .zone(pw / 2, y + rowH / 2, pw - 16, rowH - 4)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => {
            if (this.waiting) return;
            this.row = i;
            this.startWaiting();
          }),
      );
      items.push(this.add.text(24, y + rowH / 2, ACT_LABEL[a as KeyAct], { fontFamily: FONT, fontSize: `${fs}px`, color: on ? '#ffe066' : '#fff7dc' }).setOrigin(0, 0.5));
      const keys = (cur[a] ?? []).map((c) => (pad ? (PAD_NAME[c] ?? `#${c}`) : keyName(c))).join('  /  ');
      const label = on && this.waiting ? tr(pad ? 'aperte o botão novo…' : 'aperte a tecla nova… (Esc cancela)') : keys;
      items.push(noTr(this.add.text(pw - 24, y + rowH / 2, '', { fontFamily: FONT, fontSize: `${fs}px`, color: on && this.waiting ? '#e8d4ff' : '#9fe8ff' }).setOrigin(1, 0.5)).setText(label));
    });
    this.panel = this.add.container(px, top, items);
  }
}
