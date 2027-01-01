import Phaser from 'phaser';
import { BODY_FONT, FONT, H, PORTRAIT, VIEW, W, wantsTouchControls } from '../config';
import type { DeviceId } from '../game/controls';
import { getCoins } from '../game/progress';
import { sfx } from '../game/settings';
import { playMusic } from '../game/music';
import { UPGRADES, buyUpgrade, hasUpgrade, kingsBeaten, kingsToUnlock } from '../game/upgrades';
import { pillButton } from '../ui/devices';
import { hotkey, PAD } from '../ui/hotkey';
import { compact, fpx, legible } from '../ui/fit';
import { innerPx, modeHint, tagPx, wrapFit } from '../ui/boxtext';
import { announceAchievements } from '../game/achievements';
import { finishBeasts, queueBeasts } from '../game/lazytex';
import { makeShopArt } from '../ui/shopart';
import { Px } from '../ui/pixelart';
import { boxTr, noTr, tr, trf } from '../i18n';

// Ícones próprios do Empório (Reflexo de Osso e Manto de Nuvem) em pixel art, na grade do `bone`
// original: contorno escuro, 3 tons por cor e luz de cima à esquerda. Legíveis sobre o creme do
// cartão e sobre a linha escura do Loadout (por isso a ControlsScene também os prepara).
const ICON_INK = 0x1d1a2b;
/** Cola `top` (já contornado) sobre `base`. */
function stamp(base: Px, top: Px): void {
  for (let i = 0; i < top.data.length; i++) if (top.data[i] !== -1) base.data[i] = top.data[i];
}
function reflexIcon(): Px {
  const S = 18;
  const shield = new Px(S, S);
  const D = 0x2f6fd0, M = 0x6fb8ff, L = 0xd8f0ff;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const a = (x - 8.5) ** 2 + (y - 8.5) ** 2;
      const b = (x - 12) ** 2 + (y - 8.5) ** 2;
      if (a <= 7.8 ** 2 && b > 5.6 ** 2) shield.set(x, y, M);
    }
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      if (shield.get(x, y) === -1) continue;
      const edgeOut = (x - 8.5) ** 2 + (y - 8.5) ** 2 > 6.6 ** 2;
      if (edgeOut && y <= 8) shield.set(x, y, L);
      else if (y >= 11 || (!edgeOut && y > 4)) shield.set(x, y, D);
    }
  shield.outline(ICON_INK);
  const bone = new Px(S, S);
  const B = 0xefe1ab, BS = 0xb492a7, BL = 0xfffbe8;
  for (let i = 0; i <= 7; i++) {
    const x = 5 + i, y = 11 - i;
    bone.set(x, y, B); bone.set(x + 1, y, B); bone.set(x + 1, y + 1, BS); bone.set(x, y + 1, B);
  }
  // Cabeças do osso: dois nós de 2x2 de cada lado, como no `bone` original.
  for (const [x, y] of [[2, 12], [4, 14], [13, 2], [15, 4]]) bone.rect(x, y, 3, 3, B);
  bone.rect(4, 13, 2, 2, B); bone.rect(13, 4, 2, 2, B);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if (bone.get(x, y) === -1) continue;
    if (bone.get(x + 1, y) === -1 || bone.get(x, y + 1) === -1) bone.set(x, y, BS);
    else if (bone.get(x - 1, y) === -1 || bone.get(x, y - 1) === -1) bone.set(x, y, BL);
  }
  bone.outline(ICON_INK);
  stamp(shield, bone);
  return shield;
}
function cloakIcon(): Px {
  const p = new Px(20, 14);
  const D = 0x8a9ab8, M = 0xb8c6dc, L = 0xe8eef8;
  const puffs: Array<[number, number, number]> = [[5, 8, 3], [9, 5, 4], [14, 7, 3], [11, 10, 2], [6, 10, 2]];
  for (const [x, y, r] of puffs) p.disc(x, y, r, M);
  p.rect(4, 9, 13, 3, M);
  for (const [cx, cy, r] of puffs.slice(0, 3)) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = x * x + y * y;
      if (d > r * r + r * 0.6) continue;
      if (x + y <= -r && d > (r - 1.4) ** 2) p.set(cx + x, cy + y, L);
    }
  }
  for (let y = 0; y < 14; y++) for (let x = 0; x < 20; x++) {
    if (p.get(x, y) === -1) continue;
    if (p.get(x, y + 1) === -1 || p.get(x + 1, y) === -1 || (p.get(x, y + 2) === -1 && y > 7)) p.set(x, y, D);
  }
  // risquinho de sombra entre os pufes de cima
  p.set(12, 9, D); p.set(12, 8, D); p.set(7, 7, D); p.set(7, 8, D);
  p.outline(ICON_INK);
  return p;
}
/** Cadeado da carta trancada (R4-08): arco de ferro e corpo dourado com o buraco da chave. */
function lockIcon(): Px {
  const p = new Px(12, 14);
  const IRON = 0x8a93a8, IRON_L = 0xc8d0de, G = 0xe0a83a, GL = 0xffd77a, GD = 0x9a6418;
  // Arco (2 px de grosso), aberto embaixo.
  p.rect(3, 1, 6, 2, IRON); p.rect(2, 2, 2, 5, IRON); p.rect(8, 2, 2, 5, IRON);
  p.rect(3, 1, 3, 1, IRON_L); p.set(2, 3, IRON_L);
  // Corpo.
  p.rect(1, 6, 10, 7, G);
  p.rect(1, 6, 10, 1, GL); p.rect(1, 7, 1, 5, GL);
  p.rect(1, 12, 10, 1, GD); p.rect(10, 7, 1, 6, GD);
  // Buraco da chave.
  p.rect(5, 8, 2, 2, ICON_INK); p.set(5, 10, ICON_INK); p.set(6, 10, ICON_INK); p.set(5, 11, ICON_INK);
  p.outline(ICON_INK);
  return p;
}
// PR5-01: ícones das ondas de 5 e 7 reis.
/** Duas velas acesas, uma um pouco mais alta. */
function candlesIcon(): Px {
  const p = new Px(16, 18);
  const wax = (x: number, y: number) => {
    p.rect(x, y, 5, 16 - y, 0xefe1ab); p.rect(x, y, 1, 16 - y, 0xfffbe8); p.rect(x + 4, y, 1, 16 - y, 0xb492a7);
    p.set(x + 1, y + 1, 0xfffbe8); p.set(x + 1, y + 2, 0xfffbe8);
    p.rect(x + 1, y - 4, 3, 3, 0xff9f1c); p.set(x + 2, y - 5, 0xff9f1c); p.rect(x + 2, y - 3, 1, 2, 0xffe066); p.set(x + 2, y - 1, 0x5a3a22);
  };
  wax(2, 6);
  wax(9, 9);
  p.outline(ICON_INK);
  return p;
}
/** Placa de osso com uma trinca. */
function shellIcon(): Px {
  const p = new Px(18, 18);
  for (let y = 1; y <= 16; y++) {
    const half = y < 9 ? 7 : Math.round(7 * Math.sqrt(1 - ((y - 8.5) / 8.5) ** 2));
    for (let x = 9 - half; x < 9 + half; x++) p.set(x, y, x < 9 - half + 2 || y === 1 ? 0xfffbe8 : x > 9 + half - 3 ? 0xb492a7 : 0xefe1ab);
  }
  for (const [x, y] of [[10, 2], [10, 3], [9, 4], [9, 5], [10, 6], [11, 7], [10, 8], [9, 9]]) p.paintIf(x, y, 0x7a5a78);
  p.outline(ICON_INK);
  return p;
}
/** Bolso de couro com um osso saindo dele. */
function pocketIcon(): Px {
  const p = new Px(18, 18);
  p.rect(8, 3, 3, 6, 0xefe1ab); p.rect(6, 1, 3, 3, 0xefe1ab); p.rect(10, 1, 3, 3, 0xfffbe8); p.rect(10, 4, 1, 4, 0xb492a7);
  p.rect(2, 7, 14, 8, 0x9a6438); p.rect(3, 15, 12, 1, 0x9a6438); p.rect(2, 7, 14, 2, 0xc08a52); p.rect(14, 9, 2, 6, 0x6e4324);
  for (let x = 4; x < 14; x += 2) p.set(x, 13, 0xe8c48a);
  p.rect(8, 9, 2, 2, 0xffd77a);
  p.outline(ICON_INK);
  return p;
}
/** Gera as texturas `icon_reflex` (72x72), `icon_cloak` (80x56) e `icon_lock` (48x56) uma única vez. */
export function makeUpgradeIcons(scene: Phaser.Scene): void {
  if (!scene.textures.exists('icon_reflex')) reflexIcon().toTexture(scene, 'icon_reflex', 4);
  if (!scene.textures.exists('icon_cloak')) cloakIcon().toTexture(scene, 'icon_cloak', 4);
  if (!scene.textures.exists('icon_candles')) candlesIcon().toTexture(scene, 'icon_candles', 4);
  if (!scene.textures.exists('icon_shell')) shellIcon().toTexture(scene, 'icon_shell', 4);
  if (!scene.textures.exists('icon_pocket')) pocketIcon().toTexture(scene, 'icon_pocket', 4);
  if (!scene.textures.exists('icon_lock')) lockIcon().toTexture(scene, 'icon_lock', 4);
}

