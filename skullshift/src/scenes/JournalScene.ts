import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, W } from '../config';
import type { DeviceId } from '../game/controls';
import { CRACKS, MEMORIES } from '../data/lore';
import { AREAS, areaCleared, areaOfLevel, areaTitle, areaUnlocked, levelIndex } from '../game/areas';
import { LEVELS } from '../game/level';
import { getCoins, giftsOf, hasAch, hasSeen, isDone, isFreePlay, isSecretDone, ownedUpgrades } from '../game/progress';
import { ABILITIES, hasAbility } from '../game/abilities';
import { UPGRADES } from '../game/upgrades';
import { sfx } from '../game/settings';
import { pillButton } from '../ui/devices';
import { hotkey, PAD } from '../ui/hotkey';
import { cssScale, legible } from '../ui/fit';
import { modeHint, wrapFit } from '../ui/boxtext';
import { boxTr, noTr, tr, trf } from '../i18n';
import { backdrop } from '../ui/backdrop';
import { ACHIEVEMENTS, achDesc } from '../game/achievements';

const legible11 = (n: number): number => legible(n, 11.3);

/**
 * Diário de Ossian: as memórias recuperadas (dá para rever cada uma), o progresso de cada mundo
 * (fases, presentes, área bônus e rei) e o que a caveira já carrega (ouro, aprimoramentos,
 * habilidades). Abre pelo mapa do mundo (botão DIÁRIO ou tecla L).
 */
export class JournalScene extends Phaser.Scene {
  lastData: { devices?: DeviceId[]; area?: string; page?: number; item?: number; mem?: number } = {};
  /** Em tela pequena cada página se divide em várias: qual está aberta e quantas são. */
  private sub = 0;
  private subs = 1;
  /** Quantos itens cabem por subpágina (para reencontrar o lugar depois de girar). */
  private per = 1;

  constructor() {
    super('journal');
  }

  init(data: { devices?: DeviceId[]; area?: string; page?: number; item?: number; mem?: number }): void {
    this.lastData = data;
    this.mems = [];
    this.memSel = data.mem ?? 0;
    this.sub = 0;
    this.subs = 1;
    this.per = 1;
    this.prevPad = { a: true, b: true, l: true, r: true, u: true, d: true, lb: true, rb: true };
  }

  /** Girou a tela: a mesma página, no mesmo item, com a mesma memória marcada. */
  keep(): object {
    return { page: this.page, item: this.sub * this.per, mem: this.memSel };
  }

  private get page(): number {
    return this.lastData.page ?? 0;
  }

  create(): void {
    const P = VIEW.portrait;
    const HH = this.scale.height;
    // Páginas: 0 diário, 1 sonhos (rachaduras), 2 conquistas. Em pé, os botões ficam lado a lado no rodapé.
    const page = this.page;
    const { top } = backdrop(this, ['DIÁRIO DE OSSIAN', 'SONHOS', 'CONQUISTAS'][page]);
    const foot = P ? HH - 110 : 675;
    // Tela pequena deitada: letra maior e páginas em vez de tudo junto.
    const small = !P && cssScale() < 0.95;
    if (page === 1) this.drawDreams(top, small);
    else if (page === 2) this.drawAchievements(top, small);
    else if (P) this.diaryPortrait(top);
    else if (small) this.diarySmall();
    else this.diaryWide();

    const next = ['SONHOS ▶', 'CONQUISTAS ▶', '◀ DIÁRIO'][page];
    const section = () => this.open(page + 1);
    hotkey(this, pillButton(this, P ? W / 2 - 270 : W - 150, P ? foot : 52, next, section, 260, 0xffe066).setScale(P ? 1.8 : small ? 0.9 : 0.7).setDepth(5), 'TAB', PAD.RB);
    hotkey(this, pillButton(this, P ? W / 2 + 290 : W / 2, foot, '◀  MAPA', () => this.back(), 220).setScale(P ? 1.8 : 0.85), 'ESC', PAD.B);
    if (this.subs > 1) {
      const y = P ? HH - 270 : foot;
      const x = P ? W / 2 : W - 200;
      const dx = P ? 260 : 110;
      pillButton(this, x - dx, y, '◀', () => this.go(-1), P ? 140 : 100, 0xbfe9ff).setScale(P ? 1.7 : 0.85);
      this.add.text(x, y, `${this.sub + 1}/${this.subs}`, { fontFamily: FONT, fontSize: P ? '62px' : '30px', color: '#fff7dc', stroke: '#10223a', strokeThickness: 7 }).setOrigin(0.5);
      pillButton(this, x + dx, y, '▶', () => this.go(1), P ? 140 : 100, 0xbfe9ff).setScale(P ? 1.7 : 0.85);
    }

    const kb = this.input.keyboard!;
    kb.on('keydown-RIGHT', () => this.go(1));
    kb.on('keydown-LEFT', () => this.go(-1));
    kb.on('keydown-TAB', section);
    for (const k of ['ESC', 'L']) kb.on(`keydown-${k}`, () => this.back());
    // Enter abre a memória escolhida (sem nenhuma vista, volta ao mapa como antes).
    kb.on('keydown-ENTER', () => this.confirm());
    for (const k of ['UP', 'W']) kb.on(`keydown-${k}`, () => this.vertical(-1));
    for (const k of ['DOWN', 'S']) kb.on(`keydown-${k}`, () => this.vertical(1));
  }

