import { dress } from '../game/ossianskin';
import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, W, wantsTouchControls } from '../config';
import { CHAPTERS } from '../data/lore';
import { AREAS } from '../game/areas';
import { CHARS } from '../game/characters';
import { connectedPads, setSoloChoice, type DeviceId } from '../game/controls';
import { SLOT_COUNT, completedCount, currentSlot, deleteSlot, loadSlot, newSlot, useSlot, type Difficulty, type SaveData } from '../game/progress';
import { settings } from '../game/settings';
import { boxTr, noTr, trf } from '../i18n';
import { onInputMode, wrapFit } from '../ui/boxtext';
import { CARD_INK, CARD_SOFT, card, cardButton, type Card } from '../ui/card';
import { deviceArt, deviceArtId, type DeviceArt } from '../ui/deviceart';
import { deviceReady, guessDevice } from '../ui/entry';
import { compact, fpx, legible, tapSize } from '../ui/fit';
import { focusNav, type Focus, type FocusItem } from '../ui/focus';
import { footer } from '../ui/footer';
import { hotkey, inputMode, PAD, type InputMode } from '../ui/hotkey';
import { icon } from '../ui/icons';
import { island, type Island } from '../ui/island';
import { Px } from '../ui/pixelart';
import { drawMountains } from '../ui/props';

const INK = 0x1d1a2b;
const NAVY = 0x10223a;

/** Dificuldades: id, nome, vidas (iguais a deathLimit em progress.ts), frase e cor do nome no save. */
const DIFFS: Array<{ id: Difficulty; name: string; lives: number; note: string; ink: string }> = [
  // R4-02: no Fácil e no Padrão, bala, água-viva e coral ferem (tiram 1 vida sem voltar ao checkpoint).
  { id: 'easy', name: 'FÁCIL', lives: 10, note: 'Para aprender', ink: '#256b2a' },
  { id: 'normal', name: 'PADRÃO', lives: 6, note: 'Recomendado', ink: '#1e5aa8' },
  { id: 'hard', name: 'DIFÍCIL', lives: 3, note: 'Tudo mata', ink: '#a5281c' },
];

// ---------- peças da história (o menu de modos também usa) ----------

/** Fragmentos da coroa: um por área, true = recuperado. */
function fragments(d: SaveData): boolean[] {
  return AREAS.filter((a) => a.levels.length > 0).map((a) => a.levels.every((id) => (d.done ?? []).includes(id)));
}
/** "7 FASES · 2/9 FRAGMENTOS", já no idioma de quem joga. */
export function progressLine(d: SaveData): string {
  if (d.completed >= CHAPTERS.length) return trf('HISTÓRIA COMPLETA');
  const got = fragments(d).filter(Boolean).length;
  return d.completed === 1 ? trf('1 FASE · {0}/{1} FRAGMENTOS', got, AREAS.length) : trf('{0} FASES · {1}/{2} FRAGMENTOS', d.completed, got, AREAS.length);
}

/** Desenho pequeno em pixel, guardado depois da primeira vez. */
function pixels(scene: Phaser.Scene, key: string, rows: string[], pal: Record<string, number>): string {
  if (!scene.textures.exists(key)) {
    const p = new Px(rows[0].length + 2, rows.length + 2);
    rows.forEach((r, y) => [...r].forEach((c, x) => c in pal && p.set(x + 1, y + 1, pal[c])));
    p.outline(INK);
    p.toTexture(scene, key, 1);
  }
  return key;
}
const CROWN = ['Y.....Y.....Y', 'yY...YyY...Yy', 'yyY.YyyyY.Yyd', 'yyyYyyyyyYyyd', 'yyyyyyyyyyydd', 'YYYYYYYYYYYYY', 'yryybbbyyyryd', 'yryybbbyyyryd', 'ddddddddddddd'];
const HEART = ['.RR...rr.', 'RRrr.rrrr', 'RrrrrrrrS', 'rrrrrrrrS', '.rrrrrrS.', '..rrrrS..', '...rrS...', '....S....'];
const MEDAL = ['..YYYY..', '.YyyyyY.', 'YyGggyyd', 'YygggGyd', 'YygggGyd', 'yyyggydd', '.yyyydd.', '..dddd..'];
const GOLD = { Y: 0xffe28a, y: 0xe8a93a, d: 0xa86a20, r: 0xe5463a, b: 0x5cc0f0, G: 0xa6e27a, g: 0x55ad4a };
const STONE = { Y: 0xd6cbb2, y: 0xb3a78c, d: 0x8b7f68, G: 0x9a8e76, g: 0x8b7f68 };

