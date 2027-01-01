import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, W, wantsTouchControls } from '../config';
import { LEVELS, versusLevels } from '../game/level';
import { nameMode, playerName } from '../game/names';
import { sfx } from '../game/settings';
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
import { cssScale, fitInto, legible, tapSize } from '../ui/fit';
import { delayFor, LEVEL_MISMATCH, OnlineMatch, type CoopStart, type MatchMode, type RoomChoice, type StartMode } from '../net/match';
import { bindOnline, currentOnline, unbindOnline } from '../net/online';
import { CODE_ALPHABET, createRoom, joinRoom, RoomError, type HostRoom, type Room } from '../net/room';
import type { SignalStore } from '../net/store';
import { GAME_BUILD } from '../net/version';
import { inviteUrl, parseInvite, seatNames } from '../net/invite';
import { onlineReady } from '../net/ready';
import { blockedList, isBlocked, lastEncounter, readBan, setEncounter, type Ban } from '../net/report';
import type { ReportData } from './ReportScene';

/** Convite aberto pelo link (?sala=...): usado uma vez, ao abrir o jogo. */
let invite = parseInvite(location.search);
export function takeInvite(): string | null {
  const c = invite;
  invite = null;
  return c;
}

type Stage = 'home' | 'host' | 'join';
/** O dono do jogo suspendeu este jogador (scripts/online/denuncias.cjs). */
class Suspended extends Error {
  constructor(readonly ban: Ban, readonly store: SignalStore) {
    super('suspended');
  }
}
const TITLE = 'ONLINE · AMIGÁVEL';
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

/** Nome do amigo na sala (MPJ3-01): o mesmo de `seatNames` (o padrão vira "Jogador N" pelo lugar dele na sala). */
function peerLabel(m: OnlineMatch): string {
  return seatNames(m.seat, m.name, m.peerName)[1 - m.seat];
}

/** Fases do coop que quem criou a sala já liberou no save do coop dele (com `peerDone`, também as do amigo, V7). */
const coopOpen = (peerDone: readonly CoopLevelId[] = []): CoopLevelId[] => {
  const s = loadCoop();
  const p = { ...s, done: [...peerDone] };
  return COOP_LEVEL_IDS.filter((id) => coopUnlocked(id, s) || (peerDone.length > 0 && coopUnlocked(id, p)));
};

