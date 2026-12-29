import { addCoins, getCoins, isDone, ownedUpgrades, saveUpgrade } from './progress';
import { AREAS } from './areas';

/**
 * Aprimoramentos comprados no Empório da Orelha-Preta (como a loja do Cuphead): custam ouro, que
 * a caveira junta derrotando inimigos (1), pegando presentes (3), terminando fases (5) e
 * derrubando reis (15). Valem só no modo história.
 *
 * Lore: a loja é de uma ovelha de orelha preta que não fala (só a caveira e o Xamã conversam):
 * ela "responde" por placas de madeira. É a ovelha que sempre fugia, nas lembranças do aldeão.
 */
export type UpgradeId = 'stubborn' | 'candle' | 'reflex' | 'goldtooth' | 'cloak' | 'magnet' | 'deflect';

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
   * começo (onda 0). Onda 1: depois do 1º rei; onda 3: depois do 3º.
   */
  after?: number;
}

export const UPGRADES: Upgrade[] = [
  {
    id: 'stubborn',
    name: 'Osso Teimoso',
    icon: 'skull_avatar',
    price: 60,
    after: 1,
    how: 'Transformado, o golpe que te mataria só desfaz a transformação: você volta a ser a caveira e continua de pé.',
    sign: 'Béé. (Cai a pele, fica o osso.)',
  },
  {
    id: 'deflect',
    name: 'Espada Rebatedora',
    icon: 'tool_sword',
    price: 70,
    after: 3,
    how: 'O golpe de espada rebate QUALQUER projétil que encostar nela: ossos, arpões, bolotas, fogo... e ele volta para quem atirou.',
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
    // R4-08: chega na onda 3, com o preço da onda (era 35).
    price: 55,
    after: 3,
    how: 'A janela do CONTRA (atacar bem na hora do golpe) fica bem maior.',
    sign: 'Béé. (Para trás, depressa.)',
  },
  {
    id: 'cloak',
    name: 'Manto de Nuvem',
    icon: 'icon_cloak',
    price: 30,
    how: 'Ao renascer, você fica intocável pelo dobro do tempo.',
    sign: 'Béé. (Feito da nuvem dele. Não conte.)',
  },
  {
    id: 'magnet',
    name: 'Ímã de Ossos',
    icon: 'bone',
    price: 25,
    how: 'O item da caixa de reserva cai reto e duas vezes mais rápido, direto em você.',
    sign: 'Béé. (O que é seu volta.)',
  },
  {
    id: 'goldtooth',
    name: 'Dente de Ouro',
    icon: 'gold',
    price: 45,
    // R5-10: o Dente de Ouro vem depois do 1º rei (troca de lugar com a Vela Extra).
    after: 1,
    how: 'Inimigos derrotados dão o dobro de ouro.',
    sign: 'Béé. (Bom negócio. Para mim.)',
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
