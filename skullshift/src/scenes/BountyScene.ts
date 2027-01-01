import Phaser from 'phaser';
import { bountyOpen, canVerify, claim, playerCode, prizes, recoveryKey, refreshPrizes, restore, skinWorn, wearSkin, type ClaimResult, type Severity } from '../game/bounty';
import { collectParts, issueLink, privateLink, reportSender, reportText, takeShot, type BugKind, type BugReport, type ReportPart } from '../game/bugreport';
import { previewFrame } from '../game/ossianskin';
import { sfx } from '../game/settings';
import { tr, trf } from '../i18n';
import { backdrop } from '../ui/backdrop';

/** 'title': o menu. 'over': por cima da cena que chamou (pausa, configurações), que fica parada e volta. */
type From = 'title' | 'over';
type Data = { from?: From; over?: string; shot?: string; tab?: 'report' | 'prize' };

/** Abre a tela por cima de onde a pessoa está. A foto é tirada antes, sem a pausa na frente. */
export async function openBounty(scene: Phaser.Scene, from: From, tab: Data['tab'] = 'report'): Promise<void> {
  const shot = tab === 'report' ? await takeShot(scene.game, scene.scene.isVisible('game') ? ['ui', 'settings'] : []) : undefined;
  if (!scene.sys.isActive()) return;
  const data: Data = { from, over: scene.scene.key, shot, tab };
  if (from !== 'over') return void scene.scene.start('bounty', data);
  scene.scene.launch('bounty', data);
  scene.scene.bringToTop('bounty');
  scene.scene.pause();
}

const CSS = `
.bt{position:fixed;inset:0;z-index:9000;overflow:auto;padding:max(16px,var(--st)) max(16px,var(--sr)) max(24px,var(--sb)) max(16px,var(--sl));color:#10223a;font:16px/1.4 'Matcha Style',system-ui,sans-serif;background:rgba(16,34,58,.45)}
.bt *{box-sizing:border-box}
.bt-in{width:min(1040px,100%);margin:0 auto}
.bt h1,.bt h2,.bt-b,.bt-k{font-family:'Anak Manja PT',system-ui,sans-serif;font-weight:400}
.bt h1{margin:0 0 10px;font-size:42px;line-height:1;text-align:center;color:#fff7dc;-webkit-text-stroke:2px #10223a;paint-order:stroke;text-shadow:0 4px 0 #10223a}
.bt h2{margin:0 0 6px;font-size:20px;line-height:1.15}
.bt-top{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:12px}
.bt-b{font-size:18px;line-height:1;min-height:42px;padding:10px 16px 8px;border-radius:999px;border:3px solid #10223a;background:#fff;color:#10223a;cursor:pointer;box-shadow:0 3px 0 #10223a}
.bt-b.on,.bt-b.go{background:#ffe066}.bt-b:disabled{opacity:.45;cursor:default}
.bt-b:active{transform:translateY(2px);box-shadow:0 1px 0 #10223a}
.bt :focus-visible{outline:4px solid #ffb020;outline-offset:2px}
.bt-cols{display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start}
.bt-c{background:#fff7dc;border:4px solid #10223a;border-radius:18px;box-shadow:0 5px 0 #10223a;padding:14px 16px;margin-bottom:14px;overflow-wrap:anywhere}
.bt-kinds{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
.bt-k{font-size:16px;line-height:1.1;min-height:46px;padding:8px 10px;border:3px solid #10223a;border-radius:12px;background:#fff;color:#10223a;cursor:pointer;text-align:left}
.bt-k.on{background:#10223a;color:#ffe066}
.bt textarea,.bt input[type=text]{width:100%;font:16px/1.35 'Matcha Style',system-ui,sans-serif;border:3px solid #10223a;border-radius:12px;padding:9px 11px;background:#fff;color:#10223a}
.bt textarea{min-height:150px;resize:vertical}
.bt-p{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-top:1px solid rgba(16,34,58,.18);cursor:pointer}
.bt-p:first-of-type{border-top:0}
.bt-p input{width:22px;height:22px;margin:1px 0 0;flex:none;accent-color:#2f8288}
.bt-p b{display:block;font-weight:700}
.bt-p span{font-size:14px;color:#3a4a60;white-space:pre-wrap}
.bt-p.off:not(.pic) span{text-decoration:line-through;opacity:.6}
.bt-p img{width:130px;border:2px solid #10223a;border-radius:8px;display:block;margin-top:4px}
.bt-n{font-size:15px;color:#3a4a60;margin:6px 0 10px}
.bt-w{background:#ffe2c4;border:3px solid #a8501e;border-radius:12px;padding:10px 12px;margin:0 0 12px}
.bt-row{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}
.bt pre{white-space:pre-wrap;font:13px/1.4 monospace;background:#fff;border:2px solid #10223a;border-radius:10px;padding:10px;margin:8px 0 0;max-height:260px;overflow:auto}
.bt summary{cursor:pointer;padding:8px 0;font-weight:700}
.bt-code{font:700 22px/1.2 monospace;letter-spacing:.04em;user-select:all;margin:2px 0 8px}
.bt-stage{background:linear-gradient(#9fd8ee,#d8f0e4 72%,#6fae5e 72%,#4f8a48);border:3px solid #10223a;border-radius:14px;display:block;width:100%;height:230px;image-rendering:pixelated}
.bt-ok{color:#1d6b2c;font-weight:700}.bt-no{color:#a03a00;font-weight:700}
.bt ol{margin:6px 0;padding-left:22px}.bt ol li{margin:3px 0}
@media (max-width:760px){.bt-cols{grid-template-columns:1fr;gap:0}.bt h1{font-size:32px}}
`;

