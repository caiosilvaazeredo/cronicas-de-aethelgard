/**
 * Fases do modo coop "O Elo Partido" (v1): quatro fases + a arena do Troll do Vau.
 * Documentação de desenho: docs/coop/FASES.md. Regras: docs/coop/MECANICAS.md. Visão: docs/coop/GDD-COOP.md.
 *
 * Mesmo formato `LevelDef` de level.ts (ids com prefixo `coop_`), só com peças que o jogo já tem:
 * placas e portões, alavancas de cor e blocos, escadas e molas (`puzzle.ts`); maré, caixotes, tábuas de
 * teia e casulos (`sea.ts`); aranhas penduradas (`hangers`). Nada aqui é importado por outro arquivo
 * ainda: o arquiteto/programador liga depois (o modo história e o versus não enxergam estas fases).
 *
 * Régua de alturas (FLOOR_Y = 472, TILE = 64; JUMP_V 580, GRAVITY 1500, pulo duplo ×0,88; corpo 50 px),
 * medida pelo testador (docs/coop/TESTES-v1.md) e refeita em FASES.md §0:
 *  - pulo duplo solo sobe ~199 px: h ≤ 2 é fácil, h3 é o limite de quem é bom;
 *  - degrau (cabeça do parceiro + pulo duplo no topo do arco) sobe **256–262 px** a partir do chão do parceiro:
 *    galho/paredão de degrau = **h3,5 (224 px)** acima do chão da dupla (folga ≥ 32 px; solo fica 25 px abaixo);
 *  - presente de degrau = **1 tile acima do galho** (h4,5 do chão): pega-se com |pés − 40 − y| ≤ 60, então
 *    basta pés a 232 px (degrau direto: folga ≥ 24; do galho: um pulinho; solo: 33 px abaixo);
 *  - h5 acima do chão = nem degrau alcança: só aranha, escada ou mola (o coop não tem picareta);
 *  - portão de altura 5 não se pula nem com degrau; vão que exige a dupla: ≥ 10 tiles (o centro anda 364 px no
 *    pulo duplo andando e 582 px com pique; o vão precisa de +30 px do corpo);
 *    a arrancada do Pico (+180 px por arrancada no ar) passa de qualquer vão: regra, não fase (FASES §6.10);
 *  - nada de galho a menos de 8 tiles de um portão da dupla (do galho, a parada de mão passaria por cima).
 *
 * Toda fase de 1 a 4 é um quebra-cabeça (`puzzle`): termina na porta com a chave e tem os três presentes
 * em lugares que **só a dupla alcança** (degrau). Cada ponto de dupla tem uma alternativa mais lenta
 * (ver `COOP_LEVEL_META[id].points[].slow`), como pede MECANICAS.md (C4).
 */
import type { LevelDef, ScreenDef } from './level';
import type { ItemId, EnemyId } from './characters';
import type { Track } from './music';

/** Ids das fases do coop (iguais a `COOP_LEVEL_IDS` de src/data/coop.ts). */
export type CoopLevelKey = 'coop_1' | 'coop_2' | 'coop_3' | 'coop_4' | 'coop_boss';

// ---------------------------------------------------------------------------------------------
// coop_1 — A Toca da Fronteira (ensina: passe de forma, degrau, reanimar)
// ---------------------------------------------------------------------------------------------

