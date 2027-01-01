/**
 * Instrumentos da trilha além do duo do menu (ocarina e violão). Cada um é um arquivo em public/assets/sf,
 * gravado por scripts/musica/amostras.py, e só é baixado quando uma música o usa.
 */
type Kind =
  /** Sopro ou corda tocando sozinho: sustenta, vibra e liga as notas. */
  | 'solo'
  /** Naipe, coral, órgão: sustenta sem vibrar, entra e sai macio. */
  | 'naipe'
  /** Corda dedilhada, tecla, lâmina: ataque e queda natural. */
  | 'toque'
  /** Percussão: a nota escolhe a peça. */
  | 'bateria';

export interface Info {
  kind: Kind;
  /** Região boa (MIDI). Nota fora dela muda de oitava. */
  lo: number;
  hi: number;
  gain: number;
  pan: number;
  /** Quanto vai para a sala. */
  wet: number;
  /** Duas tomadas, uma de cada lado (guitarras de peso). */
  wide?: boolean;
}
const t = (kind: Kind, lo: number, hi: number, gain = 1, pan = 0, wet = 1, wide = false): Info => ({ kind, lo, hi, gain, pan, wet, wide });

export const INSTRUMENTS = {
  // Cordas e sopros
  violino: t('solo', 55, 86, 0.57, 0.12, 1.2), violoncelo: t('solo', 36, 69, 0.62, 0.1, 1.1), rabeca: t('solo', 55, 84, 0.58, 0.14, 0.8),
  trompete: t('solo', 54, 80, 0.44, 0.12, 1.2), trompa: t('solo', 41, 74, 0.49, 0.16, 1.4), oboe: t('solo', 58, 82, 0.63, 0.14, 1.2),
  fagote: t('solo', 34, 65, 0.57, -0.12, 1), clarinete: t('solo', 50, 82, 0.42, 0.12, 1.1), flauta: t('solo', 55, 84, 0.57, 0.14, 1.2),
  pifano: t('solo', 62, 84, 0.68, 0.12, 0.8), flauta_pa: t('solo', 53, 82, 0.61, 0.14, 1.3), shakuhachi: t('solo', 53, 80, 0.34, 0.12, 1.4),
  gaita: t('solo', 55, 82, 0.33, 0.12, 0.9), sanfona: t('solo', 43, 82, 0.47, 0.14, 0.7), gaita_fole: t('solo', 52, 79, 0.41, 0.1, 0.9),
  guitarra_solo: t('solo', 50, 84, 0.43, 0.08, 1.1),
  // Naipes e camas
  cordas: t('naipe', 36, 84, 0.5, 0, 1.3), coral: t('naipe', 43, 79, 0.62, 0, 1.6), metais: t('naipe', 36, 76, 0.68, 0, 1.2),
  orgao: t('naipe', 36, 79, 0.44, 0, 1.5), orgao_rock: t('naipe', 40, 79, 0.42, -0.2, 0.7), teclado_cama: t('naipe', 40, 79, 0.57, 0, 1.2),
  // Dedilhados, teclas e lâminas
  piano: t('toque', 28, 86, 0.55, -0.14, 0.9), piano_eletrico: t('toque', 36, 82, 0.62, -0.16, 0.8), harpa: t('toque', 36, 84, 0.64, -0.18, 1.2),
  pizzicato: t('toque', 36, 79, 0.55, -0.14, 1.1), vibrafone: t('toque', 50, 82, 0.57, -0.16, 1.1), marimba: t('toque', 40, 82, 0.54, -0.18, 0.9),
  salterio: t('toque', 48, 82, 0.59, -0.16, 1), viola_caipira: t('toque', 38, 79, 0.59, -0.18, 0.7), guitarra_limpa: t('toque', 38, 79, 0.54, -0.24, 0.9),
  guitarra_jazz: t('toque', 38, 79, 0.56, -0.2, 0.8), sitar: t('toque', 43, 79, 0.56, -0.1, 1), banjo: t('toque', 43, 79, 0.68, -0.22, 0.6),
  shamisen: t('toque', 43, 79, 0.63, -0.18, 0.9), koto: t('toque', 43, 79, 0.56, -0.18, 1.1), kalimba: t('toque', 48, 82, 1.19, -0.12, 1),
  tambor_aco: t('toque', 50, 82, 0.57, 0.1, 0.9),
  // Baixos
  baixo: t('toque', 26, 55, 0.51, 0, 0.15), baixo_palheta: t('toque', 26, 55, 0.55, 0, 0.1), baixo_acustico: t('toque', 26, 57, 0.36, 0, 0.3),
  // Peso
  guitarra_base: t('toque', 36, 54, 0.43, 0.62, 0.35, true), guitarra_abafada: t('toque', 36, 54, 0.39, 0.62, 0.2, true),
  // Percussão
  bateria: t('bateria', 0, 127, 0.62, 0, 0.35), bateria_leve: t('bateria', 0, 127, 0.9, 0, 0.5), percussao: t('bateria', 0, 127, 0.5, 0.06, 0.5),
  orquestra: t('bateria', 0, 127, 0.66, 0, 1.3),
} satisfies Record<string, Info>;

export type Timbre = keyof typeof INSTRUMENTS;
export const infoOf = (i: string): Info | undefined => (INSTRUMENTS as Record<string, Info>)[i];
export const isDrum = (i: string) => i === 'golpe' || infoOf(i)?.kind === 'bateria';
