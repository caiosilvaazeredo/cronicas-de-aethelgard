import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, W, hasKeyboard, wantsTouchControls } from '../config';
import { DEVICES, connectedPads, padOrdinal, type DeviceId } from '../game/controls';
import { backdrop } from '../ui/backdrop';
import { isFreePlay } from '../game/progress';
import { askName, nameMode, nameModes, playerName, setNameMode, tempName } from '../game/names';
import {
  PLAYER_TINT,
  gamepadArt,
  gestureArt,
  keyboardArt,
  panel,
  phoneArt,
  pillButton,
  playerBadge,
} from '../ui/devices';
import { hotkey, PAD } from '../ui/hotkey';
import { makeUpgradeIcons } from './ShopScene';

type Mode = 'story' | 'versus';

const STORY_DEVICES: DeviceId[] = ['kb-full', 'pad0', 'pad1', 'touch', 'gesture'];
const VERSUS_DEVICES: DeviceId[] = ['kb-left', 'kb-right', 'pad0', 'pad1', 'touch', 'gesture', 'cpu'];

/**
 * Tela de escolha de controle: uma coluna por jogador com ◀ ▶ para trocar o dispositivo.
 * Controles não conectados aparecem cinza na bandeja de baixo e não podem ser escolhidos.
 */
export class ControlsScene extends Phaser.Scene {
  private mode: Mode = 'story';
  private choice: DeviceId[] = [];
  private columns: Phaser.GameObjects.Container[] = [];
  private tray?: Phaser.GameObjects.Container;
  private padCount = -1;
  private prevPad: Array<{ l: boolean; r: boolean; a: boolean; b: boolean; x: boolean }> = [];

  constructor() {
    super('controls');
  }

  lastData: { mode?: Mode; devices?: DeviceId[]; level?: number } = {};
  private level = 0;

  init(data: { mode?: Mode; devices?: DeviceId[]; level?: number }): void {
    this.lastData = data;
    this.level = data.level ?? 0;
    this.mode = data.mode ?? 'story';
    this.columns = [];
    this.tray = undefined;
    this.padCount = -1;
    this.prevPad = [];
    // Escolha guardada que não vale mais (ex.: teclado no celular sem teclado): volta ao padrão.
    this.choice = data.devices && data.devices.every((d) => this.enabled(d)) ? data.devices : this.defaults();
  }

  private get players(): number {
    return this.mode === 'story' ? 1 : 2;
  }

  private get list(): DeviceId[] {
    return this.mode === 'story' ? STORY_DEVICES : VERSUS_DEVICES;
  }

  private enabled(d: DeviceId): boolean {
    const ord = padOrdinal(d);
    if (ord !== null) return connectedPads(this).length > ord;
    if (d === 'touch') return wantsTouchControls();
    if (d.startsWith('kb')) return hasKeyboard();
    return true;
  }

  /** Dispositivos que o jogador i pode escolher agora (o toque pode ser dividido entre os dois). */
  private options(i: number): DeviceId[] {
    return this.list.filter(
      (d) =>
        this.enabled(d) &&
        // O computador só joga como P2.
        (d !== 'cpu' || i === 1) &&
        (d === 'touch' || !this.choice.some((c, j) => j !== i && c === d)) &&
        // Gestos usam a tela inteira: não dá para dividir com os botões de toque.
        !(d === 'gesture' && this.choice.some((c, j) => j !== i && c === 'touch')) &&
        !(d === 'touch' && this.choice.some((c, j) => j !== i && c === 'gesture')),
    );
  }

  private defaults(): DeviceId[] {
    const pads = connectedPads(this).length;
    const touch = wantsTouchControls();
    if (this.mode === 'story') return [pads > 0 ? 'pad0' : touch ? 'touch' : 'kb-full'];
    if (pads >= 2) return ['pad0', 'pad1'];
    if (touch && pads === 0) return ['touch', 'touch'];
    return ['kb-left', pads === 1 ? 'pad0' : 'kb-right'];
  }