export const COOP_LEVEL_1: LevelDef = {
  id: 'coop_1',
  name: 'A Toca da Fronteira',
  intro: 'Dois sentinelas, uma toca. Passem a forma, sirvam de degrau e não larguem ninguém.',
  theme: 'cave',
  tiles: 'tiles_mine',
  winText: 'A toca ficou para trás. Juntos.',
  screens: [
    // 0 · KI: andar junto (a câmera espera os dois) e o primeiro degrau, opcional (presente no alto).
    {
      segments: [[0, 11, 0], [11, 2, 2], [13, 7, 0]],
      floats: [[4, 3, 3.5]],
      deco: [[1, 'goblin_hut'], [8, 'rock1'], [18, 'gnome_hut']],
      enemies: [[16, 'snake']],
      sign: [6, 'A tela só anda com\nos DOIS na borda.'],
    },
    // 1 · SHŌ: o paredão (h5) só a aranha sobe. Quem sobe passa a aranha para baixo; o outro sobe.
    {
      segments: [[0, 9, 0], [9, 4, 5], [13, 7, 0]],
      deco: [[2, 'stump'], [16, 'rock2']],
      enemies: [[5, 'spider_jumper']],
      sign: [2, 'Derrotou? Vire ele.\nPasse a forma: tecla\nsob o retrato.'],
    },
    // 2 · SHŌ: o degrau. Um sobe na cabeça do outro; lá em cima a alavanca acende a escada azul
    // para quem ficou. Paredão h3,5 (degrau com folga). Alternativa lenta: escada no fundo + galhos (floats h4).
    {
      segments: [[0, 8, 0], [8, 12, 3.5]],
      floats: [[0, 3, 4], [4, 2, 4]],
      deco: [[11, 'rails'], [19, 'gold']],
      enemies: [[17, 'torchgob_miner']],
      // A placa fica no alto do paredão (tile 11, longe da alavanca do 15): no tile 3 a escada do tile 1 e o balão
      // de fala de quem entra tapavam a 1ª palavra (VIS-18). Lá em cima nada a cobre e ela se lê de baixo.
      sign: [11, 'Suba na cabeça do\noutro: a alavanca\nacende a escada.'],
    },
    // 3 · TEN: o poço. Pilares baixos, vãos curtos, aranhas penduradas: cair vira osso-balão e o
    // parceiro levanta. Presente no alto do vão do meio (degrau em cima de um pilar).
    {
      segments: [[0, 5, 0], [7, 2, 1], [11, 2, 1], [15, 5, 0]],
      floats: [[9, 2, 4.5]],
      hangers: [8, 12],
      deco: [[1, 'bones'], [18, 'crystal']],
      enemies: [[17, 'spider_web']],
      sign: [2, 'Caiu? Vira balão.\nSegure ATACAR perto\ndele e ele volta.'],
    },
    // 4 · KETSU: a porta da dupla. Portão alto; uma placa de cada lado. A placa rápida fica embaixo
    // de uma aranha pendurada; a segura fica longe. Chave e porta depois do portão. O galho do presente
    // fica longe do portão (tiles 1–2): de perto, a parada de mão pularia do galho para cima do portão.
    {
      segments: [[0, 20, 0]],
      floats: [[1, 2, 3.5]],
      hangers: [10],
      deco: [[1, 'rock1'], [19, 'goblin_hut']],
      sign: [5, 'PORTA DA DUPLA:\num segura a placa,\no outro passa.'],
    },
  ],
  puzzle: {
    key: [4, 16, 0],
    door: [4, 18, 0],
    gifts: [
      [0, 5, 4.5],
      [3, 9, 5.5],
      [4, 2, 4.5],
    ],
    ladders: [[2, 1, 0, 4]],
    switches: [[2, 15, 3.5]],
    blocks: [
      [2, 5, 0, 'blue'],
      [2, 6, 0, 'blue'],
      [2, 6, 1, 'blue'],
      [2, 7, 0, 'blue'],
      [2, 7, 1, 'blue'],
      [2, 7, 2, 'blue'],
    ],
    gates: [[4, 12, 0, 5, 'g1']],
    plates: [
      [4, 10, 0, 'g1'],
      [4, 3, 0, 'g1'],
      [4, 14, 0, 'g1'],
    ],
  },
  storyStart: [0, 2],
  versusStart: [3, 16],
};

// ---------------------------------------------------------------------------------------------
// coop_2 — O Vau da Maré (ensina: um segura o portão; torce com a maré e o caixote)
// ---------------------------------------------------------------------------------------------

