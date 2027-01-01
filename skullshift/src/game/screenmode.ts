import { applyResolution, desktop, RESOLUTIONS, windowState } from './platform';
import { clean, setSetting, setSettings, settings, type Settings } from './settings';

/** Janela da versão de computador: aplica os ajustes de TELA e a confirmação de 15 s. */

/** Leva a janela para o que está nos ajustes. */
export function applyWindow(): void {
  const s = settings();
  const d = desktop();
  if (!d?.setWindow) return applyResolution(s.resolution);
  const [w, h] = RESOLUTIONS[s.resolution] ?? [0, 0];
  try {
    d.setWindow({ mode: s.windowMode, monitor: s.monitor, w, h, vsync: s.vsync });
  } catch {
    /* sem janela */
  }
}

/** Ao abrir: aplica o que está salvo e acompanha o F11. */
export function bootWindow(): void {
  recoverTrial();
  applyWindow();
  desktop()?.onWindowMode?.((m) => m !== settings().windowMode && setSetting('windowMode', m));
}

/** Falta abrir o jogo de novo para valer a moldura ou a sincronia escolhida? */
export function needsRelaunch(s: Settings = settings(), st = windowState()): boolean {
  return !!st && (st.vsync !== s.vsync || st.frameless !== (s.windowMode === 1));
}

export function relaunch(): void {
  desktop()?.relaunch?.();
}

/**
 * Mudança de tela em teste: quem não responder em 15 s volta ao que era (a tela nova pode estar
 * fora do monitor ou preta). O prazo corre aqui, fora da cena: a tela de ajustes se refaz quando a
 * janela muda de tamanho.
 */
export const TRIAL_MS = 15000;
type ScreenKeys = 'windowMode' | 'monitor' | 'resolution';
type ScreenSet = Record<ScreenKeys, number>;
let trial: { was: ScreenSet; until: number; timer: ReturnType<typeof setTimeout> } | undefined;

/** Fica guardado durante o teste: se o jogo for fechado à força com a tela ruim, abre de novo na boa. */
const PENDING = 'ss-tela-em-teste';
const pend = (v: ScreenSet | null): void => {
  try {
    if (v) window.localStorage.setItem(PENDING, JSON.stringify(v));
    else window.localStorage.removeItem(PENDING);
  } catch {
    /* sem armazenamento */
  }
};
/** Teste que ficou sem resposta na última vez (jogo fechado no meio): desfaz. */
export function recoverTrial(): void {
  try {
    const v = JSON.parse(window.localStorage.getItem(PENDING) ?? 'null') as Partial<ScreenSet> | null;
    if (v) {
      const { windowMode, monitor, resolution } = clean({ ...settings(), ...v });
      setSettings({ windowMode, monitor, resolution });
    }
  } catch {
    /* guardado estragado */
  }
  pend(null);
}

export const screenTrial = (): { left: number } | null => (trial ? { left: Math.max(0, trial.until - Date.now()) } : null);

/** Muda e começa a contar. Mudou de novo durante o teste: volta para o que valia antes do primeiro. */
export function tryScreen(part: Partial<ScreenSet>, put: (p: Partial<ScreenSet>) => void): void {
  const s = settings();
  const was = trial?.was ?? { windowMode: s.windowMode, monitor: s.monitor, resolution: s.resolution };
  if (trial) clearTimeout(trial.timer);
  pend(was);
  put(part);
  applyWindow();
  trial = { was, until: Date.now() + TRIAL_MS, timer: setTimeout(() => endTrial(false, put), TRIAL_MS) };
}

export function endTrial(keep: boolean, put: (p: Partial<ScreenSet>) => void): void {
  const t = trial;
  if (!t) return;
  clearTimeout(t.timer);
  trial = undefined;
  pend(null);
  if (keep) return;
  put(t.was);
  applyWindow();
}