const KINDS: Array<[BugKind, string]> = [
  ['crash', 'Travou ou deu erro'],
  ['level', 'Algo errado na fase'],
  ['look', 'Visual, texto ou som'],
  ['secret', 'Trapaça ou segurança'],
];
const SEVERITY_TEXT: Record<Severity, string> = { baixa: 'pequena', media: 'média', alta: 'grave', critica: 'muito grave' };
const CLAIM_TEXT: Record<ClaimResult, string> = {
  ok: 'Prêmio conferido. Obrigado por melhorar o jogo!',
  closed: 'Os prêmios ainda não abriram. Guarde este texto para depois.',
  unsupported: 'Este navegador não consegue conferir o prêmio aqui. Abra o jogo pelo endereço https.',
  bad: 'Este texto não é um prêmio válido. Copie inteiro, sem cortar o começo nem o fim.',
  other: 'Este prêmio é de outro código de jogador. Se é seu, use antes a chave de recuperação do outro aparelho.',
  repeat: 'Este prêmio já está com você.',
  revoked: 'Este prêmio foi desfeito pelo dev e não vale mais.',
};

/**
 * "Achei uma falha": contar a falha (a pessoa vê e escolhe tudo o que sai) e a tela do prêmio, com a
 * roupa de Caça-Falhas. O painel é HTML por cima do fundo de menu, como na Oficina: tem campo de texto.
 */
export class BountyScene extends Phaser.Scene {
  private root?: HTMLDivElement;
  private from: From = 'title';
  private over = 'ui';
  private tab: 'report' | 'prize' = 'report';
  private kind: BugKind = 'crash';
  private story = '';
  private parts: ReportPart[] = [];
  private off = new Set<string>();
  private shot?: string;
  private withShot = false;
  private msg: { text: string; good: boolean } | null = null;
  private stage?: HTMLCanvasElement;
  private prevPad = { u: true, d: true, a: true, b: true };

  constructor() {
    super('bounty');
  }

  init(data: Data): void {
    this.from = data.from ?? 'title';
    this.over = data.over ?? 'ui';
    this.tab = data.tab ?? 'report';
    this.shot = data.shot;
    this.withShot = false;
    this.kind = 'crash';
    this.story = '';
    this.off = new Set();
    this.parts = [];
    this.msg = null;
    this.prevPad = { u: true, d: true, a: true, b: true };
  }