export const COOP_LEVEL_2: LevelDef = {
  id: 'coop_2',
  name: 'O Vau da Maré',
  intro: 'O vau sobe e desce com a maré. Um segura o portão, o outro passa. Depois, troquem.',
  theme: 'shore',
  tiles: 'tiles_sand',
  winText: 'O vau ficou para trás. Ninguém molhou o elo.',
  sea: {
    tide: { high: 80, hold: 4500, move: 2200 },
    crates: [
      [1, 8, 2],
      [1, 11, 2],
      [2, 5, 2],
      [2, 17, 2],
    ],
  },
  screens: [
    // 0 · KI: o portão que um segura (sem perigo, tudo em h1, a maré não chega).
    {
      segments: [[0, 20, 1]],
      floats: [[15, 2, 4.5]],
      deco: [[1, 'tree'], [7, 'bush'], [18, 'tree']],
      // A placa diz onde está a de pressão (VIS-19: a de latão some na areia); as placas 9 e 13 ficam a 2 tiles do portão.
      sign: [6, 'Um pisa na placa, o\noutro passa. Depois,\ntroquem.'],
    },
    // 1 · SHŌ: os caixotes. Na maré alta o caixote (topo a 82 px do chão) dá o degrau até o paredão (h4,75:
    // 222 px acima do caixote); na baixa, não. Lá em cima a alavanca acende a escada azul (só serve na maré
    // alta). Lenta: escada + tábuas altas (h5).
    {
      segments: [[0, 6, 1], [14, 6, 4.75]],
      floats: [[0, 3, 5], [4, 2, 5], [8, 2, 5], [11, 2, 5]],
      deco: [[3, 'barrel'], [19, 'pirate_tower']],
      enemies: [[18, 'goblin_pirate']],
      sign: [3, 'Maré alta: suba no\ncaixote. Um sobe\nno outro.'],
    },
    // 2 · SHŌ: o vau fundo. O lagarto nada; quem nada para no 2º caixote e passa a forma para quem
    // está no 1º. v1.2: o vão entre os caixotes é de 10 tiles (640 px): o pique + pulo duplo leva o centro a
    // 582 px e pede 612 (FOR3-03). Margem esquerda até o tile 4 com o 1º caixote encostado (o lagarto,
    // no tile 2, fica a 160 px da borda e o golpe o joga no caixote na maré baixa); o 2º caixote encosta na
    // margem direita (tile 19, segue no cenário 3): a saída do caixote é um pulinho de 62 px, sem vão (B2).
    {
      segments: [[0, 5, 1], [19, 1, 1]],
      floats: [[17, 2, 4.75]],
      deco: [[1, 'rock2'], [19, 'fish_hut']],
      enemies: [[2, 'lizard_tide']],
      // v1.2: não há caixote no meio; o vão de 10 tiles só se vence com o passe (N23).
      sign: [1, 'Vão largo: o LAGARTO\nnada até lá e PASSA\na forma.'],
    },
    // 3 · TEN: a comporta. A placa rápida fica no fundo do vau e a maré cobre; a seca fica longe.
    // O lagarto do cenário 2 segura a placa debaixo d'água (a forma do vau vale aqui).
    {
      segments: [[0, 4, 1], [4, 8, 0], [12, 8, 1]],
      deco: [[2, 'stump'], [19, 'house']],
      enemies: [[18, 'goblin_pirate']],
      sign: [2, 'A maré cobre a placa\ndo fundo. Use a seca,\naqui em cima.'],
    },
    // 4 · KETSU: a outra margem. Calmo: chave, porta e o presente do alto.
    {
      segments: [[0, 20, 1]],
      floats: [[8, 2, 4.5]],
      deco: [[2, 'tree'], [12, 'rock1'], [19, 'fish_hut']],
    },
  ],
  puzzle: {
    key: [4, 15, 1],
    door: [4, 18, 1],
    gifts: [
      [0, 15, 5.5],
      [2, 17, 5.75],
      [4, 8, 5.5],
    ],
    ladders: [[1, 1, 1, 5]],
    switches: [[1, 17, 4.75]],
    blocks: [
      [1, 12, 2, 'blue'],
      [1, 13, 3, 'blue'],
    ],
    gates: [
      [0, 11, 1, 5, 'g0'],
      [3, 14, 1, 5, 'g3'],
    ],
    plates: [
      [0, 9, 1, 'g0'],
      [0, 3, 1, 'g0'],
      [0, 13, 1, 'g0'],
      [3, 10, 0, 'g3'],
      [3, 1, 1, 'g3'],
      [3, 16, 1, 'g3'],
    ],
  },
  storyStart: [0, 2],
  versusStart: [3, 16],
};

// ---------------------------------------------------------------------------------------------
// coop_3 — A Mata das Teias (ensina: passe sob pressão; torce: voltar por quem ficou)
// ---------------------------------------------------------------------------------------------

