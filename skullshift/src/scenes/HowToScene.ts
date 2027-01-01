import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, W } from '../config';
import { runKey, setButtonDevice } from '../game/buttons';
import { KEY_LAYOUTS, setSoloChoice, type DeviceId } from '../game/controls';
import { completedCount, isFreePlay } from '../game/progress';
import { PAD_DEFAULT, merged, type PadLayout } from '../game/remap';
import { settings, sfx } from '../game/settings';
import { boxGroup, boxTr, lang, noTr, tr, trf } from '../i18n';
import { onInputMode, wrapFit } from '../ui/boxtext';
import { CARD_INK, CARD_SOFT, card, type Card } from '../ui/card';
import { playerBadge } from '../ui/devices';
import { markHowTo } from '../ui/entry';
import { legible } from '../ui/fit';
import { focusNav, type Focus, type FocusItem } from '../ui/focus';
import { footer, type FootBtn, type FootItem } from '../ui/footer';
import { inputMode, PAD } from '../ui/hotkey';
import { inputArt, inputCodes, inputParts, keyLabel, type InputArt, type MoveId } from '../ui/inputart';
import { island, type Island } from '../ui/island';
import { plate } from '../ui/shape';
import { howtoStage, type Stage, type StageId } from './howtoStage';

type Mode = 'story' | 'versus';
type From = 'slots' | 'controls' | 'howto';
interface HowToData {
  mode: Mode;
  devices: DeviceId[];
  level?: number;
  /** Quem abriu a tela, e para onde ela volta. Sem ele, segue o caminho da primeira vez. */
  from?: From;
  /** Aberta em MAIS GOLPES, e o cartão em foco (giro). */
  more?: boolean;
  sel?: number;
}
/** Um jogador de verdade (o computador não ocupa lugar) com o número dele. */
interface Hand {
  d: DeviceId;
  n: number;
}
/** Uma linha de tecla: quem joga do mesmo jeito (dois controles, dois na tela) divide a mesma. */
interface Row {
  d: DeviceId;
  who: number[];
}
interface Show {
  id: MoveId;
  card: Card;
  stage: Stage;
  keys: InputArt[];
}

const BASIC: MoveId[] = ['walk', 'jump', 'attack', 'pick'];
const MORE: MoveId[] = ['guard', 'counter', 'crouch', 'run', 'reserve'];
const NAME: Record<MoveId, string> = {
  walk: 'ANDAR', jump: 'Pular', attack: 'ATACAR', pick: 'PEGAR', guard: 'DEFENDER', counter: 'CONTRA', crouch: 'AGACHAR', run: 'CORRER', reserve: 'RESERVA', drop: 'RESERVA',
};
const [ENTER, ESC, SPACE] = [13, 27, 32];
/** Descanso entre uma cena e a próxima, e depois da última. */
const REST = 350;
const LONG_REST = 1100;

/** Foi trocar de controle: ao voltar, a tela ainda sabe quem a abriu. */
let origin: From | undefined;

/** Tela "Como jogar": a caveira faz cada ação ao lado da tecla, do botão ou do gesto de quem joga. */
export class HowToScene extends Phaser.Scene {
  private mode: Mode = 'story';
  private devices: DeviceId[] = [];
  private level = 0;
  private from?: From;
  private more = false;
  private sel?: number;
  private gone = false;

  private isl!: Island;
  private hands: Hand[] = [];
  private shows: Show[] = [];
  private note?: Phaser.GameObjects.Container;
  private foot: FootItem[] = [];
  private nav?: Focus;
  /** Cena em movimento (só uma por vez), há quanto tempo, e o descanso até a próxima. */
  private now = 0;
  private clock = -500;
  private playing = false;
  private lastTap = { code: 0, at: -9999 };

  constructor() {
    super('howto');
  }

  lastData?: HowToData;

