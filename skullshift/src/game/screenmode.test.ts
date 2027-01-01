import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import '../test/setup-node';
vi.mock('phaser', async () => await import('../test/phaser-stub'));
const { needsRelaunch, recoverTrial, endTrial, screenTrial, TRIAL_MS, tryScreen } = await import('./screenmode');
const { DEFAULTS, settings, setSettings } = await import('./settings');

const g = globalThis as unknown as { document?: { querySelector?: () => null } };
g.document ??= {};
g.document.querySelector ??= () => null;
const sent: unknown[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  sent.length = 0;
  (window as unknown as { skullshiftSteam: object }).skullshiftSteam = { setWindow: (w: unknown) => sent.push(w) };
  setSettings({ windowMode: 0, monitor: 0, resolution: 0 });
});
afterEach(() => {
  endTrial(true, setSettings);
  delete (window as unknown as { skullshiftSteam?: object }).skullshiftSteam;
  vi.useRealTimers();
});

it('sem resposta em 15 s, a tela volta ao que era', () => {
  tryScreen({ windowMode: 2 }, setSettings);
  expect(settings().windowMode).toBe(2);
  vi.advanceTimersByTime(TRIAL_MS - 10);
  expect(settings().windowMode).toBe(2);
  vi.advanceTimersByTime(20);
  expect(settings().windowMode).toBe(0);
  expect(screenTrial()).toBeNull();
  expect((sent.at(-1) as { mode: number }).mode).toBe(0);
});
it('MANTER guarda e o prazo não volta nada', () => {
  tryScreen({ resolution: 3 }, setSettings);
  endTrial(true, setSettings);
  vi.advanceTimersByTime(TRIAL_MS * 2);
  expect(settings().resolution).toBe(3);
});
it('duas mudanças seguidas voltam para antes da primeira', () => {
  tryScreen({ windowMode: 2 }, setSettings);
  vi.advanceTimersByTime(9000);
  tryScreen({ monitor: 1 }, setSettings);
  vi.advanceTimersByTime(9000);
  expect(settings().monitor).toBe(1);
  vi.advanceTimersByTime(7000);
  expect([settings().windowMode, settings().monitor]).toEqual([0, 0]);
});
it('fechado à força no meio do teste, abre na tela de antes', () => {
  tryScreen({ monitor: 4 }, setSettings);
  recoverTrial();
  expect(settings().monitor).toBe(0);
  setSettings({ monitor: 1 });
  recoverTrial();
  expect(settings().monitor).toBe(1);
});
it('sem borda e sincronia pedem para abrir de novo', () => {
  const st = { mode: 0, frameless: false, vsync: true, monitors: [] };
  expect(needsRelaunch(DEFAULTS, st)).toBe(false);
  expect(needsRelaunch({ ...DEFAULTS, windowMode: 1 }, st)).toBe(true);
  expect(needsRelaunch({ ...DEFAULTS, windowMode: 2 }, st)).toBe(false);
  expect(needsRelaunch({ ...DEFAULTS, vsync: false }, st)).toBe(true);
  expect(needsRelaunch(DEFAULTS, null)).toBe(false);
});
