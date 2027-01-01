import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, W, hasKeyboard, wantsTouchControls } from '../config';
import { connectedPads, type DeviceId } from '../game/controls';
import { ABILITIES, hasAbility } from '../game/abilities';
import { UPGRADES, hasUpgrade } from '../game/upgrades';
import { setSetting, settings, sfx } from '../game/settings';
import { nextBestOf } from '../game/series';
import { defaultName } from '../game/names';
import { CPU_SKILL_NAME, CPU_SKILLS, cpuSkill, setCpuSkill } from '../game/cpu';
import { LEVELS, versusLevels } from '../game/level';
import { rand } from '../net/random';
import { boxTr, noTr, tr, trf } from '../i18n';
import { PLAYER_TINT, playerBadge } from '../ui/devices';
import { inputMode, PAD, type InputMode } from '../ui/hotkey';
import { makeUpgradeIcons } from './ShopScene';
import { stamp } from './stamp';
import { wrapFit } from '../ui/boxtext';
import { CARD_INK, CARD_OFF, card } from '../ui/card';
import { compact, cssScale, fpx, legible, tapSize } from '../ui/fit';
import { footer, type FootItem } from '../ui/footer';
import { pixels } from '../ui/icons';
import { island } from '../ui/island';

/**
 * Versus: cada jogador escolhe até 3 poderes para levar à partida, entre as habilidades
 * (martelo, machado, picareta...) e os aprimoramentos de luta (Osso Teimoso, Espada Rebatedora...).
 * Só aparecem liberados os que já foram conquistados no modo história (no save em uso).
 * PODERES: TODOS libera os que faltam conquistar, com o mesmo limite de 3.
 */
interface Opt {
  id: string;
  name: string;
  icon: string;
  how: string;
  unlocked: () => boolean;
}

const COMBAT = ['deflect', 'stubborn', 'reflex', 'cloak', 'magnet'];
/** No Versus alguns poderes têm limite (ver GameScene.killFighter): o texto diz qual. */
const VERSUS_HOW: Record<string, string> = {
  stubborn: 'Transformado, o golpe que te mataria só desfaz a transformação. No Versus, uma vez por vida.',
};
const OPTS: Opt[] = [
  ...ABILITIES.map((a) => ({ id: a.id, name: a.name, icon: a.icon, how: a.how, unlocked: () => hasAbility(a.id) })),
  ...UPGRADES.filter((u) => COMBAT.includes(u.id)).map((u) => ({ id: u.id, name: u.name, icon: u.icon, how: VERSUS_HOW[u.id] ?? u.how, unlocked: () => hasUpgrade(u.id) })),
];
const MAX = 3;
/** Etiqueta: 11 px na tela, com folga para o arredondamento da letra. */
const TAG = 11.4;
/** Ajuda das teclas (os outros botões já têm o selo da tecla). */
const KEYS_KB = 'P1: W/S e E  ·  P2: ▲/▼ e .  ·  Enter: lutar';
const KEYS_CPU = 'P1: W/S e E  ·  D: nível da CPU  ·  Enter: lutar';
const KEYS_PAD = '▲▼ escolhe  ·  A marca  ·  Y: poderes  ·  X: rodadas  ·  START: lutar';

interface LoadoutData {
  devices?: DeviceId[];
  level?: number;
  /** Só no giro do aparelho (keep): o que cada um já tinha marcado. */
  picks?: string[][];
  cursor?: number[];
  test?: boolean;
  last?: number;
  slots?: number[];
}
/** Lugar de cada coisa, conforme o formato da tela (px do jogo). */
interface Place {
  /** Canto de cima à esquerda da grade de cada jogador. */
  grid: Array<[x: number, y: number]>;
  cols: number;
  /** Passo da grade: a área de toque de cada poder é o passo inteiro. */
  cellW: number;
  cellH: number;
  gap: number;
  /** Celular em pé: ícone e caixa numa coluna, nome ao lado, e a faixa do jogador numa casa da grade. */
  tall: boolean;
  /** Faixa do nome: meio da altura, altura e largura, no cartão de cada um. */
  head: Array<{ x: number; y: number; w: number; h: number }>;
  help: { y: number; h: number };
}