  init(data: HowToData): void {
    const from = data.from ?? origin;
    origin = undefined;
    this.lastData = { mode: data.mode, devices: data.devices, level: data.level, from };
    this.level = data.level ?? 0;
    this.mode = data.mode;
    this.from = from;
    this.more = !!data.more;
    this.sel = data.sel;
    this.gone = false;
    // Sem 'devices' (entrada direta, robôs): mostra o teclado inteiro em vez de quebrar.
    this.devices = data.devices?.length ? data.devices : ['kb-full'];
    if (data.mode === 'story' && data.devices?.length) setSoloChoice(data.devices[0]);
    // Com um jogador só, os textos citam os botões dele; com dois, o nome da ação.
    setButtonDevice(this.devices.length === 1 ? this.devices[0] : undefined);
    this.hands = this.devices.map((d, i) => ({ d, n: i + 1 })).filter((h) => h.d !== 'cpu');
  }

  /** Girar não perde a página nem o cartão em foco. */
  keep(): object {
    return { more: this.more, sel: this.nav?.at() };
  }

  create(): void {
    this.isl = island(this, { title: 'COMO JOGAR' });
    this.shows = [];
    this.note = undefined;
    const solo = this.devices.length === 1;
    const [moreKey, padKey] = [this.freeKey('GMTB'), this.freeKey('CVNX')];
    const extra: FootBtn[] = [{ label: this.moreLabel(), key: moreKey, pad: PAD.LB, w: 280, act: () => this.flip() }];
    // Com dois, VOLTAR já leva à escolha dos controles.
    if (solo) extra.unshift({ label: 'CONTROLES', key: padKey, pad: PAD.SELECT, w: 250, act: () => this.controls() });
    this.foot = footer(this, {
      back: { label: 'VOLTAR', key: 'ESC', pad: PAD.B, act: () => this.back() },
      extra,
      main: { label: this.from ? 'PRONTO  ▶' : 'JOGAR  ▶', key: 'ENTER', pad: PAD.A, act: () => this.done() },
    });
    this.build();
    // Enter, A e START sempre jogam: por isso o foco passeia só pelos cartões e pelo amarelo.
    this.nav = focusNav(this, this.items(), {
      start: this.sel ?? this.shows.length,
      back: () => this.back(),
      onMove: (i) => this.shows[i] && this.play(i),
      onKey: (e) => this.key(e),
      onPad: (_pad, cmd) => {
        if (cmd !== 'ok') return false;
        this.main().press();
        return true;
      },
    });
    this.input.gamepad?.on('down', (_p: Phaser.Input.Gamepad.Gamepad, b: Phaser.Input.Gamepad.Button) => this.padDown(b.index));
    // Gestos: a mão vira mouse (e o contrário) quando a pessoa troca de aparelho com a tela aberta.
    let touch = inputMode() === 'touch';
    onInputMode(this, (m) => {
      if ((m === 'touch') === touch) return;
      touch = m === 'touch';
      if (this.hands.some((h) => h.d === 'gesture')) this.rebuild(this.nav?.at());
    });
    this.events.once('shutdown', () => this.clear());
  }

  update(_time: number, dt: number): void {
    if (!settings().motionFx || !this.shows.length) return;
    this.clock += Math.min(dt, 60);
    if (this.clock < 0) return;
    const s = this.shows[this.now];
    if (!this.playing) this.start(this.now);
    if (this.clock < s.stage.dur) return s.stage.frame(this.clock);
    s.stage.rest();
    this.playing = false;
    this.now = (this.now + 1) % this.shows.length;
    this.clock = this.now ? -REST : -LONG_REST;
  }

  // ---------- uma cena por vez ----------

  private start(i: number): void {
    this.playing = true;
    const { stage, keys, id } = this.shows[i];
    const { at, taps, hold } = stage.cue;
    const fire = () => {
      if (!this.playing || this.now !== i || this.shows[i]?.stage !== stage) return;
      keys.forEach((k, n) => {
        // Nos gestos, pegar é segurar parado.
        if (id === 'pick' && this.rows(id)[n]?.d === 'gesture') k.hold(520);
        else if (hold) k.hold(hold);
        else k.tap(taps ?? 1);
      });
    };
    this.time.delayedCall(Math.max(0, at - this.clock), fire);
  }

  /** A pessoa pediu esta: a que estava em movimento para e esta começa na hora. */
  private play(i: number): void {
    const s = this.shows[i];
    if (!s) return;
    if (!settings().motionFx) return s.keys.forEach((k) => (s.stage.cue.hold ? k.hold(500) : k.tap(s.stage.cue.taps ?? 1)));
    this.shows[this.now]?.stage.rest();
    this.now = i;
    // Quem mandou quer ver já: pula a espera de antes da ação.
    this.clock = Math.max(0, s.stage.cue.at - 60);
    this.playing = false;
  }

