import { wantsTouchControls } from '../config';
import Phaser from 'phaser';
import { GestureInput } from './gesture';
import { tr } from '../i18n';
import { settings } from './settings';
import { PAD_DEFAULT, merged, type PadLayout } from './remap';
import type { TouchPad } from './touch';

/** O que o personagem quer fazer neste quadro (vem do teclado, do controle, do toque ou da IA). */
export interface Intent {
  move: number; // -1..1
  jump: boolean; // apertou agora
  guard: boolean; // segurando defesa
  attack: boolean; // apertou agora
  pick: boolean; // apertou agora: pegar item do chão
  crouch: boolean; // segurando para baixo: agachar
  jumpHeld: boolean; // segurando pular (voo do morcego)
  sprint: boolean; // pique: toque duplo na direção (e segurar) ou Shift
  attackHeld?: boolean; // segurando ataque (tiro contínuo nas fases de corrida e tiro)
  fly?: number; // -1..1: altura no voo quando o direcional é analógico (sem isto, up/crouch)
  up?: boolean; // para cima (voo): ↑/W, analógico ou manche de toque
  reserve?: boolean; // apertou agora: soltar o item da reserva
  climb?: boolean; // segurando para cima (subir escada): ↑/W, direcional/analógico ou o botão ▲ do toque
}

export const emptyIntent = (): Intent => ({ move: 0, jump: false, guard: false, attack: false, pick: false, crouch: false, jumpHeld: false, sprint: false });

export interface Controller {
  read(): Intent;
}

const KC = Phaser.Input.Keyboard.KeyCodes;

export interface KeyLayout {
  left: number[];
  right: number[];
  jump: number[];
  guard: number[];
  attack: number[];
  pick: number[];
  crouch: number[];
  sprint?: number[];
  reserve?: number[];
  /** Para cima (subir escada). Perto de uma escada, estas teclas sobem em vez de pular. */
  up?: number[];
}

/** Dispositivos que um jogador pode escolher na tela de controles. */
export type DeviceId = 'kb-full' | 'kb-left' | 'kb-right' | 'pad0' | 'pad1' | 'touch' | 'gesture' | 'cpu';

export interface DeviceInfo {
  id: DeviceId;
  name: string;
  detail: string;
  kind: 'keyboard' | 'gamepad' | 'touch' | 'gesture' | 'cpu';
}

export const DEVICES: Record<DeviceId, DeviceInfo> = {
  'kb-full': { id: 'kb-full', name: 'Teclado', detail: 'WASD ou setas', kind: 'keyboard' },
  'kb-left': { id: 'kb-left', name: 'Teclado · Predefinição 1', detail: 'Lado esquerdo: WASD + F', kind: 'keyboard' },
  'kb-right': { id: 'kb-right', name: 'Teclado · Predefinição 2', detail: 'Lado direito: setas + Enter', kind: 'keyboard' },
  pad0: { id: 'pad0', name: 'Controle 1', detail: 'Xbox, PlayStation ou similar', kind: 'gamepad' },
  pad1: { id: 'pad1', name: 'Controle 2', detail: 'Xbox, PlayStation ou similar', kind: 'gamepad' },
  touch: { id: 'touch', name: 'Toque na tela', detail: 'Botões virtuais', kind: 'touch' },
  gesture: { id: 'gesture', name: 'Gestos ou mouse', detail: 'Arrastar, deslizar e tocar', kind: 'gesture' },
  cpu: { id: 'cpu', name: 'Computador (CPU)', detail: 'Joga sozinho contra você', kind: 'cpu' },
};

export const KEY_LAYOUTS: Partial<Record<DeviceId, KeyLayout>> = {
  'kb-full': {
    left: [KC.A, KC.LEFT],
    right: [KC.D, KC.RIGHT],
    jump: [KC.W, KC.UP, KC.SPACE],
    guard: [KC.Q, KC.K],
    attack: [KC.F, KC.J],
    pick: [KC.E, KC.L],
    crouch: [KC.S, KC.DOWN],
    sprint: [KC.SHIFT],
    reserve: [KC.R, KC.TAB],
    up: [KC.W, KC.UP],
  },
  'kb-left': {
    left: [KC.A],
    right: [KC.D],
    jump: [KC.W, KC.SPACE],
    guard: [KC.Q],
    attack: [KC.F, KC.G],
    pick: [KC.E],
    crouch: [KC.S],
    reserve: [KC.R],
    up: [KC.W],
  },
  'kb-right': {
    left: [KC.LEFT],
    right: [KC.RIGHT],
    jump: [KC.UP],
    guard: [KC.SHIFT, KC.FORWARD_SLASH, KC.NUMPAD_TWO],
    attack: [KC.ENTER, KC.NUMPAD_ZERO],
    pick: [KC.PERIOD, KC.NUMPAD_ONE],
    crouch: [KC.DOWN],
    reserve: [KC.COMMA, KC.NUMPAD_THREE],
    up: [KC.UP],
  },
};

