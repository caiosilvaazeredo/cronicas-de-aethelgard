import { dress } from '../game/ossianskin';
import Phaser from 'phaser';
import { boxTr, noTr } from '../i18n';
import { say, setButtonDevice } from '../game/buttons';
import { memoryTheme, playMusic } from '../game/music';
import { BODY_FONT, FONT, PORTRAIT, VIEW, W, wantsTouchControls } from '../config';
import { ENDING_CHOSEN, ENDING_FREE, ENDING_HOME, canFreeChosen, chapterFor, SPEAKER_NAME, type Line, type Speaker } from '../data/lore';
import { completeLevel, hasSeen, markSeen, setEnding, unmarkSeen } from '../game/progress';
import { areaOfLevel, areaTitle } from '../game/areas';
import { CHARS } from '../game/characters';
import { soloDevices, type DeviceId } from '../game/controls';
import { LEVELS } from '../game/level';
import { warmLevel } from '../game/warm';
import { PLAYER_TINT, pillButton } from '../ui/devices';
import { hotkey, PAD } from '../ui/hotkey';
import { cssScale, legible } from '../ui/fit';
import { pillScale } from '../ui/pillscale';
import { textPx, typeDelay } from '../game/settings';

const INK = 0x1d1a2b;
type Data = { devices?: DeviceId[]; level?: number; epilogue?: boolean; line?: number; chose?: boolean; ending?: 'home'; choice?: number; turned?: boolean };

/** Folha, quadro e onde ficam os pés/cabeça de cada retrato. */
function portraitOf(who: Speaker): { key: string; frame: number; feetY: number; head: number } {
  if (who === 'shaman') return { key: 'shaman_idle', frame: 192, feetY: 133, head: 80 };
  const id = who === 'human' ? 'villager' : who;
  const d = CHARS[id];
  return { key: `${id}_idle`, frame: d.frame, feetY: d.feetY, head: d.head };
}

/** Cor da plaquinha de nome. */
function nameColor(who: Speaker): number {
  if (who === 'skull') return PLAYER_TINT[0];
  if (who === 'shaman') return 0x9b6bf0;
  if (who === 'human') return 0x58b947;
  return 0xc0392b;
}

const BG: Record<string, string> = { shore: 'sky', cave: 'cave_bg', volcano: 'volcano_bg', sky: 'sky_high', haunted: 'haunt_bg' };

/**
 * Visual novel antes de cada fase (modo história): fundo da fase, retratos grandes dos
 * personagens em pixel art (ampliação inteira, pixels nítidos), quem fala em destaque,
 * caixa de diálogo com nome e texto letra a letra. Próximo / Pular.
 */
export class StoryScene extends Phaser.Scene {
  private devices: DeviceId[] = ['kb-full'];
  private level = 0;
  private lines: Line[] = [];
  private index = -1;
  private typing?: Phaser.Time.TimerEvent;
  private full = '';
  private text!: Phaser.GameObjects.Text;
  private nameText!: Phaser.GameObjects.Text;
  private namePlate!: Phaser.GameObjects.Graphics;
  /** ▼ de "tem mais" (no toque não há: repete o botão PRÓXIMO). */
  private arrow?: Phaser.GameObjects.Text;
  private boxH = 0;
  private textSize = 0;
  private turned = false;
  private slots: Record<'left' | 'right', { who?: Speaker; sprite?: Phaser.GameObjects.Sprite }> = { left: {}, right: {} };
  private prevPad = { a: true, b: true, u: true, d: true };
  private boxTop = 0;
  private epilogue = false;
  /** Final escolhido no Trono do Xamã (o texto que está passando agora). */
  private ending?: 'home';
  private chose = false;
  private choiceSel = 0;
  private choiceRows: Array<{ bg: Phaser.GameObjects.Graphics; t: Phaser.GameObjects.Text; w: number; y: number; h: number }> = [];
  private choiceBox?: Phaser.GameObjects.Container;
  lastData: Data = {};

  constructor() {
    super('vn');
  }

  /** Girou o aparelho: volta na mesma fala, com a escolha final aberta se estava. */
  keep(): object {
    // Com a escolha aberta a última fala já passou: volta nela, senão a cena seguiria para a fase.
    return { line: Math.min(this.index, this.lines.length - 1), chose: this.chose, ending: this.ending, choice: this.choiceBox ? this.choiceSel : undefined };
  }