  create(): void {
    backdrop(this, '');
    if (!document.getElementById('bt-css')) {
      const st = document.createElement('style');
      st.id = 'bt-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    const root = (this.root = document.createElement('div'));
    root.className = 'bt';
    root.setAttribute('role', 'dialog');
    document.body.appendChild(root);
    // O que se digita aqui não chega ao jogo (que está só parado embaixo).
    const keys = (e: KeyboardEvent): void => {
      e.stopPropagation();
      if (e.type === 'keydown' && e.key === 'Escape') this.back();
    };
    root.addEventListener('keydown', keys);
    root.addEventListener('keyup', keys);
    this.input.keyboard?.disableGlobalCapture();
    this.input.keyboard?.on('keydown-ESC', () => this.back());
    this.events.once('shutdown', () => {
      this.input.keyboard?.enableGlobalCapture();
      root.remove();
      this.root = undefined;
      this.stage = undefined;
    });
    this.parts = collectParts(this.game, '');
    this.render();
    // O código do jogador nasce aqui, na primeira vez que alguém abre esta tela.
    void playerCode(true).then((code) => {
      if (!this.root) return;
      this.parts = collectParts(this.game, code);
      this.render();
      void refreshPrizes().then((news) => news && this.root && this.tab === 'prize' && this.render());
    });
  }

  /** Girou: só o fundo se refaz; o painel é HTML e não perde o que foi digitado. */
  relayout(): void {
    this.children.removeAll(true);
    backdrop(this, '');
  }

  update(time: number): void {
    this.drawStage(time);
    const pad = this.input.gamepad?.gamepads.find((p) => p && p.connected);
    if (!pad || !this.root) return;
    const b = (i: number) => !!pad.buttons[i]?.pressed;
    const ay = pad.axes[1]?.getValue() ?? 0;
    const st = { u: b(12) || ay < -0.5, d: b(13) || ay > 0.5, a: b(0), b: b(1) };
    const p = this.prevPad;
    const all = Array.from(this.root.querySelectorAll<HTMLElement>('button:not(:disabled),input,textarea,summary')).filter((e) => e.offsetParent);
    const at = all.indexOf(document.activeElement as HTMLElement);
    if (st.d && !p.d) all[Math.min(all.length - 1, at + 1)]?.focus();
    if (st.u && !p.u) all[Math.max(0, at - 1)]?.focus();
    if (st.a && !p.a && at >= 0) all[at].click();
    this.prevPad = st;
    if (st.b && !p.b) this.back();
  }

  private back(): void {
    if (!this.root) return;
    sfx('select');
    if (this.from === 'over') {
      this.scene.stop();
      this.scene.resume(this.over);
    } else this.scene.start('menu', { stage: 'title' });
  }

  // ---------- peças ----------

  private el<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    parent.appendChild(e);
    return e;
  }
  private btn(parent: HTMLElement, text: string, fn: (b: HTMLButtonElement) => void, cls = ''): HTMLButtonElement {
    const b = this.el(parent, 'button', `bt-b ${cls}`, tr(text));
    b.type = 'button';
    b.dataset.k = text;
    b.addEventListener('click', () => fn(b));
    return b;
  }
  private copy(text: string, b: HTMLButtonElement): void {
    const done = () => (b.textContent = tr('COPIADO'));
    const old = () => {
      const t = this.el(document.body, 'textarea');
      t.value = text;
      t.select();
      if (document.execCommand('copy')) done();
      t.remove();
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, old);
    else old();
  }
  private save(name: string, url: string): void {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
  }