  // ---------- teclado e controle ----------

  /** Letra livre para um botão do rodapé: nenhuma ação dos jogadores pode usá-la. */
  private freeKey(want: string): string {
    const used = new Set(this.layoutCodes());
    return [...want].find((c) => !used.has(c.charCodeAt(0))) ?? want[0];
  }

  private layoutCodes(): number[] {
    return this.hands.flatMap(({ d }) => Object.values(merged(KEY_LAYOUTS[d] ?? {}, settings().keys?.[d])).flat());
  }

  /** Teclas que disparam a cena. As setas que só repetem WASD ficam para andar no foco. */
  private codesOf(id: MoveId): number[] {
    return this.hands.flatMap(({ d }) => {
      const own = (m: MoveId): number[] => inputCodes(d, m).filter((c, i) => i === 0 || c < 37 || c > 40 || d === 'kb-right');
      if (id === 'reserve') return [...own('reserve'), ...own('pick')];
      return id === 'counter' ? own('attack') : own(id);
    });
  }

  private key(e: KeyboardEvent): boolean {
    const code = e.keyCode;
    if (code === ENTER) {
      if (!e.repeat) this.main().press();
      return true;
    }
    if (code === ESC) return false;
    let i = this.shows.findIndex((s) => this.codesOf(s.id).includes(code));
    // Sem tecla de correr: 2× na direção, como no jogo.
    if (i < 0 && !e.repeat) {
      const twice = this.lastTap.code === code && this.time.now - this.lastTap.at < 300;
      this.lastTap = { code, at: this.time.now };
      if (twice && this.codesOf('walk').includes(code)) i = this.shows.findIndex((s) => s.id === 'run');
    }
    if (i >= 0) {
      if (!e.repeat) {
        sfx('select');
        this.play(i);
      }
      return true;
    }
    const arrow = code >= 37 && code <= 40;
    return code === SPACE || (!arrow && this.layoutCodes().includes(code));
  }

  /** Botões de ação do controle. A, B, START, SELECT e LB são da tela. */
  private padDown(b: number): void {
    if (([PAD.A, PAD.B, PAD.START, PAD.SELECT, PAD.LB] as number[]).includes(b)) return;
    const map = merged(PAD_DEFAULT, settings().pad) as PadLayout;
    const has: Partial<Record<MoveId, number[]>> = { jump: map.jump, attack: map.attack, counter: map.attack, pick: map.pick, reserve: [...map.pick, ...map.reserve], guard: map.guard };
    const i = this.shows.findIndex((s) => has[s.id]?.includes(b));
    if (i < 0) return;
    sfx('select');
    this.play(i);
  }

  // ---------- montagem ----------

  private main(): Card {
    return this.foot[this.foot.length - 1].obj;
  }

  private items(): FocusItem[] {
    return [...this.shows.map((s) => ({ obj: s.card, act: () => s.card.press() })), this.foot[this.foot.length - 1]];
  }

  private moreLabel(): string {
    return this.more ? 'O BÁSICO' : 'MAIS GOLPES';
  }

  private flip(): void {
    const onMain = this.nav?.at() === this.shows.length;
    this.more = !this.more;
    this.foot[this.foot.length - 2].obj.setLabel(this.moreLabel());
    this.rebuild(onMain ? undefined : 0);
  }

  private rebuild(at?: number): void {
    this.clear();
    this.build();
    this.nav?.replace(this.items(), at ?? this.shows.length);
  }

  private clear(): void {
    for (const s of this.shows) {
      s.stage.destroy();
      if (s.card.scene) s.card.destroy();
    }
    this.shows = [];
    this.note?.destroy();
    this.note = undefined;
    this.playing = false;
    this.now = 0;
    this.clock = -500;
  }

  /** Quem tem esta ação no aparelho dele, com os ajustes de agora. */
  private rows(id: MoveId): Row[] {
    const out = new Map<string, Row>();
    for (const h of this.hands) {
      const parts = inputParts(h.d, id);
      if (!parts) continue;
      const same = out.get(JSON.stringify(parts));
      if (same) same.who.push(h.n);
      else out.set(JSON.stringify(parts), { d: h.d, who: [h.n] });
    }
    return [...out.values()];
  }

