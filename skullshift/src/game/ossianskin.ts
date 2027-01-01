import type Phaser from 'phaser';
import { dressPortrait, dressSheet, recolor, SWAP_VOO, type Bitmap } from './cacafalhas';

/**
 * Veste o Ossian de Caça-Falhas (desenho em cacafalhas.ts). Só aparência: o sprite continua com a
 * textura, o quadro e a animação originais, e a troca acontece dentro do desenho, na hora de mandar
 * o quadro para a tela. Quem lê o sprite (colisão, altura da pose, fantasma do recorde, resumo do
 * online) nunca vê a roupa. Vale na hora em todo lugar que chamou `dress`.
 */
let on = false;
export function setSkin(v: boolean): void {
  on = v;
}
export const skinOn = (): boolean => on;

type Draw = (r: unknown, src: unknown, cam: unknown, m?: unknown) => void;
type Obj = (Phaser.GameObjects.Sprite | Phaser.GameObjects.Image) & { renderWebGL: Draw; renderCanvas: Draw; __caca?: boolean };

/** Folhas do Ossian que têm versão vestida, e como cada uma se faz. */
function maker(key: string): ((b: Bitmap) => Bitmap) | null {
  if (/^skull_(c_)?(idle|run|attack|guard)$/.test(key)) return (b) => dressSheet(b, 192);
  if (key === 'skull_avatar') return dressPortrait;
  if (key === 'rider_bat' || key === 'rider_bee') return (b) => dressSheet(b, 88, { pal: SWAP_VOO, lens: false });
  if (key === 'rider_cape') return (b) => recolor(b, SWAP_VOO);
  return null;
}
/** `rider_*` some na troca de fase (lazytex.ts): a vestida usa o mesmo começo para sair junto. */
const dressedKey = (key: string): string => `${key}_caca`;

/** Gera a folha vestida (uma vez), com os mesmos quadros da original. */
function make(tm: Phaser.Textures.TextureManager, key: string): boolean {
  const dst = dressedKey(key);
  if (tm.exists(dst)) return true;
  const how = maker(key);
  if (!how || !tm.exists(key)) return false;
  const src = tm.get(key);
  const img = src.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  data.data.set(how(data).data);
  ctx.putImageData(data, 0, 0);
  const tex = tm.addCanvas(dst, c);
  if (!tex) return false;
  for (const n of src.getFrameNames()) {
    const f = src.get(n);
    tex.add(n, 0, f.cutX, f.cutY, f.cutWidth, f.cutHeight);
  }
  return true;
}

const asked = new Set<string>();
/** O quadro vestido de `o` agora, ou null (roupa desligada, outra forma, folha ainda por gerar). */
export function dressedFrame(o: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image): Phaser.Textures.Frame | null {
  if (!on || !o.frame || !o.scene) return null;
  const tm = o.scene.textures;
  const key = o.texture.key;
  if (!maker(key)) return null;
  const dst = dressedKey(key);
  if (!tm.exists(dst)) {
    // No meio do desenho não se cria textura: fica para o fim deste quadro.
    if (!asked.has(key)) {
      asked.add(key);
      o.scene.game.events.once('poststep', () => (asked.delete(key), make(tm, key)));
    }
    return null;
  }
  const t = tm.get(dst);
  return t.has(String(o.frame.name)) ? t.get(o.frame.name) : null;
}

/** Este objeto é o Ossian: desenha vestido enquanto a roupa estiver ligada. Devolve o próprio objeto. */
export function dress<T extends Phaser.GameObjects.Sprite | Phaser.GameObjects.Image>(obj: T): T {
  const o = obj as unknown as Obj;
  if (o.__caca) return obj;
  o.__caca = true;
  for (const fn of ['renderWebGL', 'renderCanvas'] as const) {
    const draw = o[fn];
    if (typeof draw !== 'function') continue;
    o[fn] = function (this: Obj, r, src, cam, m) {
      const f = dressedFrame(this);
      if (!f) return draw.call(this, r, src, cam, m);
      const keep = this.frame;
      this.frame = f;
      try {
        draw.call(this, r, src, cam, m);
      } finally {
        this.frame = keep;
      }
    };
  }
  // Prepara as de sempre agora, para a primeira pose não aparecer sem a roupa.
  if (on) for (const k of ['skull_idle', 'skull_run', 'skull_attack', 'skull_guard', o.texture.key]) if (maker(k)) make(o.scene.textures, k);
  return obj;
}

