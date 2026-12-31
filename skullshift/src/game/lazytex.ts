import Phaser from 'phaser';
import { CHARS, MINO_SCALE, TROLL_SCALE, type CharId } from './characters';
import { crouchOne } from './crouch';
import { BAT_KING_PALETTE, BAT_PRINCE_PALETTE, BEE_PRINCE_PALETTE, MINO_BOSS_PALETTE, SPIDER_QUEEN_PALETTE, recolorSheet, shrinkSheet, swimSheet } from './sheets';
import { FOLHAS_REI, folhaRei } from './flight/kingbee';
import { VARIANTS, variantTextures } from './variants';

/**
 * Texturas geradas sob demanda (otimização para celular).
 *
 * Antes, ao abrir, o jogo gerava TODAS as folhas derivadas: ~45 variações de cor, poses
 * agachadas de cada criatura, chefes recoloridos e o nado dos tubarões (~430 MB de imagem na
 * memória, a maior causa de travar/fechar no celular). Agora cada uma é feita na primeira vez
 * em que alguém pede a textura ou a animação (o TextureManager e o AnimationManager do Phaser
 * são "interceptados": `exists`/`get` de uma chave que falta e que sabemos gerar disparam a
 * geração na hora, a partir da folha original já carregada). Ao trocar de fase, o que a fase
 * nova não usa é liberado (`releaseLazy`).
 *
 * Minotauro e Troll são carregados como `*_raw_*` (desenho original): a versão encolhida (o
 * inimigo comum) e o Minotauro Rubro (chefe, do desenho grande) saem dela.
 */

type Group = { id: string; make: () => void; keys: string[]; anims: string[]; sticky?: boolean };

/**
 * Artes registradas pela BootScene para gerar sob demanda (fundos de cenário, reis, blocos de
 * chão): chave → grupo. `sticky`: comum demais para liberar na troca de fase.
 */
const REG = new Map<string, Group>();
export function registerLazy(id: string, keys: string[], anims: string[], make: () => void, sticky = false): void {
  const g: Group = { id: `reg:${id}`, keys, anims, make, sticky };
  for (const k of [...keys, ...anims]) REG.set(k, g);
}

/** Chaves registradas citadas num objeto (ex.: `tiles: 'tiles_sand'` na fase). */
export function lazyKeysIn(obj: unknown): string[] {
  const txt = JSON.stringify(obj) ?? '';
  return [...REG.keys()].filter((k) => txt.includes(`"${k}"`));
}

const SHRINK: Partial<Record<CharId, { k: number; parts: string[] }>> = {
  minotaur: { k: MINO_SCALE, parts: ['idle', 'run', 'attack', 'guard'] },
  troll: { k: TROLL_SCALE, parts: ['idle', 'run', 'attack', 'dead'] },
};
export const RAW_CHARS = Object.keys(SHRINK) as CharId[];

/** Chefes recoloridos: [textura base, paleta, quadro, animações (parte, quadros, fps, repete)]. */
const BOSSES: Record<string, { from: string; pal: Record<number, number>; frame: number; anims: Array<[string, number, number, number]> }> = {
  boss_mino: { from: 'minotaur_raw', pal: MINO_BOSS_PALETTE, frame: 320, anims: [['idle', 16, 12, -1], ['run', 8, 12, -1], ['attack', 12, 14, 0]] },
  boss_spider: { from: 'spider', pal: SPIDER_QUEEN_PALETTE, frame: 192, anims: [['idle', 8, 10, -1], ['run', 5, 14, -1], ['attack', 8, 16, 0]] },
  prince_bat: { from: 'bat', pal: BAT_PRINCE_PALETTE, frame: 192, anims: [] },
  king_bat: { from: 'bat', pal: BAT_KING_PALETTE, frame: 192, anims: [] },
  prince_bee: { from: 'bee', pal: BEE_PRINCE_PALETTE, frame: 192, anims: [] },
};
for (const [name, b] of Object.entries(BOSSES)) {
  if (b.anims.length) continue;
  const base = CHARS[b.from as CharId];
  b.anims = [['idle', base.idle.n, base.idle.fps, -1], ['attack', base.attack.n, base.attack.fps, 0]];
  void name;
}