/** Cadeado e visto em pixel, no lugar dos caracteres que mudam de desenho em cada sistema. */
const LOCK = ['...nnnn...', '..nn..nn..', '..nn..nn..', '..nn..nn..', '.yYYYYYYd.', '.yyyyyyyd.', '.yyykkyyd.', '.yyykkyyd.', '.yyyyyyyd.', '.dddddddd.'];
const CHECK = ['.......WW', '......WWW', 'WW...WWW.', 'WWW.WWW..', '.WWWWW...', '..WWW....', '...W.....'];
/** Nome do poder na explicação, sobre o azul-escuro: a cor do jogador, mais clara. */
const NAME_HEX = ['#8cc8ff', '#ffab9c'];

export class LoadoutScene extends Phaser.Scene {
  lastData: LoadoutData = {};
  private picks: Array<Set<string>> = [new Set(), new Set()];
  private cursor = [0, 0];
  private test = false;
  /** Quem mexeu por último: a descrição mostra o poder dele, com o nome na cor dele. */
  private last = 0;
  private cols: Phaser.GameObjects.Container[] = [];
  private help!: Phaser.GameObjects.Text;
  /** O nome do poder por cima do começo da descrição, na cor do jogador. */
  private helpName!: Phaser.GameObjects.Text;
  private keysHint?: Phaser.GameObjects.Text;
  private hintMode?: InputMode;
  private at!: Place;
  private foot: FootItem[] = [];
  private helpBadge?: Phaser.GameObjects.Container;
  private level = 0;
  private stageName!: Phaser.GameObjects.Text;
  private stageEnds: Phaser.GameObjects.Text[] = [];
  private stageRoom = { w: 0, h: 0, px: 0 };
  /** Por lugar, a entrada do navegador do controle dele (-1: não usa controle, ou está desligado). */
  private slots: number[] = [];
  /** Estado anterior dos botões, pela entrada do navegador. */
  private prevPad: Array<{ u: boolean; d: boolean; a: boolean; s: boolean; b: boolean; lb: boolean; rb: boolean } | undefined> = [];

  constructor() {
    super('loadout');
  }

  init(data: LoadoutData): void {
    this.lastData = data;
    this.cols = [];
    this.prevPad = [];
    this.hintMode = undefined;
    this.last = data.last ?? 0;
    // Fase que não existe no Versus (ou nenhuma): a primeira da lista.
    const ok = versusLevels();
    this.level = ok.includes(data.level ?? -1) ? data.level! : ok[0];
    if (data.picks) this.picks = data.picks.map((p) => new Set(p));
    if (data.cursor) this.cursor = [...data.cursor];
    if (data.test !== undefined) this.test = data.test;
    const pads = connectedPads(this);
    this.slots = data.slots ? [...data.slots] : this.devices().map((d) => pads[['pad0', 'pad1'].indexOf(d)]?.index ?? -1);
  }

  /** Girou: os poderes marcados, o que cada um olhava, a fase e a lista de poderes continuam. */
  keep(): Partial<LoadoutData> {
    return { picks: this.picks.map((p) => [...p]), cursor: [...this.cursor], test: this.test, last: this.last, level: this.level, slots: [...this.slots] };
  }

