import type Phaser from 'phaser';
import { FONT } from '../config';
import { noTr } from '../i18n';
import { CARD_INK, card, type Card } from './card';
import { legible } from './fit';
import { Px } from './pixelart';

/** Ícones em pixel das telas de entrada, no lugar de letras que mudam de desenho em cada sistema. */
export type IconId = 'gear' | 'pencil' | 'sound' | 'mute' | 'globe' | 'download' | 'exit' | 'versus' | 'coop' | 'online' | 'plus' | 'trash' | 'bug';

const INK = 0x1d1a2b;
/** Uma letra por cor: três tons de cada material, luz do alto à esquerda. */
const PAL: Record<string, number> = {
  k: INK,
  // metal
  W: 0xf0f4f8, m: 0xb4c0d0, n: 0x7c889e,
  // madeira e ouro
  Y: 0xffe28a, y: 0xe8a93a, d: 0xa86a20, b: 0x7a4c28,
  // vermelho
  R: 0xff8a7a, r: 0xe5463a, s: 0xa62c30,
  // azul
  B: 0x8ac6ff, a: 0x2f86e0, c: 0x1e5aa8,
  // verde
  G: 0xa6e27a, g: 0x55ad4a, e: 0x2f7a3e,
  // osso
  O: 0xfff7dc, o: 0xe3d3ac,
};
/** 16x16 (48 px na tela a 3 px por pixel); os três modos têm 24x24 (72 px). Sem contorno: ele é posto depois. */
const ART: Record<IconId, string[]> = {
  // Besouro na lupa.
  bug: [
    '................',
    '....yYYYYy......',
    '...yY....yd.....',
    '..yY.e..e.yd....',
    '..Y...ee...d....',
    '..Y.eGkge..d....',
    '..Y..Gkgg..d....',
    '..Y.eGkge..d....',
    '..yY..gg..yd....',
    '...yY....yd.....',
    '....yyyyddd.....',
    '..........dbb...',
    '...........bbb..',
    '............bbb.',
    '.............bb.',
    '................',
  ],
  gear: [
    '................',
    '......Wmm.......',
    '......Wmn.......',
    '..Wm.WWmmm.mn...',
    '..mmmmmmmmmmn...',
    '...mmmmmmmmn....',
    '..WmmmkkkmmmW...',
    'WWWmmk...kmmmmn.',
    'mmmmmk...kmmmmn.',
    'nnnmmk...kmmnnn.',
    '..mmmmkkkmmmn...',
    '...mmmmmmmmn....',
    '..mmmmmmmmmmn...',
    '..mn.nmmnn.nn...',
    '......mmn.......',
    '......nnn.......',
  ],
  pencil: [
    '................',
    '...........rr...',
    '..........Rrrs..',
    '.........WmRrrs.',
    '........YWmnrs..',
    '.......YYyWmn...',
    '......YYyydn....',
    '.....YYyydd.....',
    '....YYyydd......',
    '...YYyydd.......',
    '..OOyydd........',
    '..OOoyd.........',
    '.kOooo..........',
    '.kkoo...........',
    '.kk.............',
    '................',
  ],
  sound: [
    '................',
    '.......n........',
    '......mn....a...',
    '.....Wmn.a...a..',
    '....Wmmn..a..a..',
    '.WWWmmmn..a...a.',
    '.Wmmmmmn...a..a.',
    '.mmmmmmn...a..a.',
    '.mmmmmmn...a..a.',
    '.mmmmmmn...a..a.',
    '.nnnmmmn..a...a.',
    '....nmmn..a..a..',
    '.....nmn.a...a..',
    '......nn....a...',
    '.......n........',
    '................',
  ],
  mute: [
    '................',
    '.......n........',
    '......mn........',
    '.....Wmn........',
    '....Wmmn........',
    '.WWWmmmn.Rr...Rr',
    '.Wmmmmmn.rrr.rrs',
    '.mmmmmmn..rrrrs.',
    '.mmmmmmn...rrs..',
    '.mmmmmmn..rrrrs.',
    '.nnnmmmn.rrs.rrs',
    '....nmmn.rs...rs',
    '.....nmn........',
    '......nn........',
    '.......n........',
    '................',
  ],
  globe: [
    '................',
    '.....BBGGaa.....',
    '...BBBGGGGaaa...',
    '..BBaGGGGGgaaa..',
    '..BaGGGGggaaac..',
    '.BaaGGGggaaaaac.',
    '.BaaaGgggaaGaac.',
    '.aaaaaggaaGGgac.',
    '.aaaaaagaGGggac.',
    '.aaaaaaaaGgggcc.',
    '.aaGgaaaaaggacc.',
    '..aGggaaaageac..',
    '..aagggaaaeacc..',
    '...aaggaaaccc...',
    '.....aaccccc....',
    '................',
  ],
  download: [
    '................',
    '......GGg.......',
    '......Ggg.......',
    '......Ggg.......',
    '......Ggg.......',
    '......Ggg.......',
    '..GGGGGgggge....',
    '...Gggggggge....',
    '....ggggge......',
    '.....ggge.......',
    '......ge........',
    '.WW.........mn..',
    '.Wm.........mn..',
    '.WmWWWWWWWWWmn..',
    '.mmmmmmmmmmmnn..',
    '................',
  ],
  exit: [
    '................',
    '.YYYYYYYY.......',
    '.Yyyyyyyd.......',
    '.Yykkkkyd...R...',
    '.Yykkkkyd...Rr..',
    '.Yykkkkyd...Rrr.',
    '.YykkkRRRRRRrrrr',
    '.YykkkRrrrrrrrrs',
    '.YykkkrrrrrrrrS.',
    '.Yykkkssssssrrs.',
    '.Yykkkkyd...rs..',
    '.Yykkkkyd...s...',
    '.Yykkkkyd.......',
    '.Yyyyyyyd.......',
    '.dddddddd.......',
    '................',
  ],
  plus: [
    '................',
    '......GGGg......',
    '......Gggg......',
    '......Gggg......',
    '......Gggg......',
    '......Gggg......',
    '.GGGGGGggggggge.',
    '.Ggggggggggggge.',
    '.Ggggggggggggge.',
    '.eeeeeegggeeeee.',
    '......Ggge......',
    '......Ggge......',
    '......Ggge......',
    '......Ggge......',
    '......eeee......',
    '................',
  ],
  trash: [
    '................',
    '......WWmm......',
    '.....W....n.....',
    '.WWWWWWWmmmmmmn.',
    '.mmmmmmmmmmmnnn.',
    '................',
    '..RRRrrrrrrrss..',
    '..RrkrrkrrkrrS..',
    '..RrkrrkrrkrsS..',
    '..RrkrrkrrkrsS..',
    '..RrkrrkrrkrsS..',
    '..RrkrrkrrkrsS..',
    '..RrkrrkrrkrsS..',
    '..RrrrrrrrrrsS..',
    '...sssssssssS...',
    '................',
  ],
  // Duas espadas cruzadas: a azul e a vermelha.
  versus: [
    '........................',
    '.BBB................RRR.',
    '.BWWa..............RWWr.',
    '.BWWWa............RWWWr.',
    '..aWWWa..........RWWWr..',
    '...aWWWa........RWWWr...',
    '....aWWWa......RWWWr....',
    '.....aWWWa....RWWWr.....',
    '......aWWWa..RWWWr......',
    '.......aWWWaRWWWr.......',
    '........aWWRWWWr........',
    '.........aRWWWr.........',
    '.........RWWWra.........',
    '........RWWWraWa........',
    '..y....RWWWraWWWa....y..',
    '..yy..RWWWr..aWWWa..yy..',
    '..Yyy.WWWr....aWWW.yyd..',
    '...YyyWWr......aWWyyd...',
    '....Yyyr........ayyd....',
    '....bbyyy......yyybb....',
    '..Ybb..yyd....Yyy..bbY..',
    '.yyb................byd.',
    '.yy..................yd.',
    '........................',
  ],
  // Dois elos presos um no outro: a corrente dos sentinelas.
  coop: [
    '........................',
    '........................',
    '....BBBBBBaa............',
    '...BBaaaaaaac...........',
    '..BBaaaaaaaaac..........',
    '.BBaaa....aaacc.........',
    '.Baaa......aaac.........',
    '.Baaa......aaac.........',
    '.aaaa....RRRRRRrr.......',
    '.aaaa...RRaarrrrrrr.....',
    '.aaaa..RRraaarrrrrrr....',
    '.aaaac.Rrrcaac..rrrss...',
    '.aaaaccRrraaac...rrrs...',
    '..aaaaaRrraacc...rrrs...',
    '...aaaaRrrccc....rrrs...',
    '....cccRrrc......rrrs...',
    '.......Rrrr......rrrs...',
    '.......rrrrr....rrrss...',
    '........rrrrrrrrrrss....',
    '.........rrrrrrrrss.....',
    '..........ssssssss......',
    '........................',
    '........................',
    '........................',
  ],
  // Dois lugares ligados por cima do mundo.
  online: [
    '........................',
    '........yyyyyyyy........',
    '......yy........yy......',
    '.....y............y.....',
    '....y..............y....',
    '...BBB............RRR...',
    '..BBaaa..........RRrrr..',
    '..Baaac..........Rrrrs..',
    '..aaacc..........rrrss..',
    '...acc....BGGa....rss...',
    '........BBGGGGaa........',
    '.......BaaGGGgaaa.......',
    '......BaaGGGggaaac......',
    '......BaaaGggaGaac......',
    '......aaaaaggGGgac......',
    '......aaGaaaaGggac......',
    '......aGGgaaaaggcc......',
    '......aaGggaaaagcc......',
    '.......aaggaaaacc.......',
    '........aaaaaccc........',
    '..........cccc..........',
    '........................',
    '........................',
    '........................',
  ],
};
PAL.S = PAL.s;

