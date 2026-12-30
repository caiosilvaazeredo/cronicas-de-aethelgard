import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, W, wantsTouchControls } from '../config';
import { DEFAULTS, resetSettings, setSetting, settings, sfx, type Settings } from '../game/settings';
import { backdrop } from '../ui/backdrop';
import { pillButton } from '../ui/devices';
import { compact, cssScale, fpx, legible, tapSize } from '../ui/fit';
import { hintFor } from '../ui/hint';
import { hotkey, PAD } from '../ui/hotkey';
import { boxTr, noTr, tr } from '../i18n';
import { applyResolution, isDesktop } from '../game/platform';
import { isComputer, updateHiRes } from '../ui/hires';

const INK = 0x1d1a2b;
/** Em pé: largura da aba (três por linha). */
const TAB_W = 404;

type Row =
  | { key: keyof Settings; label: string; help: string; kind: 'slider'; min: number; max: number; fmt?: (v: number) => string }
  | { key: keyof Settings; label: string; help: string; kind: 'toggle'; pc?: boolean }
  | { key: keyof Settings; label: string; help: string; kind: 'choice'; options: string[]; desktop?: boolean }
  | { key: 'fullscreen'; label: string; help: string; kind: 'fullscreen' };

const TABS: Array<{ name: string; rows: Row[] }> = [
  {
    name: 'JOGO',
    rows: [
      { key: 'textSpeed', label: 'Velocidade do texto', help: 'Quão rápido as falas da história aparecem.', kind: 'choice', options: ['LENTO', 'NORMAL', 'RÁPIDO', 'INSTANTÂNEO'] },
      { key: 'quips', label: 'Comentários da caveira', help: 'Balão sarcástico a cada forma nova.', kind: 'toggle' },
      { key: 'timeTrial', label: 'Contra-relógio', help: 'Cronômetro e fantasma do recorde.', kind: 'toggle' },
      { key: 'shake', label: 'Tremor da tela', help: 'Força do tremor em golpes e explosões.', kind: 'slider', min: 0, max: 10, fmt: (v) => `${v * 10}%` },
    ],
  },
  {
    name: 'TELA',
    rows: [
      { key: 'fullscreen', label: 'Tela cheia', help: 'Liga ou desliga a tela cheia.', kind: 'fullscreen' },
      { key: 'resolution', label: 'Resolução da janela', help: 'Tamanho da janela do jogo no computador (fora da tela cheia).', kind: 'choice', options: ['ATUAL', '1280 × 720', '1600 × 900', '1920 × 1080', '2560 × 1440'], desktop: true },
      { key: 'hires', label: 'Alta resolução', help: 'Desenha o jogo na resolução do monitor: textos e bordas nítidos. Desligue se ficar lento.', kind: 'toggle', pc: true },
      { key: 'brightness', label: 'Brilho', help: 'Clareia ou escurece a imagem do jogo.', kind: 'slider', min: 5, max: 15, fmt: (v) => `${v * 10}%` },
    ],
  },
  {
    name: 'ÁUDIO',
    rows: [
      { key: 'master', label: 'Volume geral', help: 'Volume de todos os sons.', kind: 'slider', min: 0, max: 10 },
      { key: 'sfx', label: 'Efeitos sonoros', help: 'Pulos, golpes, portas, explosões (sons 8-bit).', kind: 'slider', min: 0, max: 10 },
      { key: 'music', label: 'Música', help: 'Trilha 8-bit: um tema para cada área, chefes e memórias.', kind: 'slider', min: 0, max: 10 },
    ],
  },
  {
    name: 'CONTROLES',
    rows: [
      { key: 'doubleTapSprint', label: 'Correr com toque duplo', help: 'Tocar 2× na direção e segurar para correr.', kind: 'toggle' },
      { key: 'touchSize', label: 'Botões: tamanho', help: 'Tamanho dos botões na tela do celular.', kind: 'choice', options: ['PEQUENO', 'MÉDIO', 'GRANDE'] },
      { key: 'touchOpacity', label: 'Botões: opacidade', help: 'Quanto os botões de toque aparecem.', kind: 'slider', min: 2, max: 10, fmt: (v) => `${v * 10}%` },
      { key: 'vibrate', label: 'Vibração', help: 'Vibra ao acertar, levar dano e pegar itens.', kind: 'toggle' },
    ],
  },
  {
    name: 'ACESSIBILIDADE',
    rows: [
      { key: 'colorblind', label: 'Cores para daltonismo', help: 'Jogador 2 em laranja em vez de vermelho.', kind: 'toggle' },
      { key: 'flashes', label: 'Clarões na tela', help: 'Desligue para evitar flashes (relâmpagos, explosões).', kind: 'toggle' },
      { key: 'motionFx', label: 'Efeitos de movimento', help: 'Esticar e achatar ao pular e o rastro na corrida.', kind: 'toggle' },
      { key: 'simpleTransition', label: 'Transição simples', help: 'Troca de tela só escurecendo.', kind: 'toggle' },
    ],
  },
  {
    // Ajudas (no máximo 4 linhas: em pé, mais que isso cobriria o "TROCAR BOTÕES").
    name: 'AJUDA',
    rows: [
      { key: 'textSize', label: 'Tamanho do texto', help: 'Falas, placas e lembranças maiores.', kind: 'choice', options: ['100%', '125%', '150%'] },
      { key: 'autoFire', label: 'Tiro automático (voo)', help: 'Nas fases de voo, atira sem segurar ATACAR.', kind: 'toggle' },
    ],
  },
];