const STRIP_H = 256;
const GRASS = 50;
/** Faixas do cenário (serras e campo), feitas uma vez. A emenda não aparece: as duas pontas são iguais. */
function strips(scene: Phaser.Scene): [string, string] {
  const [far, near] = ['entry_far', 'entry_near'];
  if (!scene.textures.exists(far)) {
    const half = scene.make.graphics({}, false);
    // Bem baixas: só os picos passam do campo, e sobra céu.
    drawMountains(half, 0, 256, STRIP_H - GRASS + 106, 31, [0x6f9fc8, 0x9cc4e4, 0x527aa6]);
    half.generateTexture('entry_half', 256, STRIP_H);
    half.destroy();
    const t = scene.textures.createCanvas(far, 512, STRIP_H)!;
    const c = t.getContext();
    const src = scene.textures.get('entry_half').getSourceImage() as HTMLCanvasElement;
    c.drawImage(src, 0, 0);
    c.setTransform(-1, 0, 0, 1, 512, 0);
    c.drawImage(src, 0, 0);
    c.setTransform(1, 0, 0, 1, 0, 0);
    t.refresh();
    scene.textures.remove('entry_half');
  }
  if (!scene.textures.exists(near)) {
    const t = scene.textures.createCanvas(near, 1024, STRIP_H)!;
    const c = t.getContext();
    c.imageSmoothingEnabled = false;
    const gy = STRIP_H - GRASS;
    const put = (key: string, frame: number, x: number, base: number, oy: number, sc: number) => {
      if (!scene.textures.exists(key)) return;
      const f = scene.textures.getFrame(key, frame);
      if (!f) return;
      const [w, h] = [Math.round(f.width * sc), Math.round(f.height * sc)];
      c.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, Math.round(x - w / 2), Math.round(base - h * oy), w, h);
    };
    for (let i = 0; i < 16; i++) put('tilemap', 33, i * 64 + 32, gy, 0, 1);
    for (const [x, sc] of [[120, 0.7], [470, 0.62], [810, 0.7]]) {
      c.fillStyle = 'rgba(16,34,58,0.22)';
      c.beginPath();
      c.ellipse(x, gy + 27, 36 * sc, 7, 0, 0, Math.PI * 2);
      c.fill();
      put('res_tree', 0, x, gy + 29, 0.9, sc);
    }
    for (const [x, k] of [[215, 'bush1'], [350, 'bush3'], [600, 'bush2'], [900, 'bush1']] as Array<[number, string]>) put(k, 0, x, gy + 32, 0.78, 0.6);
    t.refresh();
  }
  return [far, near];
}

/**
 * Quadro com a caveira no campo. `walk`: ela anda e o cenário passa, atrás da coroa (cartão HISTÓRIA).
 * `empty`: save vazio, só a paisagem apagada. Usa a maior escala inteira em que a caveira cabe.
 */