/**
 * Empório da Orelha-Preta: a loja de aprimoramentos (no espírito do Empório do Cuphead), um
 * interior de madeira com balcão, prateleiras e lampião. Atrás do balcão, o Mercador: o ladrão
 * encapuzado de olhos acesos (à moda do mercador de Resident Evil 4). Ele não fala: escreve a giz
 * numa lousa. A Orelha-Preta, a ovelha que dá nome à loja, dorme em cima do balcão.
 * ◀ ▶ escolhe, Enter/A compra, Esc/B volta ao mapa do mundo.
 */
export class ShopScene extends Phaser.Scene {
  lastData: { devices?: DeviceId[]; area?: string; from?: string; sel?: number; said?: string } = {};
  /** Aberta de novo por um giro da tela: sem entrada nem saudação. */
  private turned = false;
  private said = '';
  private sel = 0;
  private cards: Array<{ box: Phaser.GameObjects.Container; frame: Phaser.GameObjects.Rectangle; tag: Phaser.GameObjects.Text; icon: Phaser.GameObjects.Image; lock: Phaser.GameObjects.Container; lockText: Phaser.GameObjects.Text }> = [];
  private coinText!: Phaser.GameObjects.Text;
  private signText!: Phaser.GameObjects.Text;
  private nameText!: Phaser.GameObjects.Text;
  private howText!: Phaser.GameObjects.Text;
  /** Botão COMPRAR (R5-12: fica cinza e diz TRANCADO na carta que ainda não chegou). */
  private buyBtn?: { g: Phaser.GameObjects.Graphics; t: Phaser.GameObjects.Text; w: number; label?: string };
  private sheep!: Phaser.GameObjects.Sprite;
  private ear!: Phaser.GameObjects.Ellipse;
  private merchant!: Phaser.GameObjects.Sprite;
  private signFont = 17;
  private signBox?: { x: number; y: number; w: number; h: number; feet: number };
  /** Segredo: parado um tempo no Empório, a ovelha dá uma mordida na placa. */
  private idleAt = 0;
  private bitten = false;
  private prevPad = { l: true, r: true, u: true, d: true, a: true, b: true };

