import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, W, hasKeyboard, wantsTouchControls } from '../config';
import { KEY_LAYOUTS, connectedPads, type DeviceId } from '../game/controls';
import { ACT_LABEL, KEY_ACTS, PAD_ACTS, PAD_DEFAULT, PAD_NAME, RESERVED, bind, keyName, merged, type KeyAct, type Layout, type PadAct } from '../game/remap';
import { setSetting, settings, sfx } from '../game/settings';
import { boxTr, noTr, tr } from '../i18n';
import { backdrop } from '../ui/backdrop';
import { pillButton } from '../ui/devices';
import { fpx, tapSize } from '../ui/fit';
import { hintFor } from '../ui/hint';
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
/** As setas finas não existem na fonte do jogo: usa as cheias. */
const solid = (s: string) => s.replace(/[←→↑↓]/g, (a) => ({ '←': '◀', '→': '▶', '↑': '▲', '↓': '▼' })[a]!);

export class RemapScene extends Phaser.Scene {
  private t = 0;
  private row = 0;
  private waiting = false;
  /** Começo da área livre, abaixo do título. */
  private top = 100;
  private panel?: Phaser.GameObjects.Container;
  /** Aparelho que dá para configurar agora: sem teclado nem controle, só o aviso. */
  private ready = true;
  lastData: { from?: string } = {};

  constructor() {
    super('remap');
  }

  init(data: { from?: string; t?: number; row?: number }): void {
    this.lastData = { from: data.from };
    // Sem teclado, abre no controle.
    this.t = data.t ?? (hasKeyboard() ? this.t : TARGETS.length - 1);
    this.row = data.row ?? 0;
    this.waiting = false;
  }

  /** Girou: mesmo teclado/controle e mesma linha. Esperando a tecla nova, o giro espera. */
  keep(): object | null {
    return this.waiting ? null : { t: this.t, row: this.row };
  }

  private canRemap(): boolean {
    return hasKeyboard() || connectedPads(this).length > 0;
  }

