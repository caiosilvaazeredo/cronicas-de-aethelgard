import Phaser from 'phaser';

/**
 * Construções do Free Pack (5 cores × 8 tipos). Antes as 40 vinham todas no carregamento inicial;
 * agora cada tela baixa só as que usa, no próprio preload (a 2ª vez já estão na memória).
 */
export const BLD_NAMES = ['castle', 'monastery', 'tower', 'house1', 'house2', 'house3', 'barracks', 'archery'] as const;

export function loadBld(scene: Phaser.Scene, keys: Iterable<string>): void {
  for (const k of keys) if (k.startsWith('bld_') && !scene.textures.exists(k)) scene.load.image(k, `assets/bld/${k.slice(4)}.png`);
}

/** Todas as construções de uma cor. */
export function bldOfColor(color: string): string[] {
  return BLD_NAMES.map((n) => `bld_${color}_${n}`);
}

/** Construções citadas num objeto qualquer (ex.: os marcos das áreas bônus nas definições das fases). */
export function bldKeysIn(obj: unknown): string[] {
  return [...new Set(JSON.stringify(obj).match(/bld_[a-z]+_[a-z0-9]+/g) ?? [])];
}

/** As do menu: vêm já no carregamento inicial (o menu é a primeira tela). */
export const MENU_BLD = ['bld_blue_castle', 'bld_blue_house1', 'bld_blue_tower', 'bld_purple_house1', 'bld_red_house1', 'bld_yellow_house1'];

/** Descarta as construções baixadas que a tela atual não usa (a próxima tela baixa as suas). */
/** Construções da fase preparada no mapa (src/game/warm.ts): as telas de navegação não as soltam. */
let warmBld: string[] = [];
export function setWarmBld(keys: string[]): void {
  warmBld = [...keys];
}

export function releaseBld(scene: Phaser.Scene, keep: Iterable<string>): void {
  const k = new Set([...keep, ...warmBld]);
  for (const key of scene.textures.getTextureKeys()) if (key.startsWith('bld_') && !k.has(key)) scene.textures.remove(key);
}