/** Desenha um mapa de letras (também usado pelos aparelhos e teclas). */
export function pixels(rows: string[], pal: Record<string, number> = PAL): Px {
  const p = new Px(Math.max(...rows.map((r) => r.length)), rows.length);
  rows.forEach((r, y) => [...r].forEach((c, x) => c !== '.' && p.set(x, y, pal[c] ?? INK)));
  return p;
}

/** Textura do ícone, um pixel por pixel, criada uma vez. */
function iconKey(scene: Phaser.Scene, id: IconId): string {
  const key = `ui_icon_${id}`;
  if (!scene.textures.exists(key)) {
    const p = pixels(ART[id]);
    // Margem de 1 px em volta para o contorno não ser cortado.
    const q = new Px(p.w + 2, p.h + 2);
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.get(x, y) !== -1) q.set(x + 1, y + 1, p.get(x, y));
    q.outline(INK);
    q.toTexture(scene, key, 1);
  }
  return key;
}
const zoom = (id: IconId, size: number): number => Math.max(1, Math.round(size / ART[id].length));

/** Ícone. `size` vira a escala inteira mais próxima: 48 (ou 72, em versus, coop e online) dá 3 px por pixel. */
export function icon(scene: Phaser.Scene, x: number, y: number, id: IconId, size = ART[id].length * 3): Phaser.GameObjects.Image {
  return scene.add.image(x, y, iconKey(scene, id)).setScale(zoom(id, size));
}

