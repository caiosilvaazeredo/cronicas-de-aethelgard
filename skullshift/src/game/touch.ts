import Phaser from 'phaser';
import { settings } from './settings';
import { DEPTH, FONT, VIEW, W, portraitPanelTop } from '../config';
import { boxTr } from '../i18n';
import { legible } from '../ui/fit';

type ButtonId = 'left' | 'right' | 'crouch' | 'jump' | 'guard' | 'attack' | 'pick' | 'stick' | 'up' | 'pass';

interface Button {
  id: ButtonId;
  x: number;
  y: number;
  r: number;
  bg: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  down: boolean;
}

export interface TouchState {
  left: boolean;
  right: boolean;
  guard: boolean;
  crouch: boolean;
  jumpPressed: boolean;
  attackPressed: boolean;
  attackHeld: boolean;
  pickPressed: boolean;
  /** Botão PASSA (só no coop): apertou agora, joga a forma para o parceiro. */
  passPressed: boolean;
  jumpHeld: boolean;
  /** Manche de voo puxado para cima. */
  up: boolean;
  /** Botão ▲ (só aparece perto de uma escada): subir. */
  climb: boolean;
}

type Spec = [ButtonId, number, number, number, string];

const LABELS: Record<ButtonId, string> = {
  left: '◀',
  right: '▶',
  crouch: '▼',
  guard: 'DEF',
  jump: 'PULA',
  attack: 'ATQ',
  pick: 'PEGA',
  stick: '',
  up: '▲',
  pass: 'PASSA',
};

/** Fases de voo: manche analógico à esquerda e botão de TIRO à direita. */
const FLIGHT_LANDSCAPE: Spec[] = [
  ['stick', 190, 540, 110, ''],
  ['attack', 1110, 560, 90, ''],
  ['pick', 960, 610, 62, ''],
];
const FLIGHT_PORTRAIT: Spec[] = [
  ['stick', 0.27, 0.5, 0.17, ''],
  ['attack', 0.74, 0.36, 0.13, ''],
  ['pick', 0.87, 0.82, 0.085, ''],
];

/** Deitado: posições absolutas no canvas 1280x720. */
const LANDSCAPE_FULL: Spec[] = [
  ['left', 80, 590, 56, ''],
  ['right', 240, 590, 56, ''],
  ['crouch', 160, 672, 40, ''],
  ['guard', 1000, 640, 50, ''],
  ['jump', 1110, 530, 54, ''],
  ['attack', 1190, 650, 64, ''],
  ['pick', 880, 650, 46, ''],
  ['up', 160, 500, 44, ''],
];
/** Versus: tudo abaixo do chão (topo de cada botão >= 510), longe dos lutadores. */
const LANDSCAPE_HALF: Spec[] = [
  ['left', 56, 660, 44, ''],
  ['right', 160, 660, 44, ''],
  ['crouch', 108, 560, 42, ''],
  ['guard', 212, 560, 42, ''],
  ['jump', 264, 660, 46, ''],
  ['attack', 374, 660, 50, ''],
  ['pick', 316, 560, 42, ''],
];
/**
 * Deitado, coop: a dupla anda junta no chão (pés ~472) e a câmera mostra os dois, muitas vezes perto
 * das bordas. Os botões ficam abaixo do chão (topo de cada um ≥ ~520) e mais abertos para o meio.
 */
const LANDSCAPE_COOP: Spec[] = [
  ['left', 56, 662, 42, ''],
  ['right', 164, 662, 42, ''],
  ['crouch', 110, 584, 34, ''],
  ['guard', 232, 560, 34, ''],
  ['jump', 292, 644, 46, ''],
  ['attack', 402, 664, 48, ''],
  ['pick', 364, 567, 42, ''],
  // PASSA (joga a forma): um passo para o meio, longe do ATQ e do PEGA para não sair passe sem querer.
  ['pass', 494, 584, 44, ''],
];