  private render(): void {
    const r = this.root;
    if (!r) return;
    const keep = (document.activeElement as HTMLElement | null)?.dataset?.k;
    const y = r.scrollTop;
    r.innerHTML = '';
    this.stage = undefined;
    const box = this.el(r, 'div', 'bt-in');
    this.el(box, 'h1', '', tr('ACHEI UMA FALHA'));
    const top = this.el(box, 'div', 'bt-top');
    const go = (t: 'report' | 'prize') => () => ((this.tab = t), (this.msg = null), this.render());
    this.btn(top, 'CONTAR A FALHA', go('report'), this.tab === 'report' ? 'on' : '');
    this.btn(top, 'MEU PRÊMIO', go('prize'), this.tab === 'prize' ? 'on' : '');
    this.btn(top, 'VOLTAR', () => this.back());
    const cols = this.el(box, 'div', 'bt-cols');
    const [a, b] = [this.el(cols, 'div'), this.el(cols, 'div')];
    if (this.tab === 'report') this.reportTab(a, b);
    else this.prizeTab(a, b);
    r.scrollTop = y;
    if (keep) Array.from(r.querySelectorAll<HTMLElement>('[data-k]')).find((e) => e.dataset.k === keep)?.focus({ preventScroll: true });
  }

  // ---------- contar a falha ----------

  private report(): BugReport {
    return { kind: this.kind, story: this.story, parts: this.parts.filter((p) => !this.off.has(p.id)), shot: this.withShot ? this.shot : undefined };
  }

  private reportTab(a: HTMLElement, b: HTMLElement): void {
    const c = this.el(a, 'div', 'bt-c');
    this.el(c, 'h2', '', tr('Que tipo de falha?'));
    const ks = this.el(c, 'div', 'bt-kinds');
    for (const [id, label] of KINDS) {
      const k = this.el(ks, 'button', `bt-k ${id === this.kind ? 'on' : ''}`, tr(label));
      k.type = 'button';
      k.dataset.k = `kind-${id}`;
      k.setAttribute('aria-pressed', String(id === this.kind));
      k.addEventListener('click', () => ((this.kind = id), this.render()));
    }
    this.el(c, 'h2', '', tr('O que aconteceu?'));
    const t = this.el(c, 'textarea');
    t.dataset.k = 'story';
    t.maxLength = 3000;
    t.value = this.story;
    t.setAttribute('aria-label', tr('O que aconteceu?'));
    t.placeholder = tr('Conte o que você fez, o que apareceu e o que esperava. Se dá para repetir, diga como.');

    const d = this.el(b, 'div', 'bt-c');
    this.el(d, 'h2', '', tr('O que vai junto'));
    this.el(d, 'div', 'bt-n', tr('Desmarque o que não quiser mandar. Nada sai daqui sem você.'));
    const tick = (label: string, text: string, on: boolean, set: (v: boolean) => void): HTMLLabelElement => {
      const l = this.el(d, 'label', `bt-p ${on ? '' : 'off'}`);
      const i = this.el(l, 'input');
      i.type = 'checkbox';
      i.checked = on;
      i.dataset.k = `part-${label}`;
      const w = this.el(l, 'div');
      this.el(w, 'b', '', tr(label));
      this.el(w, 'span', '', text);
      i.addEventListener('change', () => (set(i.checked), l.classList.toggle('off', !i.checked), live()));
      return l;
    };
    for (const p of this.parts) tick(p.label, p.text, !this.off.has(p.id), (v) => void (v ? this.off.delete(p.id) : this.off.add(p.id)));
    if (this.shot) {
      const l = tick('Foto da tela', tr('Sai como um arquivo à parte, ao baixar.'), this.withShot, (v) => void (this.withShot = v));
      const im = this.el(l.lastElementChild as HTMLElement, 'img');
      l.classList.add('pic');
      im.src = this.shot;
      im.alt = tr('Foto da tela');
    }
    const det = this.el(d, 'details');
    this.el(det, 'summary', '', tr('Ver o texto inteiro que vai sair'));
    const pre = this.el(det, 'pre');

    // Saída.
    const out = this.el(a, 'div', 'bt-c');
    const secret = this.kind === 'secret';
    const sender = reportSender();
    if (secret) {
      this.el(out, 'h2', '', tr('Não publique esta falha'));
      this.el(out, 'div', 'bt-w', tr('Se todo mundo souber antes do conserto, alguém pode usar contra os outros. Avise só o dev, em particular, e espere ele corrigir para contar.'));
      if (!sender) this.el(out, 'div', 'bt-n', tr('O botão abre um aviso particular no GitHub: só o dev lê. Copie o relato e cole lá. Precisa de uma conta no GitHub.'));
    } else {
      this.el(out, 'h2', '', tr('Mandar para o dev'));
      if (!sender) this.el(out, 'div', 'bt-w', tr('O GitHub é público: qualquer pessoa vê o relato e o nome da sua conta lá. Não escreva dados pessoais. Precisa de uma conta no GitHub.'));
    }
    const row = this.el(out, 'div', 'bt-row');
    const note = this.el(out, 'div', 'bt-n');
    if (sender)
      this.btn(row, 'ENVIAR AO DEV', (bt) => {
        bt.disabled = true;
        const r = this.report();
        void sender(r, reportText(r))
          .catch(() => false)
          .then((ok) => {
            note.textContent = tr(ok ? 'Chegou. Obrigado!' : 'Não chegou. Tente de novo ou copie o relato.');
            if (!ok) bt.disabled = false;
          });
      }, 'go');
    const open = this.btn(row, secret ? 'AVISAR EM PARTICULAR' : 'ABRIR NO GITHUB', () => {
      const r = this.report();
      const link = issueLink(r);
      // Sem `noopener` o jogo ficaria ao alcance da página aberta.
      window.open(link ? link.url : privateLink(), '_blank', 'noopener,noreferrer');
      note.textContent = tr(!link ? 'Cole o relato copiado na página que abriu.' : r.shot ? 'Para juntar a foto, baixe e arraste para a página que abriu.' : link.cut ? 'O relato é comprido: copie e cole o resto na página que abriu.' : 'Confira na página que abriu e envie por lá.');
    }, sender ? '' : 'go');
    this.btn(row, 'COPIAR', (bt) => this.copy(reportText(this.report()), bt));
    this.btn(row, 'BAIXAR', () => {
      const r = this.report();
      const url = URL.createObjectURL(new Blob([reportText(r)], { type: 'text/plain' }));
      this.save('falha-skullshift.txt', url);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      if (r.shot) this.save('falha-skullshift.png', r.shot);
    });
    const live = (): void => {
      pre.textContent = reportText(this.report());
      open.disabled = !secret && !this.story.trim();
      if (open.disabled) note.textContent = tr('Escreva o que aconteceu para abrir a página.');
      else if (note.textContent === tr('Escreva o que aconteceu para abrir a página.')) note.textContent = '';
    };
    t.addEventListener('input', () => ((this.story = t.value), live()));
    live();
  }

