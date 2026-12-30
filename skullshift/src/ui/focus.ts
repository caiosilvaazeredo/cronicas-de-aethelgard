import type Phaser from 'phaser';
import { connectedPads } from '../game/controls';
import { sfx } from '../game/settings';
import { inputMode, setInputMode } from './hotkey';

/** Um foco só para as telas de entrada: teclado, controle e mouse andam pelos mesmos itens. */
export interface FocusItem {
  obj: Phaser.GameObjects.Container;
  /** Usado quando `obj` não é um card(). No cartão, quem age é o press() dele. */
  act: () => void;
}
export interface Focus {
  at(): number;
  set(i: number): void;
  replace(items: FocusItem[], start?: number): void;
  pause(on: boolean): void;
}
export type PadCmd = 'left' | 'right' | 'up' | 'down' | 'ok' | 'back';
export interface FocusOpts {
  start?: number;
  back?: () => void;
  onMove?: (i: number) => void;
  /** A cena trata esta tecla? Devolva true e o foco a ignora (ex.: Espaço em Como jogar). */
  onKey?: (e: KeyboardEvent) => boolean | void;
  /** A cena trata este comando do controle `pad` (0 = pad0)? Devolva true e o foco o ignora. */
  onPad?: (pad: number, cmd: PadCmd) => boolean | void;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
type Dir = 'left' | 'right' | 'up' | 'down';

/**
 * Vizinho mais próximo na direção (índice em `list`), ou -1 na borda: o foco não dá a volta.
 * Conta a distância até a borda do vizinho e pesa o desvio de lado, para não pular de fileira.
 */
export function nearest(list: Array<Box | null>, from: number, dir: Dir): number {
  const a = list[from];
  if (!a) return -1;
  const flat = dir === 'left' || dir === 'right';
  const sign = dir === 'left' || dir === 'up' ? -1 : 1;
  const [ac, as, ax, axs] = flat ? [a.x, a.w, a.y, a.h] : [a.y, a.h, a.x, a.w];
  let best = -1;
  let score = Infinity;
  list.forEach((b, i) => {
    if (!b || i === from) return;
    const [bc, bs, bx, bxs] = flat ? [b.x, b.w, b.y, b.h] : [b.y, b.h, b.x, b.w];
    const ahead = (bc - ac) * sign;
    // Só o que está mesmo para lá: o centro passa da metade do atual.
    if (ahead <= as / 4) return;
    const gap = Math.max(0, ahead - (as + bs) / 2);
    const off = Math.max(0, Math.abs(bx - ax) - (axs + bxs) / 2);
    // De lado, só quem divide a mesma fileira: para mudar de fileira existem ▲ e ▼.
    if (flat && off > 0) return;
    // Para cima e para baixo, quem está ao lado (alturas que se cruzam) também não vale.
    if (off > 0 && (as + bs) / 2 - ahead > Math.min(as, bs) / 2) return;
    const s = gap + off * 2 + Math.abs(bx - ax) * 0.2;
    if (s < score) {
      score = s;
      best = i;
    }
  });
  return best;
}

type Focusable = Phaser.GameObjects.Container & { setFocus?: (on: boolean) => unknown; press?: () => void };

function boxOf(o: Focusable): Box | null {
  if (!o.scene || !o.visible) return null;
  const m = o.parentContainer ? o.getWorldTransformMatrix() : null;
  const s = m ? Math.abs(m.scaleX) : Math.abs(o.scaleX ?? 1);
  return { x: m ? m.tx : o.x, y: m ? m.ty : o.y, w: (o.width || 1) * s, h: (o.height || 1) * s };
}

const rings = new WeakMap<Focusable, Phaser.GameObjects.Graphics>();
/** Foco em algo que não é cartão (pillButton): a mesma moldura, por fora. */
function ring(o: Focusable, on: boolean): void {
  let g = rings.get(o);
  if (!g?.scene) {
    if (!on) return;
    g = o.scene.add.graphics();
    const [w, h] = [o.width, o.height];
    g.fillStyle(0x1d1a2b).fillRoundedRect(-w / 2 - 13, -h / 2 - 8, w + 26, h + 24, 23);
    g.fillStyle(0xffb000).fillRoundedRect(-w / 2 - 10, -h / 2 - 5, w + 20, h + 18, 20);
    o.addAt(g, 0);
    rings.set(o, g);
  }
  g.setVisible(on);
}

const MOVE: Record<string, Dir> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
};

