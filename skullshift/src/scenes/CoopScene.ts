import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, W, hasKeyboard, wantsTouchControls } from '../config';
import { CHARS, type CharId } from '../game/characters';
import { DEVICES, connectedPads, padOrdinal, type DeviceId } from '../game/controls';
import { LIVES, type CoopDifficulty } from '../game/coop';
import { LEVELS } from '../game/level';
// Põe as fases do coop em LEVELS antes de iniciar a GameScene (ARQUITETURA §4).
import { coopIndex } from '../game/coopslot';
import { makeCoopArt } from '../game/coopart';
import { finishBeasts, makeLazy, queueBeasts } from '../game/lazytex';
import { watchLoader } from '../game/health';
import { onlineReady } from '../net/ready';
import { COOP_GIFTS, coopUnlocked, loadCoop, saveCoop, type CoopSave } from '../game/coopsave';
import { playMusic } from '../game/music';
import { sfx, textPx, typeDelay } from '../game/settings';
import {
  COOP_CHAPTERS,
  COOP_ENDING,
  COOP_INTRO,
  COOP_LEVEL_IDS,
  COOP_SPEAKER_NAME,
  type CoopChapter,
  type CoopLevelId,
  type CoopLine,
  type CoopSpeaker,
} from '../data/coop';
import { boxTr, noTr, tr, trf } from '../i18n';
import { backdrop } from '../ui/backdrop';
import { PLAYER_HEX, PLAYER_TINT, pillButton, playerBadge } from '../ui/devices';
import { hotkey, inputMode, PAD, type InputMode } from '../ui/hotkey';
import { Px } from '../ui/pixelart';
import { cssScale, fitInto, fpx, legible, tapSize } from '../ui/fit';
import { pillRows, pillScale, pillWidth } from '../ui/pillscale';

/**
 * Modo coop "O Elo Partido" (docs/coop/GDD-COOP.md §7.4, ARQUITETURA.md §7): tudo o que fica fora
 * da fase numa cena só, em etapas.
 *
 *   intro   → abertura do modo (COOP_INTRO), na primeira vez (e no botão HISTÓRIA do mapa)
 *   team    → a dupla: quem joga de Pico (P1, azul) e de Bolota (P2, vermelho), controles, dificuldade
 *   map     → faixa das 5 fases (coop_1..coop_4 e o Troll do Vau), liberadas em sequência
 *   chapter → falas do capítulo (COOP_CHAPTERS) antes de entrar na fase
 *   ending  → final da v1 (COOP_ENDING) depois do troll, e o cartão "continua"
 *
 * "Quem é Pico" é a ordem dos controles: o jogador 1 da partida é sempre o Pico. TROCAR só troca os
 * controles de lugar, então a GameScene não precisa saber de nada além de `devices`.
 *
 * A fase começa com `scene.start('loading', { next: 'game', data: { mode: 'coop', devices, coop: { level, diff } } })`.
 * Ao vencer, o diretor do coop volta com `scene.start('coop', { stage: 'map', justDone: id, devices, diff })`
 * (depois do troll a cena mostra o final sozinha).
 *
 * Celular: deitado, colunas lado a lado; em pé, as mesmas colunas maiores e os botões embaixo.
 * Tudo funciona por teclado, controle e toque (como o resto das telas de fora da fase).
 */

type Stage = 'intro' | 'team' | 'map' | 'chapter' | 'ending';

export interface CoopSceneData {
  stage?: Stage;
  devices?: DeviceId[];
  diff?: CoopDifficulty;
  /** Fase em foco no mapa / do capítulo. */
  level?: CoopLevelId;
  /** Fase recém-vencida (o mapa anda para a próxima; depois do troll vem o final). */
  justDone?: CoopLevelId;
  /** Só no giro do aparelho (keep): a frase em que a conversa estava, ou o cartão final já aberto. */
  line?: number;
  ended?: boolean;
}

/** Etiqueta: 11 px na tela, com folga para o arredondamento da letra. */
const TAG = 11.4;

// ---------------------------------------------------------------------------------------------
// Save do coop: dono é src/game/coopsave.ts (chave própria, fora dos slots da história).
// ---------------------------------------------------------------------------------------------

const readSave = (): CoopSave => loadCoop();

function writeSave(patch: Partial<CoopSave>): void {
  saveCoop({ ...loadCoop(), ...patch });
}

/** `coop_1` sempre; cada fase libera a seguinte (o troll já depois de `coop_3`). */
function unlocked(id: CoopLevelId, done: CoopLevelId[]): boolean {
  return coopUnlocked(id, { ...loadCoop(), done });
}

// ---------------------------------------------------------------------------------------------

const INK = 0x1d1a2b;
const CREAM = '#fff7dc';
/** Dificuldades do coop, na ordem do botão DIFICULDADE (a sala do online coop usa a mesma lista). */
export const COOP_DIFFS: readonly CoopDifficulty[] = ['easy', 'normal', 'hard'];
const DIFFS = COOP_DIFFS;
export const COOP_DIFF_NAME: Record<CoopDifficulty, string> = { easy: 'FÁCIL', normal: 'PADRÃO', hard: 'DIFÍCIL' };
const DIFF_NAME = COOP_DIFF_NAME;
/** Ajuda da tela da dupla por jeito de jogar (no toque, os botões ◀ ▶ e ⇄ já são tocáveis). */
const TEAM_HINT: Record<InputMode, string> = {
  kb: 'P1: A/D troca o controle  ·  P2: ◀/▶ troca o controle  ·  X: troca quem é quem  ·  T: dificuldade',
  pad: 'Controle: ◀/▶ troca o controle do seu lado  ·  Y: troca quem é quem  ·  X: dificuldade',
  touch: '◀ ▶ troca o controle  ·  ⇄ troca quem é quem',
};

/**
 * Controles que a dupla pode escolher, na ordem do ◀ ▶. Sem os gestos (eles usam a tela inteira e não
 * dividem com o parceiro) e sem o teclado inteiro (cada um fica com a sua metade); o toque pode estar nos
 * dois lados (a tela se divide) e a CPU num só (options()). A CPU só existe no DEV (os robôs de
 * scripts/coop/): a de hoje é a adversária do Versus e não sabe jogar em dupla (SOC-17).
 */
const COOP_DEVICES: DeviceId[] = ['kb-left', 'kb-right', 'pad0', 'pad1', 'touch', ...(import.meta.env.DEV ? (['cpu'] as DeviceId[]) : [])];
/** Forma-base de cada lado (v1 sem CharId novo: ARQUITETURA §3.2). */
const BASE_CHAR: [CharId, CharId] = ['goblin', 'gnome'];
const HERO: Array<{ name: string; role: string; short: string }> = [
  { name: 'PICO', role: 'Goblin batedor · lança curta, rápido e exagerado', short: 'Goblin · lança curta, veloz' },
  { name: 'BOLOTA', role: 'Gnoma de funda · bolota de longe, conta tudo', short: 'Gnoma · atira de longe' },
];
/** Cor de cada fase no mapa (fundo do selo). */
const LEVEL_TINT: Record<CoopLevelId, number> = { coop_1: 0x8a6a3a, coop_2: 0x2a8fd1, coop_3: 0x6a8a3a, coop_4: 0x5a4a8a, coop_boss: 0x8a4a6a };

