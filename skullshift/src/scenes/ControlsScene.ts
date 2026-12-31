import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, W, hasKeyboard, wantsTouchControls } from '../config';
import { connectedPads, setSoloChoice, type DeviceId } from '../game/controls';
import { askName, defaultName, nameMode, nameModes, playerName, setNameMode, tempName } from '../game/names';
import { isFreePlay } from '../game/progress';
import { sfx } from '../game/settings';
import { boxTr, noTr, tr } from '../i18n';
import { wrapFit } from '../ui/boxtext';
import { CARD_INK, CARD_SOFT, card, cardButton, type Card } from '../ui/card';
import { ACT_COLOR, deviceArt, deviceArtId, deviceText, type DeviceArt } from '../ui/deviceart';
import { PLAYER_TINT, playerBadge } from '../ui/devices';
import { deviceReady, guessDevice, guessPair, pairOk, rememberDevices, sawHowTo } from '../ui/entry';
import { compact, fpx, legible } from '../ui/fit';
import { focusNav, nearest, type Focus, type PadCmd } from '../ui/focus';
import { footer, type FootItem } from '../ui/footer';
import { inputMode, PAD, type InputMode } from '../ui/hotkey';
import { iconButton } from '../ui/icons';
import { island, type Island } from '../ui/island';
import { makeUpgradeIcons } from './ShopScene';
import { stamp } from './stamp';

type Mode = 'story' | 'versus';
type From = 'slots' | 'controls' | 'howto';

export interface ControlsData {
  mode?: Mode;
  devices?: DeviceId[];
  level?: number;
  /** Tela que abriu esta e para onde PRONTO e VOLTAR devolvem. Sem ela, segue para "Como jogar". */
  from?: From;
  /** Só no giro: o lugar que estava escolhendo e os que esperam o controle voltar. */
  active?: number;
  lost?: Array<number | undefined>;
}
/** Lugar de um jogador no versus. */
interface Seat {
  box: Card;
  art?: DeviceArt;
  artAt: { y: number; w: number; h: number };
  /** O que o desenho mostra agora, para não refazê-lo à toa. */
  drawn: string;
  name: Phaser.GameObjects.Text;
  nameW: number;
  device: Phaser.GameObjects.Text;
  deviceW: number;
  arrows: Array<ReturnType<typeof cardButton>>;
}
interface Shelf {
  id: DeviceId;
  box: Card;
  art: DeviceArt;
  /** Prateleira: o nome e a altura, para abrir lugar à faixa do motivo. */
  name?: Phaser.GameObjects.Text;
  h?: number;
}

const TWICE = 'Gestos usam a tela toda';

/**
 * Escolha de controle. Sozinho: um cartão por aparelho, e o cartão marcado é a escolha. Em dois: um
 * lugar para cada jogador e a prateleira de aparelhos embaixo. Enter, A e START sempre confirmam.
 */
export class ControlsScene extends Phaser.Scene {
  lastData: ControlsData = {};
  private mode: Mode = 'story';
  private level = 0;
  private from?: From;
  private choice: DeviceId[] = [];
  /** Versus: o lugar que recebe o próximo aparelho tocado. */
  private active = 0;
  private cards: Shelf[] = [];
  private seats: Seat[] = [];
  private help?: Phaser.GameObjects.Text;
  private isl!: Island;
  private nav!: Focus;
  private foot: FootItem[] = [];
  /** Controles já vistos nesta tela: um que apareça depois foi ligado (ou apertado) agora. */
  private known: Phaser.Input.Gamepad.Gamepad[] = [];
  /** Versus: por lugar, a entrada do navegador do controle que se desligou dele. Religou, volta para lá. */
  private lost: Array<number | undefined> = [];
  /** Versus: o lugar que o controle k mexe com ◀ ▶, quando não é o do dono. */
  private drives: Array<number | undefined> = [];
  private shown?: InputMode;
  private typing = false;

  constructor() {
    super('controls');
  }

