import Phaser from 'phaser';
import { FONT, isRealKey } from '../config';
import { onFirstRender, restScale, scaledPx } from './fit';

/**
 * Tudo nas telas de fora da fase (menu, saves, mapa, vila...) funciona sem clicar: cada botão tem
 * uma tecla e um botão de controle. O selo no canto do botão mostra qual, de acordo com o que o
 * jogador está usando agora: tecla no teclado, botão no controle, nada na tela de toque.
 */
export type InputMode = 'kb' | 'pad' | 'touch';

/** Nome dos botões do controle (layout Xbox, o padrão da API de gamepad). */
export const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, SELECT: 8, START: 9 } as const;
const PAD_LABEL: Record<number, string> = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 8: 'SELECT', 9: 'START' };

let mode: InputMode | undefined;
const watchers = new Set<() => void>();
const seen = new WeakSet<Phaser.Scene>();

function initial(): InputMode {
  try {
    if ([...(navigator.getGamepads?.() ?? [])].some((p) => p && p.connected)) return 'pad';
  } catch {
    /* sem permissão de gamepad */
  }
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && !matchMedia('(hover: hover)').matches;
  return coarse ? 'touch' : 'kb';
}

/** Troca o modo (os selos se redesenham). Exportado para testes. */
export function setInputMode(m: InputMode): void {
  set(m);
}

function set(m: InputMode): void {
  if (m === mode) return;
  mode = m;
  watchers.forEach((w) => w());
}

let listening = false;
function listen(): void {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  // O teclado da tela (ao digitar o nome no celular) não conta como teclado.
  window.addEventListener('keydown', (e) => isRealKey(e.target) && set('kb'), true);
  window.addEventListener('pointerdown', (e) => e.pointerType === 'touch' && set('touch'), true);
  window.addEventListener('gamepadconnected', () => set('pad'));
}

export function inputMode(): InputMode {
  listen();
  return (mode ??= initial());
}

/**
 * Selo com a tecla/botão no canto de um botão. 'act' liga o atalho (deixe de fora se a cena já trata;
 * 'padOnly' quando a cena já trata a tecla e falta só o controle).
 */
export function hotkey(
  scene: Phaser.Scene,
  btn: Phaser.GameObjects.Container,
  key: string | null,
  pad: number | null,
  act?: () => void,
  opts: { when?: () => boolean; label?: string; padOnly?: boolean } = {},
): Phaser.GameObjects.Container {
  inputMode();
  // Qualquer botão do controle avisa que o jogador está no controle (uma vez por cena).
  if (!seen.has(scene)) {
    seen.add(scene);
    scene.input.gamepad?.on('down', () => set('pad'));
    scene.events.once('shutdown', () => seen.delete(scene));
  }
  if (act) {
    const ok = () => !!btn.scene && btn.visible && (opts.when?.() ?? true);
    const run = () => ok() && act();
    const bindKey = key && !opts.padOnly;
    if (bindKey) scene.input.keyboard?.on(`keydown-${key}`, run);
    if (pad !== null) {
      const onPad = (_p: Phaser.Input.Gamepad.Gamepad, b: Phaser.Input.Gamepad.Button) => b.index === pad && run();
      scene.input.gamepad?.on('down', onPad);
      btn.once('destroy', () => scene.input.gamepad?.off('down', onPad));
    }
    if (bindKey) btn.once('destroy', () => scene.input.keyboard?.off(`keydown-${key}`, run));
  }
  const w = btn.width || 200;
  const h = btn.height || 60;
  const g = scene.add.graphics();
  const t = scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: '19px', color: '#ffe066' }).setOrigin(0.5);
  const badge = scene.add.container(-w / 2 + 6, -h / 2 + 2, [g, t]);
  btn.add(badge);
  const draw = () => {
    if (!t.scene) return;
    const m = inputMode();
    const label = m === 'kb' ? (opts.label ?? key) : m === 'pad' && pad !== null ? PAD_LABEL[pad] : null;
    badge.setVisible(!!label);
    if (!label) return;
    // Letra de 11 px ou mais na tela, contando a escala do botão; a caixa cresce junto.
    const px = scaledPx(19, restScale(btn) || 1);
    t.setFontSize(px).setText(label);
    const bh = Math.round((30 * px) / 19);
    const bw = Math.max(bh, t.width + 14);
    // Selo largo ("ENTER", "SELECT") não pode vazar pela esquerda do botão, onde outro painel
    // da tela o cobriria: a borda esquerda dele fica no máximo 8 px para fora do botão.
    badge.x = -w / 2 + Math.max(6, bw / 2 - 8);
    g.clear();
    g.fillStyle(0x1d1a2b).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 9);
    g.lineStyle(2, 0xffe066, 0.9).strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 9);
  };
  draw();
  watchers.add(draw);
  onFirstRender(btn, draw);
  btn.on('refit', draw);
  btn.once('destroy', () => watchers.delete(draw));
  return btn;
}