/**
 * Transformado em outro bicho, o Ossian não tem onde pôr o chapéu: um vaga-lume o acompanha. Some
 * junto com o corpo (enterrado, na casa, derrotado). Só desenho: sem sorteio e fora das regras.
 */
export function firefly(scene: Phaser.Scene, body: () => Phaser.GameObjects.Sprite | undefined, human: string[] = []): void {
  const KEY = 'caca_vagalume';
  let bug: Phaser.GameObjects.Image | undefined;
  let glow: Phaser.GameObjects.Image | undefined;
  const tick = (time: number, dt: number): void => {
    const b = body();
    const key = b?.texture?.key ?? '';
    const show = on && !!b && b.active && b.visible && b.alpha > 0.2 && !key.startsWith('skull_') && !human.some((h) => key.startsWith(h));
    if (!show) {
      bug?.setVisible(false);
      glow?.setVisible(false);
      return;
    }
    if (!scene.textures.exists(KEY)) drawFirefly(scene, KEY);
    const tx = b.x - (b.flipX ? -1 : 1) * 46 + Math.sin(time / 420) * 9;
    const ty = b.y - 42 + Math.sin(time / 260) * 7;
    const near = bug?.visible ? Math.min(1, dt / 130) : 1;
    bug ??= scene.add.image(tx, ty, KEY).setDepth(b.depth + 0.2);
    glow ??= scene.textures.exists('aura') ? scene.add.image(tx, ty, 'aura').setTint(0xb4f04a).setBlendMode(1).setScale(0.5).setDepth(b.depth + 0.1) : undefined;
    bug.setVisible(true).setPosition(bug.x + (tx - bug.x) * near, bug.y + (ty - bug.y) * near).setFlipX(b.flipX);
    glow?.setVisible(true).setPosition(bug.x, bug.y + 2).setAlpha(0.35 + 0.2 * Math.sin(time / 300));
  };
  scene.events.on('postupdate', tick);
  scene.events.once('shutdown', () => scene.events.off('postupdate', tick));
}

function drawFirefly(scene: Phaser.Scene, key: string): void {
  const rows = ['..www.......', '.wwwww.kk...', '..wwwwkffk..', '...kkkkffek.', '..kyyykffffk', '.kllyykkkkk.', '.klllyyk....', '..kllyk.....', '...kkk......'];
  const pal: Record<string, string> = { w: '#e8fff0', k: '#161c2e', f: '#2f8288', e: '#f0ffb0', y: '#b4f04a', l: '#f0ffb0' };
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 18;
  const ctx = c.getContext('2d')!;
  rows.forEach((r, y) =>
    [...r].forEach((ch, x) => {
      if (ch === '.') return;
      ctx.fillStyle = pal[ch];
      ctx.fillRect(x * 2, y * 2, 2, 2);
    }),
  );
  scene.textures.addCanvas(key, c);
}

/** Um quadro vestido desenhado num canvas comum (a tela do prêmio mostra a roupa antes de ligar). */
export function previewFrame(scene: Phaser.Scene, key: string, frame: number): { img: CanvasImageSource; x: number; y: number; w: number; h: number } | null {
  if (!make(scene.textures, key)) return null;
  const f = scene.textures.get(dressedKey(key)).get(frame);
  return { img: f.source.image as CanvasImageSource, x: f.cutX, y: f.cutY, w: f.cutWidth, h: f.cutHeight };
}