  init(data: Data): void {
    this.lastData = data;
    this.turned = !!data.turned;
    this.devices = data.devices ?? soloDevices(this);
    // As falas citam os botões de quem joga sozinho.
    setButtonDevice(this.devices.length === 1 ? this.devices[0] : undefined);
    this.level = data.level ?? 0;
    this.epilogue = !!data.epilogue;
    // O final vale assim que o epílogo começa (fechar o jogo no meio dele não pede a luta de novo).
    if (this.epilogue) setEnding(hasSeen('ending-chosen-path') ? 'chosen' : 'free');
    this.ending = this.turned ? data.ending : undefined;
    this.chose = this.turned && !!data.chose;
    this.choiceBox = undefined;
    this.typing = undefined;
    // Epílogo (depois de vencer o Xamã): o final em que o mundo fica livre.
    this.lines = this.ending ? ENDING_HOME.lines : (this.epilogue ? this.endingChapter : chapterFor(this.level))?.lines ?? [];
    this.index = this.turned ? Math.max(-1, (data.line ?? 0) - 1) : -1;
    this.slots = { left: {}, right: {} };
    this.prevPad = { a: true, b: true, u: true, d: true };
  }

  create(): void {
    // Enquanto a conversa corre: prepara a fase que vem depois (inclusive as artes pesadas).
    if (LEVELS[this.level]) this.time.delayedCall(300, () => warmLevel(this, this.level, true));
    playMusic(this.epilogue ? 'memory' : LEVELS[this.level]?.id === 'finale' ? 'centro' : 'story');
    // No final, o tema da memória volta.
    if (!this.turned && (this.epilogue || LEVELS[this.level]?.id === 'finale')) memoryTheme();
    const H = VIEW.h;
    const P = VIEW.portrait;
    const theme = this.epilogue ? 'shore' : LEVELS[this.level].theme;
    this.add.image(0, 0, BG[theme]).setOrigin(0).setDisplaySize(W, H);
    // Escurece a base para destacar os retratos e a caixa.
    const shade = this.add.graphics();
    shade.fillGradientStyle(0x0b1626, 0x0b1626, 0x0b1626, 0x0b1626, 0, 0, 0.75, 0.75).fillRect(0, H * 0.35, W, H * 0.65);

    // Título do capítulo no alto.
    const ch = this.epilogue ? this.endingChapter : chapterFor(this.level);
    // Título: área e número da fase dentro dela (as áreas têm ordem livre).
    const area = areaOfLevel(this.level);
    const k = area ? area.levels.indexOf(LEVELS[this.level].id) + 1 : this.level + 1;
    const where = this.epilogue ? 'EPÍLOGO' : area ? `${areaTitle(area).name.toUpperCase()} ${k}` : `CAPÍTULO ${k}`;
    const head = this.add
      .text(W / 2, P ? Math.max(120, PORTRAIT.topPad + 50) : 46, area && ch.title === areaTitle(area).name ? where : `${where} · ${ch.title.toUpperCase()}`, {
        fontFamily: FONT,
        fontSize: P ? '48px' : '34px',
        color: '#fff7dc',
        stroke: '#10223a',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setDepth(5);
    boxTr(head, W - 80);

    // Caixa de diálogo em estilo pixel: contorno escuro, borda clara, fundo azul translúcido.
    const bw = W - 120;
    const bx = 60;
    const touch = wantsTouchControls();
    // Em pé: PULAR e PRÓXIMO lado a lado embaixo da caixa (44 px de altura) e o texto na largura toda.
    const sNext = P ? Math.min(2.7, Math.max(1.3, 44 / (58 * cssScale()))) : pillScale(0.85, 41);
    const sSkip = P ? sNext : pillScale(0.85 * 0.85, 41);
    const under = P ? 72 * sNext + 60 : 26;
    // Tamanho do texto (aba AJUDA): teto de 125%, porque a caixa deitada só cabe 3 linhas assim.
    this.textSize = Math.max(parseFloat(textPx(P ? 40 : 27, 1.25)), legible(P ? 40 : 27));
    const wrap = P ? bw - 68 : bw - Math.max(300, 230 * sNext + 80);
    this.text = noTr(this.add.text(bx + 34, 0, '', { fontFamily: BODY_FONT, fontSize: `${this.textSize}px`, color: '#ffffff', lineSpacing: 8, wordWrap: { width: wrap } })).setDepth(12);
    // Em pé a caixa tem a altura da fala mais comprida do capítulo (assim não muda de tamanho no meio).
    // Deitado no toque: a caixa cresce até caberem os dois botões e 12 px de folga entre eles.
    let bh = sNext > 0.85 ? Math.max(190, Math.ceil(58 * (sNext + sSkip) + 12 / cssScale() + 14 + 12 + 10 * sSkip)) : 190;
    if (P) {
      const all = [...this.lines, ...(this.isFinale ? ENDING_HOME.lines : [])];
      const tallest = Math.max(0, ...all.map((l) => this.text.setText(say(l.text)).height));
      bh = Math.round(Phaser.Math.Clamp(tallest + 110, 330, H * 0.4));
      this.text.setText('');
    }
    this.boxH = bh;
    const by = H - bh - under;
    this.boxTop = by;
    this.text.setY(by + (P ? 66 : 40));
    const box = this.add.graphics().setDepth(10);
    box.fillStyle(INK, 1).fillRect(bx - 6, by - 6, bw + 12, bh + 12);
    box.fillStyle(0xfff7dc, 1).fillRect(bx - 2, by - 2, bw + 4, bh + 4);
    box.fillStyle(0x1b3a78, 0.94).fillRect(bx, by, bw, bh);
    box.fillStyle(0x2a5bb8, 0.55).fillRect(bx, by, bw, bh * 0.38);
    box.fillStyle(0x7fb8ff, 0.35).fillRect(bx + 8, by + 8, bw - 16, 4);
    // Cantos em degrau (pixel).
    for (const [cx, cy] of [[bx, by], [bx + bw - 8, by], [bx, by + bh - 8], [bx + bw - 8, by + bh - 8]]) {
      box.fillStyle(INK, 1).fillRect(cx, cy, 8, 8);
    }

    this.namePlate = this.add.graphics().setDepth(11);
    this.nameText = this.add
      .text(bx + 34, by - 4, '', { fontFamily: FONT, fontSize: `${P ? legible(40, 11.3) : 26}px`, color: '#ffffff' })
      .setOrigin(0, 0.5)
      .setDepth(12);
    if (!touch) {
      this.arrow = this.add
        .text(bx + bw - 30, by + bh - 28, '▼', { fontFamily: FONT, fontSize: '22px', color: '#ffe066' })
        .setOrigin(0.5)
        .setDepth(12);
      this.tweens.add({ targets: this.arrow, y: this.arrow.y + 6, duration: 400, yoyo: true, repeat: -1 });
    }

    const next = pillButton(this, 0, 0, 'PRÓXIMO  ▶', () => this.advance(), 230, 0xffe066);
    const skip = pillButton(this, 0, 0, 'PULAR', () => this.play(), 160);
    const at = (b: Phaser.GameObjects.Container, x: number, y: number, s: number) => b.setPosition(x, y).setScale(s).setDepth(13);
    if (P) {
      const y = by + bh + 24 + 33 * sNext;
      at(skip, bx + 80 * sSkip, y, sSkip);
      at(next, bx + bw - 115 * sNext, y, sNext);
    } else if (sNext > 0.85) {
      // Toque: 40 px de altura cada um e folga entre os dois.
      const x = bx + bw - 18 - 115 * sNext;
      at(next, x, by + 14 + 29 * sNext, sNext);
      at(skip, x, by + bh - 12 - 39 * sSkip, sSkip);
    } else {
      at(next, bx + bw - 150, by + bh - 112, sNext);
      at(skip, bx + bw - 150, by + bh - 46, sSkip);
    }
    hotkey(this, next, 'ENTER', PAD.A);
    hotkey(this, skip, 'ESC', PAD.B);

    // Toque/clique fora dos botões também avança.
    this.input.on('pointerdown', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (!over.length) this.advance();
    });
    const kb = this.input.keyboard!;
    for (const k of ['ENTER', 'SPACE', 'F']) kb.on(`keydown-${k}`, () => this.advance());
    kb.on('keydown-ESC', () => this.play());

    this.advance();
    if (!this.turned) return;
    // Girou: a mesma fala, já escrita, e a escolha se estava aberta.
    if (this.typing) this.advance();
    if (this.lastData.choice !== undefined) {
      this.showChoice();
      this.choiceBox?.setAlpha(1);
      this.selectChoice(this.lastData.choice);
    }
  }

  update(): void {
    const pad = this.input.gamepad?.gamepads.find((p) => p && p.connected);
    if (!pad) return;
    const a = !!pad.buttons[0]?.pressed;
    const b = !!pad.buttons[1]?.pressed || !!pad.buttons[9]?.pressed;
    // Escolha na tela: ↑ ↓ (direcional ou analógico) trocam a opção.
    const ay = pad.axes[1]?.getValue() ?? 0;
    const u = !!pad.buttons[12]?.pressed || !!pad.buttons[14]?.pressed || ay < -0.5;
    const d = !!pad.buttons[13]?.pressed || !!pad.buttons[15]?.pressed || ay > 0.5;
    if (this.choiceBox) {
      if (u && !this.prevPad.u) this.selectChoice(this.choiceSel - 1);
      if (d && !this.prevPad.d) this.selectChoice(this.choiceSel + 1);
    }
    if (a && !this.prevPad.a) this.advance();
    if (b && !this.prevPad.b && !this.choiceBox) this.play();
    this.prevPad = { a, b, u, d };
  }

  /** Termina de escrever a fala atual ou passa para a próxima. */
  private advance(): void {
    if (this.choiceBox) return this.confirmChoice();
    if (this.typing) {
      this.typing.remove();
      this.typing = undefined;
      this.text.setText(this.full);
      this.arrow?.setVisible(true);
      return;
    }
    this.index++;
    if (this.index >= this.lines.length) {
      this.play();
      return;
    }
    this.show(this.lines[this.index]);
  }

  private show(line: Line): void {
    this.setPortrait(line.side, line.who);
    // Quem fala fica em destaque; o outro escurece.
    for (const side of ['left', 'right'] as const) {
      const sp = this.slots[side].sprite;
      if (!sp) continue;
      const active = side === line.side;
      sp.setTint(active ? 0xffffff : 0x4a5570);
      this.tweens.add({ targets: sp, alpha: active ? 1 : 0.85, duration: 180 });
    }
    // Plaquinha do nome.
    const name = SPEAKER_NAME[line.who].toUpperCase();
    this.nameText.setText(name);
    const pw = this.nameText.width + 50;
    const px = this.nameText.x - 20;
    const py = this.boxTop - 4;
    const ph = VIEW.portrait ? Math.max(64, this.nameText.height + 14) : 44;
    this.namePlate.clear();
    this.namePlate.fillStyle(INK, 1).fillRect(px - 4, py - ph / 2 - 4, pw + 8, ph + 8);
    this.namePlate.fillStyle(0xfff7dc, 1).fillRect(px - 2, py - ph / 2 - 2, pw + 4, ph + 4);
    this.namePlate.fillStyle(nameColor(line.who), 1).fillRect(px, py - ph / 2, pw, ph);
    // Texto letra a letra.
    this.full = say(line.text);
    // Fala comprida (tradução, texto em 125%): encolhe até caber na caixa, medida antes de escrever.
    const room = this.boxH - (VIEW.portrait ? 84 : 52);
    let size = this.textSize;
    this.text.setFontSize(size).setText(this.full);
    while (this.text.height > room && size > 12) this.text.setFontSize(--size);
    this.text.setText('');
    this.arrow?.setVisible(false);
    let n = 0;
    if (typeDelay() === 0) {
      this.text.setText(this.full);
      this.arrow?.setVisible(true);
      return;
    }
    this.typing = this.time.addEvent({
      delay: typeDelay(),
      repeat: this.full.length - 1,
      callback: () => {
        n++;
        this.text.setText(this.full.slice(0, n));
        if (n >= this.full.length) {
          this.typing = undefined;
          this.arrow?.setVisible(true);
        }
      },
    });
  }

  /** Retrato grande: o sprite do personagem ampliado em múltiplo inteiro (pixels nítidos). */
  private setPortrait(side: 'left' | 'right', who: Speaker): void {
    const slot = this.slots[side];
    if (slot.who === who && slot.sprite) {
      this.tweens.add({ targets: slot.sprite, y: slot.sprite.y - 10, duration: 120, yoyo: true });
      return;
    }
    const old = slot.sprite;
    if (old) {
      this.tweens.add({ targets: old, x: old.x + (side === 'left' ? -200 : 200), alpha: 0, duration: 220, onComplete: () => old.destroy() });
    }
    const p = portraitOf(who);
    const target = VIEW.portrait ? Math.max(560, Math.min(860, this.boxTop * 0.5)) : 330; // altura desejada do personagem
    const scale = Math.max(2, Math.round(target / (p.head + 40)));
    const x = side === 'left' ? W * (VIEW.portrait ? 0.3 : 0.24) : W * (VIEW.portrait ? 0.7 : 0.76);
    const feet = this.boxTop + 30;
    const sp = this.add
      .sprite(x + (side === 'left' ? -220 : 220), feet, p.key)
      .setOrigin(0.5, p.feetY / p.frame)
      .setScale(scale)
      .setDepth(6)
      .setAlpha(0)
      .setFlipX(side === 'right')
      .play(p.key);
    if (who === 'skull') dress(sp);
    this.tweens.add({ targets: sp, x, alpha: 1, duration: 260, ease: 'Cubic.easeOut' });
    this.slots[side] = { who, sprite: sp };
  }

  /** Trono do Xamã: depois da revelação, a escolha (enfrentar ou voltar para casa). */
  /** Depois de vencer o Xamã: o final livre, ou o dos escolhidos se foi essa a escolha. */
  private get endingChapter() {
    return hasSeen('ending-chosen-path') ? ENDING_CHOSEN : ENDING_FREE;
  }

  private get isFinale(): boolean {
    return LEVELS[this.level]?.id === 'finale' && !this.epilogue;
  }

  private showChoice(): void {
    this.chose = true;
    const H = this.scale.height;
    const P = VIEW.portrait;
    const opts = ['ENFRENTAR O XAMÃ', 'VOLTAR PARA CASA COM A AJUDA DELE'];
    const sub = ['Se vencer, o mundo fica livre... e você volta a ser osso.', 'Você volta inteiro para casa. O mundo fica com o Xamã.'];
    // Final secreto: quem achou todas as rachaduras e memórias sabe dos outros escolhidos.
    if (canFreeChosen()) {
      opts.push('LIBERTAR OS ESCOLHIDOS');
      sub.push('Vença o Xamã e use a coroa para devolver os nomes a todos da vila.');
    }
    const items: Phaser.GameObjects.GameObject[] = [this.add.rectangle(0, 0, W * 2, H * 3, 0x07040c, 0.7).setInteractive()];
    const pw = P ? 1180 : 820;
    // Nome e explicação de cada opção no tamanho de ler; a linha tem a altura da mais alta.
    const lf = legible(P ? 36 : 26);
    const sf = legible(P ? 26 : 18);
    const names = opts.map((o) => boxTr(this.add.text(0, 0, o, { fontFamily: FONT, fontSize: `${lf}px`, color: '#fff7dc' }).setOrigin(0.5), pw - 100));
    const subs = sub.map((o) => this.add.text(0, 0, o, { fontFamily: BODY_FONT, fontSize: `${sf}px`, color: '#bfd0e0', align: 'center', wordWrap: { width: pw - 90 } }).setOrigin(0.5));
    const rh = Math.max(P ? 170 : 116, ...names.map((t, i) => t.height + subs[i].height + 44));
    const ph = rh * opts.length + (P ? 200 : 150);
    const g = this.add.graphics();
    g.fillStyle(INK, 1).fillRoundedRect(-pw / 2 - 6, -ph / 2 - 6, pw + 12, ph + 12, 26);
    g.fillStyle(0x10223a, 0.97).fillRoundedRect(-pw / 2, -ph / 2, pw, ph, 22);
    g.lineStyle(4, 0x9b6bf0, 1).strokeRoundedRect(-pw / 2, -ph / 2, pw, ph, 22);
    items.push(g);
    items.push(this.add.text(0, -ph / 2 + (P ? 60 : 44), 'A ESCOLHA', { fontFamily: FONT, fontSize: P ? '52px' : '38px', color: '#ffe066', stroke: '#1d1a2b', strokeThickness: 8 }).setOrigin(0.5));
    this.choiceRows = [];
    opts.forEach((_, i) => {
      const y = -ph / 2 + (P ? 140 : 100) + i * rh + rh / 2;
      const w = pw - 60;
      const bg = this.add.graphics();
      // Nome e explicação centrados na linha (no computador, os lugares de sempre: −16 e +20).
      const t = names[i];
      const st = subs[i];
      const tall = t.height + st.height > (P ? 90 : 62);
      t.setY(tall ? y - st.height / 2 - 2 : y - (P ? 22 : 16));
      st.setY(tall ? y + t.height / 2 + 2 : y + (P ? 28 : 20));
      const z = this.add
        .zone(0, y, w, rh - 14)
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => this.selectChoice(i))
        .on('pointerdown', () => {
          this.selectChoice(i);
          this.confirmChoice();
        });
      this.choiceRows.push({ bg, t, w, y, h: rh });
      items.push(bg, t, st, z);
    });
    this.choiceBox = this.add.container(W / 2, H / 2, items).setDepth(50).setAlpha(0);
    this.tweens.add({ targets: this.choiceBox, alpha: 1, duration: 300 });
    this.selectChoice(0);
    const kb = this.input.keyboard!;
    for (const k of ['UP', 'LEFT', 'W', 'A']) kb.on(`keydown-${k}`, () => this.selectChoice(this.choiceSel - 1));
    for (const k of ['DOWN', 'RIGHT', 'S', 'D']) kb.on(`keydown-${k}`, () => this.selectChoice(this.choiceSel + 1));
  }

