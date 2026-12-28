import Phaser from 'phaser';
import { LEVELS, bldKeysForLevel, levelFor, type LevelDef } from './level';
import { loadBld, setWarmBld } from './bld';
import { charsIn, finishActions, finishBeasts, lazyKeysIn, lazyPlan, makeLazy, queueActions, queueBeasts, setWarmKeep } from './lazytex';
import { AREAS, PROLOGUE, levelUnlocked, type AreaDef } from './areas';
import { getPact, isDone } from './progress';
import { CHARS, type CharId } from './characters';

/**
 * Fase pronta no mapa: enquanto o mapa, o mundo ou a vila estão abertos, a fase que o jogador
 * provavelmente vai jogar em seguida é preparada em segundo plano. Primeiro baixa o que falta
 * (bichos, ataques, construções); depois gera as texturas dela (variações de cor, poses
 * agachadas, chefes, fundos), um pouco a cada quadro para não engasgar a tela. Ao entrar na
 * fase, quase tudo já existe e o GameScene só confere.
 */

/** Fundo gerado de cada tema (os outros usam o céu comum). Usado também pelo GameScene. */
const THEME_BG: Record<string, string> = { cave: 'cave_bg', volcano: 'volcano_bg', sky: 'sky_high', haunted: 'haunt_bg' };

/** Personagens e chaves extras que a fase `def` gera (a mesma conta do GameScene). */
export function levelArt(def: LevelDef): { ids: Set<string>; extra: string[] } {
  const extra = [...lazyKeysIn(def), THEME_BG[def.theme] ?? 'sky'];
  // Rei das Abelhas (voo, aliado do morcego): cada pose é uma folha; prontas antes da luta, sem engasgo.
  if (def.shmup && def.shmupBoss === 'king' && getPact() === 'bat') for (const k of ['idle', 'attack', 'aim', 'dive', 'dizzy', 'hurt']) extra.push(`king_bee_${k}`);
  return { ids: new Set(['skull', ...charsIn(def)]), extra };
}

/** Próxima fase da história: a primeira liberada e não vencida (na área dada, ou na ordem do jogo). */
export function nextStoryLevel(area?: AreaDef): number {
  for (const a of area ? [area] : [PROLOGUE, ...AREAS]) {
    for (let i = 0; i < a.levels.length; i++) {
      if (isDone(a.levels[i]) || !levelUnlocked(a, i)) continue;
      const idx = LEVELS.findIndex((l) => l.id === a.levels[i]);
      if (idx >= 0) return idx;
    }
  }
  return -1;
}

/**
 * Pesadas demais para gerar com a tela andando (cada uma é feita de uma vez só: no celular, até
 * 1,6 s parado). Ficam para a entrada da fase, como antes: criaturas de quadro grande (Minotauro,
 * Troll, Tartaruga: encolhidas/recoloridas do desenho inteiro) e o fundo do vulcão.
 */
const HEAVY_KEYS = new Set(['volcano_bg']);
function heavy(key: string): boolean {
  if (HEAVY_KEYS.has(key)) return true;
  const id = key.replace(/_(crouch_idle|idle|swim)$/, '');
  const d = CHARS[id as CharId];
  const base = d ? CHARS[(d.base ?? id) as CharId] : undefined;
  return (base?.frame ?? 0) >= 320;
}

let warmIdx = '';
let job = 0;
/** Tempo máximo por quadro gerando texturas (ms): o resto do quadro fica para a tela. */
const BUDGET = 6;

/**
 * Prepara a fase `index` (de LEVELS) em segundo plano nesta cena. Repetir a mesma fase não faz
 * nada. `all`: inclui as pesadas (telas de carregamento e de história, onde um tranco não aparece).
 */
export function warmLevel(sc: Phaser.Scene, index: number, all = false): void {
  const base = LEVELS[index];
  // A luta final muda de mundo a cada fase da batalha: não dá para adivinhar; fica como está.
  const tag = `${index}:${all}`;
  if (!base || base.finale || tag === warmIdx) return;
  warmIdx = tag;
  const my = ++job;
  const def = levelFor(base, true);
  const { ids, extra } = levelArt(def);
  const plan = lazyPlan(ids, extra);
  const keys = all ? plan.keys : plan.keys.filter((k) => !heavy(k));
  const bld = bldKeysForLevel(def);
  // As telas de navegação não descartam o que foi preparado (a fase que começar decide).
  setWarmKeep(plan.groups, plan.beasts);
  setWarmBld(bld);
  const generate = (): void => {
    if (my !== job) return;
    finishBeasts(ids);
    finishActions();
    let i = 0;
    // Uma vez por quadro (um temporizador do Phaser dispararia várias vezes seguidas para
    // "alcançar" o tempo depois de um quadro lento, e tudo cairia num quadro só).
    const step = (): void => {
      if (my !== job || i >= keys.length) return void sc.events.off('postupdate', step);
      const t0 = performance.now();
      // Pelo menos um grupo por quadro; mais se couber no orçamento.
      do makeLazy(keys[i++]);
      while (i < keys.length && performance.now() - t0 < BUDGET);
    };
    sc.events.on('postupdate', step);
  };
  queueBeasts(sc, ids);
  queueActions(sc);
  loadBld(sc, bld);
  if (sc.load.list.size > 0) {
    sc.load.once('complete', generate);
    sc.load.start();
  } else generate();
  // Saiu da tela antes de terminar: a próxima tela (ou a fase) continua de onde parou.
  sc.events.once('shutdown', () => {
    if (my === job) warmIdx = '';
  });
}
