import { dress } from './ossianskin';
import { CHARS } from './characters';
import { variantTexture } from './variants';
import Phaser from 'phaser';
import { DEPTH, FONT, H, PORTRAIT, W } from '../config';
import { Px } from '../ui/pixelart';
import { boxTr, tr } from '../i18n';
import { hudCorner } from './speech';
import { cssScale, fpx, legible, readable, tapSize } from '../ui/fit';

/** bottom: deitado (como o mockup) · top: deitado com botões de toque · portrait: em pé. */
export type HudStyle = 'bottom' | 'top' | 'portrait' | 'split';
import { ITEM_TEXTURE, type CharId, type ItemId } from './characters';

interface Slot {
  avatar: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  current: CharId;
  baseScale: number;
}

/**
 * HUD fixo: avatar + nome do jogador (embaixo, como no mockup; no celular sobe para o topo
 * para dar lugar aos botões), indicador dos 5 cenários e seta "VAI" de quem tem a vez.
 */
export class Hud {
  private slots: Array<Slot | undefined> = [];
  private goText: Phaser.GameObjects.Text;
  private dots: Array<{ img: Phaser.GameObjects.Image; big: boolean; s: number }> = [];
  private centeredGo = false;
  private discs: Phaser.GameObjects.Image[] = [];
  /** Caixa de reserva de cada jogador (como no Mario): moldura + item guardado. */
  private boxes: Array<{ box: Phaser.GameObjects.Container; item: Phaser.GameObjects.Image; key: Phaser.GameObjects.Text; tag: Phaser.GameObjects.Text; hint?: Phaser.GameObjects.Graphics; size: number; hole: number; kind?: ItemId } | undefined> = [];
  /** Solo (R4-01): onde começa a fileira de vidas, embaixo do nome e encostada ao disco. */
  private lives?: { x: number; y: number; s: number; step: number; font: number; menuGap: boolean; few: boolean };