/** Em pé: frações da área do painel (x da largura, y da altura; raio da largura). */
const PORTRAIT_FULL: Spec[] = [
  ['left', 0.13, 0.42, 0.1, ''],
  ['right', 0.37, 0.42, 0.1, ''],
  ['crouch', 0.25, 0.76, 0.085, ''],
  ['pick', 0.62, 0.26, 0.07, ''],
  ['guard', 0.62, 0.66, 0.08, ''],
  ['jump', 0.84, 0.28, 0.09, ''],
  ['attack', 0.85, 0.66, 0.11, ''],
  ['up', 0.25, 0.14, 0.075, ''],
];
/** Em pé, coop: o PASSA entra na metade de cada jogador, embaixo, entre o ▼ e o ATQ. */
const PORTRAIT_COOP_PASS: Spec = ['pass', 0.38, 0.86, 0.07, ''];
/** Em pé, versus: cada jogador usa metade da largura (P2 espelhado). */
const PORTRAIT_HALF: Spec[] = [
  ['left', 0.09, 0.6, 0.065, ''],
  ['right', 0.25, 0.6, 0.065, ''],
  ['crouch', 0.17, 0.84, 0.055, ''],
  ['guard', 0.1, 0.33, 0.065, ''],
  ['jump', 0.25, 0.33, 0.065, ''],
  ['attack', 0.4, 0.52, 0.075, ''],
  ['pick', 0.4, 0.18, 0.07, ''],
];

/** Vila e minijogos: só andar, pular e usar (mesmo visual das fases). */
const WALK_LANDSCAPE: Spec[] = [
  ['left', 80, 600, 56, ''],
  ['right', 240, 600, 56, ''],
  ['pick', 1060, 640, 50, ''],
  ['jump', 1180, 560, 58, ''],
];
const WALK_PORTRAIT: Spec[] = [
  ['left', 0.13, 0.45, 0.1, ''],
  ['right', 0.37, 0.45, 0.1, ''],
  ['pick', 0.64, 0.62, 0.085, ''],
  ['jump', 0.85, 0.36, 0.1, ''],
];

/**
 * Dedos na tela lidos direto dos eventos do navegador. `TouchEvent.touches` traz sempre a lista
 * completa dos dedos encostados, então um "soltar" perdido (dedo que sai da página, gesto do
 * sistema, app em segundo plano) se corrige no toque seguinte. Antes o botão podia ficar preso.
 */
const liveTouches = new Map<number, { px: number; py: number }>();
let touchTrackerOn = false;
/** Já houve toque de dedo: daí em diante o mouse (cliques simulados pelo celular) é ignorado. */
let sawTouch = false;
function trackTouches(): void {
  if (touchTrackerOn || typeof window === 'undefined') return;
  touchTrackerOn = true;
  const sync = (e: TouchEvent) => {
    sawTouch = true;
    liveTouches.clear();
    for (let i = 0; i < e.touches.length; i++) {
      const t = e.touches[i];
      liveTouches.set(t.identifier, { px: t.pageX, py: t.pageY });
    }
  };
  const opts = { capture: true, passive: true } as const;
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const) window.addEventListener(ev, sync, opts);
  const clear = () => liveTouches.clear();
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
}

/** Separa botões que se sobrepõem (tela baixa ou botões grandes): encolhe os dois do par. */
function fitRadii(specs: Array<[ButtonId, number, number, number]>, gap: number): void {
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < specs.length; i++) {
      for (let j = i + 1; j < specs.length; j++) {
        const a = specs[i];
        const b = specs[j];
        const d = Math.hypot(a[1] - b[1], a[2] - b[2]);
        const k = (d - gap) / (a[3] + b[3]);
        if (k < 1) {
          a[3] *= Math.max(0.5, k);
          b[3] *= Math.max(0.5, k);
        }
      }
    }
  }
}

/**
 * Onde fica cada botão (x, y, raio) na tela, sem desenhar nada: o construtor do TouchPad desenha
 * o que sai daqui. Separado para dar para testar em vários tamanhos de tela.
 */