  create(): void {
    // Os ícones do reflexo e do manto só nasciam na loja: sem passar por ela, saíam quadrados pretos.
    makeUpgradeIcons(this);
    for (const [key, art] of [['ui_lock', LOCK], ['ui_check', CHECK]] as const) if (!this.textures.exists(key)) pixels(art).toTexture(this, key, 1);
    const isl = island(this, { title: 'PODERES DO DUELO' });
    const P = VIEW.portrait;
    // Janela pequena com teclado fica com as medidas do computador: lá cabe a linha de teclas.
    const small = compact() && wantsTouchControls();
    const HH = this.scale.height;
    this.foot = footer(this, {
      back: { label: 'VOLTAR', key: 'ESC', pad: PAD.B, w: 140, act: () => this.back() },
      extra: [
        { label: ' ', key: 'T', pad: PAD.Y, w: 174, x: 279, act: () => this.toggleTest() },
        // Quantas rodadas: melhor de 1, 3 ou 5 (fica guardado para a próxima vez).
        { label: ' ', key: 'R', pad: PAD.X, w: 204, x: 475, act: () => this.nextRounds() },
      ],
      main: { label: 'LUTAR  ▶', key: 'ENTER', pad: PAD.START, w: 188, act: () => this.go() },
    });
    this.showRounds();

    if (P) {
      // De cima para baixo: fase, um cartão por jogador, explicação e rodapé.
      const tall = cssScale() < 0.42;
      const cols = 3;
      const rows = Math.ceil(OPTS.length / cols);
      const w = tall ? W - 48 : W - 96;
      // Celular curto (320x568): tudo mais junto, para as linhas terem 40 px de dedo.
      const short = tall && HH < 2450;
      const vao = short ? 12 : 26;
      const fase = short ? 104 : Phaser.Math.Clamp(tapSize(100), 104, 124);
      const faseY = isl.top - (short ? 18 : 8) + fase / 2;
      this.stageButton(W / 2, faseY, tall ? W - 96 : 1000, fase);
      const top = faseY + fase / 2 + vao;
      const footTop = HH - 310 - this.foot[1].obj.height / 2 - (hasKeyboard() ? 66 : short ? 9 : 14);
      const helpH = tall ? legible(34) * (short ? 3.3 : 3.4) : legible(28) * 2.35 + 12;
      const head = Phaser.Math.Clamp(legible(40, TAG) * 1.4, 62, 96);
      // Três colunas e quatro fileiras deixam duas casas livres: no celular, a faixa do jogador fica nelas.
      const extra = tall ? 16 : 16 + head + 14;
      const cellH = Math.floor(Math.min(tall ? 280 : 220, ((footTop - helpH - vao * 2 - top) / 2 - extra) / rows));
      const h = extra + cellH * rows;
      const y0 = top + Math.max(0, (footTop - helpH - vao * 2 - top - h * 2) * 0.4);
      const ys = [y0, y0 + h + vao];
      ys.forEach((y) => this.panel(W / 2, y + h / 2, w, h));
      this.at = {
        grid: ys.map((y) => [(W - w) / 2 + 11, y + 8 + (tall ? 0 : head + 7)]),
        cols,
        cellW: (w - 22) / cols,
        cellH,
        gap: tall ? 8 : 12,
        tall,
        head: ys.map((y) =>
          tall
            ? { x: (W - w) / 2 + 11 + (w - 22) / 3, y: y + 8 + cellH / 2, w: ((w - 22) / 3) * 2 - 8, h: cellH - 8 }
            : { x: W / 2, y: y + 8 + head / 2, w: w - 16, h: head },
        ),
        help: { y: ys[1] + h + vao + helpH / 2, h: helpH },
      };
    } else {
      this.stageButton(811, 668, 446, compact() ? 77 : 58);
      const top = small ? 104 : 106;
      const head = small ? 46 : 54;
      const cellH = small ? 77 : 62;
      const h = 5 + head + 5 + cellH * 5 + 8;
      const w = small ? 592 : 584;
      const xs = [W / 2 - (small ? 8 : 16) - w / 2, W / 2 + (small ? 8 : 16) + w / 2];
      xs.forEach((x) => this.panel(x, top + h / 2, w, h));
      const y = top + h + (small ? 13 : 20);
      const helpH = small ? 56 : 62;
      this.at = {
        grid: xs.map((x) => [x - w / 2 + 9, top + 5 + head + 6]),
        cols: 2,
        cellW: (w - 18) / 2,
        cellH,
        gap: 9,
        tall: false,
        head: xs.map((x) => ({ x, y: top + 5 + head / 2, w: w - 10, h: head })),
        help: { y: y + helpH / 2, h: helpH },
      };
    }
    const { y: hy, h: hh } = this.at.help;
    stamp(this, 'help', W / 2, hy, W - 96, hh, (g, w, h) => g.fillStyle(0x10223a).fillRoundedRect(0, 0, w, h, P ? 24 : 14));
    this.help = noTr(this.add.text(W / 2, hy, '', { fontFamily: BODY_FONT, color: '#fff7dc', align: 'center' }).setOrigin(0.5));
    this.helpName = noTr(this.add.text(0, 0, '', { fontFamily: BODY_FONT }).setOrigin(0, 0));
    // Linha de teclas entre a explicação e o rodapé.
    this.keysHint = noTr(
      this.add
        .text(W / 2, hy + hh / 2 + (P ? 26 : 17), '', { fontFamily: BODY_FONT, fontSize: fpx(P ? 26 : 16), color: '#fff7dc', stroke: '#10223a', strokeThickness: P ? 8 : 5, align: 'center' })
        .setOrigin(0.5),
    );
    this.refreshKeys();
    const kb = this.input.keyboard!;
    // Cada metade do teclado só mexe nos poderes de quem joga com ela.
    const by = (half: 0 | 1, fn: (pi: number) => void) => () => {
      const pi = this.keySeat(half);
      if (pi >= 0) fn(pi);
    };
    kb.on('keydown-W', by(0, (pi) => this.move(pi, -1)));
    kb.on('keydown-S', by(0, (pi) => this.move(pi, 1)));
    kb.on('keydown-E', by(0, (pi) => this.toggle(pi, this.cursor[pi])));
    kb.on('keydown-UP', by(1, (pi) => this.move(pi, -1)));
    kb.on('keydown-DOWN', by(1, (pi) => this.move(pi, 1)));
    kb.on('keydown-PERIOD', by(1, (pi) => this.toggle(pi, this.cursor[pi])));
    kb.on('keydown-D', () => this.cycleCpu());
    kb.on('keydown-ENTER', () => this.foot[3].obj.press());
    kb.on('keydown-LEFT', () => this.shiftLevel(-1));
    kb.on('keydown-RIGHT', () => this.shiftLevel(1));
    kb.on('keydown-ESC', () => this.back());
    this.redraw();
  }

