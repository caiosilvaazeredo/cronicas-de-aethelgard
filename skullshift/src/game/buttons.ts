import { lang, tr } from '../i18n';
import type { DeviceId } from './controls';
import { settings } from './settings';
import { PAD_NAME, keyName } from './remap';

/**
 * Placas, falas e textos de abertura citam as ações pelo nome ("segure PULAR para voar"). Com
 * um controle definido (o do jogador 1 no modo história), o nome vira o botão daquele controle:
 * [ESPAÇO] no teclado, [A] no controle, [PULA] na tela de toque. Funciona no texto já traduzido:
 * para cada idioma, as palavras que as traduções usam para cada ação.
 */
type Act = 'jump' | 'attack' | 'guard' | 'pick';
const ACTS: Act[] = ['jump', 'attack', 'guard', 'pick'];
/** Ações com tecla própria que os avisos citam (a reserva/passe não tem palavra nas placas). */
export type KeyedAct = Act | 'reserve';

const WORDS: Record<string, Record<Act, string[]>> = {
  'pt-BR': { jump: ['PULAR'], attack: ['ATACAR'], guard: ['DEFESA', 'DEFENDER'], pick: ['PEGAR'] },
  'pt-PT': { jump: ['SALTAR', 'PULAR'], attack: ['ATACAR'], guard: ['DEFESA', 'DEFENDER'], pick: ['APANHAR', 'PEGAR'] },
  en: { jump: ['JUMP'], attack: ['ATTACK'], guard: ['GUARD'], pick: ['GRAB'] },
  es: { jump: ['SALTAR'], attack: ['ATACAR'], guard: ['DEFENSA', 'DEFENDER'], pick: ['AGARRAR'] },
  fr: { jump: ['SAUTER'], attack: ['ATTAQUER'], guard: ['GARDE'], pick: ['PRENDRE'] },
  de: { jump: ['SPRINGEN'], attack: ['ANGRIFF'], guard: ['DECKUNG'], pick: ['NEHMEN'] },
  it: { jump: ['SALTA'], attack: ['ATTACCA'], guard: ['DIFESA', 'DIFENDI'], pick: ['PRENDI'] },
  ja: { jump: ['「ジャンプ」', 'ジャンプ'], attack: ['「こうげき」', '「攻撃」', 'こうげき'], guard: ['「ガード」', 'ガード'], pick: ['「ひろう」', 'ひろう'] },
  'zh-CN': { jump: ['“跳跃”', '跳跃'], attack: ['“攻击”', '攻击'], guard: ['“防御”', '防御'], pick: ['“拾取”', '拾取'] },
  ru: { jump: ['ПРЫЖОК'], attack: ['АТАКА', 'АТАКУ'], guard: ['ЗАЩИТА', 'ЗАЩИТУ'], pick: ['ВЗЯТЬ'] },
  pl: { jump: ['SKOK'], attack: ['ATAK'], guard: ['GARDA', 'GARDĘ'], pick: ['WEŹ'] },
  tr: { jump: ['ZIPLA'], attack: ['SALDIR'], guard: ['SAVUNMA', 'SAVUN'], pick: ['AL'] },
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

let active: DeviceId | undefined;

/** Controle que os textos devem citar (undefined: deixa o nome da ação, como no versus). */
export function setButtonDevice(d: DeviceId | undefined): void {
  active = d;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Troca o nome de cada ação pelo botão do controle em uso. Recebe e devolve texto já traduzido. */
export function buttonize(text: string): string {
  if (!active || !KEYS[active]) return text;
  const words = WORDS[lang()] ?? WORDS['pt-BR'];
  const cjk = lang() === 'ja' || lang() === 'zh-CN';
  const label = {} as Record<Act, string>;
  const actOf = new Map<string, Act>();
  for (const a of ACTS) {
    // Trocado pelo jogador: o nome da tecla/botão novo.
    label[a] = `[${actionKey(active, a)}]`;
    for (const w of words[a]) actOf.set(w, a);
  }
  // Uma passada só, palavra mais longa primeiro: o nome do botão que entrou não é trocado de novo
  // (na tela de toque em japonês, "「ガード」" virava "[ガード]" e depois "[[ガード]]").
  const alts = [...actOf.keys()].sort((x, y) => y.length - x.length).map(esc).join('|');
  // Letras coladas antes/depois: é outra palavra ("ATACARAM"); em japonês/chinês não há espaços.
  const re = cjk ? new RegExp(alts, 'g') : new RegExp(`(?<![\\p{L}])(?:${alts})(?![\\p{L}])`, 'gu');
  return text.replace(re, (m) => label[actOf.get(m)!]);
}

/** Traduz e troca as ações pelos botões (para textos criados com noTr). */
export const say = (text: string): string => buttonize(tr(text));
