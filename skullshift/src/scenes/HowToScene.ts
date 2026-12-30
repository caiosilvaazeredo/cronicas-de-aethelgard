import { completedCount, isFreePlay } from '../game/progress';
import Phaser from 'phaser';
import { BODY_FONT, FONT, PORTRAIT, VIEW, W, portraitPanelTop, wantsTouchControls } from '../config';
import { DEVICES, KEY_LAYOUTS, setSoloChoice, type DeviceId, type KeyLayout } from '../game/controls';
import { actionKey, say, setButtonDevice, solidArrow } from '../game/buttons';
import { keyName, merged } from '../game/remap';
import { settings } from '../game/settings';
import { touchLayout } from '../game/touch';
import { boxGroup, boxTr, lang, noTr, tr, trf } from '../i18n';
import { backdrop } from '../ui/backdrop';
import { PLAYER_TINT, gamepadArt, gestureArt, keyboardArt, panel, pillButton, playerBadge } from '../ui/devices';
import { compact, fpx, legible } from '../ui/fit';
import { hotkey, PAD } from '../ui/hotkey';
import { pillScale } from '../ui/pillscale';

type Mode = 'story' | 'versus';
/** desk: painéis de 520 (computador). wide: um painel de 1100, celular deitado. half: dois, deitado. tall: em pé. */
type Shape = 'desk' | 'wide' | 'half' | 'tall';
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Uma linha da legenda: etiqueta do botão, nome da ação e, no controle, o ponto do botão no desenho. */
interface Row {
  chip: string;
  label: string;
  color: number;
  at?: [number, number];
}

const INK = 0x1d1a2b;
const DARK = '#10223a';
const FOOT = '#3c5368';
const C = { move: 0x8e9aa6, jump: 0x4caf50, crouch: 0x9b6bf0, guard: 0x1ec8c8, atk: 0xff8c1a, pick: 0xd8a530 };
/** Etiqueta curta: 11 px no olho, com a folga do arredondamento. */
const tag = (base: number): number => legible(base, 11.3);

/** Teclas da silhueta (código do navegador: x, y, largura) no viewBox 280x120. */
const KEY_AT: Record<number, [number, number, number]> = { 9: [20, 55, 18], 13: [184, 69, 28], 32: [73, 83, 86], 37: [218, 83, 12], 38: [233, 69, 12], 39: [248, 83, 12], 40: [233, 83, 12] };
[...'1234567890'].forEach((k, n) => (KEY_AT[k.charCodeAt(0)] = [34 + n * 14, 41, 11]));
[...'QWERTYUIOP'].forEach((k, n) => (KEY_AT[k.charCodeAt(0)] = [41 + n * 14, 55, 11]));
[...'ASDFGHJKL'].forEach((k, n) => (KEY_AT[k.charCodeAt(0)] = [44 + n * 14, 69, 11]));

const SHORT: Record<string, string> = { ESPAÇO: 'Esp', ENTER: 'Enter', SHIFT: 'Shift', '.': 'Ponto', ',': 'Vírgula' };
const keyTag = (code: number): string => tr(SHORT[keyName(code)] ?? solidArrow(keyName(code)));

/** Tela "Como jogar": mostra o mapa de botões do dispositivo escolhido por cada jogador. */
export class HowToScene extends Phaser.Scene {
  private mode: Mode = 'story';
  private devices: DeviceId[] = [];
  private prevPad = { a: false, b: false };

  constructor() {
    super('howto');
  }

  lastData?: { mode: Mode; devices: DeviceId[]; level?: number };
  private level = 0;

  init(data: { mode: Mode; devices: DeviceId[]; level?: number }): void {
    this.lastData = data;
    this.level = data.level ?? 0;
    this.mode = data.mode;
    // Sem 'devices' (entrada direta, robôs): mostra o teclado inteiro em vez de quebrar.
    this.devices = data.devices?.length ? data.devices : ['kb-full'];
    if (data.mode === 'story' && data.devices?.length) setSoloChoice(data.devices[0]);
    // Com um jogador só, as regras citam os botões dele; com dois, o nome da ação.
    setButtonDevice(this.devices.length === 1 ? this.devices[0] : undefined);
    // Evita que o botão "confirmar" da tela anterior pule esta tela.
    this.prevPad = { a: true, b: true };
  }

