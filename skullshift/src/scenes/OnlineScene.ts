import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, W } from '../config';
import { LEVELS, versusLevels } from '../game/level';
import { playerName } from '../game/names';
import { noTr, tr, trf } from '../i18n';
import { COOP_CHAPTERS, COOP_LEVEL_IDS, type CoopLevelId } from '../data/coop';
import { LIVES, type CoopDifficulty } from '../game/coop';
import { coopUnlocked, loadCoop, setCoopDiff } from '../game/coopsave';
// Põe as fases do coop em LEVELS (o índice que vai no 'start' é o da fase coop nessa lista).
import '../game/coopslot';
import { COOP_DIFF_NAME, COOP_DIFFS } from './CoopScene';
import { backdrop } from '../ui/backdrop';
import { pillButton } from '../ui/devices';
import { hotkey, PAD } from '../ui/hotkey';
import { delayFor, LEVEL_MISMATCH, OnlineMatch, type MatchMode, type RoomChoice, type StartMode } from '../net/match';
import { bindOnline, currentOnline, unbindOnline } from '../net/online';
import { CODE_ALPHABET, createRoom, joinRoom, RoomError, type HostRoom, type Room } from '../net/room';
import type { SignalStore } from '../net/store';
import { GAME_BUILD } from '../net/version';
import { inviteUrl, parseInvite } from '../net/invite';

/** Convite aberto pelo link (?sala=...): usado uma vez, ao abrir o jogo. */
let invite = parseInvite(location.search);
export function takeInvite(): string | null {
  const c = invite;
  invite = null;
  return c;
}

type Stage = 'home' | 'host' | 'join';
const CODE_LEN = 5;
const KEYS = [...CODE_ALPHABET.split(''), '⌫', 'OK'];
/** No celular em pé tudo fica maior (a tela é estreita e alta). */
const K = () => (VIEW.portrait ? 2 : 1);
const cols = () => (VIEW.portrait ? 7 : 11);
/** Linhas da sala de quem criou: modo, fase e (só no coop) dificuldade. */
type Row = 'mode' | 'level' | 'diff';
const DIM = '#6a7888';
/** Largura da borda em zigue-zague do fundo (`backdrop`: até 54 px de cada lado). */
const EDGE = 54;

/**
 * Nome do amigo na sala: o nome padrão ("Player 1", igual nos dois aparelhos) vira "Jogador N" pelo
 * lugar dele na sala (quem criou é o 1, quem entrou é o 2); nome escolhido fica como veio.
 */
function peerLabel(name: string, seat: number, fallback: string): string {
  const n = name.trim();
  if (!n) return tr(fallback);
  return /^Player \d$/.test(n) ? trf('Jogador {0}', seat + 1) : n;
}

/** Fases do coop que quem criou a sala já liberou no save do coop dele. */
const coopOpen = (): CoopLevelId[] => {
  const s = loadCoop();
  return COOP_LEVEL_IDS.filter((id) => coopUnlocked(id, s));
};

/** Nome da fase do coop como no mapa do coop ("FASE 2  ·  O Vau da Maré", "CHEFE  ·  O Troll do Vau"). */
function coopLevelLabel(id: CoopLevelId): string {
  const tag = id === 'coop_boss' ? tr('CHEFE') : trf('FASE {0}', COOP_LEVEL_IDS.indexOf(id) + 1);
  return `${tag}  ·  ${tr(COOP_CHAPTERS[id].title)}`;
}

/**
 * Online amigável (sem ranqueada): criar uma sala e passar o código, ou entrar com o código do
 * amigo. O Firebase só apresenta os dois; a partida vai direto de um computador para o outro.
 * Tudo funciona por teclado, controle ou toque.
 */