  private selectChoice(i: number): void {
    if (!this.choiceBox) return;
    this.choiceSel = Phaser.Math.Wrap(i, 0, this.choiceRows.length);
    this.choiceRows.forEach((r, k) => {
      const on = k === this.choiceSel;
      r.bg.clear();
      r.bg.fillStyle(on ? 0x9b6bf0 : 0x2a3a5a, 1).fillRoundedRect(-r.w / 2, r.y - (r.h - 14) / 2, r.w, r.h - 14, 14);
      r.t.setColor(on ? '#ffffff' : '#fff7dc');
    });
  }

  private confirmChoice(): void {
    const box = this.choiceBox;
    if (!box) return;
    this.choiceBox = undefined;
    box.destroy();
    if (this.choiceSel === 2) {
      // Libertar os escolhidos: a mesma luta final; o epílogo depois dela é o secreto.
      markSeen('ending-chosen-path');
      this.scene.start('game', { mode: 'story', devices: this.devices, level: this.level });
      return;
    }
    if (this.choiceSel === 0) {
      // Quem enfrenta pelo final livre não leva o secreto (se mudou de ideia numa tentativa anterior).
      unmarkSeen('ending-chosen-path');
      // Enfrentar: a luta final (o final livre vem depois da vitória).
      this.scene.start('game', { mode: 'story', devices: this.devices, level: this.level });
      return;
    }
    // Voltar para casa: o Xamã vence sem lutar.
    setEnding('home');
    completeLevel(this.level);
    this.ending = 'home';
    this.lines = ENDING_HOME.lines;
    this.index = -1;
    this.advance();
  }

  private play(): void {
    if (this.choiceBox) return this.confirmChoice();
    if (this.isFinale && !this.chose) return this.showChoice();
    if (this.ending === 'home' || this.epilogue) {
      // Fim: a tela some num branco morno e volta ao mapa do mundo (agora livre ou dominado).
      this.cameras.main.fadeOut(1600, 255, 247, 220);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('credits', { next: 'world', data: { devices: this.devices, ending: true } }));
      return;
    }
    if (this.epilogue) {
      // Fim em aberto: a tela some num branco morno, e a escolha fica com quem joga.
      this.cameras.main.fadeOut(1400, 255, 247, 220);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('map', { devices: this.devices, level: this.level }));
      return;
    }
    this.scene.start('game', { mode: 'story', devices: this.devices, level: this.level });
  }
}