export const COOP_LEVEL_3: LevelDef = {
  id: 'coop_3',
  name: 'A Mata das Teias',
  intro: 'A aranha vai trocar de mão muitas vezes. E aqui, quem vai na frente precisa voltar.',
  theme: 'cave',
  tiles: 'tiles_forest',
  winText: 'A mata ficou para trás. Ninguém ficou nela.',
  sea: {
    plankTex: 'web_plank',
    planks: [
      [3, 4, 3, 0],
      [3, 7, 3, 1],
      [3, 10, 3, 1],
      [3, 13, 3, 0],
    ],
    jellyTex: 'cocoon',
    jellies: [
      [2, 6, 4, 1],
      [2, 10, 5, 2],
      [4, 10, 4, 1],
    ],
  },
  screens: [
    // 0 · KI: a orla. Pega a aranha; presente no galho (degrau).
    {
      segments: [[0, 20, 0]],
      floats: [[5, 2, 3.5], [13, 3, 3]],
      hangers: [15],
      deco: [[1, 'tree'], [10, 'bush'], [18, 'dead_tree']],
      enemies: [[9, 'spider']],
      sign: [3, 'Passem a aranha de\num para o outro, bem\nrápido.'],
    },
    // 1 · SHŌ: três paredões (h5) seguidos, vales de 3 tiles com aranhas penduradas. Cada paredão: um
    // sobe de aranha e passa para baixo. Passou, voltou, passou.
    {
      segments: [[0, 4, 0], [4, 2, 5], [6, 3, 0], [9, 2, 5], [11, 3, 0], [14, 2, 5], [16, 4, 0]],
      hangers: [7, 12],
      deco: [[1, 'stump'], [18, 'tree']],
      enemies: [[18, 'spider_web']],
    },
    // 2 · TEN: o casulo. Paredão h3,5 no fim (degrau com folga); um sobe no outro e quem subiu **volta** pelos galhos até a
    // alavanca (tile 9, h4) para acender a escada azul de quem ficou. Casulos balançam no caminho de volta.
    // Lenta: escada no fundo (tile 1) + galhos, que também chegam na alavanca.
    {
      segments: [[0, 13, 0], [13, 7, 3.5]],
      floats: [[0, 3, 4], [5, 2, 4], [9, 2, 4]],
      deco: [[17, 'old_tree']],
      enemies: [[16, 'spider_jumper']],
      sign: [3, 'Alguém embaixo? Volte\ne use a alavanca do\ngalho.'],
    },
    // 3 · (respiro) A colina: pontes de teia que afundam; a visão de longe (figura roxa e caveira pequena).
    {
      segments: [[0, 4, 0], [16, 4, 0]],
      // Respiro de verdade: sem aranha, e um mirante fixo no meio das pontes para ver ao longe.
      floats: [[9, 2, 4.5], [12, 2, 2]],
      deco: [[1, 'old_tree'], [18, 'tree']],
    },
    // 4 · KETSU: a porta da dupla na saída da mata; a placa rápida fica sob um casulo que balança.
    // O galho do presente fica longe do portão (tiles 2–3), como em coop_1.
    {
      segments: [[0, 20, 0]],
      // A chave fica num galho antes do portão: degrau para pegar, placa para passar com ela.
      floats: [[2, 2, 3.5], [7, 2, 3.5]],
      deco: [[1, 'dead_tree'], [19, 'tree']],
      sign: [5, 'CHAVE no galho: um\nsobe no outro. Olhe\no casulo antes.'],
    },
  ],
  puzzle: {
    key: [4, 7, 3.5],
    door: [4, 18, 0],
    gifts: [
      [0, 5, 4.5],
      [3, 9, 5.5],
      [4, 3, 4.5],
    ],
    ladders: [[2, 1, 0, 4]],
    switches: [[2, 9, 4]],
    blocks: [
      [2, 10, 0, 'blue'],
      [2, 11, 0, 'blue'],
      [2, 11, 1, 'blue'],
      [2, 12, 0, 'blue'],
      [2, 12, 1, 'blue'],
      [2, 12, 2, 'blue'],
    ],
    gates: [[4, 12, 0, 5, 'g4']],
    plates: [
      [4, 10, 0, 'g4'],
      [4, 4, 0, 'g4'],
      [4, 14, 0, 'g4'],
    ],
  },
  storyStart: [0, 2],
  versusStart: [3, 16],
};

// ---------------------------------------------------------------------------------------------
// coop_4 — A Fenda sem Lua (ensina: asas sobre o abismo, tocha no escuro; junta as duas)
// ---------------------------------------------------------------------------------------------