/** Bichos que só são baixados sob demanda (lazytex.BEASTS): a Bolota (gnomo) e o troll dos retratos. */
const LAZY_CHARS: CharId[] = ['gnome', 'troll'];
/** Pico e Bolota recoloridos (makeCoopSkins), com o bicho original de reserva se a folha faltar. */
const SKIN: Partial<Record<CharId, string>> = { goblin: 'pico', gnome: 'bolota' };
function idleKey(scene: Phaser.Scene, id: CharId): string {
  const skin = SKIN[id] ? `${SKIN[id]}_idle` : undefined;
  return skin && scene.textures.exists(skin) ? skin : `${id}_idle`;
}

function speakerChar(who: CoopSpeaker): CharId | undefined {
  return who === 'pico' ? 'goblin' : who === 'bolota' ? 'gnome' : who === 'troll' ? 'troll' : undefined;
}
function speakerColor(who: CoopSpeaker): number {
  return who === 'pico' ? PLAYER_TINT[0] : who === 'bolota' ? PLAYER_TINT[1] : who === 'troll' ? 0x5f8a3a : 0x9a6a36;
}

/** Índice da fase do coop em LEVELS (o slot do coop já a pôs lá ao importar). */
function levelIndexOf(id: CoopLevelId): number {
  const i = coopIndex(id);
  return LEVELS[i]?.id === id ? i : LEVELS.findIndex((l) => l.id === id);
}

/** Raio do nó no mapa (px do jogo); em pé, bem maior. */
const nodeR = (id: CoopLevelId): number => (id === 'coop_boss' ? 58 : 48) * (VIEW.portrait ? 1.75 : 1);

export class CoopScene extends Phaser.Scene {
  lastData: CoopSceneData = {};
  private stage: Stage = 'team';
  private devices: DeviceId[] = [];
  private diff: CoopDifficulty = 'normal';
  private sel = 0;
  private done: CoopLevelId[] = [];
  private prevPad: Array<Record<'l' | 'r' | 'u' | 'd' | 'a' | 'b' | 'x' | 'y' | 's', boolean>> = [];
  /** Partes redesenhadas da etapa atual. */
  private dyn: Phaser.GameObjects.GameObject[] = [];
  private teamTop = 140;
  private teamHint?: Phaser.GameObjects.Text;
  private hintMode?: InputMode;
  // Diálogo
  private lines: CoopLine[] = [];
  private lineIdx = -1;
  private typing?: Phaser.Time.TimerEvent;
  private fullText = '';
  private dlgText?: Phaser.GameObjects.Text;
  private dlgName?: Phaser.GameObjects.Text;
  private dlgPlate?: Phaser.GameObjects.Graphics;
  private dlgArrow?: Phaser.GameObjects.Text;
  private portraits: Partial<Record<CoopSpeaker, Phaser.GameObjects.Sprite>> = {};
  private afterDialog: () => void = () => undefined;
  private dlgDone = false;
  private ended = false;
  // Mapa
  private mapInfoTitle?: Phaser.GameObjects.Text;
  /** Visto de pixel ao lado do título da fase já vencida. */
  private mapInfoCheck?: Phaser.GameObjects.Image;
  private mapInfo?: Phaser.GameObjects.Text;
  private walkers: Phaser.GameObjects.Sprite[] = [];
  /** Onde termina o nome de fase mais baixo do mapa (em pé, o painel começa depois dele). */
  private namesEnd = 0;
  private nameBoxes: Phaser.Geom.Rectangle[] = [];
  private nodeXY: Array<[number, number]> = [];

  constructor() {
    super('coop');
  }

  init(data: CoopSceneData): void {
    this.lastData = data;
    const save = readSave();
    this.done = save.done;
    this.diff = data.diff ?? save.diff;
    this.devices = this.sanitize(data.devices);
    if (data.justDone && !this.done.includes(data.justDone)) this.done = [...this.done, data.justDone];
    // Fase em foco: a pedida, a seguinte à recém-vencida, ou a primeira ainda não vencida e liberada.
    const after = data.justDone ? COOP_LEVEL_IDS[Math.min(COOP_LEVEL_IDS.length - 1, COOP_LEVEL_IDS.indexOf(data.justDone) + 1)] : undefined;
    const first = COOP_LEVEL_IDS.find((id) => !this.done.includes(id) && unlocked(id, this.done)) ?? COOP_LEVEL_IDS[COOP_LEVEL_IDS.length - 1];
    this.sel = COOP_LEVEL_IDS.indexOf(data.level ?? after ?? first);
    // A vitória volta com { stage: 'map', justDone }: depois do troll, o final vem antes do mapa.
    this.stage = data.justDone === 'coop_boss' && (data.stage ?? 'map') === 'map' ? 'ending' : data.stage ?? (save.seenIntro ? 'team' : 'intro');
    this.prevPad = [];
    this.dyn = [];
    this.portraits = {};
    this.walkers = [];
    this.nodeXY = [];
    this.typing = undefined;
    this.dlgDone = false;
    this.ended = !!data.ended;
  }

  /** Girou: controles, dificuldade, fase em foco e a frase da conversa continuam. */
  keep(): Partial<CoopSceneData> {
    const talk = this.stage === 'intro' || this.stage === 'chapter' || this.stage === 'ending';
    return {
      stage: this.stage,
      devices: [...this.devices],
      diff: this.diff,
      level: COOP_LEVEL_IDS[this.sel],
      line: talk && !this.ended ? Math.max(0, this.lineIdx) : undefined,
      ended: this.ended,
    };
  }

  /** Baixa as folhas do gnomo e do troll (fora do carregamento inicial) para a dupla, o mapa e as falas. */
  preload(): void {
    watchLoader(this);
    queueBeasts(this, LAZY_CHARS);
  }

  create(): void {
    // Depois do preload: animações do gnomo, troll encolhido e só então as peles de Pico/Bolota
    // (makeCoopSkins lembra a folha que faltou, então não pode rodar antes de ela chegar).
    finishBeasts(LAZY_CHARS);
    makeLazy('troll_idle');
    makeCoopArt(this);
    makeMapIcons(this);
    playMusic(this.stage === 'ending' ? 'story' : 'world');
    if (this.stage === 'intro') {
      // Primeira vez: depois da abertura vem a dupla. Revendo pelo mapa: volta ao mapa.
      const next: Stage = readSave().seenIntro ? 'map' : 'team';
      return this.dialog(COOP_INTRO, () => (writeSave({ seenIntro: true }), this.go(next)));
    }
    if (this.stage === 'ending' && this.ended) return this.endCard();
    if (this.stage === 'ending') return this.dialog(COOP_ENDING, () => this.endCard());
    if (this.stage === 'chapter') {
      const id = COOP_LEVEL_IDS[this.sel];
      return this.dialog(COOP_CHAPTERS[id], () => this.play(id));
    }
    if (this.stage === 'map') return this.createMap();
    return this.createTeam();
  }

