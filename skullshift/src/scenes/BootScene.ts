import { watchLoader } from '../game/health';
import Phaser from 'phaser';
import { loadFx } from '../game/fx';
import { BEASTS, RAW_CHARS, deferActions, installLazy, registerLazy } from '../game/lazytex';
import { MENU_BLD } from '../game/bld';
import { makeShamanOrb } from '../game/sheets';
import { variantTasks } from '../game/variants';
import { makeSeaArt, makeSeaTiles } from '../game/seaart';
import { makeFieldArt, makeFieldTiles } from '../game/fieldart';
import { makeKingShark } from '../game/sharkart';
import { makeGnollKing } from '../game/gnollart';
import { makeKings } from '../game/kingsart';
import { makeBossFx, makeCocoon, makeLavaWave, makePuzzleArt, makeHauntArt, makeHauntBackdrop, makeMapMansion, makeLavaTextures, makeMapVolcano, makeSmoke, makeTorch, makeVolcanoBackdrop, Px } from '../ui/pixelart';
import { makeProps } from '../ui/props';
import { FONT, H, W } from '../config';
import { loadingVignette, tipCard } from '../ui/loading';
import { CHARS, type CharId } from '../game/characters';

/** Carrega os sprites, cria animações e gera as texturas desenhadas por código. */
export class BootScene extends Phaser.Scene {
  private t0 = 0;

  constructor() {
    super('boot');
  }