  init(data: ControlsData): void {
    this.lastData = { mode: data.mode, level: data.level, devices: data.devices, from: data.from };
    this.mode = data.mode ?? 'story';
    this.level = data.level ?? 0;
    this.from = data.from;
    this.active = data.active === 1 ? 1 : 0;
    this.typing = false;
    this.cards = [];
    this.seats = [];
    this.drives = [];
    this.lost = [...(data.lost ?? [])];
    this.known = [...connectedPads(this)];
    // Escolha recebida que não vale mais (ex.: controle desligado): a do aparelho em uso.
    const got = data.devices;
    const n = this.mode === 'story' ? 1 : 2;
    const ok = got?.length === n && got.every((d) => deviceReady(this, d)) && (n === 1 ? this.list().includes(got[0]) : pairOk([got[0], got[1]]));
    this.choice = ok ? [...got] : n === 1 ? [guessDevice(this)] : guessPair(this);
    // Dono de meio teclado que vem jogar sozinho ganha o inteiro.
    if (n === 1 && !this.list().includes(this.choice[0])) this.choice = [hasKeyboard() ? 'kb-full' : 'touch'];
  }

  /** Girou: mantém a troca feita aqui. Com a caixa do nome aberta, o giro espera. */
  keep(): object | null {
    return this.typing ? null : { devices: [...this.choice], active: this.active, lost: [...this.lost] };
  }

  create(): void {
    // Ícones do Empório também aparecem no Loadout, que sempre vem depois desta tela.
    makeUpgradeIcons(this);
    this.isl = island(this, { title: 'ESCOLHA O CONTROLE' });
    this.build(true);
    this.foot = footer(this, {
      back: { label: 'VOLTAR', key: 'ESC', pad: PAD.B, act: () => this.back() },
      extra: this.mode === 'versus' ? [{ label: 'COMO JOGAR', key: 'H', pad: PAD.Y, w: 260, act: () => this.howto() }] : [],
      main: { label: this.from ? 'PRONTO  ▶' : 'CONFIRMAR  ▶', key: 'ENTER', pad: PAD.A, w: 290, act: () => this.confirm() },
    });
    // O foco só entrega os comandos: aqui a moldura é a própria escolha e não passeia pelo rodapé.
    this.nav = focusNav(this, [], { back: () => this.back(), onKey: (e) => this.key(e), onPad: (k, cmd) => this.pad(k, cmd) });
    // Os outros botões do controle: X troca o nome; de um controle sem dono, qualquer um o escolhe.
    this.input.gamepad?.on('down', (pad: Phaser.Input.Gamepad.Gamepad, b: Phaser.Input.Gamepad.Button) => {
      const k = connectedPads(this).indexOf(pad);
      if (this.typing || k < 0 || k > 1 || [0, 1, 3, 9, 12, 13, 14, 15].includes(b.index)) return;
      const mine = this.choice.indexOf(this.padId(k));
      if (mine < 0) this.join(k);
      else if (b.index === PAD.X && this.mode === 'versus') void this.rename(mine);
    });
  }

  update(): void {
    const pads = connectedPads(this);
    if (pads.length !== this.known.length || pads.some((p, k) => p !== this.known[k])) this.padsChanged(pads);
    // Mudou de teclado para toque: MOUSE vira GESTOS. Espera soltar, para não perder o toque em curso.
    if (inputMode() !== this.shown && !this.input.activePointer.isDown && !this.typing) this.build();
  }

  private padsChanged(pads: Phaser.Input.Gamepad.Gamepad[]): void {
    const before = this.known;
    const fresh = pads.map((_, k) => k).filter((k) => k < 2 && !before.includes(pads[k]));
    this.known = [...pads];
    this.drives = [];
    // `pad0` é o primeiro ligado: quem continua com o seu controle o segue, mesmo que a ordem mude.
    const gone: number[] = [];
    this.choice.forEach((d, i) => {
      const pad = before[['pad0', 'pad1'].indexOf(d)];
      if (!pad) return;
      const k = pads.indexOf(pad);
      if (k === 0 || k === 1) this.choice[i] = this.padId(k);
      else {
        gone.push(i);
        this.lost[i] = pad.index;
      }
    });
    // Desligou: quem o usava fica com o que sobrou, e o lugar espera o controle voltar.
    for (const i of gone) this.choice[i] = this.mode === 'story' ? guessDevice(this) : this.free(i)[0] ?? 'gesture';
    // Religou: volta para o próprio lugar, sem mexer na vez de ninguém.
    const back = new Set<number>();
    for (const k of this.mode === 'versus' ? fresh : []) {
      const same = this.lost.indexOf(pads[k].index);
      const i = same >= 0 ? same : this.lost.findIndex((n) => n !== undefined);
      if (i < 0) continue;
      this.choice[i] = this.padId(k);
      this.lost[i] = undefined;
      back.add(k);
    }
    this.build();
    // O navegador só mostra o controle depois do primeiro botão: apertou, entrou.
    for (const k of fresh) if (!back.has(k) && !this.choice.includes(this.padId(k))) this.join(k);
  }