let scene: Phaser.Scene | null = null;
let origTexExists: (k: string) => boolean = () => false;
let origAnimExists: (k: string) => boolean = () => false;
/** Grupos sendo gerados agora (não dispara de novo para as próprias chaves). */
const busy = new Set<string>();
/** Grupos já gerados (para liberar na troca de fase). */
const made = new Map<string, Group>();

function anim(key: string, tex: string, n: number, fps: number, repeat: number): void {
  if (!scene || origAnimExists(key) || !origTexExists(tex)) return;
  scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(tex, { start: 0, end: n - 1 }), frameRate: fps, repeat });
}

const isBase = (id: string): id is CharId => !!CHARS[id as CharId] && !CHARS[id as CharId].base;

/** Descobre de qual grupo é uma chave de textura/animação (ou null se não é gerada aqui). */
function groupOf(key: string): Group | null {
  const reg = REG.get(key);
  if (reg) return reg;
  let m: RegExpMatchArray | null;
  // Poses agachadas: textura `${id}_c_${parte}`, animação `${id}_crouch_${parte}`.
  if ((m = key.match(/^(.+?)_(?:c|crouch)_(idle|run|attack)$/)) && isBase(m[1]) && m[1] !== 'spider') {
    const id = m[1];
    const parts = ['idle', 'run', 'attack'];
    return { id: `crouch:${id}`, keys: parts.map((p) => `${id}_c_${p}`), anims: parts.map((p) => `${id}_crouch_${p}`), make: () => crouchOne(scene!, id) };
  }
  // Nado dos tubarões (e das variantes deles).
  if ((m = key.match(/^(shark\w*?)_(swim|swim_attack)$/)) && CHARS[m[1] as CharId]) {
    const id = m[1] as CharId;
    return {
      id: `swim:${id}`,
      keys: [`${id}_swim`, `${id}_swim_attack`],
      anims: [`${id}_swim`, `${id}_swim_attack`],
      make: () => {
        const d = CHARS[id];
        if (!scene!.textures.exists(`${id}_run`) || !scene!.textures.exists(`${id}_attack`)) return;
        const pivot: [number, number] = [d.frame / 2 - 11, d.feetY - 34];
        swimSheet(scene!, `${id}_run`, `${id}_swim`, d.frame, pivot, 9);
        swimSheet(scene!, `${id}_attack`, `${id}_swim_attack`, d.frame, pivot, 2);
        anim(`${id}_swim`, `${id}_swim`, d.run.n, 11, -1);
        anim(`${id}_swim_attack`, `${id}_swim_attack`, d.attack.n, d.attack.fps, 0);
      },
    };
  }
  // Rei das Abelhas: desenho próprio. Cada folha é um grupo (o mapa só gera a "parado"; as de
  // luta só nascem quando alguém toca a animação), liberado na troca de fase como os outros.
  if ((m = key.match(/^king_bee_([a-z]+)$/)) && FOLHAS_REI[m[1]]) {
    const parte = m[1];
    const f = FOLHAS_REI[parte];
    return {
      id: `boss:${key}`,
      keys: [key],
      anims: [key],
      make: () => {
        folhaRei(scene!, parte);
        anim(key, key, f.n, f.fps, f.repete);
      },
    };
  }
  // Chefes recoloridos (Minotauro Rubro, Aranha-Rainha, príncipes e Rei dos Morcegos).
  if ((m = key.match(/^(boss_mino|boss_spider|prince_bat|king_bat|prince_bee)_(idle|run|attack)$/))) {
    const name = m[1];
    const b = BOSSES[name];
    const parts = ['idle', 'run', 'attack'];
    return {
      id: `boss:${name}`,
      keys: parts.map((p) => `${name}_${p}`),
      anims: b.anims.map(([p]) => `${name}_${p}`),
      make: () => {
        for (const p of parts) {
          if (!origTexExists(`${b.from}_${p}`)) continue;
          recolorSheet(scene!, `${b.from}_${p}`, `${name}_${p}`, b.frame, b.frame, b.pal);
        }
        for (const [p, n, fps, rep] of b.anims) anim(`${name}_${p}`, `${name}_${p}`, n, fps, rep);
        dropRaw();
      },
    };
  }
  // Minotauro e Troll comuns: encolhidos a partir do desenho original.
  if ((m = key.match(/^(minotaur|troll)_(idle|run|attack|guard|dead)$/))) {
    const id = m[1] as CharId;
    const sh = SHRINK[id]!;
    const d = CHARS[id];
    // Minotauro: parado/correndo (usados no menu) separados de ataque/defesa (só nas fases), que
    // podem ser liberados (o desenho original fica). O Troll gera tudo de uma vez (o original some).
    const act = id === 'minotaur' && (m[2] === 'attack' || m[2] === 'guard');
    const parts = id === 'minotaur' ? sh.parts.filter((p) => (p === 'attack' || p === 'guard') === act) : sh.parts;
    return {
      id: act ? `minoact:${id}` : `shrink:${id}`,
      keys: parts.map((p) => `${id}_${p}`),
      anims: parts.map((p) => `${id}_${p}`),
      make: () => {
        for (const p of parts) {
          const raw = `${id}_raw_${p}`;
          if (!origTexExists(raw)) continue;
          recolorSheet(scene!, raw, `${id}_${p}`, d.frame, d.frame, {});
          shrinkSheet(scene!, `${id}_${p}`, d.frame, d.frame, sh.k, d.feetY);
          const a = (d as unknown as Record<string, { n: number; fps: number }>)[p];
          const once = p === 'attack' || p === 'dead' || (p === 'guard' && d.guardHold);
          if (a) anim(`${id}_${p}`, `${id}_${p}`, a.n, a.fps, once ? 0 : -1);
        }
        dropRaw();
      },
    };
  }
  // Variações de cor dos inimigos.
  if ((m = key.match(/^(.+)_(idle|run|attack|guard|dead|hit)$/))) {
    const v = VARIANTS.find((x) => x.id === m![1]);
    if (v) {
      const parts = ['idle', 'run', 'attack', 'guard', 'dead', 'hit'];
      return { id: `variant:${v.id}`, keys: parts.map((p) => `${v.id}_${p}`), anims: parts.map((p) => `${v.id}_${p}`), make: () => variantTextures(scene!, v) };
    }
  }
  return null;
}