/** Controles físicos conectados (o navegador só mostra depois de apertar um botão). */
export function connectedPads(scene: Phaser.Scene): Phaser.Input.Gamepad.Gamepad[] {
  const gp = scene.input.gamepad;
  if (!gp) return [];
  return gp.gamepads.filter((p) => p && p.connected);
}

export function padOrdinal(id: DeviceId): number | null {
  return id === 'pad0' ? 0 : id === 'pad1' ? 1 : null;
}

/** Lê um único dispositivo escolhido: teclado (predefinição), controle físico ou toque. */
export class PlayerController implements Controller {
  private keys?: Record<keyof KeyLayout, Phaser.Input.Keyboard.Key[]>;
  private prevMove = 0;
  private lastTapDir = 0;
  private lastTapAt = -9999;
  private sprinting = false;
  private padIndex: number | null;
  private prevPadJump = false;
  private prevPadAttack = false;
  private prevPadPick = false;
  private prevPadReserve = false;
  private gesture?: GestureInput;
  private padMap: PadLayout = PAD_DEFAULT;

  constructor(
    private scene: Phaser.Scene,
    device: DeviceId,
    /** Botões de toque deste jogador (recriados quando a tela gira, por isso é uma função). */
    private touch?: () => TouchPad | undefined,
  ) {
    const base = KEY_LAYOUTS[device];
    // As teclas que o jogador trocou (Configurações → Trocar botões) por cima do padrão.
    const layout = base ? (merged(base, settings().keys?.[device]) as KeyLayout) : undefined;
    if (layout) {
      const kb = scene.input.keyboard!;
      const mk = (codes: number[]) => codes.map((c) => kb.addKey(c, true, false));
      this.keys = {
        left: mk(layout.left),
        right: mk(layout.right),
        jump: mk(layout.jump),
        guard: mk(layout.guard),
        attack: mk(layout.attack),
        pick: mk(layout.pick),
        crouch: mk(layout.crouch),
        sprint: mk(layout.sprint ?? []),
        reserve: mk(layout.reserve ?? []),
        up: mk(layout.up ?? []),
      };
    }
    this.padIndex = padOrdinal(device);
    this.padMap = merged(PAD_DEFAULT, settings().pad) as PadLayout;
    if (device === 'gesture') this.gesture = new GestureInput(scene);
  }

