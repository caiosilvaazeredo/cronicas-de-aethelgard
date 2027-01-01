import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, W, wantsTouchControls } from '../config';
import { DEFAULTS, resetSettings, setSettings, settings, sfx, type Settings } from '../game/settings';
import { backdrop } from '../ui/backdrop';
import { pillButton } from '../ui/devices';
import { compact, cssScale, fpx, legible, tapSize } from '../ui/fit';
import { hintFor } from '../ui/hint';
import { hotkey, PAD } from '../ui/hotkey';
import { boxTr, noTr, tr, trf } from '../i18n';
import { isDesktop, windowState } from '../game/platform';
import { applyWindow, endTrial, needsRelaunch, relaunch, screenTrial, tryScreen } from '../game/screenmode';
import { isComputer } from '../ui/hires';
import { AUTO, auto, CUSTOM, GFX_KEYS, gfx, presetOf, PRESET_NAMES, presetValues } from '../game/quality';
import { openBounty } from './BountyScene';
import { gfxPreview, PREVIEW_H, PREVIEW_W, textPreview } from '../ui/gfxpreview';

const INK = 0x1d1a2b;
type From = 'menu' | 'title' | 'pause';

interface Row {
  label: string;
  /** O que muda, para quem nunca ouviu o nome. */
  help: string | (() => string);
  kind: 'toggle' | 'slider' | 'choice' | 'fullscreen' | 'preset' | 'action';
  key?: keyof Settings;
  min?: number;
  max?: number;
  fmt?: (v: number) => string;
  options?: string[] | (() => string[]);
  /** Peso no aparelho com a opção no máximo (medido: docs/configuracoes/GRAFICOS.md). Sem ele, a opção não pesa. */
  load?: 1 | 2 | 3;
  /** Aparece só quando isto vale. */
  when?: (from: From) => boolean;
  /** Motivo de estar sem efeito agora (a linha fica apagada e a ajuda diz por quê). */
  idle?: () => string | undefined;
  preview?: 'gfx' | 'text';
  /** Ação: texto do botão e o que faz. */
  go?: string;
  act?: (s: SettingsScene) => void;
}

const pct = (v: number) => `${v * 10}%`;
const vol = { kind: 'slider' as const, min: 0, max: 10, fmt: pct };
const windowed = () => (settings().windowMode === 0 ? undefined : 'Só vale no modo JANELA.');
const preset = () => presetOf(settings(), isComputer());
const PRESET_HELP = [
  'Para aparelhos fracos: imagem menor e sem enfeites. As regras e os avisos da fase ficam iguais.',
  'Metade dos enfeites e imagem no tamanho básico. Boa para celular simples e notebook antigo.',
  'O jogo como foi desenhado. A escolha de sempre.',
  'Mais faíscas, sombra nos personagens e imagem desenhada maior e suavizada. Pede uma boa placa de vídeo.',
  'Você mexeu em alguma opção abaixo. Escolha uma predefinição para voltar.',
  'Mede o jogo durante a fase e troca de degrau sozinha para manter 60 quadros por segundo.',
];

