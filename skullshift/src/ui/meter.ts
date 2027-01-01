import type Phaser from 'phaser';
import { FONT } from '../config';
import { auto, meter, PRESET_NAMES } from '../game/quality';
import { settings } from '../game/settings';
import { tr } from '../i18n';
import { currentOnline } from '../net/online';

/** Conta pura: as linhas do medidor. `ping` < 0 = fora de uma partida online. */
export function meterLines(mode: number, m: { fps: number; frameMs: number; worstMs: number; workMs: number }, ping: number, preset = ''): string[] {
  if (!mode) return [];
  const n = (v: number) => v.toFixed(1);
  const out = [`${Math.round(m.fps)} FPS`];
  if (mode > 1) {
    out.push(`${n(m.frameMs)} ms · ${tr('pior')} ${n(m.worstMs)}`, `${tr('jogo')} ${n(m.workMs)} ms`);
    if (ping >= 0) out.push(`${tr('conexão')} ${ping} ms`);
    if (preset) out.push(preset);
  }
  return out;
}

/**
 * Medidor de desempenho: uma etiqueta da página por cima do jogo (não é objeto da cena: medir não
 * muda o que se mede) e que não recebe toque. Atualiza duas vezes por segundo.
 */
export function installMeter(game: Phaser.Game): void {
  let box: HTMLDivElement | undefined;
  setInterval(() => {
    const s = settings();
    if (!s.perf) return void (box && (box.remove(), (box = undefined)));
    if (!box) {
      box = document.createElement('div');
      box.id = 'ss-meter';
      box.style.cssText = `position:fixed;z-index:50;pointer-events:none;padding:3px 7px;border-radius:7px;background:rgba(16,34,58,.78);color:#ffe066;font:12px/1.35 ${FONT};white-space:pre;text-shadow:0 1px 0 #000`;
      document.body.appendChild(box);
    }
    const net = game.scene.isActive('game') ? currentOnline() : null;
    box.textContent = meterLines(s.perf, meter, net ? net.rttNow : -1, s.gfxAuto ? `${tr('AUTOMÁTICA')}: ${tr(PRESET_NAMES[auto.level])}` : '').join('\n');
    // Canto de baixo, à esquerda, dentro do jogo: o alto é do placar e a direita, do ping.
    const r = game.canvas.getBoundingClientRect();
    box.style.left = `${Math.max(0, r.left) + 6}px`;
    box.style.bottom = `${Math.max(0, window.innerHeight - r.bottom) + 6}px`;
  }, 500);
}