export function touchLayout(
  side: 'full' | 'left' | 'right',
  area: { top: number; h: number } | undefined,
  flip: boolean,
  flight: boolean,
  special: boolean,
  preset: 'walk' | 'walk-jump' | undefined,
  touchSize: number,
  /** Modo coop: layout deitado das metades e o botão PASSA (deitado e em pé). */
  coop = false,
): { specs: Array<[ButtonId, number, number, number]>; divider?: { y: number; h: number } } {
  let divider: { y: number; h: number } | undefined;
  const specs: Array<[ButtonId, number, number, number]> = [];
  if (preset) {
    const keep = (id: ButtonId) => preset === 'walk' || id !== 'pick';
    if (VIEW.portrait) {
      const top = area?.top ?? portraitPanelTop();
      const h = area?.h ?? VIEW.h - top;
      for (const [id, u, v, r] of WALK_PORTRAIT) if (keep(id)) specs.push([id, u * W, top + v * h, r * W]);
    } else for (const [id, x, y, r] of WALK_LANDSCAPE) if (keep(id)) specs.push([id, x, y, r]);
  } else if (flight) {
    // Voo: só o manche e o tiro (1 jogador).
    if (VIEW.portrait) {
      const top = area?.top ?? portraitPanelTop();
      const h = area?.h ?? VIEW.h - top;
      for (const [id, u, v, r] of FLIGHT_PORTRAIT) if (special || id !== 'pick') specs.push([id, u * W, top + v * h, r * W]);
    } else for (const [id, x, y, r] of FLIGHT_LANDSCAPE) if (special || id !== 'pick') specs.push([id, x, y, r]);
  } else if (VIEW.portrait) {
    const top = area?.top ?? portraitPanelTop();
    const h = area?.h ?? VIEW.h - top;
    const half = coop ? [...PORTRAIT_HALF, PORTRAIT_COOP_PASS] : PORTRAIT_HALF;
    // Na mesa com painel baixo, as duas fileiras da direita se afastam: assim nenhum botão precisa encolher.
    const low = !!area && h < 560;
    const ROW: Partial<Record<ButtonId, number>> = { pick: 0.2, jump: 0.2, guard: 0.72, attack: 0.72 };
    for (const [id, u, v0, r] of side === 'full' ? PORTRAIT_FULL : half) {
      const v = (low && side === 'full' && ROW[id]) || v0;
      const x = side === 'right' ? W - u * W : u * W;
      specs.push([id, x, top + v * h, r * W]);
    }
    if (side === 'left') divider = { y: top + h / 2, h: h * 0.8 };
  } else {
    for (const [id, x0, y, r] of side === 'full' ? LANDSCAPE_FULL : coop ? LANDSCAPE_COOP : LANDSCAPE_HALF) {
      specs.push([id, side === 'right' ? W - x0 : x0, y, r]);
    }
  }
  // No lado espelhado (P2), as setas não podem ficar invertidas: ◀ sempre à esquerda de ▶.
  if (side === 'right') {
    const l = specs.find((b) => b[0] === 'left')!;
    const r = specs.find((b) => b[0] === 'right')!;
    [l[1], r[1]] = [r[1], l[1]];
  }
  const size = [0.82, 1, 1.15][touchSize] ?? 1;
  for (const sp of specs) sp[3] *= size;
  // Telas baixas: nenhum botão por cima de outro (o PULA cobria o ATQ e um travava o outro).
  fitRadii(specs, 14);
  // Nenhum botão cortado pela borda da tela nem por cima do jogo: o raio vem da largura e a altura
  // do painel varia (no iPad em pé o painel é baixo e o botão do grito no voo saía pela borda de
  // baixo). Puxa o botão para dentro e confere de novo se encostou em outro.
  const top = VIEW.portrait ? (area?.top ?? portraitPanelTop()) : 0;
  const bottom = VIEW.portrait ? top + (area?.h ?? VIEW.h - top) : VIEW.h;
  for (const sp of specs) {
    sp[3] = Math.min(sp[3], (bottom - top) / 2, W / 2);
    sp[1] = Math.min(Math.max(sp[1], sp[3]), W - sp[3]);
    sp[2] = Math.min(Math.max(sp[2], top + sp[3]), bottom - sp[3]);
  }
  fitRadii(specs, 14);
  if (flip) {
    // Gira 180° em torno do centro da tela: o layout fica de frente para quem está do outro lado.
    for (const sp of specs) {
      sp[1] = W - sp[1];
      sp[2] = VIEW.h - sp[2];
    }
  }
  return { specs, divider };
}

