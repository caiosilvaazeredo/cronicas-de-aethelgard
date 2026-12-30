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
import { compact, cssScale, fpx, scaledPx, tapSize } from '../ui/fit';
import { hintFor } from '../ui/hint';
import { hotkey, PAD } from '../ui/hotkey';
import { boxTr } from '../i18n';
import { makeUpgradeIcons } from './ShopScene';

type Mode = 'story' | 'versus';

/** Altura do painel do jogador sem a placa do nome, na arrumação para tela pequena. */
const BASE_H = 300;
/** Menor altura da placa do nome (cabe a origem em cima e o nome embaixo). */
const PLATE_H = 56;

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
  /** Começo da área livre, abaixo do título. */
  private top = 100;
  private prevPad: Array<{ l: boolean; r: boolean; a: boolean; b: boolean; x: boolean }> = [];

  constructor() {
    super('controls');
  }

  lastData: { mode?: Mode; devices?: DeviceId[]; level?: number } = {};
  private level = 0;

  init(data: { mode?: Mode; devices?: DeviceId[]; level?: number }): void {
    this.lastData = { mode: data.mode, level: data.level, devices: data.devices };
    this.level = data.level ?? 0;
    this.mode = data.mode ?? 'story';
    this.columns = [];
    this.tray = undefined;
    this.padCount = -1;
    this.prevPad = [];
    // Escolha guardada que não vale mais (ex.: teclado no celular sem teclado): volta ao padrão.
    this.choice = data.devices && data.devices.every((d) => this.enabled(d)) ? [...data.devices] : this.defaults();
  }

  /** Girou: mantém a troca feita aqui. Com a caixa do nome aberta, o giro espera. */
  keep(): object | null {
    return this.typing ? null : { devices: [...this.choice] };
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
    this.top = backdrop(this, 'ESCOLHA O CONTROLE').top;

    const P = VIEW.portrait;
    const HH = this.scale.height;
    const devices = 'Controle não aparece? Aperte um botão nele.';
    hintFor(
      this.add
        .text(W / 2, P ? this.layout().help : this.roomy ? 519 : 512, '', { fontFamily: BODY_FONT, fontSize: P ? fpx(34) : fpx(18), color: '#fff7dc', wordWrap: { width: P ? W - 100 : 1100 }, align: 'center' })
        .setOrigin(0.5),
      { kb: devices, pad: devices, touch: 'Toque em ◀ ▶ para trocar. ✎ muda o nome.' },
    );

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

  /** Tela pequena, de toque ou em pé: a placa do nome tem o tamanho do dedo. */
  private get roomy(): boolean {
    return VIEW.portrait || compact() || wantsTouchControls();
  }

  /**
   * Em pé: painéis (1 ou 2), a dica e a bandeja de dispositivos, centralizados no espaço entre o
   * título e os botões de baixo. `air` = altura a mais de cada painel (px dele), quando sobra tela.
   */
  private layout(): { sc: number; air: number; col: (i: number) => number; help: number; tray: number } {
    const HH = this.scale.height;
    const bottom = HH - 240;
    const helpH = Math.max(110, 34 / cssScale());
    const trayH = 112 * 1.6;
    const gap = 50;
    const n = this.players;
    const room = bottom - this.top - (n - 1) * gap - gap - helpH - gap - trayH;
    // Altura do painel = BASE_H * escala + a placa do nome (que não depende da escala).
    const sc = Math.min(2.38, (room / n - tapSize(56)) / BASE_H, room / n / (BASE_H + PLATE_H));
    const bare = BASE_H * sc + Math.max(tapSize(56), PLATE_H * sc);
    const air = Phaser.Math.Clamp((room / n - bare) / sc, 0, 150);
    const colH = bare + air * sc;
    const start = this.top + Math.max(0, (room - n * colH) / 2);
    const help = start + n * colH + (n - 1) * gap + gap + helpH / 2;
    return { sc, air, col: (i) => start + colH / 2 + i * (colH + gap), help, tray: help + helpH / 2 + gap + trayH / 2 };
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
    const sc = L ? L.sc : 1;
    const roomy = this.roomy;
    // Placa do nome: 36 no computador; nas outras telas, do tamanho do dedo depois da escala.
    const plateH = roomy ? Math.max(compact() ? 77 : PLATE_H, tapSize(56) / sc) : 36;
    const air = L ? L.air : 0;
    const h = roomy ? BASE_H + air + plateH : 340;
    const py = L ? L.col(i) : roomy ? 112 + h / 2 : 300;
    /** Altura a partir do topo do painel. */
    const at = (y: number) => y - h / 2;
    const artY = roomy ? at(134 + air * 0.45) : -30;
    const d = this.choice[i];
    const info = DEVICES[d];
    const items: Phaser.GameObjects.GameObject[] = [panel(this, cx, cy, 500, h)];

    let art: Phaser.GameObjects.Container;
    if (info.kind === 'keyboard') {
      const half = d === 'kb-left' ? 'left' : d === 'kb-right' ? 'right' : 'full';
      art = keyboardArt(this, cx, artY, half, PLAYER_TINT[i], PLAYER_TINT[i]);
    } else if (info.kind === 'gamepad') {
      art = gamepadArt(this, cx, artY + 4, PLAYER_TINT[i]);
    } else if (info.kind === 'gesture') {
      art = gestureArt(this, cx, artY, true);
    } else if (info.kind === 'cpu') {
      art = this.add.container(cx, artY - 4, [
        this.add.image(0, 0, 'skull_avatar').setScale(0.5).setTint(0xffd0d0),
        this.add.text(0, 62, 'CPU', { fontFamily: FONT, fontSize: '28px', color: '#ffffff', stroke: '#10223a', strokeThickness: 7 }).setOrigin(0.5),
      ]);
    } else {
      art = phoneArt(this, cx, artY);
    }
    items.push(art.setScale(1 + air / 1000));
    items.push(playerBadge(this, cx - 210, at(38), i + 1));
    const small = (base: number, min: number) => `${roomy ? scaledPx(base, sc, min, 2.2) : base}px`;
    items.push(
      boxTr(this.add.text(cx, roomy ? at(229 + air) : 82, info.name, { fontFamily: FONT, fontSize: small(26, 11), color: '#10223a' }).setOrigin(0.5), 460),
      boxTr(this.add.text(cx, roomy ? at(263 + air) : 116, info.detail, { fontFamily: BODY_FONT, fontSize: small(19, 12), color: '#3c5368' }).setOrigin(0.5), 470),
    );
    // Setas para trocar, dentro do painel: no versus, as do meio não encostam uma na outra.
    for (const dir of [-1, 1]) {
      const a = this.add
        .text(cx + dir * 212, artY + 4, dir < 0 ? '◀' : '▶', {
          fontFamily: FONT,
          fontSize: '46px',
          color: '#fff7dc',
          stroke: '#10223a',
          strokeThickness: 8,
        })
        .setOrigin(0.5)
        .setPadding({ x: 12, y: 16 });
      const side = tapSize(56) / sc;
      const hit = this.add.zone(a.x, a.y, Math.max(a.width, side), Math.max(a.height, side)).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.cycle(i, dir));
      items.push(a, hit);
    }
    // Nome do jogador: ◀ padrão / Steam / novo ▶ e lápis para digitar (tecla N para o P1, M para o P2).
    const ny = roomy ? at(h - plateH / 2 - 14) : 148;
    const pw = roomy ? 480 : 440;
    const plate = this.add.graphics();
    plate.fillStyle(0x10223a, 1).fillRoundedRect(cx - pw / 2, ny - plateH / 2, pw, plateH, 10);
    items.push(plate);
    const mode = nameMode(i);
    const tag = mode === 'steam' ? 'STEAM' : mode === 'temp' ? 'NOVO' : 'PADRÃO';
    // Do dedo: ◀ nome ▶ ✎, com a origem do nome em cima dele. No computador, tudo numa linha.
    const half = Math.min(plateH, 99) / 2;
    const pen = roomy ? pw / 2 - half : 196;
    const prev = roomy ? -pw / 2 + half : -110;
    const next = roomy ? pen - half * 2 - 8 : 130;
    const mid = roomy ? (prev + next) / 2 : 10;
    const room = roomy ? next - prev - half * 2 - 2 : 190;
    const name = this.add.text(cx + mid, ny, playerName(i), { fontFamily: FONT, fontSize: roomy ? small(24, 12) : '20px', color: '#fff7dc' }).setOrigin(0.5);
    const from = this.add.text(roomy ? cx + mid : cx - 206, ny, tag, { fontFamily: FONT, fontSize: small(14, 11), color: '#8fd9ff' }).setOrigin(roomy ? 0.5 : 0, 0.5);
    boxTr(name, room);
    boxTr(from, roomy ? room : 80);
    if (roomy) {
      from.setY(ny - name.height / 2);
      name.setY(ny + from.height / 2);
    }
    items.push(from, name);
    const knob = (x: number, label: string, font: string, size: number, act: () => void) => {
      const t = this.add.text(cx + x, ny, label, { fontFamily: font, fontSize: `${size}px`, color: '#ffe066' }).setOrigin(0.5);
      const side = roomy ? half * 2 : t.width + 20;
      items.push(t, this.add.zone(cx + x, ny, side, roomy ? plateH : t.height + 20).setInteractive({ useHandCursor: true }).on('pointerdown', act));
    };
    knob(prev, '◀', FONT, roomy ? 28 : 18, () => this.cycleName(i, -1));
    knob(next, '▶', FONT, roomy ? 28 : 18, () => this.cycleName(i, 1));
    knob(pen, '✎', 'Arial, sans-serif', roomy ? 34 : 22, () => void this.typeName(i));
    return this.add.container(px, py, items).setScale(sc);
  }

  /** Bandeja com todos os dispositivos: cinza quando não conectado. */
  private buildTray(): Phaser.GameObjects.Container {
    const cy = 0;
    const P = VIEW.portrait;
    const all: Array<{ ids: DeviceId[]; label: string; art: (x: number, y: number, on: boolean) => Phaser.GameObjects.Container }> = [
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
    // No toque, só o que está ligado: menos coisas e maiores.
    const slots = wantsTouchControls() ? all.filter((s) => s.ids.some((id) => this.enabled(id))) : all;
    const sc = P ? 1.6 : 0.9;
    const step = slots.length < all.length ? Math.min(260, 750 / slots.length) : 150;
    const g = this.add.graphics();
    const tw = step * slots.length;
    g.fillStyle(0x10223a, 0.9).fillRoundedRect(-tw / 2 - 4, cy - 52, tw + 8, 112, 22);
    g.fillStyle(0xe7eef2, 0.95).fillRoundedRect(-tw / 2, cy - 48, tw, 104, 18);
    const items: Phaser.GameObjects.GameObject[] = [g];
    slots.forEach((s, k) => {
      const x = -tw / 2 + step * (k + 0.5);
      const on = s.ids.some((id) => this.enabled(id));
      const art = s.art(x, cy - 10, on).setScale(0.3).setAlpha(on ? 1 : 0.4);
      items.push(art);
      items.push(
        boxTr(this.add.text(x, cy + 34, s.label, { fontFamily: FONT, fontSize: `${scaledPx(15, sc, 11, 2)}px`, color: on ? '#10223a' : '#9aa3ad' }).setOrigin(0.5), step - 10),
      );
      // Números de quem escolheu este dispositivo.
      const owners = this.choice.map((c, i) => (s.ids.includes(c) ? i : -1)).filter((i) => i >= 0);
      const r = this.roomy ? Phaser.Math.Clamp(Math.ceil(9.5 / (cssScale() * sc)), 11, 24) : 11;
      // Tela pequena: número maior, dentro da bandeja, ao lado do desenho (P1 à esquerda, P2 à direita).
      const spot = (o: number, n: number) => (this.roomy ? [x + (o ? 1 : -1) * (step / 2 - r - 8), cy - 48 + r + 8] : [x - 40 + n * 26 + (owners.length === 1 ? 14 : 0), cy - 44]);
      owners.forEach((o, n) => items.push(playerBadge(this, spot(o, n)[0], spot(o, n)[1], o + 1, r)));
    });
    return this.add.container(W / 2, P ? this.layout().tray : this.roomy ? 590 : 584, items).setScale(sc);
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