/**
 * O desenho original do Troll some quando o encolhido existe. O do Minotauro fica: o Minotauro
 * Rubro (chefe) é gerado dele de novo sempre que a fase do chefe volta.
 */
function dropRaw(): void {
  const tm = scene!.textures;
  if (made.has('shrink:troll') || busy.has('shrink:troll')) for (const p of SHRINK.troll!.parts) if (origTexExists(`troll_raw_${p}`)) tm.remove(`troll_raw_${p}`);
}

/** Gera o grupo da chave, se for uma das que sabemos fazer. Devolve se gerou algo. */
/** Chaves que não são geradas aqui (para não testar as expressões de novo a cada consulta). */
const never = new Set<string>();

function lazyMake(key: string): boolean {
  if (!scene || typeof key !== 'string' || never.has(key)) return false;
  const g = groupOf(key);
  if (!g) {
    never.add(key);
    return false;
  }
  if (busy.has(g.id) || made.has(g.id)) return false;
  busy.add(g.id);
  try {
    g.make();
  } catch (e) {
    console.warn('[lazytex]', key, e);
  } finally {
    busy.delete(g.id);
  }
  // Só conta como feito se gerou algo (a folha base pode ainda não ter sido baixada).
  if (g.keys.some((k) => origTexExists(k)) || g.anims.some((k) => origAnimExists(k))) made.set(g.id, g);
  return true;
}

