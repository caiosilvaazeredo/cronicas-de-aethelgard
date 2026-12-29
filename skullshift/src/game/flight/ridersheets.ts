import type Phaser from 'phaser';
import { sheetTexture } from '../../ui/pixelart';
import { CAPE, RIDER_FRAMES, capeFrame, reinFrame, reinFrames, riderFrame, WING, wingFrame } from './riderart';
import { type Pact } from './riderpose';

/** Tira a sombra de chão embutida nas folhas do pacote: pixel translúcido de tinta escura. */
export function eraseShadow(d: Uint8ClampedArray): void {
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 200 && d[i] < 0x40 && d[i + 1] < 0x40 && d[i + 2] < 0x50) d[i + 3] = 0;
}

/**
 * Asas do desenho original da abelha: nascem onde o cavaleiro senta. Saem da folha do voo (as novas
 * são desenhadas em riderart.ts) e o que elas tapavam no dorso vira contorno.
 */
export function eraseBeeWings(d: Uint8ClampedArray, width: number, frame: number): void {
  const at = (x: number, y: number) => (y * width + x) * 4;
  const rgb = (i: number) => (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
  const wing = new Set([0xf4fbff, 0xbfe9ff]);
  const vein = new Set([0x1c4f8a, 0x10223a]);
  for (let ox = 0; ox < width; ox += frame)
    for (let y = 40; y < 86; y++) {
      const gone: number[] = [];
      for (let x = 54; x < 110; x++) {
        // Abaixo do dorso só a ponta traseira: os brilhos do olho têm as mesmas cores.
        if (y >= 79 && x > 80) break;
        const i = at(ox + x, y);
        if (d[i + 3] && (wing.has(rgb(i)) || (y < 73 && vein.has(rgb(i))))) gone.push(x);
      }
      for (const x of gone) d[at(ox + x, y) + 3] = 0;
      // Buraco dentro do corpo: tinta.
      for (const x of gone) {
        const solid = (dx: number) => [1, 2, 3, 4, 5, 6, 7, 8].some((k) => d[at(ox + x + dx * k, y) + 3] > 0);
        if (y >= 73 && solid(-1) && solid(1)) {
          const i = at(ox + x, y);
          d[i] = 0x16;
          d[i + 1] = 0x1c;
          d[i + 2] = 0x2e;
          d[i + 3] = 1;
        }
      }
      for (const x of gone) if (d[at(ox + x, y) + 3] === 1) d[at(ox + x, y) + 3] = 255;
    }
}

function airSheet(scene: Phaser.Scene, src: string, dst: string, fix?: (d: Uint8ClampedArray, width: number, frame: number) => void): void {
  const tex = scene.textures.get(src);
  const f0 = tex.get(0);
  const img = tex.getSourceImage() as HTMLImageElement;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, c.width, c.height);
  eraseShadow(px.data);
  fix?.(px.data, c.width, f0.width);
  ctx.putImageData(px, 0, 0);
  scene.textures.addSpriteSheet(dst, c as unknown as HTMLImageElement, { frameWidth: f0.width, frameHeight: f0.height });
}

/**
 * Folha de `key` sem a sombra de chão, para quem voa. Devolve a chave nova (`<key>_ceu`), feita uma
 * vez só; se existe uma animação com o nome da folha, cria a gêmea com o nome novo (mesmos quadros,
 * velocidade e repetição). A folha original, usada no chão, não muda. Se `key` não existe, devolve
 * a própria `key`.
 */
export function semSombra(scene: Phaser.Scene, key: string): string {
  const dst = `${key}_ceu`;
  if (!scene.textures.exists(dst)) {
    if (!scene.textures.exists(key)) return composta(scene, key, dst);
    airSheet(scene, key, dst);
  }
  if (!scene.anims.exists(dst) && scene.anims.exists(key)) {
    const a = scene.anims.get(key);
    scene.anims.create({ key: dst, frames: a.frames.map((f) => ({ key: dst, frame: f.textureFrame })), frameRate: a.frameRate, repeat: a.repeat });
  }
  return dst;
}

/** Animação feita de várias folhas (`imp_attack`): limpa cada folha e monta a gêmea com elas. */
function composta(scene: Phaser.Scene, key: string, dst: string): string {
  if (scene.anims.exists(dst)) return dst;
  if (!scene.anims.exists(key)) return key;
  const a = scene.anims.get(key);
  scene.anims.create({ key: dst, frames: a.frames.map((f) => ({ key: semSombra(scene, f.textureKey), frame: f.textureFrame })), frameRate: a.frameRate, repeat: a.repeat });
  return dst;
}

/** Folhas da montaria (`mount_*`) e do cavaleiro (`rider_*`), feitas uma vez. */
export function makeRiderArt(scene: Phaser.Scene, pact: Pact): void {
  const has = (k: string) => scene.textures.exists(k);
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  if (pact === 'bat') {
    if (!has('mount_bat_idle')) airSheet(scene, 'prince_bat_idle', 'mount_bat_idle');
    if (!has('mount_bat_attack')) airSheet(scene, 'prince_bat_attack', 'mount_bat_attack');
  } else {
    if (!has('mount_bee_idle')) airSheet(scene, 'prince_bee_idle', 'mount_bee_idle', eraseBeeWings);
    if (!has('mount_bee_wing')) sheetTexture(scene, 'mount_bee_wing', range(WING.frames).map((f) => wingFrame(f, false)), 1);
    if (!has('mount_bee_wing_far')) sheetTexture(scene, 'mount_bee_wing_far', range(WING.frames).map((f) => wingFrame(f, true)), 1);
  }
  if (!has(`rider_${pact}`)) sheetTexture(scene, `rider_${pact}`, range(RIDER_FRAMES).map((f) => riderFrame(pact, f)), 1);
  if (!has('rider_cape')) sheetTexture(scene, 'rider_cape', range(CAPE.frames).map(capeFrame), 1);
  if (!has(`rider_reins_${pact}`)) sheetTexture(scene, `rider_reins_${pact}`, reinFrames(pact).map((b) => reinFrame(pact, b)), 1);
}
