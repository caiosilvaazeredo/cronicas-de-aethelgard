/**
 * Texto do modo coop "O Elo Partido" (ver docs/coop/HISTORIA.md e docs/coop/GDD-COOP.md).
 *
 * História paralela: na noite em que a caveira acorda, Pico (goblin batedor de lança) e Bolota
 * (gnoma de funda) acham um elo de corrente caído do céu na fronteira entre os dois reinos.
 * O elo pesa como pedra na mão de um só e fica leve na mão dos dois. Ninguém diz o que ele é.
 *
 * Regras do cânone (não quebrar): nunca dizer que os reis são selos; o Xamã não fala com a dupla e
 * aparece uma vez só, de longe (cena 'v' em coop_3); Ossian não fala; nada de memórias de Ossian,
 * Vila da Ponte, Feira das Lanternas ou finais.
 *
 * Este arquivo não importa nada de propósito: o arquiteto liga depois (falas passam por tr()
 * na hora de mostrar, como as de beats.ts/lore.ts).
 *
 * Falas curtas (~90 letras). Pico fala de "tu", rápido e exagerado; Bolota fala de "você",
 * conta tudo (dívidas, passos, bolotas) e desconfia de tudo.
 */

/** Quem fala no coop. 'dupla' = os dois juntos (balão entre eles). */
export type CoopSpeaker = 'pico' | 'bolota' | 'dupla' | 'troll';

export const COOP_SPEAKER_NAME: Record<CoopSpeaker, string> = {
  pico: 'Pico',
  bolota: 'Bolota',
  dupla: 'Pico e Bolota',
  troll: 'Troll do Vau',
};

/**
 * Falas dentro das fases, no formato de beats.ts: [cenário, quem, texto].
 *   'p' = Pico (balão sobre o jogador que é o Pico)
 *   'b' = Bolota (balão sobre o jogador que é a Bolota)
 *   'd' = os dois (balão entre eles)
 *   'v' = visão de longe: sem balão de personagem; legenda curta no alto da tela enquanto algo
 *         aparece no horizonte (usada uma vez só, em coop_3, para o Xamã e a caveira pequena)
 *   Falante relativo (C1/C5, rodada 4): quem é decide a cena no momento do gatilho.
 *   'x' = quem jogou a forma ('pass') / quem foi na frente ('split', 'apart' e 'arrive': o de maior x)
 *   'f' = quem pegou a forma ('pass') / quem ficou para trás ('split', 'apart' e 'arrive')
 * 4º campo opcional, o gatilho (padrão 'arrive'):
 *   'arrive' = quando a câmera chega no cenário (como sempre foi)
 *   'pass'   = depois do primeiro passe pego neste cenário
 *   'split'  = quando os dois estão separados neste cenário (vivos, a COOP_SPLIT_PX ou mais um do outro) e o
 *              da frente está numa forma; o falante é lido na hora da fala
 *   'apart'  = como 'split', mas sem exigir forma: basta os dois vivos a COOP_SPLIT_PX ou mais um do outro
 *   'held'   = o casulo de coop_3: a de 'f' sai no aviso (ele está descendo sobre quem ficou) e a de 'x' depois
 *              que prendeu; 'x' = quem vai voltar, 'f' = o preso
 *   'freed'  = o parceiro soltou o preso (alavanca, golpe no casulo ou passe). Se abriu sozinho, não sai
 *   'lift'   = no cenário do casulo, quem subiu jogou a forma para quem ficou embaixo (caminho sem casulo);
 *              'x' = quem jogou
 *   Texto por personagem: uma fala de 'x' ou 'f' pode ser { pico, bolota } em vez de uma só para os dois; sai a de
 *   quem fala na hora (Pico: "tu", rápido, exagerado; Bolota: "você", conta tudo).
 *   Uma fala com gatilho que não aconteceu até a câmera sair do cenário é descartada.
 * Cenários de 0 a 3 (toda fase do coop tem pelo menos 4).
 */
