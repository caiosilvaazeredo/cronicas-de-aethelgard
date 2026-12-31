// Dimensões e constantes de mundo. A fase é desenhada em 1280x720 (escala 1:1 com os sprites).
export const W = 1280;
export const H = 720;
export const TILE = 64;

/** Topo da faixa de grama (linha de tiles). */
export const GRASS_Y = 432;
/** Altura onde os pés dos personagens pisam (meio da grama, pela perspectiva do tileset). */
export const FLOOR_Y = 472;
/** Superfície da água. */
export const WATER_Y = 500;
/** Pés abaixo desta linha = caiu na água. */
export const DEATH_Y = 508;

export const GRAVITY = 1500;
export const JUMP_V = 580;
export const GUARD_WALK_SPEED = 110;

export const RESPAWN_DELAY = 1200; // ms
export const INVULN_TIME = 1200; // ms

export const DEPTH = {
  sky: 0,
  clouds: 1,
  water: 2,
  waterRocks: 3,
  terrain: 4,
  deco: 5,
  items: 8,
  fighters: 10,
  projectiles: 12,
  fx: 14,
  hud: 100,
} as const;

/** Fonte do jogo: Anak Manja (com acentos do português) e reserva para setas e símbolos. */
export const FONT = '"Anak Manja PT", "Arial Black", "Arial Bold", Arial, sans-serif';
/** Fonte das instruções (textos explicativos, legendas, avisos): Matcha Style. */
export const BODY_FONT = '"Matcha Style", "Trebuchet MS", Arial, sans-serif';

/**
 * Teclado físico: no computador vale sempre; no celular/tablet só depois que alguém apertar uma
 * tecla de verdade (teclado conectado). Assim o celular não oferece "Teclado" sem ter um.
 */
let keyboardSeen = false;
/** O teclado da tela também manda `keydown`, sempre dentro de uma caixa de texto: esse não conta. */
export const isRealKey = (target: unknown): boolean => {
  const el = target as { tagName?: string; isContentEditable?: boolean } | null;
  return !/^(INPUT|TEXTAREA)$/i.test(el?.tagName ?? '') && !el?.isContentEditable;
};
if (typeof window !== 'undefined') window.addEventListener('keydown', (e) => (keyboardSeen ||= isRealKey(e.target)), { capture: true });
export function hasKeyboard(): boolean {
  return keyboardSeen || !wantsTouchControls();
}

/** Mostra os controles na tela: aparelho com toque, ou ?touch=1 na URL (para testar no PC). */
export function wantsTouchControls(): boolean {
  try {
    if (new URLSearchParams(location.search).get('touch') === '1') return true;
  } catch {
    /* sem URL */
  }
  return typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
}

/**
 * Tamanho do canvas. Deitado: 1280x720. Em pé: 1280 de largura e altura proporcional à tela,
 * com o mundo numa faixa no meio (com zoom) e os botões de toque embaixo.
 */
export const VIEW = { portrait: false, w: 1280, h: 720 };

/** Faixas do layout em pé (coordenadas do canvas). */
export const PORTRAIT = {
  hudH: 250, // topo: avatares, cenários, menu (inclui a folga do topo)
  /** Folga no topo para a barra do app não cobrir o HUD (o entalhe já fica fora do canvas). */
  topPad: 0,
  worldH: 1300, // faixa do mundo (ajustada à altura da tela)
  zoom: 1.9, // mundo visível: ~674 px de largura
};

/**
 * Lugar livre para o jogo, em px de CSS: o tamanho do #game, que o CSS já deixa fora do entalhe e
 * da barra do sistema (index.html). Sem ele (testes) ou ainda sem tamanho, a janela inteira.
 */
export function gameBox(): { w: number; h: number } {
  const el = typeof document === 'undefined' ? null : document.getElementById?.('game');
  if (el && el.clientWidth > 0 && el.clientHeight > 0) return { w: el.clientWidth, h: el.clientHeight };
  return { w: Math.max(1, window.innerWidth), h: Math.max(1, window.innerHeight) };
}

/** Formato da tela: em pé ou deitado, altura do canvas e folga do topo (px do jogo). */
export interface ViewSpec {
  portrait: boolean;
  h: number;
  pad: number;
}

/** Só calcula: quem decide trocar chama applyView (assim VIEW e PORTRAIT nunca ficam desencontrados). */
export function computeView(): ViewSpec {
  const { w, h: ih } = gameBox();
  const portrait = ih > w * 1.1;
  return {
    portrait,
    h: portrait ? Math.round(Math.min(3300, Math.max(1700, (1280 * ih) / w))) : 720,
    // Folga de 36 px de CSS para a barra do app (o entalhe já ficou fora do #game).
    pad: portrait ? Math.round(36 * (1280 / w)) : 0,
  };
}

/** Passa a valer o formato calculado: tamanho do canvas e faixas do layout em pé, tudo junto. */
export function applyView(v: ViewSpec): void {
  VIEW.portrait = v.portrait;
  VIEW.h = v.h;
  PORTRAIT.topPad = v.pad;
  PORTRAIT.hudH = 250 + v.pad;
  // O resto da altura fica para os botões (no mínimo ~700 px).
  PORTRAIT.worldH = Math.round(Math.min(1500, Math.max(900, v.h - PORTRAIT.hudH - 700)));
  PORTRAIT.zoom = PORTRAIT.worldH / 680;
}

/** Topo da área dos botões (em pé). */
export function portraitPanelTop(): number {
  return PORTRAIT.hudH + PORTRAIT.worldH;
}

/**
 * Modo dividido (2 jogadores no mesmo celular em pé, um de cada lado da mesa):
 * cada metade tem faixa de HUD junto ao meio, faixa do mundo e botões na ponta.
 */
export const SPLIT = { hudS: 140, bandH: 660, zoom: 0.97 };

export function computeSplit(h: number): void {
  const half = h / 2;
  SPLIT.bandH = Math.round(Math.min(700, Math.max(380, half - SPLIT.hudS - 440)));
  SPLIT.zoom = SPLIT.bandH / 680;
}