/** Botão quadrado com ícone; com `text` (a sigla do idioma), fica mais largo. É um card(): tem foco e press(). */
export function iconButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  id: IconId,
  act: () => void,
  o: { size?: number; text?: string } = {},
): Card & { setIcon(id: IconId): void } {
  const h = o.size ?? 64;
  const side = 16 * Math.max(1, Math.floor((h - 12) / 16));
  const t = o.text ? noTr(scene.add.text(0, 0, '', { fontFamily: FONT, fontSize: `${Math.max(Math.round(h * 0.38), legible(22, 12))}px`, color: CARD_INK })).setText(o.text).setOrigin(0.5) : undefined;
  const gap = Math.round(h * 0.08);
  const w = t ? Math.max(Math.round(h * 1.625), Math.ceil(side + gap + t.width + h * 0.32)) : h;
  const c = card(scene, x, y, { w, h, act }) as Card & { setIcon(id: IconId): void };
  const img = icon(scene, 0, 0, id, side);
  c.inner.add(img);
  if (t) {
    const total = side + gap + t.width;
    img.x = Math.round(-total / 2 + side / 2);
    t.x = Math.round(total / 2 - t.width / 2);
    c.inner.add(t);
  }
  c.setIcon = (n) => void img.setTexture(iconKey(scene, n)).setScale(zoom(n, side));
  return c;
}