export type CoopBeatKind = 'p' | 'b' | 'd' | 'v' | 'x' | 'f';
export type CoopBeatOn = 'arrive' | 'pass' | 'split' | 'apart' | 'held' | 'freed' | 'lift';
/** A mesma fala na voz de cada um. */
export type CoopVoices = Readonly<Record<'pico' | 'bolota', string>>;
export type CoopBeat =
  | [screen: number, kind: 'p' | 'b' | 'd' | 'v', text: string, on?: CoopBeatOn]
  | [screen: number, kind: 'x' | 'f', text: string | CoopVoices, on?: CoopBeatOn];

export const COOP_BEAT_SPEAKER: Record<CoopBeatKind, CoopSpeaker | null> = {
  p: 'pico',
  b: 'bolota',
  d: 'dupla',
  v: null,
  x: null,
  f: null,
};

export type CoopLevelId = 'coop_1' | 'coop_2' | 'coop_3' | 'coop_4' | 'coop_boss';

export const COOP_LEVEL_IDS: CoopLevelId[] = ['coop_1', 'coop_2', 'coop_3', 'coop_4', 'coop_boss'];

export const COOP_BEATS: Record<CoopLevelId, CoopBeat[]> = {
  // Ato 1 — A Toca da Fronteira: passe de forma, degrau, reanimar. De rivais a trégua.
  coop_1: [
    [0, 'p', 'Larga o elo, gnomo! Eu vi primeiro!'],
    [0, 'b', 'Viu primeiro, eu peguei primeiro. E você está pisando no meu pé.'],
    [1, 'p', 'Quem derruba o bicho vira ele. Ei... e se eu jogar isso pra tu?'],
    [1, 'f', { pico: 'Ha! Agora o bicho sou eu! Tô feio? Tô LINDO.', bolota: '...Ah. Agora eu sou o bicho. Que nojo. Que útil.' }, 'pass'],
    [2, 'b', 'Sobe na minha cabeça. Uma vez. Estou contando.'],
    [2, 'p', 'Tu é baixinha, mas é um degrau ótimo!'],
    [3, 'p', 'Goblin não volta pra buscar ninguém. Regra da mina.'],
    [3, 'b', 'Então anota aí: gnomo volta. E você me deve uma.'],
  ],

  // Ato 2 — O Vau da Maré: um segura, o outro passa. A trégua vira hábito (e cada um tem um plano).
  coop_2: [
    [0, 'b', 'O vau só abre na maré baixa. Um segura o portão, o outro passa. Simples.'],
    [0, 'p', 'Eu passo! ...Não, espera, quem segura não molha o pé? Eu seguro!'],
    [1, 'p', 'Tu empurra o caixote, eu subo, tu sobe em mim. Viu? Tenho cérebro.'],
    [1, 'b', 'Teve uma ideia. Uma. Vou anotar a data.'],
    [2, 'f', { pico: 'A maré tá voltando! Joga a forma pra cá! Eu nado igual pedra!', bolota: 'A maré está voltando. Você aí, eu aqui. Me passa a forma. Agora.' }, 'split'],
    [2, 'x', { pico: 'Pegou? Pegou! Somos bons nisso. Não conta pra ninguém.', bolota: 'Um passe, um acerto. Somos bons nisso. Esse eu não anoto.' }, 'pass'],
    [3, 'p', 'Quando chegar na mina, o Rei Goblin vai me dar uma tocha só minha.'],
    [3, 'b', 'Quando chegar na vila, o Rei Gnomo... Pera. Os dois reis querem o elo?'],
  ],

  // Ato 2 (fim) — A Mata das Teias: a aranha troca de lado sob pressão; Pico volta por Bolota.
  coop_3: [
    [0, 'b', 'Teia em tudo. O elo esfriou aqui. Ele não gosta deste lugar.'],
    [0, 'p', 'Elo não gosta de nada, é um pedaço de ferro! ...Esfriou mesmo.'],
    [1, 'p', 'Fica com a aranha, tu tá do lado das teias! Não, me devolve! Toma de novo!'],
    [1, 'f', { pico: 'Passou, voltou, passou! Já nem sei qual perna é minha!', bolota: 'Passou, voltou, passou. E eu aqui, contando oito pernas.' }, 'pass'],
    [2, 'f', { pico: 'Ei! O que é isso no teto? Vai na frente, eu...', bolota: 'Um casulo. Em cima de mim. Vai na frente, eu...' }, 'held'],
    [2, 'x', { pico: 'Cala a boca que eu tô voltando. Regra nova da mina: goblin volta.', bolota: 'Fica aí que eu já volto. Gnomo volta, lembra? Estava anotado.' }, 'held'],
    [2, 'f', { pico: 'Tu voltou! ...Tá. Da próxima quem volta é o goblin. Anota aí!', bolota: 'Você voltou. Risquei uma dívida sua. Uma.' }, 'freed'],
    [2, 'x', { pico: 'Achou que eu ia te largar aí? Goblin volta. Ou joga a aranha!', bolota: 'Gnomo volta. Ou manda a aranha, que dá no mesmo. Anotei.' }, 'lift'],
    [3, 'v', 'Lá longe, do outro lado da ilha...'],
    [3, 'b', 'Você viu? Lá longe. Alguém de roxo. E um... esqueleto andando?'],
    [3, 'p', 'Não vi nada. Ninguém viu nada. Anda, que o troll fica pra lá.'],
  ],

  // Ato 2 (ponte) — A Fenda sem Lua: a "tocha só minha" (coop_2, coop_3) aparece, e Pico aprende a jogá-la.
  coop_4: [
    [0, 'b', 'Doze morcegos. Treze. Não caem porque não param de bater as asas.'],
    [0, 'p', 'Então eu viro morcego e também não paro! O que pode dar errado?'],
    [1, 'b', 'Isso ninguém pula. Um voa, POUSA, e só depois joga as asas de volta.'],
    [1, 'f', 'Peguei as asas! Me espera aí que é a minha vez!', 'pass'],
    [2, 'p', 'Olha lá! Uma TOCHA! Minha! Só minha, finalmente!'],
    [2, 'f', 'Agora sim dá pra ver o chão. Vem, eu ilumino!', 'pass'],
    [3, 'b', 'A grade segura a gente. Mas a luz passa. E uma tocha também.'],
    [3, 'p', 'Tocha só minha, pra quê? Eu no claro e tu no escuro não presta.', 'pass'],
  ],

  // Ato 3 — O Troll do Vau: "só passa um". A dupla recusa. (Falas de luta em COOP_BOSS.)
  coop_boss: [
    [0, 'b', 'O Vau Fundo. A ponte caiu, só sobrou o troll. E ele cobra pedágio.'],
    [0, 'p', 'Pedágio de quê? A gente não tem nada! ...Fora o elo.'],
  ],
};