export const COOP_LEVEL_4: LevelDef = {
  id: 'coop_4',
  name: 'A Fenda sem Lua',
  intro: 'Um voa, o outro ilumina. Nenhum dos dois atravessa a fenda sem o outro.',
  theme: 'cave',
  tiles: 'tiles_mine',
  winText: 'A fenda ficou para trás. A tocha é dos dois.',
  screens: [
    // 0 · KI: pegar as asas sem perigo. Vão curto (4 tiles: dá para pular ou voar). Presente no galho (degrau).
    {
      segments: [[0, 12, 0], [16, 4, 0]],
      floats: [[5, 2, 3.5]],
      deco: [[1, 'dead_tree'], [8, 'rock1'], [18, 'rock2']],
      enemies: [[10, 'bat']],
      sign: [3, 'MORCEGO: pule e\nsegure PULAR para\nvoar.'],
    },
    // 1 · SHŌ: o abismo de 10 tiles (o pique com pulo duplo não passa). Quem tem as asas voa, pousa e as joga de
    // volta. Lenta: a alavanca do lado de lá acende pedras azuis, e quem ficou atravessa pulando.
    {
      segments: [[0, 5, 0], [15, 5, 0]],
      deco: [[1, 'rock2'], [19, 'bones']],
      enemies: [[4, 'bat']],
      sign: [2, 'Um voa. POUSE do lado\nde lá e só então\nPASSE as asas.'],
    },
    // 2 · SHŌ: o breu. O goblin da tocha é a única luz (tile 9: a mais de 520 px da divisa, para não ir atrás de quem
    // ainda está no cenário 1). Quem tem a tocha ilumina os vãos do outro e a joga adiante.
    // Lenta: as tochas apagadas do caminho acendem ao encostar. Presente no alto, que só a luz da tocha mostra.
    {
      segments: [[0, 11, 0], [13, 2, 0], [17, 3, 0]],
      floats: [[13, 2, 3.5]],
      deco: [[19, 'bones']],
      enemies: [[9, 'torchgob']],
      sign: [2, 'BREU! Um ilumina, o\noutro anda. Depois\nPASSE a TOCHA.'],
    },
    // 3 · TEN: a grade separa a dupla, e a luz passa por ela. Quem segura a placa joga a tocha para quem está do
    // lado de lá, que ainda tem um vão antes da outra placa. Lenta: placa do fundo (tile 3) e tocha de parede.
    {
      segments: [[0, 13, 0], [15, 5, 0]],
      deco: [[1, 'rock1'], [19, 'rock2']],
      enemies: [[18, 'spider_jumper']],
      sign: [5, 'A luz passa pela\ngrade: um segura, o\noutro PEGA a TOCHA.'],
    },
    // 4 · KETSU: os dois juntos. A chave fica num pilar no meio do abismo: a tocha na beira a mostra, as asas a
    // buscam e sobem ao outro lado (h3,5: nem o pulo duplo sobe). As asas voltam; depois, a porta da dupla.
    {
      segments: [[0, 5, 0], [8, 1, 0], [12, 8, 3.5]],
      deco: [[0, 'bones']],
      storyItems: [[2, 'torch'], [3, 'wing']],
      sign: [1, 'A TOCHA mostra a\nCHAVE no pilar.\nAs ASAS a levam.'],
    },
  ],
  // Só visual (a regra não lê a luz): escuro do cenário 2 em diante e tochas de parede que acendem ao encostar.
  haunt: {
    dark: true,
    darkFrom: 2,
    torches: true,
    candles: [
      { screen: 2, tile: 6 },
      { screen: 2, tile: 13 },
      { screen: 2, tile: 18 },
      { screen: 3, tile: 1 },
      { screen: 3, tile: 12 },
      { screen: 3, tile: 17 },
      { screen: 4, tile: 4 },
      { screen: 4, tile: 12, h: 3.5 },
      { screen: 4, tile: 17, h: 3.5 },
    ],
  },
  puzzle: {
    key: [4, 8, 0],
    door: [4, 18, 3.5],
    gifts: [
      [0, 5, 4.5],
      [1, 10, 4.5],
      [2, 13, 4.5],
    ],
    switches: [[1, 18, 0]],
    blocks: [
      [1, 7, 0, 'blue'],
      [1, 10, 0, 'blue'],
      [1, 13, 0, 'blue'],
    ],
    gates: [
      [3, 10, 0, 5, 'g3'],
      [4, 15, 3.5, 5, 'g4'],
    ],
    plates: [
      [3, 8, 0, 'g3'],
      [3, 3, 0, 'g3'],
      [3, 16, 0, 'g3'],
      [4, 13, 3.5, 'g4'],
      [4, 16, 3.5, 'g4'],
    ],
  },
  storyStart: [0, 2],
  versusStart: [3, 16],
};

// ---------------------------------------------------------------------------------------------
// coop_boss — O Troll do Vau (arena da v1)
// ---------------------------------------------------------------------------------------------

/** Arena do Troll do Vau: chão inteiro (a investida atravessa), dois galhos baixos e um alto (h3,5, degrau) no meio. */
export const COOP_BOSS_ARENA: ScreenDef = {
  segments: [[0, 20, 0]],
  floats: [[2, 3, 2], [8, 4, 3.5], [15, 3, 2]],
  deco: [[0, 'dead_tree'], [5, 'bones'], [14, 'skull_spike'], [19, 'dead_tree']],
  storyItems: [[16, 'bone', 2]],
};

export const COOP_LEVEL_BOSS: LevelDef = {
  id: 'coop_boss',
  name: 'O Troll do Vau',
  intro: 'A ponte do Vau Fundo caiu. Só sobrou o troll, e ele cobra pedágio.',
  theme: 'shore',
  tiles: 'tiles_swamp',
  swamp: true,
  winText: 'Passa os dois. Ou não passa ninguém.',
  screens: [
    // 0 · A ponte caída: conversa da dupla, um gnoll para pegar a forma do osso (arremesso em arco).
    {
      segments: [[0, 20, 0]],
      floats: [[6, 2, 2]],
      deco: [[3, 'dead_tree'], [10, 'bones'], [16, 'stump']],
      enemies: [[13, 'gnoll_hunter']],
      sign: [8, 'O troll defende a\nFRENTE. Um distrai,\no outro bate atrás.'],
    },
    // 1 · A arena (o troll entra pela direita, de frente para a dupla).
    COOP_BOSS_ARENA,
  ],
  storyStart: [0, 2],
  versusStart: [3, 16],
};

/** Fases do coop na ordem do mapa. */
export const COOP_LEVELS: LevelDef[] = [COOP_LEVEL_1, COOP_LEVEL_2, COOP_LEVEL_3, COOP_LEVEL_4, COOP_LEVEL_BOSS];