  create(): void {
    const { top, bottom } = backdrop(this, 'COMO JOGAR');
    const n = this.devices.length;
    if (VIEW.portrait) {
      // Em pé: tudo empilhado pela altura medida; os botões ficam no pé e as regras usam o que sobra.
      const s = Math.min(2.1, pillScale(1.6, 40));
      const by = bottom - 40 * s;
      this.buttons(W / 2 - 300, W / 2 + 285, by, s);
      const end = by - 40 * s - 24;
      // Letra perto do mínimo (celular estreito) com dois painéis: eles cedem altura às regras.
      const ph = Math.round((bottom - top) * (n === 2 && legible(26) > 44 ? 0.265 : 0.3));
      let y = top;
      this.devices.forEach((d, i) => {
        this.playerPanel(W / 2, y + ph / 2, 1180, ph, i, d, 'tall');
        y += ph + 24;
      });
      this.rulesTall(y + 8, end);
    } else {
      const small = compact();
      // Um jogador no toque (também no tablet): painel largo, para o celular desenhado ter o nome dos botões.
      const shape: Shape = n === 1 ? (small || wantsTouchControls() || this.devices[0] === 'touch' ? 'wide' : 'desk') : small ? 'half' : 'desk';
      const w = shape === 'wide' ? 1100 : shape === 'half' ? 580 : 520;
      const py = shape === 'desk' ? 268 : 260;
      this.devices.forEach((d, i) => this.playerPanel(n === 1 ? W / 2 : W / 2 + (i ? 300 : -300), py, w, 300, i, d, shape));
      if (small) this.rules(526, 1200, 196);
      else this.rules(518, 1080, 162);
      this.buttons(160, W - 170, 668, small ? 1.1 : 1);
    }

    const kb = this.input.keyboard!;
    kb.on('keydown-ENTER', () => this.play());
    kb.on('keydown-SPACE', () => this.play());
    kb.on('keydown-ESC', () => this.back());
  }

  private buttons(x0: number, x1: number, y: number, s: number): void {
    hotkey(this, pillButton(this, x0, y, '◀  VOLTAR', () => this.back(), 230).setScale(s), 'ESC', PAD.B);
    hotkey(this, pillButton(this, x1, y, 'JOGAR  ▶', () => this.play(), 250, 0xffe066).setScale(s), 'ENTER', PAD.A);
  }

  update(): void {
    const pad = this.input.gamepad?.gamepads.find((p) => p && p.connected);
    if (!pad) return;
    const a = !!pad.buttons[0]?.pressed || !!pad.buttons[9]?.pressed;
    const b = !!pad.buttons[1]?.pressed;
    if (a && !this.prevPad.a) this.play();
    if (b && !this.prevPad.b) this.back();
    this.prevPad = { a, b };
  }

  // ---------- painel de um jogador: cabeçalho, desenho do controle, legenda e rodapé ----------

