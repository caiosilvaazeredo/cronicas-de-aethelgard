import { describe, expect, it } from 'vitest';
import { decodeLevel, encodeLevel } from '../editor/tools';
import { saneEditable } from '../editor/sane';
import { levelMood } from '../editor/mood';
import { levelTriggers } from '../editor/triggers';

/** Onda 3: os campos novos que vão no SKS1 (música, luz, gatilhos) chegam limpos de fora. */
describe('código SKS1 com música, luz e gatilhos', () => {
  const ed = () => ({
    screens: [{ segments: [[0, 20]] }, { segments: [[0, 20]] }],
    triggers: [{ screen: 0, tile: 8, h: 0, n: 2, a: 'gate', dx: 4, th: 0, w: 3 }],
    props: { name: 'Noite', music: 'forja', light: 'night' },
  });

  it('ida e volta mantém os campos', async () => {
    const code = await encodeLevel('maker', ed() as never);
    const back = await decodeLevel(code);
    expect(back?.ed.props?.music).toBe('forja');
    expect(back?.ed.props?.light).toBe('night');
    expect(back?.ed.triggers).toEqual(ed().triggers);
  });

  it('código vindo de fora com campos malformados não quebra: saem ou ficam nos limites', async () => {
    const bad = {
      screens: [{ segments: [[0, 20]] }],
      triggers: [
        { screen: 0, tile: 3, h: 99, n: 50, a: 'gate', dx: 999, th: -9, w: 40 },
        { screen: 5, tile: 0, a: 'gate' },
        { screen: 0, tile: 0, a: 'sign', t: '   ' },
        { screen: 0, tile: 0, a: 'foes', e: ['<script>'] },
        { screen: 0, tile: 0, a: 'boom' },
        'lixo',
      ],
      props: { name: 'X', music: { evil: 1 }, light: 'eclipse' },
    };
    const raw = await encodeLevel('maker', bad as never);
    const back = await decodeLevel(raw);
    const s = saneEditable(back?.ed);
    expect(s).not.toBeNull();
    expect(s!.props?.music).toBeUndefined();
    expect(s!.props?.light).toBeUndefined();
    expect(s!.triggers).toEqual([{ screen: 0, tile: 3, h: 9, n: 17, a: 'gate', dx: 40, th: -2, w: 6 }]);
  });

  it('fase antiga sem os campos: dia, trilha da área e nenhum gatilho', () => {
    expect(levelMood({ id: 'beach', screens: [{}] })).toEqual({ light: 'day' });
    expect(levelTriggers({ id: 'beach', screens: [{}] })).toEqual([]);
  });
});