  private build(): void {
    const P = VIEW.portrait;
    const { top, bottom } = this.isl;
    const ids = (this.more ? MORE : BASIC).filter((id) => this.rows(id).length);
    const n = ids.length;
    if (!P) {
      const gap = 16;
      const w = this.more ? Math.min(284, (W - 96 - gap * (n - 1)) / n) : 284;
      ids.forEach((id, i) => this.stand(id, W / 2 + (i - (n - 1) / 2) * (w + gap), 332, w, 440, i));
      this.footnote(this.more ? 594 : 596);
    } else if (this.more) {
      const foot = 84;
      const h = Math.min(340, (bottom - top - foot - 16 * (n - 1)) / n);
      const y0 = top + (bottom - top - foot - h * n - 16 * (n - 1)) / 2;
      this.footnote(y0 + h * n + 16 * (n - 1) + foot - 30);
      ids.forEach((id, i) => this.band(id, W / 2, y0 + h / 2 + i * (h + 16), 1184, h, i));
    } else {
      const foot = 84;
      const h = Math.min(1000, (bottom - top - 28 - foot) / 2);
      const y0 = top + (bottom - top - h * 2 - 28 - foot) / 2;
      ids.forEach((id, i) => this.stand(id, W / 2 + (i % 2 ? 302 : -302), y0 + h / 2 + Math.floor(i / 2) * (h + 28), 580, h, i));
      this.footnote(y0 + h * 2 + 28 + foot - 26);
    }
    // Uma letra só para os nomes de todos os cartões.
    boxGroup(this.names, Math.min(...this.names.map((t) => t.getData('room') as number)));
    this.names = [];
  }
  private names: Phaser.GameObjects.Text[] = [];

  private title(id: MoveId, x: number, y: number, size: number, room: number, ox = 0.5): Phaser.GameObjects.Text {
    // 'PULAR' em maiúsculas é o botão de pular a cena (SKIP): traduz 'Pular' e só então põe em maiúsculas.
    const t = this.add.text(x, y, tr(NAME[id]).toLocaleUpperCase(lang()), { fontFamily: FONT, fontSize: `${size}px`, color: CARD_INK }).setOrigin(ox, 0.5);
    if (id === 'jump') noTr(t);
    t.setData('room', room);
    this.names.push(t);
    return t;
  }

  /** Cartão em pé: nome, cena, tecla e frase, de cima para baixo. */
  private stand(id: MoveId, x: number, y: number, w: number, h: number, i: number): void {
    const P = VIEW.portrait;
    const c = card(this, x, y, { w, h, delay: i * 40, act: () => this.play(this.shows.findIndex((s) => s.card === c)) });
    // Cartão baixo e largo (tablet em pé): cena à esquerda, tecla e frase à direita.
    if (P && h < 560) return this.short(c, id, w, h);
    const two = this.rows(id).length > 1;
    const size = P ? Math.min(60, h * 0.1) : 30;
    const head = size * (P ? 1.7 : 2);
    const pf = legible(P ? 36 : 20);
    const lines = this.more ? 3 : 2;
    const ph = Math.round(pf * 1.24 * lines + (this.more && !P ? 14 : 8));
    const kh = P ? Math.min(two ? 250 : 170, h * (two ? 0.34 : 0.24)) : two ? (this.more ? 112 : 124) : this.more ? 78 : 96;
    const pad = P ? 22 : 14;
    const sh = h - head - ph - kh - pad * 2;
    const T = -h / 2;
    const sw = w - (P ? 44 : 30);
    const stage = this.stage(id, 0, T + head + sh / 2, sw, sh);
    const ky = T + head + sh + pad * 0.9 + kh / 2;
    c.inner.add([this.title(id, 0, T + head / 2 + (P ? 6 : 4), size, w - (P ? 90 : 56)), stage.obj]);
    const keys = this.keys(c, id, 0, ky, w - (P ? 50 : 20), kh);
    const say = this.phrase(id);
    if (say) c.inner.add(this.words(say, 0, ky + kh / 2 + (h / 2 - ky - kh / 2 - 6) / 2, w - (P ? 50 : 20), ph, pf, 0.5));
    this.shows.push({ id, card: c, stage, keys });
  }

