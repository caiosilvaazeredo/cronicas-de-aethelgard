import type Phaser from 'phaser';
import { inputMode, type InputMode } from './hotkey';

/** Dica que muda com o aparelho em uso (teclado, controle ou toque). Texto vazio = sem dica. */
export function hintFor<T extends Phaser.GameObjects.Text>(t: T, by: Record<InputMode, string>): T {
  let last: InputMode | undefined;
  const show = () => {
    const m = inputMode();
    if (m === last) return;
    last = m;
    t.setText(by[m]).setVisible(!!by[m]);
  };
  show();
  const ev = t.scene.events;
  ev.on('update', show);
  t.once('destroy', () => ev.off('update', show));
  return t;
}