export function storyView(scene: Phaser.Scene, x: number, y: number, w: number, h: number, o: { walk?: boolean; empty?: boolean; at?: number; px?: number } = {}): Phaser.GameObjects.Container {
  const S = o.px ?? Math.max(1, Math.floor(h / 92));
  const [iw, ih] = [Math.floor(w / S), Math.floor(h / S)];
  const [pw, ph] = [iw * S, ih * S];
  const [far, near] = strips(scene);
  const edge = VIEW.portrait ? 8 : 5;
  const c = scene.add.container(Math.round(x), Math.round(y));
  const g = scene.add.graphics();
  g.fillStyle(INK).fillRect(-pw / 2 - edge, -ph / 2, pw + edge * 2, ph).fillRect(-pw / 2, -ph / 2 - edge, pw, ph + edge * 2);
  c.add(g);
  c.add(scene.add.image(0, 0, 'sky').setDisplaySize(pw, ph));
  const move = !!o.walk && settings().motionFx;
  const layer = (key: string, from: number, alpha = 1) => {
    if (move) {
      const t = scene.add.tileSprite(0, 0, iw, ih, key).setScale(S).setAlpha(alpha);
      t.tilePositionX = from;
      t.tilePositionY = STRIP_H - ih;
      c.add(t);
      return t;
    }
    // Parado: um recorte da mesma faixa.
    const top = STRIP_H - ih;
    c.add(scene.add.image(-pw / 2 - from * S, -ph / 2 - top * S, key).setOrigin(0).setScale(S).setAlpha(alpha).setCrop(from, top, iw, ih));
    return undefined;
  };
  const from = o.at ?? 40;
  const back = layer(far, from % Math.max(1, 512 - iw), 0.6);
  const front = layer(near, from);
  const feet = ph / 2 - (GRASS - 40) * S;
  if (o.empty) c.add(scene.add.rectangle(0, 0, pw, ph, 0xd8ccb4, 0.62));
  else {
    const hx = o.walk ? -pw * 0.14 : 0;
    c.add(scene.add.ellipse(hx, feet - S, 44 * S, 9 * S, NAVY, 0.25));
    const hero = dress(scene.add.sprite(hx, feet, o.walk ? 'skull_run' : 'skull_idle')).setScale(S);
    hero.setOrigin(0.5, CHARS.skull.feetY / CHARS.skull.frame);
    if (move) hero.play('skull_run');
    c.add(hero);
    if (o.walk) {
      const cy = feet - 46 * S;
      const crown = scene.add.image(pw * 0.25, cy, pixels(scene, 'entry_crown', CROWN, GOLD)).setScale(S * 2);
      c.add(crown);
      if (move) scene.tweens.add({ targets: crown, y: cy - 4 * S, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }
  // Cantos em degrau, como os cartões.
  const k = scene.add.graphics().fillStyle(INK);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.fillRect(sx < 0 ? -pw / 2 : pw / 2 - edge, sy < 0 ? -ph / 2 : ph / 2 - edge, edge, edge);
  c.add(k);
  if (front && back) {
    const tick = (_t: number, dt: number) => {
      front.tilePositionX += (62 * dt) / 1000;
      back.tilePositionX += (7 * dt) / 1000;
    };
    scene.events.on('update', tick);
    c.once('destroy', () => scene.events.off('update', tick));
  }
  return c;
}

/**
 * O selo da tecla só aparece quando a tecla faz mesmo aquilo: `when` decide, sem brigar com a troca de
 * aparelho que o próprio selo já acompanha. Devolve quem o reavalia.
 */
export function seal(scene: Phaser.Scene, btn: Phaser.GameObjects.Container, key: string, pad: number | null, act?: () => void, o: { when?: () => boolean; label?: string } = {}): (on: boolean) => void {
  hotkey(scene, btn, key, pad, act, o);
  const badge = btn.list[btn.list.length - 1] as Phaser.GameObjects.Container;
  const [x, y] = [btn.width, btn.height];
  const wrap = scene.add.container(0, 0).setSize(x, y);
  btn.remove(badge);
  wrap.add(badge);
  btn.add(wrap);
  return (on) => void wrap.setVisible(on);
}

// ---------- a tela ----------

interface SlotsData {
  sel?: number;
  /** Escolhendo a dificuldade do jogo novo neste save (1 a 3). */
  ask?: number;
  /** Mostra os três cartões mesmo sem nenhum save (acabou de apagar o último). */
  list?: boolean;
  focus?: number;
  /** Volta da escolha de controle, e quem estava em uso quando ela foi feita. */
  devices?: DeviceId[];
  chosenIn?: InputMode;
  from?: string;
}

/**
 * Saves da história. Sem nenhum, uma pergunta só: a dificuldade. Com algum, três cartões e CONTINUAR,
 * que vai direto ao jogo com o aparelho em uso (o botão CONTROLE mostra qual é).
 */
export class SlotsScene extends Phaser.Scene {
  private sel = 0;
  private ask = 0;
  private list = false;
  /** Save (0 a 2) com a pergunta "Apagar este jogo?" aberta; -1 = nenhum. */
  private confirm = -1;
  private leaving = false;
  private chosen?: DeviceId;
  private chosenIn?: InputMode;
  private start0?: number;
  private nav?: Focus;
  private cards: Array<{ main: Card; items: FocusItem[]; paint: (now: boolean) => void }> = [];
  private foot: FocusItem[] = [];
  private isl!: Island;
  lastData: SlotsData = {};

  constructor() {
    super('slots');
  }

  keep(): object {
    return { sel: this.sel, ask: this.ask || undefined, list: this.list, focus: this.nav?.at(), devices: this.chosen && [this.chosen], chosenIn: this.chosenIn };
  }

  init(data: SlotsData = {}): void {
    this.lastData = {};
    // Voltou de CONTROLE ou COMO JOGAR (que não sabem de saves): o mesmo cartão de antes.
    const again = data.sel === undefined && !!data.devices;
    this.sel = Phaser.Math.Clamp(data.sel ?? (again ? this.sel : currentSlot() - 1), 0, SLOT_COUNT - 1);
    this.ask = data.ask ?? 0;
    this.list = data.list ?? (again && this.list);
    this.start0 = data.focus;
    this.chosen = data.devices?.[0];
    this.chosenIn = data.chosenIn;
    this.confirm = -1;
    this.leaving = false;
    this.cards = [];
    this.nav = undefined;
  }

  create(): void {
    if (this.chosen) this.chosenIn ??= inputMode();
    const none = ![1, 2, 3].some((n) => loadSlot(n));
    if (none && !this.list && !this.ask) this.ask = 1;
    // O save perguntado já existe (voltou depois de criar): nada de perguntar de novo.
    if (this.ask && loadSlot(this.ask)) this.ask = 0;
    if (this.ask) this.askDifficulty();
    else this.showSlots();
  }

  /** F também aciona, como antes. */
  private readonly keyF = (e: KeyboardEvent): boolean => {
    if (e.code !== 'KeyF') return false;
    if (e.repeat) return true;
    const items = this.ask ? this.foot : this.items();
    items[this.nav?.at() ?? 0]?.act();
    return true;
  };

  /** Aparelho que vai ser usado: o escolhido na tela de controle ou, se a pessoa já pegou outro, esse outro. */
  private device(): DeviceId {
    if (this.chosen && this.chosenIn === inputMode() && deviceReady(this, this.chosen)) return this.chosen;
    this.chosen = undefined;
    return guessDevice(this);
  }

  // ---------- dificuldade ----------

  private askDifficulty(): void {
    const P = VIEW.portrait;
    const isl = island(this, { title: 'QUAL DIFICULDADE?' });
    const F = isl.bottom - isl.top;
    const h = P ? Math.min(380, (F - 56) / 3) : 300;
    const y0 = isl.top + (F - (h * 3 + 56)) / 2 + h / 2;
    const items: FocusItem[] = DIFFS.map((d, i) => {
      const c = card(this, P ? W / 2 : 240 + i * 400, P ? y0 + i * (h + 28) : 330, { w: P ? 1184 : 360, h, tone: d.id === 'normal' ? 'main' : 'plain', delay: i * 40, act: () => this.begin(d.id) });
      const left = P ? -592 + 56 : 0;
      const ox = P ? 0 : 0.5;
      const text = (y: number, s: string, size: string, color: string, font = BODY_FONT) =>
        boxTr(this.add.text(left, y, s, { fontFamily: font, fontSize: size, color }).setOrigin(ox, 0.5), P ? 560 : 320);
      c.inner.add([
        text(P ? -h * 0.25 : -100, d.name, P ? '84px' : '46px', CARD_INK, FONT),
        text(P ? h * 0.06 : 60, `${d.lives} vidas`, P ? fpx(46, 13) : fpx(28, 13), CARD_INK),
        text(P ? h * 0.29 : 104, d.note, P ? fpx(40) : fpx(24), CARD_SOFT),
      ]);
      // As vidas, desenhadas: a diferença se vê antes de ler.
      const s = P ? Math.max(5, Math.min(8, Math.floor((h * 0.6) / 24))) : 4;
      const step = 11 * s;
      const rows = d.lives > 5 ? 2 : 1;
      const cols = Math.ceil(d.lives / rows);
      const cx = P ? 592 - 56 - 2.5 * step : 0;
      const cy = P ? 0 : -22;
      for (let k = 0; k < d.lives; k++) {
        const hx = cx + ((k % cols) - (cols - 1) / 2) * step;
        const hy = cy + (Math.floor(k / cols) - (rows - 1) / 2) * step;
        c.inner.add(this.add.image(Math.round(hx), Math.round(hy), pixels(this, 'entry_heart', HEART, { R: 0xff9a8a, r: 0xe5463a, S: 0xa62c30 })).setScale(s));
      }
      return { obj: c, act: () => c.press() };
    });
    const seals = items.map((it, i) =>
      seal(this, it.obj, ['ONE', 'TWO', 'THREE'][i], [PAD.X, PAD.A, PAD.Y][i], i === 1 ? undefined : () => it.act(), { label: String(i + 1) }));
    // No controle, A aciona o cartão em foco: a tecla 2 é ligada à parte.
    this.input.keyboard?.on('keydown-TWO', () => items[1].act());
    this.foot = [...items, ...footer(this, { back: { label: 'VOLTAR', key: 'ESC', pad: PAD.B, act: () => this.back() } })];
    this.nav = focusNav(this, this.foot, {
      start: this.start0 ?? 1, back: () => this.back(), onKey: this.keyF, onMove: () => paint(),
    });
    const paint = () => seals[1](inputMode() !== 'pad' || this.nav!.at() === 1);
    onInputMode(this, paint);
  }

  private begin(d: Difficulty): void {
    if (this.leaving) return;
    const n = this.ask;
    // Nunca por cima de um save que existe.
    if (loadSlot(n)) return void this.scene.restart({ sel: n - 1 });
    this.leaving = true;
    newSlot(n, d);
    const dev = this.device();
    setSoloChoice(dev);
    this.scene.start('howto', { mode: 'story', devices: [dev] });
  }

  // ---------- os três saves ----------

  private showSlots(): void {
    const P = VIEW.portrait;
    this.isl = island(this, { title: 'JOGOS SALVOS' });
    const F = this.isl.bottom - this.isl.top;
    const h = P ? Math.min(520, Math.floor((F - 56) / 3)) : 448;
    const y0 = this.isl.top + (F - (h * 3 + 56)) / 2 + h / 2;
    for (let i = 0; i < SLOT_COUNT; i++) this.cards.push(this.slotCard(i, P ? W / 2 : W / 2 + (i - 1) * 400, P ? y0 + i * (h + 28) : 340, P ? 1184 : 370, h));
    const go = (key: 'controls' | 'howto') => () => {
      if (this.leaving) return;
      this.leaving = true;
      this.scene.start(key, { mode: 'story', devices: [this.device()], from: 'slots' });
    };
    const foot = footer(this, {
      back: { label: 'VOLTAR', key: 'ESC', pad: PAD.B, act: () => this.back() },
      extra: [
        { label: 'CONTROLES', key: 'C', pad: PAD.LB, w: 330, act: go('controls') },
        { label: 'COMO JOGAR', key: 'H', pad: PAD.Y, w: 270, act: go('howto') },
      ],
    });
    this.foot = foot;
    this.showDevice(foot[1].obj);
    this.nav = focusNav(this, this.items(), {
      start: this.start0 ?? this.items().findIndex((it) => it.obj === this.cards[this.sel].main),
      back: () => (this.confirm >= 0 ? this.cancel() : this.back()),
      onKey: this.keyF,
      onMove: () => this.moved(),
    });
    // Delete pergunta; não confirma (é preciso ir até APAGAR). O X do controle já vem no selo.
    this.input.keyboard?.on('keydown-BACKSPACE', () => this.askErase(this.sel));
    this.paint();
    onInputMode(this, () => this.paint());
  }

  private items(): FocusItem[] {
    return [...this.cards.flatMap((c) => c.items), ...this.foot];
  }

  /** Botão CONTROLE: o desenho do aparelho que CONTINUAR vai usar, sempre em dia. */
  private showDevice(btn: Card): void {
    const label = btn.inner.list[0] as Phaser.GameObjects.Text;
    const P = VIEW.portrait;
    let art: DeviceArt | undefined;
    let was = '';
    const check = () => {
      const d = this.device();
      const now = `${d}:${deviceArtId(d)}`;
      if (now === was) return;
      art?.destroy();
      art = deviceArt(this, 0, 0, deviceArtId(d), { w: P ? 210 : 132, h: btn.height - (P ? 14 : 8), px: P ? 3 : 2 });
      btn.inner.add(art);
      const gap = P ? 22 : 14;
      boxTr(label, btn.width - art.width - gap - (P ? 40 : 34));
      const total = art.width + gap + label.width;
      art.x = Math.round(-total / 2 + art.width / 2);
      label.x = Math.round(total / 2 - label.width / 2);
      if (was) art.wake();
      was = now;
    };
    check();
    let pads = connectedPads(this).length;
    onInputMode(this, check);
    // O navegador só mostra o controle depois do primeiro botão.
    const poll = () => {
      const n = connectedPads(this).length;
      if (n !== pads) {
        pads = n;
        check();
      }
    };
    this.events.on('update', poll);
    this.events.once('shutdown', () => this.events.off('update', poll));
  }

  private slotCard(i: number, x: number, y: number, w: number, h: number): SlotsScene['cards'][number] {
    const P = VIEW.portrait;
    const n = i + 1;
    const data = loadSlot(n);
    const small = !P && (compact() || wantsTouchControls());
    const asking = this.confirm === i;
    const c = card(this, x, y, { w, h, delay: asking || this.nav ? undefined : i * 40, act: () => (asking ? this.cancel() : data ? this.resume(n) : this.scene.restart({ ask: n, sel: i, list: this.list, devices: this.chosen && [this.chosen], chosenIn: this.chosenIn })) });
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => (c.inner.add(o), o);
    const pad = P ? 36 : 20;
    const bh = P ? Math.min(150, Math.max(84, tapSize(84))) : small ? 77 : 62;
    // Em pé: quadro à esquerda, texto e botões à direita. Deitado: um embaixo do outro.
    const pic = P ? { w: 360, h: h - pad * 2 - 8, x: -w / 2 + pad + 184, y: 0 } : { w: w - 44, h: !data ? h - 58 - 24 - bh - 28 : small ? 92 : 118, x: 0, y: 0 };
    if (!P) pic.y = -h / 2 + 58 + pic.h / 2;
    const left = P ? pic.x + 184 + 36 : -w / 2 + 24;
    const right = w / 2 - (P ? pad + 8 : 24);
    const room = right - left;
    const mid = (left + right) / 2;

    // Nome do save: já traduzido (sem o encaixe na largura de "JOGO 1", que encolhia "SPIELSTAND 1").
    const headY = P ? -h / 2 + pad + 34 : -h / 2 + 32;
    const title = add(noTr(this.add.text(left, headY, '', { fontFamily: FONT, fontSize: P ? '64px' : '32px', color: CARD_INK })).setText(trf('JOGO {0}', n)).setOrigin(0, 0.5));
    if (title.width > room * 0.55) title.setScale((room * 0.55) / title.width);
    add(storyView(this, pic.x, pic.y, pic.w, pic.h, { empty: !data, at: 60 + i * 230, px: P ? undefined : 1 }));

    const eh = P ? bh : small ? 77 : 48;
    const by = P ? h / 2 - pad - 12 - bh / 2 : 0;
    const eraseY = P ? by : h / 2 - 26 - eh / 2;
    const mainY = P ? by : eraseY - eh / 2 - (small ? 18 : 22) - bh / 2;
    const mainW = P ? room * (data ? 0.6 : 1) : w - 60;
    const eraseW = P ? room - mainW - 24 : small ? 230 : 180;
    const mainX = P ? left + mainW / 2 : 0;
    const eraseX = P ? right - eraseW / 2 : 0;
    const font = (f: number) => (P ? legible(f * 1.55, 13) : small ? Math.max(f, legible(f, 13)) : f);
    /** Botão desenhado: quem recebe o toque é o cartão inteiro. */
    const pill = (label: string, py = mainY) => {
      const b = cardButton(this, mainX, py, label, { w: mainW, h: bh, act: () => undefined, font: font(28) });
      b.disableInteractive();
      return add(b);
    };

    if (!data) {
      add(icon(this, pic.x, pic.y, 'plus', P ? 128 : 64));
      const b = pill('NOVO JOGO', P ? 30 : h / 2 - 28 - bh / 2);
      const mark = seal(this, b, 'ENTER', PAD.A);
      return { main: c, items: [{ obj: c, act: () => c.press() }], paint: (now) => (b.setTone(now ? 'main' : 'plain'), mark(now && this.focused() === c)) };
    }

    const diff = DIFFS.find((d) => d.id === data.difficulty) ?? DIFFS[1];
    add(boxTr(this.add.text(right, headY, diff.name, { fontFamily: FONT, fontSize: P ? fpx(42, 12) : fpx(22, 12), color: diff.ink }).setOrigin(1, 0.5), room * 0.42));
    const top = P ? headY + 34 : pic.y + pic.h / 2 + 5;
    const end = (P ? by : mainY) - bh / 2 - (P ? 4 : 8);
    // Cartão baixo (tablet em pé): sem a data, para as outras linhas respirarem.
    const tight = P && end - top < 150;
    const line = (k: number) => top + (end - top) * k;

    if (asking) {
      add(wrapFit(this.add.text(mid, (top + end) / 2, 'Apagar este jogo?', { fontFamily: FONT, fontSize: P ? fpx(48, 14) : fpx(28, 14), color: CARD_INK, align: 'center' }).setOrigin(0.5), room, end - top - 8));
      const del = cardButton(this, mainX, mainY, 'APAGAR', { w: mainW, h: bh, tone: 'danger', act: () => this.erase(i), font: font(28) });
      const no = cardButton(this, eraseX, eraseY, 'NÃO', { w: eraseW, h: eh, act: () => this.cancel(), font: font(24) });
      add(del);
      add(no);
      const [md, mn] = [seal(this, del, 'ENTER', PAD.A), seal(this, no, 'ESC', PAD.B)];
      return { main: c, items: [{ obj: del, act: () => del.press() }, { obj: no, act: () => no.press() }], paint: () => (md(this.focused() === del), mn(true)) };
    }

    const over = data.completed >= CHAPTERS.length;
    // Texto já no idioma certo (o molde foi preenchido): só encaixa na largura.
    const where = add(noTr(this.add.text(P ? left : mid, line(tight ? 0.25 : 0.2), '', { fontFamily: FONT, fontSize: P ? fpx(38, 12) : fpx(20, 12), color: CARD_INK })).setText(progressLine(data)).setOrigin(P ? 0 : 0.5, 0.5));
    const wide = P ? room : w - 28;
    if (where.width > wide) where.setScale(wide / where.width);
    // Um medalhão por fragmento da coroa.
    const got = fragments(data);
    const ms = Math.max(2, Math.min(P ? 6 : 3, Math.floor((room / got.length - 3) / 10), Math.floor(((end - top) * 0.36) / 10)));
    const step = Math.min(room / got.length, ms * 12);
    got.forEach((ok, k) => {
      const mx = P ? left + ms * 5 + k * step : (k - (got.length - 1) / 2) * step;
      add(this.add.image(Math.round(mx), Math.round(line(tight ? 0.76 : 0.52)), pixels(this, ok ? 'entry_medal' : 'entry_medal_off', MEDAL, ok ? GOLD : STONE)).setScale(ms));
    });
    const date = data.updated ? new Date(data.updated).toLocaleDateString('pt-BR') : '';
    if (date && !tight) add(boxTr(this.add.text(P ? left : mid, line(0.84), `último jogo: ${date}`, { fontFamily: BODY_FONT, fontSize: P ? fpx(34, 11.5) : fpx(18, 11.5), color: CARD_SOFT }).setOrigin(P ? 0 : 0.5, 0.5), room));

    const b = pill(over ? 'REVER  ▶' : 'CONTINUAR  ▶');
    const mark = seal(this, b, 'ENTER', PAD.A);
    const e = cardButton(this, eraseX, eraseY, 'APAGAR', { w: eraseW, h: eh, act: () => this.askErase(i), font: font(22) });
    add(e);
    const markE = seal(this, e, 'DELETE', PAD.X, () => this.askErase(i), { label: 'DEL', when: () => this.sel === i && this.confirm < 0 });
    return {
      main: c,
      items: [{ obj: c, act: () => c.press() }, { obj: e, act: () => e.press() }],
      paint: (now) => (b.setTone(now ? 'main' : 'plain'), mark(now && this.focused() === c), markE(now)),
    };
  }

  private focused(): Phaser.GameObjects.Container | undefined {
    return this.nav ? this.items()[this.nav.at()]?.obj : undefined;
  }

  /** Só o cartão da vez tem o botão amarelo e os selos das teclas. */
  private paint(): void {
    this.cards.forEach((c, i) => c.paint(i === this.sel));
  }

  private moved(): void {
    const f = this.focused();
    const at = this.cards.findIndex((c) => c.items.some((it) => it.obj === f));
    if (at >= 0) this.sel = at;
    // Saiu do cartão com a pergunta aberta: ela se fecha.
    if (this.confirm >= 0 && at !== this.confirm) this.redo(this.confirm, -1);
    this.paint();
  }

  /** Refaz um cartão no lugar, abrindo ou fechando a pergunta. Os itens do foco mantêm a ordem. */
  private redo(i: number, confirm: number, focus?: number): void {
    const old = this.cards[i];
    const { x, y, width, height } = old.main;
    this.confirm = confirm;
    this.cards[i] = this.slotCard(i, x, y, width, height);
    this.nav?.replace(this.items(), focus);
    old.main.destroy();
  }

  /** Posição, no foco, do item `k` do cartão `i`. */
  private slotAt(i: number, k: number): number {
    return this.items().findIndex((it) => it.obj === this.cards[i].items[k].obj);
  }

  /** Primeiro passo de apagar: a pergunta, com o foco em NÃO, que fica onde estava APAGAR. */
  private askErase(i: number): void {
    if (this.leaving || this.confirm >= 0 || !loadSlot(i + 1)) return;
    this.sel = i;
    this.redo(i, i, this.slotAt(i, 1));
    this.paint();
  }

  private cancel(): void {
    const i = this.confirm;
    if (i < 0) return;
    this.redo(i, -1, this.slotAt(i, 0));
    this.paint();
  }

  private erase(i: number): void {
    if (this.confirm !== i || this.leaving) return;
    deleteSlot(i + 1);
    this.redo(i, -1, this.slotAt(i, 0));
    this.list = true;
    this.paint();
  }

  /** Direto ao jogo: quem volta não passa pela tela de controle nem por como jogar. */
  private resume(n: number): void {
    if (this.leaving || !loadSlot(n)) return;
    this.leaving = true;
    useSlot(n);
    const d = this.device();
    // Sem isto a Vila voltaria a escolher o aparelho por conta própria.
    setSoloChoice(d);
    if (completedCount() > 0) this.scene.start('village', { devices: [d] });
    else this.scene.start('map', { devices: [d], area: 'prologo' });
  }

  private back(): void {
    if (this.leaving) return;
    // Da dificuldade, volta aos saves (se houver algum ou se veio deles).
    if (this.ask && (this.list || [1, 2, 3].some((n) => loadSlot(n)))) return void this.scene.restart({ sel: this.ask - 1, list: this.list });
    this.leaving = true;
    this.scene.start('menu', { stage: 'modes' });
  }
}
