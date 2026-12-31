import { lang, tr } from '../i18n';
import type { DeviceId } from './controls';
import { KEY_LAYOUTS } from './controls';
import { settings } from './settings';
import { PAD_NAME, keyName, merged } from './remap';
import { inputMode } from '../ui/hotkey';

/**
 * Placas, falas e textos de abertura citam as ações pelo nome ("segure PULAR para voar"). Com
 * um controle definido (o do jogador 1 no modo história), o nome vira o botão daquele controle:
 * [ESPAÇO] no teclado, [A] no controle, [PULA] na tela de toque, [TOQUE] nos gestos. Funciona no
 * texto já traduzido: para cada idioma, as palavras que as traduções usam para cada ação.
 * Em japonês e chinês, CORRER só conta entre aspas: sem elas é palavra comum das falas.
 */
type Act = 'jump' | 'attack' | 'guard' | 'pick' | 'run';
const ACTS: Act[] = ['jump', 'attack', 'guard', 'pick', 'run'];
/** Ações com tecla própria que os avisos citam (a reserva/passe não tem palavra nas placas). */
export type KeyedAct = Exclude<Act, 'run'> | 'reserve';

const WORDS: Record<string, Record<Act, string[]>> = {
  'pt-BR': { jump: ['PULAR'], attack: ['ATACAR'], guard: ['DEFESA', 'DEFENDER'], pick: ['PEGAR'], run: ['CORRER'] },
  'pt-PT': { jump: ['SALTAR', 'PULAR'], attack: ['ATACAR'], guard: ['DEFESA', 'DEFENDER'], pick: ['APANHAR', 'PEGAR'], run: ['CORRER'] },
  en: { jump: ['JUMP'], attack: ['ATTACK'], guard: ['GUARD'], pick: ['GRAB'], run: ['RUN'] },
  es: { jump: ['SALTAR'], attack: ['ATACAR'], guard: ['DEFENSA', 'DEFENDER'], pick: ['AGARRAR'], run: ['CORRER'] },
  fr: { jump: ['SAUTER'], attack: ['ATTAQUER'], guard: ['GARDE'], pick: ['PRENDRE'], run: ['COURIR'] },
  de: { jump: ['SPRINGEN'], attack: ['ANGRIFF'], guard: ['DECKUNG'], pick: ['NEHMEN'], run: ['LAUFEN'] },
  it: { jump: ['SALTA'], attack: ['ATTACCA'], guard: ['DIFESA', 'DIFENDI'], pick: ['PRENDI'], run: ['CORRI', 'CORRERE'] },
  ja: { jump: ['「ジャンプ」', 'ジャンプ'], attack: ['「こうげき」', '「攻撃」', 'こうげき'], guard: ['「ガード」', 'ガード'], pick: ['「ひろう」', 'ひろう'], run: ['「ダッシュ」'] },
  'zh-CN': { jump: ['“跳跃”', '跳跃'], attack: ['“攻击”', '攻击'], guard: ['“防御”', '防御'], pick: ['“拾取”', '拾取'], run: ['“奔跑”'] },
  ru: { jump: ['ПРЫЖОК'], attack: ['АТАКА', 'АТАКУ'], guard: ['ЗАЩИТА', 'ЗАЩИТУ'], pick: ['ВЗЯТЬ'], run: ['БЕГ', 'БЕЖАТЬ'] },
  pl: { jump: ['SKOK'], attack: ['ATAK'], guard: ['GARDA', 'GARDĘ'], pick: ['WEŹ'], run: ['BIEG', 'BIEGNIJ'] },
  tr: { jump: ['ZIPLA'], attack: ['SALDIR'], guard: ['SAVUNMA', 'SAVUN'], pick: ['AL'], run: ['KOŞ'] },
};

/** Botão de cada ação por controle (a tela de toque usa o texto dos próprios botões). */
const KEYS: Partial<Record<DeviceId, Record<KeyedAct, string>>> = {
  'kb-full': { jump: 'ESPAÇO', attack: 'F', guard: 'Q', pick: 'E', reserve: 'R' },
  'kb-left': { jump: 'ESPAÇO', attack: 'F', guard: 'Q', pick: 'E', reserve: 'R' },
  'kb-right': { jump: '▲', attack: 'ENTER', guard: 'SHIFT', pick: '.', reserve: ',' },
  pad0: { jump: 'A', attack: 'X', guard: 'B', pick: 'Y', reserve: 'SELECT' },
  pad1: { jump: 'A', attack: 'X', guard: 'B', pick: 'Y', reserve: 'SELECT' },
  touch: { jump: 'PULA', attack: 'ATQ', guard: 'DEF', pick: 'PEGA', reserve: 'PASSA' },
};