  constructor() {
    super('shop');
  }

  init(data: { devices?: DeviceId[]; area?: string; from?: string; sel?: number; said?: string; turned?: boolean }): void {
    this.idleAt = 0;
    this.bitten = false;
    this.lastData = data;
    this.turned = !!data.turned;
    this.sel = data.sel ?? 0;
    this.said = data.said ?? '';
    this.cards = [];
    this.buyBtn = undefined;
    this.prevPad = { l: true, r: true, u: true, d: true, a: true, b: true };
  }

  /** Girou a tela: a mesma carta, e a lousa como estava. */
  keep(): object {
    return { sel: this.sel, said: this.said };
  }

  /** Escala de cada cartão (em pé os cartões ficam maiores, em grade). */
  private cardScale = 1;

  /** Construções desta tela (baixadas só quando ela abre). */
  preload(): void {
    queueBeasts(this, ['thief']);
  }

  create(): void {
    makeUpgradeIcons(this);
    playMusic('pradaria', 'emporio');
    const HH = this.scale.height;
    if (VIEW.portrait) return this.createPortrait(HH);
    if (compact()) return this.createCompact();
    const oy = Math.max(0, (HH - H) / 2);
    const gy = oy + 250;
    this.interior(HH, oy, gy, 1);
    // Ouro.
    this.topBar(oy + 44);

    // Prateleira: um cartão por aprimoramento.
    // Cartões cabem na largura, quantos forem os aprimoramentos.
    const cw = Math.min(190, Math.floor((W - 40) / UPGRADES.length) - 12);
    const x0 = W / 2 - ((UPGRADES.length - 1) * (cw + 12)) / 2;
    const cy = gy + 218;
    this.cardScale = 1;
    UPGRADES.forEach((u, i) => this.card(i, x0 + i * (cw + 12), cy, cw));
    this.descPanel(gy + 352, 1000, 96);
    this.hint(gy + 422);
    this.finishCreate();
  }

  /** Deitado: o ouro e o botão de voltar, no canto de cima. */
  private topBar(y: number, back = 0.8): void {
    this.add.image(W - 400, y, 'gold').setScale(1.6);
    this.coinText = this.add.text(W - 368, y, '', { fontFamily: FONT, fontSize: '34px', color: '#ffd84a', stroke: '#10223a', strokeThickness: 8 }).setOrigin(0, 0.5);
    hotkey(this, pillButton(this, W - 110, y, this.lastData.from === 'village' ? '◀ VILA' : '◀ MAPA', () => this.back(), 180).setScale(back), 'ESC', PAD.B);
  }

  /** No toque não há dica: tocar na carta e em COMPRAR já diz tudo. */
  private hint(y: number): void {
    const t = this.add.text(W / 2, y, '', { fontFamily: BODY_FONT, fontSize: fpx(16), color: '#bfd0e0' }).setOrigin(0.5);
    modeHint(t, { kb: '◀ ▶ escolhe  ·  Enter compra', pad: '◀ ▶ escolhe  ·  A compra', touch: '' });
  }

  /** Celular deitado: cartas deitadas em duas fileiras, na frente do balcão, e o painel largo embaixo. */
  private createCompact(): void {
    const HH = this.scale.height;
    // Sem toque (janela pequena no computador) sobra uma linha para a dica.
    const foot = wantsTouchControls() ? 14 : 40;
    const gy = wantsTouchControls() ? 238 : 226;
    this.interior(HH, 0, gy, 1, 1.18);
    this.topBar(44, 0.95);
    this.cardScale = 1;
    const [cw, ch, gap] = [236, 112, 12];
    const ph = 112;
    const py = HH - foot - ph / 2;
    const top = py - ph / 2 - 12 - ch * 1.5 - gap;
    this.grid(5, (i, c, r, n) => this.card(i, W / 2 + (c - (n - 1) / 2) * (cw + gap), top + r * (ch + gap), cw, ch));
    this.descPanel(py, W - 40, ph);
    if (!wantsTouchControls()) this.hint(HH - 19);
    this.finishCreate();
  }

  /** Distribui as cartas em fileiras de até `cols`, as de cima mais cheias. */
  private grid(cols: number, put: (i: number, col: number, row: number, inRow: number) => void): number {
    const rows = Math.ceil(UPGRADES.length / cols);
    let i = 0;
    for (let r = 0; r < rows; r++) {
      const n = Math.ceil((UPGRADES.length - i) / (rows - r));
      for (let c = 0; c < n; c++) put(i++, c, r, n);
    }
    return rows;
  }