  private playerPanel(cx: number, cy: number, w: number, h: number, i: number, d: DeviceId, shape: Shape): void {
    panel(this, cx, cy, w, h);
    const kind = DEVICES[d].kind;
    const L = cx - w / 2;
    const T = cy - h / 2;
    const tall = shape === 'tall';
    const f = tall ? Math.min(48, Math.max(legible(26), h * 0.078)) : legible(shape === 'desk' ? 16 : 17);
    const one = shape !== 'desk' && kind === 'gesture';

    // Espaço de cada parte. O desenho fica à esquerda (na metade deitada, no alto à direita).
    let art: Box;
    let leg: Box;
    let cols = 1;
    let headW = w - 90;
    if (tall) {
      const aw = kind === 'gesture' ? 190 : kind === 'gamepad' ? 480 : 540;
      const headH = f * 1.9;
      art = { x: L + 36 + aw / 2, y: T + headH + (h - headH - f * 1.7) / 2, w: aw, h: h - headH - f * 1.9 };
      leg = { x: L + aw + 74, y: T + 24, w: w - aw - 104, h: h - 24 - f * 1.9 };
      // Nome comprido divide a linha com a legenda: fica só sobre o desenho.
      headW = aw - f * 1.6;
      if (kind === 'gesture') {
        leg.y = T + headH;
        leg.h = h - headH - 20;
        headW = w - 160;
        art.h = h - headH - 30;
        art.y = T + headH + art.h / 2;
      }
    } else if (shape === 'wide') {
      const aw = kind === 'touch' ? 490 : kind === 'gamepad' ? 360 : 430;
      art = { x: L + 30 + aw / 2, y: cy, w: aw, h: 262 };
      leg = { x: L + aw + 64, y: T + 62, w: w - aw - 90, h: one ? 226 : 176 };
      cols = one ? 1 : 2;
      headW = leg.w - 56;
    } else if (shape === 'half') {
      art = { x: cx + 158, y: T + 66, w: one ? 170 : 236, h: one ? 100 : 104 };
      leg = one ? { x: L + 24, y: T + 62, w: w - 48, h: 226 } : { x: L + 20, y: T + 124, w: w - 40, h: 126 };
      if (one) art = { x: cx + 200, y: T + 210, w: 130, h: 100 };
      cols = one ? 1 : 2;
      headW = one ? w - 100 : 210;
    } else {
      art = kind === 'keyboard' ? { x: cx, y: cy - 24, w: 453, h: 194 } : kind === 'gamepad' ? { x: cx - 105, y: cy + 18, w: 300, h: 200 } : { x: cx - (kind === 'gesture' ? 166 : 104), y: cy, w: kind === 'gesture' ? 170 : 270, h: 152 };
      leg = kind === 'keyboard' ? { x: L + 15, y: cy + 52, w: w - 24, h: 72 } : kind === 'gamepad' ? { x: cx + 78, y: cy - 92, w: 176, h: 198 } : { x: kind === 'gesture' ? cx - 68 : cx + 66, y: cy - 90, w: kind === 'gesture' ? 318 : 184, h: 192 };
      cols = kind === 'keyboard' ? 3 : 1;
    }

    // Cabeçalho: número do jogador e nome do controle.
    const r = tall ? f * 0.8 : shape === 'desk' ? 26 : 20;
    const hx = shape === 'wide' ? leg.x : tall ? L + 30 : L + 12;
    const hy = tall ? T + f * 1.15 : shape === 'desk' ? cy - 112 : T + 34;
    playerBadge(this, hx + r, hy, i + 1, r);
    const name = this.add.text(hx + r * 2 + 10, hy, DEVICES[d].name, { fontFamily: BODY_FONT, fontSize: `${tall ? f : legible(20)}px`, color: DARK }).setOrigin(0, 0.5);
    if ((tall || (shape === 'half' && !one)) && name.width > headW) name.setText(tr(DEVICES[d].name).replace(' · ', '\n')).setY(hy + (tall ? f * 0.45 : 12));
    boxTr(name, headW);

    if (kind === 'cpu') {
      this.add
        .text(cx, cy + 10, 'O computador joga sozinho.\nCorre para o seu lado, luta,\ncontra-golpeia e pega itens.', { fontFamily: BODY_FONT, fontSize: tall ? `${f}px` : fpx(22), color: DARK, align: 'center' })
        .setOrigin(0.5);
      return;
    }

    let rows: Row[];
    let foot = '';
    const reserve = actionKey(d, 'reserve');
    if (kind === 'keyboard') {
      const sets = this.keySets(d);
      rows = sets.map(({ label, color, codes }) => ({ chip: codes.map(keyTag).join(' '), label, color }));
      this.keyboardDraw(art, sets);
      const sprint = this.keysOf(d).sprint?.[0];
      foot = sprint ? trf('Correr: {0} ou 2× na direção. RESERVA: [{1}].', keyTag(sprint), reserve) : trf('Correr: 2× na direção. RESERVA: [{0}].', reserve);
    } else if (kind === 'gamepad') {
      rows = this.padRows(d);
      const at = this.padDraw(art, i);
      if (cols === 1) this.padLines(rows, at, leg);
      foot = settings().pad?.guard ? trf('RESERVA: [{0}].', reserve) : trf('LB e RB também defendem. RESERVA: [{0}].', reserve);
    } else if (kind === 'gesture') {
      rows = this.gestureRows();
      const base = shape === 'desk' ? 0.56 : Math.min(art.w / 306, art.h / 170);
      gestureArt(this, art.x, art.y).setScale(base);
    } else {
      rows = [
        { chip: '◀ ▶', label: 'Mover', color: 0x10223a },
        { chip: '▼', label: 'Agachar', color: 0x10223a },
        { chip: 'PULA', label: 'Pular', color: 0x10223a },
        { chip: 'ATQ', label: 'Atacar', color: 0x10223a },
        { chip: 'DEF', label: 'Defender', color: 0x10223a },
        { chip: 'PEGA', label: 'Pegar item', color: 0x10223a },
      ];
      this.phoneDraw(art, i, shape === 'wide' ? tag(12) : tall ? Math.min(f, 46) : 0);
      foot = tr('Correr: 2× em ◀ ou ▶ e segure.');
    }
    // Letra grande em caixa estreita: a palavra curta ("Pegar item" em alemão tem 17 letras).
    if (shape !== 'desk') rows = rows.map((r) => (r.label === 'Pegar item' ? { ...r, label: 'Pegar' } : r));
    this.legend(leg, rows, cols, f, tall ? Math.min(f, 46) : tag(13), shape === 'desk' && kind === 'keyboard');
    if (foot) {
      const fx = shape === 'wide' ? leg.x + leg.w / 2 : cx;
      const fy = shape === 'desk' ? cy + (kind === 'keyboard' ? 136 : 134) : tall ? T + h - f * 0.95 : T + h - 26;
      const t = noTr(this.add.text(fx, fy, '', { fontFamily: BODY_FONT, fontSize: tall ? `${f}px` : fpx(14), color: FOOT })).setText(foot).setOrigin(0.5);
      boxTr(t, (shape === 'wide' ? leg.w : w) - 30);
    }
  }