export class OnlineScene extends Phaser.Scene {
  private stage: Stage = 'home';
  private ui: Phaser.GameObjects.GameObject[] = [];
  private status?: Phaser.GameObjects.Text;
  private code = '';
  private codeText?: Phaser.GameObjects.Text;
  /** Título da tela de entrar (muda quando o convidado liga). */
  private title?: Phaser.GameObjects.Text;
  private grid: Phaser.GameObjects.Text[] = [];
  private gridSel = 0;
  private level = versusLevels()[0];
  private levelText?: Phaser.GameObjects.Text;
  /** Modo da sala (quem criou escolhe; o padrão é o Versus). */
  private mode: MatchMode = 'versus';
  private coopLevel: CoopLevelId = COOP_LEVEL_IDS[0];
  private diff: CoopDifficulty = 'normal';
  /** Linha da sala em foco (↑/↓ no teclado e no controle; o toque usa as setas de cada linha). */
  private row: Row = 'mode';
  private modeTexts: Phaser.GameObjects.Text[] = [];
  private diffText?: Phaser.GameObjects.Text;
  private arrows: Partial<Record<Row, Phaser.GameObjects.Text[]>> = {};
  private invite?: Phaser.GameObjects.Container;
  /** Convidado: o que quem criou a sala escolheu. */
  private roomText?: Phaser.GameObjects.Text;
  private room?: Room;
  private match?: OnlineMatch;
  private delay = 4;
  private busy = false;
  /**
   * Cada CRIAR SALA ou ENTRAR é uma tentativa; CANCELAR e VOLTAR passam para a seguinte, e o que
   * a tentativa velha ainda estava esperando (sala, conexão, ping) é descartado quando chega.
   */
  private attempt = 0;
  private prevPad = { l: true, r: true, u: true, d: true, a: true, b: true, lb: true, rb: true };

  constructor() {
    super('online');
  }

  private autoCode: string | null = null;

  /** Para onde o VOLTAR da tela inicial leva (o atalho do coop volta ao mapa do coop). */
  private from: 'menu' | 'coop' = 'menu';

  init(data: { code?: string; mode?: MatchMode }): void {
    this.autoCode = data?.code ?? null;
    this.mode = data?.mode === 'coop' ? 'coop' : 'versus';
    this.from = data?.mode === 'coop' ? 'coop' : 'menu';
    const save = loadCoop();
    const open = coopOpen();
    this.coopLevel = open.find((id) => !save.done.includes(id)) ?? open[open.length - 1] ?? COOP_LEVEL_IDS[0];
    this.diff = save.diff;
    this.row = 'mode';
  }

  create(): void {
    backdrop(this, 'ONLINE · AMIGÁVEL');
    this.events.once('shutdown', () => {
      // Saiu sem começar a partida: fecha a sala e a conexão.
      if (!currentOnline()) {
        this.match?.leave();
        void this.room?.close();
      }
    });
    const kb = this.input.keyboard!;
    kb.on('keydown', (e: KeyboardEvent) => this.onKey(e));
    this.home();
    // Veio pelo link do amigo: já entra na sala.
    if (this.autoCode) {
      const code = this.autoCode;
      this.autoCode = null;
      this.join();
      this.code = code;
      this.refreshCode();
      void this.tryJoin();
    }
  }

  private clear(): void {
    this.ui.forEach((o) => o.destroy());
    this.ui = [];
    this.grid = [];
    this.status = undefined;
    this.codeText = undefined;
    this.title = undefined;
    this.levelText = undefined;
    this.modeTexts = [];
    this.diffText = undefined;
    this.arrows = {};
    this.invite = undefined;
    this.roomText = undefined;
  }

  private text(x: number, y: number, s: string, size: number, color = '#fff7dc', font = FONT): Phaser.GameObjects.Text {
    const t = this.add
      .text(x, y, s, { fontFamily: font, fontSize: `${size * K()}px`, color, stroke: '#1d1a2b', strokeThickness: font === FONT ? 8 * K() : 0, align: 'center', wordWrap: { width: W - 160 } })
      .setOrigin(0.5);
    this.ui.push(t);
    return t;
  }

  private button(x: number, y: number, label: string, act: () => void, key: string, pad: number, w = 320, color?: number): Phaser.GameObjects.Container {
    const b = hotkey(this, pillButton(this, x, y, label, act, w, color), key, pad, act);
    if (VIEW.portrait) b.setScale(1.9);
    this.ui.push(b);
    return b;
  }

  private get H(): number {
    return this.scale.height;
  }

  // ---------- telas ----------

