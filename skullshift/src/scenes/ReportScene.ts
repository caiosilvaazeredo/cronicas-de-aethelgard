import Phaser from 'phaser';
import { BODY_FONT, FONT, VIEW, W } from '../config';
import { askName } from '../game/names';
import { sfx } from '../game/settings';
import { boxTr, lang, noTr, tr, trf } from '../i18n';
import type { SignalStore } from '../net/store';
import {
  APPEAL_MAX,
  block,
  blockedList,
  buildReport,
  cleanText,
  isBlocked,
  lastEncounter,
  NOTE_MAX,
  proofKb,
  REASONS,
  ReportError,
  sendAppeal,
  sendReport,
  shortId,
  unblock,
  type Ban,
  type Report,
  type ReportFail,
  type ReportReason,
} from '../net/report';
import { fpx, tapSize } from '../ui/fit';

/** O que abre: a denúncia do último jogador, a lista de bloqueados ou o aviso de suspensão. */
export interface ReportData {
  from: string;
  open?: 'report' | 'blocks' | 'ban';
  ban?: Ban;
  store?: SignalStore;
}
interface Row {
  label: string;
  act: () => void;
  bg?: Phaser.GameObjects.Graphics;
  t?: Phaser.GameObjects.Text;
  box?: { y: number; w: number; h: number };
}
type Step = 'reason' | 'review' | 'busy' | 'done' | 'blocks' | 'ban';

const FAIL: Record<ReportFail, string> = {
  twice: 'Você já denunciou este jogador nesta sala. Uma denúncia basta.',
  wait: 'Espere um minuto antes de mandar outra denúncia.',
  limit: 'Você já mandou 10 denúncias hoje. Tente de novo amanhã.',
  refused: 'Não deu para aceitar esta denúncia: ela vale até 24 horas depois da partida, uma por sala.',
  offline: 'Sem conexão com a internet. Tente de novo.',
};
const LEFT_TEXT = { bye: 'saiu no meio', drop: 'a conexão caiu', version: 'versões diferentes' };
const PER_PAGE = 5;

/**
 * Denunciar e bloquear (docs/online/DENUNCIAS.md): painel por cima da pausa, do fim da partida ou da tela online.
 * A pessoa vê tudo o que vai antes de enviar. Nada aqui promete punição.
 */
export class ReportScene extends Phaser.Scene {
  private d: ReportData = { from: 'ui' };
  private step: Step = 'reason';
  private rows: Row[] = [];
  private sel = 0;
  private reason: ReportReason = 'cheat';
  private note = '';
  private report?: Report;
  private msg = '';
  private page = 0;
  private asking = false;
  private prev = { u: true, d: true, a: true, b: true };

  constructor() {
    super('report');
  }

  init(data: ReportData): void {
    this.d = data;
    this.step = data.open === 'blocks' ? 'blocks' : data.open === 'ban' ? 'ban' : 'reason';
    this.note = this.msg = '';
    this.report = undefined;
    this.page = this.sel = 0;
    this.asking = false;
    this.prev = { u: true, d: true, a: true, b: true };
  }

  create(): void {
    const kb = this.input.keyboard!;
    for (const k of ['UP', 'W']) kb.on(`keydown-${k}`, () => this.select(this.sel - 1));
    for (const k of ['DOWN', 'S']) kb.on(`keydown-${k}`, () => this.select(this.sel + 1));
    for (const k of ['ENTER', 'SPACE']) kb.on(`keydown-${k}`, () => this.act());
    kb.on('keydown-ESC', () => this.back());
    // A revanche começou ou a tela de baixo acabou: some junto. (A 'ui' renasce no giro: quem vale é a fase.)
    const under = this.scene.get(this.d.from === 'ui' ? 'game' : this.d.from);
    const gone = () => this.scene.stop();
    under.events.once('shutdown', gone);
    this.events.once('shutdown', () => under.events.off('shutdown', gone));
    this.scene.pause(this.d.from);
    this.draw();
  }

  /** Girou: refaz no lugar. A interface da fase renasceu acordada: volta a dormir enquanto este painel está aberto. */
  relayout(): void {
    this.draw();
    setTimeout(() => this.sys.isActive() && this.scene.isActive(this.d.from) && (this.scene.pause(this.d.from), this.scene.bringToTop()), 60);
  }