/** Liga a geração sob demanda (uma vez, ao terminar o carregamento). */
export function installLazy(s: Phaser.Scene): void {
  if (scene) return;
  scene = s;
  const tm = s.textures as Phaser.Textures.TextureManager & Record<string, unknown>;
  const am = s.anims as Phaser.Animations.AnimationManager & Record<string, unknown>;
  const tExists = tm.exists.bind(tm);
  const tGet = tm.get.bind(tm);
  const tFrame = tm.getFrame.bind(tm);
  const aExists = am.exists.bind(am);
  const aGet = am.get.bind(am);
  origTexExists = tExists;
  origAnimExists = aExists;
  tm.exists = (k: string) => tExists(k) || (lazyMake(k) && tExists(k));
  tm.get = ((k: string | Phaser.Textures.Texture) => {
    if (typeof k === 'string' && !tExists(k)) lazyMake(k);
    return tGet(k as string);
  }) as typeof tm.get;
  tm.getFrame = ((k: string, f?: string | number) => {
    if (typeof k === 'string' && !tExists(k)) lazyMake(k);
    return tFrame(k, f);
  }) as typeof tm.getFrame;
  am.exists = (k: string) => aExists(k) || (lazyMake(k) && aExists(k));
  am.get = ((k: string) => {
    if (!aExists(k)) lazyMake(k);
    return aGet(k);
  }) as typeof am.get;
}

/**
 * Bichos que só aparecem como inimigos em algumas fases (Enemy Pack): não são baixados ao abrir.
 * Cada fase baixa os que cita (`queueBeasts` no preload) e cria as animações (`finishBeasts`).
 */
export const BEASTS: CharId[] = ['bear', 'bombfish', 'pshark', 'panda', 'snake', 'thief', 'troll', 'turtle', 'gnome', 'pig', 'pigrider'];
const PARTS = ['idle', 'run', 'attack', 'guard', 'dead', 'hit'] as const;

function beastParts(id: CharId): string[] {
  const d = CHARS[id] as unknown as Record<string, unknown>;
  return PARTS.filter((p) => p === 'idle' || p === 'run' || p === 'attack' || !!d[p]);
}
const beastKey = (id: CharId, p: string) => (RAW_CHARS.includes(id) ? `${id}_raw_${p}` : `${id}_${p}`);

/** Bichos (base) que uma lista de ids usa (variantes contam pelo bicho base). */
export function beastsOf(ids: Iterable<string>): CharId[] {
  const out = new Set<CharId>();
  for (const id of ids) {
    const d = CHARS[id as CharId];
    const base = (d?.base ?? id) as CharId;
    if (BEASTS.includes(base)) out.add(base);
  }
  return [...out];
}

/** No preload da cena: põe na fila as folhas dos bichos que ainda não foram baixadas. */
export function queueBeasts(sc: Phaser.Scene, ids: Iterable<string>): void {
  for (const id of beastsOf(ids)) {
    // Troll já encolhido (de uma fase anterior): não precisa do desenho original de novo.
    if (RAW_CHARS.includes(id) && made.has(`shrink:${id}`)) continue;
    const d = CHARS[id];
    const fs = { frameWidth: d.frame, frameHeight: d.frame };
    for (const p of beastParts(id)) {
      const key = beastKey(id, p);
      if (!origTexExists(key) && !sc.textures.exists(key)) sc.load.spritesheet(key, `assets/chars/${id}_${p}.png`, fs);
    }
  }
}

/** Depois de baixar: as animações dos bichos (Troll: sai do encolhido, sob demanda). */
export function finishBeasts(ids: Iterable<string>): void {
  for (const id of beastsOf(ids)) {
    if (RAW_CHARS.includes(id)) continue;
    const d = CHARS[id] as unknown as Record<string, { n: number; fps: number }> & { guardHold?: boolean };
    for (const p of beastParts(id)) {
      const once = p === 'attack' || p === 'dead' || p === 'hit' || (p === 'guard' && d.guardHold);
      anim(`${id}_${p}`, `${id}_${p}`, d[p].n, d[p].fps, once ? 0 : -1);
    }
  }
}

/** Solta as folhas dos bichos que a fase nova não usa (são baixados de novo se voltarem). */
function releaseBeasts(keep: CharId[]): void {
  for (const id of BEASTS) {
    if (keep.includes(id)) continue;
    for (const p of beastParts(id)) {
      for (const k of [`${id}_${p}`, `${id}_raw_${p}`]) {
        if (origAnimExists(k)) scene!.anims.remove(k);
        if (origTexExists(k)) scene!.textures.remove(k);
      }
    }
    for (const g of [`crouch:${id}`, `shrink:${id}`]) {
      const m = made.get(g);
      if (!m) continue;
      for (const a of m.anims) if (origAnimExists(a)) scene!.anims.remove(a);
      for (const k of m.keys) if (origTexExists(k)) scene!.textures.remove(k);
      made.delete(g);
    }
  }
}