  /** Cartão parado: a moldura da família, sem ação própria. */
  private panel(x: number, y: number, w: number, h: number): void {
    card(this, x, y, { w, h, act: () => undefined }).disableInteractive();
  }

  private nextRounds(): void {
    setSetting('bestOf', nextBestOf(settings().bestOf));
    sfx('select');
    this.showRounds();
  }

  private showRounds(): void {
    this.foot[2].obj.setLabel(settings().bestOf === 1 ? trf('RODADA ÚNICA') : trf('MELHOR DE {0}', settings().bestOf));
  }

  /** Botão da fase: o nome no meio e, nas pontas, o que a troca (setas, ou LB e RB no controle). */
  private stageButton(x: number, y: number, w: number, h: number): void {
    const P = VIEW.portrait;
    const btn = card(this, x, y, { w, h, act: () => this.shiftLevel(this.input.activePointer.x < x ? -1 : 1) });
    const end = P ? 64 : 30;
    this.stageEnds = [-1, 1].map((d) => noTr(this.add.text(d * (w / 2 - end), 0, '', { fontFamily: FONT, fontSize: '26px', color: CARD_INK }).setOrigin(0.5)));
    this.stageRoom = { w: w - end * (P ? 3.2 : 2.7), h: h - 10, px: P ? legible(42, TAG) : legible(24, TAG) };
    this.stageName = noTr(this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '23px', color: CARD_INK, align: 'center', lineSpacing: P ? -10 : -5 }).setOrigin(0.5));
    btn.inner.add([...this.stageEnds, this.stageName]);
    this.showLevel();
  }

  private showLevel(): void {
    const { w, h, px } = this.stageRoom;
    const all = trf('FASE: {0}', tr(LEVELS[this.level].name).toUpperCase());
    this.stageName.setWordWrapWidth(null).setFontSize(px).setText(all);
    // Não cabe numa linha: "FASE:" em cima e o nome embaixo, em vez de quebrar no meio dele.
    if (this.stageName.width > w) this.stageName.setText(all.replace(/([:：])\s*/, '$1\n'));
    wrapFit(this.stageName, w, h, px);
  }

  private shiftLevel(d: number): void {
    const ok = versusLevels();
    this.level = ok[Phaser.Math.Wrap(ok.indexOf(this.level) + d, 0, ok.length)];
    sfx('select');
    this.showLevel();
  }

  /** Volta à escolha de controle com a mesma dupla e a mesma fase. */
  private back(): void {
    this.scene.start('controls', { mode: 'versus', devices: this.lastData.devices, level: this.level });
  }

  /** Linha de ajuda por jeito de jogar: teclas, botões do controle ou nada (no toque, tudo já é botão). */
  private refreshKeys(): void {
    let m = inputMode();
    if (m === 'kb' && !hasKeyboard()) m = 'touch';
    if (m === this.hintMode) return;
    this.hintMode = m;
    this.stageEnds.forEach((t, k) => t.setText(m === 'pad' ? ['LB', 'RB'][k] : '◀▶'[k]).setFontSize(legible((m === 'pad' ? 20 : 26) * (VIEW.portrait ? 1.7 : 1), 11.4)));
    this.keysHint?.setText(m === 'kb' ? this.keysText() : m === 'pad' ? tr(KEYS_PAD) : '');
  }

  /** As teclas de quem joga no teclado, com o número dele; sem CPU, sai o nível dela. */
  private keysText(): string {
    const cut = (s: string) => tr(s).split(/\s*·\s*/);
    const both = cut(KEYS_KB);
    const cpu = this.cpuSeat();
    const out = ([0, 1] as const).flatMap((half) => {
      const pi = this.keySeat(half);
      return pi < 0 || pi === cpu ? [] : [both[half].replace(/P[12]/, `P${pi + 1}`)];
    });
    return [...out, ...(cpu >= 0 ? [cut(KEYS_CPU)[1]] : []), both[2]].join('  ·  ');
  }

  private devices(): DeviceId[] {
    return this.lastData.devices ?? ['pad0', 'pad1'];
  }

  /**
   * De quem é a metade do teclado (0: W/S/E, 1: setas e ponto); -1 = de ninguém. Sem dono, serve ao
   * lugar daquele lado só se ele joga com dedo ou mouse: a CPU escolhe os poderes sozinha.
   */
  private keySeat(half: 0 | 1): number {
    const d = this.lastData.devices;
    if (!d) return half;
    const own = Math.max(d.indexOf(half ? 'kb-right' : 'kb-left'), d.indexOf('kb-full'));
    return own >= 0 ? own : /^(kb|pad|cpu)/.test(d[half] ?? '') ? -1 : half;
  }

  /** De quem é o controle; -1 = de ninguém. Um que se desligou e voltou cai no próprio lugar. */
  private padSeat(pad: Phaser.Input.Gamepad.Gamepad, pads: Phaser.Input.Gamepad.Gamepad[]): number {
    const at = this.slots.indexOf(pad.index);
    if (at >= 0) return at;
    const i = this.devices().findIndex((d, k) => d.startsWith('pad') && !pads.some((p) => p.index === this.slots[k]));
    if (i >= 0) this.slots[i] = pad.index;
    return i;
  }

  /**
   * Explicação, sempre no mesmo lugar. O `name` que abre a frase sai na cor do jogador `pi`: é desenhado
   * por cima do mesmo pedaço do texto, já quebrado em linhas. Com `pi`, o número dele fica ao lado.
   */
  private say(text: string, name = '', pi?: number): void {
    const { y, h } = this.at.help;
    const P = VIEW.portrait;
    const br = P ? Math.min(34, h * 0.3) : 18;
    this.helpBadge?.destroy();
    this.helpBadge = pi === undefined ? undefined : playerBadge(this, 48 + br + (P ? 20 : 14), y - 1, pi + 1, br);
    // Em pé a largura é pouca: o texto usa tudo o que sobra ao lado do número.
    const side = this.helpBadge ? br * 2 + 34 : 20;
    this.help.x = P ? 48 + side + (W - 96 - side - 16) / 2 : W / 2;
    const t = wrapFit(this.help.setText(text), P ? W - 96 - side - 16 : W - 96 - side * 2, h - 4, legible(P ? 34 : 22));
    const first = t.getWrappedText()[0] ?? '';
    // Nome tão comprido que quebrou, ou tradução que não começa por ele: fica tudo creme.
    const on = !!name && first.startsWith(name);
    this.helpName.setVisible(on);
    if (!on) return;
    const line = t.context.measureText(first).width;
    this.helpName.setFontSize(String(t.style.fontSize)).setText(name).setColor(NAME_HEX[pi ?? 0]).setPosition(t.x - line / 2, t.y - t.height / 2);
  }

  /** Lugar da CPU (-1: dois jogadores). */
  private cpuSeat(): number {
    return this.lastData.devices?.indexOf('cpu') ?? -1;
  }

  /** Nível da CPU (V8): FÁCIL → NORMAL → DIFÍCIL; fica guardado para a próxima vez. */
  private cycleCpu(): void {
    if (this.cpuSeat() < 0) return;
    setCpuSkill(CPU_SKILLS[(CPU_SKILLS.indexOf(cpuSkill()) + 1) % CPU_SKILLS.length]);
    sfx('select');
    this.redraw();
  }

  private available(o: Opt): boolean {
    return this.test || o.unlocked();
  }

  private toggleTest(): void {
    this.test = !this.test;
    sfx('select');
    if (!this.test) for (const set of this.picks) for (const id of [...set]) if (!OPTS.find((o) => o.id === id)?.unlocked()) set.delete(id);
    this.redraw();
  }

  private move(pi: number, d: number): void {
    this.last = pi;
    this.cursor[pi] = Phaser.Math.Wrap(this.cursor[pi] + d, 0, OPTS.length);
    sfx('select');
    this.redraw();
  }

  private toggle(pi: number, k: number): void {
    const o = OPTS[k];
    this.cursor[pi] = k;
    this.last = pi;
    const set = this.picks[pi];
    if (!this.available(o)) {
      sfx('hit');
      this.redraw();
      this.say(trf('{0}: ainda bloqueado. Libere no modo história ou escolha PODERES: TODOS.', tr(o.name)), tr(o.name), pi);
      return;
    }
    if (set.has(o.id)) set.delete(o.id);
    else if (set.size < MAX) set.add(o.id);
    else {
      sfx('hit');
      this.redraw();
      this.say(trf('Máximo de {0} poderes por jogador.', MAX), '', pi);
      return;
    }
    sfx('pick');
    this.redraw();
  }

  private redraw(): void {
    this.cols.forEach((c) => c.destroy());
    this.cols = [0, 1].map((pi) => this.add.container(0, 0, [...this.header(pi), ...OPTS.flatMap((o, k) => this.power(pi, o, k))]));
    const pi = this.cpuSeat() === this.last ? 1 - this.last : this.last;
    const o = OPTS[this.cursor[pi]];
    if (wantsTouchControls() && !this.picks.some((p) => p.size)) this.say(trf('Toque para marcar até {0}', MAX));
    else this.say(`${tr(o.name)}: ${tr(o.how)}`, tr(o.name), pi);
    this.foot[1].obj.setLabel(this.test ? 'PODERES: TODOS' : 'PODERES: MEUS');
  }

  /** Faixa azul-escura do jogador: número, nome (ou a CPU com o nível dela) e o contador. */
  private header(pi: number): Phaser.GameObjects.GameObject[] {
    const P = VIEW.portrait;
    const { tall } = this.at;
    const { x, y, w, h } = this.at.head[pi];
    const r = P ? 20 : 13;
    const line = P ? 7 : 4;
    const band = stamp(this, `head${pi}`, x, y, w, h, (g, bw, bh) => {
      g.fillStyle(0x10223a).fillRoundedRect(0, 0, bw, bh, tall ? r : { tl: r, tr: r, bl: 0, br: 0 });
      if (tall) g.fillStyle(PLAYER_TINT[pi]).fillRoundedRect(r, bh - line * 2, bw - r * 2, line, line / 2);
      else g.fillStyle(PLAYER_TINT[pi]).fillRect(0, bh - line, bw, line);
    });
    // Em faixa baixa o número passa um pouco dela, para continuar legível.
    const br = tall ? 42 : Math.max(h * 0.36, legible(20, 11.5) / 1.2);
    const px = legible(P ? 44 : 25, TAG);
    const cpu = this.cpuSeat() === pi;
    const style = { fontFamily: FONT, fontSize: `${px}px`, color: '#fff7dc' };
    const count = noTr(this.add.text(x + w / 2 - (P ? 24 : 16), y - 2, `${this.picks[pi].size}/${MAX}`, style).setOrigin(1, 0.5));
    if (this.picks[pi].size) count.setColor('#ffe066');
    // VIS-09: o nome padrão traduzido ("JOGADOR 1"), e a CPU com o nível dela (toque ou D troca, V8).
    const level = `◀ ${tr(CPU_SKILL_NAME[cpuSkill()])} ▶`;
    const bx = x - w / 2 + (tall ? br + 18 : Math.max(h / 2, br + 4));
    const nx = bx + br + (P ? 16 : 10);
    const who = noTr(this.add.text(nx, y - 2, cpu ? `${tr('CPU')}  ${level}` : tr(defaultName(pi)).toUpperCase(), style).setOrigin(0, 0.5));
    boxTr(who, count.x - count.width - nx - 20);
    const by = tall ? y - 2 : y + Math.min(-2, h / 2 - br - 4);
    const out: Phaser.GameObjects.GameObject[] = [band, playerBadge(this, bx, by, pi + 1, br), who, count];
    if (!cpu) return out;
    const th = tall ? h + this.at.gap : tapSize(h, 40);
    const zone = tall ? this.add.zone(x, y, w, th) : this.add.zone(nx + who.width / 2, y + h / 2 - th / 2, who.width + 40, th);
    out.push(zone.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.cycleCpu()));
    return out;
  }

  /** Um poder: ícone, nome e, à direita, a caixa (vazia, marcada na cor do jogador ou o cadeado). */
  private power(pi: number, o: Opt, k: number): Phaser.GameObjects.GameObject[] {
    const P = VIEW.portrait;
    const { grid, cols, cellW, cellH, gap, tall } = this.at;
    const small = compact() && wantsTouchControls();
    const rows = Math.ceil(OPTS.length / cols);
    const w = cellW - gap;
    const h = cellH - gap;
    // No celular em pé a faixa do jogador ocupa o alto das duas primeiras colunas.
    const slot = tall ? k + (k < rows - 1 ? 1 : 2) : k;
    const x = grid[pi][0] + Math.floor(slot / rows) * cellW + gap / 2;
    const y = grid[pi][1] + (slot % rows) * cellH + gap / 2;
    const mid = y + h / 2;
    const on = this.picks[pi].has(o.id);
    const avail = this.available(o);
    // No toque a moldura só aparece no último poder tocado: é dele a explicação.
    const sel = this.cursor[pi] === k && (inputMode() !== 'touch' || (this.last === pi && this.picks.some((p) => p.size > 0)));
    const r = P ? 20 : 11;
    const f = P ? 1.6 : 1;
    const px = legible(P ? (tall ? 38 : 30) : 21, TAG);
    const pad = tall ? 8 : small ? 5 : 9 * f;
    // No celular em pé o nome fica com o que a palavra mais longa pede ("Cambalhota", "Rebatedora").
    const ib = tall ? Phaser.Math.Clamp(Math.min(w - 18 - px * 7.45, h * 0.46), 46, 84) : P ? Math.min(h - 16, 70) : small ? 32 : 38;
    const ix = x + ib / 2 + pad;
    const iy = tall ? mid - ib / 2 - 3 : mid;
    const ic = this.add.image(ix, iy, o.icon, 0);
    // Os desenhos das ferramentas têm muita margem: aumenta para encher a linha.
    const boost = o.icon.startsWith('tool_') ? 2.4 : o.icon === 'skull_avatar' ? 1.5 : o.icon === 'cloud_05' ? 1.6 : 1;
    ic.setScale(Math.min(ib / ic.width, ib / ic.height) * boost * 0.86);
    if (o.icon === 'guard_arc') ic.setTint(0x6fb8ff);
    if (!avail) ic.setTintFill(0xa2967e);
    // Caixa de marcar, ou o cadeado no lugar dela.
    const s = tall ? Math.min(ib, 56) : P ? 42 : small ? 25 : 28;
    const bx = tall ? ix : x + w - s / 2 - pad;
    const by = tall ? mid + s / 2 + 5 : mid;
    const mark: Phaser.GameObjects.GameObject[] = [];
    const unit = (t: string, room: number) => {
      const img = this.add.image(bx, by, t);
      return img.setScale(Math.max(1, Math.floor(room / Math.max(img.width, img.height))));
    };
    if (!avail) mark.push(unit('ui_lock', s + 2 * f));
    else if (on) mark.push(unit('ui_check', s - 4 * f));
    /** Folga da moldura do cursor em volta da casa. */
    const m = Math.ceil(5 * f);
    const tile = stamp(this, `tile${on ? pi + 1 : 0}${sel ? 's' : ''}${avail ? '' : 'x'}`, x + w / 2, mid, w + m * 2, h + m * 2, (g) => {
      const box = (c: number, grow: number) => g.fillStyle(c).fillRoundedRect(m - grow, m - grow, w + grow * 2, h + grow * 2, Math.max(3, r + grow));
      if (sel) {
        box(0x1d1a2b, 5 * f);
        box(0xffb000, 3.5 * f);
        box(0x1d1a2b, 0);
      }
      if (on) {
        if (!sel) box(0x10223a, 0);
        box(PLAYER_TINT[pi], -2 * f);
        box(pi ? 0xffe3dc : 0xdcefff, -6 * f);
      } else {
        if (!sel) box(avail ? 0x8f7a58 : 0xb8ab90, 0);
        box(avail ? 0xfffaea : 0xd8ccb4, -2.5 * f);
      }
      if (!avail) return;
      const [cx, cy] = [m + bx - x, m + by - y];
      g.fillStyle(on ? 0x10223a : 0x8f7a58).fillRoundedRect(cx - s / 2, cy - s / 2, s, s, 6 * f);
      g.fillStyle(on ? PLAYER_TINT[pi] : 0xe6d8b6).fillRoundedRect(cx - s / 2 + 2.5 * f, cy - s / 2 + 2.5 * f, s - 5 * f, s - 5 * f, 4 * f);
    });
    const name = this.add.text(0, 0, o.name, { fontFamily: FONT, color: avail ? CARD_INK : CARD_OFF, lineSpacing: -Math.round(px * (tall ? 0.28 : 0.19)) });
    if (tall) {
      const tx = ix + ib / 2 + 6;
      const room = x + w - 4 - tx;
      // O Phaser conta o espaço do fim da linha: sem devolvê-lo, a letra encolheria à toa.
      const np = Math.min(px, Math.floor(room / 7.42));
      wrapFit(name.setOrigin(0, 0.5), room + np * 0.33, h - 4, np);
      if (name.getWrappedText().some((l) => name.context.measureText(l.trimEnd()).width > room)) wrapFit(name, room, h - 4, np);
      name.setPosition(tx, mid);
    } else {
      const tx = ix + ib / 2 + (small ? 5 : 8 * f);
      wrapFit(name.setOrigin(0, 0.5), bx - s / 2 - (small ? 3 : 6 * f) - tx, h - 6, px);
      name.setPosition(tx, mid);
    }
    const zone = this.add.zone(x + w / 2, mid, cellW, cellH).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => this.toggle(pi, k));
    return [tile, ic, ...mark, name, zone];
  }

  private go(): void {
    sfx('select');
    // Contra o computador: se ninguém escolheu por ele, leva poderes sorteados entre os liberados.
    const cpu = this.cpuSeat();
    if (cpu >= 0 && !this.picks[cpu].size) {
      const ok = OPTS.filter((o) => this.available(o));
      while (ok.length && this.picks[cpu].size < MAX) this.picks[cpu].add(ok.splice(Math.floor(rand() * ok.length), 1)[0].id);
    }
    const loadouts = this.picks.map((s) => [...s]);
    this.scene.start('loading', { next: 'game', data: { mode: 'versus', devices: this.lastData.devices, level: this.level, loadouts } });
  }

  update(): void {
    this.refreshKeys();
    const pads = connectedPads(this).slice(0, 2);
    // Desligou: ao voltar, os botões já apertados não contam.
    this.prevPad = this.prevPad.map((pv, k) => (pads.some((p) => p.index === k) ? pv : undefined));
    pads.forEach((pad) => {
      const pi = this.padSeat(pad, pads);
      const ay = pad.axes[1]?.getValue() ?? 0;
      const b = (i: number) => !!pad.buttons[i]?.pressed;
      const st = { u: b(12) || ay < -0.5, d: b(13) || ay > 0.5, a: b(0), s: b(9), b: b(1), lb: b(4), rb: b(5) };
      const pv = this.prevPad[pad.index] ?? { u: true, d: true, a: true, s: true, b: true, lb: true, rb: true };
      // Só os poderes do dono; LB, RB, START e B valem para a tela toda.
      if (pi >= 0) {
        if (st.u && !pv.u) this.move(pi, -1);
        if (st.d && !pv.d) this.move(pi, 1);
        if (st.a && !pv.a) this.toggle(pi, this.cursor[pi]);
      }
      if (st.s && !pv.s) this.foot[3].obj.press();
      if (st.lb && !pv.lb) this.shiftLevel(-1);
      if (st.rb && !pv.rb) this.shiftLevel(1);
      if (st.b && !pv.b) {
        this.back();
        return;
      }
      this.prevPad[pad.index] = st;
    });
  }
}