  /** Reabre a cena em outra etapa, guardando a escolha (também é o que o giro do celular usa). */
  private go(stage: Stage, extra: Partial<CoopSceneData> = {}): void {
    this.scene.restart({ stage, devices: this.devices, diff: this.diff, level: COOP_LEVEL_IDS[this.sel], ...extra } satisfies CoopSceneData);
  }

  private back(): void {
    sfx('select');
    if (this.stage === 'map') this.go('team');
    else this.scene.start('menu', { stage: 'modes' });
  }

  // =============================================================================================
  // Dupla: personagens, controles e dificuldade
  // =============================================================================================

  /**
   * Dupla que veio da fase (ou da revanche): um lado fora da lista (a CPU num build de produção) vai
   * para o 1º controle livre; se ainda sobrar algum indisponível (controle desconectado), o padrão.
   */
  private sanitize(want: DeviceId[] | undefined): DeviceId[] {
    if (!want || want.length !== 2) return this.defaults();
    const out = [...want];
    for (const i of [0, 1]) {
      if (COOP_DEVICES.includes(out[i])) continue;
      const free = COOP_DEVICES.find((d) => this.enabled(d) && (d === 'touch' || d !== out[1 - i]));
      if (free) out[i] = free;
    }
    return out.every((d) => this.enabled(d)) ? out : this.defaults();
  }

  private enabled(d: DeviceId): boolean {
    if (!COOP_DEVICES.includes(d)) return false;
    const ord = padOrdinal(d);
    if (ord !== null) return connectedPads(this).length > ord;
    if (d === 'touch') return wantsTouchControls();
    if (d.startsWith('kb')) return hasKeyboard();
    return true;
  }

  private defaults(): DeviceId[] {
    const pads = connectedPads(this).length;
    if (pads >= 2) return ['pad0', 'pad1'];
    if (wantsTouchControls() && !hasKeyboard()) return pads === 1 ? ['touch', 'pad0'] : ['touch', 'touch'];
    return ['kb-left', pads === 1 ? 'pad0' : 'kb-right'];
  }

  /** O que o lado i pode usar agora: toque divide a tela; o resto não se repete; CPU só num lado. */
  private options(i: number): DeviceId[] {
    const other = this.devices[1 - i];
    return COOP_DEVICES.filter((d) => this.enabled(d) && (d === 'touch' || d !== other));
  }

  private cycleDevice(i: number, dir: number): void {
    const opts = this.options(i);
    if (opts.length < 2) return void sfx('hit');
    const at = Math.max(0, opts.indexOf(this.devices[i]));
    this.devices[i] = opts[Phaser.Math.Wrap(at + dir, 0, opts.length)];
    sfx('select');
    this.drawTeam();
  }

  private swap(): void {
    this.devices.reverse();
    sfx('pick');
    this.drawTeam();
  }

  private cycleDiff(dir = 1): void {
    this.diff = DIFFS[Phaser.Math.Wrap(DIFFS.indexOf(this.diff) + dir, 0, DIFFS.length)];
    writeSave({ diff: this.diff });
    sfx('select');
    this.drawTeam();
  }

  private confirmTeam(): void {
    if (this.devices.every((d) => d === 'cpu')) return void sfx('hit');
    sfx('pick');
    this.go('map');
  }

  private createTeam(): void {
    const free = backdrop(this, 'O ELO PARTIDO');
    const P = VIEW.portrait;
    const HH = this.scale.height;
    this.teamTop = P ? free.top + 70 : 140;
    const sub = this.add
      .text(W / 2, P ? free.top + 18 : 104, 'COOP  ·  DOIS JOGADORES, UMA DUPLA', { fontFamily: FONT, fontSize: fpx(P ? 38 : 24, TAG), color: '#ffe066', stroke: '#10223a', strokeThickness: 7 })
      .setOrigin(0.5);
    boxTr(sub, W - 130);
    const { y1, y2, top: rowsTop } = P ? pillRows(HH) : { y1: 668, y2: 668, top: 630 };
    const s1 = pillScale(P ? 1.3 : 0.8);
    const wide = (w: number) => (P ? pillWidth(540, s1, w) : w);
    hotkey(this, pillButton(this, P ? W / 2 - 290 : 170, y2, '◀ VOLTAR', () => this.back(), P ? wide(230) : 230).setScale(pillScale(P ? 1.3 : 0.85)), 'ESC', PAD.B, () => this.back());
    hotkey(this, pillButton(this, P ? W / 2 + 290 : W - 180, y2, 'CONTINUAR  ▶', () => this.confirmTeam(), P ? pillWidth(596, pillScale(1.5), 300) : 270, 0xffe066).setScale(pillScale(P ? 1.5 : 0.9)), 'ENTER', PAD.A, () => this.confirmTeam());
    hotkey(this, pillButton(this, P ? W / 2 - 290 : 450, y1, '⇄ TROCAR', () => this.swap(), wide(220), 0x9fe8ff).setScale(s1), 'X', PAD.Y, () => this.swap());
    hotkey(this, pillButton(this, P ? W / 2 + 290 : 830, y1, 'DIFICULDADE', () => this.cycleDiff(), wide(P ? 300 : 270), 0xd8b8ff).setScale(s1), 'T', PAD.X, () => this.cycleDiff());
    this.hintMode = undefined;
    this.teamHint = this.add
      .text(W / 2, P ? rowsTop - legible(24) * 1.35 : 604, '', {
        fontFamily: BODY_FONT,
        fontSize: fpx(P ? 24 : 14),
        color: '#bfd0e0',
        align: 'center',
        wordWrap: { width: P ? 1100 : 1200 },
      })
      .setOrigin(0.5);
    this.refreshTeamHint();
    const kb = this.input.keyboard!;
    kb.on('keydown-A', () => this.cycleDevice(0, -1));
    kb.on('keydown-D', () => this.cycleDevice(0, 1));
    kb.on('keydown-LEFT', () => this.cycleDevice(1, -1));
    kb.on('keydown-RIGHT', () => this.cycleDevice(1, 1));
    this.drawTeam();
  }

  /** Ajuda da tela da dupla conforme o que se está usando: teclas, botões do controle ou os botões de toque. */
  private refreshTeamHint(): void {
    if (!this.teamHint?.scene) return;
    let m = inputMode();
    if (m === 'kb' && !hasKeyboard()) m = 'touch';
    if (m === this.hintMode) return;
    this.hintMode = m;
    // Em pé a linha pode não caber: quebra no "·" do meio (já traduzida, para a quebra não cair no meio de uma dica).
    const parts = tr(TEAM_HINT[m]).split('  ·  ');
    const t = noTr(this.teamHint).setText(parts.join('  ·  '));
    if (!VIEW.portrait || t.getWrappedText().length < 2) return;
    const half = Math.ceil(parts.length / 2);
    t.setText(`${parts.slice(0, half).join('  ·  ')}\n${parts.slice(half).join('  ·  ')}`);
  }