  private padId(k: number): DeviceId {
    return k === 0 ? 'pad0' : 'pad1';
  }

  /** Aparelhos na tela, na ordem. Só o que existe, mais um controle cinza quando não há nenhum. */
  private list(): DeviceId[] {
    const solo = this.mode === 'story';
    const pads: DeviceId[] = connectedPads(this).length > 1 ? ['pad0', 'pad1'] : ['pad0'];
    const kb: DeviceId[] = hasKeyboard() ? (solo ? ['kb-full'] : ['kb-left', 'kb-right']) : [];
    // No toque, os dois jeitos do dedo vêm primeiro e o controle (quase sempre desligado) por último.
    const out: DeviceId[] = wantsTouchControls() ? ['touch', 'gesture', ...kb, ...pads] : [...kb, ...pads, 'gesture'];
    if (!solo) out.push('cpu');
    return out;
  }

  // ---------- montagem ----------

  private build(first = false): void {
    this.cards.forEach((c) => c.box.destroy());
    this.seats.forEach((s) => s.box.destroy());
    this.help?.destroy();
    this.cards = [];
    this.seats = [];
    this.shown = inputMode();
    const noPad = !connectedPads(this).length;
    const P = VIEW.portrait;
    const delay = (i: number) => (first ? i * 40 : undefined);
    const helpAt = this.mode === 'story' ? this.solo(delay, noPad) : this.duo(delay, noPad);
    this.help = noPad
      ? this.add
          .text(W / 2, helpAt, 'Controle não aparece? Aperte um botão nele.', { fontFamily: BODY_FONT, fontSize: fpx(P ? 36 : 22), color: '#fff7dc', stroke: '#10223a', strokeThickness: P ? 10 : 6, align: 'center', wordWrap: { width: W - 120 } })
          .setOrigin(0.5)
      : undefined;
    this.refresh();
  }

  /** Um jogador: cartões grandes. Devolve a altura da dica. */
  private solo(delay: (i: number) => number | undefined, noPad: boolean): number {
    const ids = this.list();
    const n = ids.length;
    const P = VIEW.portrait;
    const { top, bottom } = this.isl;
    const full = W - 96;
    const off = ids.map((id) => !deviceReady(this, id));
    /** Em pé, até três: um embaixo do outro, com o desenho à esquerda e o texto à direita. */
    const rows1 = P && n <= 3;
    let boxes: Array<[x: number, y: number, w: number, h: number]>;
    let helpAt = 545;
    if (P) {
      const helpH = noPad ? 110 : 0;
      // O selo EM USO passa da borda do primeiro cartão: folga para não tocar no título.
      const y0 = top + 34;
      const F = bottom - y0 - helpH;
      const cols = rows1 ? 1 : 2;
      const rows = Math.ceil(n / cols);
      // O que não está ligado ocupa menos.
      const share = Array.from({ length: rows }, (_, i) => (rows1 && off[i] ? 0.62 : 1));
      const sum = share.reduce((a, b) => a + b, 0);
      const unit = Math.min(rows1 ? 620 : 560, (F - 28 * (rows - 1)) / sum);
      const total = unit * sum + 28 * (rows - 1);
      let y = y0 + (F - total) * 0.4;
      boxes = [];
      share.forEach((k, row) => {
        const h = unit * k;
        const inRow = Math.min(cols, n - row * cols);
        const w = (full - 24 * (inRow - 1)) / inRow;
        for (let c = 0; c < inRow; c++) boxes.push([48 + w / 2 + c * (w + 24), y + h / 2, w, h]);
        y += h + 28;
      });
      helpAt = y - 28 + 72;
    } else {
      const w = Math.min(280, (full - 20 * (n - 1)) / n);
      const x0 = W / 2 - ((w + 20) * (n - 1)) / 2;
      boxes = ids.map((_, i) => [x0 + i * (w + 20), 320, w, 380]);
    }
    ids.forEach((id, i) => {
      const [x, y, w, h] = boxes[i];
      const box = card(this, x, y, { w, h, delay: delay(i), off: off[i] ? 'Não ligado' : undefined, act: () => this.pick(id) });
      const { name, detail } = deviceText(this, id);
      /** Meio, largura e altura da área livre (sem a faixa do motivo). */
      const lift = -box.offH() / 2;
      const roomH = h - box.offH();
      const tx = rows1 ? w * 0.2 : 0;
      const tw = rows1 ? w * 0.54 : w - 40;
      const art = rows1
        ? deviceArt(this, -w * 0.28, lift, deviceArtId(id), { w: w * 0.38, h: roomH - 40, px: off[i] ? 5 : 6 })
        : deviceArt(this, 0, P ? -h * 0.19 : -80, deviceArtId(id), { w: w - 30, h: P ? h * 0.48 : 140 });
      const ny = rows1 ? (off[i] ? lift : -h * 0.1) : P ? h * 0.16 : 45;
      box.inner.add([art, wrapFit(this.add.text(tx, ny, name, { fontFamily: FONT, fontSize: fpx(rows1 ? 66 : P ? 50 : 28), color: CARD_INK, align: 'center' }).setOrigin(0.5), tw, P ? h * 0.24 : 64)]);
      if (!off[i])
        box.inner.add(
          wrapFit(this.add.text(tx, rows1 ? h * 0.14 : P ? h * 0.33 : 108, detail, { fontFamily: BODY_FONT, fontSize: fpx(rows1 ? 44 : P ? 38 : 21), color: CARD_SOFT, align: 'center' }).setOrigin(0.5), tw, P ? h * 0.22 : 76),
        );
      this.cards.push({ id, box, art });
    });
    return helpAt;
  }