  // ---------- o prêmio ----------

  private prizeTab(a: HTMLElement, b: HTMLElement): void {
    const mine = prizes();
    const got = mine.length > 0;
    const c = this.el(a, 'div', 'bt-c');
    this.el(c, 'h2', '', tr('Ossian, o Caça-Falhas'));
    this.stage = this.el(c, 'canvas', 'bt-stage');
    this.el(c, 'div', 'bt-n', tr('Chapéu de explorador, lupa e antenas que piscam. É só roupa: não muda força, tamanho nem velocidade. No online, só você vê.'));
    if (got) {
      const on = skinWorn();
      const w = this.btn(c, on ? 'TIRAR A ROUPA' : 'VESTIR A ROUPA', () => (wearSkin(!on), sfx('pick'), this.render()), on ? '' : 'go');
      w.dataset.k = 'wear';
    } else this.el(c, 'div', bountyOpen() ? '' : 'bt-no', tr(bountyOpen() ? 'Liberada com a sua primeira falha corrigida.' : 'Em breve: os prêmios ainda não abriram. Já dá para contar falhas, e o seu código vale depois.'));
    const how = this.el(a, 'div', 'bt-c');
    this.el(how, 'h2', '', tr('Como funciona'));
    const ol = this.el(how, 'ol');
    for (const s of ['Você conta a falha, com o seu código de jogador junto.', 'O dev confere e reconhece que era falha mesmo.', 'O dev corrige. Só então o prêmio sai.']) this.el(ol, 'li', '', tr(s));
    this.el(how, 'div', 'bt-n', tr('O prêmio chega sozinho quando você abre o jogo com internet, ou num texto que o dev manda. Não vale dinheiro.'));

    const k = this.el(b, 'div', 'bt-c');
    this.el(k, 'h2', '', tr('Seu código de jogador'));
    const code = this.parts.find((p) => p.id === 'jogador')?.text;
    if (code) {
      this.el(k, 'div', 'bt-code', code);
      this.btn(k, 'COPIAR', (bt) => this.copy(code, bt));
      this.el(k, 'div', 'bt-n', tr('Foi sorteado neste aparelho e não diz quem você é.'));
      const det = this.el(k, 'details');
      this.el(det, 'summary', '', tr('Levar para outro aparelho'));
      this.el(det, 'div', 'bt-n', tr('A chave de recuperação leva os seus prêmios. Guarde bem e não mostre: quem tem a chave tem os prêmios.'));
      this.btn(det, 'COPIAR A CHAVE', (bt) => this.copy(recoveryKey(), bt));
      const i = this.el(det, 'input');
      i.type = 'text';
      i.placeholder = 'SKR1...';
      i.style.marginTop = '10px';
      i.setAttribute('aria-label', tr('Chave de recuperação'));
      const rr = this.el(det, 'div', 'bt-row');
      this.btn(rr, 'USAR ESTA CHAVE', () => {
        void restore(i.value).then(async (ok) => {
          this.msg = { text: ok ? 'Chave aceita. Este aparelho agora usa o código dela.' : 'Esta chave não está certa. Copie inteira.', good: ok };
          if (ok) this.parts = collectParts(this.game, await playerCode());
          this.render();
        });
      });
    } else this.el(k, 'div', 'bt-n', tr(canVerify() ? 'Preparando...' : CLAIM_TEXT.unsupported));

    const p = this.el(b, 'div', 'bt-c');
    this.el(p, 'h2', '', tr('Recebeu um prêmio?'));
    const t = this.el(p, 'textarea');
    t.style.minHeight = '70px';
    t.dataset.k = 'claim';
    t.placeholder = 'SKB1...';
    t.setAttribute('aria-label', tr('Recebeu um prêmio?'));
    const row = this.el(p, 'div', 'bt-row');
    this.btn(row, 'CONFERIR', () => {
      if (!t.value.trim()) return;
      void claim(t.value).then((r) => {
        this.msg = { text: CLAIM_TEXT[r], good: r === 'ok' };
        if (r === 'ok') sfx('pick');
        this.render();
      });
    }, 'go').disabled = !bountyOpen();
    if (this.msg) {
      const m = this.el(p, 'div', this.msg.good ? 'bt-ok' : 'bt-no', tr(this.msg.text));
      m.setAttribute('role', 'status');
      m.style.marginTop = '10px';
    }
    if (got) {
      const l = this.el(b, 'div', 'bt-c');
      this.el(l, 'h2', '', trf('Falhas suas corrigidas: {0}', mine.length));
      for (const z of mine) this.el(l, 'div', '', trf('{0}: falha {1}', z.f, tr(SEVERITY_TEXT[z.g])));
    }
  }

  /** A roupa em movimento: parado, correndo, atacando. */
  private drawStage(time: number): void {
    const cv = this.stage;
    if (!cv) return;
    const t = (time / 1000) % 7;
    const [key, n, fps] = t < 2.5 ? (['skull_idle', 8, 10] as const) : t < 5 ? (['skull_run', 6, 12] as const) : t < 5.39 ? (['skull_attack', 7, 18] as const) : (['skull_guard', 7, 10] as const);
    const f = previewFrame(this, key, Math.floor((t < 2.5 ? t : t < 5 ? t - 2.5 : t - 5) * fps) % n);
    if (!f) return;
    if (cv.width !== 250) [cv.width, cv.height] = [250, 115];
    const ctx = cv.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 250, 115);
    // Pés (linha 126 do quadro) a 12 px do chão do palco.
    ctx.drawImage(f.img, f.x, f.y, f.w, f.h, 29, 103 - 126, f.w, f.h);
  }
}