  private clearDyn(): void {
    this.dyn.forEach((o) => o.destroy());
    this.dyn = [];
  }

  private put<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.dyn.push(o);
    return o;
  }

  private drawTeam(): void {
    this.clearDyn();
    const P = VIEW.portrait;
    const HH = this.scale.height;
    const touch = wantsTouchControls();
    const colW = P ? 580 : 520;
    const top = this.teamTop;
    // Em pé o cartão vai até a linha das vidas e a ajuda, logo acima dos botões.
    const livesY = P ? pillRows(HH).top - legible(24) * 2.7 - 50 : 568;
    const colH = P ? Math.round(livesY - 70 - top) : 400;
    // Área de toque das setas: 44 px, presa ao cartão.
    const zone = tapSize(60, 44);
    for (let i = 0; i < 2; i++) {
      const cx = P ? (i === 0 ? W / 2 - 305 : W / 2 + 305) : i === 0 ? W / 2 - 290 : W / 2 + 290;
      const g = this.put(this.add.graphics());
      g.fillStyle(INK, 0.9).fillRoundedRect(cx - colW / 2 - 5, top - 5, colW + 10, colH + 16, 26);
      g.fillStyle(0x16304d, 0.96).fillRoundedRect(cx - colW / 2, top, colW, colH, 22);
      g.lineStyle(5, PLAYER_TINT[i], 1).strokeRoundedRect(cx - colW / 2, top, colW, colH, 22);
      this.put(playerBadge(this, cx - colW / 2 + 40, top + 40, i + 1, P ? Math.max(30, legible(36, TAG) / 1.2) : 24));
      this.put(
        this.add
          .text(cx, top + (P ? 46 : 38), HERO[i].name, { fontFamily: FONT, fontSize: fpx(P ? 60 : 40), color: PLAYER_HEX[i], stroke: '#10223a', strokeThickness: 9 })
          .setOrigin(0.5),
      );
      // O bicho em pixel art, os dois na MESMA escala inteira (pixel do mesmo tamanho nos dois cartões).
      const d = CHARS[BASE_CHAR[i]];
      // Em pé o cartão é alto: escala 3 ou 4 (inteira) enche o meio dele.
      const sc = P ? (colH > 1300 ? 4 : 3) : 2;
      const feet = top + (P ? colH * 0.62 : touch ? 250 : 262);
      const sp = this.put(
        this.add
          .sprite(cx, feet, idleKey(this, d.id))
          .setOrigin(0.5, d.feetY / d.frame)
          .setScale(sc)
          .setFlipX(i === 1),
      );
      if (this.anims.exists(idleKey(this, d.id))) sp.play(idleKey(this, d.id));
      this.put(this.add.ellipse(cx, feet + 4, 90 * sc * 0.5, 16 * sc * 0.5, 0x10223a, 0.35)).setDepth(-1);
      this.put(
        this.add
          .text(cx, feet + (P ? 40 : 24), touch ? HERO[i].short : HERO[i].role, { fontFamily: BODY_FONT, fontSize: fpx(P ? 26 : 16), color: CREAM, align: 'center', wordWrap: { width: colW - 40 } })
          .setOrigin(0.5, 0),
      );
      // Controle: ◀ nome ▶ (toque nas setas também troca).
      const dy = top + colH - (P ? 130 : touch ? 46 : 54);
      const dev = DEVICES[this.devices[i]];
      // Em pé o desenho da seta vai para a beira da área de toque: sobra lugar para o nome.
      const out = P && touch ? Math.max(0, zone / 2 - 48) : 0;
      const room = P ? colW - 200 : touch ? colW - 2 * zone - 16 : colW - 110;
      // Em pé o nome vai em duas linhas ("TECLADO" / "PREDEFINIÇÃO 1") entre as setas, que ficam presas dentro do cartão.
      const name = this.put(
        this.add
          .text(cx, dy, '', { fontFamily: FONT, fontSize: fpx(P ? 28 : 22, TAG), color: '#ffe066', stroke: '#10223a', strokeThickness: 6, align: 'center', ...(P ? { wordWrap: { width: room } } : {}) })
          .setOrigin(0.5),
      );
      if (P) {
        noTr(name).setText(tr(dev.name).replace(' · ', '\n'));
        fitInto(name, room, 190);
      } else boxTr(name.setText(dev.name), room);
      // No toque a linha de baixo ("Botões virtuais") só repetiria o nome.
      if (this.devices[i] !== 'touch') {
        const detail = this.add.text(cx, dy + (P ? name.displayHeight / 2 + 24 : 26), dev.detail, { fontFamily: BODY_FONT, fontSize: fpx(P ? 22 : 14, touch ? TAG : 12), color: '#bfd0e0' }).setOrigin(0.5);
        this.put(boxTr(detail, colW - 40));
      }
      const many = this.options(i).length > 1;
      for (const dir of [-1, 1]) {
        const ax = cx + dir * (touch ? colW / 2 - zone / 2 : P ? colW / 2 - 50 : Math.max(name.width / 2 + 34, colW / 2 - 36));
        const a = this.put(
          this.add
            .text(ax + dir * out, dy, dir < 0 ? '◀' : '▶', { fontFamily: FONT, fontSize: fpx(P ? 48 : 30, 18), color: many ? CREAM : '#5a6878' })
            .setOrigin(0.5),
        );
        this.put(this.add.zone(ax, dy, touch ? zone : a.width, touch ? zone : a.height).setInteractive({ useHandCursor: true })).on('pointerdown', () => this.cycleDevice(i, dir));
      }
    }
    // Vidas da dupla pela dificuldade.
    const lives = LIVES[this.diff];
    this.put(
      this.add
        .text(W / 2, livesY, trf('{0}  ·  {1} vidas da dupla', tr(DIFF_NAME[this.diff]), lives), {
          fontFamily: FONT,
          fontSize: fpx(P ? 40 : 24),
          color: CREAM,
          stroke: '#10223a',
          strokeThickness: 7,
        })
        .setOrigin(0.5),
    );
  }

  // =============================================================================================
  // Mapa das 5 fases
  // =============================================================================================

  private createMap(): void {
    backdrop(this, 'O ELO PARTIDO');
    const P = VIEW.portrait;
    const HH = this.scale.height;
    const n = COOP_LEVEL_IDS.length;
    // Deitado: o nome em 2 linhas embaixo da fase 1 não encosta no painel (no celular a letra é maior).
    // Em pé, com 5 nós: a onda é alta o bastante para o nome do nó de cima caber acima dos nós vizinhos.
    const midY = P ? Math.max(640, HH * 0.35) : cssScale() < 0.8 ? 280 : 288;
    const wave = P ? (HH < 1900 ? 140 : 172) : cssScale() < 0.8 ? 30 : 40;
    // Em pé: 880, para as pontas (bonecos e o nome do chefe) não passarem da borda da tela.
    const span = P ? 880 : 960;
    this.nodeXY = COOP_LEVEL_IDS.map((_, i) => [W / 2 - span / 2 + (i * span) / (n - 1), midY + (i % 2 ? -wave : wave)]);
    // Trilha pontilhada entre as fases (aberta até onde a dupla chegou).
    // Quadradinhos de pixel com contorno escuro (como a trilha do mapa de fases), em posição par.
    const path = this.add.graphics();
    const sq = P ? 10 : 8;
    this.namesEnd = 0;
    this.nameBoxes = [];
    COOP_LEVEL_IDS.forEach((id, i) => this.drawNode(id, i));
    for (let i = 0; i < n - 1; i++) {
      const [x0, y0] = this.nodeXY[i];
      const [x1, y1] = this.nodeXY[i + 1];
      const open = unlocked(COOP_LEVEL_IDS[i + 1], this.done);
      for (let t = 0.12; t < 0.9; t += 0.08) {
        const x = Math.round((x0 + (x1 - x0) * t) / 2) * 2;
        const y = Math.round((y0 + (y1 - y0) * t) / 2) * 2;
        // A trilha não passa por cima do nome de uma fase.
        if (this.nameBoxes.some((b) => b.contains(x, y))) continue;
        path.fillStyle(INK, 1).fillRect(x - sq / 2 - 2, y - sq / 2 - 2, sq + 4, sq + 4);
        path.fillStyle(open ? 0xfff7dc : 0x5a6878, 1).fillRect(x - sq / 2, y - sq / 2, sq, sq);
        if (open) path.fillStyle(0xc8bca4, 1).fillRect(x - sq / 2, y + sq / 2 - 2, sq, 2);
      }
    }

    // Pico e Bolota em pé sobre a fase escolhida.
    this.walkers = BASE_CHAR.map((c, i) => {
      const d = CHARS[c];
      const s = this.add
        .sprite(0, 0, idleKey(this, c))
        .setOrigin(0.5, d.feetY / d.frame)
        .setScale(P ? 2 : 1)
        .setFlipX(i === 1)
        .setDepth(5);
      if (this.anims.exists(idleKey(this, c))) s.play(idleKey(this, c));
      return s;
    });
    this.placeWalkers(false);

    // Painel da fase.
    const py = P ? Math.round(this.namesEnd + 44) : 470;
    const pw = P ? 1120 : 1000;
    const ph = P ? Phaser.Math.Clamp(pillRows(HH).y1 - 150 - py, 260, 420) : 120;
    const g = this.add.graphics();
    g.fillStyle(0x10223a, 0.92).fillRoundedRect(W / 2 - pw / 2, py, pw, ph, 18);
    g.lineStyle(3, 0xfff7dc, 0.8).strokeRoundedRect(W / 2 - pw / 2, py, pw, ph, 18);
    this.mapInfoTitle = this.add.text(W / 2 - pw / 2 + 26, py + (P ? 30 : 16), '', { fontFamily: FONT, fontSize: fpx(P ? 44 : 28), color: '#ffe066' });
    boxTr(this.mapInfoTitle, pw - 120);
    this.mapInfoCheck = this.add.image(0, 0, 'icon_check').setOrigin(0, 0.5).setScale(P ? 2 : 1).setVisible(false);
    this.mapInfo = this.add.text(W / 2 - pw / 2 + 26, py + (P ? 116 : cssScale() < 0.8 ? 53 : 56), '', {
      fontFamily: BODY_FONT,
      fontSize: fpx(P ? 36 : 18),
      color: CREAM,
      wordWrap: { width: pw - 52 },
    });
    this.add
      .text(W / 2, P ? py + ph + 40 : py + ph + 20, trf('{0}  ·  {1} vidas da dupla', tr(DIFF_NAME[this.diff]), LIVES[this.diff]), {
        fontFamily: BODY_FONT,
        fontSize: fpx(P ? 34 : 15),
        color: '#bfd0e0',
      })
      .setOrigin(0.5);

    const { y1, y2 } = P ? pillRows(HH) : { y1: 668, y2: 668 };
    const s1 = pillScale(P ? 1.3 : 0.8);
    const wide = (w: number) => (P ? pillWidth(540, s1, w) : w);
    hotkey(this, pillButton(this, P ? W / 2 - 290 : 170, y2, '◀ DUPLA', () => this.back(), wide(220)).setScale(pillScale(P ? 1.3 : 0.85)), 'ESC', PAD.B, () => this.back());
    hotkey(this, pillButton(this, P ? W / 2 - 290 : 470, y1, 'HISTÓRIA', () => this.go('intro'), wide(220), 0xd8b8ff).setScale(s1), 'H', PAD.Y, () => this.go('intro'));
    // Atalho para jogar o coop pela internet: a sala já abre com COOP escolhido.
    const ready = onlineReady();
    const online = () => {
      // Sem o servidor ligado, o botão fica cinza e só avisa (a tela do online explica).
      if (!ready) return void sfx('click');
      sfx('pick');
      this.scene.start('online', { mode: 'coop', coop: { level: COOP_LEVEL_IDS[this.sel], diff: this.diff } });
    };
    hotkey(this, pillButton(this, P ? W / 2 + 290 : 760, y1, 'JOGAR ONLINE', online, wide(P ? 300 : 270), ready ? 0x9fe8ff : 0x8a96a8).setScale(s1).setAlpha(ready ? 1 : 0.75), 'O', PAD.X, online);
    hotkey(this, pillButton(this, P ? W / 2 + 290 : W - 180, y2, 'ENTRAR  ▶', () => this.enter(), 240, 0xffe066).setScale(pillScale(P ? 1.5 : 0.95)), 'ENTER', PAD.A, () => this.enter());
    const kb = this.input.keyboard!;
    for (const k of ['LEFT', 'A']) kb.on(`keydown-${k}`, () => this.moveSel(-1));
    for (const k of ['RIGHT', 'D']) kb.on(`keydown-${k}`, () => this.moveSel(1));
    kb.on('keydown-SPACE', () => this.enter());
    this.updateMapInfo();
  }

  private drawNode(id: CoopLevelId, i: number): void {
    const P = VIEW.portrait;
    const [x, y] = this.nodeXY[i];
    const open = unlocked(id, this.done);
    const won = this.done.includes(id);
    const boss = id === 'coop_boss';
    const r = nodeR(id);
    const g = nodeImage(this, Math.round(r / 2), open ? LEVEL_TINT[id] : 0x3a4a5a, won ? 'won' : open ? 'open' : 'locked');
    const label = this.add
      .text(0, 0, String(i + 1), { fontFamily: FONT, fontSize: `${Math.round(r * 0.95)}px`, color: open ? CREAM : '#6a7888', stroke: '#10223a', strokeThickness: 6 })
      .setOrigin(0.5);
    // Ícones em pixel (nada de emoji/glifo de fonte): caveira no chefe, cadeado e visto.
    const isc = P ? 2 : 1;
    const skull = boss && this.textures.exists('sym_skull');
    // A caveira do Troll em escala inteira grande: o nó do chefe é o mais forte do mapa.
    const parts: Phaser.GameObjects.GameObject[] = [g, skull ? this.add.image(0, 0, 'sym_skull').setScale(P ? 3 : 2).setTint(open ? 0xffffff : 0x8a98a8) : label];
    if (!skull) label.setText(boss ? '☠' : String(i + 1));
    else label.destroy();
    if (!open) parts.push(this.add.image(Math.round(r * (P ? 0.85 : 0.55)), Math.round(r * (P ? 0.85 : 0.55)), 'coop_lock').setScale(P ? 1.5 : 1));
    if (won) parts.push(this.add.image(Math.round(r * 0.62), Math.round(-r * 0.62), 'icon_check').setScale(isc));
    const name = this.add
      .text(0, r + (P ? 34 : 22), COOP_CHAPTERS[id].title, { fontFamily: FONT, fontSize: fpx(P ? 28 : 18, TAG), color: open ? CREAM : '#8a98a8', stroke: '#10223a', strokeThickness: 6, align: 'center', wordWrap: { width: P ? 310 : 220 } })
      .setOrigin(0.5, 0);
    // Deitado, 2 linhas: o painel vem logo abaixo.
    if (cssScale() < 0.95) fitInto(name, P ? 330 : 240, P ? Infinity : 462 - y - r - 22);
    this.namesEnd = Math.max(this.namesEnd, y + name.y + name.displayHeight);
    this.nameBoxes.push(new Phaser.Geom.Rectangle(x - name.displayWidth / 2 - 10, y + name.y - 10, name.displayWidth + 20, name.displayHeight + 16));
    parts.push(name);
    const c = this.add.container(x, y, parts).setSize(r * 2, r * 2).setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => {
      if (this.sel === i) this.enter();
      else this.setSel(i);
    });
  }

  private placeWalkers(tween: boolean): void {
    const [x, y] = this.nodeXY[this.sel] ?? [W / 2, 300];
    const r = nodeR(COOP_LEVEL_IDS[this.sel]);
    this.walkers.forEach((s, i) => {
      const tx = x + (i === 0 ? -1 : 1) * (VIEW.portrait ? 46 : 30);
      const ty = y - r - 4;
      if (!tween) return void s.setPosition(tx, ty);
      this.tweens.killTweensOf(s);
      s.setFlipX(tx < s.x);
      this.tweens.add({ targets: s, x: tx, y: ty, duration: 380, ease: 'Sine.easeInOut', onComplete: () => s.setFlipX(i === 1) });
    });
  }

  private moveSel(dir: number): void {
    const next = Phaser.Math.Clamp(this.sel + dir, 0, COOP_LEVEL_IDS.length - 1);
    if (next === this.sel) return;
    this.setSel(next);
  }

  private setSel(i: number): void {
    this.sel = i;
    sfx('select');
    this.placeWalkers(true);
    this.updateMapInfo();
  }

  private updateMapInfo(): void {
    const id = COOP_LEVEL_IDS[this.sel];
    const ch = COOP_CHAPTERS[id];
    const open = unlocked(id, this.done);
    const tag = id === 'coop_boss' ? tr('CHEFE') : trf('FASE {0}', this.sel + 1);
    const t = this.mapInfoTitle?.setText(`${tag}  ·  ${tr(ch.title)}`);
    if (t && this.mapInfoCheck) this.mapInfoCheck.setPosition(Math.round(t.x + t.width + 16), Math.round(t.y + t.height / 2)).setVisible(this.done.includes(id));
    // Fase já jogada: presentes achados e melhor tempo na linha de baixo.
    const save = readSave();
    const got = save.gifts?.[id]?.length ?? 0;
    const best = save.best?.[id];
    const marks = [id !== 'coop_boss' && (got || best) ? trf('Presentes {0}/{1}', got, COOP_GIFTS) : '', best ? trf('Melhor tempo {0} s', best.toFixed(1)) : ''].filter(Boolean).join('  ·  ');
    const about = tr(open ? ch.blurb : id === 'coop_boss' ? 'Trancada: vençam A Mata das Teias para chegar ao Vau Fundo.' : 'Trancada: vençam a fase anterior juntos.');
    if (this.mapInfo) noTr(this.mapInfo).setText(open && marks ? `${about}\n${marks}` : about);
  }

  private enter(): void {
    const id = COOP_LEVEL_IDS[this.sel];
    if (!unlocked(id, this.done)) {
      sfx('hit');
      this.cameras.main.shake(120, 0.004);
      return;
    }
    sfx('pick');
    this.go('chapter', { level: id });
  }

  private play(id: CoopLevelId): void {
    const idx = levelIndexOf(id);
    this.scene.start('loading', {
      next: 'game',
      data: { mode: 'coop', devices: [...this.devices], coop: { level: id, diff: this.diff }, ...(idx >= 0 ? { level: idx } : {}) },
    });
  }

  // =============================================================================================
  // Diálogo (abertura, capítulos e final): retratos grandes, plaquinha do nome, texto letra a letra
  // =============================================================================================

  private dialog(ch: CoopChapter, after: () => void): void {
    const P = VIEW.portrait;
    const HH = this.scale.height;
    this.afterDialog = after;
    this.lines = ch.lines;
    this.lineIdx = Math.min(this.lastData.line ?? 0, ch.lines.length - 1) - 1;
    this.dlgDone = false;
    // Céu da noite em que o elo caiu: o mesmo fundo das telas de menu, mais escuro.
    backdrop(this, '');
    this.add.rectangle(0, 0, W, HH, 0x0b1626, 0.55).setOrigin(0);
    const title = this.add
      .text(W / 2, P ? 200 : 60, ch.title.toUpperCase(), { fontFamily: FONT, fontSize: P ? '68px' : '44px', color: CREAM, stroke: '#10223a', strokeThickness: 11 })
      .setOrigin(0.5);
    boxTr(title, P ? W - 160 : W - 520);
    this.add
      .text(W / 2, P ? 256 : 108, ch.blurb, { fontFamily: BODY_FONT, fontSize: fpx(P ? 36 : 18), color: '#bfd0e0', align: 'center', wordWrap: { width: P ? 1100 : 1000 } })
      .setOrigin(0.5, P ? 0 : 0.5);
    const boxH = P ? 620 : 190;
    const boxTop = P ? HH - boxH - 300 : 720 - boxH - 30;
    const g = this.add.graphics().setDepth(8);
    g.fillStyle(INK, 0.95).fillRoundedRect(36, boxTop, W - 72, boxH, 18);
    g.lineStyle(4, 0xfff7dc, 0.9).strokeRoundedRect(36, boxTop, W - 72, boxH, 18);
    this.dlgPlate = this.add.graphics().setDepth(9);
    this.dlgName = this.add.text(90, boxTop - 4, '', { fontFamily: FONT, fontSize: fpx(parseFloat(textPx(P ? 44 : 26, 1.25))), color: '#ffffff', stroke: '#10223a', strokeThickness: 6 }).setOrigin(0, 0.5).setDepth(10);
    this.dlgText = this.add
      .text(76, boxTop + (P ? 76 : 36), '', { fontFamily: BODY_FONT, fontSize: fpx(parseFloat(textPx(P ? 52 : 26, 1.25))), color: CREAM, wordWrap: { width: W - 160 }, lineSpacing: 6 })
      .setDepth(10);
    this.dlgArrow = this.add.text(W - 80, boxTop + boxH - 30, '▼', { fontFamily: FONT, fontSize: fpx(P ? 36 : 24, TAG), color: '#ffe066' }).setOrigin(0.5).setDepth(10);
    this.tweens.add({ targets: this.dlgArrow, y: this.dlgArrow.y + 8, duration: 420, yoyo: true, repeat: -1 });
    // Retratos: Pico à esquerda, Bolota (ou o troll) à direita; 'dupla' destaca os dois.
    const feet = boxTop + 26;
    // Uma escala inteira só, pelo maior `head` da dupla (o troll fica um degrau abaixo): Pico e Bolota
    // com o pixel do mesmo tamanho.
    const target = P ? 520 : 300;
    const sc = Math.max(1, Math.round(target / (Math.max(...BASE_CHAR.map((c) => CHARS[c].head)) + 40))) + (P ? 1 : 0);
    const place = (who: CoopSpeaker, side: 'left' | 'right') => {
      const id = speakerChar(who);
      if (!id) return;
      const d = CHARS[id];
      const x = side === 'left' ? W * (P ? 0.28 : 0.22) : W * (P ? 0.72 : 0.78);
      const sp = this.add
        .sprite(x, feet, idleKey(this, id))
        .setOrigin(0.5, d.feetY / d.frame)
        .setScale(who === 'troll' ? Math.max(1, sc - 1) : sc)
        .setFlipX(side === 'right')
        .setDepth(6)
        .setAlpha(0);
      if (this.anims.exists(idleKey(this, id))) sp.play(idleKey(this, id));
      this.portraits[who] = sp;
    };
    place('pico', 'left');
    place(ch.lines.some((l) => l.who === 'troll') ? 'troll' : 'bolota', 'right');
    // Com o troll em cena, a Bolota fica atrás do Pico (menor), para a dupla aparecer junta.
    if (this.portraits.troll) {
      place('bolota', 'left');
      this.portraits.bolota?.setX(W * (P ? 0.12 : 0.08)).setDepth(5);
    }

    const touch = wantsTouchControls();
    const zone = this.add.zone(0, 0, W, HH).setOrigin(0).setInteractive().setDepth(1);
    zone.on('pointerdown', () => this.advance());
    hotkey(this, pillButton(this, W - (P ? 256 : touch ? 170 : 120), P ? HH - 150 : touch ? 50 : 44, 'PULAR ▶▶', () => this.finishDialog(), P ? 232 : 200).setScale(P ? 1.7 : touch ? 1 : 0.7).setDepth(12), 'ESC', PAD.B, () => this.finishDialog());
    const kb = this.input.keyboard!;
    for (const k of ['ENTER', 'SPACE', 'F', 'J']) kb.on(`keydown-${k}`, () => this.advance());
    this.advance();
    // Girou no meio da conversa: a frase volta inteira.
    if (this.lastData.line !== undefined && this.typing) this.advance();
  }

  private advance(): void {
    if (this.dlgDone) return;
    if (this.typing) {
      // Toque no meio da frase: mostra a frase inteira.
      this.typing.remove();
      this.typing = undefined;
      noTr(this.dlgText!).setText(this.fullText);
      this.dlgArrow?.setVisible(true);
      return;
    }
    this.lineIdx++;
    if (this.lineIdx >= this.lines.length) return this.finishDialog();
    if (this.lineIdx > 0) sfx('click');
    this.showLine(this.lines[this.lineIdx]);
  }

  private finishDialog(): void {
    if (this.dlgDone) return;
    this.dlgDone = true;
    this.typing?.remove();
    this.typing = undefined;
    sfx('select');
    this.afterDialog();
  }

  private showLine(line: CoopLine): void {
    const P = VIEW.portrait;
    for (const [who, sp] of Object.entries(this.portraits) as Array<[CoopSpeaker, Phaser.GameObjects.Sprite]>) {
      const on = line.who === who || (line.who === 'dupla' && (who === 'pico' || who === 'bolota'));
      if (sp.alpha === 0) this.tweens.add({ targets: sp, alpha: 1, duration: 240 });
      sp.setTint(on ? 0xffffff : 0x4a5570);
      if (on) this.tweens.add({ targets: sp, y: sp.y - 10, duration: 120, yoyo: true });
    }
    const name = tr(COOP_SPEAKER_NAME[line.who]).toUpperCase();
    const t = this.dlgName!;
    noTr(t).setText(name);
    const pw = t.width + 50;
    const ph = P ? 72 : 44;
    const px = t.x - 20;
    const py = t.y;
    this.dlgPlate!.clear()
      .fillStyle(INK, 1)
      .fillRect(px - 4, py - ph / 2 - 4, pw + 8, ph + 8)
      .fillStyle(0xfff7dc, 1)
      .fillRect(px - 2, py - ph / 2 - 2, pw + 4, ph + 4)
      .fillStyle(speakerColor(line.who), 1)
      .fillRect(px, py - ph / 2, pw, ph);
    this.fullText = tr(line.text);
    const txt = noTr(this.dlgText!);
    txt.setText('');
    this.dlgArrow?.setVisible(false);
    if (typeDelay() === 0) {
      txt.setText(this.fullText);
      this.dlgArrow?.setVisible(true);
      return;
    }
    let n = 0;
    this.typing = this.time.addEvent({
      delay: typeDelay(),
      repeat: this.fullText.length - 1,
      callback: () => {
        n++;
        txt.setText(this.fullText.slice(0, n));
        if (n >= this.fullText.length) {
          this.typing = undefined;
          this.dlgArrow?.setVisible(true);
        }
      },
    });
  }

  /** Depois do final: cartão "continua" e volta ao mapa. */
  private endCard(): void {
    this.tweens.killAll();
    this.children.removeAll(true);
    this.ended = true;
    this.input.keyboard?.removeAllListeners();
    const P = VIEW.portrait;
    const HH = this.scale.height;
    backdrop(this, 'O ELO PARTIDO');
    this.add.rectangle(0, 0, W, HH, 0x0b1626, 0.4).setOrigin(0);
    const card = this.add
      .text(W / 2, HH * 0.36, 'A DUPLA PASSOU O VAU', { fontFamily: FONT, fontSize: P ? '70px' : '48px', color: '#ffe066', stroke: '#10223a', strokeThickness: 11 })
      .setOrigin(0.5);
    boxTr(card, W - 160);
    this.add
      .text(W / 2, HH * 0.36 + (P ? 110 : 70), 'O elo aponta para o meio da ilha. A história de Pico e Bolota continua...', {
        fontFamily: BODY_FONT,
        fontSize: fpx(P ? 38 : 22),
        color: CREAM,
        align: 'center',
        wordWrap: { width: P ? 1100 : 900 },
      })
      .setOrigin(0.5);
    // Os dois lado a lado, juntos.
    BASE_CHAR.forEach((c, i) => {
      const d = CHARS[c];
      const s = this.add
        .sprite(W / 2 + (i === 0 ? -1 : 1) * (P ? 170 : 80), HH * 0.36 + (P ? 580 : 250), idleKey(this, c))
        .setOrigin(0.5, d.feetY / d.frame)
        .setScale(P ? 3 : 1)
        .setFlipX(i === 1);
      if (this.anims.exists(idleKey(this, c))) s.play(idleKey(this, c));
    });
    const done = () => this.go('map', { level: 'coop_boss' });
    hotkey(this, pillButton(this, W / 2, P ? HH - 200 : 650, 'VOLTAR AO MAPA', done, 320, 0xffe066).setScale(pillScale(P ? 1.6 : 1)), 'ENTER', PAD.A, done);
  }

  // =============================================================================================
  // Controles físicos (o teclado e o toque já são tratados pelos botões/hotkeys)
  // =============================================================================================

  update(): void {
    if (this.stage === 'team') this.refreshTeamHint();
    const pads = connectedPads(this);
    pads.slice(0, 2).forEach((pad, k) => {
      const ax = pad.axes[0]?.getValue() ?? 0;
      const ay = pad.axes[1]?.getValue() ?? 0;
      const b = (i: number) => !!pad.buttons[i]?.pressed;
      const st = { l: b(14) || ax < -0.5, r: b(15) || ax > 0.5, u: b(12) || ay < -0.5, d: b(13) || ay > 0.5, a: b(0), b: b(1), x: b(2), y: b(3), s: b(9) };
      const pv = this.prevPad[k] ?? { l: true, r: true, u: true, d: true, a: true, b: true, x: true, y: true, s: true };
      this.prevPad[k] = st;
      // Nas falas, A passa a frase (B já é o PULAR).
      if ((this.stage === 'intro' || this.stage === 'chapter' || this.stage === 'ending') && st.a && !pv.a) return this.advance();
      const dir = st.l && !pv.l ? -1 : st.r && !pv.r ? 1 : 0;
      if (!dir) return;
      if (this.stage === 'team') {
        // Cada controle troca o lado em que ele está (ou o do seu número, se não estiver em nenhum).
        const mine = this.devices.indexOf(`pad${k}` as DeviceId);
        this.cycleDevice(mine >= 0 ? mine : k, dir);
      } else if (this.stage === 'map') this.moveSel(dir);
    });
  }
}