  private home(): void {
    this.stage = 'home';
    this.clear();
    const mid = this.H / 2;
    this.text(W / 2, mid - (VIEW.portrait ? 420 : 170), 'Jogue com um amigo pela internet: Versus ou Coop.', 30, '#fff7dc', BODY_FONT);
    this.text(W / 2, mid - (VIEW.portrait ? 270 : 125), 'Sem ranking: partidas amigáveis, os dois com as mesmas habilidades.', 22, '#bfe9ff', BODY_FONT);
    const gap = 90 * K();
    this.button(W / 2, mid - 20 * K(), 'CRIAR SALA', () => void this.host(), 'C', PAD.X, 360, 0xffe066);
    // A troca de tela fica para o quadro seguinte: senão a mesma tecla E (ou o A do controle)
    // também cairia na grade de letras.
    this.button(W / 2, mid - 20 * K() + gap, 'ENTRAR COM CÓDIGO', () => void this.time.delayedCall(0, () => this.join()), 'E', PAD.A, 360);
    this.button(W / 2, mid - 20 * K() + gap * 2, '◀  VOLTAR', () => this.back(), 'ESC', PAD.B, 240);
    this.status = this.text(W / 2, mid + gap * 3, '', 24, '#ffb3a8', BODY_FONT);
  }

  private async store(): Promise<SignalStore> {
    // ?online=local: duas abas do mesmo navegador, sem Firebase (desenvolvimento e testes).
    if (new URLSearchParams(location.search).get('online') === 'local') return (await import('../net/localstore')).localTabStore();
    const fb = await import('../net/firebase');
    if (!fb.onlineConfigured()) throw new Error('not-configured');
    return fb.firebaseStore();
  }

  /** Cancela a tentativa em andamento: fecha a sala, avisa o amigo e libera os botões. */
  private cancel(): void {
    this.attempt++;
    const room = this.room;
    const match = this.match;
    this.room = undefined;
    this.match = undefined;
    this.busy = false;
    if (room && 'stop' in room) (room as HostRoom).stop();
    void room?.close().catch(() => {});
    if (match) {
      match.leave();
      unbindOnline(match);
    }
  }

  private async host(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    const my = ++this.attempt;
    const stale = () => my !== this.attempt;
    this.say('conectando…');
    try {
      const store = await this.store();
      if (stale()) return;
      const room = await createRoom(store, { version: GAME_BUILD });
      // Cancelou enquanto criava: a sala nova não serve para ninguém.
      if (stale()) return void room.close().catch(() => {});
      this.room = room;
      this.hostScreen(room);
      await room.waitGuest();
      if (stale()) return;
      this.say('o amigo entrou! ligando direto…');
      await this.connect(room, my);
      if (stale()) return;
      const rtt = await this.match!.measure(5);
      if (stale()) return;
      await new Promise<void>((r) => this.match!.onHello(r));
      if (stale()) return;
      this.delay = delayFor(rtt, this.match!.jitter);
      this.say(trf('{0} entrou · ping {1} ms', peerLabel(this.match!.peerName, 1, 'Amigo'), Math.round(rtt)), '#b6f0a0');
      // O convite já não serve: o COMEÇAR fica no lugar dele.
      this.invite?.destroy();
      this.invite = undefined;
      this.sendRoom();
      const go = this.button(W / 2, this.inviteY(), 'COMEÇAR  ▶', () => this.begin(), 'ENTER', PAD.A, 300, 0xffe066);
      this.tweens.add({ targets: go, scale: go.scale * 1.06, duration: 500, yoyo: true, repeat: -1 });
    } catch (e) {
      if (!stale()) this.fail(e);
    } finally {
      if (!stale()) this.busy = false;
    }
  }

