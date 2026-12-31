import Phaser from 'phaser';
import { FONT, PORTRAIT, VIEW, W } from '../config';
import { settings } from '../game/settings';
import { boxTr } from '../i18n';
import { drawMountains } from './props';

/**
 * A ilha do título, num lugar só: céu, nuvens, montanhas, casas, árvores, arbustos, grama e mar.
 * Fica toda em profundidade negativa (-10 a -3): o que a cena criar depois, sem mexer em nada,
 * aparece na frente. Ovelha, caveira e Xamã não moram aqui: são do título.
 */
export interface Island {
  /** Linha do topo da grama. Os pés de quem anda na ilha ficam em `ground + 40`. */
  ground: number;
  /** Área livre para o conteúdo (seção 2 do conceito): abaixo do título e acima do rodapé. */
  top: number;
  bottom: number;
  /** Escala dos desenhos da ilha: 1 deitado, 2 em pé. Quem anda nela usa a mesma. */
  scale: number;
}

type Spot = [x: number, key: string, scale: number, flip?: boolean];

/**
 * As montanhas, assadas uma vez: são milhares de retângulos, caros de refazer a cada quadro. Um ponto
 * da textura é um pixel da arte (2x2 na tela); no máximo quatro texturas (deitado e em pé, linha par ou ímpar).
 */
function mountains(scene: Phaser.Scene, baseY: number, seed: number): Phaser.GameObjects.Image {
  baseY = Math.round(baseY);
  const odd = Math.abs(baseY % 2);
  const key = `ui_far_${seed}_${odd}`;
  if (!scene.textures.exists(key)) {
    const rects: Array<[x: number, y: number, w: number, h: number, c: number]> = [];
    let c = 0;
    const pen = {
      fillStyle: (v: number) => ((c = v), pen),
      fillRect: (x: number, y: number, w: number, h: number) => (rects.push([x, y, w, h, c]), pen),
    };
    drawMountains(pen as unknown as Phaser.GameObjects.Graphics, -120, W + 120, odd, seed, [0x6f9fc8, 0x9cc4e4, 0x527aa6]);
    const [x0, y0] = [Math.min(...rects.map((r) => r[0])), Math.min(...rects.map((r) => r[1]))];
    const [x1, y1] = [Math.max(...rects.map((r) => r[0] + r[2])), Math.max(...rects.map((r) => r[1] + r[3]))];
    const tex = scene.textures.createCanvas(key, (x1 - x0) / 2, (y1 - y0) / 2)!;
    const ctx = tex.getContext();
    for (const [x, y, w, h, color] of rects) {
      ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
      ctx.fillRect((x - x0) / 2, (y - y0) / 2, w / 2, h / 2);
    }
    tex.refresh();
    spots.set(key, [x0, y0 - odd]);
  }
  const [x, y] = spots.get(key)!;
  return scene.add.image(x, baseY + y, key).setOrigin(0).setScale(2);
}
/** Canto de cima à esquerda de cada textura das montanhas, contado da linha da base. */
const spots = new Map<string, [x: number, y: number]>();