  /** Etiqueta (cápsula na cor do botão) + ação, em colunas. `loose`: cada etiqueta com a sua largura. */
  private legend(b: Box, rows: Row[], cols: number, f: number, chipF: number, loose: boolean): void {
    const per = Math.ceil(rows.length / cols);
    const stepX = b.w / cols;
    const stepY = b.h / per;
    const ch = Math.min(stepY - 6, chipF * 1.75);
    const chips = rows.map((r) => noTr(this.add.text(0, 0, '', { fontFamily: FONT, fontSize: `${chipF}px`, color: '#ffffff' })).setText(tr(r.chip)).setOrigin(0.5).setDepth(1));
    const widths = chips.map((t) => Math.max(ch, t.width + chipF * 0.9));
    const labels = rows.map((r, n) => {
      const col = loose ? n % cols : Math.floor(n / per);
      const row = loose ? Math.floor(n / cols) : n % per;
      const cw = loose ? widths[n] : Math.max(...widths.filter((_, k) => Math.floor(k / per) === col));
      const x = b.x + col * stepX;
      const y = b.y + (row + 0.5) * stepY;
      const g = this.add.graphics();
      g.fillStyle(INK).fillRoundedRect(x - 2, y - ch / 2 - 2, cw + 4, ch + 4, loose ? 3 : ch / 2);
      g.fillStyle(r.color).fillRoundedRect(x, y - ch / 2, cw, ch, loose ? 2 : ch / 2 - 1);
      chips[n].setPosition(x + cw / 2, y);
      const t = this.add.text(x + cw + f * 0.45, y, r.label, { fontFamily: BODY_FONT, fontSize: `${loose ? legible(15) : f}px`, color: DARK }).setOrigin(0, 0.5);
      return { t, room: stepX - cw - f * 0.45 - 6 };
    });
    boxGroup(labels.map((l) => l.t), Math.min(...labels.map((l) => l.room)));
  }