  private short(c: Card, id: MoveId, w: number, h: number): void {
    const size = Math.min(56, h * 0.12);
    const head = size * 1.6;
    const [T, sw, sh] = [-h / 2 + 4, this.hands.length > 1 ? 240 : 290, h - head - 30];
    const stage = this.stage(id, -w / 2 + 20 + sw / 2, T + head + sh / 2, sw, sh);
    const room = w - sw - 56;
    const x = w / 2 - 18 - room / 2;
    const pf = legible(34);
    const say = this.phrase(id);
    const ph = say ? pf * 1.24 * 3 + 8 : 0;
    c.inner.add([this.title(id, 0, T + head / 2 + 4, size, w - 90), stage.obj]);
    const keys = this.keys(c, id, x, T + head + (sh - ph) / 2, room, Math.min(sh - ph - 16, 220));
    if (say) c.inner.add(this.words(say, x, T + head + sh - ph / 2, room, ph, pf, 0.5));
    this.shows.push({ id, card: c, stage, keys });
  }

  /** Faixa deitada (MAIS GOLPES em pé): cena à esquerda, nome e frase no meio, tecla à direita. */
  private band(id: MoveId, x: number, y: number, w: number, h: number, i: number): void {
    const c = card(this, x, y, { w, h, delay: i * 40, act: () => this.play(this.shows.findIndex((s) => s.card === c)) });
    const two = this.hands.length > 1;
    const sw = Math.min(two ? 340 : 330, Math.max(260, (h - 44) * 1.6));
    const stage = this.stage(id, -w / 2 + 22 + sw / 2, 0, sw, h - 44);
    // A RESERVA junta dois botões: leva mais largura.
    const kw = two || id === 'reserve' ? 390 : 330;
    const L = -w / 2 + 22 + sw + 28;
    const room = w / 2 - kw - 24 - L;
    const pf = legible(34);
    const size = Math.min(56, h * 0.22);
    const say = this.phrase(id);
    const name = this.title(id, L, 0, size, room, 0);
    c.inner.add([stage.obj, name]);
    if (say) {
      const t = this.words(say, L, 0, room, h - size * 1.3 - 30, pf, 0);
      const block = size * 1.25 + t.height;
      name.y = -block / 2 + size * 0.6;
      t.y = block / 2 - t.height / 2;
      c.inner.add(t);
    }
    const keys = this.keys(c, id, w / 2 - 20 - kw / 2, 0, kw, Math.min(h - 56, 220));
    this.shows.push({ id, card: c, stage, keys });
  }

  private stage(id: MoveId, x: number, y: number, w: number, h: number): Stage {
    // No dedo, a RESERVA dos gestos só sabe soltar: a cena mostra isso.
    const drop = id === 'reserve' && this.rows(id).every((r) => r.d === 'gesture') && inputMode() === 'touch';
    const k = Math.min(VIEW.portrait ? 2.5 : 2, Math.max(1, Math.floor(Math.min(w / 190, h / 128) * 4) / 4));
    return howtoStage(this, x, y, Math.round(w), Math.round(h), k, (drop ? 'drop' : id) as StageId);
  }

  /** A tecla, o botão ou o gesto. Com dois jogadores, uma linha para cada, com o número dele. */
  private keys(c: Card, id: MoveId, x: number, y: number, w: number, h: number): InputArt[] {
    const rows = this.rows(id);
    const P = VIEW.portrait;
    const two = this.hands.length > 1;
    const rh = h / rows.length;
    const r = P ? Math.min(36, rh * 0.34) : Math.max(17, Math.ceil(legible(18, 11.5) / 1.2));
    const side = two ? r * 2 + (P ? 18 : 8) : 0;
    const out: InputArt[] = [];
    rows.forEach((row, i) => {
      const ry = y + (i - (rows.length - 1) / 2) * rh;
      const a = inputArt(this, x + side / 2, ry, row.d, id, { w: w - side, h: rh - (rows.length > 1 ? (P ? 14 : 6) : 0) });
      if (!a) return;
      // A linha é dos dois: os números ficam um sobre o outro.
      if (two) row.who.forEach((n, k) => c.inner.add(playerBadge(this, x - w / 2 + r + 2, ry + (k - (row.who.length - 1) / 2) * (r * 2 + 6), n, r)));
      c.inner.add(a);
      out.push(a);
    });
    return out;
  }

