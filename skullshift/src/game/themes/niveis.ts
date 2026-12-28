import type { Track } from '../music';

/**
 * Quais fases cada tema precisa cobrir com um jeito próprio (`levels`). Usado pelos testes e pelo
 * analisador (scripts/musica/analisar.ts). A chave é o id que o jogo passa em playMusic.
 */
export const COVER: Partial<Record<Track, string[]>> = {
  world: [],
  mare: ['shore', 'crabs', 'hightide', 'wreck', 'deck', 'undersea', 'floodgates', 'masts', 'reef', 'sharkking', 'p_mare', 'coop_boss', 'dungeon'],
  pradaria: ['road', 'key1', 'stampede', 'gun1', 'boneyard', 'farm', 'tallgrass', 'caravan', 'windmill', 'gnollking', 'p_vila', 'p_pradaria', 'vila', 'emporio', 'dungeon'],
  lagoa: ['swampedge', 'lilypads', 'swamptide', 'poisonmarsh', 'fisherman', 'deeplagoon', 'swampgun', 'mangrove', 'lizardvillage', 'lizardking', 'p_lagoa', 'coop_2', 'dungeon'],
  teias: ['cave', 'nest', 'webbridge', 'key2', 'darkcave', 'cocoons', 'webgun', 'princes', 'eggs', 'queen', 'p_teias', 'dungeon'],
  forja: ['forgegate', 'chase', 'key3', 'lavatide', 'geysers', 'forgegun', 'obsidian', 'anvil', 'magma', 'volcano', 'p_forja', 'dungeon'],
  bosque: ['woods', 'key4', 'mushrooms', 'treetops', 'key5', 'logriver', 'acorngun', 'moss', 'gnomevillage', 'gnomeking', 'p_bosque', 'dungeon'],
  minas: ['mineentry', 'gun2', 'cavein', 'darkmine', 'goldvein', 'dynamite', 'flooded', 'bluefire', 'treasury', 'goblinking', 'p_minas', 'coop_1', 'coop_3', 'dungeon'],
  ceu: ['sky', 'emberclouds', 'winds', 'meteor', 'embergun', 'firewinds', 'cloudcastle', 'skykey', 'emberbees', 'p_fogo', 'dungeon'],
  reino: ['wingsgate', 'wingcastle', 'wingkey', 'wingwinds', 'winggun', 'wingguard', 'p_asas', 'dungeon'],
  centro: ['stairs', 'mausoleum', 'doors', 'library', 'dark', 'finale'],
  boss: ['volcano', 'queen', 'princes', 'sharkking', 'gnollking', 'gnomeking', 'treasury', 'goblinking', 'lizardking', 'coop_boss'],
  final: [],
  memory: [],
  story: [],
  versus: [],
  flight: ['plane', 'skyroute', 'stormflight', 'duskflight', 'flight'],
};