  // ---------- teclado ----------

  /** As teclas de cada ação, com o que a pessoa trocou em "Trocar botões". */
  private keysOf(d: DeviceId): KeyLayout {
    return merged(KEY_LAYOUTS[d] ?? {}, settings().keys?.[d]) as KeyLayout;
  }

  private keySets(d: DeviceId): Array<{ label: string; color: number; codes: number[] }> {
    const k = this.keysOf(d);
    // Teclado inteiro: todas; nas metades, a principal (na esquerda, W e Espaço pulam).
    const cut = (l: number[] | undefined, n = 1) => (l ?? []).slice(0, d === 'kb-full' ? 3 : n);
    const [l, r] = [cut(k.left), cut(k.right)];
    return [
      { label: 'Mover', color: C.move, codes: l.flatMap((c, n) => [c, r[n]]).filter((c) => c !== undefined) },
      { label: 'Pular', color: C.jump, codes: cut(k.jump, 2) },
      { label: 'Agachar', color: C.crouch, codes: cut(k.crouch) },
      { label: 'Defender', color: C.guard, codes: cut(k.guard) },
      { label: 'Atacar', color: C.atk, codes: cut(k.attack) },
      { label: 'Pegar item', color: C.pick, codes: cut(k.pick) },
    ];
  }

  /** Silhueta do teclado: as teclas usadas acendem na cor da ação (retângulos atrás dos furos). */
  private keyboardDraw(b: Box, sets: Array<{ color: number; codes: number[] }>): void {
    if (!this.textures.exists('keyboard_sil')) return void keyboardArt(this, b.x, b.y, 'full').setScale(Math.min(b.w / 350, b.h / 145));
    const k = Math.min(b.w / 280, b.h / 120);
    for (const { color, codes } of sets)
      for (const code of codes) {
        const at = KEY_AT[code];
        if (at) this.add.rectangle(b.x + (at[0] - 0.5 - 140) * k, b.y + (at[1] - 0.5 - 60) * k, (at[2] + 1) * k, 12 * k, color).setOrigin(0);
      }
    this.add.image(b.x, b.y, 'keyboard_sil').setDisplaySize(280 * k, 120 * k).setTint(INK);
  }

  // ---------- controle ----------

  private padRows(d: DeviceId): Row[] {
    const FACE: Record<string, [number, [number, number]]> = { A: [0x4caf50, [174, 67]], B: [0xe5533d, [185, 56]], X: [0x3f7fd9, [163, 56]], Y: [0xc79a10, [174, 45]] };
    const row = (act: 'pick' | 'guard' | 'attack' | 'jump', label: string): Row => {
      const chip = actionKey(d, act);
      return { chip, label, color: FACE[chip]?.[0] ?? 0x5a6472, at: FACE[chip]?.[1] };
    };
    return [
      row('pick', 'Pegar item'),
      row('guard', 'Defender'),
      row('attack', 'Atacar'),
      row('jump', 'Pular'),
      { chip: '◉', label: 'Mover', color: 0x5a6472, at: [66, 56] },
      { chip: '▼', label: 'Agachar', color: 0x5a6472, at: [88, 92] },
    ];
  }