  /** Dois jogadores: dois lugares e a prateleira. Devolve a altura da dica. */
  private duo(delay: (i: number) => number | undefined, noPad: boolean): number {
    const ids = this.list();
    const n = ids.length;
    const P = VIEW.portrait;
    const { top, bottom } = this.isl;
    const full = W - 96;
    const F = bottom - top;
    // Celular curto: os lugares cedem altura à prateleira.
    const share = legible(22, 11.5) > 44 ? 0.265 : 0.3;
    const shelfH = compact() ? 192 : 172;
    if (P) {
      const h = Math.round(F * share);
      for (const i of [0, 1]) this.seats.push(this.seat(i, W / 2, top + h / 2 + i * (h + 24), full, h, delay(i)));
    } else for (const i of [0, 1]) this.seats.push(this.seat(i, i ? 948 : 332, 236, 584, 260, delay(i)));

    let boxes: Array<[x: number, y: number, w: number, h: number]>;
    let helpAt = 392 + shelfH + (compact() ? 22 : 26);
    if (P) {
      const y0 = top + Math.round(F * share) * 2 + 24 * 2 + 16;
      const helpH = noPad ? 90 : 0;
      // Tela mais larga (tablet): uma fileira só, para o desenho não sumir.
      const cols = bottom - y0 - helpH < 420 ? n : n === 4 ? 2 : Math.min(3, n);
      const rows = Math.ceil(n / cols);
      const h = Math.min(330, (bottom - y0 - helpH - 24 * (rows - 1)) / rows);
      const w = (full - 24 * (cols - 1)) / cols;
      boxes = ids.map((_, i) => {
        const row = Math.floor(i / cols);
        const inRow = row === rows - 1 ? n - row * cols : cols;
        const rw = (full - 24 * (inRow - 1)) / inRow;
        return [48 + rw / 2 + (i % cols) * (rw + 24), y0 + h / 2 + row * (h + 24), inRow < cols ? rw : w, h];
      });
      helpAt = y0 + rows * h + 24 * (rows - 1) + 62;
    } else {
      // Celular deitado: BOTÕES e GESTOS largos, para a faixa do motivo caber em duas linhas legíveis.
      const gap = compact() ? 10 : 12;
      const room = (compact() ? W - 80 : full) - gap * (n - 1);
      const wide = ids.map((d) => compact() && (d === 'touch' || d === 'gesture'));
      const k = wide.filter(Boolean).length;
      const rest = Math.min(292, (room - 292 * k) / (n - k));
      const same = Math.min(190, room / n);
      const ws = wide.map((big) => (!k || rest < 150 ? same : big ? 292 : rest));
      let x = (W - ws.reduce((p, q) => p + q, gap * (n - 1))) / 2;
      boxes = ws.map((w) => {
        x += w + gap;
        return [x - gap - w / 2, 392 + shelfH / 2, w, shelfH];
      });
    }
    ids.forEach((id, i) => {
      const [x, y, w, h] = boxes[i];
      const box = card(this, x, y, { w, h, delay: delay(i + 2), act: () => this.give(this.active, id) });
      const art = deviceArt(this, 0, 0, deviceArtId(id), { w: w - (P ? 44 : 16), h: P ? h * 0.6 : 96, px: P ? 4 : 2, tint: ACT_COLOR.move });
      const name = wrapFit(this.add.text(0, 0, deviceText(this, id).name, { fontFamily: FONT, fontSize: fpx(P ? 38 : 20, 11.3), color: CARD_INK, align: 'center', lineSpacing: -4 }).setOrigin(0.5), w - (P ? 40 : 20), P ? h * 0.28 : 54);
      box.inner.add([art, name]);
      this.cards.push({ id, box, art, name, h });
    });
    return helpAt;
  }