const TABS: Array<{ name: string; rows: Row[] }> = [
  {
    name: 'GRÁFICOS',
    rows: [
      { label: 'Predefinição', help: () => PRESET_HELP[preset()], kind: 'preset', preview: 'gfx' },
      { key: 'renderScale', label: 'Escala de renderização', help: 'Tamanho em que a imagem é desenhada. Menos é mais leve e menos nítido; 150% deixa as bordas mais lisas com a suavização ligada.', kind: 'choice', options: ['50%', '75%', '100%', '150%'], load: 3, preview: 'gfx' },
      { key: 'hires', label: 'Alta resolução', help: 'Desenha o jogo na resolução do monitor: textos e bordas nítidos. Desligue se ficar lento.', kind: 'toggle', when: () => isComputer(), load: 3, preview: 'gfx' },
      { key: 'particles', label: 'Partículas', help: 'Faíscas, fumaça e poeira dos golpes e pulos. As que avisam algo, como o vento, não mudam.', kind: 'choice', options: ['POUCAS', 'METADE', 'TODAS', 'EXTRA'], load: 1, preview: 'gfx' },
      { key: 'shadows', label: 'Sombras', help: 'Sombra no chão das casas e, em COMPLETAS, dos personagens. A sombra que avisa perigo aparece sempre.', kind: 'choice', options: ['DESLIGADAS', 'CENÁRIO', 'COMPLETAS'], load: 1, preview: 'gfx' },
      { key: 'layers', label: 'Camadas do fundo', help: 'Nuvens, colinas, casas e árvores ao longe.', kind: 'choice', options: ['SÓ O CÉU', 'METADE', 'TODAS'], load: 1, preview: 'gfx' },
      { key: 'weather', label: 'Clima e névoa', help: 'Folhas, cinzas, gotas e névoa no ar. A escuridão das fases escuras é regra e não muda.', kind: 'choice', options: ['DESLIGADO', 'LEVE', 'COMPLETO'], load: 1, preview: 'gfx' },
      { key: 'glow', label: 'Brilhos e luzes', help: 'Luz em volta de lampiões, itens e tiros.', kind: 'toggle', load: 1, preview: 'gfx' },
      { key: 'trails', label: 'Rastros', help: 'Imagem que fica para trás na corrida e riscos do golpe.', kind: 'toggle', load: 1, preview: 'gfx' },
      { key: 'decoAnim', label: 'Decoração animada', help: 'Árvores, moitas e espuma se mexendo. Desligada, ficam paradas.', kind: 'toggle', load: 1, preview: 'gfx' },
      { key: 'smooth', label: 'Suavização da imagem', help: 'Alisa a imagem ao caber na tela. Desligada, o pixel fica quadrado e seco.', kind: 'toggle', preview: 'gfx' },
      { key: 'textRes', label: 'Nitidez do texto', help: 'Resolução das letras. A máxima gasta mais memória de vídeo.', kind: 'choice', options: ['SIMPLES', 'NÍTIDA', 'MÁXIMA'], load: 1, preview: 'text' },
    ],
  },
  {
    name: 'TELA',
    rows: [
      { label: 'Tela cheia', help: 'Liga ou desliga a tela cheia.', kind: 'fullscreen', when: () => !isDesktop() },
      { key: 'windowMode', label: 'Modo de exibição', help: 'Janela, janela sem moldura do tamanho do monitor ou tela cheia. Sem borda só vale ao abrir o jogo de novo.', kind: 'choice', options: ['JANELA', 'SEM BORDA', 'TELA CHEIA'], when: () => !!windowState() },
      { key: 'monitor', label: 'Monitor', help: 'Em qual monitor o jogo aparece.', kind: 'choice', options: () => (windowState()?.monitors ?? []).map((m, i) => `${i + 1}: ${m.w} × ${m.h}`), when: () => (windowState()?.monitors.length ?? 0) > 1 },
      { key: 'resolution', label: 'Resolução da janela', help: 'Tamanho da janela do jogo no computador (fora da tela cheia).', kind: 'choice', options: ['ATUAL', '1280 × 720', '1600 × 900', '1920 × 1080', '2560 × 1440'], when: () => isDesktop(), idle: windowed },
      { key: 'vsync', label: 'Sincronia vertical', help: 'Espera o monitor para trocar de quadro: sem cortes na imagem. Desligada, responde um pouco antes, com mais gasto. Vale ao abrir o jogo de novo.', kind: 'toggle', when: () => !!windowState() },
      { label: 'Abrir o jogo de novo', help: 'Fecha e abre o jogo agora, com o modo e a sincronia escolhidos. O progresso já está salvo.', kind: 'action', go: 'REABRIR', act: () => relaunch(), when: (from) => from !== 'pause' && needsRelaunch() },
      { key: 'fpsCap', label: 'Limite de quadros', help: 'Quantas imagens por segundo são desenhadas. Menos gasta menos bateria. A velocidade e as regras do jogo não mudam.', kind: 'choice', options: ['SEM LIMITE', '30', '60', '120'] },
      { key: 'brightness', label: 'Brilho', help: 'Clareia ou escurece a imagem do jogo.', kind: 'slider', min: 5, max: 15, fmt: pct },
      { key: 'contrast', label: 'Contraste', help: 'Diferença entre o claro e o escuro.', kind: 'slider', min: 5, max: 15, fmt: pct },
      { key: 'saturation', label: 'Cor', help: 'Força das cores. Em 0%, preto e branco.', kind: 'slider', min: 0, max: 15, fmt: pct },
      { key: 'perf', label: 'Medidor de desempenho', help: 'Mostra no canto os quadros por segundo; em COMPLETO, também o tempo de cada quadro e o atraso da conexão no online.', kind: 'choice', options: ['DESLIGADO', 'QUADROS', 'COMPLETO'] },
    ],
  },
  {
    name: 'SOM',
    rows: [
      { key: 'master', label: 'Volume geral', help: 'Volume de todos os sons.', ...vol },
      { key: 'music', label: 'Música', help: 'Trilha 8-bit: um tema para cada área, chefes e memórias.', ...vol },
      { key: 'sfx', label: 'Efeitos sonoros', help: 'Pulos, golpes, portas, explosões (sons 8-bit).', ...vol },
      { key: 'sfxUi', label: 'Efeitos: menus e itens', help: 'Parte dos efeitos: botões, moedas e itens.', ...vol },
      { key: 'sfxHits', label: 'Efeitos: golpes', help: 'Parte dos efeitos: ataques, acertos, explosões e chefes.', ...vol },
      { key: 'sfxAmb', label: 'Efeitos: passos e portas', help: 'Parte dos efeitos: passos, pulos, portas e ossos.', ...vol },
      { key: 'bgSound', label: 'Som em segundo plano', help: 'Desligado, o jogo fica mudo quando você troca de janela ou de aba.', kind: 'toggle' },
    ],
  },
  {
    name: 'JOGO',
    rows: [
      { key: 'textSpeed', label: 'Velocidade do texto', help: 'Rapidez das falas e o tempo que os balões ficam.', kind: 'choice', options: ['LENTO', 'NORMAL', 'RÁPIDO', 'INSTANTÂNEO'], preview: 'text' },
      { key: 'quips', label: 'Comentários da caveira', help: 'Balão sarcástico a cada forma nova.', kind: 'toggle' },
      { key: 'timeTrial', label: 'Contra-relógio', help: 'Cronômetro e fantasma do recorde.', kind: 'toggle' },
      { key: 'shake', label: 'Tremor da tela', help: 'Força do tremor em golpes e explosões.', ...vol },
      { label: 'Idioma', help: 'Abre a lista de idiomas.', kind: 'action', go: 'TROCAR', act: (s) => s.scene.start('language'), when: (from) => from !== 'pause' },
      { label: 'Achei uma falha', help: 'Conte uma falha ao dev e veja o seu prêmio.', kind: 'action', go: 'ABRIR', act: (s) => void openBounty(s, 'over'), when: (from) => from !== 'pause' },
      { label: 'Restaurar tudo', help: 'Volta TODAS as categorias ao padrão, inclusive os botões trocados. Peça duas vezes para confirmar.', kind: 'action', go: 'RESTAURAR', act: (s) => s.resetAll() },
    ],
  },
  {
    name: 'CONTROLES',
    rows: [
      { key: 'doubleTapSprint', label: 'Correr com toque duplo', help: 'Tocar 2× na direção e segurar para correr.', kind: 'toggle' },
      { key: 'touchSize', label: 'Botões: tamanho', help: 'Tamanho dos botões na tela do celular.', kind: 'choice', options: ['PEQUENO', 'MÉDIO', 'GRANDE'] },
      { key: 'touchOpacity', label: 'Botões: opacidade', help: 'Quanto os botões de toque aparecem.', kind: 'slider', min: 2, max: 10, fmt: pct },
      { key: 'vibrate', label: 'Vibração', help: 'Vibra ao acertar, levar dano e pegar itens.', kind: 'toggle' },
      { label: 'Teclas e botões', help: 'Escolha a tecla ou o botão do controle de cada ação.', kind: 'action', go: 'TROCAR', act: (s) => s.remap() },
    ],
  },
  {
    name: 'ACESSIBILIDADE',
    rows: [
      { key: 'colorblind', label: 'Cores para daltonismo', help: 'Jogador 2 em laranja em vez de vermelho.', kind: 'toggle' },
      { key: 'flashes', label: 'Clarões na tela', help: 'Desligue para evitar flashes (relâmpagos, explosões).', kind: 'toggle' },
      { key: 'motionFx', label: 'Efeitos de movimento', help: 'Esticar e achatar ao pular e o rastro na corrida.', kind: 'toggle', preview: 'gfx' },
      { key: 'simpleTransition', label: 'Transição simples', help: 'Troca de tela só escurecendo.', kind: 'toggle' },
    ],
  },
  {
    name: 'AJUDA',
    rows: [
      { key: 'textSize', label: 'Tamanho do texto', help: 'Falas, placas e lembranças maiores.', kind: 'choice', options: ['100%', '125%', '150%'], preview: 'text' },
      { key: 'autoFire', label: 'Tiro automático (voo)', help: 'Nas fases de voo, atira sem segurar ATACAR.', kind: 'toggle' },
      { key: 'safetyNet', label: 'Rede de segurança', help: 'Na história, a 1ª queda volta à borda. Sem recorde.', kind: 'toggle' },
      { key: 'boneShield', label: 'Escudo de osso', help: 'Na história, o 1º golpe não derruba. Sem recorde.', kind: 'toggle' },
    ],
  },
  {
    name: 'ONLINE',
    rows: [
      { key: 'showPing', label: 'Mostrar a conexão', help: 'Atraso da conexão (ping) no canto durante a partida.', kind: 'toggle' },
      { key: 'hideNames', label: 'Esconder o nome do amigo', help: 'Na partida, aparece só JOGADOR 1 ou 2. Para quem grava ou transmite. Na sala o nome continua.', kind: 'toggle' },
    ],
  },
];

