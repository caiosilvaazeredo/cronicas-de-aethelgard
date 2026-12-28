import { describe, expect, it } from 'vitest';
import { onlineReady } from './ready';

describe('online ligado ou não (V1)', () => {
  it('sem configuração e sem ?online=local: desligado', () => {
    expect(onlineReady('', null)).toBe(false);
    expect(onlineReady('?lang=en', null)).toBe(false);
  });
  it('com ?online=local: ligado (duas abas, sem Firebase)', () => {
    expect(onlineReady('?online=local', null)).toBe(true);
    expect(onlineReady('?lang=en&online=local', null)).toBe(true);
  });
  it('com a configuração preenchida: ligado', () => {
    expect(onlineReady('', { apiKey: 'x', authDomain: 'x', databaseURL: 'x', projectId: 'x', appId: 'x' })).toBe(true);
  });
  it('nesta versão a configuração está vazia', () => {
    expect(onlineReady('')).toBe(false);
  });
});