  create(): void {
    // Ícones do Empório também aparecem no Loadout, que sempre vem depois desta tela.
    makeUpgradeIcons(this);
    backdrop(this, 'ESCOLHA O CONTROLE');

    const P = VIEW.portrait;
    const HH = this.scale.height;
    this.add
      .text(W / 2, P ? this.layout().help : 512, 'Controle não aparece? Conecte e aperte qualquer botão nele.  ·  Nome: ◀ ▶ ou ✎ (teclas N / M, botão X)', {
        fontFamily: BODY_FONT,
        fontSize: P ? '34px' : '18px',
        color: '#fff7dc',
        wordWrap: { width: P ? W - 100 : 1100 },
        align: 'center',
      })
      .setOrigin(0.5);

    if (P) {
      hotkey(this, pillButton(this, W / 2 - 290, HH - 150, '◀  VOLTAR', () => this.back(), 230).setScale(1.7), 'ESC', PAD.B).setDepth(5);
      hotkey(this, pillButton(this, W / 2 + 270, HH - 150, 'CONFIRMAR  ▶', () => this.confirm(), 250, 0xffe066).setScale(1.7), 'ENTER', PAD.A).setDepth(5);
    } else {
      hotkey(this, pillButton(this, 160, 668, '◀  VOLTAR', () => this.back(), 230), 'ESC', PAD.B).setDepth(5);
      hotkey(this, pillButton(this, W - 170, 668, 'CONFIRMAR  ▶', () => this.confirm(), 250, 0xffe066), 'ENTER', PAD.A).setDepth(5);
    }

    const kb = this.input.keyboard!;
    if (this.mode === 'story') {
      kb.on('keydown-A', () => this.cycle(0, -1));
      kb.on('keydown-LEFT', () => this.cycle(0, -1));
      kb.on('keydown-D', () => this.cycle(0, 1));
      kb.on('keydown-RIGHT', () => this.cycle(0, 1));
    } else {
      kb.on('keydown-A', () => this.cycle(0, -1));
      kb.on('keydown-D', () => this.cycle(0, 1));
      kb.on('keydown-LEFT', () => this.cycle(1, -1));
      kb.on('keydown-RIGHT', () => this.cycle(1, 1));
    }
    kb.on('keydown-N', () => this.cycleName(0, 1));
    kb.on('keydown-M', () => this.cycleName(1, 1));
    kb.on('keydown-ENTER', () => this.confirm());
    kb.on('keydown-SPACE', () => this.confirm());
    kb.on('keydown-ESC', () => this.back());

    this.refresh();
  }

  update(): void {
    // Controle conectado/desconectado: atualiza a tela.
    const pads = connectedPads(this);
    if (pads.length !== this.padCount) {
      this.padCount = pads.length;
      this.choice = this.choice.map((c, i) => (this.enabled(c) ? c : this.options(i)[0] ?? (wantsTouchControls() ? 'touch' : 'kb-full')));
      this.refresh();
    }
    pads.forEach((pad, k) => {
      const b = (i: number) => !!pad.buttons[i]?.pressed;
      const ax = pad.axes[0]?.getValue() ?? 0;
      const st = { l: b(14) || ax < -0.5, r: b(15) || ax > 0.5, a: b(0) || b(9), b: b(1), x: b(2) };
      const prev = this.prevPad[k] ?? { l: false, r: false, a: false, b: false, x: false };
      // O controle mexe na coluna de quem já o escolheu; senão, na coluna do seu número.
      const own = this.choice.findIndex((c) => padOrdinal(c) === k);
      const col = own !== -1 ? own : Math.min(k, this.players - 1);
      if (st.l && !prev.l) this.cycle(col, -1);
      if (st.r && !prev.r) this.cycle(col, 1);
      if (st.a && !prev.a) this.confirm();
      if (st.b && !prev.b) this.back();
      if (st.x && !prev.x) this.cycleName(col, 1);
      this.prevPad[k] = st;
    });
  }

  private cycle(i: number, dir: number): void {
    if (i >= this.players || this.typing) return;
    const opts = this.options(i);
    if (opts.length === 0) return;
    const at = opts.indexOf(this.choice[i]);
    this.choice[i] = opts[Phaser.Math.Wrap(at + dir, 0, opts.length)];
    this.refresh();
  }

  /**
   * Em pé: painéis (1 ou 2), a dica e a bandeja de dispositivos, centralizados no espaço entre o
   * título e os botões de baixo. A escala dos painéis deixa as setas ◀ ▶ dentro da tela.
   */
  private layout(): { sc: number; col: (i: number) => number; help: number; tray: number } {
    const HH = this.scale.height;
    const top = 250;
    const bottom = HH - 260;
    // Dois jogadores: os dois painéis empilhados cabem na altura livre (descontando dica e bandeja).
    const sc = Math.min(1.95, (W - 40) / 630, this.players === 1 ? 9 : (bottom - top - 420 - 50) / (2 * 340));
    const colH = 340 * sc;
    const gapCols = 50;
    const colsH = this.players * colH + (this.players - 1) * gapCols;
    const helpH = 120;
    const trayH = 112 * 1.6;
    const gap = 60;
    const total = colsH + gap + helpH + gap + trayH;
    const start = top + Math.max(0, (bottom - top - total) / 2);
    const help = start + colsH + gap + helpH / 2;
    return { sc, col: (i) => start + colH / 2 + i * (colH + gapCols), help, tray: help + helpH / 2 + gap + trayH / 2 };
  }