/** Ícones de pixel do mapa (no lugar de 🔒 e ✔): `coop_lock` 9×10 e `icon_check` 9×8, em 3×. Gerados uma vez. */
function makeMapIcons(scene: Phaser.Scene): void {
  const INK_PX = 0x1d1a2b;
  if (!scene.textures.exists('coop_lock')) {
    const p = new Px(9, 10);
    // Arco de ferro (luz à esquerda, sombra à direita).
    p.rect(3, 1, 3, 1, 0x8a95a3);
    p.rect(2, 2, 1, 2, 0x8a95a3);
    p.rect(6, 2, 1, 2, 0x5f6872);
    // Corpo de latão: luz em cima, sombra embaixo e à direita, furo da chave.
    p.rect(1, 4, 7, 5, 0xd8a530);
    p.rect(1, 4, 7, 1, 0xffe066);
    p.rect(1, 8, 7, 1, 0xa8781a);
    p.rect(7, 5, 1, 3, 0xa8781a);
    p.rect(4, 5, 1, 2, INK_PX);
    p.outline(INK_PX);
    p.toTexture(scene, 'coop_lock', 3);
  }
  if (!scene.textures.exists('icon_check')) {
    const p = new Px(9, 8);
    const rows: Array<[number, number[]]> = [
      [1, [6, 7]],
      [2, [5, 6, 7]],
      [3, [1, 2, 4, 5, 6]],
      [4, [1, 2, 3, 4, 5]],
      [5, [2, 3, 4]],
      [6, [3]],
    ];
    for (const [y, xs] of rows) for (const x of xs) p.set(x, y, y >= 5 || x === Math.max(...xs) ? 0x58b947 : 0x9be37a);
    p.outline(INK_PX);
    p.toTexture(scene, 'icon_check', 3);
  }
}