  preload(): void {
    watchLoader(this);
    // Tela de carregamento: cena animada com os personagens, dica/curiosidade e barra de ossos.
    this.t0 = Date.now();
    const HH = this.scale.height;
    const P = HH > H;
    const cy = P ? HH * 0.42 : 322;
    this.add.rectangle(0, 0, W, HH, 0x0e1a2b).setOrigin(0);
    this.add.text(W / 2, P ? HH * 0.2 : 110, 'SKULLSHIFT', { fontFamily: FONT, fontSize: P ? '110px' : '72px', color: '#fff7dc', stroke: '#10223a', strokeThickness: 12 }).setOrigin(0.5);
    loadingVignette(this, W / 2, cy, P ? 1100 : 760, { scale: P ? 1.3 : 1 });
    tipCard(this, W / 2, P ? HH * 0.62 : 510, P ? 1120 : 900, undefined, P ? 1.5 : 1);
    const by = P ? HH * 0.76 : 628;
    this.add.rectangle(W / 2, by, 424, 26, 0x10223a).setStrokeStyle(3, 0xfff7dc, 0.8);
    const bar = this.add.rectangle(W / 2 - 206, by, 0, 14, 0xffe066).setOrigin(0, 0.5);
    const pct = this.add.text(W / 2, by + 34, 'CARREGANDO 0%', { fontFamily: FONT, fontSize: '18px', color: '#9fb4c8' }).setOrigin(0.5);
    // Baixar arquivos é 75% da barra; os outros 25% são as artes geradas em etapas (create).
    const show = (p: number) => {
      bar.width = 412 * p;
      pct.setText(`CARREGANDO ${Math.round(p * 100)}%`);
    };
    this.load.on('progress', (p: number) => show(p * 0.75));
    this.prep = (p: number) => show(0.75 + p * 0.25);

    this.load.setPath('assets');
    for (const id of Object.keys(CHARS) as CharId[]) {
      const d = CHARS[id];
      const fs = { frameWidth: d.frame, frameHeight: d.frame };
      // Bichos só de algumas fases: cada fase baixa os seus (só o retrato vem agora).
      if (BEASTS.includes(id)) {
        this.load.image(`${id}_avatar`, `chars/${id}_avatar.png`);
        continue;
      }
      // Minotauro (e Troll): desenho original com outro nome (o encolhido sai dele sob demanda).
      if (RAW_CHARS.includes(id)) {
        for (const p of ['idle', 'run', 'attack', 'guard', 'dead'] as const) if (p === 'idle' || p === 'run' || p === 'attack' || d[p]) this.load.spritesheet(`${id}_raw_${p}`, `chars/${id}_${p}.png`, fs);
        this.load.image(`${id}_avatar`, `chars/${id}_avatar.png`);
        continue;
      }
      this.load.spritesheet(`${id}_idle`, `chars/${id}_idle.png`, fs);
      this.load.spritesheet(`${id}_run`, `chars/${id}_run.png`, fs);
      // Ataque, defesa, queda e golpe das criaturas principais: depois do menu (lazytex: queueActions).
      if (deferActions(id)) {
        this.load.image(`${id}_avatar`, `chars/${id}_avatar.png`);
        continue;
      }
      if (d.attackSheets) for (const p of d.attackSheets) this.load.spritesheet(p.key, `chars/${p.key}.png`, fs);
      else this.load.spritesheet(`${id}_attack`, `chars/${id}_attack.png`, fs);
      // Folhas extras: defesa, morte e golpe sofrido (a defesa do esqueleto é carregada à parte).
      if (id !== 'skull') for (const part of ['guard', 'dead', 'hit'] as const) if (d[part]) this.load.spritesheet(`${id}_${part}`, `chars/${id}_${part}.png`, fs);
      if (id !== 'villager') this.load.image(`${id}_avatar`, `chars/${id}_avatar.png`);
    }
    // Free Pack: construções (mapa do mundo e cenários), pedras e arbustos animados.
    // (Só as do menu; as outras telas baixam as suas no próprio preload: game/bld.ts.)
    for (const k of MENU_BLD) this.load.image(k, `bld/${k.slice(4)}.png`);
    for (let i = 1; i <= 4; i++) {
      this.load.image(`stone${i}`, `terrain/stone${i}.png`);
      this.load.spritesheet(`bush${i}`, `terrain/bush${i}.png`, { frameWidth: 128, frameHeight: 128 });
    }
    this.load.spritesheet('tiles_meadow', 'terrain/tiles_meadow.png', { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('skull_guard', 'chars/skull_guard.png', { frameWidth: 192, frameHeight: 192 });
    this.load.spritesheet('bone', 'chars/bone.png', { frameWidth: 64, frameHeight: 64 });
    this.load.image('harpoon', 'chars/harpoon.png');

    this.load.spritesheet('tilemap', 'terrain/tilemap.png', { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('tiles_cave', 'terrain/tiles_cave.png', { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('tiles_sky', 'terrain/tiles_sky.png', { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('tiles_volcano', 'terrain/tiles_volcano.png', { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('acorn', 'chars/acorn.png', { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('water_rocks', 'terrain/water_rocks.png', { frameWidth: 64, frameHeight: 64 });
    // Outras três pedras na água (com espuma animada), sorteadas junto com a primeira.
    for (let i = 2; i <= 4; i++) this.load.spritesheet(`water_rocks${i}`, `terrain/water_rocks${i}.png`, { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('bush', 'terrain/bush.png', { frameWidth: 128, frameHeight: 128 });
    for (let i = 1; i <= 8; i++) this.load.image(`cloud_0${i}`, `terrain/cloud_0${i}.png`);
    this.load.image('skull_spike', 'terrain/skull_spike.png');
    this.load.image('bones', 'terrain/bones.png');
    this.load.spritesheet('tree', 'terrain/tree.png', { frameWidth: 192, frameHeight: 256 });
    // Árvores e tocos de cada mundo (game/level.ts: setDecoArea).
    for (let i = 2; i <= 4; i++) {
      this.load.spritesheet(`tree${i}`, `terrain/tree${i}.png`, { frameWidth: 192, frameHeight: 256 });
      this.load.image(`stump${i}`, `terrain/stump${i}.png`);
    }
    this.load.image('dead_tree', 'terrain/dead_tree.png');
    // Construções do Enemy Pack usadas como decoração (algumas animadas).
    this.load.spritesheet('x_fish_hut', 'extra/fish_hut.png', { frameWidth: 192, frameHeight: 192 });
    this.load.image('x_pirate_tower', 'extra/pirate_tower.png');
    this.load.spritesheet('x_goblin_hut', 'extra/goblin_hut.png', { frameWidth: 768, frameHeight: 256 });
    this.load.image('x_gnome_hut', 'extra/gnome_hut.png');
    this.load.image('x_gnome_tower', 'extra/gnome_tower.png');
    this.load.spritesheet('x_cave_mouth', 'extra/cave_mouth.png', { frameWidth: 192, frameHeight: 192 });
    this.load.image('rock1', 'terrain/rock1.png');
    // Recursos (Tiny Swords): ferramentas das habilidades, presentes e objetos das fases de chave.
    for (const k of ['tool_hammer', 'tool_axe', 'tool_sword', 'tool_pickaxe', 'meat', 'wood', 'gold', 'gold_stone', 'gold_stone_big', 'stump']) this.load.image(k, `res/${k}.png`);
    this.load.spritesheet('sheep_idle', 'res/sheep_idle.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('sheep_move', 'res/sheep_move.png', { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet('res_tree', 'res/tree.png', { frameWidth: 192, frameHeight: 192 });
    this.load.image('rock2', 'terrain/rock2.png');
    this.load.image('stump', 'terrain/stump.png');
    // (O logo só aparece nos créditos: é baixado lá, no preload da CreditsScene.)
    // Silhueta do controle (tela Como jogar): fica fora de assets/ porque é arte própria.
    this.load.svg('xbox', '../ui/xbox-controller.svg', { width: 960, height: 640 });
    this.load.svg('keyboard_sil', '../ui/keyboard.svg', { width: 1120, height: 480 });

    this.load.spritesheet('splash', 'fx/splash.png', { frameWidth: 192, frameHeight: 192 });
    this.load.spritesheet('dust', 'fx/dust.png', { frameWidth: 64, frameHeight: 64 });
    loadFx(this.load);
    this.load.spritesheet('transform', 'fx/transform.png', { frameWidth: 192, frameHeight: 192 });
    this.load.spritesheet('shaman_idle', 'chars/shaman_idle.png', { frameWidth: 192, frameHeight: 192 });
    this.load.spritesheet('shaman_attack', 'chars/shaman_attack.png', { frameWidth: 192, frameHeight: 192 });
    this.load.spritesheet('water_foam', 'terrain/water_foam.png', { frameWidth: 192, frameHeight: 192 });
  }

  private prep?: (p: number) => void;

  create(): void {
    // Gera as artes em etapas, algumas por quadro, para a animação do carregamento não congelar.
    this.runTasks([
      () => {
        for (const id of Object.keys(CHARS) as CharId[]) {
          if (RAW_CHARS.includes(id) || BEASTS.includes(id)) continue; // sob demanda (lazytex)
          const d = CHARS[id];
          this.anim(`${id}_idle`, d.idle.n, d.idle.fps, -1);
          this.anim(`${id}_run`, d.run.n, d.run.fps, -1);
          if (deferActions(id)) continue;
          if (d.attackSheets) {
            // Ataque montado de várias folhas, em sequência.
            this.anims.create({
              key: `${id}_attack`,
              frames: d.attackSheets.flatMap((p) => this.anims.generateFrameNumbers(p.key, { start: 0, end: p.n - 1 })),
              frameRate: d.attack.fps,
              repeat: 0,
            });
          } else this.anim(`${id}_attack`, d.attack.n, d.attack.fps, 0);
          if (d.guard && id !== 'skull') this.anim(`${id}_guard`, d.guard.n, d.guard.fps, d.guardHold ? 0 : -1);
          if (d.dead) this.anim(`${id}_dead`, d.dead.n, d.dead.fps, 0);
          if (d.hit) this.anim(`${id}_hit`, d.hit.n, d.hit.fps, 0);
        }
      },
      () => {
        this.anim('skull_guard', 7, 10, -1);
        this.anim('sheep_idle', 6, 8, -1);
        this.anim('sheep_move', 4, 10, -1);
        this.anim('res_tree', 8, 8, -1);
      },
      () => {
        this.anim('bone', 4, 16, -1);
        this.anim('water_rocks', 16, 8, -1);
        for (let i = 2; i <= 4; i++) this.anim(`water_rocks${i}`, 16, 8, -1);
        this.anim('bush', 8, 8, -1);
        for (const k of ['tree', 'tree2', 'tree3', 'tree4']) this.anim(k, 8, 8, -1);
        this.anim('splash', 9, 18, 0);
        this.anim('dust', 8, 18, 0);
        this.anim('transform', 11, 22, 0);
        this.anim('shaman_idle', 8, 10, -1);
        this.anim('shaman_attack', 10, 14, 0);
        this.anim('water_foam', 16, 10, -1);
        this.anim('x_fish_hut', 8, 8, -1);
        // Moita-mola: a moita do Free Pack recolorida para rosa (folhas verdes → rosa, mesmo brilho).
        pinkSheet(this, 'bush1', 'bush_pink', 128);
        this.anim('bush_pink', 8, 8, -1);
        this.anim('x_goblin_hut', 4, 6, -1);
        this.anim('x_cave_mouth', 8, 8, -1);
      },
      () => {
        // Fundos de cenário, reis e blocos de chão: gerados só quando uma fase/tela pede
        // (ver lazytex.ts). Antes eram ~42 MB feitos ao abrir.
        registerLazy('sky', ['sky'], [], () => this.makeSky(), true);
        registerLazy('cavesky', ['cave_bg', 'sky_high', 'drop'], [], () => this.makeCaveAndHighSky());
        registerLazy('volcano_bg', ['volcano_bg'], [], () => this.registry.set('volcanoCraters', makeVolcanoBackdrop(this, 'volcano_bg', W, H).craters));
        registerLazy('lava_wave', ['lava_wave'], ['lava_wave'], () => makeLavaWave(this));
        registerLazy('sea_tiles', ['tiles_ship', 'tiles_sand'], [], () => makeSeaTiles(this));
        registerLazy('field_tiles', ['tiles_mine', 'tiles_forest', 'tiles_swamp', 'tiles_prairie'], [], () => makeFieldTiles(this));
        const king = (n: string) => ['idle', 'run', 'attack'].map((p) => `king_${n}_${p}`);
        registerLazy('king_shark', king('shark'), king('shark'), () => makeKingShark(this));
        registerLazy('king_gnoll', king('gnoll'), king('gnoll'), () => makeGnollKing(this));
        const kings = ['gnome', 'torchgob', 'lizard'].flatMap(king);
        registerLazy('kings', kings, kings, () => makeKings(this));
        registerLazy('haunt_bg', ['haunt_bg'], [], () => makeHauntBackdrop(this, 'haunt_bg', W, H));
      },
      () => {
        this.anim('acorn', 4, 14, -1);
      },
      () => {
        this.makeShield();
      },
      () => {
        this.makeSpear();
      },
      () => {
        this.makeCrest();
      },
      () => {
        this.makeNewItems();
      },
      () => {
        this.makePixelWebs();
      },
      () => {
        this.makeBubble();
      },
      () => {
        this.makeGuardArc();
      },
      () => {
        this.makeVolcano();
      },
      () => {
        makeTorch(this);
      },
      () => {
        makeCocoon(this);
      },
      () => {
        makeBossFx(this);
      },
      () => {
        makePuzzleArt(this);
      },
      ...variantTasks(this),
      () => {
        makeShamanOrb(this);
      },
      () => {
        for (let i = 1; i <= 4; i++) this.anim(`bush${i}`, 8, 8, -1);
      },
      () => {
        this.makeVillagerAvatar();
      },
      () => {
        makeFieldArt(this);
      },
      () => {
        makeSeaArt(this);
      },
      () => {
        makeHauntArt(this);
      },
      () => {
        makeMapMansion(this, 'map_mansion');
      },
      () => {
        this.makeSpark();
      },
      () => {
        this.makeConfetti();
      },
      () => {
        this.makeAura();
      },
      () => {
        this.makePuff();
      },
      () => {
        this.makeWindAndWaves();
      },
    ]);
  }

  /** Roda as etapas com um orçamento de tempo por quadro (40 ms: menos quadros perdidos no
   *  celular; a animação fica a ~25 quadros/s só nesse trecho) e avança a barra; no fim, vai ao menu. */
  private runTasks(tasks: Array<() => void | Array<() => void>>): void {
    let i = 0;
    const step = () => {
      const t = performance.now();
      while (i < tasks.length && (performance.now() - t < 40 || i === 0)) {
        const more = tasks[i++]();
        if (more) tasks.splice(i, 0, ...more);
      }
      this.prep?.(i / tasks.length);
      if (i < tasks.length) this.time.delayedCall(0, step);
      // Fica pelo menos um instante para dar tempo de ver a animação e ler a dica.
      else {
        // Daqui em diante, variações, poses agachadas, nado e chefes são gerados sob demanda.
        installLazy(this);
        this.time.delayedCall(Math.max(0, 2600 - (Date.now() - this.t0)), () => this.scene.start('menu'));
      }
    };
    this.time.delayedCall(0, step);
  }


  /** Retrato do aldeão (o pacote não tem): o rosto recortado do primeiro quadro, ampliado. */
  private makeVillagerAvatar(): void {
    const src = this.textures.get('villager_idle').getSourceImage() as HTMLImageElement;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 62, 56, 68, 68, 0, 0, 256, 256);
    this.textures.addCanvas('villager_avatar', c);
  }

  private anim(key: string, n: number, fps: number, repeat: number): void {
    this.anims.create({
      key,
      frames: this.anims.generateFrameNumbers(key, { start: 0, end: n - 1 }),
      frameRate: fps,
      repeat,
    });
  }

  /**
   * Céu em degradê como no mockup: verde-água no topo, azul-noite no horizonte. O degradê só
   * muda de cima para baixo: a textura tem 1 px de largura e quem usa estica para a tela toda
   * (mesma imagem, com uma fração da memória).
   */
  private makeSky(): void {
    const tex = this.textures.createCanvas('sky', 1, H)!;
    const ctx = tex.getContext();
    const g = ctx.createLinearGradient(0, 0, 0, 500);
    g.addColorStop(0, '#59e3b5');
    g.addColorStop(0.3, '#4bb8b0');
    g.addColorStop(0.55, '#3f86a8');
    g.addColorStop(0.8, '#244a6c');
    g.addColorStop(1, '#16263f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1, H);
    tex.refresh();
  }

  /** Escudo redondo de madeira (para quem não tem animação de defesa). */
  private makeShield(): void {
    const g = this.make.graphics({}, false);
    g.fillStyle(0x1d1a2b);
    g.fillEllipse(12, 17, 22, 32);
    g.fillStyle(0x8a5a35);
    g.fillEllipse(12, 17, 17, 27);
    g.fillStyle(0x6b4126);
    g.fillRect(11, 4, 2, 26);
    g.fillStyle(0x9fb7b9);
    g.fillCircle(12, 17, 4);
    g.generateTexture('shield', 24, 34);
    g.destroy();
  }

  /** Lança caída no chão (item que vira o Goblin Lanceiro). */
  private makeSpear(): void {
    const g = this.make.graphics({}, false);
    const outline = 0x1d1a2b;
    g.fillStyle(outline);
    g.fillRect(4, 29, 46, 6);
    g.fillTriangle(48, 25, 62, 32, 48, 39);
    g.fillStyle(0x4f7a5a);
    g.fillRect(5, 30, 44, 4);
    g.fillStyle(0x3b5c46);
    g.fillRect(5, 33, 44, 1);
    g.fillStyle(0xbfd6d0);
    g.fillTriangle(49, 27, 60, 32, 49, 37);
    g.fillStyle(0x7fa39b);
    g.fillTriangle(49, 32, 60, 32, 49, 37);
    g.fillStyle(0xd1a35c);
    g.fillRect(44, 29, 3, 6);
    g.generateTexture('spear_item', 64, 64);
    g.destroy();
  }

  /** Texturas de movimento: rajada de vento, folha, cristas de onda e estrela (tontura). */
  private makeWindAndWaves(): void {
    // Rajada em pixel 3× (1 fileira): 3 degraus de alpha (0,3 / 0,6 / 0,95) e ponta branca cheia.
    const streakPx = (key: string, n: number) => {
      if (this.textures.exists(key)) this.textures.remove(key);
      const t = this.textures.createCanvas(key, n * 3, 3)!;
      const c = t.getContext();
      const a1 = Math.round(n * 0.3), a2 = Math.round(n * 0.55);
      for (let i = 0; i < n; i++) {
        const a = i >= n - 2 ? 1 : i < a1 ? 0.3 : i < a2 ? 0.6 : 0.95;
        c.fillStyle = `rgba(255,255,255,${a})`;
        c.fillRect(i * 3, 0, 3, 3);
      }
      t.refresh();
    };
    streakPx('streak', 30);
    streakPx('streak_sm', 14);

    // Folha em pixel 2× (5×3): 2 verdes e a nervura clara.
    const lf = new Px(5, 3);
    lf.rect(1, 0, 3, 1, 0x7ccf4f);
    lf.rect(0, 1, 5, 1, 0x7ccf4f);
    lf.rect(1, 2, 3, 1, 0x3f9a46);
    lf.set(0, 2, 0x3f9a46);
    lf.rect(1, 1, 3, 1, 0xd8f08a);
    lf.set(4, 1, 0x3f9a46);
    lf.toTexture(this, 'leaf', 2);

    const g = this.make.graphics({}, false);

    // Água em pixel art (sem arcos): reflexos de luz retos e curtos, de comprimentos variados,
    // às vezes em dupla, com um fio mais escuro embaixo de alguns (dá a sensação de ondulação
    // plana, como a água do Tiny Swords). Ladrilho que se repete sem emenda.
    const waves = this.textures.createCanvas('waves', 256, 96)!;
    const wc = waves.getContext();
    let seedW = 11;
    const rw = () => (seedW = (seedW * 16807) % 2147483647) / 2147483647;
    const dash = (x: number, y: number, len: number, color: string) => {
      wc.fillStyle = color;
      for (let i = 0; i < len; i += 2) wc.fillRect((x + i) % 256, y, 2, 2);
    };
    for (let k = 0; k < 26; k++) {
      const x = Math.floor(rw() * 128) * 2;
      const y = 4 + Math.floor(rw() * 44) * 2;
      const len = 4 + Math.floor(rw() * 14) * 2;
      dash(x, y, len, 'rgba(225,246,255,0.85)');
      if (rw() < 0.45) dash(x + 4, y + 4, Math.max(4, len - 8), 'rgba(225,246,255,0.5)');
      if (rw() < 0.5) dash(x + 2, y + 2, Math.max(4, len - 4), 'rgba(20,90,160,0.35)');
    }
    waves.refresh();

    // Linha d'água em pixel art: espuma ondulada (degraus de 2 px) com uma faixa clara embaixo.
    const top = this.textures.createCanvas('water_top', 128, 28)!;
    const tc = top.getContext();
    for (let x = 0; x < 128; x += 2) {
      const y = 10 + Math.round((Math.sin((x / 128) * Math.PI * 4) * 3 + Math.sin((x / 128) * Math.PI * 2 + 1) * 1.5) / 2) * 2;
      tc.fillStyle = 'rgba(255,255,255,0.95)';
      tc.fillRect(x, y, 2, 3);
      tc.fillStyle = 'rgba(255,255,255,0.45)';
      tc.fillRect(x, y + 3, 2, 4);
      tc.fillStyle = 'rgba(255,255,255,0.18)';
      tc.fillRect(x, y + 7, 2, 6);
    }
    // Bolhinhas de espuma soltas.
    tc.fillStyle = 'rgba(255,255,255,0.9)';
    for (const [x, y] of [[14, 4], [52, 2], [90, 6], [118, 3]]) tc.fillRect(x, y, 3, 3);
    top.refresh();

    // Profundidade: mais claro perto da superfície, mais escuro no fundo.
    const grad = this.textures.createCanvas('water_grad', 4, 256)!;
    const gc = grad.getContext();
    const gg = gc.createLinearGradient(0, 0, 0, 256);
    gg.addColorStop(0, 'rgba(255,255,255,0.26)');
    gg.addColorStop(0.3, 'rgba(255,255,255,0)');
    gg.addColorStop(0.55, 'rgba(8,30,80,0)');
    gg.addColorStop(1, 'rgba(8,30,80,0.42)');
    gc.fillStyle = gg;
    gc.fillRect(0, 0, 4, 256);
    grad.refresh();

    this.makeStar();
    g.destroy();
  }

  /**
   * Estrela de tontura (16×16, pixel 2×): 5 pontas em tons de cinza claro com contorno de tinta,
   * luz em cima à esquerda e sombra embaixo à direita. Quem usa tinge de amarelo (`setTint`),
   * e os tons de cinza viram os 3 tons de amarelo.
   */
  private makeStar(): void {
    const ink = 0x1d1a2b;
    const p = new Px(8, 8);
    // ponta de cima, braços, corpo e as duas pernas
    p.rect(3, 1, 2, 2, 0xe2e2e2);
    p.rect(1, 3, 6, 2, 0xe2e2e2);
    p.rect(2, 5, 4, 1, 0xe2e2e2);
    p.set(2, 6, 0xe2e2e2);
    p.set(5, 6, 0xe2e2e2);
    // luz (cima/esquerda) e sombra (baixo/direita)
    p.set(3, 1, 0xffffff);
    p.set(3, 2, 0xffffff);
    p.set(1, 3, 0xffffff);
    p.set(2, 3, 0xffffff);
    p.set(6, 4, 0xa8a8a8);
    p.set(5, 5, 0xa8a8a8);
    p.set(5, 6, 0xa8a8a8);
    p.outline(ink);
    pxLayers(this, 'star', 16, 16, 2, [[p, 1]]);
  }

  /**
   * Fumaça (64×64, pixel 3×): três pufes de pixel em tons claros neutros (luz em cima à esquerda,
   * sombra embaixo à direita), sem contorno preto, como a poeira do Particle FX. Clara para aceitar o tint.
   */
  private makePuff(): void {
    const p = new Px(21, 21);
    const lobes: Array<[number, number, number]> = [[10, 12, 6], [6, 9, 4], [14, 8, 5]];
    for (const [x, y, r] of lobes) p.disc(x, y, r, 0xc9c6c4);
    for (const [x, y, r] of lobes) p.disc(x - 1, y - 1, r - 1, 0xe6e3dd);
    for (const [x, y, r] of lobes) p.disc(x - 2, y - 2, Math.max(1, r - 3), 0xffffff);
    // sombra na barriga de baixo à direita
    for (let y = 0; y < 21; y++)
      for (let x = 0; x < 21; x++) if (p.get(x, y) !== -1 && p.get(x, y + 1) === -1 && x > 5) p.set(x, y, 0x9a969a);
    pxLayers(this, 'puff', 64, 64, 3, [[p, 1]]);
  }

  /**
   * Brilho branco (110×110, pixel 3×) em 4 anéis sólidos com alpha em degrau (por anel, não por pixel),
   * na grade de pixel. Tingido com a cor de quem brilha, quase sempre em ADD.
   */
  private makeAura(): void {
    const rings: Array<[number, number]> = [[17, 0.18], [14, 0.36], [10, 0.62], [6, 0.95]];
    pxLayers(this, 'aura', 110, 110, 3, rings.map(([r, a]) => {
      const p = new Px(36, 36);
      p.disc(18, 18, r, 0xffffff);
      return [p, a] as [Px, number];
    }));
  }

  private makeConfetti(): void {
    const g = this.make.graphics({}, false);
    g.fillStyle(0xffffff);
    g.fillRect(0, 0, 10, 6);
    g.generateTexture('confetti', 10, 6);
    g.destroy();
  }

  /** Crista do lagarto (item que vira o Lagarto): leque verde com bordas douradas e pontas. */
  /** Fundo da caverna (estalactites) e céu alto (fase 3), mais a gota que pinga. */
  private makeCaveAndHighSky(): void {
    const cave = this.textures.createCanvas('cave_bg', W, H)!;
    const c = cave.getContext();
    const g = c.createLinearGradient(0, 0, 0, 520);
    g.addColorStop(0, '#0b1d24');
    g.addColorStop(0.6, '#163a44');
    g.addColorStop(1, '#0f2a32');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    // Estalactites (silhuetas penduradas do teto) em duas camadas.
    const rnd = new Phaser.Math.RandomDataGenerator(['stalactites']);
    for (const [color, maxH] of [['#1e4a55', 260], ['#0e252d', 170]] as const) {
      c.fillStyle = color;
      for (let x = -20; x < W; x += rnd.between(40, 90)) {
        const w = rnd.between(30, 70);
        const h = rnd.between(60, maxH);
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x + w, 0);
        c.quadraticCurveTo(x + w * 0.65, h * 0.6, x + w / 2, h);
        c.quadraticCurveTo(x + w * 0.35, h * 0.6, x, 0);
        c.fill();
      }
    }
    cave.refresh();

    // Também só muda de cima para baixo: 1 px de largura, esticado por quem usa.
    const sky = this.textures.createCanvas('sky_high', 1, H)!;
    const k = sky.getContext();
    const sg = k.createLinearGradient(0, 0, 0, H);
    sg.addColorStop(0, '#7fd3ff');
    sg.addColorStop(0.55, '#a9e2ff');
    sg.addColorStop(1, '#e3f6ff');
    k.fillStyle = sg;
    k.fillRect(0, 0, 1, H);
    sky.refresh();

    const d = this.make.graphics({}, false);
    d.fillStyle(0xbfe9ff).fillEllipse(3, 6, 5, 10);
    d.generateTexture('drop', 6, 12);
    d.destroy();
  }

  /**
   * Teias em pixel art (linhas de 1px com contorno escuro, como o resto do jogo):
   * 'web_px' para o teto da caverna e 'web_item' para o item.
   */
  private makePixelWebs(): void {
    // Cores: contorno, fio claro (raios), fio escuro (voltas), orvalho, brilho do orvalho.
    type WebPal = [string, string, string, string, string];
    const draw = (key: string, w: number, h: number, cx: number, cy: number, radius: number, rings: number[], pal: WebPal) => {
      if (this.textures.exists(key)) this.textures.remove(key);
      const tex = this.textures.createCanvas(key, w, h)!;
      const c = tex.getContext();
      const px = new Set<string>();
      const spokePx = new Set<string>();
      const line = (x0: number, y0: number, x1: number, y1: number) => {
        x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
        const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
        let err = dx + dy;
        for (;;) {
          px.add(`${x0},${y0}`);
          if (x0 === x1 && y0 === y1) break;
          const e2 = 2 * err;
          if (e2 >= dy) { err += dy; x0 += sx; }
          if (e2 <= dx) { err += dx; y0 += sy; }
        }
      };
      const spokes = 8;
      const pt = (i: number, r: number) => {
        const a = (i / spokes) * Math.PI * 2 + 0.2;
        return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.85];
      };
      for (let i = 0; i < spokes; i++) {
        const [x, y] = pt(i, radius);
        line(cx, cy, x, y);
      }
      for (const k of px) spokePx.add(k);
      for (const r of rings) {
        for (let i = 0; i < spokes; i++) {
          const [x0, y0] = pt(i, r);
          const [x1, y1] = pt(i + 1, r * 0.92);
          line(x0, y0, x1, y1);
        }
      }
      // Contorno escuro (vizinhos de cada pixel de seda), depois a seda clara por cima.
      c.fillStyle = pal[0];
      for (const k of px) {
        const [x, y] = k.split(',').map(Number);
        c.fillRect(x - 1, y - 1, 3, 3);
      }
      // Raios no tom claro, voltas no tom escuro (2 tons de seda).
      for (const k of px) {
        const [x, y] = k.split(',').map(Number);
        c.fillStyle = spokePx.has(k) ? pal[1] : pal[2];
        c.fillRect(x, y, 1, 1);
      }
      // Gotinhas de orvalho (2×2 com 1 px de brilho em cima à esquerda).
      for (let i = 0; i < spokes; i += 2) {
        const [x, y] = pt(i, rings[1] ?? rings[0]);
        c.fillStyle = pal[3];
        c.fillRect(Math.round(x), Math.round(y), 2, 2);
        c.fillStyle = pal[4];
        c.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
      tex.refresh();
    };
    // Teto da caverna: família turquesa das teias de fundo, contorno frio (não o mais claro da cena).
    draw('web_px', 112, 84, 56, 36, 50, [12, 24, 37], ['#2a3a44', '#d6e6ea', '#9fbcc4', '#d6e6ea', '#ffffff']);
    draw('web_item', 64, 64, 32, 32, 27, [8, 16, 24], ['#1d1a2b', '#eef6f8', '#eef6f8', '#9fe3ff', '#9fe3ff']);
  }

  /**
   * Escudo de energia em meia-lua (quem não tem escudo no sprite): um arco só na frente do
   * corpo, virado para a direita (vira junto com o personagem). Defende só o que vem de frente.
   * Pixel 3× (72×140): faixa em degraus com 3 tons de cinza claro (o `setTint` dá a cor),
   * contorno de tinta por fora e brilho de 1 pixel em cada ponta.
   */
  private makeGuardArc(): void {
    const ink = 0x1d1a2b;
    const p = new Px(24, 46);
    // centro do arco fora da textura, à esquerda (mesma curva do desenho antigo, em pixels de 3)
    const cx = -11.3;
    const cy = 23;
    const lim = 0.72;
    for (let y = 0; y < 46; y++)
      for (let x = 0; x < 24; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (Math.abs(Math.atan2(dy, dx)) > lim) continue;
        const d = Math.hypot(dx, dy);
        if (d >= 31.5 && d < 32.5) p.set(x, y, 0xffffff);
        else if (d >= 29.5 && d < 31.5) p.set(x, y, 0xd8d8d8);
        else if (d >= 28.5 && d < 29.5) p.set(x, y, 0xa8a8a8);
      }
    p.outline(ink);
    // brilho nas pontas (o último pixel de cada ponta)
    for (const sy of [1, -1]) {
      const a = sy * (lim - 0.04);
      p.set(cx + Math.cos(a) * 30.5 - 0.5, cy + Math.sin(a) * 30.5 - 0.5, 0xffffff);
    }
    pxLayers(this, 'guard_arc', 72, 140, 3, [[p, 1]], 0, 1);
  }

  /**
   * Bolha d'água (128×128, pixel 8×, usada a ~0,12 = pixel de 1 px na tela): anel claro,
   * miolo translúcido e brilho de 2 pixels em cima à esquerda.
   */
  private makeBubble(): void {
    const core = new Px(16, 16);
    core.disc(8, 8, 5, 0xffffff);
    const ring = new Px(16, 16);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot(x - 8, y - 8);
        if (d > 5.2 && d <= 7) ring.set(x, y, d > 6.4 && x + y > 18 ? 0xa8c8dc : 0xf2fbff);
      }
    ring.set(5, 4, 0xffffff);
    ring.set(4, 5, 0xffffff);
    ring.set(5, 5, 0xffffff);
    pxLayers(this, 'bubble', 128, 128, 8, [[core, 0.25], [ring, 1]]);
  }

  /** Fundo do vulcão e o chifre do Minotauro. */
  private makeVolcano(): void {
    // (O fundo do vulcão é gerado sob demanda: ver registerLazy.)
    makeSmoke(this);
    makeLavaTextures(this);
    this.anims.create({ key: 'lava_bubble', frames: [0, 1, 2, 3, 4, 5].map((frame) => ({ key: 'lava_bubble', frame })), frameRate: 11 });
    makeMapVolcano(this, 'map_volcano');
    makeProps(this);

    const h = this.make.graphics({}, false);
    h.fillStyle(0x1d1a2b);
    h.fillPoints([{ x: 10, y: 54 }, { x: 22, y: 30 }, { x: 40, y: 14 }, { x: 56, y: 8 }, { x: 46, y: 20 }, { x: 34, y: 36 }, { x: 28, y: 58 }], true);
    h.fillStyle(0xeee3c8);
    h.fillPoints([{ x: 14, y: 52 }, { x: 25, y: 31 }, { x: 41, y: 17 }, { x: 52, y: 11 }, { x: 43, y: 21 }, { x: 31, y: 37 }, { x: 25, y: 54 }], true);
    h.fillStyle(0xc9b88f).fillRect(14, 46, 12, 6);
    h.generateTexture('horn_item', 64, 64);
    h.destroy();
  }

  /** Itens das fases 2 e 3: teia, asa, tocha, favo de mel e brasa. */
  private makeNewItems(): void {
    const ink = 0x1d1a2b;
    const g = this.make.graphics({}, false);
    // Teia (Aranha)
    g.lineStyle(4, ink).strokeCircle(32, 32, 22).strokeCircle(32, 32, 12);
    g.lineStyle(2, 0xf2f2f2);
    g.strokeCircle(32, 32, 22).strokeCircle(32, 32, 12);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      g.lineStyle(4, ink).lineBetween(32, 32, 32 + Math.cos(a) * 26, 32 + Math.sin(a) * 26);
      g.lineStyle(2, 0xf2f2f2).lineBetween(32, 32, 32 + Math.cos(a) * 26, 32 + Math.sin(a) * 26);
    }
    g.generateTexture('web_item', 64, 64);
    g.clear();
    // Asa (Morcego): membrana roxa com pontas
    const wing = [8, 24, 30, 12, 56, 18, 50, 30, 42, 26, 36, 38, 28, 30, 18, 40];
    g.fillStyle(ink).fillPoints(wing.reduce<Phaser.Types.Math.Vector2Like[]>((acc, v, i) => (i % 2 ? (acc[acc.length - 1].y = v + 2, acc) : [...acc, { x: v, y: 0 }]), []), true);
    g.fillStyle(0x7a57a8).fillPoints(wing.reduce<Phaser.Types.Math.Vector2Like[]>((acc, v, i) => (i % 2 ? (acc[acc.length - 1].y = v, acc) : [...acc, { x: v, y: 0 }]), []), true);
    g.lineStyle(2, 0x4a3470).lineBetween(30, 14, 30, 30).lineBetween(30, 14, 44, 26);
    g.generateTexture('wing_item', 64, 64);
    g.clear();
    // Tocha (Goblin da Tocha)
    g.fillStyle(ink).fillRect(27, 26, 10, 32);
    g.fillStyle(0x8a5a35).fillRect(29, 28, 6, 28);
    g.fillStyle(ink).fillCircle(32, 20, 12);
    g.fillStyle(0xff9f1c).fillCircle(32, 20, 10);
    g.fillStyle(0xffe066).fillCircle(32, 23, 6);
    g.fillStyle(0xff9f1c).fillTriangle(24, 18, 40, 18, 32, 2);
    g.generateTexture('torch_item', 64, 64);
    g.clear();
    // Favo de mel (Abelhão)
    const hex = (cx: number, cy: number, r: number, color: number) => {
      const pts = [];
      for (let i = 0; i < 6; i++) pts.push({ x: cx + Math.cos((i * Math.PI) / 3) * r, y: cy + Math.sin((i * Math.PI) / 3) * r });
      g.fillStyle(color).fillPoints(pts, true);
    };
    for (const [x, y] of [[24, 24], [40, 24], [32, 38], [16, 38], [48, 38]]) {
      hex(x, y, 10, ink);
      hex(x, y, 8, 0xf2c230);
      hex(x, y - 1, 4, 0xffe28a);
    }
    g.generateTexture('honey_item', 64, 64);
    g.clear();
    // Brasa (Diabrete): chama viva
    g.fillStyle(ink).fillCircle(32, 38, 15).fillTriangle(17, 36, 47, 36, 32, 6);
    g.fillStyle(0xe5533d).fillCircle(32, 38, 13).fillTriangle(20, 36, 44, 36, 32, 10);
    g.fillStyle(0xff9f1c).fillCircle(32, 41, 9).fillTriangle(25, 40, 39, 40, 32, 20);
    g.fillStyle(0xffe066).fillCircle(32, 44, 5);
    g.generateTexture('ember_item', 64, 64);
    g.destroy();
  }

  private makeCrest(): void {
    const g = this.make.graphics({}, false);
    const cx = 32;
    const cy = 44;
    const ink = 0x1d1a2b;
    const spikes = 7;
    // pontas brancas
    for (let i = 0; i < spikes; i++) {
      const a = Math.PI + (Math.PI * i) / (spikes - 1);
      const x = cx + Math.cos(a) * 30;
      const y = cy + Math.sin(a) * 30;
      g.fillStyle(ink).fillCircle(x, y, 4.5);
      g.fillStyle(0xf4efe6).fillCircle(x, y, 3);
    }
    g.fillStyle(ink).slice(cx, cy, 28, Math.PI, 0, false).fillPath();
    g.fillStyle(0xd8c24a).slice(cx, cy, 25, Math.PI, 0, false).fillPath();
    g.fillStyle(0x3f9a46).slice(cx, cy, 21, Math.PI, 0, false).fillPath();
    g.lineStyle(2, 0xd8c24a, 1);
    for (let i = 1; i < spikes - 1; i++) {
      const a = Math.PI + (Math.PI * i) / (spikes - 1);
      g.lineBetween(cx, cy, cx + Math.cos(a) * 21, cy + Math.sin(a) * 21);
    }
    g.fillStyle(ink).fillCircle(cx, cy, 6);
    g.fillStyle(0x7ccf4f).fillCircle(cx, cy, 4);
    g.generateTexture('crest_item', 64, 64);
    g.destroy();
  }

  /** Faísca (16×16, pixel 2×): estrela de 4 pontas com miolo branco e pontas cinza (aceita o tint). */
  private makeSpark(): void {
    const p = new Px(8, 8);
    p.rect(3, 0, 2, 8, 0xcfcfcf);
    p.rect(0, 3, 8, 2, 0xcfcfcf);
    p.rect(2, 2, 4, 4, 0xe8e8e8);
    p.rect(3, 3, 2, 2, 0xffffff);
    p.set(3, 1, 0xffffff);
    p.set(1, 3, 0xffffff);
    pxLayers(this, 'spark', 16, 16, 2, [[p, 1]]);
  }
}

/** Copia uma folha trocando os tons verdes por rosa (mantém o claro/escuro de cada pixel). */
function pinkSheet(scene: Phaser.Scene, src: string, dst: string, frame: number): void {
  if (scene.textures.exists(dst)) return;
  const img = scene.textures.get(src).getSourceImage() as HTMLImageElement;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const id = ctx.getImageData(0, 0, c.width, c.height);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i] / 255;
    const g = d[i + 1] / 255;
    const b = d[i + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    // Só o que é verde (folhas); contorno e sombras escuras ficam.
    if (g < r || g < b || max - min < 0.08) continue;
    const l = (max + min) / 2;
    const col = Phaser.Display.Color.HSLToColor(0.9, 0.75, Math.min(0.85, l * 1.15));
    d[i] = col.red;
    d[i + 1] = col.green;
    d[i + 2] = col.blue;
  }
  ctx.putImageData(id, 0, 0);
  scene.textures.addSpriteSheet(dst, c as unknown as HTMLImageElement, { frameWidth: frame, frameHeight: frame });
}

/**
 * Desenha camadas de `Px` (cada uma com o seu alpha, sólido por camada: sem degradê) numa
 * textura de tamanho fixo, ampliadas em `sc`, centradas (ou deslocadas por ox/oy).
 */
function pxLayers(scene: Phaser.Scene, key: string, w: number, h: number, sc: number, layers: Array<[Px, number]>, ox?: number, oy?: number): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  for (const [p, a] of layers) {
    ctx.globalAlpha = a;
    p.draw(ctx, ox ?? Math.floor((w - p.w * sc) / 2), oy ?? Math.floor((h - p.h * sc) / 2), sc);
  }
  ctx.globalAlpha = 1;
  tex.refresh();
}
