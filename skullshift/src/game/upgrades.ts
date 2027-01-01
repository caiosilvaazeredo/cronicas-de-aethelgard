import { addCoins, getCoins, isDone, ownedUpgrades, saveUpgrade, storyGold } from './progress';
import { AREAS } from './areas';
import { CHAR_TO_ITEM, type ItemId } from './characters';
import { TRIAL_LEVELS } from './level';

/**
 * Aprimoramentos comprados no Empório da Orelha-Preta (como a loja do Cuphead): custam ouro, que
 * a caveira junta derrotando inimigos (1), pegando presentes, terminando fases e derrubando reis
 * (quanto cada um paga: PAY, no fim deste arquivo). Valem só no modo história.
 *
 * Lore: a loja é de uma ovelha de orelha preta que não fala (só a caveira e o Xamã conversam):
 * ela "responde" por placas de madeira. É a ovelha que sempre fugia, nas lembranças do aldeão.
 */
export type UpgradeId = 'stubborn' | 'candle' | 'reflex' | 'goldtooth' | 'cloak' | 'magnet' | 'deflect' | 'candle2' | 'shell' | 'pocket';

export interface Upgrade {
  id: UpgradeId;
  name: string;
  /** Textura do ícone (itens e recursos que já existem no jogo). */
  icon: string;
  price: number;
  how: string;
  /** O que a placa da ovelha diz depois da compra. */
  sign: string;
  /**
   * R4-08 (Empório em ondas): reis vencidos para o item chegar à prateleira. Sem o campo, está lá desde o
   * começo (onda 0). Ondas: 1, 3, 5 e 7 reis. Cada onda custa mais ou menos o que um ou dois mundos
   * rendem (PR5-01), para haver escolha entre os itens dela (e o Ferreiro), e não tudo de uma vez.
   */
  after?: number;
}

export const UPGRADES: Upgrade[] = [
  {
    id: 'stubborn',
    name: 'Osso Teimoso',
    icon: 'skull_avatar',
    price: 120,
    after: 1,
    how: 'Transformado, o golpe fatal só desfaz a forma: você volta a ser a caveira.',
    sign: 'Béé. (Cai a pele, fica o osso.)',
  },
  {
    id: 'deflect',
    name: 'Espada Rebatedora',
    icon: 'tool_sword',
    price: 170,
    after: 3,
    how: 'A espada rebate todo tiro que tocar nela: ele volta para quem atirou.',
    sign: 'Béé. (Bata no que voa.)',
  },
  {
    id: 'candle',
    name: 'Vela Extra',
    icon: 'torch_item',
    price: 40,
    // R5-10: a Vela Extra chega na 1ª onda (ajuda quem está começando).
    how: 'Uma vida a mais em cada fase antes de ela recomeçar.',
    sign: 'Béé. (Não deixe apagar.)',
  },
  {
    id: 'reflex',
    name: 'Reflexo de Osso',
    icon: 'icon_reflex',
    price: 150,
    after: 3,
    how: 'A janela do CONTRA (atacar bem na hora do golpe) fica bem maior.',
    sign: 'Béé. (Para trás, depressa.)',
  },
  {
    id: 'cloak',
    name: 'Manto de Nuvem',
    icon: 'icon_cloak',
    price: 60,
    how: 'Ao renascer, você fica intocável pelo dobro do tempo.',
    sign: 'Béé. (Feito da nuvem dele. Não conte.)',
  },
  {
    id: 'magnet',
    name: 'Ímã de Ossos',
    icon: 'bone',
    price: 50,
    how: 'O item da caixa de reserva cai reto e duas vezes mais rápido, direto em você.',
    sign: 'Béé. (O que é seu volta.)',
  },
  {
    id: 'goldtooth',
    name: 'Dente de Ouro',
    icon: 'gold',
    price: 110,
    // R5-10: o Dente de Ouro vem depois do 1º rei (troca de lugar com a Vela Extra).
    after: 1,
    how: 'Inimigos derrotados dão o dobro de ouro.',
    sign: 'Béé. (Bom negócio. Para mim.)',
  },
  // PR5-01: a metade de trás da prateleira (5 e 7 reis).
  {
    id: 'candle2',
    name: 'Vela Dupla',
    icon: 'icon_candles',
    price: 300,
    after: 5,
    how: 'Mais uma vida em cada fase. Soma com a Vela Extra.',
    sign: 'Béé. (Uma acende a outra.)',
  },
  {
    id: 'shell',
    name: 'Casca de Osso',
    icon: 'icon_shell',
    price: 360,
    after: 5,
    how: 'Nas fases de rei, o primeiro golpe que te derrubaria não tira vida.',
    sign: 'Béé. (Dura por fora.)',
  },
  {
    id: 'pocket',
    name: 'Bolso Fundo',
    icon: 'icon_pocket',
    price: 420,
    after: 7,
    how: 'Se a caixa de reserva estiver vazia, a fase começa com uma forma nela.',
    sign: 'Béé. (Sempre cabe mais um.)',
  },
];