  private words(text: string, x: number, y: number, w: number, h: number, size: number, ox: number): Phaser.GameObjects.Text {
    const t = noTr(this.add.text(x, y, '', { fontFamily: BODY_FONT, fontSize: `${size}px`, color: CARD_SOFT, align: ox ? 'center' : 'left', lineSpacing: -2 })).setOrigin(ox, 0.5);
    return wrapFit(t.setText(text), w, h, size);
  }

  /** No máximo uma frase por ação, já traduzida. '' quando a cena e a tecla já dizem tudo. */
  private phrase(id: MoveId): string {
    const by = (fn: (d: DeviceId) => string): string => {
      const all = [...new Set(this.rows(id).map((r) => fn(r.d)))];
      // Dois aparelhos que fazem de jeitos diferentes: o desenho de cada um já mostra o seu.
      return all.length === 1 ? all[0] : '';
    };
    const touch = inputMode() === 'touch';
    switch (id) {
      case 'jump': return tr('2×: pulo duplo.');
      case 'pick': return tr('Pegue o item: vire a criatura.');
      case 'guard': return tr('Protege só a frente.');
      case 'counter': return tr('Sem defesa: ataque na hora do golpe.');
      case 'crouch': return tr('Foge de tiros.');
      case 'run': return by((d) => tr(d === 'gesture' ? 'Arraste longe.' : runKey(d).startsWith('2×') ? '2× na direção e segure.' : 'Segure e ande.'));
      case 'reserve':
        return by((d) => {
          if (d === 'gesture' && touch) return tr('Toque na caixa: o item cai.');
          const keep = tr('Agachado, pegue: guarda.');
          if (this.hands.length > 1) return keep;
          if (d === 'gesture') return tr('Agachado: guarda. Clique na caixa: solta.');
          if (d === 'touch') return tr('Agachado: guarda. Toque na caixa: solta.');
          const code = inputCodes(d, 'drop')[0];
          const label = code === undefined ? inputParts(d, 'drop')?.flatMap((p) => ('label' in p ? [p.label] : []))[0] : keyLabel(code);
          return label ? `${keep} ${trf('{0}: solta.', tr(label))}` : keep;
        });
      default: return '';
    }
  }

  /** A regra que vale para tudo (em MAIS GOLPES, o passe do coop), sobre fundo escuro: atrás dela passa a grama. */
  private footnote(y: number): void {
    const P = VIEW.portrait;
    const t = this.add
      .text(0, 0, this.more ? 'No COOP, RESERVA passa a sua forma.' : this.mode === 'versus' ? 'Derrube e corra para o lado dele.' : 'Um golpe derruba. Você também!', { fontFamily: BODY_FONT, fontSize: `${legible(P ? 40 : 24, 13)}px`, color: '#fff7dc' })
      .setOrigin(0.5);
    boxTr(t, W - 150);
    const [w, h] = [t.displayWidth + (P ? 80 : 48), t.height + (P ? 20 : 10)];
    this.note = this.add.container(W / 2, y, [plate(this, 0, 0, w, h, 0x10223a, h / 2), t]);
  }

  // ---------- saídas ----------

  private leave(to: string, data: object = {}): void {
    if (this.gone) return;
    this.gone = true;
    this.scene.start(to, { mode: this.mode, devices: this.devices, level: this.level, ...data });
  }

  private done(): void {
    markHowTo(this.mode);
    if (this.from) return this.leave(this.from);
    // Versus: antes da partida, cada um escolhe as habilidades que vai usar.
    if (this.mode === 'versus') return this.leave('loadout');
    // Modo livre: o mapa do mundo inteiro. História: a Vila ou, em jogo novo, direto o prólogo.
    if (isFreePlay()) this.leave('world');
    else if (completedCount() > 0) this.leave('village');
    else this.leave('map', { area: 'prologo' });
  }

  private controls(): void {
    origin = this.from;
    this.leave('controls', { from: 'howto' });
  }

  private back(): void {
    this.leave(this.from ?? (this.mode === 'story' && !isFreePlay() ? 'slots' : 'controls'));
  }
}