/**
 * Setas, WASD, direcional, analógico e ponteiro. Enter, Espaço, A e START acionam; Esc e B chamam
 * back. Botão ou tecla já apertados ao entrar não contam. No toque a moldura não aparece (o dedo não
 * anda no foco) e volta na primeira tecla ou botão.
 */
export function focusNav(scene: Phaser.Scene, items: FocusItem[], o: FocusOpts = {}): Focus {
  let list = items;
  let at = Math.max(0, Math.min(o.start ?? 0, items.length - 1));
  let paused = false;
  let shown: boolean | undefined;
  const hovers: Array<() => void> = [];

  const paint = () => {
    const vis = inputMode() !== 'touch';
    shown = vis;
    list.forEach((it, i) => {
      const obj = it.obj as Focusable;
      if (!obj.scene) return;
      const on = vis && i === at;
      if (obj.setFocus) obj.setFocus(on);
      else ring(obj, on);
    });
  };
  const set = (i: number) => {
    if (i < 0 || i >= list.length) return;
    const moved = i !== at;
    at = i;
    paint();
    if (moved) o.onMove?.(i);
  };
  const hook = () => {
    hovers.splice(0).forEach((f) => f());
    list.forEach((it, i) => {
      const over = () => {
        if (paused || i === at) return;
        if (inputMode() !== 'touch') sfx('select');
        set(i);
      };
      it.obj.on('pointerover', over);
      hovers.push(() => it.obj.off('pointerover', over));
    });
  };
  const go = (dir: Dir) => {
    // Quem estava em foco sumiu: recomeça do primeiro que existe.
    const boxes = list.map((it) => boxOf(it.obj));
    const i = boxes[at] ? nearest(boxes, at, dir) : boxes.findIndex(Boolean);
    if (i < 0) return;
    sfx('select');
    set(i);
  };
  const ok = () => {
    const it = list[at];
    const obj = it?.obj as Focusable | undefined;
    if (!obj?.scene || !obj.visible) return;
    if (obj.press) obj.press();
    else it.act();
  };

  const onKey = (e: KeyboardEvent) => {
    if (paused || o.onKey?.(e)) return;
    const dir = MOVE[e.code];
    if (dir) return go(dir);
    // Tecla que já vinha apertada da tela anterior só repete: não conta.
    if (e.repeat) return;
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') ok();
    else if (e.code === 'Escape') o.back?.();
  };
  scene.input.keyboard?.on('keydown', onKey);

  const prev = new Map<unknown, Record<PadCmd, boolean>>();
  const poll = () => {
    if (shown !== (inputMode() !== 'touch')) paint();
    connectedPads(scene).forEach((pad, k) => {
      const b = (i: number) => !!pad.buttons[i]?.pressed;
      const ax = pad.axes[0]?.getValue() ?? 0;
      const ay = pad.axes[1]?.getValue() ?? 0;
      const now: Record<PadCmd, boolean> = { left: b(14) || ax < -0.5, right: b(15) || ax > 0.5, up: b(12) || ay < -0.5, down: b(13) || ay > 0.5, ok: b(0) || b(9), back: b(1) };
      const was = prev.get(pad);
      prev.set(pad, now);
      // Primeiro quadro deste controle nesta tela: o que já está apertado não conta.
      if (!was || paused) return;
      for (const cmd of Object.keys(now) as PadCmd[]) {
        if (!now[cmd] || was[cmd]) continue;
        setInputMode('pad');
        if (o.onPad?.(k, cmd)) continue;
        if (cmd === 'ok') ok();
        else if (cmd === 'back') o.back?.();
        else go(cmd);
      }
    });
  };
  scene.events.on('update', poll);
  scene.events.once('shutdown', () => {
    scene.events.off('update', poll);
    scene.input.keyboard?.off('keydown', onKey);
  });

  hook();
  paint();
  return {
    at: () => at,
    set,
    replace(next, start = at) {
      for (const it of list) {
        const obj = it.obj as Focusable;
        if (!obj.scene || next.some((n) => n.obj === obj)) continue;
        if (obj.setFocus) obj.setFocus(false);
        else ring(obj, false);
      }
      list = next;
      at = Math.max(0, Math.min(start, next.length - 1));
      hook();
      paint();
    },
    pause: (on) => void (paused = on),
  };
}