export function island(scene: Phaser.Scene, o: { title?: string; live?: boolean; ground?: number } = {}): Island {
  const P = VIEW.portrait;
  const HH = scene.scale.height;
  const live = !!o.live;
  // Sem "Efeitos de movimento", até o título fica parado.
  const move = live && settings().motionFx;
  // Nas telas com cartões a grama fica na altura do pé deles: os cartões ficam em cima da ilha e o rodapé, no mar.
  const gy = o.ground ?? (live ? (P ? Math.round(HH * 0.6) : 432) : P ? HH - 540 : 500);
  const sea = gy + 68;
  const at = <T extends Phaser.GameObjects.Components.Depth>(d: number, obj: T): T => obj.setDepth(d - 10);
  const tick = (fn: (t: number, dt: number) => void) => {
    scene.events.on('update', fn);
    scene.events.once('shutdown', () => scene.events.off('update', fn));
  };
  const has = (k: string) => scene.textures.exists(k);

  at(0, scene.add.image(0, 0, 'sky').setOrigin(0).setDisplaySize(W, (sea * 720) / 500));

  const clouds: Array<[string, number, number, number, number]> = [
    ['cloud_01', 40, P ? 470 : 70, 1, 9],
    ['cloud_03', 560, P ? 40 + gy * 0.45 : 40, 0.9, 14],
    ['cloud_05', 900, P ? 110 + gy * 0.6 : 110, 1, 7],
    ['cloud_02', 1300, P ? gy * 0.3 : 230, 0.6, 18],
    ['cloud_04', 260, P ? gy * 0.72 : 290, 0.5, 22],
  ];
  const drift = clouds
    .filter(([k]) => has(k))
    .map(([k, x, y, sc, v]) => ({ img: at(0, scene.add.image(x, y, k).setOrigin(0).setScale(sc).setAlpha(sc < 0.8 ? 0.8 : 1)), v }));

  // Mar: corpo, degradê de profundidade, cristas e espuma ondulada.
  at(0, scene.add.rectangle(0, sea, W, HH - sea, 0x39b5fd).setOrigin(0));
  at(0, scene.add.image(0, sea, 'water_grad').setOrigin(0).setDisplaySize(W, Math.max(200, HH - sea)));
  const waves = at(0, scene.add.tileSprite(0, gy + 80, W, HH - gy - 80, 'waves').setOrigin(0).setAlpha(0.5));
  const foam = at(6, scene.add.tileSprite(0, gy + 100, W, 28, 'water_top').setOrigin(0).setAlpha(0.8));
  if (move)
    tick((t, dt) => {
      for (const c of drift) {
        c.img.x += (c.v * dt) / 1000;
        if (c.img.x > W + 40) c.img.x = -c.img.displayWidth - 40;
      }
      waves.tilePositionX = Math.round((t * 0.018) / 2) * 2;
      waves.tilePositionY = Math.round(Math.sin(t / 1300) * 1.5) * 2;
      waves.setAlpha(0.4 + 0.25 * (0.5 + 0.5 * Math.sin(t / 1400)));
      foam.tilePositionX = Math.round((t * 0.03) / 2) * 2;
      foam.tilePositionY = Math.round(Math.sin(t / 560) * 1.5) * 2;
    });

  at(1.2, mountains(scene, gy + 40, P ? 29 : 31).setAlpha(0.55));

  const S = P ? 2 : 1;
  // Assentados na grama: a base do desenho na linha do chão, com sombra embaixo.
  const base = gy + 30;
  const shadow = (x: number, w: number) => at(2.5, scene.add.ellipse(x, base - 2, w, 16 * S, 0x10223a, 0.22));
  /** Animação em laço (com tudo parado, só o primeiro quadro dela). */
  const sway = (s: Phaser.GameObjects.Sprite, key: string, startFrame: number) => {
    if (move && scene.anims.exists(key)) s.play({ key, startFrame });
  };

  // Em pé tudo usa a mesma escala inteira; deitado, as medidas de sempre. Atrás de cartões, casas e
  // árvores apareceriam em tiras nos vãos: ali ficam só dois arbustos, nas margens.
  const houses: Spot[] = !live ? [] : P
    ? [[200, 'bld_blue_house1', 2], [880, 'bld_red_house1', 2, true]]
    : [[300, 'bld_blue_house1', 0.9], [960, 'bld_red_house1', 0.8, true]];
  const trees: Array<[number, number]> = !live ? [] : P ? [[20, 2], [1270, 2]] : [[130, 0.85], [470, 0.7], [1130, 0.8]];
  const bushes: Spot[] = !live ? [[14, 'bush1', S * 0.7], [W - 10, 'bush3', S * 0.7]] : P
    ? [[380, 'bush1', 2], [1130, 'bush3', 2]]
    : [[210, 'bush1', 0.7], [390, 'bush3', 0.7], [1050, 'bush2', 0.7], [1220, 'bush1', 0.7]];
  for (const [x, key, sc, flip] of houses) {
    if (!has(key)) continue;
    const img = at(3, scene.add.image(x, base, key).setOrigin(0.5, 173 / 192).setScale(sc).setFlipX(!!flip));
    shadow(x, img.displayWidth * 0.82);
  }
  if (has('res_tree'))
    for (const [x, sc] of trees) {
      shadow(x, 70 * sc);
      sway(at(3, scene.add.sprite(x, base, 'res_tree').setOrigin(0.5, 0.9).setScale(sc)), 'res_tree', (x >> 5) % 8);
    }
  for (let i = 0; i < 20; i++) {
    const col = i === 0 ? 5 : i === 19 ? 7 : 6;
    at(2, scene.add.image(i * 64, gy, 'tilemap', 27 + col).setOrigin(0));
    at(2, scene.add.image(i * 64, gy + 64, 'tilemap', 45 + col).setOrigin(0));
  }
  /** Folha em laço com nome próprio do menu, criada uma vez. */
  const loop = (k: string, end: number): string => {
    const key = `menu_${k}`;
    if (!scene.anims.exists(key)) scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(k, { start: 0, end }), frameRate: 8, repeat: -1 });
    return key;
  };
  for (const [x, k, sc] of bushes) {
    if (!has(k)) continue;
    sway(at(3.2, scene.add.sprite(x, gy + 44, k).setOrigin(0.5, 0.78).setScale(sc)), loop(k, 7), x % 8);
  }
  // Pedras no mar, com a espuma batendo. Só no título: nas outras telas o rodapé mora ali.
  if (live)
    for (const [x, dy, n] of (P ? [[150, 220, 2], [1080, 380, 1]] : [[90, 150, 2], [1190, 120, 4]]) as Array<[number, number, number]>) {
      const k = n <= 1 ? 'water_rocks' : `water_rocks${n}`;
      if (!has(k)) continue;
      sway(at(5, scene.add.sprite(x, sea + dy, k).setScale(P ? 2 : 1.1)), loop(k, 15), x % 16);
    }

  const ty = P ? Math.max(130, PORTRAIT.topPad + 50) : 56;
  if (o.title) {
    const t = scene.add
      .text(W / 2, ty, o.title, { fontFamily: FONT, fontSize: P ? '76px' : '52px', color: '#fff7dc', stroke: '#10223a', strokeThickness: 12 })
      .setOrigin(0.5);
    boxTr(t, W - 160);
  }
  return { ground: gy, top: P ? Math.round(ty + 76) : 112, bottom: P ? HH - 430 : 568, scale: S };
}