/** Cor de cada lugar (P1 azul, P2 vermelho), como no HUD. */
const SEAT_COLOR = ['azul', 'vermelho'];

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
  /** Áreas de toque das letras e o fundo delas (somem quando o convidado liga). */
  private keys: Array<Phaser.GameObjects.Zone | Phaser.GameObjects.Graphics> = [];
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
  private diffZones: Phaser.GameObjects.Zone[] = [];
  private arrows: Partial<Record<Row, Phaser.GameObjects.Text[]>> = {};
  private invite?: Phaser.GameObjects.Container;
  /** Convidado: o que quem criou a sala escolheu. */
  private roomText?: Phaser.GameObjects.Text;
  /** Convidado: "VOCÊ: BOLOTA (vermelho)" (V6). */
  private youText?: Phaser.GameObjects.Text;
  private roomShown = false;
  /** O que está na linha de status (o giro do aparelho escreve de novo). */
  private said: [string, string] = ['', '#fff7dc'];
  /** Sala na tela de quem criou, e se o amigo já pode começar (o COMEÇAR no lugar do CONVIDAR). */
  private hosted?: HostRoom;
  private canStart = false;
  /** Convidado: a última escolha recebida de quem criou. */
  private choice?: RoomChoice;
  private room?: Room;
  private match?: OnlineMatch;
  private delay = 4;
  private busy = false;
  /**
   * Cada CRIAR SALA ou ENTRAR é uma tentativa; CANCELAR e VOLTAR passam para a seguinte, e o que
   * a tentativa velha ainda estava esperando (sala, conexão, ping) é descartado quando chega.
   */
  private attempt = 0;
  private prevPad = { l: true, r: true, u: true, d: true, a: true, b: true, x: true, lb: true, rb: true };

  constructor() {
    super('online');
  }

  private autoCode: string | null = null;

  /** Para onde o VOLTAR da tela inicial leva (o atalho do coop volta ao mapa do coop). */
  private from: 'menu' | 'coop' = 'menu';

  /** Voltou de uma partida Versus que acabou (V2): a tela inicial diz "a sala acabou". */
  private ended = false;

  init(data: { code?: string; mode?: MatchMode; coop?: CoopStart; ended?: boolean }): void {
    this.autoCode = data?.code ?? null;
    this.mode = data?.mode === 'coop' ? 'coop' : 'versus';
    this.from = data?.mode === 'coop' ? 'coop' : 'menu';
    this.ended = !!data?.ended;
    const save = loadCoop();
    const open = coopOpen();
    this.coopLevel = open.find((id) => !save.done.includes(id)) ?? open[open.length - 1] ?? COOP_LEVEL_IDS[0];
    this.diff = save.diff;
    // V7: o mapa do coop manda a fase e a dificuldade em foco; só vale fase aberta.
    const c = data?.coop;
    if (c && open.includes(c.level)) this.coopLevel = c.level;
    if (c && COOP_DIFFS.includes(c.diff)) this.diff = c.diff;
    // O modo já veio escolhido (atalho do mapa): o foco começa na fase.
    this.row = data?.mode ? 'level' : 'mode';
  }

  create(): void {
    backdrop(this, TITLE);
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
    // Veio pelo link do amigo: já entra na sala (com o online desligado, só o aviso da tela inicial, V1).
    if (this.autoCode && onlineReady()) {
      const code = this.autoCode;
      this.autoCode = null;
      this.join();
      this.code = code;
      this.refreshCode();
      void this.tryJoin();
    }
  }

  /**
   * Girou: refaz o fundo e a etapa atual no lugar. Nunca restart(): o shutdown fecha a sala. A sala, a
   * conexão, o código, as escolhas e o texto de status continuam; os ouvintes de teclado são os mesmos.
   */
  relayout(): void {
    const { stage, said, code, gridSel, hosted, canStart, choice } = this;
    const joined = !!this.roomText;
    this.clear();
    this.children.removeAll(true);
    backdrop(this, TITLE);
    if (stage === 'host' && hosted) {
      this.hostScreen(hosted);
      if (canStart) this.showStart();
    } else if (stage === 'join') {
      this.join();
      this.code = code;
      this.gridSel = gridSel;
      this.refreshCode();
      this.drawGrid();
      if (joined) this.joined();
      if (joined && choice) this.onRoom(choice);
    } else this.home();
    this.say(...said);
  }

  private clear(): void {
    this.ui.forEach((o) => {
      this.tweens.killTweensOf(o);
      o.destroy();
    });
    this.ui = [];
    this.grid = [];
    this.keys = [];
    this.diffZones = [];
    this.status = undefined;
    this.codeText = undefined;
    this.title = undefined;
    this.levelText = undefined;
    this.modeTexts = [];
    this.diffText = undefined;
    this.arrows = {};
    this.invite = undefined;
    this.roomText = undefined;
    this.youText = undefined;
    this.roomShown = false;
  }

  private text(x: number, y: number, s: string, size: number, color = '#fff7dc', font = FONT): Phaser.GameObjects.Text {
    const t = this.add
      .text(x, y, s, { fontFamily: font, fontSize: legible(size * K()), color, stroke: '#1d1a2b', strokeThickness: font === FONT ? 8 * K() : 0, align: 'center', wordWrap: { width: W - 160 } })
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

  /** Centro da tela; em pé, a altura que põe a primeira linha (460 acima dele) a ~22% do alto. */
  private get mid(): number {
    return VIEW.portrait ? Math.round(this.H * 0.22) + 460 : this.H / 2;
  }

  /** Área de toque invisível, do tamanho do dedo (o desenho por cima dela não muda). */
  private tap(x: number, y: number, w: number, h: number, act: () => void): Phaser.GameObjects.Zone {
    const z = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true }).on('pointerdown', act);
    this.ui.push(z);
    return z;
  }

  private addStatus(y: number, s: string, size: number, color: string): void {
    this.said = [s, color];
    this.status = this.text(W / 2, y, s, size, color, BODY_FONT);
  }

  // ---------- telas ----------

  private home(): void {
    this.stage = 'home';
    this.clear();
    const mid = this.mid;
    this.text(W / 2, mid - (VIEW.portrait ? 420 : 170), 'Jogue com um amigo pela internet: Versus ou Coop.', 30, '#fff7dc', BODY_FONT);
    this.text(W / 2, mid - (VIEW.portrait ? 270 : 125), 'Sem ranking: partidas amigáveis, os dois com as mesmas habilidades.', 22, '#bfe9ff', BODY_FONT);
    const gap = 90 * K();
    // V1: online desligado nesta versão: o aviso já na entrada, e os dois botões apagados (só fazem o aviso piscar).
    const ready = onlineReady();
    const off = () => this.flashStatus();
    this.button(W / 2, mid - 20 * K(), 'CRIAR SALA', ready ? () => void this.host() : off, 'C', PAD.X, 360, ready ? 0xffe066 : 0x8a96a3);
    // A troca de tela fica para o quadro seguinte: senão a mesma tecla E (ou o A do controle)
    // também cairia na grade de letras.
    this.button(W / 2, mid - 20 * K() + gap, 'ENTRAR COM CÓDIGO', ready ? () => void this.time.delayedCall(0, () => this.join()) : off, 'E', PAD.A, 360, ready ? undefined : 0x8a96a3);
    if (!ready) this.ui.slice(-2).forEach((b) => (b as Phaser.GameObjects.Container).setAlpha(0.55));
    this.button(W / 2, mid - 20 * K() + gap * 2, '◀  VOLTAR', () => this.back(), 'ESC', PAD.B, 240);
    this.addStatus(mid + gap * 3, '', 24, '#ffb3a8');
    this.peopleButtons();
    if (!ready)
      this.say(
        this.from === 'coop'
          ? 'O Coop online ainda não foi ligado nesta versão do jogo. O Coop local funciona com 2 controles.'
          : 'O online ainda não foi ligado nesta versão do jogo. Versus e Coop locais funcionam com 2 controles.',
        '#ffb3a8',
      );
    else if (this.ended) this.say('a sala acabou — CRIAR SALA de novo', '#fff7dc');
    this.ended = false;
  }

  /** Embaixo da tela inicial: denunciar o último jogador e a lista de bloqueados (só quando há o que mostrar). */
  private peopleButtons(): void {
    const P = VIEW.portrait;
    const open = (o: ReportData['open']) => () => {
      if (this.busy || this.stage !== 'home') return;
      this.openReport({ from: 'online', open: o });
    };
    const list: Array<[string, () => void, string, number]> = [];
    if (lastEncounter()) list.push(['DENUNCIAR / BLOQUEAR', open('report'), 'D', PAD.Y]);
    if (blockedList().length) list.push(['BLOQUEADOS', open('blocks'), 'B', PAD.LB]);
    list.forEach(([label, act, key, pad], i) => {
      const b = P ? this.button(W / 2, this.H - 330 + i * 170, label, act, key, pad, 360) : this.button(i ? W - 210 : 210, this.H - 70, label, act, key, pad, 300);
      if (!P) b.setScale(0.85);
    });
  }

  private openReport(data: ReportData): void {
    this.scene.launch('report', data);
    this.scene.bringToTop('report');
  }

  /** Pisca a linha de status (botão apagado, código incompleto). */
  private flashStatus(): void {
    sfx('hit');
    const st = this.status;
    if (!st) return;
    this.tweens.killTweensOf(st);
    st.setAlpha(1);
    this.tweens.add({ targets: st, alpha: 0.25, duration: 110, yoyo: true, repeat: 2 });
  }

  private async store(): Promise<SignalStore> {
    const store = await this.openStore();
    const ban = await readBan(store);
    if (ban) throw new Suspended(ban, store);
    return store;
  }

  private async openStore(): Promise<SignalStore> {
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
    this.choice = undefined;
    this.canStart = false;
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
      const room = await createRoom(store, {
        version: GAME_BUILD,
        blocked: isBlocked,
        onBlocked: () => !stale() && this.say('Alguém que você bloqueou tentou entrar e ficou de fora.', '#ffb3a8'),
      });
      // Cancelou enquanto criava: a sala nova não serve para ninguém.
      if (stale()) return void room.close().catch(() => {});
      this.room = room;
      this.hostScreen(room);
      await room.waitGuest();
      if (stale()) return;
      this.say('o amigo entrou! ligando direto…');
      await this.connect(store, room, my);
      if (stale()) return;
      const rtt = await this.match!.measure(5);
      if (stale()) return;
      await new Promise<void>((r) => this.match!.onHello(r));
      if (stale()) return;
      this.delay = delayFor(rtt, this.match!.jitter);
      this.say(trf('{0} entrou · ping {1} ms', peerLabel(this.match!), Math.round(rtt)), '#b6f0a0');
      // V7: as fases do coop que o amigo já liberou também valem nesta sala.
      if (this.match!.peerCoopDone.length) this.refreshLevel();
      this.sendRoom();
      this.showStart();
    } catch (e) {
      if (!stale()) this.fail(e);
    } finally {
      if (!stale()) this.busy = false;
    }
  }

  /** Amigo ligado: o convite já não serve, e o COMEÇAR fica no lugar dele. */
  private showStart(): void {
    this.canStart = true;
    this.invite?.destroy();
    this.invite = undefined;
    const go = this.button(this.inviteX(), this.inviteY(), 'COMEÇAR  ▶', () => this.begin(), 'ENTER', PAD.A, 300, 0xffe066);
    this.tweens.add({ targets: go, scale: go.scale * 1.06, duration: 500, yoyo: true, repeat: -1 });
  }

  /** Celular deitado: as três linhas da sala com 40 px cada pedem os dois botões lado a lado. */
  private get tight(): boolean {
    return !VIEW.portrait && this.rowGap > 56;
  }

  /** Distância entre as linhas da sala (e altura do alvo de cada uma). */
  private get rowGap(): number {
    const base = 50 * K();
    return tapSize(base, 40);
  }

  private hostScreen(room: HostRoom): void {
    this.stage = 'host';
    this.hosted = room;
    this.canStart = false;
    this.clear();
    const mid = this.mid;
    const { tight, rowGap } = this;
    const top = tight ? [120, 184, 250] : [-230, -150, -70].map((d) => mid + d * K());
    this.text(W / 2, top[0], 'Código da sala', tight ? 26 : 30);
    this.text(W / 2, top[1], room.code.split('').join(' '), tight ? 76 : 96, '#ffe066');
    this.text(W / 2, top[2], 'Passe este código para o seu amigo.', 24, '#fff7dc', BODY_FONT);
    // Modo, fase e dificuldade (só quem criou escolhe): ↑/↓ escolhe a linha e ◀ ▶ muda, no teclado e
    // no controle (LB/RB mudam sempre a fase); no toque, as setas de cada linha e as palavras do modo.
    const row0 = tight ? 306 : mid - 20 * K() + (rowGap - 50 * K()) / 2;
    const rowY = (r: Row) => row0 + (r === 'mode' ? 0 : r === 'level' ? 1 : 2) * rowGap;
    const touch = wantsTouchControls();
    // Setas pela largura útil (sem a borda em zigue-zague): todas na mesma coluna, com margem da borda
    // em pé e deitado; deitado ficam mais perto do meio (330), como antes.
    for (const r of ['mode', 'level', 'diff'] as Row[]) {
      this.arrows[r] = [-1, 1].map((dir) => {
        const t = this.text(W / 2, rowY(r), dir < 0 ? '◀' : '▶', 40, '#ffe066');
        const ax = Math.min(VIEW.portrait ? Infinity : 330, W / 2 - EDGE - 24 * K() - t.displayWidth / 2);
        t.setX(W / 2 + dir * ax);
        const z = this.tap(t.x, t.y, touch ? Math.max(rowGap, t.width) : t.width, touch ? rowGap : Math.min(rowGap, t.height), () => {
          if (r === 'diff' && this.mode !== 'coop') return;
          this.row = r;
          this.shift(dir);
        });
        if (r === 'diff') this.diffZones.push(z);
        return t;
      });
    }
    this.modeTexts = (['versus', 'coop'] as MatchMode[]).map((m, i) => {
      const t = this.text(W / 2 + (i === 0 ? -1 : 1) * 110 * K(), rowY('mode'), m === 'versus' ? 'VERSUS' : 'COOP', 28);
      this.tap(t.x, t.y, touch ? 200 * K() : t.width + 28, touch ? rowGap : t.height + 4, () => {
        this.row = 'mode';
        this.setMode(m);
      });
      return t;
    });
    this.levelText = this.text(W / 2, rowY('level'), '', 28, '#bfe9ff');
    this.diffText = noTr(this.text(W / 2, rowY('diff'), '', 24, '#d8b8ff'));
    this.refreshLevel();
    this.addStatus(tight ? 542 : row0 + rowGap * 2 + (VIEW.portrait ? 150 : 50), 'esperando o amigo…', tight ? 24 : 26, '#fff7dc');
    // Convidar: manda o link (WhatsApp etc. pelo menu de compartilhar do aparelho) ou copia.
    const url = inviteUrl(location.href, room.code);
    this.invite = this.button(this.inviteX(), this.inviteY(), 'CONVIDAR  ↗', () => void this.share(url), 'I', PAD.Y, 300, 0xb6f0a0);
    this.button(tight ? W / 2 - 200 : W / 2, this.H - (VIEW.portrait ? 160 : 70), 'CANCELAR', () => this.back(), 'ESC', PAD.B, 240);
  }

  /** Altura do CONVIDAR (e do COMEÇAR, que entra no lugar dele quando o amigo chega). */
  private inviteY(): number {
    return this.H - (VIEW.portrait ? 160 : 70) - (this.tight ? 0 : 90 * K());
  }

  private inviteX(): number {
    return this.tight ? W / 2 + 200 : W / 2;
  }

  private async share(url: string): Promise<void> {
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    try {
      // Versão de computador: o endereço (app://) não abre para o amigo. Copia e mostra só o código.
      if (!/^https?:/.test(location.protocol)) {
        await navigator.clipboard.writeText(this.room?.code ?? '').catch(() => undefined);
        this.say(trf('mande o código {0} para o amigo', this.room?.code ?? ''), '#b6f0a0');
        return;
      }
      if (nav.share) {
        await nav.share({ title: 'Skullshift', text: trf('Bora jogar Skullshift! {1} · Sala {0}', this.room?.code ?? '', this.choiceLabel()), url });
        return;
      }
      await navigator.clipboard.writeText(url);
      this.say('link copiado! é só colar para o amigo', '#b6f0a0');
    } catch {
      // Sem compartilhar nem área de transferência (ou o jogador cancelou): o código continua na tela.
      if (!nav.share) this.say(trf('mande o código {0} para o amigo', this.room?.code ?? ''), '#fff7dc');
    }
  }

  /** O que está escolhido, numa linha (convite, V6): "VERSUS · FASE 2 · …" ou "COOP · FASE 1 · …". */
  private choiceLabel(): string {
    return this.mode === 'coop' ? `${tr('COOP')} · ${coopLevelLabel(this.coopLevel)}` : `${tr('VERSUS')} · ${trf('FASE {0} · {1}', this.level + 1, tr(LEVELS[this.level].name))}`;
  }

  /** Fases do coop desta sala: as de quem criou e as que o amigo já liberou (V7). */
  private coopRoomLevels(): CoopLevelId[] {
    return coopOpen(this.match?.peerCoopDone ?? []);
  }

  private shiftLevel(dir: number): void {
    if (this.stage !== 'host') return;
    if (this.mode === 'coop') {
      const ok = this.coopRoomLevels();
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
    if (coop) {
      // Fase que só o amigo liberou (V7): o rótulo diz por quem.
      const byPeer = this.match && !coopOpen().includes(this.coopLevel);
      noTr(this.levelText!).setText(byPeer ? `${coopLevelLabel(this.coopLevel)}  ${trf('(liberada por {0})', peerLabel(this.match!))}` : coopLevelLabel(this.coopLevel));
    }
    else this.levelText?.setText(trf('FASE {0} · {1}', this.level + 1, LEVELS[this.level].name));
    // O nome da fase fica entre as setas (em pé, em até 2 linhas) e dentro da linha dele.
    if (this.levelText) this.fitRow(this.levelText);
    this.diffText?.setText(coop ? trf('{0}  ·  {1} vidas da dupla', tr(COOP_DIFF_NAME[this.diff]), LIVES[this.diff]) : '');
    this.modeTexts.forEach((t, i) => {
      const on = (i === 0) === !coop;
      t.setColor(on ? '#1d1a2b' : DIM)
        .setStroke(on ? '#ffe066' : '#1d1a2b', 8 * K())
        .setBackgroundColor(on ? '#ffe066' : 'rgba(0,0,0,0)')
        .setPadding(14, 2, 14, 2);
    });
    this.diffZones.forEach((z) => z.setVisible(coop));
    for (const [r, list] of Object.entries(this.arrows) as Array<[Row, Phaser.GameObjects.Text[]]>) {
      const shown = r !== 'diff' || coop;
      list.forEach((a) => a.setVisible(shown).setColor(r === this.row ? '#ffe066' : DIM));
    }
    this.sendRoom();
  }

  private fitRow(t: Phaser.GameObjects.Text): void {
    const room = 2 * (this.arrows.level![1].x - W / 2) - (wantsTouchControls() ? this.rowGap : 60);
    if (cssScale() < 0.95) fitInto(t.setScale(1), room, this.rowGap - 4);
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
    this.choice = c;
    if (!this.roomText?.scene) return;
    const m = this.match;
    // V6: quem é quem. No coop, quem entrou é a Bolota; no Versus, o P2 (vermelho).
    if (m) {
      const you = c.mode === 'coop' ? tr(m.seat === 0 ? 'PICO' : 'BOLOTA') : `P${m.seat + 1}`;
      this.youText ??= this.text(W / 2, this.roomText.y + 90 * K(), '', 24, m.seat === 0 ? '#6fb8ff' : '#ff8a7a');
      noTr(this.youText).setText(trf('VOCÊ: {0} ({1})', you, tr(SEAT_COLOR[m.seat])));
    }
    let s: string;
    if (c.mode === 'coop' && c.coop) s = `${tr('COOP')}  ·  ${coopLevelLabel(c.coop.level)}\n${trf('{0}  ·  {1} vidas da dupla', tr(COOP_DIFF_NAME[c.coop.diff]), LIVES[c.coop.diff])}`;
    else if (c.mode === 'versus' && c.level !== undefined && versusLevels().includes(c.level))
      s = `${tr('VERSUS')}  ·  ${trf('FASE {0} · {1}', c.level + 1, tr(LEVELS[c.level].name))}`;
    else return;
    if (this.roomText.text === s) return;
    const changed = this.roomText.text !== '' && this.roomShown;
    noTr(this.roomText).setText(s);
    this.roomShown = true;
    // V7: a escolha mudou: um pulso e um estalo, para o convidado notar.
    if (changed) {
      sfx('select');
      this.tweens.killTweensOf(this.roomText);
      this.roomText.setScale(1);
      this.tweens.add({ targets: this.roomText, scale: 1.12, duration: 120, yoyo: true });
    }
  }

  private join(): void {
    this.stage = 'join';
    this.clear();
    this.code = '';
    const mid = this.mid;
    this.title = this.text(W / 2, mid - 240 * K(), 'Digite o código da sala do amigo', 30);
    this.codeText = this.text(W / 2, mid - 160 * K(), '', 84, '#ffe066');
    // Grade de letras (controle e toque); no teclado, é só digitar.
    const cw = VIEW.portrait ? 160 : 92;
    const COLS = cols();
    const rh = VIEW.portrait ? 160 : 78;
    const touch = wantsTouchControls();
    const rows = Math.ceil(KEYS.length / COLS);
    const top = mid - 50 * K();
    KEYS.forEach((k, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const n = Math.min(COLS, KEYS.length - row * COLS);
      const x = W / 2 + (col - (n - 1) / 2) * cw;
      const y = top + row * rh;
      // No toque, cada letra tem uma tecla de fundo: mostra que é botão e até onde vai o alvo.
      if (touch) {
        const g = this.add.graphics();
        g.fillStyle(0x10223a, 0.5).fillRoundedRect(x - cw / 2 + 4, y - rh / 2 + 4, cw - 8, rh - 8, 12);
        this.ui.push(g);
        this.keys.push(g);
      }
      const t = this.text(x, y, k, k === 'OK' ? 34 : 40, '#fff7dc');
      this.keys.push(
        this.tap(x, y, cw, rh, () => {
          this.gridSel = i;
          this.press(k);
        }),
      );
      this.grid.push(t);
    });
    this.gridSel = 0;
    this.drawGrid();
    this.addStatus(top + rows * rh + 10 * K(), '', 24, '#ffb3a8');
    this.button(W / 2, this.H - (VIEW.portrait ? 160 : 60), '◀  VOLTAR', () => this.back(), 'ESC', PAD.B, 240);
    this.refreshCode();
  }

  /**
   * Convidado ligado: a grade de letras sai e, no lugar dela, ficam o aviso e o que quem criou a sala
   * escolheu (modo, fase e, no coop, a dificuldade).
   */
  private joined(): void {
    if (this.stage !== 'join') return;
    this.grid.forEach((t) => t.setVisible(false));
    this.keys.forEach((k) => k.setVisible(false).disableInteractive());
    const mid = this.mid;
    this.title?.setText('Ligado à sala do amigo').setColor('#b6f0a0');
    this.status?.setY(mid - 30 * K());
    this.roomText = this.text(W / 2, mid + 50 * K(), 'quem criou a sala escolhe o modo e a fase…', 24, '#bfe9ff', BODY_FONT);
  }

  private drawGrid(): void {
    this.grid.forEach((t, i) => t.setColor(i === this.gridSel ? '#1d1a2b' : '#fff7dc').setStroke(i === this.gridSel ? '#ffe066' : '#1d1a2b', 8 * K()).setBackgroundColor(i === this.gridSel ? '#ffe066' : 'rgba(0,0,0,0)').setPadding(10, 2, 10, 2));
  }

  /** Código incompleto: o OK/Enter só pisca as letras que faltam (V7). */
  private flashCode(): void {
    sfx('hit');
    const t = this.codeText;
    if (!t) return;
    this.tweens.killTweensOf(t);
    t.setAlpha(1);
    this.tweens.add({ targets: t, alpha: 0.3, duration: 100, yoyo: true, repeat: 1 });
  }

  private refreshCode(): void {
    const s = this.code.padEnd(CODE_LEN, '_');
    this.codeText?.setText(s.split('').join(' '));
  }

  private press(k: string): void {
    if (this.busy || this.match) return;
    if (k === '⌫') this.code = this.code.slice(0, -1);
    else if (k === 'OK') return void (this.code.length === CODE_LEN ? this.tryJoin() : this.flashCode());
    else if (this.code.length < CODE_LEN) this.code += k;
    this.refreshCode();
    if (this.code.length === CODE_LEN) {
      this.gridSel = KEYS.indexOf('OK');
      this.drawGrid();
      // V7: a 5ª letra já entra (sem precisar do OK).
      if (k !== '⌫') void this.tryJoin();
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
      const room = await joinRoom(store, this.code, { version: GAME_BUILD, blocked: isBlocked });
      if (stale()) return void room.close().catch(() => {});
      this.room = room;
      this.say('achei! ligando direto…', '#fff7dc');
      await this.connect(store, room, my);
      if (stale()) return;
      const m = this.match!;
      this.joined();
      m.onRoom((c) => !stale() && this.onRoom(c));
      m.onHello(() => {
        if (stale()) return;
        this.say(trf('conectado com {0}! esperando começar…', peerLabel(m)), '#b6f0a0');
        // V6: o convidado também vê o ping (uma medida curta; depois o ping de fundo a cada 2 s).
        void m.measure(3).then((rtt) => !stale() && this.match === m && this.say(trf('conectado com {0} · ping {1} ms · esperando começar…', peerLabel(m), Math.round(rtt)), '#b6f0a0'));
      });
    } catch (e) {
      if (!stale()) this.fail(e);
    } finally {
      if (!stale()) this.busy = false;
    }
  }

  private async connect(store: SignalStore, room: Room, my: number): Promise<void> {
    const { connectPeer } = await import('../net/peer');
    const link = await connectPeer(room, { timeoutMs: 20000 }).catch((e: unknown) => {
      // A sinalização foi recusada: quem criou fechou a sala ou tirou este jogador. Não é defeito do jogo.
      throw e instanceof Error && e.message === 'refused' ? new Error('no-answer') : e;
    });
    // Cancelou enquanto ligava: desliga a conexão que chegou atrasada.
    if (my !== this.attempt) return link.close();
    // Nome padrão vai vazio (MPJ3-01): cada aparelho mostra o "Jogador N" traduzido do lugar.
    const match = new OnlineMatch(link, room.seat, nameMode(0) === 'default' ? '' : playerName(0), { coopDone: loadCoop().done });
    this.match = match;
    // Continua valendo depois que a partida e a sala acabam: é contra ele que dá para denunciar (report.ts).
    setEncounter({ store, code: room.code, peer: room.peer(), name: () => peerLabel(match), mode: () => match.mode, left: () => match.leftReason, proof: () => match.evidence() });
    // A chave que assina os resumos desta sala, guardada em nome de cada um: sem isso, quem denuncia poderia inventar a prova.
    void match.signer.pub.then(async (k) => (k ? store.push(`keys/${store.uid}/${room.code}`, k) : undefined)).catch(() => {});
    // A sala fica aberta durante a partida (V4: a reconexão combina o caminho novo pela sinalização); sai com a
    // partida (leaveOnline) ou quando quem criou cai (removeOnDisconnect).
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
      if (!on) return this.say('');
      // OR3-06: quem tem a edição sabe; a sala ainda pede outra fase (no fim do coop, o aviso fica sem o pedido).
      const why = match.mismatchEdit === 'mine' ? tr('Você tem uma edição desta fase no editor.') : match.mismatchEdit === 'peer' ? tr('A fase do amigo foi mexida no editor.') : tr(LEVEL_MISMATCH);
      this.say(`${why} ${tr('Escolham outra fase.')}`, '#ffb3a8');
    });
    bindOnline(this.game, match, room);
  }

  private begin(): void {
    if (!this.match || this.stage !== 'host' || this.busy) return;
    const m = this.match;
    const my = this.attempt;
    this.busy = true;
    this.say('medindo a conexão…', '#fff7dc');
    // V5: o atraso sai de uma medida feita agora (a da entrada pode ser de minutos atrás).
    void m
      .measure(5)
      .then((rtt) => {
        if (my !== this.attempt || this.match !== m || m.peerLeft) return;
        this.delay = delayFor(rtt, m.jitter);
        this.startNow();
      })
      .finally(() => {
        if (my === this.attempt) this.busy = false;
      });
  }

  private startNow(): void {
    if (!this.match || this.stage !== 'host') return;
    if (this.mode === 'coop') {
      // A dificuldade escolhida na sala fica no save do coop de quem criou (como no CoopScene).
      setCoopDiff(this.diff);
      // No coop vale o id da fase (o índice desta carga não vai: -1).
      this.match.start(-1, this.delay, { mode: 'coop', coop: { level: this.coopLevel, diff: this.diff } });
    } else this.match.start(this.level, this.delay);
  }

  private say(s: string, color = '#fff7dc'): void {
    this.said = [s, color];
    this.status?.setText(s).setColor(color);
  }

  private fail(e: unknown): void {
    const kind = e instanceof RoomError ? e.kind : e instanceof Error ? e.message : '';
    const msg: Record<string, string> = {
      'not-found': 'Sala não encontrada. Confira o código.',
      full: 'Essa sala já está cheia.',
      version: 'Vocês estão com versões diferentes do jogo. Atualizem os dois.',
      busy: 'Não deu para criar a sala agora. Tente de novo.',
      timeout: 'A ligação direta não abriu: a rede de um dos dois não deixa (comum no 4G/5G). Tentem os dois no wi-fi.',
      'no-answer': 'O amigo não respondeu. Veja se ele continua na sala e tente de novo.',
      server: 'O servidor das salas não respondeu. Tente de novo daqui a pouco.',
      quota: 'Muita gente usando as salas agora. Tente de novo mais tarde.',
      setup: 'O online desta versão está mal configurado. Avise quem publicou o jogo.',
      refused: 'O online desta versão está mal configurado. Avise quem publicou o jogo.',
      'not-configured': 'O online ainda não foi ligado nesta versão do jogo.',
      left: 'O amigo saiu.',
      blocked: 'Você bloqueou quem criou essa sala. Para jogar, desbloqueie em BLOQUEADOS.',
      suspended: 'Seu online está suspenso.',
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
    if (e instanceof Suspended) this.openReport({ from: 'online', open: 'ban', ban: e.ban, store: e.store });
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
    else if (e.key === 'Enter') this.code.length === CODE_LEN ? void this.tryJoin() : this.flashCode();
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
    const st = { l: b(14) || ax < -0.5, r: b(15) || ax > 0.5, u: b(12) || ay < -0.5, d: b(13) || ay > 0.5, a: b(0), b: b(1), x: b(2), lb: b(4), rb: b(5) };
    const p = this.prevPad;
    const hit = (k: keyof typeof st) => st[k] && !p[k];
    if (this.stage === 'join') {
      if (hit('l')) this.moveGrid(-1);
      if (hit('r')) this.moveGrid(1);
      if (hit('u')) this.moveGrid(-cols());
      if (hit('d')) this.moveGrid(cols());
      // A aperta a letra da grade (o selo "A" do ENTRAR fica só na tela inicial); X apaga.
      if (hit('a')) this.press(KEYS[this.gridSel]);
      if (hit('x')) this.press('⌫');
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