const LOADS = ['NENHUM', 'LEVE', 'MÉDIO', 'PESADO'];
const LOAD_TINT = [0x58b947, 0x58b947, 0xffb000, 0xe5463a];

/** Retângulo do painel: centro da tela de cada parte, conforme o aparelho. */
interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Onde a pessoa estava ao ir para outra tela (TROCAR BOTÕES volta para a mesma linha). */
let backTo: { tab: number; row: number } | undefined;

/**
 * Configurações: categorias, a lista rolável da categoria e, ao lado (embaixo, em pé), a explicação da
 * opção em foco com o peso dela e uma prévia. Vale na hora e salva sozinho. Abre pelo menu e pela pausa.
 */
export class SettingsScene extends Phaser.Scene {
  private tab = 0;
  private row = 0;
  /** Primeira linha à mostra. */
  private off = 0;
  private from: From = 'menu';
  private panel?: Phaser.GameObjects.Container;
  private info?: Phaser.GameObjects.Container;
  private ask?: Phaser.GameObjects.Container;
  private askText?: Phaser.GameObjects.Text;
  private askSel = 0;
  private tabs: Phaser.GameObjects.Container[] = [];
  private prevPad = { u: true, d: true, l: true, r: true, a: true, b: true, lb: true, rb: true };
  lastData: { from?: From } = {};
  private list: Area = { x: 0, y: 0, w: 0, h: 0 };
  private side: Area = { x: 0, y: 0, w: 0, h: 0 };
  private rowH = 50;
  private tabW = 210;
  private tabH = 56;
  /** Arrasto da lista: onde começou e se já andou (aí o toque não escolhe nada). */
  private drag?: { y: number; off: number; moved: boolean };
  private sureAt = 0;
  private autoShown = -1;

  constructor() {
    super('settings');
  }

  keep(): object {
    return { tab: this.tab, row: this.row, off: this.off };
  }

  init(data: { from?: From; row?: number; tab?: number; off?: number }): void {
    this.lastData = { from: data.from };
    this.from = data.from ?? 'menu';
    const at = data.tab === undefined ? backTo : undefined;
    backTo = undefined;
    this.tab = data.tab ?? at?.tab ?? 0;
    this.row = data.row ?? at?.row ?? 0;
    this.off = data.off ?? 0;
    this.tabs = [];
    this.panel = this.info = this.ask = undefined;
    this.drag = undefined;
    this.prevPad = { u: true, d: true, l: true, r: true, a: true, b: true, lb: true, rb: true };
  }

  private get rows(): Row[] {
    return TABS[this.tab].rows.filter((r) => !r.when || r.when(this.from));
  }

