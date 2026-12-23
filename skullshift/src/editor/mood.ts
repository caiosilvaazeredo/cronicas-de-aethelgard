/**
 * Música e luz por fase (item 8 da Oficina). Campos opcionais em `Editable.props` (viajam no
 * código SKS1 via `PROP_KEYS`): `music` = trilha de uma área do jogo; `light` = filtro de luz.
 * Sem eles, a fase toca a trilha de sempre e fica de dia (como antes).
 *
 * Módulo puro, sem imports: usado pelo saneamento, pelo editor (seletor e prévia) e pelo jogo.
 * Os nomes das trilhas são os nomes das áreas (já traduzidos); passam por `tr` em quem mostra.
 */

/** Trilhas que a fase pode escolher (ids = `Track` de `game/music.ts`, todas de área). */
export const MAKER_MUSIC: ReadonlyArray<{ id: string; text: string }> = [
  { id: 'mare', text: 'Ilhas da Maré' },
  { id: 'pradaria', text: 'Pradaria dos Ossos' },
  { id: 'lagoa', text: 'Lagoa dos Lagartos' },
  { id: 'teias', text: 'Caverna das Teias' },
  { id: 'forja', text: 'Forja Vulcânica' },
  { id: 'bosque', text: 'Bosque dos Gnomos' },
  { id: 'minas', text: 'Minas dos Goblins' },
  { id: 'ceu', text: 'Céu de Brasa' },
  { id: 'reino', text: 'Reino das Asas' },
  { id: 'centro', text: 'Santuário do Xamã' },
];
const MUSIC_IDS = new Set(MAKER_MUSIC.map((m) => m.id));

export type LightKind = 'day' | 'dusk' | 'night';

/**
 * Filtro de luz: um véu de cor por cima do cenário (abaixo do HUD). `day` = sem véu.
 * `stars`: estrelas piscando no céu (como o voo noturno). Editor e jogo usam os mesmos valores.
 */
export const LIGHTS: Record<LightKind, { text: string; color?: number; alpha?: number; stars?: boolean }> = {
  day: { text: 'Dia' },
  dusk: { text: 'Entardecer', color: 0xff7a3a, alpha: 0.2 },
  night: { text: 'Noite', color: 0x0b1030, alpha: 0.5, stars: true },
};
export const LIGHT_KINDS = Object.keys(LIGHTS) as LightKind[];

/** Trilha limpa (id conhecido) ou undefined. */
export function saneMusic(v: unknown): string | undefined {
  return typeof v === 'string' && MUSIC_IDS.has(v) ? v : undefined;
}

/** Luz limpa ou undefined. `day` também vira undefined (é o padrão: o código não cresce). */
export function saneLight(v: unknown): LightKind | undefined {
  return v === 'dusk' || v === 'night' ? v : undefined;
}

/** O que o jogo usa de uma fase qualquer (já aplicada em `LEVELS`): trilha escolhida e luz. */
export function levelMood(def: Record<string, unknown>): { music?: string; light: LightKind } {
  const music = saneMusic(def.music);
  return { ...(music ? { music } : {}), light: saneLight(def.light) ?? 'day' };
}