  read(): Intent {
    let move = 0;
    let jump = false;
    let attack = false;
    let guard = false;
    let pick = false;
    let crouch = false;
    let jumpHeld = false;
    let attackHeld = false;
    let up = false;
    let reserve = false;
    let climb = false;
    let fly: number | undefined;

    if (this.keys) {
      const down = (ks: Phaser.Input.Keyboard.Key[]) => ks.some((k) => k.isDown);
      const just = (ks: Phaser.Input.Keyboard.Key[]) => ks.some((k) => Phaser.Input.Keyboard.JustDown(k));
      move = (down(this.keys.right) ? 1 : 0) - (down(this.keys.left) ? 1 : 0);
      jump = just(this.keys.jump);
      attack = just(this.keys.attack);
      guard = down(this.keys.guard);
      pick = just(this.keys.pick);
      crouch = down(this.keys.crouch);
      jumpHeld = down(this.keys.jump);
      attackHeld = down(this.keys.attack);
      up = down(this.keys.jump);
      reserve = just(this.keys.reserve);
      climb = down(this.keys.up);
    }

    const pad = this.padIndex === null ? undefined : connectedPads(this.scene)[this.padIndex];
    if (pad) {
      const ax = pad.axes.length > 0 ? pad.axes[0].getValue() : 0;
      const ay = pad.axes.length > 1 ? pad.axes[1].getValue() : 0;
      const b = (i: number) => (pad.buttons[i] ? pad.buttons[i].pressed : false);
      if (b(14) || ax < -0.4) move = -1;
      else if (b(15) || ax > 0.4) move = 1;
      const any = (list: number[]) => list.some(b);
      const pm = this.padMap;
      const padJump = any(pm.jump) || b(12);
      const padAttack = any(pm.attack);
      const padPick = any(pm.pick);
      if (padPick && !this.prevPadPick) pick = true;
      this.prevPadPick = padPick;
      // Select / View: solta o item da reserva.
      const padReserve = any(pm.reserve);
      if (padReserve && !this.prevPadReserve) reserve = true;
      this.prevPadReserve = padReserve;
      if (padJump && !this.prevPadJump) jump = true;
      if (padJump) jumpHeld = true;
      if (padAttack && !this.prevPadAttack) attack = true;
      if (padAttack) attackHeld = true;
      if (b(12) || ay < -0.5) up = true;
      if (b(12) || ay < -0.5) climb = true;
      this.prevPadJump = padJump;
      this.prevPadAttack = padAttack;
      if (any(pm.guard)) guard = true;
      if (b(13) || ay > 0.6) crouch = true;
      // Zona morta de 0,2; o direcional digital continua tudo ou nada.
      if (!b(12) && !b(13) && Math.abs(ay) > 0.2) fly = (Math.sign(ay) * Math.min(1, Math.abs(ay)) - Math.sign(ay) * 0.2) / 0.8;
    }

    const tp = this.touch?.();
    if (tp) {
      const t = tp.read();
      move = (t.right ? 1 : 0) - (t.left ? 1 : 0);
      jump = t.jumpPressed;
      attack = t.attackPressed;
      guard = t.guard;
      pick = t.pickPressed;
      crouch = t.crouch;
      jumpHeld = t.jumpHeld;
      attackHeld = t.attackHeld;
      up = t.up;
      climb = t.climb;
      // Botão PASSA (só existe no coop): um toque, um passe.
      reserve = !!t.passPressed;
    }
    if (this.gesture) {
      const g = this.gesture.read();
      this.prevMove = g.move;
      return { move: g.move, jump: g.jump, guard: g.guard, attack: g.attack, pick: g.pick, crouch: g.crouch, jumpHeld: g.jumpHeld, sprint: g.move !== 0 && g.sprint, attackHeld: g.attack || g.guard, up: g.up, climb: g.up };
    }
    // Pique: tocar duas vezes na mesma direção (rápido) e segurar.
    const now = this.scene.time.now;
    if (move !== 0 && this.prevMove === 0) {
      if (move === this.lastTapDir && now - this.lastTapAt < 300 && settings().doubleTapSprint) this.sprinting = true;
      this.lastTapDir = move;
      this.lastTapAt = now;
    }
    if (move === 0) this.sprinting = false;
    this.prevMove = move;
    const held = !!this.keys?.sprint.some((k) => k.isDown);
    const sprint = move !== 0 && (this.sprinting || held);
    return { move, jump, guard, attack, pick, crouch, jumpHeld, sprint, attackHeld, up, reserve, climb, ...(fly !== undefined && { fly }) };
  }
}

/** Nome curto do botão de pegar, para o aviso sobre o item (no idioma do jogo). */
export const pickLabel = (d: DeviceId): string => (d === 'touch' || d === 'gesture' ? tr(PICK_LABEL[d]) : PICK_LABEL[d]);
const PICK_LABEL: Record<DeviceId, string> = {
  'kb-full': 'E',
  'kb-left': 'E',
  'kb-right': '.',
  pad0: 'Y',
  pad1: 'Y',
  touch: 'PEGA',
  gesture: 'SEGURE',
  cpu: '',
};

/** Nome curto do botão que solta o item da reserva (a caixa no topo também é tocável). */
export const RESERVE_LABEL: Record<DeviceId, string> = {
  'kb-full': 'R',
  'kb-left': 'R',
  'kb-right': ',',
  pad0: 'SELECT',
  pad1: 'SELECT',
  touch: '',
  gesture: '',
  cpu: '',
};

/** Nome curto do botão de defesa, para a tela Como jogar. */
export const GUARD_LABEL: Record<DeviceId, string> = {
  'kb-full': 'Q',
  'kb-left': 'Q',
  'kb-right': 'Shift',
  pad0: 'B',
  pad1: 'B',
  touch: 'DEF',
  gesture: '2 DEDOS',
  cpu: '',
};

let soloChoice: DeviceId | undefined;
/** Guarda o que a pessoa escolheu na tela de controles da história (vale até fechar o jogo). */
export function setSoloChoice(d: DeviceId | undefined): void {
  soloChoice = d;
}

/**
 * Dispositivo de quem joga sozinho quando a tela não o recebeu (volta da Vila, dungeon, jogos da vila): o
 * escolhido no menu de controles ou, sem escolha (ou com o controle desligado), o que estiver à mão. Nunca
 * escreva 'kb-full' fixo ao trocar de cena: no celular a fase abria sem os botões de toque.
 */
export function soloDevices(scene: Phaser.Scene): DeviceId[] {
  if (soloChoice && (padOrdinal(soloChoice) === null || connectedPads(scene).length > 0)) return [soloChoice];
  return [connectedPads(scene).length > 0 ? 'pad0' : wantsTouchControls() ? 'touch' : 'kb-full'];
}