  /** Silhueta do controle na cor do jogador (os botões aparecem pelos furos). Devolve viewBox → tela. */
  private padDraw(b: Box, i: number): (x: number, y: number) => [number, number] {
    const k = Math.min(b.w / 240, b.h / 160);
    const at = (x: number, y: number): [number, number] => [b.x + (x - 120) * k, b.y + (y - 80) * k];
    const holes: Array<[number, number, number, number]> = [
      [174, 67, 5.2, 0x4caf50], // A
      [185, 56, 5.2, 0xe5533d], // B
      [163, 56, 5.2, 0x3f7fd9], // X
      [174, 45, 5.2, 0xf2c230], // Y
      [66, 56, 13, INK], // analógico esquerdo
      [150, 82, 13, INK], // analógico direito
      [88, 82, 9, INK], // direcional
      [120, 40, 8.5, INK], // botão central
    ];
    for (const [x, y, r, c] of holes) {
      const [hx, hy] = at(x, y);
      this.add.circle(hx, hy, r * k, c);
    }
    if (this.textures.exists('xbox')) this.add.image(b.x, b.y, 'xbox').setDisplaySize(240 * k, 160 * k).setTint(PLAYER_TINT[i]);
    else gamepadArt(this, b.x, b.y, PLAYER_TINT[i]).setScale(0.68 * k);
    return at;
  }

  /** Linha de cada botão do desenho até a legenda (uma coluna só). */
  private padLines(rows: Row[], at: (x: number, y: number) => [number, number], leg: Box): void {
    const g = this.add.graphics().lineStyle(2.5, 0xe67e22, 1);
    rows.forEach((r, n) => {
      if (!r.at) return;
      const [ax, ay] = at(...r.at);
      g.lineBetween(ax, ay, leg.x - 4, leg.y + ((n + 0.5) * leg.h) / rows.length);
      g.fillStyle(0xe67e22).fillCircle(ax, ay, 2.5);
    });
  }

  // ---------- gestos e toque ----------

  /** Gestos: com o dedo, tudo na tela; com o mouse, os botões dele. */
  private gestureRows(): Row[] {
    const touch = wantsTouchControls();
    const color = 0x10223a;
    return [
      { chip: '◀ ▶', label: 'Arraste: anda (longe, corre)', color },
      { chip: '▲', label: 'Deslize ▲: pula', color },
      { chip: '▼', label: 'Arraste ▼: agacha', color },
      { chip: '•', label: touch ? 'Toque rápido: ataca' : 'Clique: ataca', color: C.atk },
      { chip: '••', label: touch ? 'Segure parado: pega' : 'Segure ou botão do meio: pega', color: C.pick },
      { chip: '+', label: touch ? 'Segundo dedo: defende' : 'Botão direito: defende', color: C.guard },
    ];
  }

  /**
   * O aparelho da pessoa (deitado ou em pé) com os botões onde o jogo os põe (touchLayout). Em pé, a faixa
   * do jogo é encurtada para sobrar lugar aos botões. `letter`: tamanho do nome em cada um (0 = sem nome).
   */
  private phoneDraw(b: Box, i: number, letter: number): void {
    const P = VIEW.portrait;
    const side = this.devices.length === 1 || P ? 'full' : i ? 'right' : 'left';
    const { specs } = touchLayout(side, undefined, false, false, false, undefined, 1);
    const y0 = P ? portraitPanelTop() : 0;
    const strip = P ? Math.min(300, PORTRAIT.worldH) : 0;
    const vh = VIEW.h - y0 + strip;
    const k = Math.min((b.w - 24) / W, (b.h - 24) / vh);
    const [w, h] = [W * k, vh * k];
    const [x, y] = [b.x - w / 2, b.y - h / 2];
    const g = this.add.graphics();
    g.fillStyle(INK).fillRoundedRect(x - 12, y - 12, w + 24, h + 24, 20);
    g.fillStyle(0x39b5fd).fillRoundedRect(x, y, w, h, 8);
    // Chão da fase: no meio da tela deitada; em pé, logo acima do painel dos botões.
    if (P) {
      g.fillStyle(0x8fbf4a).fillRect(x, y + strip * k * 0.62, w, strip * k * 0.38);
      g.fillStyle(0x16304d).fillRect(x, y + strip * k, w, h - strip * k);
    } else g.fillStyle(0x8fbf4a).fillRect(x, y + h * 0.6, w, h * 0.12);
    const NAME: Record<string, string> = { left: '◀', right: '▶', crouch: '▼', jump: 'PULA', attack: 'ATQ', guard: 'DEF', pick: 'PEGA' };
    for (const [id, bx, by, r] of specs) {
      if (!NAME[id]) continue;
      const [cx, cy] = [x + bx * k, y + (by - y0 + strip) * k];
      g.fillStyle(0x10223a, 0.75).fillCircle(cx, cy, r * k);
      g.lineStyle(3, 0xfff7dc, 0.95).strokeCircle(cx, cy, r * k);
      // Deitado, PEGA e DEF são vizinhos: o nome do PEGA anda um pouco para fora.
      const dx = !P && id === 'pick' ? -letter * 0.8 : 0;
      // Em pé o vizinho é o PULA: o nome do PEGA sobe para a borda do círculo.
      const dy = id === 'pick' ? (P ? -r * k * 0.9 : compact() ? -letter * 0.8 : 0) : 0;
      if (letter) boxTr(this.add.text(cx + dx, cy + dy, NAME[id], { fontFamily: FONT, fontSize: `${letter}px`, color: '#fff7dc', stroke: '#10223a', strokeThickness: 5 }).setOrigin(0.5), 400 * k);
    }
  }