// Opções só da versão de computador (resolução da janela) somem no navegador e no celular.
for (const t of TABS) t.rows = t.rows.filter((r) => !('desktop' in r && r.desktop) || isDesktop());
// Alta resolução: só no computador (no celular pesaria e não aparece).
for (const t of TABS) t.rows = t.rows.filter((r) => !('pc' in r && r.pc) || isComputer());

/**
 * Configurações: abas na lateral (Jogo, Tela, Áudio, Controles, Acessibilidade, Ajuda) e, à direita,
 * cada opção com sua explicação e controle (− / +, DESLIGADO/LIGADO ou ◀ ▶). Salva sozinho.
 * Abre pelo menu inicial e pela pausa.
 */
export class SettingsScene extends Phaser.Scene {
  private tab = 0;
  private row = 0;
  private from: 'menu' | 'title' | 'pause' = 'menu';
  private panel?: Phaser.GameObjects.Container;
  private tabs: Phaser.GameObjects.Container[] = [];
  private prevPad = { u: true, d: true, l: true, r: true, a: true, b: true, lb: true, rb: true };
  lastData: { from?: 'menu' | 'title' | 'pause' } = {};
  /** Em pé: onde o painel começa e termina (entre as abas e os botões de baixo). */
  private room = { top: 0, bottom: 0 };
  private tabH = 56;

  constructor() {
    super('settings');
  }

  keep(): object {
    return { row: this.row };
  }

  init(data: { from?: 'menu' | 'title' | 'pause'; row?: number }): void {
    this.lastData = { from: data.from };
    this.from = data.from ?? 'menu';
    this.row = data.row ?? 0;
    this.tabs = [];
    this.prevPad = { u: true, d: true, l: true, r: true, a: true, b: true, lb: true, rb: true };
  }