  create(): void {
    const free = backdrop(this, 'CONFIGURAÇÕES');
    const P = VIEW.portrait;
    const HH = this.scale.height;
    const k = cssScale();
    const small = !P && (compact() || wantsTouchControls());
    // ---- Botões de baixo ----
    const remap = () => this.remap();
    const reset = () => this.reset();
    const back = () => this.back();
    const tall = P && HH >= 2400;
    // Tela muito estreita: "PADRÃO" no lugar de "RESTAURAR PADRÃO", com a letra grande.
    const tiny = P && !tall && k < 0.4;
    // [x, y, largura, escala] de cada um: restaurar, trocar botões, voltar.
    const by = HH - 110;
    const spots = !P
      ? [[424, 674, 330, 0.85], [744, 674, 300, 0.85], [W - 150, 672, 220, small ? 1 : 0.95]]
      : tall
        ? [[330, by, 300, 1.7], [W / 2, by - Math.max(150, 50 / k), 330, 1.7], [960, by, 230, 1.7]]
        : tiny
          ? [[177, by, 150, 2], [625, by, 270, 2], [1088, by, 165, 2]]
          : [[240, by, 300, 1.2], [650, by, 300, 1.2], [1032, by, 230, 1.2]];
    const pill = (n: number, label: string, act: () => void, color: number) => pillButton(this, spots[n][0], spots[n][1], label, () => !this.ask && act(), spots[n][2], color).setScale(spots[n][3]);
    const free2 = { when: () => !this.ask };
    hotkey(this, pill(0, tiny ? 'PADRÃO' : 'RESTAURAR CATEGORIA', reset, 0xe7eef2), 'R', PAD.Y, reset, free2);
    hotkey(this, pill(2, '◀  VOLTAR', back, 0xffe066), 'ESC', PAD.B);
    // Trocar botões (teclado e controle): tela própria.
    hotkey(this, pill(1, 'TROCAR BOTÕES', remap, 0x9fe8ff), 'T', PAD.X, remap, free2);

    // ---- Lugar de cada parte ----
    const perRow = P ? (HH >= 2200 ? 3 : 4) : 1;
    if (P) {
      this.tabW = (W - 72 - (perRow - 1) * 16) / perRow;
      this.tabH = Math.min(tapSize(104), 126);
      const lines = Math.ceil(TABS.length / perRow);
      const top = free.top + lines * (this.tabH + 16) + 12;
      const half = Math.max(34 * spots[1][3], wantsTouchControls() ? 20 / k : 0);
      const bottom = spots[1][1] - half - 28;
      // A explicação fica embaixo da lista; a prévia entra ao lado dela quando há altura.
      const ih = Math.min(470, Math.max(300, (bottom - top) * 0.3));
      this.list = { x: 36, y: top, w: W - 72, h: bottom - top - ih - 20 };
      this.side = { x: 36, y: bottom - ih, w: W - 72, h: ih };
      this.rowH = Math.max(tapSize(112, 44), 112);
    } else {
      this.tabW = small ? 196 : 210;
      const step = small ? 74 : 62;
      this.tabH = step - (small ? 5 : 8);
      this.list = { x: small ? 226 : 252, y: 104, w: small ? 650 : 614, h: small ? 518 : 500 };
      this.side = { x: small ? 890 : 882, y: 104, w: small ? 372 : 362, h: small ? 518 : 500 };
      this.rowH = small ? tapSize(64, 40) : 48;
    }
    // As linhas crescem um pouco para fechar a altura da lista, sem sobra embaixo.
    this.rowH = (this.list.h - 16) / Math.max(1, Math.floor((this.list.h - 16) / this.rowH));
    // ---- Categorias ----
    TABS.forEach((t, i) => {
      const line = Math.floor(i / perRow);
      const inLine = Math.min(perRow, TABS.length - line * perRow);
      const x = P ? W / 2 + ((i % perRow) - (inLine - 1) / 2) * (this.tabW + 16) : (small ? 14 : 28) + this.tabW / 2;
      const y = P ? free.top + this.tabH / 2 + line * (this.tabH + 16) : 104 + this.tabH / 2 + i * (this.tabH + (small ? 5 : 8));
      const c = this.add.container(x, y);
      const g = this.add.graphics();
      // Já traduzido (sem o encaixe automático na largura da palavra original, que encolhia "ANZEIGE").
      const txt = noTr(this.add.text(0, 0, '', { fontFamily: FONT, fontSize: P ? fpx(40) : small ? '26px' : '21px', color: '#fff7dc' }).setOrigin(0.5)).setText(tr(t.name));
      boxTr(txt, this.tabW - 20);
      c.add([g, txt]);
      c.setSize(this.tabW, this.tabH).setInteractive({ useHandCursor: true }).on('pointerdown', () => !this.ask && this.setTab(i));
      this.tabs.push(c);
    });
    // Só quem tem teclado ou controle vê a dica, e só a do seu aparelho.
    if (!P)
      hintFor(boxTr(this.add.text(560, 622, '', { fontFamily: BODY_FONT, fontSize: fpx(14), color: '#fff7dc' }).setOrigin(0.5), 610), {
        kb: '▲ ▼ opção  ·  ◀ ▶ ajustar  ·  Q / E categoria  ·  R padrão  ·  Esc voltar',
        pad: '▲ ▼ opção  ·  ◀ ▶ ajustar  ·  LB / RB categoria  ·  Y padrão  ·  B voltar',
        touch: '',
      });

    this.bindKeys();
    this.bindDrag();
    this.setTab(this.tab, true);
    if (screenTrial()) this.openAsk();
  }