  private refresh(): void {
    this.columns.forEach((c) => c.destroy());
    this.columns = [];
    for (let i = 0; i < this.players; i++) this.columns.push(this.column(i));
    this.tray?.destroy();
    this.tray = this.buildTray();
  }

  private column(i: number): Phaser.GameObjects.Container {
    // Monta em coordenadas locais e posiciona/escala o grupo (lado a lado deitado, empilhado em pé).
    const cx = 0;
    const cy = 0;
    const P = VIEW.portrait;
    const px = P ? W / 2 : this.players === 1 ? W / 2 : i === 0 ? W / 2 - 300 : W / 2 + 300;
    const L = P ? this.layout() : undefined;
    const py = L ? L.col(i) : 300;
    const sc = L ? L.sc : 1;
    const d = this.choice[i];
    const info = DEVICES[d];
    const items: Phaser.GameObjects.GameObject[] = [panel(this, cx, cy, 500, 340)];

    let art: Phaser.GameObjects.Container;
    if (info.kind === 'keyboard') {
      const half = d === 'kb-left' ? 'left' : d === 'kb-right' ? 'right' : 'full';
      art = keyboardArt(this, cx, cy - 30, half, PLAYER_TINT[i], PLAYER_TINT[i]);
    } else if (info.kind === 'gamepad') {
      art = gamepadArt(this, cx, cy - 26, PLAYER_TINT[i]);
    } else if (info.kind === 'gesture') {
      art = gestureArt(this, cx, cy - 30, true);
    } else if (info.kind === 'cpu') {
      art = this.add.container(cx, cy - 34, [
        this.add.image(0, 0, 'skull_avatar').setScale(0.5).setTint(0xffd0d0),
        this.add.text(0, 62, 'CPU', { fontFamily: FONT, fontSize: '28px', color: '#ffffff', stroke: '#10223a', strokeThickness: 7 }).setOrigin(0.5),
      ]);
    } else {
      art = phoneArt(this, cx, cy - 30);
    }
    items.push(art);
    items.push(playerBadge(this, cx - 210, cy - 132, i + 1));
    items.push(
      this.add
        .text(cx, cy + 82, info.name, { fontFamily: FONT, fontSize: '26px', color: '#10223a' })
        .setOrigin(0.5),
    );
    items.push(
      this.add
        .text(cx, cy + 116, info.detail, { fontFamily: BODY_FONT, fontSize: '19px', color: '#3c5368' })
        .setOrigin(0.5),
    );
    // Setas para trocar.
    for (const dir of [-1, 1]) {
      const a = this.add
        .text(cx + dir * 285, cy - 26, dir < 0 ? '◀' : '▶', {
          fontFamily: FONT,
          fontSize: '46px',
          color: '#fff7dc',
          stroke: '#10223a',
          strokeThickness: 8,
        })
        .setOrigin(0.5)
        .setPadding(16)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.cycle(i, dir));
      items.push(a);
    }
    // Nome do jogador: ◀ padrão / Steam / novo ▶ e lápis para digitar (tecla N para o P1, M para o P2).
    const ny = cy + 148;
    const plate = this.add.graphics();
    plate.fillStyle(0x10223a, 1).fillRoundedRect(cx - 220, ny - 18, 440, 36, 10);
    items.push(plate);
    const mode = nameMode(i);
    const tag = mode === 'steam' ? 'STEAM' : mode === 'temp' ? 'NOVO' : 'PADRÃO';
    items.push(
      this.add.text(cx - 206, ny, tag, { fontFamily: FONT, fontSize: '14px', color: '#8fd9ff' }).setOrigin(0, 0.5),
      this.add.text(cx + 10, ny, playerName(i), { fontFamily: FONT, fontSize: '20px', color: '#fff7dc' }).setOrigin(0.5),
    );
    for (const dir of [-1, 1]) {
      items.push(
        this.add
          .text(cx + dir * 120 + 10, ny, dir < 0 ? '◀' : '▶', { fontFamily: FONT, fontSize: '18px', color: '#ffe066' })
          .setOrigin(0.5)
          .setPadding(10)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => this.cycleName(i, dir)),
      );
    }
    items.push(
      this.add
        .text(cx + 196, ny, '✎', { fontFamily: 'Arial, sans-serif', fontSize: '22px', color: '#ffe066' })
        .setOrigin(0.5)
        .setPadding(10)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => void this.typeName(i)),
    );
    return this.add.container(px, py, items).setScale(sc);
  }

  /** Bandeja com todos os dispositivos: cinza quando não conectado. */
  private buildTray(): Phaser.GameObjects.Container {
    const cy = 0;
    const P = VIEW.portrait;
    const slots: Array<{ ids: DeviceId[]; label: string; art: (x: number, y: number, on: boolean) => Phaser.GameObjects.Container }> = [
      {
        ids: this.mode === 'story' ? ['kb-full'] : ['kb-left', 'kb-right'],
        label: 'Teclado',
        art: (x, y) => keyboardArt(this, x, y, this.mode === 'story' ? 'full' : 'both'),
      },
      { ids: ['pad0'], label: 'Controle 1', art: (x, y, on) => gamepadArt(this, x, y, 0x5a6472, on) },
      { ids: ['pad1'], label: 'Controle 2', art: (x, y, on) => gamepadArt(this, x, y, 0x5a6472, on) },
      { ids: ['touch'], label: 'Toque', art: (x, y, on) => phoneArt(this, x, y, on) },
      { ids: ['gesture'], label: 'Gestos/Mouse', art: (x, y, on) => gestureArt(this, x, y, on) },
    ];
    const g = this.add.graphics();
    const tw = 750;
    g.fillStyle(0x10223a, 0.9).fillRoundedRect(-tw / 2 - 4, cy - 52, tw + 8, 112, 22);
    g.fillStyle(0xe7eef2, 0.95).fillRoundedRect(-tw / 2, cy - 48, tw, 104, 18);
    const items: Phaser.GameObjects.GameObject[] = [g];
    slots.forEach((s, k) => {
      const x = -tw / 2 + 75 + k * 150;
      const on = s.ids.some((id) => this.enabled(id));
      const art = s.art(x, cy - 10, on).setScale(0.3).setAlpha(on ? 1 : 0.4);
      items.push(art);
      items.push(
        this.add
          .text(x, cy + 34, s.label, {
            fontFamily: FONT,
            fontSize: '15px',
            color: on ? '#10223a' : '#9aa3ad',
          })
          .setOrigin(0.5),
      );
      // Números de quem escolheu este dispositivo.
      const owners = this.choice.map((c, i) => (s.ids.includes(c) ? i : -1)).filter((i) => i >= 0);
      owners.forEach((o, n) => items.push(playerBadge(this, x - 40 + n * 26 + (owners.length === 1 ? 14 : 0), cy - 44, o + 1, 11)));
    });
    return this.add.container(W / 2, P ? this.layout().tray : 584, items).setScale(P ? 1.6 : 0.9);
  }

  /** ◀ ▶ no nome: padrão → Steam (se houver) → novo (abre a caixa para digitar). */
  private cycleName(i: number, dir: number): void {
    if (this.typing) return;
    const modes = nameModes();
    const at = modes.indexOf(nameMode(i));
    const next = modes[Phaser.Math.Wrap(at + dir, 0, modes.length)];
    if (next === 'temp' && !tempName(i)) {
      void this.typeName(i);
      return;
    }
    setNameMode(i, next);
    this.refresh();
  }

  private typing = false;

  private async typeName(i: number): Promise<void> {
    if (this.typing) return;
    this.typing = true;
    // Deixa as teclas chegarem na caixa de texto (o jogo costuma capturar WASD/espaço).
    this.input.keyboard?.disableGlobalCapture();
    const name = await askName(`NOME DO JOGADOR ${i + 1}`, tempName(i) || '');
    this.input.keyboard?.enableGlobalCapture();
    this.typing = false;
    if (name) setNameMode(i, 'temp', name);
    if (this.scene.isActive()) this.refresh();
  }

  private confirm(): void {
    if (this.typing) return;
    this.scene.start('howto', { mode: this.mode, devices: [...this.choice], level: this.level });
  }

  private back(): void {
    if (this.typing) return;
    if (this.mode === 'story' && !isFreePlay()) this.scene.start('slots');
    else this.scene.start('menu', { stage: 'modes', level: this.level });
  }
}