type NodeState = 'won' | 'open' | 'locked';

/** Mistura `c` com `to` (0..1), para tirar luz e sombra da cor da fase. */
function mixColor(c: number, to: number, k: number): number {
  const ch = (sh: number) => Math.round(((c >> sh) & 255) * (1 - k) + ((to >> sh) & 255) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/**
 * Nó do mapa da dupla em pixel 2× (no lugar do `fillCircle` liso): sombra escura embaixo, contorno,
 * anel de 2 px (ouro quando vencida, creme quando aberta, cinza quando trancada) com luz em cima à
 * esquerda, miolo na cor da fase em 3 tons. `R` é o raio em pixels de arte. Gerado uma vez por chave.
 */
function nodeImage(scene: Phaser.Scene, R: number, tint: number, state: NodeState): Phaser.GameObjects.Image {
  const key = `coop_node_${R}_${tint.toString(16)}_${state}`;
  const c = R + 2;
  const size = 2 * c + 1;
  const hgt = size + 3;
  if (!scene.textures.exists(key)) {
    const p = new Px(size, hgt);
    const inside = (x: number, y: number, cx: number, cy: number, r: number) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r + r * 0.6;
    const [ringL, ringD] = state === 'won' ? [0xffe066, 0xd8a530] : state === 'open' ? [0xfff7dc, 0xc8bca4] : [0x7a8898, 0x5a6878];
    const light = mixColor(tint, 0xffffff, 0.3);
    const shade = mixColor(tint, 0x000000, 0.35);
    for (let y = 0; y < hgt; y++)
      for (let x = 0; x < size; x++) {
        if (inside(x, y, c, c, R + 1)) {
          if (!inside(x, y, c, c, R - 1)) p.set(x, y, x - c + (y - c) < 0 ? ringL : ringD);
          else if (!inside(x, y, c, c - 2, R - 1)) p.set(x, y, shade);
          else if (!inside(x, y, c + 2, c + 2, R - 1) && x <= c && y <= c) p.set(x, y, light);
          else p.set(x, y, tint);
        } else if (inside(x, y, c, c, R + 2) || inside(x, y, c, c + 3, R + 2)) p.set(x, y, INK);
      }
    p.toTexture(scene, key, 2);
  }
  return scene.add.image(0, 0, key).setOrigin(0.5, (c + 0.5) / hgt);
}