/** Uma fala de capítulo (tela antes da fase), como Line de lore.ts. */
export interface CoopLine {
  who: CoopSpeaker;
  /** Pico à esquerda, Bolota à direita; o troll à direita. 'dupla' fica no meio. */
  side: 'left' | 'right' | 'center';
  text: string;
}

export interface CoopChapter {
  /** Nome curto no mapa do coop. */
  title: string;
  /** Uma frase sobre o lugar (mapa). */
  blurb: string;
  lines: CoopLine[];
}

const P = (text: string): CoopLine => ({ who: 'pico', side: 'left', text });
const B = (text: string): CoopLine => ({ who: 'bolota', side: 'right', text });
const D = (text: string): CoopLine => ({ who: 'dupla', side: 'center', text });
const T = (text: string): CoopLine => ({ who: 'troll', side: 'right', text });

/** Abertura do modo (antes do mapa, na primeira vez). A noite em que o céu estalou. */
export const COOP_INTRO: CoopChapter = {
  title: 'O Elo Partido',
  blurb: 'Na noite em que o céu estalou, uma coisa caiu na fronteira.',
  lines: [
    P('Sentinela Pico, reino dos goblins, relatório: o céu fez CREC. E caiu um troço.'),
    B('Sentinela Bolota, reino dos gnomos: caiu do meu lado da fronteira. É meu.'),
    P('A fronteira é aquela pedra! E a pedra é minha também!'),
    B('Um elo de corrente. Quente. ...E pesado demais. Não consigo levantar sozinha.'),
    P('Sai, deixa eu. ...Tá, também não. Segura aí do teu lado.'),
    D('...Ficou leve.'),
    B('Leve para dois, pedra para um. Isso não é normal.'),
    P('Nada hoje é normal. Bora levar pra alguém que saiba o que é. Junto. Só hoje.'),
  ],
};