  private seat(i: number, x: number, y: number, w: number, h: number, delay?: number): Seat {
    const P = VIEW.portrait;
    const line = P ? 8 : 5;
    const box = card(this, x, y, { w, h, delay, act: () => this.activate(i) });
    const headH = P ? Phaser.Math.Clamp(h * 0.19, 78, 112) : 54;
    const rowH = P ? Phaser.Math.Clamp(h * 0.2, 80, 124) : 52;
    const headY = -h / 2 + line + headH / 2;
    const rowY = h / 2 - line - rowH / 2 - (P ? 14 : 6);
    // Faixa do dono: número, nome e o lápis.
    const r = P ? 20 : 13;
    const under = P ? 8 : 4;
    const band = stamp(this, `seat${i}`, 0, headY, w - line * 2, headH, (g, bw, bh) => {
      g.fillStyle(0x10223a).fillRoundedRect(0, 0, bw, bh, { tl: r, tr: r, bl: 0, br: 0 });
      g.fillStyle(PLAYER_TINT[i]).fillRect(0, bh - under, bw, under);
    });
    const br = Math.max(headH * 0.36, legible(20, 11.5) / 1.2);
    const side = headH - (P ? 16 : 10);
    const name = noTr(this.add.text(-w / 2 + line + headH / 2 + br + 14, headY - 2, '', { fontFamily: FONT, fontSize: fpx(P ? 46 : 25), color: '#fff7dc' }).setOrigin(0, 0.5));
    const pencil = iconButton(this, w / 2 - line - side / 2 - (P ? 14 : 8), headY - (P ? 6 : 4), 'pencil', () => void this.rename(i), { size: side });
    const aw = P ? rowH * 1.3 : 62;
    const ax = w / 2 - line - aw / 2 - (P ? 22 : 12);
    const arrows = [-1, 1].map((dir) => cardButton(this, dir * ax, rowY, '', { w: aw, h: rowH - 6, font: legible(P ? 44 : 26, 12), act: () => this.cycle(i, dir) }));
    const deviceW = w - (aw + 40) * 2;
    const device = this.add.text(0, rowY, 'M', { fontFamily: FONT, fontSize: fpx(P ? 48 : 27), color: CARD_INK, align: 'center' }).setOrigin(0.5);
    box.inner.add([band, playerBadge(this, -w / 2 + line + headH / 2, headY - 2, i + 1, br), name, pencil, ...arrows, device]);
    const t = headY + headH / 2;
    // As setas ficam nas pontas: no meio, o desenho desce até perto do nome do aparelho.
    const b = rowY - device.height / 2 - 2;
    return { box, artAt: { y: (t + b) / 2, w: w - 60, h: b - t }, drawn: '', name, nameW: w - headH * 1.1 - side - 50, device, deviceW, arrows };
  }