// ---------------------------------------------------------------------------------------------
// Metadados de dupla (para a cena do coop, os robôs do testador e o revisor)
// ---------------------------------------------------------------------------------------------

type At = [screen: number, tile: number, h: number];

/** Tipo de ponto de dupla (GDD-COOP C1). */
export type CoopPointKind =
  | 'botao_duplo' // portão com placa dos dois lados: um segura, o outro passa, depois trocam
  | 'segura_porta' // um segura a placa enquanto o outro passa (com perigo no caminho)
  | 'degrau' // um sobe na cabeça do outro
  | 'abre_para_o_outro' // quem subiu aciona algo (alavanca) para quem ficou
  | 'passe' // a forma precisa mudar de lado (C2)
  | 'reanimar'; // trecho feito para ensinar o osso-balão

export interface CoopPoint {
  id: string;
  kind: CoopPointKind;
  screen: number;
  /** O que a dupla faz no caminho rápido. */
  fast: string;
  /** Alternativa mais lenta (C4): o que o jogador mais fraco consegue fazer, e o custo. */
  slow: string;
  /** Segundos a mais da alternativa lenta [mín, máx] (meta: 5–40 s). */
  slowCostS: [number, number];
  /**
   * Linha da saída (tile do cenário): a borda de saída só conta para o avanço da câmera quando os DOIS já
   * passaram deste tile (MECANICAS §5: ponto de dupla bloqueia a saída; o puxão não pula o desafio).
   */
  exitLine: number;
  /** O passe é obrigatório neste ponto (critério de pronto: ≥ 1 por fase). */
  mandatoryPass?: boolean;
}

/**
 * Fonte de forma contra trava: o item aparece aqui (180 f depois) **só se** a forma sumiu do jogo — nenhum
 * jogador nela, nenhum item dela no chão, nenhum passe dela no ar. Não aparece no começo da fase.
 */
export interface CoopFormSource {
  at: At;
  item: ItemId;
}

export interface CoopLevelMeta {
  id: CoopLevelKey;
  /** Tiles de início de Pico (P1) e Bolota (P2) no cenário 0. */
  starts: [p1Tile: number, p2Tile: number];
  /** O que a fase ensina e como torce (kishōtenketsu): cenários de cada tempo. */
  arc: { ki: number[]; sho: number[]; ten: number[]; ketsu: number[] };
  teaches: string;
  twist: string;
  points: CoopPoint[];
  formSources: CoopFormSource[];
  /** Tempo de referência da dupla forte (s) e o teto aceitável da dupla forte+fraca (s). */
  parS: number;
  maxS: number;
  /** Visão de longe (coop_3): cenário e tile do horizonte onde o artista põe a figura roxa e a caveira. */
  vision?: [screen: number, tile: number];
}