/** Ids de personagens citados num objeto (fase, lista de inimigos...): procura as chaves de CHARS. */
export function charsIn(obj: unknown): Set<string> {
  const out = new Set<string>();
  const txt = JSON.stringify(obj) ?? '';
  for (const m of txt.matchAll(/"([a-z][a-z0-9_]*)"/g)) if (CHARS[m[1] as CharId]) out.add(m[1]);
  return out;
}

/**
 * Troca de fase: libera as folhas geradas que a fase nova não cita (variações, poses agachadas,
 * nado, chefes) e já gera as que ela vai usar (para não engasgar no meio da fase).
 */
export function prepareLazy(idsIn: Iterable<string>, extraKeys: string[] = []): void {
  if (!scene) return;
  const plan = lazyPlan(idsIn, extraKeys);
  // A fase começou: o que foi preparado no mapa para outra fase deixa de ser protegido.
  warmKeep.groups = new Set();
  warmKeep.beasts = [];
  releaseLazy(plan.groups);
  releaseBeasts(plan.beasts);
  for (const k of plan.keys) lazyMake(k);
}

/** O que uma fase com estes personagens (e chaves extras: fundos, reis...) vai gerar. */
export function lazyPlan(idsIn: Iterable<string>, extraKeys: string[] = []): { keys: string[]; groups: Set<string>; beasts: CharId[] } {
  const ids = [...idsIn];
  const keys: string[] = [...extraKeys];
  for (const id of ids) {
    const d = CHARS[id as CharId];
    if (!d) continue;
    keys.push(`${id}_idle`);
    if (!d.base) keys.push(`${id}_crouch_idle`);
    if (id.startsWith('shark')) keys.push(`${id}_swim`);
  }
  const groups = new Set(keys.map((k) => groupOf(k)?.id).filter((g): g is string => !!g));
  return { keys, groups, beasts: beastsOf(ids) };
}

/**
 * Fase preparada em segundo plano numa tela de navegação (src/game/warm.ts): as outras telas
 * de navegação não a descartam; a fase que começar decide o que fica.
 */
const warmKeep: { groups: Set<string>; beasts: CharId[] } = { groups: new Set(), beasts: [] };
export function setWarmKeep(groups: Set<string>, beasts: CharId[]): void {
  warmKeep.groups = new Set(groups);
  warmKeep.beasts = [...beasts];
}

/** Gera agora o grupo de uma chave (se ainda não existe). Devolve se havia o que gerar. */
export function makeLazy(key: string): boolean {
  return lazyMake(key);
}

/** Remove texturas e animações geradas que não estão em `keep` (a próxima chamada gera de novo). */
export function releaseLazy(keep: Set<string> = warmKeep.groups): void {
  if (!scene) return;
  for (const [id, g] of [...made]) {
    if (keep.has(id) || id.startsWith('shrink:') || g.sticky) continue;
    for (const a of g.anims) if (origAnimExists(a)) scene.anims.remove(a);
    for (const k of g.keys) if (origTexExists(k)) scene.textures.remove(k);
    made.delete(id);
  }
}

/**
 * Folhas de ação (ataque, defesa, queda, golpe sofrido) das criaturas principais. O menu só usa
 * "parado" e "correndo", então elas não vêm no carregamento inicial: o menu as baixa em segundo
 * plano depois de aparecer, e a fase confere no próprio preload (caso o jogador saia logo do menu).
 * Ficam de fora: caveira e aldeão (usados no menu e nas memórias), os bichos do Enemy Pack
 * (já são por fase) e Minotauro/Troll (o encolhido sai do desenho inteiro).
 */
const ACT_KEEP: string[] = ['skull', 'villager'];
export const deferActions = (id: CharId): boolean => !ACT_KEEP.includes(id) && !BEASTS.includes(id) && !RAW_CHARS.includes(id) && !CHARS[id].base;