  create(): void {
    const free = backdrop(this, 'CONFIGURAÇÕES');
    const P = VIEW.portrait;
    const HH = this.scale.height;
    this.tabH = tapSize(P ? 116 : 56);
    const tabStep = P ? this.tabH + 24 : Math.max(72, this.tabH + 7);
    const tabY = P ? free.top + this.tabH / 2 : 110 + (tabStep + 8) / 2;
    // Abas.
    TABS.forEach((t, i) => {
      // Em pé: três por linha, cada linha centralizada.
      const perRow = 3;
      const line = Math.floor(i / perRow);
      const inLine = Math.min(perRow, TABS.length - line * perRow);
      const x = P ? W / 2 + ((i % perRow) - (inLine - 1) / 2) * 418 : 170;
      const y = P ? tabY + line * tabStep : tabY + i * tabStep;
      const c = this.add.container(x, y);
      const g = this.add.graphics();
      // Já traduzido (sem o encaixe automático na largura da palavra original, que encolhia "ANZEIGE").
      const txt = noTr(this.add.text(0, 0, '', { fontFamily: FONT, fontSize: P ? fpx(42) : '22px', color: '#fff7dc' }).setOrigin(0.5)).setText(tr(t.name));
      boxTr(txt, P ? TAB_W - 6 : 222);
      c.add([g, txt]);
      c.setSize(P ? TAB_W : 250, this.tabH).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.setTab(i));
      this.tabs.push(c);
    });
    // Botões de baixo. Em pé: duas linhas se há altura; em tela baixa, uma só, para sobrar painel.
    const remap = () => this.scene.start('remap', { from: this.from });
    const reset = () => this.reset();
    const back = () => this.back();
    const k = cssScale();
    const tall = P && HH >= 2400;
    // Tela muito estreita: "PADRÃO" no lugar de "RESTAURAR PADRÃO", com a letra grande.
    const tiny = P && !tall && k < 0.4;
    // [x, y, largura, escala] de cada um: restaurar, trocar botões, voltar.
    const by = HH - 110;
    const spots = !P
      ? [[400, 668, compact() ? 330 : 300, 0.85], [740, 668, compact() ? 330 : 300, 0.85], [W - 170, 668, 230, 1]]
      : tall
        ? [[330, by, 300, 1.7], [W / 2, by - Math.max(150, 50 / k), 330, 1.7], [960, by, 230, 1.7]]
        : tiny
          ? [[177, by, 150, 2], [625, by, 270, 2], [1088, by, 165, 2]]
          : [[240, by, 300, 1.2], [650, by, 300, 1.2], [1032, by, 230, 1.2]];
    const pill = (n: number, label: string, act: () => void, color: number) => pillButton(this, spots[n][0], spots[n][1], label, act, spots[n][2], color).setScale(spots[n][3]);
    hotkey(this, pill(0, tiny ? 'PADRÃO' : 'RESTAURAR PADRÃO', reset, 0xe7eef2), 'R', PAD.Y, reset);
    hotkey(this, pill(2, '◀  VOLTAR', back, 0xffe066), 'ESC', PAD.B);
    // Trocar botões (teclado e controle): tela própria.
    hotkey(this, pill(1, 'TROCAR BOTÕES', remap, 0x9fe8ff), 'T', PAD.X, remap);
    const half = Math.max(34 * spots[1][3], wantsTouchControls() ? 20 / k : 0);
    this.room = { top: tabY + tabStep * (Math.ceil(TABS.length / 3) - 1) + this.tabH / 2 + 24, bottom: spots[1][1] - half - 24 };
    // Só quem tem teclado ou controle vê a dica, e só a do seu aparelho.
    if (!P)
      hintFor(boxTr(this.add.text(820, 612, '', { fontFamily: BODY_FONT, fontSize: fpx(15), color: '#fff7dc' }).setOrigin(0.5), 860), {
        kb: '▲ ▼ opção  ·  ◀ ▶ ajustar  ·  Q / E aba  ·  R padrão  ·  Esc voltar',
        pad: '▲ ▼ opção  ·  ◀ ▶ ajustar  ·  LB / RB aba  ·  Y padrão  ·  B voltar',
        touch: '',
      });

