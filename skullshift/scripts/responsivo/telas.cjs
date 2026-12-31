// Telas auditadas: [nome, cena, dados, depois?, espera ms]. `depois` roda na página com a cena (s) e o jogo (g).
const KB = ['kb-full'], DOIS = ['kb-left', 'kb-right'];
const fase = (id, extra = {}) => ({ mode: 'story', devices: KB, fase: id, ...extra });
const ui = "const u=g.scene.getScene('ui');";
exports.TELAS = {
  menus: [
    ['titulo', 'menu', {}, null, 4500], ['modos', 'menu', { stage: 'modes' }, null, 4500], ['saves', 'slots', {}], ['saves_cheio', 'slots', {}, "import(window.__real('/src/game/progress.ts')).then((m)=>{const u=m.currentSlot();[1,2,3].forEach((n)=>m.newSlot(n,'normal'));m.useSlot(u);m.setFreePlay(true);s.scene.restart({})})"],
    ['controles', 'controls', { mode: 'story' }], ['controles_vs', 'controls', { mode: 'versus' }],
    ...[0, 1, 2, 3, 4, 5].map((i) => [`config_${i}`, 'settings', {}, `s.setTab(${i})`]),
    ['botoes', 'remap', {}], ['idioma', 'language', {}], ['creditos', 'credits', {}, null, 5000],
  ],
  // A entrada do jogo em todos os estados (as telas simples estão em `menus`, `explicacoes` e `modos`).
  entrada: [
    ['saves_vazio','slots',{},"import(window.__real('/src/game/progress.ts')).then((m)=>{[1,2,3].forEach(m.deleteSlot);s.scene.restart({})})"],['saves_um','slots',{},"import(window.__real('/src/game/progress.ts')).then((m)=>{[1,2,3].forEach(m.deleteSlot);localStorage.setItem('skullshift.save.1',JSON.stringify({completed:8,done:['first'],difficulty:'normal',seen:[],updated:1790000000000}));m.useSlot(1);s.scene.restart({})})"],['saves_fim','slots',{},"Promise.all([import(window.__real('/src/game/areas.ts')),import(window.__real('/src/data/lore.ts'))]).then(([a,l])=>{const d=a.AREAS.flatMap((x)=>x.levels);const w=(n,done,dif)=>localStorage.setItem('skullshift.save.'+n,JSON.stringify({done,difficulty:dif,seen:[],updated:1790000000000}));w(1,d.concat(Array.from({length:l.CHAPTERS.length},(_,i)=>'x'+i)),'hard');w(2,d.slice(0,26),'easy');w(3,[],'normal');s.scene.restart({});})"],['titulo_inst','menu',{},"const e=new Event('beforeinstallprompt');e.prompt=()=>{};dispatchEvent(e)"],['saves_apaga','slots',{},"s.askErase(0)"],['modos_save','menu',{stage:'modes'},"import(window.__real('/src/game/progress.ts')).then((m)=>{[1,2,3].forEach(m.deleteSlot);localStorage.setItem('skullshift.save.1',JSON.stringify({completed:8,done:['first'],difficulty:'normal',seen:[],updated:1790000000000}));m.useSlot(1);s.scene.restart({stage:'modes'})})"],
    ...[['teclado', 'story', KB], ['controle', 'story', ['pad0']], ['toque', 'story', ['touch']], ['gestos', 'story', ['gesture']], ['vs', 'versus', DOIS]]
      .map(([n, mode, devices]) => [`golpes_${n}`, 'howto', { mode, devices, more: true }, null, 1200]),
  ],
  explicacoes: [
    ['comojogar_teclado', 'howto', { mode: 'story', devices: KB }], ['comojogar_controle', 'howto', { mode: 'story', devices: ['pad0'] }],
    ['comojogar_toque', 'howto', { mode: 'story', devices: ['touch'] }], ['comojogar_gestos', 'howto', { mode: 'story', devices: ['gesture'] }],
    ['comojogar_vs', 'howto', { mode: 'versus', devices: DOIS }], ['carregando', 'loading', { next: 'nada', data: { level: 3 } }, null, 1200],
    ['historia', 'vn', { devices: KB, level: 3 }, null, 5000], ['memoria', 'memory', { n: 1 }, null, 6000],
    ['placa', 'game', fase('@placa'), "const q=s.arena?.signSpots?.[0]??s.stage?.signSpots?.[0]; if(q){const p=s.players[0];p.body?.reset(q.x+120,p.y);}", 5000],
    ['fala', 'game', fase('skyroute'), null, 7000],
    ['lembranca', 'game', fase('@placa'), "s.memoryFlash('Penas no peitoril de uma janela. Alguém dava migalhas aos pássaros.',9000)", 4000],
    ['aviso_placa', 'game', fase('@placa'), ui + "u.signText('DEFESA: segure o botão. ATACAR bem na hora do golpe: CONTRA!',9000)", 4000],
  ],
  hud: [
    ['partida', 'game', fase('@0'), null, 5000], ['partida_vs', 'game', { mode: 'versus', devices: DOIS, level: 0 }, null, 5000],
    ['pausa', 'game', fase('@0'), ui + 'u.openPause()', 4500],
    ['foto', 'game', fase('@0'), ui + 'u.openPause();u.openPhoto()', 4500], ['voo', 'game', fase('flight'), null, 5000],
    ['chefe', 'game', fase('flight'), ui + "u.showBossBar('REI DAS ABELHAS','Soberano da Colmeia',0xb0306a)", 5000],
    ['derrota', 'game', fase('@0'), ui + "u.showGoalFail('NÃO FOI DESTA VEZ','O tempo acabou antes da saída.',20000)", 4500],
    ['vitoria_vs', 'game', { mode: 'versus', devices: DOIS, level: 0 }, ui + "u.showVictory({pi:0,title:'P1 VENCEU!',sub:'Chegou ao fim do caminho'},true)", 4500],
    ['faixa', 'game', fase('@0'), ui + "u.banner('A PONTE DO MINOTAURO',9000,'Chegue ao outro lado')", 4500],
  ],
  mundo: [
    ['mundo', 'world', {}, null, 3500], ['mapa_prologo', 'map', { area: 'prologo' }, null, 3500], ['mapa_mare', 'map', { area: 'mare' }, null, 3500],
    ['vila', 'village', {}, null, 3500], ['vila_fala', 'village', {}, "s.openDialog('Ferreiro','Traga ouro das fases e eu melhoro a sua espada, a sua defesa e o seu pulo.',[{label:'MELHORAR',act(){}},{label:'AGORA NÃO',act(){}}])", 3500],
    ['vila_provas', 'village', {}, 's.trials()', 3500], ['vila_dungeons', 'village', {}, 's.dungeonList()', 3500], ['vila_ferreiro', 'village', {}, 's.smith()', 3500],
    ['emporio', 'shop', { devices: KB }, null, 3500], ['diario', 'journal', {}], ['diario_2', 'journal', { page: 1 }], ['diario_3', 'journal', { page: 2 }],
    ['dungeon', 'dungeon', {}, null, 3000], ['dungeon_sair', 'dungeon', {}, 's.askAbandon()', 3000], ['dungeon_dados', 'dungeon', {}, "s.rollPanel('ARMADILHA','Role os dados: cada acerto evita um espinho.',3,()=>'Você escapou!')", 3000],
    ['minijogo', 'minigame', { kind: 'sheep' }, null, 3500],
  ],
  modos: [
    ['coop_historia', 'coop', { stage: 'intro', devices: DOIS }, null, 4000], ['coop_dupla', 'coop', { stage: 'team', devices: DOIS }], ['coop_mapa', 'coop', { stage: 'map', devices: DOIS }],
    ['coop_partida', 'game', { mode: 'coop', devices: DOIS, coop: { level: 'coop_1', diff: 'normal' }, fase: 'coop_1' }, null, 5000],
    ['poderes', 'loadout', { devices: DOIS }], ['online', 'online', {}], ['online_sala', 'online', {}, "s.hostScreen({code:'K7QX2',onGuest(){},close(){},ready:Promise.resolve()})"], ['online_codigo', 'online', {}, 's.join()'],
    ['oficina', 'maker', {}], ['oficina_criar', 'maker', {}, 's.createDialog()'], ['oficina_codigo', 'maker', {}, 's.codeDialog()'], ['oficina_semfim', 'maker', {}, 's.endlessDialog()'],
    ['editor', 'EDITOR', {}, null, 4000],
  ],
};
// [nome, largura, altura, toque, dpr da captura]
exports.APARELHOS = [
  ['cel-deitado-pequeno', 667, 375, true, 2], ['cel-deitado', 844, 390, true, 2], ['cel-em-pe-pequeno', 320, 568, true, 2], ['cel-em-pe', 390, 844, true, 2],
  ['dobravel-em-pe', 344, 882, true, 2], ['tablet-em-pe', 768, 1024, true, 1], ['tablet-deitado', 1024, 768, true, 1],
  ['janela-quadrada', 900, 860, false, 1], ['computador', 1280, 720, false, 1], ['ultralarga', 2560, 1080, false, 1],
];