/**
 * Controle virtual na tela (multitoque), fixo na tela.
 * side: 'full' (1 jogador) ou 'left'/'right' (versus: uma metade para cada jogador).
 */
export class TouchPad {
  private buttons: Button[] = [];
  private prevJump = false;
  private prevAttack = false;
  private prevPick = false;
  private prevPass = false;
  visible = true;

  /**
   * area: faixa da tela onde ficam os botões (padrão: o painel de baixo, em pé).
   * flip: gira tudo 180° (o P2 sentado do outro lado da mesa, no modo dividido).
   */
  constructor(
    private scene: Phaser.Scene,
    side: 'full' | 'left' | 'right',
    tint = 0xfff7dc,
    area?: { top: number; h: number },
    flip = false,
    flight = false,
    /** Voo com o Príncipe dos Morcegos: botão extra do grito sônico. */
    special = false,
    /** 'walk': só ◀ ▶ PULA e USAR (vila e minijogos); sem 'pick' fica só ◀ ▶ PULA. */
    preset?: 'walk' | 'walk-jump',
  ) {
    // Coop: a UIScene guarda a GameScene em `g` (ver UIScene.create); muda o layout deitado e entra o PASSA.
    const coop = (scene as unknown as { g?: { mode?: string } }).g?.mode === 'coop';
    const { specs, divider } = touchLayout(side, area, flip, flight, special, preset, settings().touchSize, coop);
    // Divisória entre os dois jogadores.
    if (divider) scene.add.rectangle(W / 2, divider.y, 6, divider.h, 0xfff7dc, 0.25).setDepth(DEPTH.hud + 4);
    trackTouches();
    const st = settings();
    const op = st.touchOpacity / 10;
    for (const [id, x, y, r] of specs) {
      const text = flight && id === 'attack' ? 'TIRO' : flight && id === 'pick' ? 'GRITO' : preset && id === 'pick' ? 'USAR' : LABELS[id];
      const bg = scene.add
        .circle(x, y, r, 0x10223a, 0.42 * op)
        .setStrokeStyle(Math.max(4, r * 0.07), tint, 0.8 * op)
        .setDepth(DEPTH.hud + 5);
      const label = scene.add
        .text(x, y, text, {
          fontFamily: FONT,
          fontSize: `${Math.round(text.length > 1 ? Math.max(r * 0.42, legible(20, 11.4)) : r * 0.8)}px`,
          color: '#fff7dc',
          stroke: '#10223a',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.hud + 6)
        .setAlpha(Math.max(0.35, op))
        .setRotation(flip ? Math.PI : 0);
      if (text.length > 1) boxTr(label, r * 1.92);
      this.buttons.push({ id, x, y, r, bg, label, down: false });
      // ▲ só aparece perto de uma escada (showClimb).
      if (id === 'up') {
        bg.setVisible(false);
        label.setVisible(false);
      }
      if (id === 'stick') {
        // Bolinha do manche (segue o dedo) e marcas das 4 direções.
        this.knob = scene.add.circle(x, y, r * 0.42, tint, 0.55 * op).setStrokeStyle(4, 0x10223a, 0.8).setDepth(DEPTH.hud + 6);
        for (const [dx, dy, t] of [[0, -1, '▲'], [0, 1, '▼'], [-1, 0, '◀'], [1, 0, '▶']] as const) {
          scene.add
            .text(x + dx * r * 0.72, y + dy * r * 0.72, t, { fontFamily: FONT, fontSize: `${Math.round(r * 0.24)}px`, color: '#fff7dc' })
            .setOrigin(0.5)
            .setAlpha(0.6 * op)
            .setDepth(DEPTH.hud + 6);
        }
      }
    }
  }

  private knob?: Phaser.GameObjects.Arc;
  private stickDir = { x: 0, y: 0 };

  private climbShown = false;

  /** Mostra ou esconde o botão ▲ de subir (perto de uma escada). */
  showClimb(v: boolean): void {
    if (v === this.climbShown) return;
    this.climbShown = v;
    const b = this.buttons.find((bb) => bb.id === 'up');
    if (!b) return;
    const on = v && this.visible;
    b.bg.setVisible(on);
    b.label.setVisible(on);
    if (on) this.scene.tweens.add({ targets: [b.bg, b.label], scale: { from: 0.4, to: 1 }, duration: 180, ease: 'Back.easeOut' });
  }

  setVisible(v: boolean): void {
    this.visible = v;
    for (const b of this.buttons) {
      const on = v && (b.id !== 'up' || this.climbShown);
      b.bg.setVisible(on);
      b.label.setVisible(on);
    }
    this.knob?.setVisible(v);
  }

  /** Algum botão sob este ponto da tela? (para o toque não virar "andar até lá"). */
  hits(x: number, y: number): boolean {
    return this.visible && this.buttons.some((b) => (b.id !== 'up' || this.climbShown) && Phaser.Math.Distance.Between(x, y, b.x, b.y) <= b.r * 1.25);
  }

  /** Objetos desenhados (para câmeras separadas de interface). */
  objects(): Phaser.GameObjects.GameObject[] {
    return [...this.buttons.flatMap((b) => [b.bg, b.label]), ...(this.knob ? [this.knob] : [])];
  }

  /** Pontos (no canvas do jogo) que estão apertando agora: dedos reais e, sem toque, o mouse. */
  private fingers(): Array<[number, number]> {
    const out: Array<[number, number]> = [];
    const sc = this.scene.scale;
    for (const t of liveTouches.values()) out.push([sc.transformX(t.px), sc.transformY(t.py)]);
    const mouse = this.scene.input.manager.mousePointer;
    if (!sawTouch && mouse?.isDown && !mouse.wasTouch) out.push([mouse.x, mouse.y]);
    return out;
  }

  /** Lê todos os dedos na tela e devolve o estado dos botões. */
  read(): TouchState {
    for (const b of this.buttons) b.down = false;
    this.stickDir = { x: 0, y: 0 };
    if (this.visible) {
      for (const [x, y] of this.fingers()) {
        // Cada dedo aperta um botão só: o mais perto (relativo ao tamanho), dentro de uma área
        // um pouco maior que o desenho. Antes um dedo entre dois botões apertava os dois.
        let best: Button | undefined;
        let bestD = Infinity;
        for (const b of this.buttons) {
          if (b.id === 'up' && !this.climbShown) continue;
          const d = Math.hypot(x - b.x, y - b.y) / b.r;
          if (d <= (b.id === 'stick' ? 1.7 : 1.25) && d < bestD) {
            best = b;
            bestD = d;
          }
        }
        if (!best) continue;
        best.down = true;
        if (best.id === 'stick') {
          // Manche: a posição do dedo em relação ao centro dá a direção (8 direções).
          const dx = x - best.x;
          const dy = y - best.y;
          const d = Math.hypot(dx, dy);
          const k = Math.min(1, d / (best.r * 0.6));
          this.stickDir = { x: d ? (dx / d) * k : 0, y: d ? (dy / d) * k : 0 };
        }
      }
    }
    const stick = this.buttons.find((b) => b.id === 'stick');
    if (stick && this.knob) this.knob.setPosition(stick.x + this.stickDir.x * stick.r * 0.6, stick.y + this.stickDir.y * stick.r * 0.6);
    const sx = this.stickDir.x;
    const sy = this.stickDir.y;
    for (const b of this.buttons) {
      b.bg.setFillStyle(b.down ? 0xfff7dc : 0x10223a, b.down ? 0.55 : 0.42);
    }
    const get = (id: ButtonId) => this.buttons.some((b) => b.id === id && b.down);
    const jump = get('jump');
    const attack = get('attack');
    const pick = get('pick');
    const pass = get('pass');
    const st: TouchState = {
      left: get('left') || sx < -0.35,
      right: get('right') || sx > 0.35,
      guard: get('guard'),
      crouch: get('crouch') || sy > 0.35,
      up: sy < -0.35,
      climb: get('up'),
      jumpPressed: jump && !this.prevJump,
      attackPressed: attack && !this.prevAttack,
      attackHeld: attack,
      pickPressed: pick && !this.prevPick,
      passPressed: pass && !this.prevPass,
      jumpHeld: jump,
    };
    this.prevJump = jump;
    this.prevAttack = attack;
    this.prevPick = pick;
    this.prevPass = pass;
    return st;
  }
}