    const kb = this.input.keyboard!;
    kb.on('keydown-UP', () => this.moveRow(-1));
    kb.on('keydown-W', () => this.moveRow(-1));
    kb.on('keydown-DOWN', () => this.moveRow(1));
    kb.on('keydown-S', () => this.moveRow(1));
    kb.on('keydown-LEFT', () => this.adjust(-1));
    kb.on('keydown-A', () => this.adjust(-1));
    kb.on('keydown-RIGHT', () => this.adjust(1));
    kb.on('keydown-D', () => this.adjust(1));
    kb.on('keydown-ENTER', () => this.adjust(1));
    kb.on('keydown-Q', () => this.setTab(this.tab - 1));
    kb.on('keydown-E', () => this.setTab(this.tab + 1));
    kb.on('keydown-TAB', () => this.setTab(this.tab + 1));
    kb.on('keydown-ESC', () => this.back());
    this.setTab(this.tab);
  }

  update(): void {
    const pad = this.input.gamepad?.gamepads.find((p) => p && p.connected);
    if (!pad) return;
    const b = (i: number) => !!pad.buttons[i]?.pressed;
    const ax = pad.axes[0]?.getValue() ?? 0;
    const ay = pad.axes[1]?.getValue() ?? 0;
    const st = { u: b(12) || ay < -0.5, d: b(13) || ay > 0.5, l: b(14) || ax < -0.5, r: b(15) || ax > 0.5, a: b(0), b: b(1) || b(9), lb: b(4), rb: b(5) };
    const p = this.prevPad;
    if (st.u && !p.u) this.moveRow(-1);
    if (st.d && !p.d) this.moveRow(1);
    if (st.l && !p.l) this.adjust(-1);
    if (st.r && !p.r) this.adjust(1);
    if (st.a && !p.a) this.adjust(1);
    if (st.lb && !p.lb) this.setTab(this.tab - 1);
    if (st.rb && !p.rb) this.setTab(this.tab + 1);
    if (st.b && !p.b) this.back();
    this.prevPad = st;
  }

  private setTab(i: number): void {
    this.tab = Phaser.Math.Wrap(i, 0, TABS.length);
    this.row = Math.min(this.row, TABS[this.tab].rows.length - 1);
    const P = VIEW.portrait;
    this.tabs.forEach((c, k) => {
      const g = c.list[0] as Phaser.GameObjects.Graphics;
      const t = c.list[1] as Phaser.GameObjects.Text;
      const on = k === this.tab;
      const w = P ? TAB_W : 250;
      const h = this.tabH;
      g.clear();
      g.fillStyle(INK, 1).fillRoundedRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 18);
      g.fillStyle(on ? 0xffe066 : 0x10223a, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 14);
      t.setColor(on ? '#10223a' : '#fff7dc');
    });
    sfx('select');
    this.drawPanel();
  }

  private moveRow(d: number): void {
    const n = TABS[this.tab].rows.length;
    this.row = Phaser.Math.Wrap(this.row + d, 0, n);
    sfx('select');
    this.drawPanel();
  }

  private value(r: Row): number | boolean {
    if (r.kind === 'fullscreen') return this.scale.isFullscreen;
    return settings()[r.key] as number | boolean;
  }

  private adjust(d: number, row = this.row): void {
    const r = TABS[this.tab].rows[row];
    if (!r) return;
    if (r.kind === 'fullscreen') {
      if (this.scale.isFullscreen) this.scale.stopFullscreen();
      else this.scale.startFullscreen();
      this.time.delayedCall(250, () => this.drawPanel());
    } else if (r.kind === 'toggle') {
      setSetting(r.key, !settings()[r.key] as never);
      if (r.key === 'hires') updateHiRes();
    }
    else if (r.kind === 'slider') setSetting(r.key, Phaser.Math.Clamp((settings()[r.key] as number) + d, r.min, r.max) as never);
    else {
      setSetting(r.key, Phaser.Math.Wrap((settings()[r.key] as number) + d, 0, r.options.length) as never);
      if (r.key === 'resolution') applyResolution(settings().resolution);
    }
    this.row = row;
    sfx('select');
    this.drawPanel();
  }

  private drawPanel(): void {
    this.panel?.destroy();
    const P = VIEW.portrait;
    const small = compact() || (!P && wantsTouchControls());
    const px = P ? 50 : 330;
    const pw = P ? W - 100 : W - 380;
    const tab = TABS[this.tab];
    // Em pé: as linhas crescem para ocupar a altura livre, e tudo dentro delas cresce junto (k).
    const free = this.room.bottom - this.room.top - 30;
    // Deitado: até 3 opções com folga; com 4, as linhas encolhem para caber acima dos botões.
    const rowH = P ? Math.min(460, free / tab.rows.length) : Math.min(150, 440 / tab.rows.length);
    // Em pé e estreito: a letra do rótulo cede lugar ao controle do tamanho do dedo.
    const slim = P && rowH < 8 + 80 / cssScale();
    // Sobrou espaço (abas com poucas opções): o painel fica no meio do vão.
    const top = P ? this.room.top + Math.max(0, (free - tab.rows.length * rowH) / 2) : 110;
    const k = P ? Phaser.Math.Clamp(rowH / 250, 0.8, 1.6) : 1;
    const fs = (n: number) => fpx(Math.round(n * k), 11);
    const items: Phaser.GameObjects.GameObject[] = [];
    const bg = this.add.graphics();
    bg.fillStyle(INK, 0.92).fillRoundedRect(0, 0, pw, tab.rows.length * rowH + 30, 20);
    bg.lineStyle(3, 0xfff7dc, 0.7).strokeRoundedRect(0, 0, pw, tab.rows.length * rowH + 30, 20);
    items.push(bg);
    tab.rows.forEach((r, i) => {
      const y = 20 + i * rowH;
      const on = i === this.row;
      if (on) {
        const hl = this.add.graphics();
        hl.fillStyle(0x2a5bb8, 0.55).fillRoundedRect(10, y, pw - 20, rowH - 10, 14);
        items.push(hl);
      }
      const hit = this.add.zone(pw / 2, y + rowH / 2, pw - 20, rowH - 10).setInteractive().on('pointerdown', () => {
        this.row = i;
        this.drawPanel();
      });
      items.push(hit);
      // Deitado com 4 opções ou mais: linhas compactas (título, dica numa linha e o controle embaixo).
      const tight = !P && rowH < 140;
      // Deitado pequeno: rótulo e ajuda à esquerda, controle à direita.
      const leftW = small ? 480 : pw - 60;
      const v = this.value(r);
      const shown = r.kind === 'slider' ? (r.fmt ? r.fmt(v as number) : String(v)) : '';
      const label = this.add.text(30, y + (small || slim ? 6 : tight ? 8 : P ? 10 : 14), r.label, {
        fontFamily: FONT,
        fontSize: P ? `${Math.min(slim ? 48 : 56, legible(Math.round(40 * k)))}px` : small ? '24px' : tight ? '21px' : '24px',
        color: on ? '#ffe066' : '#fff7dc',
      });
      // Em pé, o valor do controle deslizante fica na linha do rótulo.
      boxTr(label, leftW - (P && shown ? 220 : 0));
      items.push(label);
      const help = this.add.text(30, small || P ? label.y + label.height + (small || slim ? 0 : 4) : y + (tight ? 36 : 44 * (rowH / 150)), r.help, {
        fontFamily: BODY_FONT,
        fontSize: P ? `${legible(Math.min(44, Math.round(28 * k)))}px` : tight || small ? fpx(14) : fpx(16),
        color: '#bfd0e0',
        // Uma letra a menos no limite: em japonês e chinês a pontuação passa da largura.
        wordWrap: { width: leftW - 24 },
      });
      items.push(help);
      const cy = P ? (help.y + help.height + y + rowH - 10) / 2 : y + (small ? (rowH - 10) / 2 : tight ? rowH - 32 : 104 * (rowH / 150));
      if (small) return void this.sideControl(items, r, i, pw - 200, cy);
      if (r.kind === 'toggle' || r.kind === 'fullscreen') {
        // DESLIGADO | LIGADO
        const ww = P ? 250 * k : 140;
        const bh = P ? Math.max(56 * k, tapSize(56, 38)) : 44;
        for (const [k, lab] of [[0, 'DESLIGADO'], [1, 'LIGADO']] as const) {
          const sel = (k === 1) === !!v;
          const x = pw / 2 - ww + k * ww;
          const g = this.add.graphics();
          g.fillStyle(sel ? (k ? 0x58b947 : 0x8a95a3) : 0x10223a, 1).fillRoundedRect(x, cy - bh / 2, ww - 6, bh, 10);
          items.push(g);
          items.push(boxTr(this.add.text(x + (ww - 6) / 2, cy, lab, { fontFamily: FONT, fontSize: P ? fs(28) : '17px', color: sel ? '#10223a' : '#8a95a3' }).setOrigin(0.5), ww - 20));
          items.push(
            this.add.zone(x + (ww - 6) / 2, cy, ww - 6, bh).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
              if ((k === 1) !== !!this.value(r)) this.adjust(0, i);
            }),
          );
        }
      } else if (r.kind === 'slider') {
        // − ●●●○○○ +
        const steps = r.max - r.min;
        const round = P ? Math.max(38 * k, tapSize(56, 38) / 2) : 22;
        const edge = P ? round + 24 : 55;
        const x0 = P ? edge + round + 36 * k : 110;
        const x1 = pw - x0;
        const dot = P ? k * 1.3 : 1;
        const g = this.add.graphics();
        g.fillStyle(0xfff7dc, 0.35).fillRect(x0, cy - 2, x1 - x0, 4);
        for (let k = 0; k <= steps; k++) {
          const x = x0 + ((x1 - x0) * k) / steps;
          const filled = k <= (v as number) - r.min;
          g.fillStyle(INK, 1).fillCircle(x, cy, 10 * dot);
          g.fillStyle(filled ? 0xffe066 : 0x5f6872, 1).fillCircle(x, cy, 7 * dot);
        }
        const kx = x0 + ((x1 - x0) * ((v as number) - r.min)) / steps;
        g.fillStyle(INK, 1).fillCircle(kx, cy, 17 * dot);
        g.fillStyle(0xfff7dc, 1).fillCircle(kx, cy, 13 * dot);
        items.push(g);
        items.push(
          P
            ? this.add.text(pw - 30, label.y + label.height / 2, shown, { fontFamily: FONT, fontSize: label.style.fontSize, color: '#ffe066' }).setOrigin(1, 0.5)
            : this.add.text(kx, cy + (tight ? 17 : 24), shown, { fontFamily: FONT, fontSize: '18px', color: '#ffe066' }).setOrigin(0.5, 0),
        );
        for (const [dx, lab] of [[-1, '−'], [1, '+']] as const) {
          const bx = dx < 0 ? edge : pw - edge;
          const b = this.add.circle(bx, cy, round, 0xffe066).setStrokeStyle(4, INK).setInteractive({ useHandCursor: true });
          b.on('pointerdown', () => this.adjust(dx, i));
          items.push(b);
          items.push(this.add.text(bx, cy, lab, { fontFamily: FONT, fontSize: P ? fs(44) : '26px', color: '#10223a' }).setOrigin(0.5));
        }
      } else {
        // ◀ VALOR ▶
        const reach = P ? Math.min(330 * k, pw / 2 - 90) : 170;
        items.push(boxTr(this.add.text(pw / 2, cy, r.options[v as number] ?? '', { fontFamily: FONT, fontSize: P ? fs(38) : '22px', color: '#ffe066' }).setOrigin(0.5), reach * 2 - 110));
        for (const dx of [-1, 1]) items.push(...this.arrow(pw / 2 + dx * reach, cy, dx, P ? fs(48) : '28px', i));
      }
    });
    this.panel = this.add.container(px, top, items);
  }

  /** ◀ ou ▶ com área do tamanho do dedo. */
  private arrow(x: number, y: number, dx: number, size: string, row: number): Phaser.GameObjects.GameObject[] {
    const t = this.add.text(x, y, dx < 0 ? '◀' : '▶', { fontFamily: FONT, fontSize: size, color: '#fff7dc' }).setOrigin(0.5);
    const side = Math.max(tapSize(56), t.width + 24);
    return [t, this.add.zone(x, y, side, tapSize(56)).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.adjust(dx, row))];
  }

  /** Deitado pequeno: o controle da linha à direita, 360 x 77, com centro em (cx, cy). */
  private sideControl(items: Phaser.GameObjects.GameObject[], r: Row, row: number, cx: number, cy: number): void {
    const w = 360;
    const h = 77;
    const v = this.value(r);
    const box = (x: number, bw: number, fill: number, act: () => void) => {
      const g = this.add.graphics();
      g.fillStyle(fill, 1).fillRoundedRect(x - bw / 2, cy - h / 2, bw, h, 12);
      items.push(g, this.add.zone(x, cy, bw, h).setInteractive({ useHandCursor: true }).on('pointerdown', act));
    };
    const word = (x: number, bw: number, s: string, color: string, size = 24) =>
      items.push(boxTr(this.add.text(x, cy, s, { fontFamily: FONT, fontSize: `${size}px`, color }).setOrigin(0.5), bw - 16));
    if (r.kind === 'toggle' || r.kind === 'fullscreen') {
      for (const [side, lab] of [[0, 'DESLIGADO'], [1, 'LIGADO']] as const) {
        const sel = (side === 1) === !!v;
        const x = cx + (side - 0.5) * (w / 2 + 3);
        box(x, w / 2 - 3, sel ? (side ? 0x58b947 : 0x8a95a3) : 0x10223a, () => {
          if ((side === 1) !== !!this.value(r)) this.adjust(0, row);
        });
        word(x, w / 2 - 3, lab, sel ? '#10223a' : '#aab4c0');
      }
      return;
    }
    const slider = r.kind === 'slider';
    word(cx, w - h * 2, slider ? (r.fmt ? r.fmt(v as number) : String(v)) : (r.options[v as number] ?? ''), '#ffe066', 26);
    for (const dx of [-1, 1]) {
      const x = cx + dx * (w / 2 - h / 2);
      box(x, h, slider ? 0xffe066 : 0x10223a, () => this.adjust(dx, row));
      word(x, h, slider ? (dx < 0 ? '−' : '+') : dx < 0 ? '◀' : '▶', slider ? '#10223a' : '#fff7dc', 34);
    }
  }

  private reset(): void {
    resetSettings();
    void DEFAULTS;
    this.drawPanel();
  }

  private back(): void {
    sfx('select');
    if (this.from === 'pause') {
      this.scene.stop();
      this.scene.resume('ui');
    } else this.scene.start('menu', { stage: this.from === 'title' ? 'title' : 'modes' });
  }
}