export function hasUpgrade(id: UpgradeId): boolean {
  return ownedUpgrades().includes(id);
}

/** Fases de rei: a última de cada área (o prólogo e o Santuário ficam fora de AREAS). */
export const KING_LEVELS: string[] = AREAS.map((a) => a.levels[a.levels.length - 1]);

/** Reis vencidos (fases de rei concluídas). */
export function kingsBeaten(): number {
  return KING_LEVELS.filter((id) => isDone(id)).length;
}

/** Reis que ainda faltam para o item chegar (0 = já está à venda). */
export function kingsToUnlock(u: Upgrade, kings = kingsBeaten()): number {
  return Math.max(0, (u.after ?? 0) - kings);
}

/** O item está na prateleira? (Quem já comprou continua com ele, mesmo que a onda não tenha chegado.) */
export function isUnlocked(u: Upgrade, kings = kingsBeaten()): boolean {
  return kingsToUnlock(u, kings) === 0;
}

/** Compra, se o item já chegou e houver ouro. Devolve true se comprou. */
export function buyUpgrade(id: UpgradeId): boolean {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u || hasUpgrade(id) || !isUnlocked(u) || getCoins() < u.price) return false;
  addCoins(-u.price);
  saveUpgrade(id);
  return true;
}

/** Bolso Fundo: o item da forma daquele mundo (a mesma do sonho e da prova); sem mundo, a do gnoll. */
export function pocketItem(area?: string): ItemId {
  const t = TRIAL_LEVELS.find((l) => l.trial!.world === area)?.trial;
  return (t && CHAR_TO_ITEM[t.char]) ?? 'bone';
}

// ---------- o que cada coisa paga na história ----------

/**
 * Ouro da história. Provas: 1ª vitória e medalha (PR5-04: eram 60 e 40, e compravam a loja inteira
 * antes da 1ª fase). Presentes: cada um (o já guardado, pego de novo, quase nada) e a trinca da fase
 * (PR5-08: era 3, sem trinca). Fim de fase: comum
 * e de rei, na 1ª vez e repetindo (PR5-11: a repetição pagava cheio).
 */
export const PAY = { trial: 20, medal: 15, gift: 8, giftAgain: 1, trio: 15, level: 5, king: 15, levelAgain: 1, kingAgain: 5 };

/** Fase que paga como rei: as de chefe e a última de cada área (PR5-03: os dois reis do voo também). */
export function paysAsKing(def: { id: string; boss?: unknown }): boolean {
  return !!def.boss || KING_LEVELS.includes(def.id);
}

/** Ouro por terminar a fase (com o bônus do Novo Jogo+). */
export function clearGold(def: { id: string; boss?: unknown }, first: boolean): number {
  const king = paysAsKing(def);
  return storyGold(first ? (king ? PAY.king : PAY.level) : king ? PAY.kingAgain : PAY.levelAgain);
}
