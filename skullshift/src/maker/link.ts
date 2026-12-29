/**
 * Link de fase (O1, MOJ3-01): o endereço do jogo com `#fase=SKS1-…` abre a Oficina com o código já
 * colado. O `#` não vai ao servidor (a fase não sai do aparelho de quem manda e de quem recebe).
 *
 * Módulo puro (sem Phaser): o boot chama `takeLevelLink()` uma vez; o compartilhar chama `levelLink()`.
 */

/** Parte do endereço que leva o código: `...#fase=SKS1-…`. */
const KEY = 'fase=';
/** Acima disto (o link inteiro), muito mensageiro corta ou recusa: vai só o texto. */
export const LINK_MAX = 2000;
/** O código como `encodeLevel` faz: prefixo, corpo em base64url e o selo depois do ponto. */
const CODE_RE = /^SKS1-[A-Za-z0-9_-]+(?:\.[0-9a-z]{1,16})?$/;

/** O código do `#` (com ou sem o `#`), ou null se não houver um que pareça código de fase. */
export function parseLevelHash(hash: string): string | null {
  const h = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!h.startsWith(KEY)) return null;
  let code = h.slice(KEY.length);
  try {
    code = decodeURIComponent(code);
  } catch {
    return null;
  }
  code = code.trim();
  return code.length <= LINK_MAX && CODE_RE.test(code) ? code : null;
}

/**
 * Link para mandar: o endereço do jogo (`base`, padrão o atual) sem `?`/`#` antigos de fase ou sala,
 * com `#fase=CÓDIGO`. Null se o endereço não é http(s) (app instalado, arquivo local) ou se o link
 * passaria de `LINK_MAX` letras: aí só o texto viaja.
 */
export function levelLink(code: string, base?: string): string | null {
  if (!CODE_RE.test(code)) return null;
  let href = base;
  if (href === undefined) {
    try {
      href = window.location.href;
    } catch {
      return null;
    }
  }
  let u: URL;
  try {
    u = new URL(href);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  u.hash = '';
  u.searchParams.delete('sala');
  const out = `${u.toString()}#${KEY}${code}`;
  return out.length <= LINK_MAX ? out : null;
}

let taken = false;

/**
 * Lê o `#fase=` do endereço uma vez por página e o limpa (`history.replaceState`, sem recarregar),
 * para voltar ao menu ou recarregar não abrir a fase de novo. Um `#fase=` estragado também é limpo e
 * dá null. Outro `#` (que não é de fase) fica como está.
 */
export function takeLevelLink(): string | null {
  if (taken) return null;
  taken = true;
  let hash: string;
  try {
    hash = window.location.hash;
  } catch {
    return null;
  }
  if (!hash || !hash.slice(1).startsWith(KEY)) return null;
  const code = parseLevelHash(hash);
  try {
    const l = window.location;
    window.history.replaceState(window.history.state, '', `${l.pathname}${l.search}`);
  } catch {
    /* sem history: o # só fica no endereço */
  }
  return code;
}

/** Só para os testes: deixa `takeLevelLink` ler de novo. */
export function resetLevelLinkForTest(): void {
  taken = false;
}
