import { beforeEach, describe, expect, it } from 'vitest';
import { LINK_MAX, levelLink, parseLevelHash, resetLevelLinkForTest, takeLevelLink } from './link';
import { encodeLevel } from '../editor/tools';
import { blankLevel } from './store';

let replaced: string | null = null;
const loc = { href: 'https://jogo.exemplo/skullshift/?x=1', hash: '', pathname: '/skullshift/', search: '?x=1' };
(globalThis as unknown as { window: unknown }).window = {
  localStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined },
  location: loc,
  history: { state: null, replaceState: (_s: unknown, _t: string, u: string) => void (replaced = u) },
};

describe('O1: link de fase', () => {
  beforeEach(() => {
    replaced = null;
    loc.hash = '';
    resetLevelLinkForTest();
  });

  it('o código vai e volta pelo #', async () => {
    const code = await encodeLevel('maker', blankLevel('campo', 'Link').ed);
    const url = levelLink(code)!;
    expect(url).toBe(`https://jogo.exemplo/skullshift/?x=1#fase=${code}`);
    const hash = new URL(url).hash;
    expect(parseLevelHash(hash)).toBe(code);
    loc.hash = hash;
    expect(takeLevelLink()).toBe(code);
    expect(replaced).toBe('/skullshift/?x=1');
    // Uma vez por página.
    expect(takeLevelLink()).toBeNull();
  });

  it('tira a sala e o # antigos do endereço', () => {
    expect(levelLink('SKS1-abc.1x', 'https://a.b/?sala=ABCDE#fase=SKS1-old')).toBe('https://a.b/#fase=SKS1-abc.1x');
  });

  it('um # estragado é ignorado (e limpo); outro # fica', () => {
    for (const h of ['#fase=', '#fase=SKS1-', '#fase=oi', '#fase=SKS1-a b', '#fase=%E0%A4%A', '#fase=SKS1-<script>']) {
      expect(parseLevelHash(h)).toBeNull();
      resetLevelLinkForTest();
      replaced = null;
      loc.hash = h;
      expect(takeLevelLink()).toBeNull();
      expect(replaced).toBe('/skullshift/?x=1');
    }
    resetLevelLinkForTest();
    replaced = null;
    loc.hash = '#outra-coisa';
    expect(takeLevelLink()).toBeNull();
    expect(replaced).toBeNull();
  });

  it('o grande demais fica sem URL, e endereço que não é web também', () => {
    expect(levelLink(`SKS1-${'a'.repeat(LINK_MAX)}`)).toBeNull();
    expect(levelLink('SKS1-abc', 'file:///C:/jogo/index.html')).toBeNull();
    expect(levelLink('não é código', 'https://a.b/')).toBeNull();
  });
});