  /** Põe na tela o que mudou, sem refazer os cartões. */
  private refresh(): void {
    const solo = this.mode === 'story';
    for (const c of this.cards) {
      const owners = this.choice.flatMap((d, i) => (d === c.id ? [i + 1] : []));
      c.box.setOwners(owners);
      if (solo) c.box.setFocus(owners.length > 0);
      else {
        const why = this.blocked(this.active, c.id);
        if (c.box.isOff() !== !!why) c.box.setOff(why);
        this.settle(c);
      }
    }
    const kb = inputMode() === 'kb';
    this.seats.forEach((s, i) => {
      const d = this.choice[i];
      s.box.setFocus(this.active === i);
      const split = d === 'touch' && this.choice[1 - i] === 'touch';
      const art = split ? 'phone-half' : deviceArtId(d);
      if (s.drawn !== art) {
        s.art?.destroy();
        s.art = deviceArt(this, 0, s.artAt.y, art, { ...s.artAt, tint: PLAYER_TINT[i], half: i ? 2 : 1 });
        s.box.inner.add(s.art);
        if (s.drawn) s.art.wake();
        s.drawn = art;
      }
      s.name.setText(nameMode(i) === 'default' ? tr(defaultName(i)).toUpperCase() : playerName(i));
      boxTr(s.name, s.nameW);
      boxTr(s.device.setText(deviceText(this, d).name), s.deviceW);
      s.arrows.forEach((a, k) => a.setLabel(kb && i === 0 ? 'AD'[k] : '◀▶'[k]));
    });
  }

  /** Prateleira: desenho e nome dividem a altura que a faixa do motivo deixa; sem lugar, o nome sai. */
  private settle({ box, art, name, h }: Shelf): void {
    if (!name || !h) return;
    // Em pé o selo EM USO é maior e entra mais no cartão.
    const pad = VIEW.portrait && !box.offH() ? 26 : 7;
    const free = h - 7 - pad - box.offH();
    const spare = free - art.height - name.height;
    name.setVisible(spare >= 0);
    const gap = name.visible ? Math.min(spare / 3, VIEW.portrait ? 26 : 12) : 0;
    const used = name.visible ? art.height + gap + name.height : art.height;
    const y = -h / 2 + pad + (free - used) / 2;
    art.y = Math.round(y + art.height / 2);
    name.y = Math.round(y + used - name.height / 2);
  }

  // ---------- comandos ----------

