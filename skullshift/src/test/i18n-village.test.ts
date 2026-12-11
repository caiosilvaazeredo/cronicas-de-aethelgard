/**
 * Textos montados pelos jogos da vila (Arena do Mestre Rufo e Corrida do Goblin) saem traduzidos
 * em todos os idiomas: vitória, derrota e recompensa reduzida.
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const I = await import('../i18n');
const V = await import('../game/villagegames');
const P = await import('../game/progress');

const LANGS = ['en', 'es', 'fr', 'de', 'it', 'pl', 'ru', 'tr', 'ja', 'zh-CN'];
const PT = /Ouro:|Inimigos derrotados|Arena limpa|Recompensa reduzida|Não chegou|MESTRE RUFO|GOBLIN DA BARRACA/;
// Fora do inglês, nada do texto pode sair em inglês (sinal de tradução que caiu no reserva).
const EN = /Enemies defeated|Arena cleared|Reduced reward|Didn't reach|MASTER RUFO/;

function results(): string[] {
  window.localStorage.removeItem('skullshift.lang');
  P.setFreePlay(false);
  P.newSlot(1, 'normal');
  const out: string[] = [];
  for (const kind of ['arena', 'race'] as const)
    for (const won of [true, false])
      for (let rep = 0; rep < 2; rep++) {
        V.finishVillageGame(kind, won, { secs: 21.5, kills: 6 });
        const r = V.takeVillageResult()!;
        out.push(r.title, r.text);
      }
  return out;
}

describe('jogos da vila em todos os idiomas', () => {
  const texts = results();
  it('há texto com recompensa reduzida', () => expect(texts.some((t) => t.includes('Recompensa reduzida'))).toBe(true));
  for (const l of LANGS)
    it(l, async () => {
      window.localStorage.setItem('skullshift.lang', l);
      await I.initI18n();
      expect(I.lang()).toBe(l);
      const bad = texts.map((t) => I.tr(t)).filter((t) => PT.test(t) || (l !== 'en' && EN.test(t)));
      expect(bad).toEqual([]);
    });
});
