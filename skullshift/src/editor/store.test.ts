/**
 * Camadas de edição de fase: a que veio com o jogo, a publicada no GitHub e os rascunhos deste
 * navegador (a de cima vence). Rascunho apagado ou null faz a fase voltar ao que vale embaixo.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import '../test/setup-node';
import { applyStoredEdits, saveEdits, savePublished, sharedEdits } from './store';
import type { Editable } from './model';

const level = (id: string) => ({ id, name: id, theme: 'shore', tiles: 'tilemap', screens: [{ segments: [[0, 20]] }], storyStart: [0, 1] as [number, number] });
const edit = (name: string): Editable => ({ screens: [{ segments: [[0, 10]] }], storyStart: [0, 2], props: { name } }) as never;

describe('camadas de edição', () => {
  beforeEach(() => window.localStorage.clear());

  it('rascunho vale por cima do publicado; apagar o rascunho volta ao publicado e depois ao original', () => {
    const lv = [level('s1')];
    savePublished({ s1: edit('Publicada') });
    saveEdits({ s1: edit('Rascunho') });
    applyStoredEdits(lv);
    expect(lv[0].name).toBe('Rascunho');
    expect(lv[0].screens[0].segments).toEqual([[0, 10]]);
    saveEdits({});
    applyStoredEdits(lv);
    expect(lv[0].name).toBe('Publicada');
    savePublished({});
    applyStoredEdits(lv);
    expect(lv[0].name).toBe('s1');
    expect(lv[0].screens[0].segments).toEqual([[0, 20]]);
    expect(lv[0].storyStart).toEqual([0, 1]);
  });

  it('rascunho null: a fase volta ao original mesmo com edição publicada', () => {
    const lv = [level('s2')];
    savePublished({ s2: edit('Publicada') });
    applyStoredEdits(lv);
    expect(lv[0].name).toBe('Publicada');
    saveEdits({ s2: null });
    applyStoredEdits(lv);
    expect(lv[0].name).toBe('s2');
  });

  it('arquivo publicado ou rascunhos estragados no navegador não quebram', () => {
    const lv = [level('s3')];
    window.localStorage.setItem('skullshift.leveledits.v1', '{nao json');
    window.localStorage.setItem('skullshift.leveledits.published.v1', JSON.stringify({ at: 'x', file: 5 }));
    expect(() => applyStoredEdits(lv)).not.toThrow();
    expect(sharedEdits()).toEqual({});
    saveEdits({ s3: { screens: [null] } as never, s4: 7 as never });
    expect(() => applyStoredEdits(lv)).not.toThrow();
    expect(lv[0].name).toBe('s3');
  });
});