export const COOP_LEVEL_META: Record<CoopLevelKey, CoopLevelMeta> = {
  coop_1: {
    id: 'coop_1',
    starts: [1, 3],
    arc: { ki: [0], sho: [1, 2], ten: [3], ketsu: [4] },
    teaches: 'Passe de forma (aranha no paredão), degrau (cabeça do parceiro) e reanimar (poço).',
    twist: 'No poço o erro é quase certo: cair vira osso-balão e o parceiro levanta, sem gastar vida.',
    points: [
      {
        id: 'c1_paredao',
        kind: 'passe',
        screen: 1,
        fast: 'Quem derruba a aranha sobe o paredão (h5), passa a aranha para baixo e o outro sobe.',
        slow: 'Passe errado cai no chão do lado de quem recebe (o vale é a bacia); se a aranha sumir, a teia reaparece no tile 4.',
        slowCostS: [3, 8],
        exitLine: 13,
        mandatoryPass: true,
      },
      {
        id: 'c1_degrau',
        kind: 'degrau',
        screen: 2,
        fast: 'Um sobe na cabeça do outro (paredão h3,5), golpeia a alavanca (tile 15) e a escada azul acende para quem ficou.',
        slow: 'Escada no fundo (tile 1) até os galhos h4 e dois pulos curtos (descendo) até o paredão; os dois podem ir por ela.',
        slowCostS: [10, 15],
        exitLine: 9,
      },
      {
        id: 'c1_poco',
        kind: 'reanimar',
        screen: 3,
        fast: 'Pilares baixos com vãos de 2 tiles e aranhas penduradas; quem cair vira balão e o outro segura ATACAR perto.',
        slow: 'O balão anda até o parceiro (160 px) e, se estourar, o caído volta ao lado dele; vãos curtos para quem pula mal.',
        slowCostS: [5, 12],
        exitLine: 15,
      },
      {
        id: 'c1_porta',
        kind: 'botao_duplo',
        screen: 4,
        fast: 'Placa do tile 10 (embaixo da aranha pendurada) abre o portão; quem passou pisa a do tile 14 para o outro.',
        slow: 'Placa segura no tile 3, longe da aranha (o portão abre igual; só anda mais).',
        slowCostS: [3, 6],
        exitLine: 13,
      },
    ],
    formSources: [{ at: [1, 4, 0], item: 'web' }],
    parS: 120,
    maxS: 240,
  },
  coop_2: {
    id: 'coop_2',
    starts: [1, 3],
    arc: { ki: [0], sho: [1, 2], ten: [3], ketsu: [4] },
    teaches: 'Um segura o portão, o outro passa; caixote que sobe com a maré; passe de um caixote para o outro.',
    twist: 'A maré cobre a placa rápida: segurar só na maré baixa, ou de lagarto (a forma do vau vale de novo).',
    points: [
      {
        id: 'c2_margem',
        kind: 'botao_duplo',
        screen: 0,
        fast: 'Placa do tile 9, ao lado do portão; quem passou pisa a do tile 13.',
        slow: 'Placa segura no tile 3 (ensino: dá para segurar de longe).',
        slowCostS: [3, 5],
        exitLine: 12,
      },
      {
        id: 'c2_caixotes',
        kind: 'degrau',
        screen: 1,
        fast: 'Na maré alta, degrau em cima do caixote do tile 11 até o paredão (h4,75; na baixa não dá); a alavanca (tile 17) acende a escada azul para o outro.',
        slow: 'Escada no tile 1 até as tábuas altas (h5) e quatro pulos curtos até o paredão (h4,75), sem depender da maré.',
        slowCostS: [12, 18],
        exitLine: 15,
      },
      {
        id: 'c2_vau',
        kind: 'passe',
        screen: 2,
        fast: 'Quem é lagarto nada até o caixote do tile 17 e passa a forma para o outro no caixote do tile 5 (vão de 10 tiles: nem o pique pula); o outro nada.',
        slow: 'Passe que cai na água boia 5 s; se sumir, o leque reaparece no tile 1 da margem esquerda (o caixote 5 encosta na margem: quem está nele só sobe).',
        slowCostS: [8, 15],
        exitLine: 19,
        mandatoryPass: true,
      },
      {
        id: 'c2_comporta',
        kind: 'segura_porta',
        screen: 3,
        fast: 'Placa no fundo do vau (tile 10): segurar na maré baixa, ou de lagarto em qualquer maré; quem passou pisa a do tile 16.',
        slow: 'Placa seca no tile 1 (maré não chega); depois quem segurou atravessa o fundo na maré baixa.',
        slowCostS: [6, 12],
        exitLine: 15,
      },
    ],
    formSources: [{ at: [2, 1, 1], item: 'crest' }],
    parS: 150,
    maxS: 300,
  },
  coop_3: {
    id: 'coop_3',
    starts: [1, 3],
    arc: { ki: [0], sho: [1], ten: [2], ketsu: [3, 4] },
    teaches: 'Passe sob pressão: a aranha muda de lado três vezes seguidas, com aranhas penduradas nos vales.',
    twist: 'Quem sobe primeiro tem de VOLTAR pelos galhos até a alavanca para tirar o outro do fundo (goblin volta).',
    points: [
      {
        id: 'c3_paredoes',
        kind: 'passe',
        screen: 1,
        fast: 'Três paredões h5: a cada um, quem é aranha sobe e passa para baixo (A→B, B→A, A→B).',
        slow: 'Vales de 3 tiles são a bacia do passe; se a aranha sumir, a teia reaparece no vale em que a dupla está.',
        slowCostS: [5, 12],
        exitLine: 16,
        mandatoryPass: true,
      },
      {
        id: 'c3_casulo',
        kind: 'abre_para_o_outro',
        screen: 2,
        fast: 'Degrau no paredão h3,5; quem subiu volta pelos galhos (tile 9) e golpeia a alavanca; a escada azul acende. Com a aranha: subir e passar para baixo.',
        slow: 'Escada no tile 1 e galhos h4 até a alavanca, que serve aos dois; o casulo do tile 10 pede espera.',
        slowCostS: [12, 18],
        exitLine: 14,
      },
      {
        id: 'c3_porta',
        kind: 'botao_duplo',
        screen: 4,
        fast: 'Degrau até a chave no galho (tile 7, h3,5). Placa do tile 10, embaixo do casulo que balança; quem passou pisa a do tile 14.',
        slow: 'Placa segura no tile 4, longe do casulo.',
        slowCostS: [3, 6],
        exitLine: 13,
      },
    ],
    formSources: [
      { at: [1, 1, 0], item: 'web' },
      { at: [1, 7, 0], item: 'web' },
      { at: [1, 12, 0], item: 'web' },
    ],
    parS: 160,
    maxS: 320,
    vision: [3, 14],
  },
  coop_4: {
    id: 'coop_4',
    starts: [1, 3],
    arc: { ki: [0], sho: [1, 2], ten: [3], ketsu: [4] },
    teaches: 'Asas sobre o abismo (quem voa pousa e devolve a forma) e tocha no escuro (a luz troca de mão).',
    twist: 'A grade separa a dupla, mas não a luz: a tocha passa por ela. No fim, um ilumina para o outro voar.',
    points: [
      {
        id: 'c4_abismo',
        kind: 'passe',
        screen: 1,
        fast: 'Abismo de 10 tiles: o morcego voa, pousa e joga as asas de volta; o outro voa.',
        slow: 'A alavanca do lado de lá (tile 18) acende três pedras azuis sobre o abismo; se as asas sumirem, reaparecem no tile 2.',
        slowCostS: [5, 15],
        exitLine: 15,
        mandatoryPass: true,
      },
      {
        id: 'c4_breu',
        kind: 'passe',
        screen: 2,
        fast: 'Quem tem a tocha (luz de 300 px) fica e ilumina; o outro atravessa os vãos e recebe a tocha para iluminar a volta.',
        slow: 'Cada um enxerga 140 px em volta; as tochas de parede (tiles 6, 13 e 18) acendem ao encostar e ficam acesas.',
        slowCostS: [5, 15],
        exitLine: 17,
      },
      {
        id: 'c4_grade',
        kind: 'segura_porta',
        screen: 3,
        fast: 'Um segura a placa do tile 8 e joga a tocha pela grade; o outro cruza o vão no claro e pisa a do tile 16.',
        slow: 'Placa do tile 3 e as tochas de parede dos tiles 12 e 17, sem passe nenhum.',
        slowCostS: [5, 15],
        exitLine: 15,
      },
      {
        id: 'c4_chave',
        kind: 'passe',
        screen: 4,
        fast: 'A tocha na beira mostra a chave no pilar; o morcego a leva ao alto (h3,5) e joga as asas de volta; o outro voa.',
        slow: 'As asas que se perdem reaparecem nos dois lados; a tocha de parede da beira (tile 4) também mostra o pilar.',
        slowCostS: [5, 20],
        exitLine: 12,
        mandatoryPass: true,
      },
      {
        id: 'c4_porta',
        kind: 'botao_duplo',
        screen: 4,
        fast: 'Placa do tile 13 para um, do tile 16 para o outro; chave na porta do tile 18.',
        slow: 'Sem perigo nenhum no alto: a dupla troca de lugar com calma.',
        slowCostS: [0, 5],
        exitLine: 15,
      },
    ],
    formSources: [
      { at: [1, 2, 0], item: 'wing' },
      { at: [2, 4, 0], item: 'torch' },
      { at: [3, 5, 0], item: 'torch' },
      { at: [4, 2, 0], item: 'torch' },
      { at: [4, 3, 0], item: 'wing' },
      { at: [4, 14, 3.5], item: 'wing' },
    ],
    parS: 160,
    maxS: 320,
  },
  coop_boss: {
    id: 'coop_boss',
    starts: [1, 3],
    arc: { ki: [1], sho: [1], ten: [1], ketsu: [1] },
    teaches: 'Frente defendida: um prende a atenção (de frente, aparando), o outro bate nas costas; trocam sozinhos.',
    twist: 'Parte 2: a investida troca os lados da dupla; parte 3: o pisão solta uma pedra sobre cada um.',
    points: [
      {
        id: 'cb_frente',
        kind: 'passe',
        screen: 1,
        fast: 'O osso (gnoll) fica com quem está nas costas do troll; depois da investida os lados trocam e a forma muda de mão.',
        slow: 'Sem forma também fecha (lança e bolota dão 1); sozinho só nas viradas/fim de investida, ~4× mais lento.',
        slowCostS: [20, 60],
        exitLine: 0,
      },
    ],
    formSources: [{ at: [1, 16, 2], item: 'bone' }],
    parS: 150,
    maxS: 360,
  },
};

/** Trilha de cada fase do coop (a GameScene lê no modo coop; a luta do troll troca para 'boss'). */
export const COOP_MUSIC: Record<CoopLevelKey, Track> = { coop_1: 'minas', coop_2: 'lagoa', coop_3: 'minas', coop_4: 'minas', coop_boss: 'mare' };

/** O chefe da v1 (o `coopboss.ts` lê daqui onde entra e para onde olha). */
export const COOP_BOSS: { level: CoopLevelKey; screen: number; char: EnemyId; tile: number; facing: 1 | -1; playerTiles: [number, number] } = {
  level: 'coop_boss',
  screen: 1,
  char: 'troll_swamp',
  tile: 14,
  facing: -1,
  playerTiles: [3, 5],
};