  // ---------- regras ----------

  private ruleTexts(): Array<[string, string]> {
    return [
      ['skull_avatar', 'Um golpe derruba.\nVale para você também!'],
      ['shield', 'DEFENDER bloqueia.\nATACAR na hora: CONTRA!'],
      ['crouch', 'Agache: foge de tiros\ne bate embaixo.'],
      ['double', 'PULAR de novo no ar:\npulo duplo.'],
      ['items', 'PEGAR em cima de um item:\nvocê vira a criatura.'],
      ['goal', this.mode === 'story' ? 'Chegue ao fim da fase,\ndo outro lado.' : 'Derrubou o rival? Corra\naté o lado dele e vença.'],
    ];
  }

  /** Desenho de cada regra, centrado em (0, 0). */
  private ruleIcon(icon: string): Phaser.GameObjects.GameObject[] {
    if (icon === 'items')
      return [
        this.add.image(-7, -16, 'bone', 0).setScale(0.6),
        this.add.image(13, -2, 'harpoon').setScale(0.5).setAngle(45),
        this.add.image(3, 16, 'spear_item').setScale(0.6),
        this.add.image(-16, 4, 'crest_item').setScale(0.45),
      ];
    if (icon === 'goal') return [this.add.image(0, 26, 'skull_spike').setOrigin(0.5, 1).setScale(0.55)];
    if (icon === 'shield') return [this.add.image(0, 0, 'shield').setScale(1.4)];
    if (icon === 'crouch') return [this.add.sprite(0, -6, 'skull_idle', 0).setScale(0.55, 0.36)];
    if (icon === 'double') return [this.add.triangle(0, -10, 0, 14, 8, 0, 16, 14, 0xffe066), this.add.triangle(0, 10, 0, 14, 8, 0, 16, 14, 0xffe066)];
    return [this.add.image(0, 0, icon).setScale(0.26)];
  }

  private ruleText(x: number, y: number, text: string, size: number): Phaser.GameObjects.Text {
    return noTr(this.add.text(x, y, '', { fontFamily: BODY_FONT, fontSize: `${size}px`, color: '#fff7dc', lineSpacing: 2 }))
      .setText(text)
      .setOrigin(0, 0.5);
  }