  constructor(
    private scene: Phaser.Scene,
    players: Array<{ name: string; char: CharId; color: number }>,
    screens: number,
    style: HudStyle,
    /**
     * Modo dividido (2 jogadores no mesmo celular em pé): mostra só este jogador, numa faixa
     * de 140 px que começa em y=0 local; 'place' posiciona/gira a faixa (o P2 fica de ponta-cabeça).
     */
    split?: { only: number; x: number; y: number; rotation: number },
    /** Caixa de reserva: tecla mostrada embaixo e o que fazer ao tocar nela. */
    reserve?: { labels: string[]; drop: (player: number) => void },
    /** Fase de voo: retrato menor no canto, para não ocupar a área por onde se voa. */
    compact = false,
    /** Modo coop: na forma-base, o retrato de Pico/Bolota (`pico_avatar`/`bolota_avatar`) quando existir. */
    private coop = false,
    /**
     * História com 1 jogador (R4-01): "OSSIAN" pequeno em cima e as vidas embaixo, os dois
     * encostados ao disco, com a RESERVA logo depois do bloco. Versus e 2 jogadores não mudam.
     */
    solo = false,
  ) {
    const before = scene.children.list.length;
    const touchLayout = style === 'top';
    const portrait = style === 'portrait';
    const sp = style === 'split';
    this.centeredGo = portrait;
    const pad = portrait ? PORTRAIT.topPad : 0;
    const small = compact && style === 'bottom';
    solo = solo && !sp && players.length === 1;
    hudCorner.right = hudCorner.bottom = 0;
    // Em pé com 1 jogador: retrato, nome e vidas maiores (a metade direita do topo está livre).
    const big = portrait && solo;
    const y = sp ? 70 : touchLayout ? 64 : portrait ? 130 + pad : small ? H - 54 : H - 86;
    const scale = sp ? 0.46 : touchLayout ? 0.36 : big ? 0.86 : portrait ? 0.72 : small ? 0.36 : 0.62;
    const fontSize = fpx(sp ? 40 : touchLayout ? 28 : portrait ? 54 : small ? 28 : 44, 11.4);
    const labelGap = sp ? 80 : touchLayout ? 62 : big ? 122 : portrait ? 112 : small ? 62 : 96;
    // Solo: 26 px deitado, 34 em pé, 22 no toque (e no retrato menor do voo); o nome sobe um pouco.
    const soloFont = legible(portrait ? 34 : touchLayout || small ? 22 : 26, 11.4);
    const soloLift = Math.max(portrait ? 30 : touchLayout || small ? 16 : 20, Math.round(soloFont * 0.75));
    players.forEach((p, i) => {
      if (sp && split && i !== split.only) {
        this.slots.push(undefined);
        return;
      }
      const right = i === 1 && !sp;
      // No toque deitado o disco fica a 8 px da borda na tela.
      const edge = touchLayout ? 74 : small ? 58 : big ? 116 : portrait ? 104 : 92;
      const ax = sp ? 90 : right ? W - edge : edge;
      // Disco de pixel na cor do jogador atrás do avatar (escala inteira pelo tamanho de antes);
      // pulsa trocando o quadro para o tom claro, sem alfa.
      const r = sp ? 56 : touchLayout || small ? 46 : big ? 103 : portrait ? 86 : 74;
      const ds = r >= 100 ? 6 : r >= 80 ? 5 : r >= 70 ? 4 : 3;
      const disc = scene.add.image(ax, y, discTexture(scene, p.color, ds), 0).setScrollFactor(0).setDepth(DEPTH.hud);
      this.discs.push(disc);
      let lit = false;
      scene.time.addEvent({ delay: 650, loop: true, callback: () => disc.active && disc.setFrame((lit = !lit) ? 1 : 0) });
      const avatar = scene.add
        .image(ax, y, this.avatarKey(i, p.char))
        .setScale(scale)
        .setFlipX(right)
        .setScrollFactor(0)
        .setDepth(DEPTH.hud);
      const label = scene.add
        .text(right ? ax - labelGap : ax + labelGap, solo ? y - soloLift : y, solo ? tr('OSSIAN') : p.name, {
          fontFamily: FONT,
          fontSize: solo ? `${soloFont}px` : fontSize,
          color: readable(p.color),
          stroke: '#10223a',
          strokeThickness: solo ? 6 : 8,
        })
        .setOrigin(right ? 1 : 0, 0.5)
        .setScrollFactor(0)
        .setDepth(DEPTH.hud);
      // Nome comprido não chega ao MENU nem (em pé, com 2 jogadores) à caixa de reserva.
      if (sp) boxTr(label, W / 2 - 115 - label.x);
      // Coop deitado: sem entrar na barra do chefe, que fica no meio.
      else if (touchLayout && coop) boxTr(label, 144);
      else if (portrait && !solo) boxTr(label, reserve ? 186 : W / 2 - 120 - (ax + labelGap) * (right ? 0 : 1) - (right ? W - ax + labelGap : 0));
      this.slots.push({ avatar, label, current: p.char, baseScale: scale });
      // Caveiras 3× (5× em pé); a primeira fica com o centro meia caveira depois do nome.
      if (solo) this.lives = { x: ax + labelGap + (portrait ? 27 : 17), y: y + soloLift, s: portrait ? 5 : 3, step: portrait ? 54 : 38, font: soloFont, menuGap: portrait, few: touchLayout };
    });

    // Indicador de cenários (o do meio é o central).
    const gap = portrait || sp ? 44 : 30;
    const x0 = sp ? W - 70 - (screens - 1) * gap : W / 2 - ((screens - 1) * gap) / 2;
    const dotS = portrait || sp ? 4 : 3;
    // Fundo escuro atrás da fileira: teia do teto e nuvem clara não apagam os pontos (em pé a faixa já é escura).
    if (!portrait && !sp) {
      const [px, pw] = [Math.round(x0) - 21, (screens - 1) * gap + 42];
      scene.add.graphics().fillStyle(0x10223a, 0.6).fillRect(px, 11, pw, 30).fillRect(px + 3, 8, pw - 6, 3).fillRect(px + 3, 41, pw - 6, 3).setScrollFactor(0).setDepth(DEPTH.hud - 0.1);
    }
    for (let i = 0; i < screens; i++) {
      const big = i === Math.floor(screens / 2);
      const img = scene.add
        .image(Math.round(x0 + i * gap), sp ? 44 : portrait ? 34 + pad : 26, dotTexture(scene, big, undefined, dotS))
        .setScrollFactor(0)
        .setDepth(DEPTH.hud);
      this.dots.push({ img, big, s: dotS });
    }

    // Caixa de reserva: uma moldura de madeira (como as placas do jogo) logo depois do nome de
    // cada jogador, na mesma faixa do avatar — nunca no meio da tela (onde ficam os pontos e o MENU).
    if (reserve) {
      const rs = sp ? 6 : portrait ? (this.lives ? 7 : 6) : touchLayout ? 5 : small ? 3 : 4;
      const size = 18 * rs;
      // HUD no alto da tela: a etiqueta vai embaixo da caixa (em cima sairia da tela).
      const under = touchLayout || portrait;
      players.forEach((p, i) => {
        const slot = this.slots[i];
        if (!slot) return;
        const right = i === 1 && !sp;
        const gap = 22 + size / 2;
        // Dividido: entre o MENU (no meio) e os pontos dos cenários.
        const bx = sp ? 860 : right ? slot.label.x - slot.label.width - gap : slot.label.x + slot.label.width + gap;
        // Solo: no meio do bloco (nome em cima, vidas embaixo); `placeLives` a empurra depois das vidas.
        const by = this.lives ? y : slot.label.y;
        // Moldura de madeira em pixel (18×18 de arte), faixa na cor do jogador embaixo.
        const g = scene.add.image(0, 0, reserveTexture(scene, p.color, rs));
        const h = size / 2;
        const item = scene.add.image(0, 0, '__DEFAULT').setVisible(false);
        const text = (t: string, color: string, below: boolean) =>
          scene.add
            .text(0, below ? h + 4 : -h - 4, t, { fontFamily: FONT, fontSize: fpx(portrait ? 20 : 13, 11.4), color, stroke: '#10223a', strokeThickness: 5 })
            .setOrigin(0.5, below ? 0 : 1);
        const tag = text('RESERVA', '#fff7dc', under);
        const key = text(reserve.labels[i] ?? '', '#ffe066', true).setVisible(false);
        const list: Phaser.GameObjects.GameObject[] = [g, item, tag, key];
        let hint: Phaser.GameObjects.Graphics | undefined;
        if (under) boxTr(tag, size + (portrait && this.lives ? 120 : 40));
        // Não coube em 11 px (ou não há lugar): um desenho dentro da caixa vazia no lugar da palavra.
        if (sp || (under && parseFloat(String(tag.style.fontSize)) * cssScale() < 10.9)) {
          tag.setVisible(false);
          hint = reserveHint(scene, rs);
          list.push(hint);
        }
        const box = scene.add.container(bx, by, list).setScrollFactor(0).setDepth(DEPTH.hud).setSize(size, size);
        box.setInteractive({ useHandCursor: true }).on('pointerdown', () => reserve.drop(i));
        // Alvo do dedo maior que o desenho; no dividido, na altura da faixa (140 px).
        const tw = tapSize(size, 44);
        const th = sp ? Math.min(148, tw) : tw;
        (box.input!.hitArea as Phaser.Geom.Rectangle).setTo((size - tw) / 2, (size - th) / 2, tw, th);
        this.boxes[i] = { box, item, key, tag, hint, size, hole: 10 * rs };
      });
    }

    this.goText = scene.add
      .text(sp ? W - 160 : W / 2, sp ? 106 : touchLayout ? 128 : portrait ? 212 + pad : 74, '', {
        fontFamily: FONT,
        // Solo (R4-01): nenhum texto do HUD passa de 30 px.
        fontSize: fpx(solo ? 30 : 40, 11.4),
        color: '#fff7dc',
        stroke: '#10223a',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setVisible(false);
    if (sp) this.centeredGo = true;

    // Retrato de Pico/Bolota: a arte do coop pode chegar depois do HUD (carregada sob demanda).
    if (coop) {
      const onAdd = (key: string): void => {
        if (key !== 'pico_avatar' && key !== 'bolota_avatar') return;
        this.slots.forEach((slot, i) => slot && slot.avatar.active && slot.avatar.setTexture(this.avatarKey(i, slot.current)));
      };
      scene.textures.on(Phaser.Textures.Events.ADD, onAdd);
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.textures.off(Phaser.Textures.Events.ADD, onAdd));
    }

    if (split) {
      // Junta tudo numa faixa e posiciona/gira (o P2 vê de ponta-cabeça, do outro lado da mesa).
      const made = scene.children.list.slice(before);
      scene.add.container(split.x, split.y, made).setRotation(split.rotation).setDepth(DEPTH.hud);
    }
  }

  /** Este jogador é o Ossian de quem está no aparelho: o retrato acompanha a roupa (só desenho). */
  dressAs(player: number): void {
    const a = this.slots[player]?.avatar;
    if (a) dress(a);
  }

  /**
   * Retrato do jogador: no coop, na forma-base (goblin do P1, gnomo do P2), o de Pico/Bolota se já
   * existir; variante sem retrato próprio usa o do personagem base recolorido; senão o de sempre.
   */
  private avatarKey(player: number, char: CharId): string {
    const coopBase = this.coop ? COOP_AVATAR[player] : undefined;
    if (coopBase && char === coopBase[0] && this.scene.textures.exists(coopBase[1])) return coopBase[1];
    const base = CHARS[char]?.base;
    const own = this.scene.textures.exists(`${char}_avatar`);
    return own || !base ? `${char}_avatar` : variantTexture(this.scene, `${base}_avatar`, char, 0);
  }

  /**
   * Solo (R4-01): onde pôr a fileira de vidas (centro da 1ª caveira, escala, passo e fonte do "x ∞").
   * `few`: pouco lugar até a barra do chefe, mais de 3 vidas viram "caveira x N".
   * Fora do solo, undefined (as vidas ficam no canto de cima, como antes).
   */
  livesSpot(): { x: number; y: number; s: number; step: number; font: number; few: boolean } | undefined {
    return this.lives;
  }

  /**
   * Solo: as vidas ocupam `width` px a partir do começo da fileira; a RESERVA vai logo depois do
   * bloco (nome ou vidas, o que for mais largo). Em pé, se ela fosse encostar no MENU, fica onde era.
   */
  placeLives(width: number): void {
    const L = this.lives;
    const b = this.boxes[0];
    const slot = this.slots[0];
    if (!L || !b || !slot) return;
    const left = slot.label.x;
    const bx = left + Math.max(slot.label.width, L.x - left + width) + 22 + b.size / 2;
    b.box.setX(L.menuGap && bx + b.size / 2 > W / 2 - 120 ? W / 2 + 150 + b.size / 2 : bx);
    // No toque deitado, este bloco divide o alto da tela com a ação: o balão de fala desvia dele.
    if (L.few) {
      const half = Math.max(b.size, b.tag.visible ? b.tag.width : 0) / 2;
      hudCorner.right = b.box.x + half;
      hudCorner.bottom = b.box.y + b.size / 2 + (b.tag.visible && b.tag.y > 0 ? b.tag.height + 4 : 0);
    }
  }

  /** Troca o avatar com uma animação de "pop". */
  setChar(player: number, char: CharId): void {
    const slot = this.slots[player];
    if (!slot || slot.current === char) return;
    slot.current = char;
    slot.avatar.setTexture(this.avatarKey(player, char));
    this.scene.tweens.add({
      targets: slot.avatar,
      scale: { from: slot.baseScale * 1.4, to: slot.baseScale },
      duration: 280,
      ease: 'Back.easeOut',
    });
  }

  /** Mostra o item guardado (ou esvazia a caixa). */
  setReserve(player: number, kind: ItemId | undefined): void {
    const b = this.boxes[player];
    if (!b || b.kind === kind) return;
    b.kind = kind;
    const keyOn = !!kind && !!b.key.text;
    b.key.setVisible(keyOn);
    // Com as duas embaixo da caixa, a tecla toma o lugar da palavra enquanto há item.
    if (b.tag.originY === 0 && !b.hint) b.tag.setVisible(!keyOn);
    b.hint?.setVisible(!kind);
    if (!kind) {
      b.item.setVisible(false);
      return;
    }
    b.item.setTexture(ITEM_TEXTURE[kind], 0).setVisible(true).setAngle(kind === 'harpoon' ? 45 : 0);
    const fit = (b.hole - 4) / Math.max(b.item.frame.width, b.item.frame.height);
    b.item.setScale(fit * (kind === 'harpoon' ? 1.25 : 1));
    this.scene.tweens.add({ targets: b.item, scale: { from: fit * 1.6, to: b.item.scale }, duration: 260, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: b.box, scale: { from: 1.2, to: 1 }, duration: 260, ease: 'Back.easeOut' });
  }

  setScreen(index: number, color = 0xfff7dc): void {
    this.dots.forEach((d, i) => d.img.setTexture(dotTexture(this.scene, d.big, i === index ? color : undefined, d.s)));
  }

  /** Seta "VAI" de quem tem a vez (versus) ou para onde seguir (história). */
  setGo(dir: -1 | 0 | 1, color: string): void {
    if (dir === 0) {
      this.goText.setVisible(false);
      return;
    }
    this.goText.setText(dir > 0 ? 'VAI  ➜' : '⬅  VAI').setColor(color);
    if (!this.centeredGo) this.goText.setX(dir > 0 ? W - 170 : 170);
    this.goText.setVisible(Math.floor(this.scene.time.now / 300) % 2 === 0);
  }

  setVisible(v: boolean): void {
    for (const s of this.slots) {
      if (!s) continue;
      s.avatar.setVisible(v);
      s.label.setVisible(v);
    }
    this.dots.forEach((d) => d.img.setVisible(v));
    this.discs.forEach((d) => d.setVisible(v));
    this.boxes.forEach((b) => b?.box.setVisible(v));
    if (!v) this.goText.setVisible(false);
  }
}

const INK = 0x1d1a2b;

/** Coop: forma-base de cada jogador e o retrato de Pico/Bolota (texturas de `coopart.ts`). */
const COOP_AVATAR: ReadonlyArray<readonly [CharId, string]> = [
  ['goblin', 'pico_avatar'],
  ['gnome', 'bolota_avatar'],
];

/** Tons (luz, base, sombra) das cores dos jogadores, iguais a `PLAYER_TONES` (`coopart.ts`). */
const TONES: Record<number, readonly [number, number, number]> = {
  0x2f86e0: [0x6fb4ff, 0x2f86e0, 0x1f4f99],
  0xe5463a: [0xff8a6e, 0xe5463a, 0x8f2430],
};

function mix(c: number, to: number, k: number): number {
  const ch = (sh: number) => Math.round(((c >> sh) & 255) * (1 - k) + ((to >> sh) & 255) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

function tones(color: number): readonly [number, number, number] {
  return TONES[color] ?? [mix(color, 0xffffff, 0.35), color, mix(color, 0x000000, 0.4)];
}

function frames(scene: Phaser.Scene, key: string, list: Px[], s: number): void {
  const w = list[0].w * s;
  const h = list[0].h * s;
  const tex = scene.textures.createCanvas(key, w * list.length, h)!;
  list.forEach((p, i) => {
    p.draw(tex.getContext(), i * w, 0, s);
    tex.add(i, 0, i * w, 0, w, h);
  });
  tex.refresh();
}

/**
 * `hud_disc_p{n}` (38×38 de arte): disco em degraus na cor do jogador, luz em crescente no alto à
 * esquerda, sombra embaixo à direita, aro escuro e contorno. Quadro 0 normal, 1 aceso (pulso).
 * Escala 4 (`hud_disc_p{n}`), 3 e 5 com sufixo `_s3`/`_s5` para os outros tamanhos de HUD.
 */
function discTexture(scene: Phaser.Scene, color: number, s: number): string {
  const n = color === 0xe5463a ? 2 : color === 0x2f86e0 ? 1 : color.toString(16);
  const key = `hud_disc_p${n}${s === 4 ? '' : `_s${s}`}`;
  if (scene.textures.exists(key)) return key;
  const [lt, base, dk] = tones(color);
  const make = (lit: boolean): Px => {
    const p = new Px(38, 38);
    const c = 18.5;
    const d = (x: number, y: number, cx: number, cy: number) => Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    for (let y = 0; y < 38; y++)
      for (let x = 0; x < 38; x++) {
        const r = d(x, y, c, c);
        if (r > 18) continue;
        if (r > 17) p.set(x, y, INK);
        else if (r > 15.6) p.set(x, y, 0x10223a);
        else if (d(x, y, c - 2.5, c - 2.5) > 13.6) p.set(x, y, lit ? mix(base, 0x000000, 0.15) : dk);
        else if (d(x, y, c + 3, c + 3) > 15.4) p.set(x, y, lit ? mix(lt, 0xffffff, 0.45) : lt);
        else p.set(x, y, lit ? lt : base);
      }
    return p;
  };
  frames(scene, key, [make(false), make(true)], s);
  return key;
}

/**
 * Ponto do indicador de cenários: `hud_dot` 6×6 (o do meio `hud_dot_big` 8×8) de arte, aro creme
 * com sombra, miolo escuro; aceso (`_on`, ou `_on_<cor>` no versus) com o miolo na cor e 1 px de luz.
 */
function dotTexture(scene: Phaser.Scene, big: boolean, on: number | undefined, s: number): string {
  const tag = on === undefined ? '' : on === 0xfff7dc ? '_on' : `_on_${on.toString(16)}`;
  const key = `hud_dot${big ? '_big' : ''}${tag}${s === 3 ? '' : `_s${s}`}`;
  if (scene.textures.exists(key)) return key;
  const n = big ? 8 : 6;
  const k = big ? 2 : 1;
  const p = new Px(n, n);
  const inMask = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && Math.min(x, n - 1 - x) + Math.min(y, n - 1 - y) >= k;
  const outer = (x: number, y: number) => inMask(x, y) && (!inMask(x - 1, y) || !inMask(x + 1, y) || !inMask(x, y - 1) || !inMask(x, y + 1));
  const ring = (x: number, y: number) => !outer(x, y) && (outer(x - 1, y) || outer(x + 1, y) || outer(x, y - 1) || outer(x, y + 1));
  const fill = on ?? 0x10223a;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (!inMask(x, y)) continue;
      if (outer(x, y)) p.set(x, y, INK);
      else if (ring(x, y)) p.set(x, y, x + y < n - 1 ? 0xfff7dc : 0xc8bca4);
      else p.set(x, y, fill);
    }
  if (on !== undefined) p.set(k + 1, k + 1, on === 0xfff7dc ? 0xffffff : mix(on, 0xffffff, 0.45));
  p.toTexture(scene, key, s);
  return key;
}

/** Desenho da caixa vazia quando a palavra RESERVA não cabe: seta que guarda numa bandeja. */
function reserveHint(scene: Phaser.Scene, s: number): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics().fillStyle(0xfff7dc, 0.75);
  const px = (x: number, y: number, w: number, h: number) => g.fillRect(x * s, y * s, w * s, h * s);
  px(-0.5, -4, 1, 3);
  px(-2.5, -1, 5, 1);
  px(-1.5, 0, 3, 1);
  px(-0.5, 1, 1, 1);
  px(-4, 1, 1, 3);
  px(3, 1, 1, 3);
  px(-4, 3, 8, 1);
  return g;
}

/**
 * `hud_reserve_p{n}` (18×18 de arte): moldura de madeira com cantos em degrau, luz em cima à
 * esquerda, fundo `0x3a2412` sólido, pregos nos cantos e a faixa na cor do jogador embaixo.
 */
function reserveTexture(scene: Phaser.Scene, color: number, s: number): string {
  const n = color === 0xe5463a ? 2 : color === 0x2f86e0 ? 1 : color.toString(16);
  const key = `hud_reserve_p${n}${s === 4 ? '' : `_s${s}`}`;
  if (scene.textures.exists(key)) return key;
  const N = 18;
  const p = new Px(N, N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const ex = Math.min(x, N - 1 - x);
      const ey = Math.min(y, N - 1 - y);
      if (ex + ey < 2) continue;
      const d = Math.min(ex, ey, ex + ey - 2);
      const lit = x + y < N - 1;
      p.set(x, y, d === 0 ? INK : d === 1 ? (lit ? 0xc89858 : 0x9a6a36) : d === 2 ? (lit ? 0x9a6a36 : 0x5a3a1c) : d === 3 ? 0x5a3a1c : 0x3a2412);
    }
  for (const [x, y] of [[3, 1], [14, 1], [1, 3], [16, 3]]) p.set(x, y, 0x5a3a1c);
  for (const [x, y] of [[3, 16], [14, 16], [1, 14], [16, 14]]) p.set(x, y, 0x3a2412);
  const [lt, base] = tones(color);
  p.rect(5, 16, 8, 1, base);
  p.rect(5, 15, 8, 1, lt);
  p.toTexture(scene, key, s);
  return key;
}
