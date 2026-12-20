/**
 * Fundo das fases como dados: nuvens e silhuetas de parallax (colinas, casas, árvores, velas de
 * navio, escoras da mina, teias). Cada fase tem um fundo padrão gerado aqui (sempre o mesmo para a
 * mesma fase); o editor pode mover, apagar e acrescentar peças e grava a lista em `def.backdrop`,
 * que o jogo desenha exatamente como está.
 *
 * Posição: `x` e `y` são do desenho na tela quando a câmera está no começo da fase; a peça anda
 * com a câmera na fração `f` (0 = parada no céu, 1 = junto com o chão). Base (`y`) é o pé da peça.
 */

export type BackdropKind = 'cloud' | 'hill' | 'house' | 'tree' | 'dead_tree' | 'sail' | 'brace' | 'web';

export interface BackdropItem {
  k: BackdropKind;
  x: number;
  y: number;
  /** Fração do parallax (0..1). */
  f: number;
  /** Escala (ou largura, nas colinas). */
  s?: number;
  /** Variante (desenho de nuvem, casa, altura da vela...). */
  v?: number;
}

/** Linha do horizonte do fundo: onde a água/terra distante começa. Silhuetas assentam aqui. */
export const HORIZON = 500;

export const BACKDROP_NAME: Record<BackdropKind, string> = {
  cloud: 'Nuvem', hill: 'Colina', house: 'Casa ao longe', tree: 'Árvore ao longe', dead_tree: 'Árvore morta ao longe', sail: 'Vela no horizonte', brace: 'Escora com lampião', web: 'Teia gigante',
};

/** Camadas de parallax de cada tipo (o editor oferece só estas). */
export const BACKDROP_LAYERS: Record<BackdropKind, number[]> = {
  cloud: [0.25], hill: [0.15], house: [0.3], tree: [0.2, 0.4], dead_tree: [0.3], sail: [0.12], brace: [0.5], web: [0.35],
};

interface BackdropDef {
  id: string;
  theme?: string;
  tiles?: string;
  undersea?: boolean;
  shmup?: unknown;
}

/** Gerador simples e determinístico (mesma fase = mesmo fundo). */
function rngOf(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  let a = h >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { between: (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1)), real: (lo: number, hi: number) => lo + next() * (hi - lo) };
}

/** Tem céu aberto (nuvens)? Cavernas, vulcão e casarão têm fundo próprio. */
export function hasSky(def: BackdropDef): boolean {
  return def.theme !== 'cave' && def.theme !== 'volcano' && def.theme !== 'haunted';
}

/**
 * Fundo padrão da fase. `width` é a largura da fase em px; `screenW` a largura da tela.
 */
export function defaultBackdrop(def: BackdropDef, width: number, screenW = 1280): BackdropItem[] {
  const out: BackdropItem[] = [];
  const span = (f: number) => screenW + (width - screenW) * f + 200;
  if (hasSky(def)) {
    const high = def.theme === 'sky';
    const rc = rngOf(`clouds-${def.id}`);
    const step = high ? [220, 320] : [330, 460];
    for (let x = -200, i = 0; x < span(0.25) + 400; x += rc.between(step[0], step[1]), i++) {
      out.push({ k: 'cloud', x, y: rc.between(high ? 30 : 70, high ? 330 : 190), f: 0.25, v: (i % 8) + 1, s: high ? Math.round(rc.real(0.6, 1.1) * 100) / 100 : 1 });
    }
  }
  const r = rngOf(`backdrop-${def.id}`);
  switch (def.tiles) {
    case 'tiles_prairie':
      for (let x = -200; x < span(0.15); x += r.between(220, 320)) out.push({ k: 'hill', x, y: HORIZON, f: 0.15, s: r.between(320, 520), v: r.between(150, 220) });
      for (let x = 120; x < span(0.3); x += r.between(420, 620)) out.push({ k: 'house', x, y: 452, f: 0.3, v: 1 + r.between(0, 2), s: 0.45 });
      break;
    case 'tiles_forest':
      for (const [f, sc] of [[0.2, 0.7], [0.4, 0.95]] as const) {
        for (let x = -100; x < span(f); x += r.between(70, 120)) out.push({ k: 'tree', x, y: HORIZON + 6, f, s: Math.round(sc * r.real(0.85, 1.15) * 100) / 100, v: r.between(0, 7) });
      }
      break;
    case 'tiles_swamp':
      for (let x = -100; x < span(0.3); x += r.between(160, 260)) out.push({ k: 'dead_tree', x, y: HORIZON + 6, f: 0.3, s: Math.round(r.real(0.5, 0.8) * 100) / 100 });
      break;
    case 'tiles_sand':
    case 'tiles_ship':
      for (let x = 160; x < span(0.12); x += r.between(380, 600)) out.push({ k: 'sail', x, y: HORIZON - 30, f: 0.12, v: r.between(50, 80) });
      break;
    case 'tiles_mine':
      for (let x = 60; x < span(0.5); x += 300) out.push({ k: 'brace', x, y: HORIZON, f: 0.5 });
      break;
    default:
      if (def.theme === 'cave' && def.tiles === 'tiles_cave' && !def.undersea) {
        for (let x = 100; x < span(0.35); x += r.between(380, 560)) out.push({ k: 'web', x, y: r.between(60, 140), f: 0.35, s: Math.round(r.real(1.6, 2.4) * 100) / 100 });
      }
  }
  return out;
}

/** O fundo que vale para a fase: o editado (se houver) ou o padrão. */
export function backdropOf(def: BackdropDef & { backdrop?: BackdropItem[] }, width: number, screenW = 1280): BackdropItem[] {
  return def.backdrop ?? defaultBackdrop(def, width, screenW);
}

/**
 * Onde a peça aparece no "mundo" (coordenada do chão da fase) quando a câmera a centraliza:
 * é assim que o editor mostra o fundo junto com o chão. Inverso: `screenXOf`.
 */
export function worldXOf(it: BackdropItem, screenW = 1280): number {
  return it.f > 0 ? (it.x - screenW / 2) / it.f + screenW / 2 : it.x;
}
export function screenXOf(worldX: number, f: number, screenW = 1280): number {
  return f > 0 ? (worldX - screenW / 2) * f + screenW / 2 : worldX;
}