  /** Deitado: 3 colunas de 2, até 2 linhas cada (3 numa tradução comprida, antes de encolher a letra). */
  private rules(y: number, w: number, h: number): void {
    this.add.graphics().fillStyle(0x10223a, 0.88).fillRoundedRect(W / 2 - w / 2, y - h / 2, w, h, 18);
    const cellW = w / 3;
    const cellH = (h - 14) / 2;
    const texts = this.ruleTexts().map(([icon, text], k) => {
      const x = W / 2 - w / 2 + (k % 3) * cellW;
      const cy = y - h / 2 + 7 + cellH * (Math.floor(k / 3) + 0.5);
      this.add.container(x + 48, cy, this.ruleIcon(icon));
      return this.ruleText(x + 84, cy, say(text), legible(15));
    });
    const glue = lang() === 'ja' || lang() === 'zh-CN' ? '' : ' ';
    if (compact())
      for (const t of texts)
        if (t.width > cellW - 94) t.setLineSpacing(-2).setWordWrapWidth(cellW - 94).setText(t.text.replace(/\n/g, glue));
    for (let f = legible(15); f > 12 && texts.some((t) => t.height > cellH); ) {
      f--;
      texts.forEach((t) => t.setFontSize(f));
    }
    boxGroup(texts, cellW - 94);
  }

  /** Em pé: uma coluna de 6 regras entre `top` e `bottom`; sem altura para isso, 2 colunas de 3. */
  private rulesTall(top: number, bottom: number): void {
    const min = legible(26);
    const room = bottom - top - 24;
    const cols = room / 6 < min * 1.55 ? 2 : 1;
    const per = 6 / cols;
    const cellH = Math.min(290, room / per);
    const w = 1180;
    const h = cellH * per + 24;
    const y0 = top + (bottom - top - h) / 2;
    this.add.graphics().fillStyle(0x10223a, 0.88).fillRoundedRect(W / 2 - w / 2, y0, w, h, 24);
    // Duas linhas por regra quando a altura deixa; senão a frase corre numa linha só, na maior letra que couber.
    const two = cellH >= min * 2.5;
    const size = Math.max(min, Math.min(54, cellH * (two ? 0.4 : 0.5)));
    const s = Math.min(2, Math.max(1.2, cellH / 78));
    const cellW = w / cols;
    const glue = lang() === 'ja' || lang() === 'zh-CN' ? '' : ' ';
    const texts = this.ruleTexts().map(([icon, text], k) => {
      const x = W / 2 - w / 2 + Math.floor(k / per) * cellW;
      const cy = y0 + 12 + cellH * ((k % per) + 0.5);
      this.add.container(x + 28 + 40 * s, cy, this.ruleIcon(icon)).setScale(s);
      const full = say(text);
      return { t: this.ruleText(x + 28 + 88 * s, cy, two ? full : full.replace(/\n/g, glue), size), full };
    });
    const max = cellW - 52 - 88 * s;
    let f = size;
    const over = () => texts.some(({ t }) => t.width > max || t.height > cellH - 2);
    const shrink = (to: number) => {
      while (f > to && over()) {
        f = Math.max(to, f - 1);
        for (const { t } of texts) t.setFontSize(f);
      }
    };
    shrink(min);
    if (!over()) return;
    // Nem na menor letra: quebra na largura e, por segurança, encolhe o resto.
    for (const { t, full } of texts) {
      if (t.width <= max) continue;
      t.setText(full);
      if (t.width > max) t.setWordWrapWidth(max).setText(full.replace(/\n/g, glue));
    }
    shrink(14);
  }

  private play(): void {
    // História: mapa de fases (com a visual novel antes de cada uma). Versus: direto para a partida.
    // História: depois da primeira fase, o ponto de partida é a Vila.
    // Jogo novo: direto para o prólogo, na Vila dos Ossos.
    // Modo livre: começa no mapa do mundo inteiro (o prólogo fica opcional).
    if (this.mode === 'story') {
      if (isFreePlay()) this.scene.start('world', { devices: this.devices });
      else if (completedCount() > 0) this.scene.start('village', { devices: this.devices });
      else this.scene.start('map', { devices: this.devices, area: 'prologo' });
    }
    // Versus: antes da partida, cada um escolhe as habilidades que vai usar.
    else this.scene.start('loadout', { devices: this.devices, level: this.level });
  }

  private back(): void {
    this.scene.start('controls', { mode: this.mode, devices: this.devices, level: this.level });
  }
}