/**
 * Nome (já traduzido) da tecla/botão de uma ação num controle, com a troca de botões do jogador
 * (Configurações → Trocar botões). '' para quem não tem botão (gestos, CPU).
 */
export function actionKey(device: DeviceId | undefined, act: KeyedAct): string {
  const keys = device ? KEYS[device] : undefined;
  if (!keys) return '';
  const pad = device === 'pad0' || device === 'pad1';
  const custom = (pad ? settings().pad : settings().keys?.[device!]) as Partial<Record<KeyedAct, number[]>> | undefined;
  const c = custom?.[act]?.[0];
  return tr(c === undefined ? keys[act] : pad ? (PAD_NAME[c] ?? `#${c}`) : solidArrow(keyName(c)));
}

/** As setas finas ←↑→↓ não existem na fonte do jogo: nas telas entram as cheias. */
export const solidArrow = (s: string): string => s.replace(/[←↑→↓]/g, (a) => '◀▲▶▼'['←↑→↓'.indexOf(a)]);

/** Gestos: o movimento no lugar do botão. A mão no toque, o mouse fora dele. */
function gestureWord(act: Act): string {
  const touch = inputMode() === 'touch';
  switch (act) {
    case 'jump': return tr('DESLIZE ▲');
    case 'attack': return tr(touch ? 'TOQUE' : 'CLIQUE');
    case 'guard': return tr(touch ? '2º DEDO' : 'BOTÃO DIREITO');
    case 'pick': return tr('SEGURE PARADO');
    case 'run': return tr('ARRASTE LONGE');
  }
}

/**
 * Como se corre neste aparelho com os ajustes de agora: a tecla própria, 2× na direção (o caminho é
 * sempre para a direita) ou arrastar longe. '' quando não há jeito: o toque duplo está desligado.
 */
export function runKey(device: DeviceId): string {
  if (device === 'gesture') return gestureWord('run');
  const base = KEY_LAYOUTS[device];
  const keys = base && merged(base, settings().keys?.[device]);
  if (keys?.sprint?.length) return tr(solidArrow(keyName(keys.sprint[0])));
  if (device === 'cpu' || !settings().doubleTapSprint) return '';
  return `2× ${keys?.right?.length ? tr(solidArrow(keyName(keys.right[0]))) : '▶'}`;
}

let active: DeviceId | undefined;

/** Controle que os textos devem citar (undefined: deixa o nome da ação, como no versus). */
export function setButtonDevice(d: DeviceId | undefined): void {
  active = d;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Troca o nome de cada ação pelo botão do controle em uso. Recebe e devolve texto já traduzido. */
export function buttonize(text: string): string {
  const device = active;
  if (!device || device === 'cpu') return text;
  const words = WORDS[lang()] ?? WORDS['pt-BR'];
  const cjk = lang() === 'ja' || lang() === 'zh-CN';
  const label = {} as Record<Act, string>;
  const actOf = new Map<string, Act>();
  for (const a of ACTS) {
    // Trocado pelo jogador: o nome da tecla/botão novo.
    label[a] = `[${device === 'gesture' ? gestureWord(a) : a === 'run' ? runKey(device) : actionKey(device, a)}]`;
    for (const w of words[a]) actOf.set(w, a);
  }
  // Uma passada só, palavra mais longa primeiro: o nome do botão que entrou não é trocado de novo
  // (na tela de toque em japonês, "「ガード」" virava "[ガード]" e depois "[[ガード]]").
  const alts = [...actOf.keys()].sort((x, y) => y.length - x.length).map(esc).join('|');
  // Letras coladas antes/depois: é outra palavra ("ATACARAM"); em japonês/chinês não há espaços.
  const re = cjk ? new RegExp(alts, 'g') : new RegExp(`(?<![\\p{L}])(?:${alts})(?![\\p{L}])`, 'gu');
  return text.replace(re, (m) => {
    const a = actOf.get(m)!;
    // Correr está desligado nos ajustes: a palavra fica, com o lugar onde se liga.
    return a === 'run' && label.run === '[]' ? `${m} (${tr('ligue em CONFIGURAÇÕES')})` : label[a];
  });
}

/** Traduz e troca as ações pelos botões (para textos criados com noTr). */
export const say = (text: string): string => buttonize(tr(text));
