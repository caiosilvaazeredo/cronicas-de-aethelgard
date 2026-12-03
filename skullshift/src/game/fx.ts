import Phaser from 'phaser';
import { DEPTH } from '../config';

/**
 * Efeitos de partícula desenhados à mão (Particle FX): poeira, explosão, fogo e respingo.
 * Cada folha tem quadros quadrados; o fogo nasce do chão (a base fica no ponto dado).
 */
export const FX = {
  fx_dust1: { size: 40, frames: 8, base: false },
  fx_dust2: { size: 66, frames: 10, base: false },
  fx_boom1: { size: 74, frames: 8, base: false },
  fx_boom2: { size: 154, frames: 10, base: false },
  fx_fire1: { size: 66, frames: 8, base: true },
  fx_fire2: { size: 66, frames: 10, base: true },
  fx_fire3: { size: 66, frames: 12, base: true },
  fx_splash: { size: 100, frames: 9, base: false },
} as const;
export type FxKey = keyof typeof FX;

/** Baixa as folhas (chamar no preload). */
export function loadFx(load: Phaser.Loader.LoaderPlugin): void {
  for (const [k, d] of Object.entries(FX)) load.spritesheet(k, `fx/${k}.png`, { frameWidth: d.size, frameHeight: d.size });
}

/** Cria as animações (uma vez, depois de baixar). */
export function makeFxAnims(sc: Phaser.Scene): void {
  for (const [k, d] of Object.entries(FX)) {
    if (!sc.anims.exists(k) && sc.textures.exists(k)) sc.anims.create({ key: k, frames: sc.anims.generateFrameNumbers(k, { start: 0, end: d.frames - 1 }), frameRate: 16 });
  }
}

/** Toca um efeito em (x, y) e some no fim. Fogo: (x, y) é a base da chama. */
export function playFx(sc: Phaser.Scene, key: FxKey, x: number, y: number, scale = 1, depth: number = DEPTH.fx): Phaser.GameObjects.Sprite | undefined {
  if (!sc.textures.exists(key)) return undefined;
  makeFxAnims(sc);
  const d = FX[key];
  // Fogo: a base da chama fica a 1 px da borda de baixo do quadro.
  const s = sc.add.sprite(x, y, key).setOrigin(0.5, d.base ? 0.985 : 0.5).setScale(scale).setDepth(depth).play(key);
  s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.destroy());
  return s;
}
