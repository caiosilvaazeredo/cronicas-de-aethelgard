/**
 * Nomes dos jogadores (como na seleção do FIFA): o padrão ("Jogador 1"), o nome da conta Steam
 * (quando o jogo roda pela Steam) ou um nome novo temporário, que vale só nesta sessão.
 *
 * Na versão Steam (Electron + Steamworks), o processo do jogo expõe o nome do usuário em
 * `window.skullshiftSteam.personaName` (ou via greenworks/steamworks.js). No navegador não há
 * conta Steam, e a opção simplesmente não aparece.
 */
export type NameMode = 'default' | 'steam' | 'temp';

const MAX = 12;

/**
 * Nome limpo: sem quebras de linha nem caracteres invisíveis, com até 12 letras contadas por letra
 * (um emoji inteiro conta 1), nunca cortando um emoji ao meio. Vale para o nome digitado, o da
 * Steam e o que chega do outro jogador online.
 */
export function cleanName(v: unknown): string {
  const s = (typeof v === 'string' ? v : '').replace(/\p{C}+/gu, ' ').replace(/\s+/g, ' ').trim();
  return [...s].slice(0, MAX).join('').trim();
}
const chosen: Array<{ mode: NameMode; temp: string }> = [
  { mode: 'default', temp: '' },
  { mode: 'default', temp: '' },
];

interface SteamWindow {
  skullshiftSteam?: { personaName?: string };
  steamworks?: { localplayer?: { getName?: () => string } };
  greenworks?: { getSteamId?: () => { screenName?: string } };
}

/** Nome da conta Steam, se o jogo estiver rodando pela Steam. */
export function steamName(): string | null {
  const w = window as unknown as SteamWindow;
  try {
    const n = w.skullshiftSteam?.personaName ?? w.steamworks?.localplayer?.getName?.() ?? w.greenworks?.getSteamId?.().screenName;
    const c = cleanName(n);
    return c || null;
  } catch {
    return null;
  }
}

/**
 * Nome padrão, o mesmo da sala online (R4-01): "Jogador 1". Fica em português de propósito: o
 * gancho do `setText` o traduz pelo molde "Jogador {0}" (já em strings.json), e assim este módulo
 * não puxa o Phaser (via `i18n`) para os testes da rede que usam `cleanName`.
 */
export const defaultName = (i: number): string => `Jogador ${i + 1}`;

/** Opções disponíveis para o jogador i, na ordem do ◀ ▶. */
export function nameModes(): NameMode[] {
  return steamName() ? ['default', 'steam', 'temp'] : ['default', 'temp'];
}

export function nameMode(i: number): NameMode {
  return chosen[i].mode;
}

export function setNameMode(i: number, mode: NameMode, temp?: string): void {
  chosen[i] = { mode, temp: temp !== undefined ? cleanName(temp) : chosen[i].temp };
}

export function tempName(i: number): string {
  return chosen[i].temp;
}

/** Nome que aparece no HUD, na etiqueta da vitória etc. */
export function playerName(i: number): string {
  const c = chosen[i];
  if (c.mode === 'steam') return steamName() ?? defaultName(i);
  if (c.mode === 'temp' && c.temp) return c.temp;
  return defaultName(i);
}

/**
 * Caixinha de texto por cima do jogo (abre o teclado do celular). Resolve com o nome
 * digitado, ou null se cancelar. `o`: outro texto curto (o comentário da denúncia), que pode ficar vazio.
 */
export function askName(title: string, initial: string, o?: { max: number; placeholder: string; clean: (v: string) => string }): Promise<string | null> {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.style.cssText =
      'position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(7,4,12,.6);box-sizing:border-box;padding:max(16px,var(--st)) max(16px,var(--sr)) max(16px,var(--sb)) max(16px,var(--sl));';
    const box = document.createElement('div');
    box.style.cssText =
      'background:#10223a;border:4px solid #fff7dc;border-radius:16px;box-sizing:border-box;padding:18px;width:min(420px,100%);display:flex;flex-direction:column;gap:12px;font-family:"Matcha Style","Anak Manja PT",sans-serif;color:#fff7dc;';
    const h = document.createElement('div');
    h.textContent = title;
    h.style.cssText = 'font-family:"Anak Manja PT",sans-serif;font-size:22px;color:#ffe066;';
    const input = document.createElement('input');
    input.value = initial;
    input.maxLength = o?.max ?? MAX;
    input.placeholder = o?.placeholder ?? 'Seu nome';
    input.style.cssText = 'font-size:22px;padding:10px 12px;border-radius:10px;border:3px solid #1d1a2b;background:#fff7dc;color:#10223a;';
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;';
    const mk = (label: string, bg: string) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.style.cssText = `font-family:"Anak Manja PT",sans-serif;font-size:18px;min-height:44px;padding:8px 16px;border-radius:10px;border:3px solid #1d1a2b;background:${bg};color:#10223a;cursor:pointer;`;
      return b;
    };
    const cancel = mk('CANCELAR', '#e7eef2');
    const ok = mk('OK', '#ffe066');
    row.append(cancel, ok);
    box.append(h, input, row);
    wrap.append(box);
    document.body.append(wrap);
    const done = (v: string | null) => {
      wrap.remove();
      vv?.removeEventListener('resize', fit);
      resolve(v === null ? null : o ? o.clean(v) : cleanName(v) || null);
    };
    ok.onclick = () => done(input.value);
    cancel.onclick = () => done(null);
    input.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') done(input.value);
      if (e.key === 'Escape') done(null);
    };
    // O teclado do celular cobre a página sem encolhê-la: a caixa fica no meio da parte que sobra.
    const vv = window.visualViewport;
    const fit = () => {
      const covered = !!vv && window.innerHeight - vv.height > 60;
      wrap.style.top = covered ? `${vv.offsetTop}px` : '0';
      wrap.style.bottom = covered ? 'auto' : '0';
      wrap.style.height = covered ? `${vv.height}px` : 'auto';
    };
    vv?.addEventListener('resize', fit);
    input.onkeyup = (e) => e.stopPropagation();
    setTimeout(() => input.focus(), 30);
  });
}