  private key(e: KeyboardEvent): boolean {
    if (e.code === 'Escape') return false;
    if (e.repeat) return true;
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
      this.foot[this.foot.length - 1].obj.press();
      return true;
    }
    const arrow = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.code];
    const wasd = { KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' }[e.code];
    const dir = (arrow ?? wasd) as 'left' | 'right' | 'up' | 'down' | undefined;
    if (this.mode === 'story') {
      if (dir) this.step(dir);
    } else if (dir === 'left' || dir === 'right') this.cycle(arrow ? 1 : 0, dir === 'left' ? -1 : 1);
    else if (e.code === 'KeyN') void this.rename(0);
    else if (e.code === 'KeyM') void this.rename(1);
    return true;
  }

  private pad(k: number, cmd: PadCmd): boolean {
    if (cmd === 'back') return false;
    if (k > 1) return true;
    const mine = this.choice.indexOf(this.padId(k));
    if (cmd === 'ok') {
      if (mine < 0) this.join(k);
      else this.foot[this.foot.length - 1].obj.press();
      return true;
    }
    if (this.mode === 'story') {
      this.step(cmd);
      return true;
    }
    const at = this.drives[k] ?? mine;
    if (at < 0) this.join(k);
    else if (cmd === 'up' || cmd === 'down') {
      // Um controle só também arruma o outro lugar (ex.: pôr o computador no 2).
      this.drives[k] = 1 - at;
      this.activate(1 - at);
    } else {
      this.drives[k] = at;
      this.cycle(at, cmd === 'left' ? -1 : 1);
    }
    return true;
  }

  /** "Apertou, entrou": o controle k passa a ser a escolha, ou ocupa o lugar ativo. */
  private join(k: number): void {
    this.drives[k] = undefined;
    if (this.mode === 'story') this.pick(this.padId(k));
    else this.give(this.active, this.padId(k));
  }

  /** Sozinho: marca este cartão. */
  private pick(d: DeviceId): void {
    this.choice = [d];
    this.refresh();
    this.cards.find((c) => c.id === d)?.art.wake();
  }

  /** Sozinho: anda para o cartão vizinho que dá para usar. */
  private step(dir: 'left' | 'right' | 'up' | 'down'): void {
    const at = this.cards.findIndex((c) => c.id === this.choice[0]);
    const to = nearest(this.cards.map((c) => (c.box.isOff() ? null : { x: c.box.x, y: c.box.y, w: c.box.width, h: c.box.height })), at, dir);
    if (to < 0) return;
    sfx('select');
    this.pick(this.cards[to].id);
  }

  private activate(i: number): void {
    this.active = i;
    this.refresh();
  }

  /** Por que o jogador i não pode ficar com este aparelho (vazio = pode). */
  private blocked(i: number, d: DeviceId): string | undefined {
    if (!deviceReady(this, d)) return 'Não ligado';
    const other = this.choice[1 - i];
    return (d === 'gesture' && other === 'touch') || (d === 'touch' && other === 'gesture') ? TWICE : undefined;
  }

  /** O que o jogador i pode usar sem mexer no outro. */
  private free(i: number): DeviceId[] {
    const other = this.choice[1 - i];
    return this.list().filter((d) => !this.blocked(i, d) && (d !== 'cpu' || i === 1) && (d !== other || d === 'touch'));
  }

  private cycle(i: number, dir: number): void {
    const opts = this.free(i);
    if (!opts.length) return;
    this.active = i;
    const at = opts.indexOf(this.choice[i]);
    this.lost[i] = undefined;
    this.choice[i] = opts[Phaser.Math.Wrap(at < 0 ? 0 : at + dir, 0, opts.length)];
    if (this.choice[1] === 'cpu') this.active = 0;
    sfx('select');
    this.refresh();
  }

  /** Dá o aparelho ao lugar i e passa a vez. O que já é do outro troca os dois de lugar. */
  private give(i: number, d: DeviceId): void {
    if (d === 'cpu') i = 1;
    const other = 1 - i;
    const had = this.choice[i];
    const swap = this.choice[other] === d && d !== 'touch';
    this.choice[i] = d;
    this.lost[i] = undefined;
    // O computador nunca vai para o 1: quem perdeu o aparelho fica com o primeiro livre.
    if (swap) this.choice[other] = other === 0 && had === 'cpu' ? this.free(0)[0] ?? 'gesture' : had;
    this.active = this.choice[other] === 'cpu' ? i : other;
    this.refresh();
    this.seats[i]?.art?.wake();
  }

  // ---------- nome ----------

  /** Lápis: abre a caixa. Com nome da Steam, alterna padrão, Steam e digitado. */
  private async rename(i: number): Promise<void> {
    if (this.typing) return;
    const steam = nameModes().includes('steam');
    if (steam && nameMode(i) !== 'steam') {
      setNameMode(i, nameMode(i) === 'temp' ? 'default' : 'steam');
      return this.refresh();
    }
    this.typing = true;
    this.nav.pause(true);
    // Deixa as teclas chegarem na caixa de texto (o jogo costuma capturar WASD/espaço).
    this.input.keyboard?.disableGlobalCapture();
    const asked = askName(`NOME DO JOGADOR ${i + 1}`, tempName(i) || '');
    const field = document.body.lastElementChild?.querySelector('input');
    const name = await asked;
    this.input.keyboard?.enableGlobalCapture();
    this.typing = false;
    if (name) setNameMode(i, 'temp', name);
    // Apagou o nome (ou, na Steam, desistiu de digitar): volta o padrão.
    else if (steam || !field?.value.trim()) setNameMode(i, 'default');
    if (!this.scene.isActive()) return;
    this.nav.pause(false);
    this.refresh();
  }

  // ---------- saída ----------

  private confirm(): void {
    if (this.typing) return;
    rememberDevices(this.choice);
    const data = { mode: this.mode, devices: [...this.choice], level: this.level };
    if (this.mode === 'story') setSoloChoice(this.choice[0]);
    if (this.from) this.scene.start(this.from, data);
    // Quem já viu "Como jogar" no versus vai direto aos poderes.
    else if (this.mode === 'versus' && sawHowTo('versus')) this.scene.start('loadout', { devices: data.devices, level: this.level });
    else this.scene.start('howto', data);
  }

  private howto(): void {
    if (this.typing) return;
    this.scene.start('howto', { mode: this.mode, devices: [...this.choice], level: this.level, from: 'controls' });
  }

  private back(): void {
    if (this.typing) return;
    if (this.from) this.scene.start(this.from, { mode: this.mode, devices: this.lastData.devices, level: this.level });
    else if (this.mode === 'story' && !isFreePlay()) this.scene.start('slots');
    else this.scene.start('menu', { stage: 'modes', level: this.level });
  }
}