  private hostScreen(room: HostRoom): void {
    this.stage = 'host';
    this.clear();
    const mid = this.H / 2;
    this.text(W / 2, mid - 230 * K(), 'Código da sala', 30);
    this.text(W / 2, mid - 150 * K(), room.code.split('').join(' '), 96, '#ffe066');
    this.text(W / 2, mid - 70 * K(), 'Passe este código para o seu amigo.', 24, '#fff7dc', BODY_FONT);
    // Modo, fase e dificuldade (só quem criou escolhe): ↑/↓ escolhe a linha e ◀ ▶ muda, no teclado e
    // no controle (LB/RB mudam sempre a fase); no toque, as setas de cada linha e as palavras do modo.
    const rowY = (r: Row) => mid + (r === 'mode' ? -20 : r === 'level' ? 30 : 80) * K();
    // Setas pela largura útil (sem a borda em zigue-zague): todas na mesma coluna, com margem da borda
    // em pé e deitado; deitado ficam mais perto do meio (330), como antes.
    for (const r of ['mode', 'level', 'diff'] as Row[]) {
      this.arrows[r] = [-1, 1].map((dir) => {
        const t = this.text(W / 2, rowY(r), dir < 0 ? '◀' : '▶', 40, '#ffe066');
        const ax = Math.min(VIEW.portrait ? Infinity : 330, W / 2 - EDGE - 24 * K() - t.displayWidth / 2);
        return t
          .setX(W / 2 + dir * ax)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', () => {
            this.row = r;
            this.shift(dir);
          });
      });
    }
    this.modeTexts = (['versus', 'coop'] as MatchMode[]).map((m, i) =>
      this.text(W / 2 + (i === 0 ? -1 : 1) * 110 * K(), rowY('mode'), m === 'versus' ? 'VERSUS' : 'COOP', 28)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          this.row = 'mode';
          this.setMode(m);
        }),
    );
    this.levelText = this.text(W / 2, rowY('level'), '', 28, '#bfe9ff');
    this.diffText = noTr(this.text(W / 2, rowY('diff'), '', 24, '#d8b8ff'));
    this.refreshLevel();
    this.status = this.text(W / 2, mid + 130 * K(), 'esperando o amigo…', 26, '#fff7dc', BODY_FONT);
    // Convidar: manda o link (WhatsApp etc. pelo menu de compartilhar do aparelho) ou copia.
    const url = inviteUrl(location.href, room.code);
    this.invite = this.button(W / 2, this.inviteY(), 'CONVIDAR  ↗', () => void this.share(url), 'I', PAD.Y, 300, 0xb6f0a0);
    this.button(W / 2, this.H - (VIEW.portrait ? 160 : 70), 'CANCELAR', () => this.back(), 'ESC', PAD.B, 240);
  }

  /** Altura do CONVIDAR (e do COMEÇAR, que entra no lugar dele quando o amigo chega). */
  private inviteY(): number {
    return this.H - (VIEW.portrait ? 160 : 70) - 90 * K();
  }

  private async share(url: string): Promise<void> {
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    try {
      if (nav.share) {
        await nav.share({ title: 'Skullshift', text: trf('Bora jogar Skullshift! Sala {0}', this.room?.code ?? ''), url });
        return;
      }
      await navigator.clipboard.writeText(url);
      this.say('link copiado! é só colar para o amigo', '#b6f0a0');
    } catch {
      // Sem compartilhar nem área de transferência (ou o jogador cancelou): o código continua na tela.
      if (!nav.share) this.say(trf('mande o código {0} para o amigo', this.room?.code ?? ''), '#fff7dc');
    }
  }

  private shiftLevel(dir: number): void {
    if (this.stage !== 'host') return;
    if (this.mode === 'coop') {
      const ok = coopOpen();
      const at = Math.max(0, ok.indexOf(this.coopLevel));
      this.coopLevel = ok[Phaser.Math.Wrap(at + dir, 0, ok.length)] ?? COOP_LEVEL_IDS[0];
    } else {
      const ok = versusLevels();
      const at = Math.max(0, ok.indexOf(this.level));
      this.level = ok[Phaser.Math.Wrap(at + dir, 0, ok.length)];
    }
    this.refreshLevel();
  }

  /** ◀ ▶ na linha em foco. */
  private shift(dir: number): void {
    if (this.stage !== 'host') return;
    if (this.row === 'mode') this.setMode(this.mode === 'versus' ? 'coop' : 'versus');
    else if (this.row === 'level') this.shiftLevel(dir);
    else if (this.mode === 'coop') {
      this.diff = COOP_DIFFS[Phaser.Math.Wrap(COOP_DIFFS.indexOf(this.diff) + dir, 0, COOP_DIFFS.length)];
      this.refreshLevel();
    }
  }

  private setMode(m: MatchMode): void {
    if (this.stage !== 'host') return;
    this.mode = m;
    if (m === 'versus' && this.row === 'diff') this.row = 'level';
    this.refreshLevel();
  }

  /** ↑/↓: linha em foco (a dificuldade só existe no coop). */
  private moveRow(dir: number): void {
    if (this.stage !== 'host') return;
    const rows: Row[] = this.mode === 'coop' ? ['mode', 'level', 'diff'] : ['mode', 'level'];
    this.row = rows[Phaser.Math.Clamp(rows.indexOf(this.row) + dir, 0, rows.length - 1)];
    this.refreshLevel();
  }

  /** Redesenha a sala de quem criou (modo, fase, dificuldade, linha em foco) e avisa o convidado. */
  private refreshLevel(): void {
    const coop = this.mode === 'coop';
    if (coop) noTr(this.levelText!).setText(coopLevelLabel(this.coopLevel));
    else this.levelText?.setText(trf('FASE {0} · {1}', this.level + 1, LEVELS[this.level].name));
    this.diffText?.setText(coop ? trf('{0}  ·  {1} vidas da dupla', tr(COOP_DIFF_NAME[this.diff]), LIVES[this.diff]) : '');
    this.modeTexts.forEach((t, i) => {
      const on = (i === 0) === !coop;
      t.setColor(on ? '#1d1a2b' : DIM)
        .setStroke(on ? '#ffe066' : '#1d1a2b', 8 * K())
        .setBackgroundColor(on ? '#ffe066' : 'rgba(0,0,0,0)')
        .setPadding(14, 2, 14, 2);
    });
    for (const [r, list] of Object.entries(this.arrows) as Array<[Row, Phaser.GameObjects.Text[]]>) {
      const shown = r !== 'diff' || coop;
      list.forEach((a) => a.setVisible(shown).setColor(r === this.row ? '#ffe066' : DIM));
    }
    this.sendRoom();
  }

  private roomChoice(): StartMode & { level?: number } {
    return this.mode === 'coop' ? { mode: 'coop', coop: { level: this.coopLevel, diff: this.diff } } : { mode: 'versus', level: this.level };
  }

  /** Conta ao convidado o que está escolhido (só quem criou e antes de começar; o match reenvia quando ele chega). */
  private sendRoom(): void {
    const m = this.match;
    if (this.stage !== 'host' || !m || m.seat !== 0 || m.phase !== 'lobby' || m.peerLeft) return;
    m.sendRoom(this.roomChoice());
  }

  /** Convidado: mostra o modo e a fase que quem criou a sala escolheu. */
  private onRoom(c: RoomChoice): void {
    if (!this.roomText?.scene) return;
    let s: string;
    if (c.mode === 'coop' && c.coop) s = `${tr('COOP')}  ·  ${coopLevelLabel(c.coop.level)}\n${trf('{0}  ·  {1} vidas da dupla', tr(COOP_DIFF_NAME[c.coop.diff]), LIVES[c.coop.diff])}`;
    else if (c.mode === 'versus' && c.level !== undefined && versusLevels().includes(c.level))
      s = `${tr('VERSUS')}  ·  ${trf('FASE {0} · {1}', c.level + 1, tr(LEVELS[c.level].name))}`;
    else return;
    noTr(this.roomText).setText(s);
  }

  private join(): void {
    this.stage = 'join';
    this.clear();
    this.code = '';
    const mid = this.H / 2;
    this.title = this.text(W / 2, mid - 240 * K(), 'Digite o código da sala do amigo', 30);
    this.codeText = this.text(W / 2, mid - 160 * K(), '', 84, '#ffe066');
    // Grade de letras (controle e toque); no teclado, é só digitar.
    const cw = VIEW.portrait ? 160 : 92;
    const COLS = cols();
    const rh = 78 * K();
    const rows = Math.ceil(KEYS.length / COLS);
    const top = mid - 50 * K();
    KEYS.forEach((k, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const n = Math.min(COLS, KEYS.length - row * COLS);
      const x = W / 2 + (col - (n - 1) / 2) * cw;
      const t = this.text(x, top + row * rh, k, k === 'OK' ? 34 : 40, '#fff7dc')
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
          this.gridSel = i;
          this.press(k);
        });
      this.grid.push(t);
    });
    this.gridSel = 0;
    this.drawGrid();
    this.status = this.text(W / 2, top + rows * rh + 10 * K(), '', 24, '#ffb3a8', BODY_FONT);
    this.button(W / 2, this.H - (VIEW.portrait ? 160 : 60), '◀  VOLTAR', () => this.back(), 'ESC', PAD.B, 240);
    this.refreshCode();
  }

  /**
   * Convidado ligado: a grade de letras sai e, no lugar dela, ficam o aviso e o que quem criou a sala
   * escolheu (modo, fase e, no coop, a dificuldade).
   */
  private joined(): void {
    if (this.stage !== 'join') return;
    this.grid.forEach((t) => t.setVisible(false).disableInteractive());
    const mid = this.H / 2;
    this.title?.setText('Ligado à sala do amigo').setColor('#b6f0a0');
    this.status?.setY(mid - 30 * K());
    this.roomText = this.text(W / 2, mid + 50 * K(), 'quem criou a sala escolhe o modo e a fase…', 24, '#bfe9ff', BODY_FONT);
  }

  private drawGrid(): void {
    this.grid.forEach((t, i) => t.setColor(i === this.gridSel ? '#1d1a2b' : '#fff7dc').setStroke(i === this.gridSel ? '#ffe066' : '#1d1a2b', 8 * K()).setBackgroundColor(i === this.gridSel ? '#ffe066' : 'rgba(0,0,0,0)').setPadding(10, 2, 10, 2));
  }

  private refreshCode(): void {
    const s = this.code.padEnd(CODE_LEN, '_');
    this.codeText?.setText(s.split('').join(' '));
  }

  private press(k: string): void {
    if (this.busy || this.match) return;
    if (k === '⌫') this.code = this.code.slice(0, -1);
    else if (k === 'OK') return void this.tryJoin();
    else if (this.code.length < CODE_LEN) this.code += k;
    this.refreshCode();
    if (this.code.length === CODE_LEN) {
      this.gridSel = KEYS.indexOf('OK');
      this.drawGrid();
    }
  }

  private async tryJoin(): Promise<void> {
    if (this.busy || this.match || this.code.length !== CODE_LEN) return;
    this.busy = true;
    const my = ++this.attempt;
    const stale = () => my !== this.attempt;
    this.say('procurando a sala…', '#fff7dc');
    try {
      const store = await this.store();
      if (stale()) return;
      const room = await joinRoom(store, this.code, { version: GAME_BUILD });
      if (stale()) return void room.close().catch(() => {});
      this.room = room;
      this.say('achei! ligando direto…', '#fff7dc');
      await this.connect(room, my);
      if (stale()) return;
      const m = this.match!;
      this.joined();
      m.onRoom((c) => !stale() && this.onRoom(c));
      m.onHello(() => !stale() && this.say(trf('conectado com {0}! esperando começar…', peerLabel(m.peerName, 0, 'o amigo')), '#b6f0a0'));
    } catch (e) {
      if (!stale()) this.fail(e);
    } finally {
      if (!stale()) this.busy = false;
    }
  }

  private async connect(room: Room, my: number): Promise<void> {
    const { connectPeer } = await import('../net/peer');
    const link = await connectPeer(room, { timeoutMs: 20000 });
    // Cancelou enquanto ligava: desliga a conexão que chegou atrasada.
    if (my !== this.attempt) return link.close();
    const match = new OnlineMatch(link, room.seat, playerName(0));
    this.match = match;
    // Já ligados: a sala no Firebase não é mais necessária.
    void room.close();
    match.onPeerLeft(() => {
      if (this.scene.isActive() && this.match === match) {
        this.match = undefined;
        unbindOnline(match);
        // Um dos dois pediu uma fase que o outro não tem: o aviso de versão, não "o amigo saiu".
        this.fail(new Error(match.leftReason === 'version' ? 'version' : 'left'));
      }
    });
    // A fase escolhida está diferente nos dois (V6): a sala continua; escolham outra.
    match.onMismatch((on) => {
      if (!this.scene.isActive() || this.match !== match) return;
      if (on) this.say(tr(LEVEL_MISMATCH), '#ffb3a8');
      else this.say('');
    });
    bindOnline(this.game, match);
  }

  private begin(): void {
    if (!this.match || this.stage !== 'host') return;
    if (this.mode === 'coop') {
      // A dificuldade escolhida na sala fica no save do coop de quem criou (como no CoopScene).
      setCoopDiff(this.diff);
      // No coop vale o id da fase (o índice desta carga não vai: -1).
      this.match.start(-1, this.delay, { mode: 'coop', coop: { level: this.coopLevel, diff: this.diff } });
    } else this.match.start(this.level, this.delay);
  }

  private say(s: string, color = '#fff7dc'): void {
    this.status?.setText(s).setColor(color);
  }

  private fail(e: unknown): void {
    const kind = e instanceof RoomError ? e.kind : e instanceof Error ? e.message : '';
    const msg: Record<string, string> = {
      'not-found': 'Sala não encontrada. Confira o código.',
      full: 'Essa sala já está cheia.',
      version: 'Vocês estão com versões diferentes do jogo. Atualizem os dois.',
      busy: 'Não deu para criar a sala agora. Tente de novo.',
      timeout: 'Não deu para ligar direto com o amigo (a rede de um dos dois bloqueou). Tente outra rede.',
      'not-configured': 'O online ainda não foi ligado nesta versão do jogo.',
      left: 'O amigo saiu.',
    };
    const text = msg[kind] ?? 'Sem conexão com a internet. Tente de novo.';
    if (kind === 'cancelled') return;
    // Deu errado: nada da tentativa fica pendurado (sala aberta, conexão a meio caminho).
    const wasJoined = !!this.roomText;
    this.cancel();
    if (this.stage === 'host') this.home();
    // O convidado já tinha ligado (a grade saiu): volta a grade para digitar outro código.
    else if (this.stage === 'join' && wasJoined) this.join();
    this.say(text, '#ffb3a8');
  }

  private back(): void {
    if (this.stage === 'home') return void (this.from === 'coop' ? this.scene.start('coop', { stage: 'map' }) : this.scene.start('menu', { stage: 'modes' }));
    this.cancel();
    this.home();
  }

  // ---------- teclado e controle ----------

  private onKey(e: KeyboardEvent): void {
    if (this.stage === 'host') {
      if (e.key === 'ArrowLeft') this.shift(-1);
      if (e.key === 'ArrowRight') this.shift(1);
      if (e.key === 'ArrowUp') this.moveRow(-1);
      if (e.key === 'ArrowDown') this.moveRow(1);
      return;
    }
    if (this.stage !== 'join') return;
    const k = e.key.toUpperCase();
    if (k.length === 1 && CODE_ALPHABET.includes(k)) this.press(k);
    else if (e.key === 'Backspace') this.press('⌫');
    else if (e.key === 'Enter') this.code.length === CODE_LEN ? void this.tryJoin() : this.press(KEYS[this.gridSel]);
    else if (e.key.startsWith('Arrow')) this.moveGrid(e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' ? -cols() : cols());
  }

  private moveGrid(d: number): void {
    this.gridSel = Phaser.Math.Clamp(this.gridSel + d, 0, KEYS.length - 1);
    this.drawGrid();
  }

  update(): void {
    const pad = this.input.gamepad?.gamepads.find((p) => p && p.connected);
    if (!pad) return;
    const b = (i: number) => !!pad.buttons[i]?.pressed;
    const ax = pad.axes[0]?.getValue() ?? 0;
    const ay = pad.axes[1]?.getValue() ?? 0;
    const st = { l: b(14) || ax < -0.5, r: b(15) || ax > 0.5, u: b(12) || ay < -0.5, d: b(13) || ay > 0.5, a: b(0), b: b(1), lb: b(4), rb: b(5) };
    const p = this.prevPad;
    const hit = (k: keyof typeof st) => st[k] && !p[k];
    if (this.stage === 'join') {
      if (hit('l')) this.moveGrid(-1);
      if (hit('r')) this.moveGrid(1);
      if (hit('u')) this.moveGrid(-cols());
      if (hit('d')) this.moveGrid(cols());
      // A aperta a letra da grade (o selo "A" do ENTRAR fica só na tela inicial); X apaga.
      if (hit('a')) this.press(KEYS[this.gridSel]);
    } else if (this.stage === 'host') {
      if (hit('l')) this.shift(-1);
      if (hit('r')) this.shift(1);
      if (hit('u')) this.moveRow(-1);
      if (hit('d')) this.moveRow(1);
      if (hit('lb')) this.shiftLevel(-1);
      if (hit('rb')) this.shiftLevel(1);
    }
    this.prevPad = st;
  }
}