  /**
   * O interior da loja: parede de tábuas, janela para a noite, prateleiras, lampião com luz quente,
   * balcão com o Mercador atrás, a lousa dele e a ovelha dormindo no tampo. `gy` = tampo do balcão.
   */
  private interior(HH: number, top: number, gy: number, S: number, chalk = 1): void {
    makeShopArt(this);
    finishBeasts(['thief']);
    this.add.tileSprite(0, 0, W, HH, 'shop_wall').setOrigin(0);
    // Rodapé e assoalho (da base do balcão para baixo, onde ficam os cartões).
    const floorY = gy + 132 * S;
    this.add.tileSprite(0, floorY, W, HH - floorY, 'shop_floor').setOrigin(0);
    this.add.rectangle(0, floorY, W, 6, 0x2a1a0e).setOrigin(0);
    this.add.rectangle(0, floorY + 6, W, HH - floorY, 0x10223a, 0.35).setOrigin(0);
    // Janela, prateleiras e o letreiro pendurado por cordas.
    this.add.image(150 * S, top + 40 * S, 'shop_window').setOrigin(0.5, 0).setScale(S);
    this.add.image(W / 2 - 300 * S, gy - 120 * S, 'shop_shelf').setOrigin(0.5, 1).setScale(S);
    const P = VIEW.portrait;
    const name = legible(20 * S, 11.3);
    const bw = 330 * S * Math.max(1, name / (20 * S));
    const by = top + 30 * S;
    if (P) {
      // Em pé o letreiro sobe para entre o botão de voltar e o ouro, em duas linhas.
      const y = PORTRAIT.topPad + 80;
      for (const dx of [-180, 180]) this.add.rectangle(W / 2 + dx, 0, 3, y, 0x3a2414).setOrigin(0.5, 0);
      this.board(W / 2, y, 440, 140, '', 0);
      const t = this.add.text(W / 2, y, 'EMPÓRIO DA ORELHA-PRETA', { fontFamily: FONT, fontSize: '48px', color: '#3a2412', align: 'center', wordWrap: { width: 400 } }).setOrigin(0.5);
      // Nome traduzido numa palavra só com hífen (alemão): quebra no hífen em vez de encolher.
      if (!/\s/.test(t.text)) noTr(t).setText(t.text.replace('-', '-\n'));
      wrapFit(t, 410, 122, 48);
    }
    if (!P) this.add.rectangle(W / 2 - bw / 2 + 24, 0, 3, by, 0x3a2414).setOrigin(0.5, 0);
    if (!P) this.add.rectangle(W / 2 + bw / 2 - 24, 0, 3, by, 0x3a2414).setOrigin(0.5, 0);
    if (!P) this.board(W / 2, by, bw, 54 * S, 'EMPÓRIO DA ORELHA-PRETA', name);
    // Lampião e sua luz (aditiva, piscando de leve).
    const lx = W / 2 - 190 * S;
    const ly = top + 70 * S;
    this.add.rectangle(lx, 0, 2, ly, 0x2a2a3a).setOrigin(0.5, 0);
    const glow = this.add.image(lx, ly + 36 * S, 'aura').setTint(0xffb050).setScale(5 * S).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.26, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add.image(lx, ly, 'shop_lamp').setOrigin(0.5, 0).setScale(S);
    // O Mercador atrás do balcão (pés escondidos pelo tampo).
    const mx = W / 2 + 40 * S;
    this.merchant = this.add.sprite(mx, gy + 30 * S, 'thief_idle').setOrigin(0.5, 128 / 192).setScale(2.2 * S).setFlipX(true);
    if (this.anims.exists('thief_idle')) this.merchant.play('thief_idle');
    // Olhos acesos debaixo do capuz.
    const eyes = this.add.image(mx - 4 * S, gy + 30 * S - 22 * 2.2 * S, 'aura').setTint(0xffe27a).setScale(0.5 * S, 0.25 * S).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: eyes, alpha: 0.2, duration: 1400, yoyo: true, repeat: -1 });
    // Balcão (duas peças lado a lado, sem esticar o pixel art).
    const cw = 480 * S;
    this.add.image(W / 2, gy, 'shop_counter').setOrigin(1, 0).setScale(S);
    this.add.image(W / 2, gy, 'shop_counter').setOrigin(0, 0).setScale(S);
    this.add.rectangle(W / 2 - cw, gy + 132 * S, cw * 2, 10, 0x10223a, 0.3).setOrigin(0, 0);
    // Ouro em cima do balcão.
    for (let k = 0; k < 3; k++) this.add.image(W / 2 - 110 * S + k * 16 * S, gy + 34 * S, 'gold').setOrigin(0.5, 0.85).setScale(1.1 * S);
    // Lousa do Mercador, em pé no balcão.
    // Em tela pequena a lousa cresce (`chalk`) para o giz ter tamanho de ler.
    const B = S * chalk;
    const bx = Math.min(W / 2 + 300 * S, W - 120 * B - 12);
    const bh = 160 * B;
    this.add.image(bx, gy + 6, 'shop_board').setOrigin(0.5, 1).setScale(B);
    this.signBox = { x: bx, y: gy + 6 - bh / 2 - 6 * B, w: 240 * B, h: bh, feet: gy };
    this.signFont = legible((chalk > 1.5 ? 22 : 17) * S);
    this.signText = this.add
      .text(bx, gy + 6 - bh / 2 - 8 * B, '', { fontFamily: BODY_FONT, fontSize: `${this.signFont}px`, color: '#f0f0e0', align: 'center', wordWrap: { width: 200 * B } })
      .setOrigin(0.5);
    // A Orelha-Preta dorme no tampo do balcão.
    this.sheep = this.add.sprite(W / 2 - 330 * S, gy + 4 - 14 * S, 'sheep_idle').setScale(1.5 * S).play('sheep_idle').setFlipX(true);
    this.ear = this.add.ellipse(this.sheep.x - 22 * S, this.sheep.y - 15 * S, 18 * S, 12 * S, 0x1d1a2b).setAngle(-20);
    const z = this.add.text(this.sheep.x + 10 * S, this.sheep.y - 40 * S, 'z', { fontFamily: FONT, fontSize: tagPx(Math.round((chalk > 1.5 ? 24 : 18) * S)), color: '#fff7dc' }).setOrigin(0.5);
    this.tweens.add({ targets: z, y: z.y - 26 * S, alpha: { from: 1, to: 0 }, duration: 1600, repeat: -1 });
  }

  /**
   * Cartão de um aprimoramento. De pé (`ch` 170): ícone na prateleira, nome e preço embaixo.
   * Deitado (celular deitado): ícone à esquerda, nome e preço ao lado.
   */
  private card(i: number, x: number, cy: number, cw: number, ch = 170): void {
    const u = UPGRADES[i];
    const S = this.cardScale;
    const P = VIEW.portrait;
    const flat = ch < 170;
    const frame = this.add.rectangle(0, 0, cw, ch, 0xf4e3bf).setStrokeStyle(5, 0x10223a);
    // Em pé as letras são maiores: ícone e prateleira sobem para o nome caber em 2 linhas.
    const [ix, iy, size] = flat ? [-cw / 2 + 50, -6, 72] : P ? [0, -40, 60] : [0, -24, 74];
    const items: Phaser.GameObjects.GameObject[] = [frame];
    if (!flat) items.push(this.add.rectangle(0, P ? -4 : 16, cw - 24, 8, 0x8a5a2b).setStrokeStyle(2, 0x10223a));
    const icon = this.add.image(ix, iy, u.icon, 0);
    // Alguns desenhos têm muita margem transparente: aumenta para encher o cartão.
    const boost: Record<string, number> = { gold: 3.2, skull_avatar: 1.7, bone: 1.3, tool_sword: 2.6 };
    icon.setScale(Math.min(size / icon.width, size / icon.height) * (boost[u.icon] ?? 1));
    const tx = flat ? 46 : 0;
    const tw = flat ? cw - 104 : cw - 12;
    const name = this.add
      .text(tx, flat ? -20 : P ? 27 : 37, u.name, { fontFamily: FONT, fontSize: innerPx(P ? 19 : 16, S), color: '#10223a', align: 'center', lineSpacing: P || flat ? -4 : -6 })
      .setOrigin(0.5);
    wrapFit(name, tw, flat ? 56 : P ? 56 : 38);
    const tag = this.add.text(tx, flat ? 32 : 66, '', { fontFamily: FONT, fontSize: innerPx(P ? 21 : 18, S), color: '#8a5a00' }).setOrigin(0.5);
    boxTr(tag, tw);
    // R4-08: carta trancada (o item chega depois de N reis): cadeado sobre o ícone apagado e uma faixa
    // escura com "3 reis"; a frase inteira fica no painel. O cursor passa por ela do mesmo jeito.
    const by = iy + (flat ? 38 : P ? 18 : 24);
    const bw = flat ? 96 : cw - 10;
    const lockText = this.add.text(ix, by, '', { fontFamily: BODY_FONT, fontSize: innerPx(P ? 17 : 15, S), color: '#fff7dc', align: 'center' }).setOrigin(0.5);
    boxTr(lockText, bw - 8);
    const band = this.add.rectangle(ix, by, bw, flat ? 26 : P ? 29 : 22, 0x10223a, 0.82);
    // R5-12: o cadeado sobe e deixa à vista a metade de baixo do ícone apagado.
    const lock = this.add.container(0, 0, [band, this.add.image(ix, iy - (flat ? 8 : P ? 20 : 26), 'icon_lock').setScale(P ? 0.8 : 1), lockText]).setVisible(false);
    const box = this.add.container(x, cy, [...items, icon, name, tag, lock]).setScale(S);
    frame.setInteractive({ useHandCursor: true }).on('pointerdown', () => (this.sel === i ? this.buy() : this.select(i)));
    this.cards.push({ box, frame, tag, icon, lock, lockText });
  }

  /** O que faz o item e, se ele ainda não chegou, quando chega. */
  private about(i: number): string {
    const u = UPGRADES[i];
    const how = tr(u.how);
    if (hasUpgrade(u.id) || kingsToUnlock(u, kingsBeaten()) <= 0) return how;
    // A onda do item (reis vencidos no total), não quantos faltam: "depois de 3 reis" é o 3º rei.
    const n = u.after ?? 0;
    return `${n === 1 ? tr('Chega depois de 1 rei') : trf('Chega depois de {0} reis', n)}. ${how}`;
  }

  /** Painel com o nome, o que faz e o botão de comprar. */
  private descPanel(py: number, w: number, h: number): void {
    this.add.rectangle(W / 2, py, w, h, 0x10223a, 0.92).setStrokeStyle(3, 0xfff7dc, 0.8);
    const x = W / 2 - w / 2 + 20;
    this.nameText = this.add.text(x, py - h / 2 + (h > 100 ? 8 : 14), '', { fontFamily: FONT, fontSize: fpx(24), color: '#ffe066' });
    this.howText = noTr(this.add.text(x, py - h / 2 + 44, '', { fontFamily: BODY_FONT, fontSize: fpx(18), color: '#fff7dc' }));
    this.howFont = legible(18);
    const big = h > 100;
    this.howBox = [w - (big ? 270 : 240), h - 48];
    this.keepBuy(hotkey(this, pillButton(this, W / 2 + w / 2 - (big ? 124 : 110), py, 'COMPRAR', () => this.buy(), 190, 0xffe066).setScale(big ? 1.1 : 0.85), 'ENTER', PAD.A), 190);
  }
  private howBox: [number, number] = [760, 52];
  private howFont = 18;

  /**
   * Em pé: a loja e a dona em cima, maiores; os aprimoramentos em grade; o painel de compra
   * ancorado embaixo, com o botão COMPRAR grande. A sobra de altura vai para as cartas e os vãos.
   */
  private createPortrait(HH: number): void {
    const tp = PORTRAIT.topPad;
    // Celular: 3 cartas por fileira, maiores. Tablet: cena e cartas menores.
    const low = HH - tp < 2050;
    const narrow = !low;
    // PR5-01: com 10 cartas são 4 fileiras de 3 (antes, 7 em 3 fileiras maiores).
    const cw = 180;
    const cols = narrow ? 3 : 4;
    this.cardScale = !narrow ? 1.3 : HH - tp < 2300 ? 1.5 : 1.55;
    const rows = Math.ceil(UPGRADES.length / cols);
    // Painel: a altura sai da explicação mais comprida, e a base fica presa no pé da tela.
    const pw = W - 80;
    const nameH = legible(46);
    this.howFont = legible(34);
    this.howText = noTr(this.add.text(W / 2 - pw / 2 + 36, 0, '', { fontFamily: BODY_FONT, fontSize: `${this.howFont}px`, color: '#fff7dc', wordWrap: { width: pw - 72 }, lineSpacing: 4 }).setDepth(3));
    const howH = Math.max(...UPGRADES.map((_, i) => this.howText.setText(this.about(i)).height));
    this.howBox = [pw - 72, howH];
    const btn = low ? 1.5 : 1.9;
    const ph = 30 + nameH * 1.35 + howH + 30 + 68 * btn + 26;
    const bottom = HH - 60;
    const py = bottom - ph;
    // Fileiras entre a cena e o painel.
    const ch = 170 * this.cardScale;
    const small = HH - tp < 2300;
    const S = small ? 1 : 1.45;
    const roof = tp + 160;
    const sceneH = low ? 270 : small ? 330 : 390;
    const free = py - roof - sceneH - rows * ch;
    const gap = Phaser.Math.Clamp(free / (rows + 3), 26, 120);
    const top = py - gap * 1.2 - rows * ch - (rows - 1) * gap + ch / 2;
    // Tampo do balcão: o móvel inteiro à vista quando couber, senão as cartas ficam na frente.
    const gy = Phaser.Math.Clamp(top - ch / 2 - 132 * S - gap * 0.7, roof + sceneH, roof + sceneH * 1.7);
    this.interior(HH, Math.max(roof, gy - sceneH - 60) - 30, gy, S, low ? 1.3 : small ? 1.9 : 1.25);
    // Ouro e voltar, no alto.
    this.add.image(W - 330, tp + 80, 'gold').setScale(2.4);
    this.coinText = this.add.text(W - 290, tp + 80, '', { fontFamily: FONT, fontSize: '60px', color: '#ffd84a', stroke: '#10223a', strokeThickness: 10 }).setOrigin(0, 0.5);
    hotkey(this, pillButton(this, 190, tp + 80, this.lastData.from === 'village' ? '◀ VILA' : '◀ MAPA', () => this.back(), 180).setScale(low ? 1.3 : 1.8), 'ESC', PAD.B);
    const step = cw * this.cardScale + (narrow ? 24 : 16);
    this.grid(cols, (i, c, r, n) => this.card(i, W / 2 + (c - (n - 1) / 2) * step, top + r * (ch + gap), cw));
    this.add.rectangle(W / 2, py + ph / 2, pw, ph, 0x10223a, 0.92).setStrokeStyle(4, 0xfff7dc, 0.8);
    this.nameText = this.add.text(W / 2 - pw / 2 + 36, py + 26, '', { fontFamily: FONT, fontSize: `${nameH}px`, color: '#ffe066' });
    this.howText.setY(py + 30 + nameH * 1.35);
    this.keepBuy(hotkey(this, pillButton(this, W / 2, bottom - 26 - 34 * btn, 'COMPRAR', () => this.buy(), 220, 0xffe066).setScale(btn), 'ENTER', PAD.A), 220);
    this.finishCreate();
  }

  /** Guarda o desenho e o rótulo do botão COMPRAR para trocar a cor e o texto dele em `select`. */
  private keepBuy(btn: Phaser.GameObjects.Container, w: number): void {
    const [g, t] = btn.list as [Phaser.GameObjects.Graphics, Phaser.GameObjects.Text];
    this.buyBtn = { g, t: boxTr(t, w - 24), w };
  }

  /** Repinta o COMPRAR: amarelo à venda, cinza `0x9a8f80` com "TRANCADO" na carta que não chegou ou "COMPRADO". */
  private paintBuy(label: 'COMPRAR' | 'TRANCADO' | 'COMPRADO'): void {
    const b = this.buyBtn;
    if (!b || b.label === label) return;
    b.label = label;
    const color = label !== 'COMPRAR' ? 0x9a8f80 : 0xffe066;
    const h = 58;
    // As mesmas formas do pillButton (contorno, sombra e face).
    b.g.clear();
    b.g.fillStyle(ICON_INK).fillRoundedRect(-b.w / 2 - 4, -h / 2 - 4, b.w + 8, h + 14, 16);
    b.g.fillStyle(Phaser.Display.Color.ValueToColor(color).darken(25).color).fillRoundedRect(-b.w / 2, -h / 2 + 6, b.w, h, 12);
    b.g.fillStyle(color).fillRoundedRect(-b.w / 2, -h / 2, b.w, h, 12);
    b.t.setText(tr(label));
  }

  /** Teclado, controle e o primeiro estado (comum aos dois layouts). */
  private finishCreate(): void {
    const kb = this.input.keyboard!;
    for (const k of ['LEFT', 'A']) kb.on(`keydown-${k}`, () => this.select(this.sel - 1));
    for (const k of ['RIGHT', 'D']) kb.on(`keydown-${k}`, () => this.select(this.sel + 1));
    for (const k of ['ENTER', 'SPACE', 'F']) kb.on(`keydown-${k}`, () => this.buy());
    kb.on('keydown-ESC', () => this.back());
    // Qualquer toque ou tecla conta como "mexer" (adia a mordida da ovelha).
    this.idleAt = -1;
    kb.on('keydown', () => (this.idleAt = this.time.now));
    this.input.on('pointerdown', () => (this.idleAt = this.time.now));
    if (this.turned) this.write(this.said);
    else this.say('Ehehe... Bem-vindo, forasteiro. O que vai levar?');
    // R5-12: o cursor abre na 1ª carta à venda (nem trancada nem comprada); se não houver, na 0.
    const kings = kingsBeaten();
    const open = UPGRADES.findIndex((u) => !hasUpgrade(u.id) && kingsToUnlock(u, kings) === 0);
    this.select(this.lastData.sel ?? Math.max(0, open));
    if (!this.turned) this.cameras.main.fadeIn(250, 14, 26, 43);
  }

  /** Placa de madeira. */
  private board(x: number, y: number, w: number, h: number, text: string, size: number): void {
    this.add.rectangle(x, y, w, h, 0xc89858).setStrokeStyle(4, 0x10223a);
    this.add.rectangle(x, y, w - 14, h - 14, 0xdcb06e).setStrokeStyle(2, 0x8a5a2b);
    if (text) this.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color: '#3a2412' }).setOrigin(0.5);
  }

  /** Giz na lousa, encolhendo se a frase não couber nela. */
  private write(text: string): void {
    this.said = text;
    const b = this.signBox!;
    wrapFit(this.signText.setText(text), b.w * 0.84, b.h * 0.8, this.signFont);
  }

  private say(text: string): void {
    this.write(text);
    // O Mercador se inclina para escrever na lousa.
    this.tweens.add({ targets: this.merchant, angle: { from: 0, to: 6 }, duration: 140, yoyo: true });
  }

  private select(i: number): void {
    this.sel = Phaser.Math.Wrap(i, 0, UPGRADES.length);
    const coins = getCoins();
    const kings = kingsBeaten();
    this.coinText.setText(String(coins));
    this.cards.forEach((c, k) => {
      const u = UPGRADES[k];
      const own = hasUpgrade(u.id);
      // Quem já comprou não perde nada: o item comprado nunca aparece trancado.
      const wait = own ? 0 : kingsToUnlock(u, kings);
      c.frame.setStrokeStyle(k === this.sel ? 8 : 5, k === this.sel ? 0xffb000 : 0x10223a).setFillStyle(own ? 0xcfe8c0 : wait ? 0xd8ccb4 : 0xf4e3bf);
      c.tag.setText(own ? 'COMPRADO' : `${u.price} ouro`).setColor(own ? '#2e7d32' : wait ? '#9a8f80' : coins >= u.price ? '#8a5a00' : '#b03030');
      c.icon.setTint(wait ? 0x5a5060 : 0xffffff).setAlpha(wait ? 0.55 : 1);
      c.lock.setVisible(wait > 0);
      if (wait) {
        const n = u.after ?? 0;
        c.lockText.setText(n === 1 ? '1 rei' : `${n} reis`);
      }
      // Em pé as cartas ficam lado a lado com pouca folga: a escolhida cresce só 1,04 (não cobre a vizinha).
      c.box.setScale((k === this.sel ? (VIEW.portrait ? 1.04 : 1.08) : 1) * this.cardScale).setDepth(k === this.sel ? 2 : 1);
    });
    const u = UPGRADES[this.sel];
    const wait = hasUpgrade(u.id) ? 0 : kingsToUnlock(u, kings);
    this.nameText.setText(u.name);
    wrapFit(this.howText.setText(this.about(this.sel)), this.howBox[0], this.howBox[1], this.howFont);
    this.paintBuy(hasUpgrade(u.id) ? 'COMPRADO' : wait > 0 ? 'TRANCADO' : 'COMPRAR');
  }

  private buy(): void {
    const u = UPGRADES[this.sel];
    const wait = kingsToUnlock(u);
    if (hasUpgrade(u.id)) {
      this.say('Esse já é seu, forasteiro.');
      sfx('select');
    } else if (wait > 0) {
      // R4-08: item trancado (ainda não chegou à prateleira).
      sfx('select');
      this.say(wait === 1 ? 'Ainda não chegou. Volte depois de mais 1 rei.' : `Ainda não chegou. Volte depois de mais ${wait} reis.`);
    } else if (buyUpgrade(u.id)) {
      sfx('pick');
      this.say('Ehehe... Negócio fechado, forasteiro!');
      // PR5-11: logo depois, a plaquinha da ovelha sobre o que foi comprado (se a lousa não mudou).
      const said = this.said;
      this.time.delayedCall(1800, () => {
        if (this.said !== said) return;
        this.say(u.sign);
        this.tweens.add({ targets: this.sheep, angle: { from: 0, to: -12 }, duration: 110, yoyo: true });
      });
      this.tweens.add({ targets: this.sheep, y: this.sheep.y - 10, duration: 120, yoyo: true });
      announceAchievements(this);
      this.cameras.main.flash(120, 255, 240, 180);
      const c = this.cards[this.sel].box;
      this.tweens.add({ targets: c, angle: { from: -6, to: 0 }, duration: 300, ease: 'Back.easeOut' });
    } else {
      sfx('hit');
      this.say(`Sem ouro, sem negócio. Faltam ${u.price - getCoins()}.`);
      this.cameras.main.shake(100, 0.004);
    }
    this.select(this.sel);
  }

  private back(): void {
    if (this.lastData.from === 'village') return void this.scene.start('village', {});
    this.scene.start('world', { devices: this.lastData.devices, area: this.lastData.area });
  }

  /** A ovelha vai até a placa, dá três mordidas no canto e volta (só uma vez por visita). */
  biteSign(): void {
    const b = this.signBox;
    if (!b || this.bitten) return;
    this.bitten = true;
    const sheep = this.sheep;
    const home = sheep.x;
    const P = VIEW.portrait;
    const cx = b.x - b.w / 2 + 6;
    const cy = b.y + b.h / 2 - 6;
    sheep.setFlipX(false).play('sheep_move');
    this.tweens.add({
      targets: sheep,
      x: cx - (P ? 90 : 60),
      duration: 1200,
      onComplete: () => {
        sheep.play('sheep_idle');
        const bite = this.add.graphics().setDepth(5);
        // Farelos: um emissor só para as três mordidas (explode em cada ponto), em vez de um por mordida.
        const crumbs = this.add.particles(0, 0, 'spark', { speed: { min: 40, max: 120 }, angle: { min: 60, max: 120 }, gravityY: 400, lifespan: 600, scale: { start: 0.25, end: 0.1 }, tint: 0xc89858, emitting: false }).setDepth(6);
        this.time.delayedCall(3 * 450 + 700, () => crumbs.destroy());
        [0, 1, 2].forEach((i) => {
          this.time.delayedCall(i * 450, () => {
            sfx('clack', 0.6 + i * 0.05);
            this.tweens.add({ targets: sheep, angle: { from: 0, to: -12 }, duration: 110, yoyo: true });
            // Marca de mordida (meia-lua do céu) e farelos de madeira caindo.
            const r = (P ? 26 : 16) - i * 3;
            bite.fillStyle(0x5a3a22, 1).fillCircle(cx + i * r * 0.9, cy - i * r * 0.5, r);
            crumbs.explode(6, cx + i * r, cy);
          });
        });
        this.time.delayedCall(1500, () => {
          this.say('Béé. (Nhac. Sua placa estava ótima.)');
          sheep.setFlipX(true).play('sheep_move');
          this.tweens.add({ targets: sheep, x: home, duration: 1200, onComplete: () => sheep.play('sheep_idle') });
        });
      },
    });
  }

  update(): void {
    this.ear?.setPosition(this.sheep.x + (this.sheep.flipX ? -15 : 15) * (this.sheep.scaleX), this.sheep.y - 10 * this.sheep.scaleY);
    if (this.idleAt < 0) this.idleAt = this.time.now;
    if (!this.bitten && this.time.now - this.idleAt > 25000) this.biteSign();
    const pad = this.input.gamepad?.gamepads.find((p) => p && p.connected);
    if (!pad) return;
    const ax = pad.axes[0]?.getValue() ?? 0;
    const b = (i: number) => !!pad.buttons[i]?.pressed;
    const st = { l: b(14) || ax < -0.5, r: b(15) || ax > 0.5, u: false, d: false, a: b(0), b: b(1) };
    const p = this.prevPad;
    if (st.l && !p.l) this.select(this.sel - 1);
    if (st.r && !p.r) this.select(this.sel + 1);
    if (st.a && !p.a) this.buy();
    if (st.b && !p.b) this.back();
    this.prevPad = st;
  }
}