/** Capítulos por fase (tela antes de entrar), na ordem de COOP_LEVEL_IDS. */
export const COOP_CHAPTERS: Record<CoopLevelId, CoopChapter> = {
  coop_1: {
    title: 'A Toca da Fronteira',
    blurb: 'Túneis rasos onde goblins e gnomos fingem que não se veem.',
    lines: [
      P('A toca liga os dois lados. Goblin cava, gnomo tapa. Faz cem anos.'),
      B('Noventa e oito. E quem tapa direito somos nós.'),
      P('Desde que o elo caiu, quem derruba um bicho fica com a cara dele. Percebeu?'),
      B('Percebi. E percebi que dá para passar a cara para o outro. Não me olha assim.'),
    ],
  },
  coop_2: {
    title: 'O Vau da Maré',
    blurb: 'Pedras que só aparecem quando o mar respira para fora.',
    lines: [
      B('O elo puxa para lá. Para o meio da ilha, onde o céu é mais escuro.'),
      P('Meio da ilha? Ninguém vai pro meio da ilha. Nem goblin. Nem gnomo.'),
      B('Depois do vau tem a mata, e depois da mata, o troll. Dizem que ele cobra pedágio.'),
      P('Troll? Fácil. Tu distrai, eu fujo. ...Brincadeira. Mais ou menos.'),
    ],
  },
  coop_3: {
    title: 'A Mata das Teias',
    blurb: 'Uma mata onde as aranhas tecem de um lado ao outro do caminho.',
    lines: [
      P('Confissão: eu ia levar o elo pro meu rei. Ganhar uma tocha só minha.'),
      B('Confissão: eu ia levar para o meu. Ganhar uma cadeira na mesa das contas.'),
      P('Mas o elo não fica leve na mão de rei nenhum. Só na nossa.'),
      B('Então ninguém leva escondido. Combinado? Combinado. Anotei.'),
    ],
  },
  coop_4: {
    title: 'A Fenda sem Lua',
    blurb: 'Um rasgo fundo entre a mata e o vau, onde nem a lua entra.',
    lines: [
      B('Antes do vau tem a fenda. Não está em mapa nenhum. Agora sei por quê.'),
      P('Isso é mina velha de goblin! Meu avô perdeu a tocha dele aí dentro.'),
      B('Perdeu a tocha. Dentro do escuro. Anotei: é de família.'),
      P('Ri não! Se eu achar, é minha. Uma tocha só minha!'),
    ],
  },
  coop_boss: {
    title: 'O Troll do Vau',
    blurb: 'O único caminho para o meio. E um troll que só deixa passar um.',
    lines: [
      T('Pedágio. Uma coisa brilhante. Ou um de vocês. Só passa um.'),
      P('Só um? Então tá. Pode ir, Bolota. ...Tô brincando! Tô brincando!'),
      B('Ele defende a frente. Um prende a atenção, o outro bate nas costas.'),
      D('Passa os dois. Ou não passa ninguém.'),
    ],
  },
};

/**
 * Falas do chefe durante a luta. Disparam pelas 3 partes da barra (boss.ts): ao entrar, ao
 * perder a primeira parte, ao perder a segunda, e na derrota.
 * `reply` é a resposta da dupla (quem fala: o jogador que deu o último golpe, ou 'dupla').
 */
export interface CoopBossLines {
  intro: CoopLine[];
  phase2: CoopLine[];
  phase3: CoopLine[];
  defeat: CoopLine[];
}

export const COOP_BOSS: CoopBossLines = {
  intro: [
    T('Troll olha pra frente. Sempre pra frente. Ninguém passa por trás do troll.'),
    P('Ele só olha pra quem bate de frente! Eu seguro, tu bate atrás!'),
  ],
  phase2: [
    T('Dois? Troll não sabe contar até dois. Troll fica bravo.'),
    B('Ele abaixa a cabeça e corre. Pulo duplo quando chegar perto!'),
  ],
  phase3: [
    T('A ponte caiu porque todo mundo brigava em cima dela. Troll ficou pra cobrar.'),
    P('A gente brigou o caminho todo também! Mas não em cima da ponte!'),
  ],
  defeat: [
    T('Hum. Dois que não largam um do outro. Troll nunca viu. Passa.'),
    D('Passamos!'),
  ],
};

