import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, W, hasKeyboard, wantsTouchControls } from '../config';
import type { DeviceId } from '../game/controls';
import { ABILITIES, hasAbility } from '../game/abilities';
import { UPGRADES, hasUpgrade } from '../game/upgrades';
import { setSetting, settings, sfx } from '../game/settings';
import { nextBestOf } from '../game/series';
import { defaultName } from '../game/names';
import { CPU_SKILL_NAME, CPU_SKILLS, cpuSkill, setCpuSkill } from '../game/cpu';
import { LEVELS, versusLevels } from '../game/level';
import { boxTr, noTr, tr, trf } from '../i18n';
import { PLAYER_HEX, PLAYER_TINT, pillButton } from '../ui/devices';
import { hotkey, inputMode, PAD, type InputMode } from '../ui/hotkey';
import { backdrop } from '../ui/backdrop';
import { makeUpgradeIcons } from './ShopScene';
import { wrapFit } from '../ui/boxtext';
import { compact, fitInto, fpx, legible, tapSize } from '../ui/fit';
import { pillRows, pillScale, pillWidth } from '../ui/pillscale';

/**
 * Versus: cada jogador escolhe até 3 poderes para levar à partida, entre as habilidades
 * (martelo, machado, picareta...) e os aprimoramentos de luta (Osso Teimoso, Espada Rebatedora...).
 * Só aparecem liberados os que já foram conquistados no modo história (no save em uso).
 * MODO TESTE: tudo liberado e sem limite, para experimentar.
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
const KEYS_PAD = '▲▼ escolhe  ·  A marca  ·  Y: modo teste  ·  X: rodadas  ·  START: lutar';

interface LoadoutData {
  devices?: DeviceId[];
  level?: number;
  /** Só no giro do aparelho (keep): o que cada um já tinha marcado. */
  picks?: string[][];
  cursor?: number[];
  test?: boolean;
  last?: number;
}
/** Lugar de cada coisa, conforme o formato da tela (px do jogo). */
interface Place {
  /** Topo do nome do jogador e da lista (a partir do nome). */
  top: number;
  list: number;
  cols: number;
  cellW: number;
  rowH: number;
  helpY: number;
}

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
  private testBtn?: Phaser.GameObjects.Container;
  private level = 0;
  private stageName!: Phaser.GameObjects.Text;
  private stageEnds: Phaser.GameObjects.Text[] = [];
  private stageRoom = { w: 0, h: 0, px: 0 };
  private prevPad: Array<{ u: boolean; d: boolean; a: boolean; s: boolean; b: boolean; y: boolean; lb: boolean; rb: boolean }> = [];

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
  }

  /** Girou: os poderes marcados, o que cada um olhava, a fase e o modo teste continuam. */
  keep(): Partial<LoadoutData> {
    return { picks: this.picks.map((p) => [...p]), cursor: [...this.cursor], test: this.test, last: this.last, level: this.level };
  }

  create(): void {
    // Os ícones do reflexo e do manto só nasciam na loja: sem passar por ela, saíam quadrados pretos.
    makeUpgradeIcons(this);
    const free = backdrop(this, 'PODERES DO DUELO');
    const P = VIEW.portrait;
    const touch = wantsTouchControls();
    // Em pé, duas fileiras de botões de mesma largura; a área de toque delas (40 px) não se encosta.
    // Deitado, uma fileira só: voltar, teste, rodadas, fase e lutar, com 16 px entre eles.
    const s0 = compact() ? 1.15 : 1;
    const s1 = P ? pillScale(1.1) : s0;
    const s2 = P ? pillScale(1.4) : s0;
    const wide = (w: number) => Math.round(w / s0);
    const { y1, y2, top: rowsTop } = P ? pillRows(this.scale.height) : { y1: 662, y2: 662, top: 624 };
    this.testBtn = hotkey(this, pillButton(this, P ? 402 : 321, y1, '', () => this.toggleTest(), P ? pillWidth(694, s1, 430) : wide(180), 0xd8b8ff).setScale(s1), 'T', PAD.Y);
    // Quantas rodadas: melhor de 1, 3 ou 5 (fica guardado para a próxima vez).
    const bo = hotkey(this, pillButton(this, P ? 992 : 518, y1, '', () => {
      setSetting('bestOf', nextBestOf(settings().bestOf));
      sfx('select');
      label();
    }, P ? pillWidth(430, s1, 300) : wide(186), 0x9fe8ff).setScale(s1), 'R', PAD.X);
    const label = () => (bo.list.find((c) => c instanceof Phaser.GameObjects.Text) as Phaser.GameObjects.Text | undefined)?.setText(settings().bestOf === 1 ? trf('RODADA ÚNICA') : trf('MELHOR DE {0}', settings().bestOf));
    label();
    hotkey(this, pillButton(this, P ? W / 2 + 290 : 1123, y2, 'LUTAR  ▶', () => this.go(), P ? 240 : wide(180), 0xffe066).setScale(s2), 'ENTER', PAD.START);
    hotkey(this, pillButton(this, P ? W / 2 - 290 : 142, y2, '◀ VOLTAR', () => this.back(), P ? 220 : wide(150)).setScale(P ? pillScale(1.3) : s0), 'ESC', PAD.B);
    // Fase: metade esquerda volta, metade direita avança.
    const free0 = P ? Math.max(246, free.top - 20) : 0;
    // Celular curto: faixa mais baixa (a área de toque continua com 40), para sobrar altura à lista.
    const bandH = P ? Math.min(124, tapSize(100)) : 0;
    this.stageButton(P ? W / 2 : 822, P ? free0 + bandH / 2 - 6 : 662, P ? 900 : 394, P ? bandH / 68 : s0);

    const helpPx = legible(P ? 26 : 16);
    if (P) {
      const top = free0 + bandH + 12;
      const list = Math.max(56, Math.round(legible(32, TAG) * 1.55));
      const helpH = helpPx * 2.25;
      // Com teclado ou controle, a linha de teclas fica embaixo da descrição.
      const end = rowsTop - helpH - 8 - (hasKeyboard() ? 48 : 0);
      const rowH = Math.floor(Phaser.Math.Clamp((end - top - list) / 10, 80, 150));
      const spare = Math.max(0, end - top - list - rowH * 10);
      const y = top + Math.round(Math.min(160, spare * 0.3));
      const listEnd = y + list + rowH * 10;
      this.at = { top: y, list, cols: 1, cellW: 560, rowH, helpY: listEnd + Math.min(200, (end + helpH + 8 - listEnd) / 2) };
    } else if (touch) {
      // No dedo, 2 colunas de 5: as 10 linhas numa coluna só davam 18 px de altura.
      this.at = { top: 118, list: 44, cols: 2, cellW: 265, rowH: 78, helpY: 588 };
    } else this.at = { top: 122, list: 40, cols: 1, cellW: 540, rowH: 38, helpY: 570 };
    this.help = noTr(
      this.add
        .text(W / 2, this.at.helpY, '', { fontFamily: BODY_FONT, fontSize: helpPx, color: '#fff7dc', align: 'center', wordWrap: { width: P || touch ? 1130 : 1000 } })
        .setOrigin(0.5),
    );
    this.helpName = noTr(this.add.text(0, 0, '', { fontFamily: BODY_FONT, fontSize: helpPx }).setOrigin(0, 0));
    // Linha de teclas acima da etiqueta ENTER do LUTAR (botão em escala 1: a etiqueta sobe até y 615).
    this.keysHint = noTr(
      this.add
        .text(W / 2, P ? rowsTop - 20 : 602, '', { fontFamily: BODY_FONT, fontSize: fpx(P ? 22 : 14), color: '#bfd0e0', align: 'center', wordWrap: { width: P ? 1100 : 1200 } })
        .setOrigin(0.5),
    );
    this.refreshKeys();
    const kb = this.input.keyboard!;
    kb.on('keydown-W', () => this.move(0, -1));
    kb.on('keydown-S', () => this.move(0, 1));
    kb.on('keydown-E', () => this.toggle(0, this.cursor[0]));
    kb.on('keydown-UP', () => this.move(1, -1));
    kb.on('keydown-DOWN', () => this.move(1, 1));
    kb.on('keydown-PERIOD', () => this.toggle(1, this.cursor[1]));
    kb.on('keydown-T', () => this.toggleTest());
    kb.on('keydown-D', () => this.cycleCpu());
    kb.on('keydown-ENTER', () => this.go());
    kb.on('keydown-LEFT', () => this.shiftLevel(-1));
    kb.on('keydown-RIGHT', () => this.shiftLevel(1));
    kb.on('keydown-ESC', () => this.back());
    this.redraw();
  }

  /** Botão da fase: o nome no meio e, nas pontas, o que a troca (setas, ou LB e RB no controle). */
  private stageButton(x: number, y: number, w: number, s: number): void {
    const inner = Math.round(w / s);
    const btn = pillButton(this, x, y, '', () => this.shiftLevel(this.input.activePointer.x < x ? -1 : 1), inner, 0xb8e6a0).setScale(s);
    const end = VIEW.portrait ? 40 : 28;
    this.stageEnds = [-1, 1].map((d) => noTr(this.add.text(d * (inner / 2 - end), 0, '', { fontFamily: FONT, fontSize: '26px', color: '#10223a' }).setOrigin(0.5)));
    this.stageRoom = { w: inner - end * 3, h: VIEW.portrait ? 62 : 56, px: Math.max(VIEW.portrait ? 26 : 22, Math.ceil(legible(20, TAG) / s)) };
    this.stageName = noTr(this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '23px', color: '#10223a', align: 'center', lineSpacing: -5 }).setOrigin(0.5));
    btn.add([...this.stageEnds, this.stageName]);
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
    this.stageEnds.forEach((t, k) => t.setText(m === 'pad' ? ['LB', 'RB'][k] : '◀▶'[k]).setFontSize(m === 'pad' ? 20 : 26));
    const text = m === 'kb' ? (this.cpuSeat() >= 0 ? KEYS_CPU : KEYS_KB) : m === 'pad' ? KEYS_PAD : '';
    this.keysHint?.setText(tr(text));
  }

  /**
   * Descrição embaixo da lista. O `name` que abre a frase sai na cor do jogador `pi`: é desenhado por
   * cima do mesmo pedaço do texto, já quebrado em linhas.
   */
  private say(text: string, name = '', pi = 0): void {
    const t = this.help.setScale(1).setText(text);
    // Duas linhas (3 em pé, onde sobra lugar); o que passar disso encolhe.
    const lineH = t.height / Math.max(1, t.getWrappedText().length);
    const s = fitInto(t, W, lineH * (VIEW.portrait ? 3.1 : 2.1));
    const first = t.getWrappedText()[0] ?? '';
    // Nome tão comprido que quebrou, ou tradução que não começa por ele: fica tudo creme.
    const on = !!name && first.startsWith(name);
    this.helpName.setVisible(on);
    if (!on) return;
    const line = t.context.measureText(first).width;
    this.helpName.setText(name).setColor(PLAYER_HEX[pi]).setScale(s).setPosition(t.x - (line * s) / 2, t.y - (t.height * s) / 2);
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
      this.say(trf('{0}: ainda bloqueado. Libere no modo história (ou ligue o MODO TESTE).', tr(o.name)), tr(o.name), pi);
      return;
    }
    if (set.has(o.id)) set.delete(o.id);
    else if (this.test || set.size < MAX) set.add(o.id);
    else {
      sfx('hit');
      this.redraw();
      this.say(trf('Máximo de {0} poderes por jogador (no MODO TESTE não há limite).', MAX));
      return;
    }
    sfx('pick');
    this.redraw();
  }

  private redraw(): void {
    this.cols.forEach((c) => c.destroy());
    this.cols = [];
    const P = VIEW.portrait;
    const { top, list, cols, cellW, rowH, helpY } = this.at;
    const touch = wantsTouchControls();
    const small = P ? 23 : 17;
    const w = cols * cellW;
    const rows = Math.ceil(OPTS.length / cols);
    this.help.setY(helpY);
    for (let pi = 0; pi < 2; pi++) {
      const items: Phaser.GameObjects.GameObject[] = [];
      const x0 = P ? (pi === 0 ? 30 : W / 2 + 10) : pi === 0 ? 70 : W / 2 + 30;
      // VIS-09: o nome padrão traduzido ("JOGADOR 1"), e a CPU com o nível dela (toque ou D troca, V8).
      const cpu = this.cpuSeat() === pi;
      const who = cpu ? `${tr('CPU')} ◀ ${tr(CPU_SKILL_NAME[cpuSkill()])} ▶` : tr(defaultName(pi)).toUpperCase();
      const head = noTr(this.add.text(w / 2, 0, `${who}  ·  ${this.picks[pi].size}${this.test ? '' : '/' + MAX}`, { fontFamily: FONT, fontSize: fpx(P ? 32 : 24, TAG), color: PLAYER_HEX[pi], stroke: '#10223a', strokeThickness: 7 }).setOrigin(0.5, 0));
      boxTr(head, w - 10);
      items.push(head);
      if (cpu) {
        const tap = legible(40, touch ? 40 : 0);
        items.push(this.add.zone(w / 2, head.height / 2, Math.max(240, head.width), touch ? tap : head.height).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.cycleCpu()));
      }
      OPTS.forEach((o, k) => {
        const cx = Math.floor(k / rows) * cellW;
        const cw = cellW - (cols > 1 ? 8 : 0);
        const y = list + (k % rows) * rowH;
        const mid = y + (rowH - 8) / 2;
        const on = this.picks[pi].has(o.id);
        const avail = this.available(o);
        const sel = this.cursor[pi] === k;
        const g = this.add.graphics();
        g.fillStyle(0x10223a, 1).fillRoundedRect(cx - 3, y - 3, cw + 6, rowH - 2, 10);
        g.fillStyle(on ? 0xc89858 : avail ? 0x2a4a6a : 0x1a2636, 1).fillRoundedRect(cx, y, cw, rowH - 8, 8);
        if (sel) g.lineStyle(4, PLAYER_TINT[pi], 1).strokeRoundedRect(cx - 3, y - 3, cw + 6, rowH - 2, 10);
        items.push(g);
        const ic = this.add.image(cx + (P ? 40 : 26), mid, o.icon, 0);
        // Os desenhos das ferramentas têm muita margem: aumenta para encher a linha.
        const boost = o.icon.startsWith('tool_') ? 2.4 : o.icon === 'skull_avatar' ? 1.5 : o.icon === 'cloud_05' ? 1.6 : 1;
        const box = Math.min(rowH - 12, 30);
        ic.setScale(Math.min(box / ic.width, box / ic.height) * boost * (P ? 1.6 : 1));
        if (o.icon === 'guard_arc') ic.setTint(0x6fb8ff);
        if (!avail) ic.setTintFill(0x3a4a5a);
        items.push(ic);
        const tx = P ? 84 : cols > 1 ? 50 : 56;
        const one = !P && cols === 1;
        const nameW = cw - tx - (P ? 60 : avail ? 12 : 34);
        const name = this.add
          .text(cx + tx, mid, avail || !one ? o.name : `${o.name}  🔒`, { fontFamily: FONT, fontSize: fpx(small, TAG), color: on ? '#3a2412' : avail ? '#fff7dc' : '#6a7888', ...(one ? {} : { wordWrap: { width: nameW } }) })
          .setOrigin(0, 0.5);
        if (one) boxTr(name, cw - tx - 44);
        else fitInto(name, nameW, rowH - 10);
        items.push(name);
        // Visto ou cadeado à direita; no toque deitado, o visto fica no canto e o nome usa a largura toda.
        const corner = cols > 1 && avail;
        const chk = this.add.text(cx + cw - (cols > 1 ? 4 : 14), corner ? y + 2 : mid, on ? '✔' : avail || one ? '' : '🔒', { fontFamily: FONT, fontSize: fpx(P ? 30 : 22, TAG), color: '#2e7d32' });
        items.push(chk.setOrigin(1, corner ? 0 : 0.5));
        const zone = this.add.zone(cx + cellW / 2 - (cols > 1 ? 4 : 0), mid, cellW, touch ? rowH : rowH - 4).setInteractive({ useHandCursor: true });
        zone.on('pointerdown', () => this.toggle(pi, k));
        items.push(zone);
      });
      this.cols.push(this.add.container(x0, top, items));
    }
    const pi = this.cpuSeat() === this.last ? 1 - this.last : this.last;
    const o = OPTS[this.cursor[pi]];
    if (touch && !this.picks.some((p) => p.size)) this.say(trf('Toque para marcar até {0}', MAX));
    else this.say(`${tr(o.name)}: ${tr(o.how)}`, tr(o.name), pi);
    const label = this.testBtn?.list.find((c) => c instanceof Phaser.GameObjects.Text) as Phaser.GameObjects.Text | undefined;
    label?.setText(this.test ? 'TESTE: SIM' : 'TESTE: NÃO');
  }

  private go(): void {
    sfx('select');
    // Contra o computador: se ninguém escolheu por ele, leva poderes sorteados entre os liberados.
    if (this.lastData.devices?.[1] === 'cpu' && !this.picks[1].size) {
      const ok = OPTS.filter((o) => this.test || o.unlocked()).sort(() => Math.random() - 0.5);
      ok.slice(0, MAX).forEach((o) => this.picks[1].add(o.id));
    }
    const loadouts = this.picks.map((s) => [...s]);
    this.scene.start('loading', { next: 'game', data: { mode: 'versus', devices: this.lastData.devices, level: this.level, loadouts } });
  }

  update(): void {
    this.refreshKeys();
    const pads = (this.input.gamepad?.gamepads ?? []).filter((p) => p && p.connected);
    pads.slice(0, 2).forEach((pad, pi) => {
      const ay = pad.axes[1]?.getValue() ?? 0;
      const b = (i: number) => !!pad.buttons[i]?.pressed;
      const st = { u: b(12) || ay < -0.5, d: b(13) || ay > 0.5, a: b(0), s: b(9), b: b(1), y: b(3), lb: b(4), rb: b(5) };
      const pv = this.prevPad[pi] ?? { u: true, d: true, a: true, s: true, b: true, y: true, lb: true, rb: true };
      if (st.u && !pv.u) this.move(pi, -1);
      if (st.d && !pv.d) this.move(pi, 1);
      if (st.a && !pv.a) this.toggle(pi, this.cursor[pi]);
      if (st.s && !pv.s) this.go();
      if (st.y && !pv.y) this.toggleTest();
      if (st.lb && !pv.lb) this.shiftLevel(-1);
      if (st.rb && !pv.rb) this.shiftLevel(1);
      if (st.b && !pv.b) {
        this.back();
        return;
      }
      this.prevPad[pi] = st;
    });
  }
}