  /** Altura do rodapé em pé: os dois botões e, com subpáginas, a fileira ◀ 2/3 ▶. */
  private footTop(paged: boolean): number {
    return VIEW.portrait ? this.scale.height - (paged ? 360 : 200) : 636;
  }

  /** Divide `n` itens em páginas de `per` e devolve a fatia aberta. */
  private slice(n: number, per: number): [number, number] {
    this.per = Math.max(1, per);
    this.subs = Math.max(1, Math.ceil(n / this.per));
    this.sub = Phaser.Math.Clamp(Math.floor((this.lastData.item ?? 0) / this.per), 0, this.subs - 1);
    return [this.sub * this.per, Math.min(n, (this.sub + 1) * this.per)];
  }

  /** Altura (px do jogo) que o maior destes textos, já traduzidos, ocupa nesta largura. */
  private tallest(texts: string[], font: string, size: number, w: number): number {
    const t = noTr(this.add.text(0, 0, '', { fontFamily: font, fontSize: `${size}px`, wordWrap: { width: w } }));
    const h = Math.max(...texts.map((v) => t.setText(v).height));
    t.destroy();
    return h;
  }

  // ---------- página 0: memórias, mundos e o que a caveira carrega ----------

  private heading(x: number, y: number, text: string, size: number): void {
    this.add.text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color: '#ffe066', stroke: '#10223a', strokeThickness: 7 });
  }

  /** Grade 3x3 das memórias: tocar numa já vista a mostra de novo. */
  private memories(x0: number, y0: number, cw: number, ch: number, gap: number, size: number, num: number): void {
    MEMORIES.forEach((m, i) => {
      const seen = hasSeen(`memory-${i + 1}`) || isFreePlay();
      const x = x0 + (i % 3) * (cw + 12);
      const y = y0 + Math.floor(i / 3) * (ch + gap);
      const g = this.add.graphics();
      g.fillStyle(0x10223a, 1).fillRoundedRect(x - 3, y - 3, cw + 6, ch + 6, 10);
      g.fillStyle(seen ? 0xd9b478 : 0x2a3446, 1).fillRoundedRect(x, y, cw, ch, 8);
      const n = this.add.text(x + 10, y + (num > 20 ? 4 : 8), `${i + 1}`, { fontFamily: FONT, fontSize: `${num}px`, color: seen ? '#5a3a1c' : '#5f6b7c' });
      const t = this.add
        .text(x + cw / 2, y + ch / 2 + 6, seen ? m.title : '???', { fontFamily: FONT, fontSize: `${size}px`, color: seen ? '#3a2412' : '#6a7888', align: 'center', wordWrap: { width: cw - 20 } })
        .setOrigin(0.5);
      // Letra maior: o título fica ao lado do número, nunca em cima dele.
      if (num > 20) wrapFit(t.setPosition(x + (cw + n.width) / 2, y + ch / 2), cw - n.width - 34, ch - 12, size);
      if (!seen) return;
      // Rever a memória (volta para o mapa do mundo depois). Sem clicar: ▲ ▼ escolhe, Enter / A abre.
      this.mems.push({ n: i + 1, x, y, w: cw, h: ch });
      this.add
        .zone(x + cw / 2, y + ch / 2, cw, ch)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.openMemory(i + 1));
    });
    this.memSel = Phaser.Math.Clamp(this.memSel, 0, Math.max(0, this.mems.length - 1));
    this.memRing = this.add.graphics().setDepth(4);
    this.drawMemSel();
  }

  /** Números de um mundo: fases, presentes, área bônus e rei. */
  private worldRow(a: (typeof AREAS)[number]) {
    const t = areaTitle(a);
    const levels = a.levels.map((id) => LEVELS.find((l) => l.id === id)).filter((l) => !!l);
    const done = levels.filter((l) => isDone(l!.id)).length;
    const giftsMax = levels.filter((l) => l!.puzzle).length * 3;
    const gifts = levels.reduce((n, l) => n + (l!.puzzle ? giftsOf(l!.id).length : 0), 0);
    const bonus = LEVELS.find((l) => l.bonus?.area === a.id);
    // (sem "✓": a fonte do jogo não tem esse símbolo e ele sumia)
    const bonusTxt = bonus ? (isSecretDone(bonus.id) ? 'bônus feito' : 'bônus —') : '';
    return { t, open: areaUnlocked(a), done, total: levels.length, gifts, giftsMax, bonusTxt, king: areaCleared(a) ? 'rei vencido' : 'rei —' };
  }

  private worldCard(x: number, y: number, w: number, h: number, color: number, open: boolean): void {
    const g = this.add.graphics();
    g.fillStyle(0x10223a, 0.9).fillRoundedRect(x, y, w, h, 8);
    g.fillStyle(open ? color : 0x3a4656, 1).fillRect(x, y, 8, h);
  }

  /** Cartão de um mundo em duas linhas: nome e rei; fases, presentes e bônus. */
  private worldTwoLines(a: (typeof AREAS)[number], x: number, y: number, w: number, h: number, size: number): void {
    const r = this.worldRow(a);
    this.worldCard(x, y, w, h, r.t.color, r.open);
    const mid = y + h / 2;
    if (!r.open) return void this.add.text(x + 24, mid, '???', { fontFamily: FONT, fontSize: `${size}px`, color: '#6a7888' }).setOrigin(0, 0.5);
    const king = this.add.text(x + w - 18, mid - 2, r.king, { fontFamily: BODY_FONT, fontSize: `${size}px`, color: r.king === 'rei vencido' ? '#ffe066' : '#9fb4c8' }).setOrigin(1, 1);
    boxTr(king, w * 0.36);
    const name = noTr(this.add.text(x + 24, mid - 2, '', { fontFamily: FONT, fontSize: `${size}px`, color: '#fff7dc' }).setOrigin(0, 1)).setText(tr(r.t.name).toUpperCase());
    boxTr(name, w - king.width - 60);
    const stats = [trf('{0}/{1} fases  ·  {2}/{3} presentes', r.done, r.total, r.gifts, r.giftsMax), r.bonusTxt ? tr(r.bonusTxt) : ''].filter(Boolean).join('  ·  ');
    boxTr(noTr(this.add.text(x + 24, mid + 2, '', { fontFamily: BODY_FONT, fontSize: `${size}px`, color: '#d8e4f0' })).setText(stats), w - 40);
  }

  /** Mundo numa linha só (computador e tablet). */
  private worldOneLine(a: (typeof AREAS)[number], x: number, y: number, w: number, h: number, size: number): void {
    const r = this.worldRow(a);
    this.worldCard(x, y, w, h, r.t.color, r.open);
    const txt = r.open ? `${r.t.name.toUpperCase()}  ·  ${r.done}/${r.total} fases  ·  ${r.gifts}/${r.giftsMax} presentes  ·  ${r.bonusTxt}  ·  ${r.king}` : '???';
    const line = this.add.text(x + 22, y + h / 2, txt, { fontFamily: BODY_FONT, fontSize: `${size}px`, color: r.open ? '#fff7dc' : '#6a7888' }).setOrigin(0, 0.5);
    if (line.width > w - 36) line.setScale((w - 36) / line.width);
  }

  private carried(y: number, size: number, w: number): Phaser.GameObjects.Text {
    const abil = ABILITIES.filter((a) => hasAbility(a.id)).map((a) => a.name);
    const ups = UPGRADES.filter((u) => ownedUpgrades().includes(u.id)).map((u) => u.name);
    return this.add
      .text(W / 2, y, `OURO: ${getCoins()}   ·   HABILIDADES: ${abil.length ? abil.join(', ') : 'nenhuma'}\nAPRIMORAMENTOS: ${ups.length ? ups.join(', ') : 'nenhum (veja o Empório)'}`, {
        fontFamily: BODY_FONT,
        fontSize: `${size}px`,
        color: '#fff7dc',
        align: 'center',
        lineSpacing: 6,
        wordWrap: { width: w },
      })
      .setOrigin(0.5, 0);
  }

  private memHint(x: number, y: number, size: number): Phaser.GameObjects.Text {
    const t = this.add.text(x, y, '', { fontFamily: BODY_FONT, fontSize: `${size}px`, color: '#9fb4c8' }).setOrigin(0.5);
    // Sem memória vista não há o que rever.
    if (!this.mems.length) return t;
    return modeHint(t, { kb: '▲ ▼ escolhe  ·  Enter revê', pad: '▲ ▼ escolhe  ·  A revê', touch: 'Toque numa memória para rever.' });
  }

  /** Computador: memórias à esquerda, mundos à direita, tudo numa página. */
  private diaryWide(): void {
    this.heading(50, 110, 'MEMÓRIAS', 24);
    this.memories(50, 150, 180, 70, 10, 15, 18);
    this.heading(640, 110, 'MUNDOS', 24);
    AREAS.forEach((a, i) => this.worldOneLine(a, 640, 150 + i * 44, 590, 38, 14));
    this.carried(560, 16, 1180);
    this.memHint(W / 2, 622, 14);
  }

  /** Celular deitado: memórias numa subpágina, mundos na outra. */
  private diarySmall(): void {
    const size = legible(18);
    const [from] = this.slice(2, 1);
    if (from === 0) {
      this.heading(50, 100, 'MEMÓRIAS', legible(24));
      const c = this.carried(0, size, 1130);
      wrapFit(c, 1130, 130, size);
      c.setY(632 - c.height);
      this.memories(50, 144, 385, Math.min(130, (c.y - 144 - 14) / 3 - 10), 10, legible(22), legible11(20));
      this.memHint(270, 675, size);
      return;
    }
    this.heading(50, 100, 'MUNDOS', legible(24));
    const rows = Math.ceil(AREAS.length / 2);
    const rowH = (636 - 144) / rows;
    AREAS.forEach((a, i) => this.worldTwoLines(a, 50 + (i % 2) * 596, 144 + Math.floor(i / 2) * rowH, 584, rowH - 8, size));
  }

  /** Em pé: tudo numa página quando cabe; senão, memórias numa e mundos na outra. */
  private diaryPortrait(top: number): void {
    const low = this.scale.height < 2000;
    const size = legible(28);
    const head = low ? 64 : 84;
    const title = low ? 38 : 56;
    const c = this.carried(0, size, 1150);
    const hint = size * 1.2 + 30;
    const memH = low ? 100 : 140;
    const two = Math.round(size * 2.55) + 14;
    const rowH = low ? 60 : two + 8;
    const n = AREAS.length;
    const need = (memH + 10) * 3 + rowH * n + head * 2 + 60 + c.height + hint;
    const room = this.footTop(false) - top - need;
    if (room >= 0) {
      // A sobra de altura vira cartão e linha maiores.
      const mh = memH + Math.min(60, (room * 0.3) / 3);
      const rh = rowH + Math.min(50, (room * 0.6) / n);
      this.heading(50, top, 'MEMÓRIAS', title);
      this.memories(50, top + head, 385, mh, 10, legible(34), legible11(28));
      const wy = top + head + (mh + 10) * 3 + 24;
      this.heading(50, wy, 'MUNDOS', title);
      AREAS.forEach((a, i) => (low ? this.worldOneLine(a, 50, wy + head + i * rh, W - 100, rh - 6, size) : this.worldTwoLines(a, 50, wy + head + i * rh, W - 100, rh - 8, size)));
      c.setY(wy + head + rh * n + 24);
      this.memHint(W / 2, this.footTop(false) - hint * 0.45, size);
      return;
    }
    const [from] = this.slice(2, 1);
    const bottom = this.footTop(true);
    if (from === 0) {
      this.heading(50, top, 'MEMÓRIAS', title);
      const mh = Math.min(300, (bottom - top - head - c.height - hint - 40) / 3 - 14);
      this.memories(50, top + head, 385, mh, 14, legible(38), legible11(28));
      c.setY(top + head + (mh + 14) * 3 + 26);
      this.memHint(W / 2, bottom - hint * 0.5, size);
      return;
    }
    c.destroy();
    this.heading(50, top, 'MUNDOS', title);
    const rh = Math.min(210, (bottom - top - head) / n);
    AREAS.forEach((a, i) => this.worldTwoLines(a, 50, top + head + i * rh, W - 100, rh - 10, size));
  }

  // ---------- página 1: sonhos ----------

  /** Contagem no alto da página: no canto do título quando a tela é baixa. */
  private count(text: string, top: number, small: boolean): number {
    const P = VIEW.portrait;
    const size = P ? legible(34) : small ? legible(20) : 18;
    const t = this.add.text(P || !small ? W / 2 : 50, P ? top + size * 0.7 : small ? 52 : top + 9, text, { fontFamily: FONT, fontSize: `${size}px`, color: '#ffe066', stroke: '#10223a', strokeThickness: 6 }).setOrigin(P || !small ? 0.5 : 0, 0.5);
    if (P || !small) return top + (P ? size * 1.4 + 20 : 28);
    wrapFit(t, 330, 80, size);
    return top;
  }

  /**
   * Sonhos: cada memória que o Xamã plantou no prólogo, ao lado do que o mundo de verdade mostrou
   * (a rachadura). O que ainda não foi visto aparece como ???.
   */
  private drawDreams(top: number, small: boolean): void {
    const P = VIEW.portrait;
    const low = P && this.scale.height < 2000;
    const list = Object.entries(CRACKS).map(([id, c]) => {
      const a = areaOfLevel(levelIndex(id));
      const seen = hasSeen(`crack-${id}`) || isFreePlay();
      return {
        area: a ? areaTitle(a) : undefined,
        seen,
        // Já traduzidos aqui (o texto do sonho/rachadura entra no molde inteiro).
        dream: isDone(c.dream) || isFreePlay() ? trf('Sonho: {0}', tr(c.said)) : tr('Sonho: ???'),
        out: seen ? trf('Lá fora: {0}', tr(c.text)) : tr('Lá fora: ???'),
      };
    });
    const found = Object.keys(CRACKS).filter((id) => hasSeen(`crack-${id}`)).length;
    const y0 = this.count(trf('Rachaduras encontradas: {0}/{1}', found, list.length), top, small);
    const w = W - 80;
    const x = 40;
    const half = P ? w : (w - 200) / 2;
    const size = P ? (low ? 22 : legible(30)) : small ? legible(16) : 12.5;
    const nameSize = P ? (low ? 24 : legible(32)) : small ? legible(17, 11.3) : 15;
    const nameH = P ? nameSize * 1.35 : 0;
    // Quantos cabem, pela explicação mais comprida; no máximo 5 por página no celular.
    const hs = list.map((l) => {
      const [a, b] = [l.dream, l.out].map((v) => this.tallest([v], BODY_FONT, size, P ? w - 44 : half - 20));
      return P ? a + b + nameH + (low ? 18 : 34) : Math.max(a, b) + 14;
    });
    const wide = !P && !small;
    const fits = (paged: boolean) => Math.floor((this.footTop(paged) - y0) / Math.max(...hs));
    const per = wide || fits(false) >= list.length ? list.length : Phaser.Math.Clamp(fits(true), 2, 5);
    const [from, to] = this.slice(list.length, per);
    const bottom = wide ? 624 : this.footTop(this.subs > 1);
    const rowH = wide ? (this.scale.height - 128 - 96) / per : Math.min((bottom - y0) / per, Math.max(...hs) * 1.35);
    list.slice(from, to).forEach((l, i) => {
      const y = y0 + i * rowH;
      const h = rowH - (P ? 12 : 6);
      const g = this.add.graphics();
      g.fillStyle(0x10223a, 0.92).fillRoundedRect(x, y, w, h, 8);
      g.fillStyle(l.area?.color ?? 0x3a4656, 1).fillRect(x, y, 8, h);
      const line = (tx: number, ty: number, text: string, color: string, ww: number) => noTr(this.add.text(tx, ty, '', { fontFamily: BODY_FONT, fontSize: `${size}px`, color, wordWrap: { width: ww } })).setText(text);
      const name = l.area ? tr(l.area.name).toUpperCase() : '';
      const outColor = l.seen ? '#ffe9b8' : '#6a7888';
      if (P) {
        // Nome, sonho e "lá fora" empilhados pela altura de cada um; a sobra vai para os vãos.
        const nm = boxTr(noTr(this.add.text(x + 26, 0, '', { fontFamily: FONT, fontSize: `${nameSize}px`, color: '#fff7dc' })).setText(name), w - 44);
        const d = line(x + 26, 0, l.dream, '#c8b8ff', w - 44);
        const o = line(x + 26, 0, l.out, outColor, w - 44);
        const gap = Math.max(2, (h - nm.height - d.height - o.height) / 4);
        nm.setY(y + gap);
        d.setY(nm.y + nm.height + gap);
        o.setY(d.y + d.height + gap);
        return;
      }
      const nm = noTr(this.add.text(x + 22, y + h / 2, '', { fontFamily: FONT, fontSize: `${nameSize}px`, color: '#fff7dc', wordWrap: { width: 170 } }).setOrigin(0, 0.5)).setText(name);
      const d = line(x + 200, y + h / 2, l.dream, '#c8b8ff', half - 20).setOrigin(0, 0.5);
      const o = line(x + 200 + half, y + h / 2, l.out, outColor, half - 10).setOrigin(0, 0.5);
      if (small) return void (wrapFit(nm, 170, h - 6, nameSize), wrapFit(d, half - 20, h - 4, size), wrapFit(o, half - 10, h - 4, size));
      for (const t of [nm, d, o]) if (t.height > rowH - 10) t.setScale((rowH - 10) / t.height);
    });
  }

  // ---------- página 2: conquistas ----------

  private drawAchievements(top: number, small: boolean): void {
    const P = VIEW.portrait;
    const low = P && this.scale.height < 2000;
    const got = ACHIEVEMENTS.filter((a) => hasAch(a.id)).length;
    const y0 = this.count(`${got}/${ACHIEVEMENTS.length} conquistadas`, top, small);
    const cols = P ? (low ? 3 : 1) : small ? 2 : 3;
    const cw = P ? (low ? 388 : W - 100) : small ? 590 : 388;
    const nameSize = P ? (low ? 23 : legible(32)) : small ? legible(18, 11.3) : 14;
    const size = P ? (low ? 22 : legible(30)) : small ? legible(16) : 12;
    const star = P && !low ? 84 : 48;
    const tw = cw - star - 12;
    const gap = P ? 10 : small ? 8 : 4;
    const maxH = this.tallest(ACHIEVEMENTS.map((a) => tr(a.name).toUpperCase()), FONT, nameSize, 9999) + this.tallest(ACHIEVEMENTS.map((a) => tr(achDesc(a, hasAch(a.id)))), BODY_FONT, size, tw) + (P ? 14 : 6);
    const n = ACHIEVEMENTS.length;
    const wide = !P && !small;
    // Uma página só quando todas cabem (computador e tablet em pé); senão, tantas fileiras quantas couberem.
    const fits = (paged: boolean) => Math.floor((this.footTop(paged) - y0 + gap) / (maxH + gap));
    const all = Math.ceil(n / cols);
    const rows = wide || low || fits(false) >= all ? all : Phaser.Math.Clamp(fits(true), 4, small ? 6 : 12);
    const [from, to] = this.slice(n, rows * cols);
    const ch = Math.min(P ? 190 : 92, (this.footTop(this.subs > 1) + (wide ? 4 : 0) - y0 + gap) / rows - gap);
    const x0 = W / 2 - (cols * (cw + 12) - 12) / 2;
    ACHIEVEMENTS.slice(from, to).forEach((a, i) => {
      const on = hasAch(a.id);
      const x = x0 + (i % cols) * (cw + 12);
      const y = y0 + Math.floor(i / cols) * (ch + gap);
      const g = this.add.graphics();
      g.fillStyle(0x10223a, 1).fillRoundedRect(x - 2, y - 2, cw + 4, ch + 4, 10);
      g.fillStyle(on ? 0xdcb06e : 0x243246, 1).fillRoundedRect(x, y, cw, ch, 8);
      this.add.image(x + star / 2, y + ch / 2, 'spark').setTint(on ? 0xffe066 : 0x4a586a).setScale(star > 60 ? 1.4 : 0.6);
      // Título e descrição empilhados pela altura de cada um: nunca um por cima do outro.
      const nm = boxTr(this.add.text(x + star, 0, on ? a.name.toUpperCase() : '???', { fontFamily: FONT, fontSize: `${nameSize}px`, color: on ? '#3a2412' : '#6a7888' }), tw);
      const d = this.add.text(x + star, 0, achDesc(a, on), { fontFamily: BODY_FONT, fontSize: `${size}px`, color: on ? '#5a3a1c' : '#7f8ea0', wordWrap: { width: tw }, lineSpacing: wide ? -2 : 0 });
      wrapFit(d, tw, ch - nm.height, size);
      const pad = (ch - nm.height - d.height) / 2;
      nm.setY(y + pad);
      d.setY(y + pad + nm.height);
    });
  }

  /** Outra página do diário (dá a volta); `last` abre no fim dela, para quem vem voltando. */
  private open(page: number, last = false): void {
    this.scene.restart({ ...this.lastData, page: Phaser.Math.Wrap(page, 0, 3), item: last ? 999 : 0, mem: 0 });
  }

  /** ◀ ▶: a subpágina seguinte e, depois da última, a página seguinte. */
  private go(d: number): void {
    const to = this.sub + d;
    if (to < 0 || to >= this.subs) return this.open(this.page + d, d < 0);
    this.scene.restart({ ...this.lastData, item: to * this.per, mem: 0 });
  }

  /** ▲ ▼: escolhe a memória; nas listas, passa a subpágina. */
  private vertical(d: number): void {
    if (this.mems.length) this.moveMem(d);
    else if (this.subs > 1) this.go(d);
  }

  private mems: Array<{ n: number; x: number; y: number; w: number; h: number }> = [];
  private memSel = 0;
  private memRing?: Phaser.GameObjects.Graphics;
  private prevPad = { a: true, b: true, l: true, r: true, u: true, d: true, lb: true, rb: true };

  private drawMemSel(): void {
    const g = this.memRing;
    const m = this.mems[this.memSel];
    if (!g || !g.scene) return;
    g.clear();
    if (!m) return;
    g.lineStyle(5, 0xffe066, 1).strokeRoundedRect(m.x - 6, m.y - 6, m.w + 12, m.h + 12, 12);
  }

  private moveMem(d: number): void {
    if (!this.mems.length) return;
    this.memSel = Phaser.Math.Wrap(this.memSel + d, 0, this.mems.length);
    sfx('select');
    this.drawMemSel();
  }

  private openMemory(n: number): void {
    sfx('select');
    this.scene.start('memory', { devices: this.lastData.devices, n, area: this.lastData.area });
  }

  private confirm(): void {
    const m = this.mems[this.memSel];
    if (m && this.page === 0) this.openMemory(m.n);
    else this.back();
  }

  private back(): void {
    this.scene.start('world', { devices: this.lastData.devices, area: this.lastData.area });
  }

  update(): void {
    const pad = this.input.gamepad?.gamepads.find((p) => p && p.connected);
    if (!pad) return;
    const b = (i: number) => !!pad.buttons[i]?.pressed;
    const ax = pad.axes[0]?.getValue() ?? 0;
    const ay = pad.axes[1]?.getValue() ?? 0;
    const st = { a: b(0), b: b(1), l: b(14) || ax < -0.5, r: b(15) || ax > 0.5, u: b(12) || ay < -0.5, d: b(13) || ay > 0.5, lb: b(4), rb: b(5) };
    const p = this.prevPad;
    this.prevPad = st;
    if (st.b && !p.b) return this.back();
    if (st.a && !p.a) return this.confirm();
    if (st.rb && !p.rb) return this.open(this.page + 1);
    if (st.lb && !p.lb) return this.open(this.page - 1);
    if (st.r && !p.r) return this.go(1);
    if (st.l && !p.l) return this.go(-1);
    if (st.u && !p.u) this.vertical(-1);
    if (st.d && !p.d) this.vertical(1);
  }
}