/**
 * Final da v1 (depois do troll): o elo esfria, algo estala longe, e o elo aponta o meio.
 * Gancho para a continuação (Santuário). O som de corrente partindo é o mesmo do mapa do mundo,
 * sem explicar nada.
 */
export const COOP_ENDING: CoopChapter = {
  title: 'Do Outro Lado do Vau',
  blurb: 'Lá longe, no meio da ilha, o céu continua escurecendo.',
  lines: [
    B('Ouviu? Lá longe. Um estalo, igual ao da noite em que o elo caiu.'),
    P('O elo tremeu. E agora aponta reto pro meio da ilha.'),
    B('Toma, segura sozinho um instante.'),
    P('Pedra! Pedra! Pega de volta! ...Pronto. Leve de novo.'),
    B('Então é isso. Ele não é de rei nenhum. Ele quer voltar para o lugar dele.'),
    P('E o lugar dele é no meio. Onde ninguém vai.'),
    B('Eu ia fechar a nossa conta. ...Deixa aberta.'),
    D('Aberta. Junto.'),
  ],
};

/** O "Goblin volta" só paga depois que Pico vira a regra (coop_3): antes dela, sai esta no lugar. */
export const COOP_REVIVE_LATE = 'De pé! Goblin volta, lembra?';
export const COOP_REVIVE_EARLY = 'De pé! ...Passei por acaso, tá?';

/** Balão curto de quem reanima o parceiro (sorteio pelo rng do jogo, nunca Math.random). */
export const COOP_REVIVE: Record<'pico' | 'bolota', string[]> = {
  pico: ['Levanta, baixinha!', COOP_REVIVE_LATE, 'Tu me deve essa. Não, eu te devo. Sei lá!'],
  bolota: ['Levanta. Já anotei.', 'Mais uma na conta.', 'De pé, Pico. Eu não carrego elo sozinha.'],
};

/** Balão de quem recebe a forma no passe (o arco chegou). */
export const COOP_PASS: Record<'pico' | 'bolota', string[]> = {
  pico: ['Peguei!', 'Me dá isso aqui!', 'Ficou ótimo em mim.'],
  bolota: ['Recebido.', 'Na mosca.', 'Devolvo depois.'],
};

/** Os dois caíram (gasta vida da dupla). */
export const COOP_WIPE: string[] = [
  'Caímos junto. Pelo menos isso a gente faz igual.',
  'De novo. E dessa vez ninguém culpa ninguém.',
];

/** Aviso quando um chegou na borda e o outro vai ser puxado (4 s). Quem fala é quem chegou. */
export const COOP_WAIT: Record<'pico' | 'bolota', string> = {
  pico: 'Bora, Bolota! Vou te puxar!',
  bolota: 'Pico! Estou te esperando aqui na frente.',
};

/**
 * Coop online (mesmo código de sala do Versus): balões curtos para o programador usar se quiser.
 * Quem fala é o jogador que ficou na partida (ou 'dupla' no início). Nada aqui é obrigatório.
 *   start:      começo da partida online (os dois já conectados), fala da dupla
 *   drop:       o amigo caiu da conexão (fala quem ficou)
 *   back:       o amigo voltou (fala quem ficou)
 */
export const COOP_ONLINE_LINES: {
  start: string;
  drop: Record<'pico' | 'bolota', string>;
  back: Record<'pico' | 'bolota', string>;
} = {
  start: 'Cada um da sua toca, o elo no meio. Leve igual.',
  drop: {
    pico: 'Bolota? Sumiu! O elo tá virando pedra... Eu espero. Mas volta logo!',
    bolota: 'Pico sumiu. O elo pesou. Vou esperar aqui e contar os segundos.',
  },
  back: {
    pico: 'Voltou! Eu sabia. Não, eu não tava com medo.',
    bolota: 'Voltou. Contei tudo. Não vou dizer quanto. Ficou leve de novo.',
  },
};