  private bindKeys(): void {
    const kb = this.input.keyboard!;
    const on = (keys: string, fn: () => void, asking?: () => void) => keys.split(' ').forEach((n) => kb.on(`keydown-${n}`, () => (this.ask ? asking?.() : fn())));
    on('UP W', () => this.moveRow(-1));
    on('DOWN S', () => this.moveRow(1));
    on('LEFT A', () => this.adjust(-1), () => this.pickAsk(0));
    on('RIGHT D', () => this.adjust(1), () => this.pickAsk(1));
    on('ENTER', () => this.adjust(1), () => this.answer(this.askSel === 0));
    on('Q', () => this.setTab(this.tab - 1));
    on('E TAB', () => this.setTab(this.tab + 1));
    on('ESC', () => this.back(), () => this.answer(false));
  }

  /** Lista rolável: roda do mouse e arrasto do dedo, de linha em linha. */
  private bindDrag(): void {
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => !this.ask && this.scrollTo(this.off + Math.sign(dy)));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const L = this.list;
      this.drag = p.x > L.x && p.x < L.x + L.w && p.y > L.y && p.y < L.y + L.h ? { y: p.y, off: this.off, moved: false } : undefined;
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const d = this.drag;
      if (!d || !p.isDown || this.ask) return;
      const n = Math.round((d.y - p.y) / this.rowH);
      if (Math.abs(d.y - p.y) > this.rowH * 0.35) d.moved = true;
      if (d.moved) this.scrollTo(d.off + n);
    });
  }

  /** Toque que valeu (não foi arrasto). */
  private tap(fn: () => void): () => void {
    return () => {
      if (!this.ask && !this.drag?.moved) fn();
    };
  }

  update(): void {
    this.tickAsk();
    // A automática mudou de degrau com os ajustes abertos.
    if (settings().gfxAuto && auto.level !== this.autoShown && !this.ask) this.draw();
    const pad = this.input.gamepad?.gamepads.find((p) => p && p.connected);
    if (!pad) return;
    const b = (i: number) => !!pad.buttons[i]?.pressed;
    const ax = pad.axes[0]?.getValue() ?? 0;
    const ay = pad.axes[1]?.getValue() ?? 0;
    const st = { u: b(12) || ay < -0.5, d: b(13) || ay > 0.5, l: b(14) || ax < -0.5, r: b(15) || ax > 0.5, a: b(0), b: b(1) || b(9), lb: b(4), rb: b(5) };
    const p = this.prevPad;
    this.prevPad = st;
    if (this.ask) {
      if (st.l && !p.l) this.pickAsk(0);
      if (st.r && !p.r) this.pickAsk(1);
      if (st.a && !p.a) this.answer(this.askSel === 0);
      if (st.b && !p.b) this.answer(false);
      return;
    }
    if (st.u && !p.u) this.moveRow(-1);
    if (st.d && !p.d) this.moveRow(1);
    if (st.l && !p.l) this.adjust(-1);
    if (st.r && !p.r) this.adjust(1);
    if (st.a && !p.a) this.adjust(1);
    if (st.lb && !p.lb) this.setTab(this.tab - 1);
    if (st.rb && !p.rb) this.setTab(this.tab + 1);
    if (st.b && !p.b) this.back();
  }

  private setTab(i: number, keep = false): void {
    this.tab = Phaser.Math.Wrap(i, 0, TABS.length);
    if (!keep) this.row = this.off = 0;
    this.row = Phaser.Math.Clamp(this.row, 0, this.rows.length - 1);
    this.tabs.forEach((c, k) => {
      const g = c.list[0] as Phaser.GameObjects.Graphics;
      const t = c.list[1] as Phaser.GameObjects.Text;
      const on = k === this.tab;
      const [w, h] = [this.tabW, this.tabH];
      g.clear();
      g.fillStyle(INK, 1).fillRoundedRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 16);
      g.fillStyle(on ? 0xffe066 : 0x10223a, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 12);
      t.setColor(on ? '#10223a' : '#fff7dc');
    });
    sfx('select');
    this.show();
  }

  private get shown(): number {
    return Math.max(1, Math.round((this.list.h - 16) / this.rowH));
  }

  private moveRow(d: number): void {
    this.row = Phaser.Math.Wrap(this.row + d, 0, this.rows.length);
    sfx('select');
    this.show();
  }

  /** Redesenha com a linha em foco à mostra. */
  private show(): void {
    if (this.row < this.off) this.off = this.row;
    if (this.row >= this.off + this.shown) this.off = this.row - this.shown + 1;
    this.draw();
  }

  private scrollTo(n: number): void {
    const to = Phaser.Math.Clamp(n, 0, Math.max(0, this.rows.length - this.shown));
    if (to === this.off) return;
    this.off = to;
    this.draw();
  }

  private optionsOf(r: Row): string[] {
    if (r.kind === 'preset') return PRESET_NAMES;
    return typeof r.options === 'function' ? r.options() : (r.options ?? []);
  }

  private value(r: Row): number | boolean {
    if (r.kind === 'fullscreen') return this.scale.isFullscreen;
    if (r.kind === 'preset') return preset();
    // Com a predefinição automática, a linha mostra o que vale agora.
    if (r.key && (GFX_KEYS as readonly string[]).includes(r.key)) return gfx()[r.key as (typeof GFX_KEYS)[number]];
    return r.key ? (settings()[r.key] as number | boolean) : 0;
  }

  /** Grava uma opção. Mexer num detalhe gráfico com a automática ligada assume o controle a partir do que estava valendo. */
  private put(r: Row, v: number | boolean): void {
    const key = r.key!;
    if (key === 'windowMode' || key === 'monitor' || key === 'resolution') {
      const change = { [key]: v as number };
      // Sem borda só vale ao reabrir: nada muda na tela agora, então não há o que confirmar.
      if (!isDesktop() || (key === 'windowMode' && v === 1 && settings().windowMode === 0)) return void (setSettings(change), applyWindow());
      tryScreen(change, setSettings);
      return this.openAsk();
    }
    if (settings().gfxAuto && (GFX_KEYS as readonly string[]).includes(key)) {
      const now = gfx();
      return setSettings({ gfxAuto: false, ...Object.fromEntries(GFX_KEYS.map((k) => [k, now[k]])), [key]: v });
    }
    setSettings({ [key]: v });
    if (key === 'vsync') applyWindow();
  }

  private adjust(d: number, row = this.row): void {
    const r = this.rows[row];
    if (!r) return;
    this.row = row;
    const dir = d || 1;
    if (r.kind === 'action') {
      // ◀ não aciona (um toque de direção não pode reabrir o jogo); ▶, Enter, A e o dedo sim.
      if (d >= 0) r.act?.(this);
      return;
    }
    if (r.kind === 'fullscreen') {
      if (this.scale.isFullscreen) this.scale.stopFullscreen();
      else this.scale.startFullscreen();
      this.time.delayedCall(250, () => this.show());
    } else if (r.kind === 'preset') {
      // PERSONALIZADA não se escolhe: ela aparece quando algo é mexido à mão.
      let v = Phaser.Math.Wrap((this.value(r) as number) + dir, 0, PRESET_NAMES.length);
      if (v === CUSTOM) v = Phaser.Math.Wrap(v + dir, 0, PRESET_NAMES.length);
      setSettings(presetValues(v));
    } else if (r.kind === 'toggle') this.put(r, !this.value(r));
    else if (r.kind === 'slider') this.put(r, Phaser.Math.Clamp((this.value(r) as number) + dir, r.min!, r.max!));
    else this.put(r, Phaser.Math.Wrap((this.value(r) as number) + dir, 0, Math.max(1, this.optionsOf(r).length)));
    sfx('select');
    this.show();
  }

  // ---------- desenho ----------

  private draw(): void {
    this.autoShown = settings().gfxAuto ? auto.level : -1;
    this.drawList();
    this.drawInfo();
  }

  private frame(a: Area): Phaser.GameObjects.Graphics {
    const bg = this.add.graphics();
    bg.fillStyle(INK, 0.92).fillRoundedRect(0, 0, a.w, a.h, 18);
    bg.lineStyle(3, 0xfff7dc, 0.7).strokeRoundedRect(0, 0, a.w, a.h, 18);
    return bg;
  }

  private drawList(): void {
    this.panel?.destroy();
    const P = VIEW.portrait;
    const L = this.list;
    const rows = this.rows;
    const rh = this.rowH;
    const more = rows.length > this.shown;
    const inner = L.w - (more ? 26 : 12);
    const items: Phaser.GameObjects.GameObject[] = [this.frame(L)];
    const cw = Math.round(inner * (P ? 0.46 : 0.47));
    const font = P ? legible(40) : Math.max(22, legible(20));
    rows.slice(this.off, this.off + this.shown).forEach((r, n) => {
      const i = this.off + n;
      const y = 8 + n * rh;
      const cy = y + rh / 2;
      const on = i === this.row;
      const idle = !!r.idle?.();
      const g = this.add.graphics();
      if (on) g.fillStyle(0x2a5bb8, 0.75).fillRoundedRect(8, y + 2, inner - 6, rh - 4, 12);
      else g.lineStyle(2, 0xfff7dc, 0.1).lineBetween(20, y + rh, inner - 14, y + rh);
      items.push(g);
      const hit = this.add.zone(inner / 2, cy, inner - 8, rh - 2).setInteractive().on('pointerup', this.tap(() => ((this.row = i), sfx('select'), this.draw())));
      // No computador o mouse em cima já explica a opção.
      hit.on('pointerover', (p: Phaser.Input.Pointer) => !p.wasTouch && !p.isDown && !this.ask && this.row !== i && ((this.row = i), this.draw()));
      items.push(hit);
      const label = this.add.text(24, cy, r.label, { fontFamily: FONT, fontSize: `${font}px`, color: on ? '#ffe066' : '#fff7dc' }).setOrigin(0, 0.5);
      boxTr(label, inner - cw - 44);
      items.push(label.setAlpha(idle ? 0.5 : 1));
      this.control(items, r, i, { x: inner - cw - 8, y: cy, w: cw, h: rh - 10 }, idle ? 0.5 : 1, font);
    });
    if (more) {
      // Barra de rolagem.
      const bar = this.add.graphics();
      const th = L.h - 32;
      bar.fillStyle(0xfff7dc, 0.18).fillRoundedRect(L.w - 18, 16, 8, th, 4);
      const kh = (th * this.shown) / rows.length;
      bar.fillStyle(0xffe066, 1).fillRoundedRect(L.w - 18, 16 + ((th - kh) * this.off) / (rows.length - this.shown), 8, kh, 4);
      items.push(bar);
    }
    this.panel = this.add.container(L.x, L.y, items);
  }

  /** Controle da linha: ◀ valor ▶, barra com ◀ ▶ ou botão. `a.y` é o meio. */
  private control(items: Phaser.GameObjects.GameObject[], r: Row, row: number, a: Area, alpha: number, font: number): void {
    const v = this.value(r);
    const size = font - 2;
    const s = Math.min(a.h, VIEW.portrait ? 130 : 78);
    const box = (x: number, w: number, fill: number, act: () => void) => {
      const g = this.add.graphics().setAlpha(alpha);
      g.fillStyle(fill, 1).fillRoundedRect(x, a.y - a.h / 2 + 3, w, a.h - 6, 10);
      items.push(g, this.add.zone(x + w / 2, a.y, w, a.h).setInteractive({ useHandCursor: true }).on('pointerup', this.tap(act)));
    };
    const word = (x: number, w: number, t: string, color: string, px = size, dy = 0) =>
      items.push(boxTr(this.add.text(x, a.y + dy, t, { fontFamily: FONT, fontSize: `${px}px`, color }).setOrigin(0.5), w).setAlpha(alpha));
    if (r.kind === 'action') {
      box(a.x + s * 0.5, a.w - s, 0xffe066, () => this.adjust(1, row));
      return void word(a.x + a.w / 2, a.w - s - 20, r.go ?? '', '#10223a');
    }
    for (const d of [-1, 1]) {
      const x = d < 0 ? a.x : a.x + a.w - s;
      box(x, s, 0x10223a, () => this.adjust(d, row));
      word(x + s / 2, s, d < 0 ? '◀' : '▶', '#fff7dc', size);
    }
    const mid = { x: a.x + s + 6, w: a.w - 2 * s - 12 };
    const cx = mid.x + mid.w / 2;
    if (r.kind === 'toggle' || r.kind === 'fullscreen') {
      box(mid.x, mid.w, v ? 0x58b947 : 0x5f6872, () => this.adjust(1, row));
      return void word(cx, mid.w - 14, v ? 'LIGADO' : 'DESLIGADO', v ? '#10223a' : '#fff7dc');
    }
    if (r.kind === 'slider') {
      const [lo, hi] = [r.min!, r.max!];
      const k = ((v as number) - lo) / (hi - lo);
      const bh = Math.max(8, Math.round(a.h * 0.16));
      const by = a.y + a.h * 0.2;
      const g = this.add.graphics().setAlpha(alpha);
      g.fillStyle(0x10223a, 1).fillRoundedRect(mid.x, by, mid.w, bh, bh / 2);
      if (k > 0) g.fillStyle(0xffe066, 1).fillRoundedRect(mid.x, by, Math.max(bh, mid.w * k), bh, bh / 2);
      g.fillStyle(0xfff7dc, 1).fillCircle(mid.x + Phaser.Math.Clamp(mid.w * k, bh * 0.9, mid.w - bh * 0.9), by + bh / 2, bh * 0.95);
      items.push(g);
      // Clicar na barra leva direto ao valor.
      items.push(
        this.add.zone(cx, a.y, mid.w, a.h).setInteractive({ useHandCursor: true }).on('pointerup', (_p: unknown, lx: number) =>
          this.tap(() => {
            this.row = row;
            this.put(r, Math.round(lo + Phaser.Math.Clamp(lx / mid.w, 0, 1) * (hi - lo)));
            sfx('select');
            this.draw();
          })(),
        ),
      );
      return void word(cx, mid.w, r.fmt ? r.fmt(v as number) : String(v), '#ffe066', size, -a.h * 0.13);
    }
    box(mid.x, mid.w, 0x10223a, () => this.adjust(1, row));
    word(cx, mid.w - 12, this.optionsOf(r)[v as number] ?? '—', '#ffe066');
  }

  /** Explicação da opção em foco: nome, efeito, peso e prévia. */
  private drawInfo(): void {
    this.info?.destroy();
    const r = this.rows[this.row];
    if (!r) return;
    // A predefinição pesa conforme a escolhida (PERSONALIZADA: depende das linhas de baixo, então não diz).
    const load = r.kind === 'preset' ? [1, 2, 2, 3][preset() === AUTO ? auto.level : preset()] : r.load;
    const P = VIEW.portrait;
    const S = this.side;
    const items: Phaser.GameObjects.GameObject[] = [this.frame(S)];
    const pad = P ? 28 : 18;
    // Em pé, a prévia fica à direita do texto; deitado, no pé do painel.
    const pk = P ? Math.min(1.5, (S.h - pad * 2) / PREVIEW_H) : (S.w - pad * 2) / PREVIEW_W;
    const pw = r.preview && P ? PREVIEW_W * pk + pad : 0;
    const tw = S.w - pad * 2 - pw;
    const title = this.add.text(pad, pad - 4, r.label, { fontFamily: FONT, fontSize: P ? fpx(42) : fpx(24), color: '#ffe066' });
    boxTr(title, tw);
    items.push(title);
    let y = title.y + title.displayHeight + 6;
    const room = S.h - y - pad - (r.preview && !P ? PREVIEW_H * pk + 20 : 0) - (load ? (P ? 56 : 34) : 0);
    const para = (t: string, color: string) => {
      const o = this.add.text(pad, y, t, { fontFamily: BODY_FONT, fontSize: P ? fpx(34) : fpx(18), color, wordWrap: { width: tw - 6 } });
      // Idioma comprido: a letra cede até caber (sem passar por cima da prévia).
      for (let px = parseFloat(o.style.fontSize as string); o.height > room - (y - title.y - title.displayHeight) && px > (P ? 24 : 13); px -= 1) o.setFontSize(px - 1);
      items.push(o);
      y = o.y + o.height + 6;
    };
    const idle = r.idle?.();
    para(typeof r.help === 'function' ? r.help() : r.help, '#dfe8f0');
    if (idle) para(idle, '#ffb86a');
    if (r.kind === 'preset' && preset() === AUTO) para(trf('Agora: {0}', tr(PRESET_NAMES[auto.level])), '#9fe8ff');
    if (load) {
      // Peso: três quadrinhos, com a cor e a palavra (não depende só da cor).
      const u = P ? 30 : 16;
      const ly = P ? S.h - pad - u : S.h - pad - u - (r.preview ? PREVIEW_H * pk + 16 : 0);
      const t = this.add.text(pad, ly + u / 2, 'PESO:', { fontFamily: FONT, fontSize: P ? fpx(30) : fpx(16), color: '#bfd0e0' }).setOrigin(0, 0.5);
      const g = this.add.graphics();
      for (let i = 0; i < 3; i++) g.fillStyle(i < load ? LOAD_TINT[load] : 0x3a4656, 1).fillRect(pad + t.displayWidth + 12 + i * (u + 5), ly, u, u);
      const w = this.add.text(pad + t.displayWidth + 24 + 3 * (u + 5), ly + u / 2, LOADS[load], { fontFamily: FONT, fontSize: t.style.fontSize, color: '#fff7dc' }).setOrigin(0, 0.5);
      items.push(t, g, w);
    }
    if (r.preview) {
      const px = P ? S.w - pad - PREVIEW_W * pk : pad;
      const py = P ? (S.h - PREVIEW_H * pk) / 2 : S.h - pad - PREVIEW_H * pk;
      items.push((r.preview === 'text' ? textPreview : gfxPreview)(this, px, py, pk));
    }
    this.info = this.add.container(S.x, S.y, items);
  }

  // ---------- confirmação da tela (volta sozinha em 15 s) ----------

  private openAsk(): void {
    this.ask?.destroy();
    const P = VIEW.portrait;
    const H = this.scale.height;
    const k = P ? 1.7 : compact() ? 1.3 : 1;
    const veil = this.add.rectangle(0, 0, W * 2, H * 2, 0x0a1220, 0.72).setInteractive();
    const g = this.add.graphics();
    const w = P ? 1120 : 720;
    const h = 250 * k;
    g.fillStyle(INK, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 22);
    g.lineStyle(4, 0xffe066, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 22);
    const t = boxTr(this.add.text(0, -78 * k, 'A imagem está boa?', { fontFamily: FONT, fontSize: `${30 * k}px`, color: '#ffe066' }).setOrigin(0.5), w - 60);
    this.askText = this.add.text(0, -24 * k, '', { fontFamily: BODY_FONT, fontSize: `${21 * k}px`, color: '#fff7dc', align: 'center', wordWrap: { width: w - 60 } }).setOrigin(0.5);
    const yes = pillButton(this, -150 * k, 62 * k, 'MANTER', () => this.answer(true), 250, 0x8fe07a).setScale(k);
    const no = pillButton(this, 150 * k, 62 * k, 'DESFAZER', () => this.answer(false), 250, 0xe7eef2).setScale(k);
    hotkey(this, yes, 'ENTER', PAD.A);
    hotkey(this, no, 'ESC', PAD.B);
    this.ask = this.add.container(W / 2, H / 2, [veil, g, t, this.askText, yes, no]).setDepth(50);
    // Começa no DESFAZER? Não: quem está vendo a pergunta está vendo a tela.
    this.pickAsk(0);
    this.tickAsk();
  }

  private pickAsk(i: number): void {
    this.askSel = i;
    const [yes, no] = this.ask!.list.slice(4) as Phaser.GameObjects.Container[];
    yes.setAlpha(i === 0 ? 1 : 0.6);
    no.setAlpha(i === 1 ? 1 : 0.6);
  }

  private tickAsk(): void {
    if (!this.ask) return;
    const t = screenTrial();
    if (!t) {
      // O prazo acabou: a tela já voltou ao que era.
      this.closeAsk();
      return;
    }
    this.askText?.setText(trf('Sem resposta, volta ao que era em {0} s.', Math.ceil(t.left / 1000)));
  }

  private answer(keep: boolean): void {
    endTrial(keep, setSettings);
    sfx('select');
    this.closeAsk();
  }

  private closeAsk(): void {
    this.ask?.destroy();
    this.ask = undefined;
    this.askText = undefined;
    this.drag = undefined;
    this.show();
  }

  // ---------- botões de baixo ----------

  /** Só a categoria aberta volta ao padrão. */
  private reset(): void {
    if (this.ask) return;
    const keys = TABS[this.tab].rows.flatMap((r) => (r.key ? [r.key] : []));
    const part = Object.fromEntries(keys.map((k) => [k, DEFAULTS[k]])) as Partial<Settings>;
    setSettings(this.tab === 0 ? { ...part, gfxAuto: DEFAULTS.gfxAuto } : part);
    if (keys.includes('windowMode')) applyWindow();
    sfx('pick');
    this.show();
  }

  resetAll(): void {
    const now = this.time.now;
    if (!this.sureAt || now - this.sureAt > 4000) {
      this.sureAt = now;
      sfx('clack');
      this.toast('Peça de novo para confirmar');
      return;
    }
    this.sureAt = 0;
    resetSettings();
    applyWindow();
    sfx('pick');
    this.toast('Tudo no padrão');
    this.show();
  }

  private toast(text: string): void {
    const S = this.list;
    const t = boxTr(this.add.text(S.x + S.w / 2, S.y + S.h - 40, text, { fontFamily: FONT, fontSize: VIEW.portrait ? fpx(38) : fpx(22), color: '#ffe066', backgroundColor: '#10223a', padding: { x: 16, y: 8 } }).setOrigin(0.5), S.w - 40).setDepth(40);
    this.tweens.add({ targets: t, alpha: 0, delay: 2600, duration: 400, onComplete: () => t.destroy() });
  }

  remap(): void {
    backTo = { tab: this.tab, row: this.row };
    this.scene.start('remap', { from: this.from });
  }

  private back(): void {
    if (this.ask) return this.answer(false);
    sfx('select');
    if (this.from === 'pause') {
      this.scene.stop();
      this.scene.resume('ui');
    } else this.scene.start('menu', { stage: this.from === 'title' ? 'title' : 'modes' });
  }
}