  /** Ligou um teclado ou controle com o aviso na tela: mostra a lista. */
  update(): void {
    if (this.canRemap() !== this.ready) this.draw();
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
    this.top = backdrop(this, 'TROCAR BOTÕES').top;
    const P = VIEW.portrait;
    const HH = this.scale.height;
    const by = P ? HH - 150 : 668;
    hotkey(this, pillButton(this, P ? 330 : 400, by, 'PADRÃO', () => this.reset(), 240, 0xe7eef2).setScale(P ? 1.7 : 0.85), 'R', PAD.Y, () => this.reset(), { when: () => !this.waiting });
    hotkey(this, pillButton(this, P ? 960 : W - 170, by, '◀  VOLTAR', () => this.back(), 230, 0xffe066).setScale(P ? 1.7 : 1), 'ESC', PAD.B, () => this.back(), { when: () => !this.waiting });
    if (!P)
      hintFor(boxTr(this.add.text(W / 2 - 60, 612, '', { fontFamily: BODY_FONT, fontSize: fpx(15), color: '#fff7dc' }).setOrigin(0.5), 800), {
        kb: '▲ ▼ ação  ·  Enter trocar  ·  Q / E teclado ou controle  ·  R padrão  ·  Esc voltar',
        pad: '▲ ▼ ação  ·  A trocar  ·  LB / RB teclado ou controle  ·  Y padrão  ·  B voltar',
        touch: '',
      });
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
    if (!this.ready) return;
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
    this.ready = this.canRemap();
    const P = VIEW.portrait;
    const HH = this.scale.height;
    // Toque deitado: duas colunas, com linhas do tamanho do dedo.
    const wide = !P && wantsTouchControls();
    const pw = P ? W - 100 : wide ? 1160 : 900;
    const px = (W - pw) / 2;
    const top = P ? this.top + 60 : wide ? 118 : 110;
    const acts = this.acts;
    const perCol = wide ? 5 : acts.length;
    const cols = Math.ceil(acts.length / perCol);
    const cw = pw / cols;
    const rowH = P ? Math.min(170, (HH - top - 420) / acts.length) : wide ? 80 : Math.min(46, 420 / acts.length);
    const fs = P ? fpx(40) : wide ? '26px' : fpx(21);
    const items: Phaser.GameObjects.GameObject[] = [];
    // Teclado / controle: ◀ nome ▶
    const head = noTr(this.add.text(pw / 2, 0, '', { fontFamily: FONT, fontSize: P ? '54px' : wide ? '30px' : '26px', color: '#ffe066', stroke: '#10223a', strokeThickness: 7 }).setOrigin(0.5)).setText(tr(this.target.name));
    boxTr(head, pw - 2 * tapSize(56) - 60);
    if (!this.ready) {
      head.destroy();
      const h = P ? 420 : 240;
      const bg = this.add.graphics();
      bg.fillStyle(INK, 0.92).fillRoundedRect(0, 0, pw, h, 18).lineStyle(3, 0xfff7dc, 0.7).strokeRoundedRect(0, 0, pw, h, 18);
      const msg = this.add
        .text(pw / 2, h / 2, 'Conecte um teclado ou controle', { fontFamily: FONT, fontSize: P ? fpx(56) : '38px', color: '#fff7dc', align: 'center', wordWrap: { width: pw - 80 } })
        .setOrigin(0.5);
      this.panel = this.add.container(px, (top + (P ? HH - 260 : 630) - h) / 2, [bg, msg]);
      return;
    }
    items.push(head);
    const tap = tapSize(56);
    for (const d of [-1, 1]) {
      const a = this.add
        .text(pw / 2 + d * (head.width / 2 + Math.max(P ? 70 : 44, tap / 2 + 10)), 0, d < 0 ? '◀' : '▶', { fontFamily: FONT, fontSize: `${P ? 52 : 30}px`, color: '#fff7dc', stroke: '#10223a', strokeThickness: 7 })
        .setOrigin(0.5);
      const hit = this.add.zone(a.x, 0, tap, tap).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.switchTarget(d));
      items.push(a, hit);
    }
    const y0 = Math.max(P ? 80 : 40, wide || P ? tap / 2 + 8 : 0);
    const bg = this.add.graphics();
    bg.fillStyle(INK, 0.92).fillRoundedRect(0, y0, pw, perCol * rowH + 24, 18);
    bg.lineStyle(3, 0xfff7dc, 0.7).strokeRoundedRect(0, y0, pw, perCol * rowH + 24, 18);
    items.push(bg);
    const cur = this.current();
    const pad = this.target.id === 'pad';
    const lines: Array<[Phaser.GameObjects.Text, Phaser.GameObjects.Text]> = [];
    acts.forEach((a, i) => {
      const x = Math.floor(i / perCol) * cw;
      const y = y0 + 12 + (i % perCol) * rowH;
      const on = i === this.row;
      if (on) {
        const hl = this.add.graphics();
        hl.fillStyle(this.waiting ? 0xb46bff : 0x2a5bb8, 0.6).fillRoundedRect(x + 8, y, cw - 16, rowH - 4, 10);
        items.push(hl);
      }
      items.push(
        this.add
          .zone(x + cw / 2, y + rowH / 2, cw - 16, rowH - 4)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => {
            if (this.waiting) return;
            this.row = i;
            this.startWaiting();
          }),
      );
      const name = noTr(this.add.text(x + 24, y + rowH / 2, '', { fontFamily: FONT, fontSize: fs, color: on ? '#ffe066' : '#fff7dc' }).setOrigin(0, 0.5)).setText(tr(ACT_LABEL[a as KeyAct]));
      const keys = (cur[a] ?? []).map((c) => (pad ? (PAD_NAME[c] ?? `#${c}`) : solid(tr(keyName(c))))).join('  /  ');
      const label = on && this.waiting ? tr(pad ? 'aperte o botão novo…' : 'aperte a tecla nova… (Esc cancela)') : keys;
      const val = noTr(this.add.text(x + cw - 24, y + rowH / 2, '', { fontFamily: FONT, fontSize: fs, color: on && this.waiting ? '#e8d4ff' : '#9fe8ff' }).setOrigin(1, 0.5)).setText(label);
      items.push(name, val);
      // O aviso de espera é comprido: encolhe sozinho, sem mudar a letra da lista.
      if (on && this.waiting) boxTr(val, cw - name.width - 80);
      else lines.push([name, val]);
    });
    // Todas as linhas com a mesma letra: a que cabe na mais comprida.
    const fit = Math.min(1, ...lines.map(([n, v]) => (cw - 78) / (n.width + v.width)));
    if (fit < 1) lines.flat().forEach((t) => t.setFontSize(Math.floor(parseFloat(fs) * fit)));
    this.panel = this.add.container(px, top, items);
  }
}