  private close(): void {
    const { from } = this.d;
    const scenes = this.scene;
    scenes.stop();
    // Só depois desta tecla: senão o mesmo ESC valeria também para a tela de baixo.
    setTimeout(() => scenes.isPaused(from) && scenes.resume(from), 0);
  }

  private go(step: Step, msg = ''): void {
    this.step = step;
    this.msg = msg;
    this.sel = 0;
    this.draw();
  }

  /** ESC / B: um passo para trás. */
  private back(): void {
    if (this.asking || this.step === 'busy') return;
    if (this.step === 'review') return this.go('reason');
    this.close();
  }

  // ---------- passos ----------

  private draw(): void {
    const e = lastEncounter();
    const name = e?.name() || tr('o amigo');
    switch (this.step) {
      case 'reason': {
        if (!e) return this.show('DENUNCIAR', ['Você ainda não jogou online com ninguém.'], [{ label: 'FECHAR', act: () => this.close() }]);
        const on = isBlocked(e.peer);
        const toggle = {
          label: on ? 'DESBLOQUEAR JOGADOR' : 'BLOQUEAR JOGADOR',
          act: () => {
            if (on) unblock(e.peer);
            else block(e.peer, name);
            this.go('reason', on ? 'Desbloqueado.' : 'Bloqueado neste aparelho: vocês não entram mais na mesma sala.');
          },
        };
        const back = { label: '◀  VOLTAR', act: () => this.close() };
        const msg = this.msg || (e.sent ? 'Você já denunciou este jogador nesta sala. Uma denúncia basta.' : 'O que aconteceu?');
        const list = e.sent ? [] : REASONS.map((r) => ({ label: r.label, act: () => ((this.reason = r.id), this.review()) }));
        return this.show(trf('DENUNCIAR {0}', name), [msg], [...list, toggle, back]);
      }
      case 'review': {
        if (!e || !this.report) return this.go('reason');
        const r = this.report;
        const kb = proofKb(r);
        const mode = `${tr(r.mode === 'coop' ? 'COOP' : 'VERSUS')} · ${trf('sala {0}', e.code)} · ${trf('versão {0}', r.build)}${r.left ? ` · ${tr(LEFT_TEXT[r.left])}` : ''}`;
        const who = trf('código {0}', shortId(e.peer));
        return this.show(
          'O QUE VAI SER ENVIADO',
          [
            `${tr('Jogador:')} ${r.name ? `${r.name} · ` : ''}${who}`,
            `${tr('Motivo:')} ${tr(REASONS.find((x) => x.id === r.reason)!.label)}`,
            `${tr('Comentário:')} ${r.note ?? tr('nenhum')}`,
            `${tr('Partida:')} ${mode}`,
            `${tr('Prova:')} ${kb ? trf('os botões que os dois apertaram ({0} KB)', kb) : tr('nenhuma, a partida não começou')}`,
            `${tr('De você:')} ${trf('só o código {0}, sem o seu nome', shortId(e.store.uid))}`,
            this.msg || 'Só quem fez o jogo lê. O outro jogador não é avisado.',
          ],
          [
            { label: 'ENVIAR', act: () => void this.send() },
            { label: r.note ? 'MUDAR O COMENTÁRIO' : 'ESCREVER UM COMENTÁRIO', act: () => void this.ask() },
            { label: '◀  VOLTAR', act: () => this.go('reason') },
          ],
          true,
        );
      }
      case 'busy':
        return this.show('DENUNCIAR', ['enviando…'], []);
      case 'done':
        return this.show(
          'DENÚNCIA RECEBIDA',
          ['Valeu por avisar. Quem fez o jogo vai olhar o caso e decidir.', 'Nem toda denúncia dá em suspensão, e não há resposta.', ...(e && isBlocked(e.peer) ? ['Este jogador está bloqueado neste aparelho.'] : [])],
          [
            { label: 'FECHAR', act: () => this.close() },
            ...(e && !isBlocked(e.peer) ? [{ label: 'BLOQUEAR JOGADOR', act: () => (block(e.peer, name), this.go('done')) }] : []),
          ],
        );
      case 'blocks': {
        const list = blockedList();
        const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
        this.page = Phaser.Math.Clamp(this.page, 0, pages - 1);
        const shown = list.slice(this.page * PER_PAGE, (this.page + 1) * PER_PAGE);
        return this.show(
          'JOGADORES BLOQUEADOS',
          [list.length ? 'Escolha um para desbloquear.' : 'Ninguém bloqueado neste aparelho.'],
          [
            ...shown.map((b) => ({ label: `${b.name} · ${shortId(b.uid)}   ✕`, act: () => (unblock(b.uid), this.go('blocks')) })),
            ...(pages > 1 ? [{ label: trf('MAIS ({0}/{1})', this.page + 1, pages), act: () => ((this.page = (this.page + 1) % pages), this.go('blocks')) }] : []),
            { label: '◀  VOLTAR', act: () => this.close() },
          ],
        );
      }
      case 'ban': {
        const b = this.d.ban!;
        const until = new Date(b.until).toLocaleString(lang(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        return this.show(
          'ONLINE SUSPENSO',
          [
            trf('Você não pode jogar online até {0}.', until),
            `${tr('Motivo:')} ${tr(REASONS.find((r) => r.id === b.reason)!.label)}`,
            this.msg || `${tr('O resto do jogo continua normal.')} ${tr('Acha que foi engano? Conte o que aconteceu: quem fez o jogo lê.')}`,
            trf('Caso {0}', b.case),
          ],
          [
            ...(this.msg ? [] : [{ label: 'CONTESTAR', act: () => void this.appeal() }]),
            { label: 'FECHAR', act: () => this.close() },
          ],
        );
      }
    }
  }

  private review(msg = ''): void {
    const e = lastEncounter();
    if (!e) return;
    // Montada aqui: o que aparece na tela é exatamente o que vai.
    this.report = buildReport(e, this.reason, this.note);
    this.go('review', msg);
  }

  private async typed(title: string, initial: string, max: number): Promise<string | null> {
    if (this.asking) return null;
    this.asking = true;
    const v = await askName(tr(title), initial, { max, placeholder: tr('Sem nome real, telefone ou endereço'), clean: (s) => cleanText(s, max) });
    // O Enter/Esc que fechou a caixa não pode valer também para o painel.
    await new Promise((r) => setTimeout(r, 120));
    this.asking = false;
    return this.sys.isActive() ? v : null;
  }

  private async ask(): Promise<void> {
    const v = await this.typed('Comentário (opcional)', this.note, NOTE_MAX);
    if (v === null) return;
    this.note = v;
    this.review();
  }

  private async send(): Promise<void> {
    const e = lastEncounter();
    const r = this.report;
    if (!e || !r || this.step !== 'review') return;
    this.go('busy');
    try {
      await sendReport(e, r);
      if (!this.sys.isActive()) return;
      sfx('select');
      this.go('done');
    } catch (x) {
      if (!this.sys.isActive()) return;
      sfx('hit');
      this.go('review', FAIL[x instanceof ReportError ? x.kind : 'offline']);
    }
  }

  private async appeal(): Promise<void> {
    const { ban, store } = this.d;
    if (!ban || !store) return;
    const v = await this.typed('O que aconteceu?', '', APPEAL_MAX);
    if (!v) return;
    const ok = await sendAppeal(store, ban, v);
    if (this.sys.isActive()) this.go('ban', ok ? 'Contestação enviada. Se for aceita, o online volta antes do prazo.' : 'Não foi: só dá para contestar uma vez, e com internet.');
  }

  // ---------- painel ----------

  private show(title: string, lines: string[], rows: Row[], left = false): void {
    this.children.removeAll(true);
    this.rows = rows;
    const P = VIEW.portrait;
    const H = this.scale.height;
    const pw = P ? 1160 : 820;
    this.add.rectangle(W / 2, H / 2, W * 2, H * 2, 0x07040c, 0.78).setInteractive();
    const panel = this.add.graphics();
    const t = this.add.text(W / 2, 0, title, { fontFamily: FONT, fontSize: fpx(P ? 60 : 38), color: '#ffe066', stroke: '#1d1a2b', strokeThickness: 8 }).setOrigin(0.5, 0);
    boxTr(t, pw - 60);
    const gap = P ? 16 : 6;
    const texts = lines.map((s, i) =>
      noTr(
        this.add
          .text(left ? W / 2 - pw / 2 + 50 : W / 2, 0, tr(s), {
            fontFamily: BODY_FONT,
            fontSize: fpx(P ? 38 : 23),
            color: left && i < lines.length - 1 ? '#fff7dc' : '#bfe9ff',
            align: left ? 'left' : 'center',
            wordWrap: { width: pw - 100 },
          })
          .setOrigin(left ? 0 : 0.5, 0),
      ),
    );
    const head = t.displayHeight + (P ? 50 : 26) + texts.reduce((n, x) => n + x.height + gap, 0) + (P ? 40 : 14);
    const pad = P ? 50 : 20;
    const rh = Math.min(tapSize(P ? 104 : 58, 44) + 10, P ? Infinity : Math.floor((H - 24 - head - pad * 2) / Math.max(1, rows.length)));
    const ph = head + rows.length * rh + pad * 2;
    const top = (H - ph) / 2;
    panel.fillStyle(0x1d1a2b, 1).fillRoundedRect(W / 2 - pw / 2 - 6, top - 6, pw + 12, ph + 12, 26);
    panel.fillStyle(0x10223a, 1).fillRoundedRect(W / 2 - pw / 2, top, pw, ph, 22);
    panel.lineStyle(4, 0xfff7dc, 0.8).strokeRoundedRect(W / 2 - pw / 2, top, pw, ph, 22);
    let y = top + pad;
    t.setY(y);
    y += t.displayHeight + (P ? 50 : 26) / 2;
    for (const x of texts) {
      x.setY(y);
      y += x.height + gap;
    }
    const first = top + ph - pad - rows.length * rh;
    let touched = -1;
    rows.forEach((r, i) => {
      const cy = first + i * rh + rh / 2;
      r.box = { y: cy, w: pw - 60, h: rh - 8 };
      r.bg = this.add.graphics();
      r.t = this.add.text(W / 2, cy, r.label, { fontFamily: FONT, fontSize: fpx(P ? 40 : 26, 14), color: '#fff7dc' }).setOrigin(0.5);
      boxTr(r.t, pw - 100);
      // Vale ao soltar, e só se o toque começou nesta linha: o passo seguinte não recebe o mesmo dedo.
      this.add
        .zone(W / 2, cy, pw - 60, rh - 8)
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => this.select(i))
        .on('pointerdown', () => (touched = i))
        .on('pointerup', () => touched === i && ((touched = -1), this.select(i), this.act()));
    });
    this.select(this.sel);
  }

  private select(i: number): void {
    if (!this.rows.length || this.asking) return;
    this.sel = Phaser.Math.Wrap(i, 0, this.rows.length);
    this.rows.forEach((r, k) => {
      const on = k === this.sel;
      r.bg?.clear();
      if (on && r.box) r.bg?.fillStyle(0xffe066, 1).fillRoundedRect(W / 2 - r.box.w / 2, r.box.y - r.box.h / 2, r.box.w, r.box.h, 14);
      r.t?.setColor(on ? '#10223a' : '#fff7dc');
    });
  }

  private act(): void {
    if (this.asking) return;
    this.rows[this.sel]?.act();
  }

  update(): void {
    const pad = this.input.gamepad?.gamepads.find((p) => p && p.connected);
    if (!pad) return;
    const b = (i: number) => !!pad.buttons[i]?.pressed;
    const ay = pad.axes[1]?.getValue() ?? 0;
    const st = { u: b(12) || ay < -0.5, d: b(13) || ay > 0.5, a: b(0), b: b(1) };
    const p = this.prev;
    this.prev = st;
    if (st.u && !p.u) this.select(this.sel - 1);
    if (st.d && !p.d) this.select(this.sel + 1);
    if (st.a && !p.a) this.act();
    else if (st.b && !p.b) this.back();
  }
}