function actionFiles(): Array<{ key: string; frame: number }> {
  const out: Array<{ key: string; frame: number }> = [];
  for (const id of Object.keys(CHARS) as CharId[]) {
    if (!deferActions(id)) continue;
    const d = CHARS[id];
    if (d.attackSheets) for (const p of d.attackSheets) out.push({ key: p.key, frame: d.frame });
    else out.push({ key: `${id}_attack`, frame: d.frame });
    for (const part of ['guard', 'dead', 'hit'] as const) if (d[part]) out.push({ key: `${id}_${part}`, frame: d.frame });
  }
  return out;
}

/** Põe na fila do loader da cena as folhas de ação que ainda faltam; diz se havia alguma. */
export function queueActions(sc: Phaser.Scene): boolean {
  const exists = scene ? origTexExists : (k: string) => sc.textures.exists(k);
  let any = false;
  for (const f of actionFiles()) {
    if (exists(f.key)) continue;
    sc.load.spritesheet(f.key, `assets/chars/${f.key}.png`, { frameWidth: f.frame, frameHeight: f.frame });
    any = true;
  }
  return any;
}

/** Depois de baixadas: cria as animações que faltam. Se criou alguma, descarta o que foi gerado
 *  antes delas (variações etc. feitas só com parado/correndo), para gerar de novo completo. */
export function finishActions(): void {
  if (!scene) return;
  let created = false;
  for (const id of Object.keys(CHARS) as CharId[]) {
    if (!deferActions(id)) continue;
    const d = CHARS[id];
    if (d.attackSheets) {
      if (!origAnimExists(`${id}_attack`) && d.attackSheets.every((p) => origTexExists(p.key))) {
        scene.anims.create({ key: `${id}_attack`, frames: d.attackSheets.flatMap((p) => scene!.anims.generateFrameNumbers(p.key, { start: 0, end: p.n - 1 })), frameRate: d.attack.fps, repeat: 0 });
        created = true;
      }
    } else if (!origAnimExists(`${id}_attack`) && origTexExists(`${id}_attack`)) {
      anim(`${id}_attack`, `${id}_attack`, d.attack.n, d.attack.fps, 0);
      created = true;
    }
    const parts: Array<['guard' | 'dead' | 'hit', number]> = [['guard', d.guardHold ? 0 : -1], ['dead', 0], ['hit', 0]];
    for (const [p, rep] of parts) {
      const a = d[p];
      if (!a || origAnimExists(`${id}_${p}`) || !origTexExists(`${id}_${p}`)) continue;
      anim(`${id}_${p}`, `${id}_${p}`, a.n, a.fps, rep);
      created = true;
    }
  }
  // Só o que foi gerado a partir das folhas dos personagens precisa ser refeito; os grupos
  // registrados (chão, fundos...) não dependem delas e podem estar na tela (ex.: o mapa da área).
  if (created) releaseLazy(new Set([...warmKeep.groups, ...[...made.keys()].filter((id) => id.startsWith('reg:'))]));
}

/**
 * Volta às telas de navegação (menu, mundo, mapa, vila): descarta o que foi gerado ou baixado só
 * para as fases (variações, poses agachadas, chefes, fundos de caverna/céu, bichos, ataque do
 * Minotauro). A fase seguinte gera/baixa de novo o que precisar.
 */
export function releaseLevelArt(): void {
  if (!scene) return;
  releaseLazy(warmKeep.groups);
  releaseBeasts(warmKeep.beasts);
  releaseFlight();
}

/** Montaria, cavaleiro, tropa sem sombra e cenário do voo, mais Pico e Bolota do coop: feitos ao entrar, saem ao voltar. */
function releaseFlight(): void {
  if (!scene) return;
  for (const k of scene.textures.getTextureKeys()) {
    if (!/^(mount_|rider_|fly_|pico_|bolota_)|_ceu$/.test(k)) continue;
    if (scene.anims.exists(k)) scene.anims.remove(k);
    scene.textures.remove(k);
  }
  for (const k of ['imp_attack_ceu']) if (scene.anims.exists(k)) scene.anims.remove(k);
}
