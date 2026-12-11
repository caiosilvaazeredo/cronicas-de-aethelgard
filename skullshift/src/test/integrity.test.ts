/**
 * Nível N2 do plano de testes: integridade dos dados reais (todas as fases, áreas, história e
 * editor), sem navegador. O Phaser é trocado por um de mentira (src/test/phaser-stub.ts).
 */
import { describe, expect, it, vi } from 'vitest';
import './setup-node';
vi.mock('phaser', async () => await import('./phaser-stub'));

const { LEVELS } = await import('../game/level');
const { AREAS, ALL_AREAS, CENTER, PROLOGUE, AREA_GOAL } = await import('../game/areas');
const { chapterFor, MEMORIES, CRACKS } = await import('../data/lore');
const { VARIANTS } = await import('../game/variants');
const { BEATS } = await import('../data/beats');
const { CHARS } = await import('../game/characters');
const model = await import('../editor/model');
const { checkLevel } = await import('../editor/check');
const { encodeLevel, decodeLevel } = await import('../editor/tools');

const byId = new Map(LEVELS.map((l) => [l.id, l]));
type AnyDef = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const defs = LEVELS as unknown as AnyDef[];

describe('fases', () => {
  it('ids únicos', () => {
    const ids = LEVELS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('secretas ficam no fim e a primeira é a retro (código antigo depende disso)', () => {
    const first = LEVELS.findIndex((l) => l.secret);
    expect(LEVELS[first].id).toBe('retro');
  });
  it('toda fase tem cenários', () => {
    const bad = defs.filter((d) => !Array.isArray(d.screens) || d.screens.length < 1).map((d) => d.id);
    expect(bad).toEqual([]);
  });
  it('inimigos citados nas fases existem', () => {
    const known = new Set([...Object.keys(CHARS), ...VARIANTS.map((v) => v.id), 'wing', 'wing_fast', 'wing_elite']);
    const bad: string[] = [];
    for (const d of defs) for (const [i, s] of (d.screens as AnyDef[]).entries()) for (const e of s.enemies ?? []) if (!known.has(e[1])) bad.push(`${d.id}#${i}:${e[1]}`);
    expect(bad).toEqual([]);
  });
});

describe('áreas', () => {
  it('toda fase citada nas áreas existe e aparece numa área só', () => {
    const seen = new Map<string, string>();
    const bad: string[] = [];
    for (const a of ALL_AREAS)
      for (const id of a.levels) {
        if (!byId.has(id)) bad.push(`${a.id}: ${id} não existe`);
        if (seen.has(id)) bad.push(`${id} em ${seen.get(id)} e ${a.id}`);
        seen.set(id, a.id);
      }
    expect(bad).toEqual([]);
  });
  it('cada uma das 9 áreas tem a meta de fases', () => {
    expect(AREAS.length).toBe(9);
    for (const a of AREAS) expect(a.levels.length, a.id).toBe(AREA_GOAL);
  });
  it('fases das áreas não são secretas', () => {
    const bad = ALL_AREAS.flatMap((a) => a.levels).filter((id) => byId.get(id)?.secret);
    expect(bad).toEqual([]);
  });
  it('bônus apontam para áreas e fases que existem', () => {
    const bad: string[] = [];
    for (const l of LEVELS) {
      const b = (l as AnyDef).bonus;
      if (!b) continue;
      const a = ALL_AREAS.find((x) => x.id === b.area);
      if (!a) bad.push(`${l.id}: área ${b.area}`);
      else if (!a.levels.includes(b.after)) bad.push(`${l.id}: depois de ${b.after}`);
    }
    expect(bad).toEqual([]);
  });
  it('centro e prólogo fora da lista de reinos', () => {
    expect(AREAS).not.toContain(CENTER);
    expect(AREAS).not.toContain(PROLOGUE);
  });
});

describe('história', () => {
  const story = ALL_AREAS.flatMap((a) => a.levels);
  it('toda fase das áreas tem capítulo com pelo menos 4 falas', () => {
    const bad = story.filter((id) => chapterFor(LEVELS.findIndex((l) => l.id === id)).lines.length < 4);
    expect(bad).toEqual([]);
  });
  it('falas dentro das fases apontam para cenários que existem', () => {
    const bad: string[] = [];
    for (const [id, beats] of Object.entries(BEATS)) {
      const d = byId.get(id) as AnyDef | undefined;
      if (!d) {
        bad.push(`${id}: fase não existe`);
        continue;
      }
      // Voos e fases de uma tela só (mausoléu) disparam as falas por tempo.
      const n = d.screens.length;
      if (d.shmup || n <= 1) continue;
      for (const [sc] of beats) if (sc < 0 || sc >= n) bad.push(`${id}: cenário ${sc} de ${n}`);
    }
    expect(bad).toEqual([]);
  });
  it('rachaduras apontam para fases que existem', () => {
    expect(Object.keys(CRACKS).filter((id) => !byId.has(id))).toEqual([]);
  });
  it('uma memória por rei', () => {
    expect(MEMORIES.length).toBe(AREAS.length);
  });
});

describe('editor nas fases reais', () => {
  const editable = defs.filter((d) => !d.dungeon);
  it('ida e volta sem perda em todas as fases', () => {
    const bad: string[] = [];
    for (const d of editable) {
      const back = model.writeElements(d, model.listElements(d));
      if (JSON.stringify(model.editableOf(back)) !== JSON.stringify(model.editableOf(d))) bad.push(d.id);
    }
    expect(bad).toEqual([]);
  });
  it('verificação sem erros nas fases originais', () => {
    const bad: string[] = [];
    for (const d of editable) {
      const { problems } = checkLevel(d, model.listElements(d));
      for (const p of problems) if (p.level === 'erro') bad.push(`${d.id}: ${p.msg}`);
    }
    expect(bad).toEqual([]);
  });
  it('nem avisos nas fases originais (plataforma fora de alcance, item no chão, inimigo no buraco)', () => {
    const warn: string[] = [];
    for (const d of editable) for (const p of checkLevel(d, model.listElements(d)).problems) if (p.level === 'aviso') warn.push(`${d.id}: ${p.msg}`);
    expect(warn).toEqual([]);
  });
  it('código SKS1 volta igual (amostra de fases)', async () => {
    for (const d of editable.filter((_, i) => i % 9 === 0)) {
      const ed = model.editableOf(d);
      const code = await encodeLevel(d.id, ed);
      const back = await decodeLevel(code);
      expect(back?.id).toBe(d.id);
      expect(JSON.stringify(back?.ed)).toBe(JSON.stringify(ed));
    }
  });
  it('código estragado não derruba', async () => {
    for (const c of ['', 'SKS1-', 'SKS1-!!!', 'SKS1-AAAA', 'abc', 'SKS1-' + 'x'.repeat(500)]) expect(await decodeLevel(c)).toBeNull();
  });
});

describe('ids únicos em tudo que o save guarda pelo id', () => {
  it('aprimoramentos, habilidades, variantes, ferreiro, áreas e mundos do final', async () => {
    const lists: Record<string, string[]> = {
      upgrades: (await import('../game/upgrades')).UPGRADES.map((u) => u.id),
      abilities: (await import('../game/abilities')).ABILITIES.map((a) => a.id),
      variants: VARIANTS.map((v) => v.id),
      smith: (await import('../game/dungeon')).SMITH.map((s) => s.id),
      areas: ALL_AREAS.map((a) => a.id),
      finale: (await import('../game/finale')).FINALE_WORLDS.map((w) => w.area),
    };
    for (const [k, ids] of Object.entries(lists)) expect(ids.filter((id, i) => ids.indexOf(id) !== i), k).toEqual([]);
  });
});
