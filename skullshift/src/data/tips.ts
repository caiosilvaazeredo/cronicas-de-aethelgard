/**
 * Dicas, curiosidades e boatos das telas de carregamento. Os boatos são pistas sutis da lore
 * (o Xamã e os "fragmentos" da coroa): nada é dito com todas as letras.
 */
export type TipKind = 'DICA' | 'CURIOSIDADE' | 'BOATO';

export interface Tip {
  kind: TipKind;
  /** {0}: a tecla ou o botão que solta a RESERVA. */
  text: string;
  /** Texto de quem joga com o dedo (ou por gestos), quando é outro. */
  touch?: string;
  /** Só aparece nas telas desta área (id de areas.ts). Sem área: aparece em qualquer lugar. */
  area?: string;
}

export const TIPS: Tip[] = [
  // ---------- dicas de jogo ----------
  { kind: 'DICA', text: 'ATACAR bem na hora do golpe inimigo: CONTRA! Quebra a defesa e devolve tiros.' },
  { kind: 'DICA', text: 'A defesa só protege a frente. Cuidado com quem vem por trás.' },
  { kind: 'DICA', text: 'Agachado, PEGAR guarda o item na RESERVA em vez de transformar.' },
  { kind: 'DICA', text: '{0} solta o item da RESERVA: ele cai do céu.', touch: 'Toque na caixa RESERVA: o item guardado cai do céu.' },
  { kind: 'DICA', text: 'Pegou outro item transformado? A forma antiga vai para a RESERVA, se couber.' },
  { kind: 'DICA', text: 'Ao renascer, o item da RESERVA cai perto de você.' },
  { kind: 'DICA', text: 'Para correr: 2× na direção e segure. Há plataformas que só se alcançam assim.' },
  { kind: 'DICA', text: 'PULAR de novo no ar: pulo duplo. O segundo é um pouco mais baixo.' },
  { kind: 'DICA', text: 'Morcegos e abelhas voam: segure PULAR no ar.' },
  { kind: 'DICA', text: 'Tubarões nadam: ▼ mergulha, PULAR salta para fora.' },
  { kind: 'DICA', text: 'Item jogado no chão pisca antes de sumir. Pegue logo ou perca a chance.' },
  { kind: 'DICA', text: 'Cada fase de chave esconde 3 presentes. Explore antes de abrir a porta.' },
  { kind: 'DICA', text: 'Caixotes boiam: na maré alta, viram plataforma.' },
  { kind: 'DICA', text: 'Gêiser borbulhando avisa antes de explodir. Espere o fogo passar.' },
  { kind: 'DICA', text: 'Elites são maiores e usam armadura: um golpe só não basta.' },
  { kind: 'DICA', text: 'Chefes avisam antes de atacar. Observe primeiro, ataque depois.' },
  { kind: 'DICA', text: 'Na pausa dá para mudar a música, o tremor da tela e as cores.' },
  { kind: 'DICA', text: 'No escuro, fique perto das tochas: a luz mostra o caminho.' },
  { kind: 'DICA', text: 'Folhas de lírio afundam devagar. Não pare em cima delas.' },
  { kind: 'DICA', text: 'Pontes de teia rompem se você ficar parado. Atravesse correndo.' },
  { kind: 'DICA', text: 'No versus, derrube o rival e corra para o lado dele. Chegou ao fim, venceu.' },
  { kind: 'DICA', text: 'Inimigos, presentes e fases dão ouro. Gaste no Empório, no mapa do mundo.' },
  { kind: 'DICA', text: 'Osso Teimoso, do Empório: transformado, o golpe fatal só desfaz a forma.' },
  { kind: 'CURIOSIDADE', text: 'A dona do Empório é uma ovelha que responde por placas. E cobra caro.' },
  { kind: 'BOATO', text: 'Dizem que a ovelha do Empório já conhecia a caveira antes da praia.' },
  // ---------- curiosidades ----------
  { kind: 'CURIOSIDADE', text: 'Toda a música do jogo é tocada pelo próprio código, sem arquivo de áudio.' },
  { kind: 'CURIOSIDADE', text: 'A caveira vira 11 criaturas. E faz piada na primeira vez de cada uma.' },
  { kind: 'CURIOSIDADE', text: 'Gnolls roem ossos antigos. Por isso o osso deles transforma a caveira.' },
  { kind: 'CURIOSIDADE', text: 'O Minotauro Rubro martela há tanto tempo que a lava em volta esfriou.' },
  { kind: 'CURIOSIDADE', text: 'Os gnomos plantam uma bolota por visitante expulso. O bosque é enorme.' },
  { kind: 'CURIOSIDADE', text: 'Goblins das minas pintam as tochas de azul quando acham ouro. Fogo azul = veio rico.' },
  { kind: 'CURIOSIDADE', text: 'Os arpões dos tubarões vêm de navios afundados. Alguns têm nome gravado.' },
  { kind: 'CURIOSIDADE', text: 'Os Príncipes morcego e abelha brigam desde que nasceram no mesmo ninho.' },
  { kind: 'CURIOSIDADE', text: 'Lagartos trocam de pele uma vez por ano e guardam a velha como troféu.' },
  { kind: 'CURIOSIDADE', text: 'O Diabrete Gigante já foi pequeno. Comeu brasa demais.' },
  { kind: 'CURIOSIDADE', text: 'Ovelhas são o único animal que nenhum rei conseguiu domar. Só obedecem a placas.' },
  { kind: 'CURIOSIDADE', text: 'A Aranha-Rainha tece um casulo novo a cada lua. Ninguém sabe o que ela guarda neles.' },
  // ---------- boatos (pistas sutis) ----------
  { kind: 'BOATO', text: 'Dizem que o Xamã nunca saiu da ilha central. Nem para buscar um fragmento.' },
  { kind: 'BOATO', text: 'Os velhos da pradaria juram: antes dos reis, a ilha do meio não tinha céu escuro.' },
  { kind: 'BOATO', text: 'Uma coroa partida em nove? Os reis sempre disseram que guardavam outra coisa.' },
  { kind: 'BOATO', text: 'Toda vez que um rei cai, alguém jura ouvir uma corrente arrebentando ao longe.' },
  { kind: 'BOATO', text: 'O Xamã conhece o nome de cada rei. Mas nunca diz o próprio.' },
  { kind: 'BOATO', text: 'Há quem diga que a caveira já teve rosto. E casa. E alguém esperando por ela.' },
  { kind: 'BOATO', text: '"Fragmento" é uma palavra estranha para algo que pulsa como um coração.' },
  // ---------- por área ----------
  { kind: 'DICA', area: 'mare', text: 'Caranguejos carregam chaves. Acerte um e a chave cai.' },
  { kind: 'BOATO', area: 'mare', text: 'O farol das ilhas acende sozinho quando um rei cai. Ninguém mora lá.' },
  { kind: 'DICA', area: 'pradaria', text: 'Estouro da manada: suba no alto e espere passar.' },
  { kind: 'CURIOSIDADE', area: 'pradaria', text: 'O moinho da pradaria mói ossos, não trigo. Os Gnolls acham isso normal.' },
  { kind: 'DICA', area: 'lagoa', text: 'Lagartos venenosos cospem em arco. Chegue perto pelo alto.' },
  { kind: 'DICA', area: 'teias', text: 'Aranhas penduradas descem quando você passa embaixo. Passe correndo.' },
  { kind: 'DICA', area: 'forja', text: 'A lava sobe em ondas. Fique de olho na crista brilhante.' },
  { kind: 'DICA', area: 'bosque', text: 'Cogumelos grandes são molas. Peso em cima da placa abre portões.' },
  { kind: 'DICA', area: 'minas', text: 'Nas minas o teto desaba: a poeira caindo avisa onde a pedra vai cair.' },
  { kind: 'DICA', area: 'ceu', text: 'O vento te leva para cima. Segure PULAR no alto e plane até a outra ilha.' },
  { kind: 'DICA', area: 'reino', text: 'No voo, a montaria depende do acordo com os Príncipes: morcego ou abelha.' },
  { kind: 'BOATO', area: 'centro', text: 'As paredes do santuário têm marcas de dentro para fora.' },
];

/** Embaralha as dicas (as da área primeiro, misturadas com as gerais). */
export function tipsFor(area?: string): Tip[] {
  const local = TIPS.filter((t) => area && t.area === area);
  const general = TIPS.filter((t) => !t.area);
  const mix = (a: Tip[]) => a.map((t) => [Math.random(), t] as const).sort((x, y) => x[0] - y[0]).map(([, t]) => t);
  return [...mix(local).slice(0, 1), ...mix(general)];
}
