/**
 * Ponte com a versão de computador (Electron + Steamworks, pasta `desktop/`).
 *
 * O `preload.cjs` do Electron expõe `window.skullshiftSteam`. No navegador ela não existe e
 * tudo aqui vira "não faz nada": o mesmo build roda na web, no celular (PWA) e na Steam.
 */
export interface DesktopBridge {
  /** Nome da conta Steam (quando a Steam está aberta). */
  personaName?: string;
  /** Destrava uma conquista na Steam pelo nome de API (ex.: `ACH_WAKE`). */
  activateAchievement?: (api: string) => void;
  /** Muda o tamanho da janela (fora da tela cheia). */
  setResolution?: (w: number, h: number) => void;
  /** Janela: modo (0 janela · 1 sem borda · 2 tela cheia), monitor, tamanho e sincronia. Guarda para a próxima abertura. */
  setWindow?: (w: WindowWish) => void;
  /** Como a janela está agora. */
  windowState?: () => WindowState;
  /** Mudou por fora do jogo (F11). */
  onWindowMode?: (cb: (mode: number) => void) => void;
  /** Fecha e abre o jogo de novo (sem borda e sincronia só valem ao abrir). */
  relaunch?: () => void;
  /** Fecha o jogo. */
  quit?: () => void;
  /** Rich Presence: o que o jogador está fazendo (aparece para os amigos na Steam). */
  setPresence?: (text: string) => void;
  /** Sobe o save para a Steam Cloud agora (ex.: depois de vencer uma fase). */
  saveNow?: () => void;
}

export interface WindowWish {
  mode: number;
  monitor: number;
  /** 0 × 0 = não mexe no tamanho. */
  w: number;
  h: number;
  vsync: boolean;
}
export interface WindowState {
  /** Modo de verdade agora. */
  mode: number;
  /** Com que moldura e sincronia o jogo foi aberto. */
  frameless: boolean;
  vsync: boolean;
  monitors: Array<{ w: number; h: number; hz: number }>;
}

export function desktop(): DesktopBridge | null {
  return (window as unknown as { skullshiftSteam?: DesktopBridge }).skullshiftSteam ?? null;
}

/** Rodando como app de computador (Electron), com ou sem Steam. */
export const isDesktop = (): boolean => !!desktop();

/** Nome de API da conquista na Steam (o mesmo que vai no painel do Steamworks). */
export const steamAchId = (id: string): string => `ACH_${id.toUpperCase()}`;

/** Avisa a Steam de uma conquista ganha (sem Steam, nada acontece). */
export function steamAchievement(id: string): void {
  try {
    desktop()?.activateAchievement?.(steamAchId(id));
  } catch {
    /* Steam fechada */
  }
}

/** Resoluções da janela no computador (a primeira é "a atual": não mexe). */
export const RESOLUTIONS: Array<[number, number]> = [
  [0, 0],
  [1280, 720],
  [1600, 900],
  [1920, 1080],
  [2560, 1440],
];

export function applyResolution(i: number): void {
  const r = RESOLUTIONS[i];
  if (!r || !r[0]) return;
  try {
    desktop()?.setResolution?.(r[0], r[1]);
  } catch {
    /* sem janela */
  }
}

/** Como a janela está (null fora do computador ou numa versão antiga do app). */
export function windowState(): WindowState | null {
  try {
    return desktop()?.windowState?.() ?? null;
  } catch {
    return null;
  }
}

export function quitGame(): void {
  desktop()?.quit?.();
}

/** Rich Presence na Steam ("Minas dos Goblins 9 — Tesouro dos Goblins"). Sem Steam, nada. */
export function steamPresence(text: string): void {
  try {
    desktop()?.setPresence?.(text);
  } catch {
    /* Steam fechada */
  }
}

/** Manda o save para a Steam Cloud já (o preload também manda sozinho a cada 20 s e ao fechar). */
export function steamSaveNow(): void {
  try {
    desktop()?.saveNow?.();
  } catch {
    /* sem Steam */
  }
}
