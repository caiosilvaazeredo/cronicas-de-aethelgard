/**
 * Editor de fases (manual, com arrastar e soltar). Abre por cima do jogo (HTML, não Phaser).
 *
 * Inspirado nos editores de referência (ver HANDOFF, "Editor de fases"):
 * - Super Mario Maker 2: paleta para arrastar, borracha, "multigrab" (seleção em caixa), copiar e
 *   colar, alternar na hora entre editar e jogar (Testar daqui / ✎ Voltar ao editor), código da fase;
 * - Tiled / LDtk: pincel de chão por coluna, camadas, minimapa, verificação de problemas;
 * - Lönn (Celeste): salas (cenários) que se inserem, duplicam, apagam e trocam de lugar; painel de
 *   propriedades da fase e do elemento.
 * As mudanças ficam salvas neste navegador na hora e o jogo passa a usar a fase editada.
 */
import { LEVELS } from '../game/level';
import { editMaker, getMaker, shareEd } from '../maker/store';
import { clearTrail, lastTrail, trailArm, trailDisarm, trailGrid, trailKey, type TestTrail } from './trail';
import { setMakerReturn } from '../maker/slot';
import { BACKDROP_LAYERS, BACKDROP_NAME, backdropOf, type BackdropItem, type BackdropKind } from '../game/backdrop';
import { CHARS, ITEM_TEXTURE, type ItemId } from '../game/characters';
import { VARIANTS } from '../game/variants';
import { setFreePlay } from '../game/progress';
import { soloDevices } from '../game/controls';
import {
  SCREEN_TILES, addElement, applyEditable, creatable, editableOf, groundAtEl, hasHeight, hasLength, listElements, moveElement, pristineOf, removeElement, resizeElement, screenCount, setField, writeElements, type Editable, type El, type Kind, type LevelProps,
} from './model';
import {
  MIN_SCREENS, clearScreen, copyEls, decodeLevel, deleteScreen, encodeLevel, gOf, inRect, insertScreen, moveMany, paintGround, paletteKey, paletteToggleFav, paletteTop, paletteUse, pasteEls, removeMany, sanePalette, shownH, swapScreens, type Clip, type PaletteState,
} from './tools';
import { GOALS, GOAL_KINDS, goalKey, saneGoal, type GoalKind } from './goals';
import { tr, trf } from '../i18n';
import { checkLevel, triggerOf, type Problem } from './check';
import { saneEditable } from './sane';
import { loadEdits, saveEdits, savePublished, sharedEdits } from './store';
import { DEFAULT_TARGET, layerEdits, publishDrafts, publishPlan, type RepoTarget } from './github';
import { currentTrack, playMusic, stopMusic, type Track } from '../game/music';
import { areaOfLevel } from '../game/areas';
import { LIGHTS, LIGHT_KINDS, MAKER_MUSIC, saneLight, saneMusic, type LightKind } from './mood';
import { BAG_MAX, bagAdd, bagRemove, bagRename, clipWidth, loadBag, saveBag, type BagItem } from './bag';
import { CARRY_ITEMS, CHEST_MAX, saneChest, saneFoe, wingsOk, wingsWhy, type ChestDef } from './combos';
import { Px } from '../ui/pixelart';
import { TRIGGER_ACTS, TRIGGER_ACT_KINDS, TRIGGER_DX_MAX, TRIGGER_FOES_MAX, TRIGGER_MAX, TRIGGER_TALL, TRIGGER_TEXT_MAX, saneTrigger, triggerSpots, type TriggerAct, type TriggerDef } from './triggers';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Def = (typeof LEVELS)[number];

// ------------------------------------------------------------------
// Nomes, ícones, arte
// ------------------------------------------------------------------

const KIND_NAME: Record<Kind, string> = {
  seg: 'Chão', float: 'Plataforma', deco: 'Enfeite', enemy: 'Inimigo', story: 'Item (história)', versus: 'Item (versus)', hanger: 'Aranha pendurada', sign: 'Placa',
  start: 'Início da história', vstart: 'Início do versus', secret: 'Item secreto', wind: 'Vento',
  key: 'Chave', door: 'Porta', gift: 'Presente', ladder: 'Escada', spring: 'Mola', switch: 'Alavanca de cor', block: 'Bloco colorido', stone: 'Pedra de ouro', tree: 'Árvore (machado)', sheep: 'Ovelha', crab: 'Caranguejo',
  hdoor: 'Porta (casa assombrada)', hkey: 'Chave (casa assombrada)', lever: 'Alavanca', ghost: 'Piso-fantasma', crumble: 'Piso falso', candle: 'Vela',
  trigger: 'Gatilho de área', chest: 'Baú com inimigo',
};
const KIND_ICON: Partial<Record<Kind, string>> = {
  hanger: '🕷️', sign: '🪧', start: '🚩', vstart: '🎮', secret: '🎞️', key: '🔑', door: '🚪', gift: '🎁', ladder: '🪜', spring: '🌀', switch: '🔀', block: '🟥', stone: '🪨', tree: '🌲', sheep: '🐑', crab: '🦀',
  hdoor: '🚪', hkey: '🗝️', lever: '🎚️', candle: '🕯️', wind: '💨', trigger: '⚡', chest: '🧰',
};
/** Ícone de cada ação do gatilho de área (paleta e zona no mapa). */
const TRIGGER_ICON: Record<TriggerAct, string> = { gate: '🧱', bridge: '🌉', foes: '👾', sign: '💬' };
/** Peças que só existem com um sistema da fase (quebra-cabeça, casa assombrada, Oficina): colar fora dele não vale. */
const SYSTEM_KINDS = new Set<Kind>(['gift', 'ladder', 'spring', 'switch', 'block', 'stone', 'tree', 'sheep', 'crab', 'hdoor', 'lever', 'ghost', 'crumble', 'candle', 'trigger', 'chest']);
const ITEMS: ItemId[] = ['bone', 'harpoon', 'spear', 'crest', 'web', 'wing', 'torch', 'honey', 'ember', 'acorn', 'horn'];
const ITEM_ICON: Record<ItemId, string> = { bone: '🦴', harpoon: '🔱', spear: '🗡️', crest: '🛡️', web: '🕸️', wing: '🪽', torch: '🔥', honey: '🍯', ember: '✨', acorn: '🌰', horn: '📯' };
const ITEM_NAME: Record<ItemId, string> = { bone: 'Osso', harpoon: 'Arpão', spear: 'Lança', crest: 'Crista', web: 'Teia', wing: 'Asa', torch: 'Tocha', honey: 'Mel', ember: 'Brasa', acorn: 'Bolota', horn: 'Chifre' };
const DECO: Record<string, [string, string]> = {
  tree: ['🌳', 'Árvore'], dead_tree: ['🪾', 'Árvore morta'], bush: ['🌿', 'Arbusto'], rock1: ['🪨', 'Rocha'], rock2: ['🪨', 'Rocha 2'], stone: ['🪨', 'Pedra'], stump: ['🪵', 'Toco'],
  bones: ['🦴', 'Ossos'], skull_spike: ['💀', 'Caveira na estaca'], crystal: ['💎', 'Cristal'], gold: ['🪙', 'Ouro'],
  house: ['🏠', 'Casa'], hut: ['🛖', 'Cabana'], tower: ['🗼', 'Torre'], castle: ['🏰', 'Castelo'], monastery: ['⛪', 'Mosteiro'], barracks: ['🏯', 'Quartel'], archery: ['🎯', 'Arqueiros'],
  fish_hut: ['🎣', 'Cabana de pesca'], pirate_tower: ['🏴‍☠️', 'Torre pirata'], goblin_hut: ['🛖', 'Cabana goblin'], gnome_hut: ['🍄', 'Casa de gnomo'], gnome_tower: ['🍄', 'Torre de gnomo'], cave_mouth: ['🕳️', 'Boca da caverna'],
  windmill: ['🌬️', 'Moinho'], barrel: ['🛢️', 'Barril'], gold_heap: ['💰', 'Monte de ouro'], throne: ['👑', 'Trono'], old_tree: ['🌳', 'Árvore velha'], rails: ['🛤️', 'Trilhos'],
};
/** Texturas do jogo que servem de figura para cada enfeite (a primeira que existir). */
const DECO_ART: Record<string, string[]> = {
  tree: ['tree2', 'tree1', 'res_tree'], dead_tree: ['dead_tree'], bush: ['bush1'], stone: ['stone2', 'stone1'], rock1: ['stone3', 'stone1'], rock2: ['stone4', 'stone2'], stump: ['stump2', 'stump1', 'stump'],
  skull_spike: ['skull_spike'], gold: ['gold_stone_big'], fish_hut: ['x_fish_hut'], pirate_tower: ['x_pirate_tower'], goblin_hut: ['x_goblin_hut'], gnome_hut: ['x_gnome_hut'], gnome_tower: ['x_gnome_tower'],
  cave_mouth: ['x_cave_mouth'], house: ['bld_blue_house1', 'bld_red_house1'], hut: ['bld_blue_house2', 'bld_red_house2'], tower: ['bld_blue_tower', 'bld_black_tower', 'bld_red_tower'], castle: ['bld_blue_castle', 'bld_red_castle'],
  monastery: ['bld_blue_monastery', 'bld_red_monastery'], barracks: ['bld_blue_barracks', 'bld_red_barracks'], archery: ['bld_blue_archery', 'bld_red_archery'],
  windmill: ['bld_yellow_tower', 'bld_blue_tower'], barrel: ['prop_barrel'], gold_heap: ['gold_stone_big'], throne: ['prop_throne'], old_tree: ['tree2', 'tree1', 'res_tree'],
};
const BIG_DECO = new Set(['house', 'hut', 'tower', 'castle', 'monastery', 'barracks', 'archery', 'fish_hut', 'pirate_tower', 'goblin_hut', 'gnome_tower', 'cave_mouth', 'tree', 'dead_tree', 'windmill', 'gold_heap', 'old_tree']);
const AVATAR = new Set(['bat', 'bear', 'bee', 'bombfish', 'gnoll', 'gnome', 'goblin', 'imp', 'lizard', 'minotaur', 'panda', 'pig', 'pigrider', 'pshark', 'sgnome', 'shark', 'skull', 'snake', 'spider', 'thief', 'torchgob', 'troll', 'turtle']);
const ENEMIES: string[] = [...Object.keys(CHARS).filter((c) => c !== 'skull' && c !== 'villager'), ...VARIANTS.map((v) => v.id), 'wing', 'wing_fast', 'wing_elite'];
function enemyBase(id: string): string {
  if (id.startsWith('wing')) return 'bat';
  const b = id.split('_')[0];
  return AVATAR.has(b) ? b : AVATAR.has(id) ? id : '';
}
const enemyName = (id: string) => (CHARS as any)[id]?.name ?? (VARIANTS.find((v) => v.id === id) as any)?.name ?? id.replace(/_/g, ' ');

/** Combinações (item 12): a tupla do inimigo `id` passa por `saneFoe` (asas/carrega recusados saem). */
function foeFix(els: El[], id: number): El[] {
  return els.map((x) => (x.id === id && x.kind === 'enemy' && Array.isArray(x.data) ? { ...x, data: saneFoe(x.data) } : x));
}
/** Asinha em pixel art (lado esquerdo; o direito é espelhado no CSS). Feita uma vez. */
let WING_URL: string | null = null;
function wingArt(): string {
  if (WING_URL) return WING_URL;
  const px = new Px(10, 8);
  const W = 0xf4efe2;
  const S = 0xc2b8a3;
  px.rect(6, 1, 3, 1, W);
  px.rect(4, 2, 5, 1, W);
  px.rect(1, 3, 8, 1, W);
  px.rect(2, 4, 7, 1, S);
  px.rect(3, 5, 5, 1, S);
  px.rect(5, 6, 3, 1, S);
  px.outline(0x2a2230);
  const c = document.createElement('canvas');
  c.width = px.w * 3;
  c.height = px.h * 3;
  const ctx = c.getContext('2d');
  if (ctx) px.draw(ctx, 0, 0, 3);
  return (WING_URL = c.toDataURL());
}

const TILESETS: Array<[string, string]> = [
  ['tilemap', 'Grama'], ['tiles_sand', 'Areia'], ['tiles_ship', 'Navio'], ['tiles_prairie', 'Pradaria'], ['tiles_forest', 'Bosque'], ['tiles_swamp', 'Pântano'],
  ['tiles_mine', 'Mina'], ['tiles_volcano', 'Vulcão'], ['tiles_sky', 'Céu'], ['tiles_cave', 'Caverna'], ['tiles_meadow', 'Campina'],
];
const THEMES: Array<[string, string]> = [['shore', 'Praia / campo'], ['cave', 'Caverna'], ['volcano', 'Vulcão'], ['sky', 'Céu'], ['haunted', 'Casa assombrada']];
/** Cor do chão por conjunto de tiles. */
const GROUND: Record<string, [string, string]> = {
  tilemap: ['#7cc456', '#8a5a3a'], tiles_sand: ['#f0d68a', '#c29a5a'], tiles_ship: ['#b07a4a', '#6e4428'], tiles_prairie: ['#c8d860', '#9a7a3a'], tiles_forest: ['#4f9a4a', '#5a3d2a'],
  tiles_swamp: ['#7a8a3a', '#4a4024'], tiles_mine: ['#9a8a7a', '#5a4a3a'], tiles_volcano: ['#c0503a', '#4a2a24'], tiles_sky: ['#f4f0ff', '#c8c0e8'], tiles_cave: ['#7a8aa0', '#3a4252'], tiles_meadow: ['#8fd45e', '#8a5a3a'],
};

// ------------------------------------------------------------------
// Estilo
// ------------------------------------------------------------------

const CSS = `
.ed{--bg:#1e1e1e;--pn:#2b2b2b;--pn2:#323232;--ln:#3c3c3c;--tx:#dcdcdc;--mut:#9a9a9a;--ac:#2f7bf5;position:fixed;inset:0;z-index:99999;display:grid;grid-template-columns:46px 232px minmax(0,1fr) 300px;grid-template-rows:32px 42px minmax(0,1fr) 28px;grid-template-areas:"menu menu menu menu" "opt opt opt opt" "strip lib center dock" "bot bot bot bot";padding:var(--st) var(--sr) var(--sb) var(--sl);background:var(--bg);color:var(--tx);font:13px/1.35 Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;user-select:none;-webkit-user-select:none}
.ed.nolib{grid-template-columns:46px 0 minmax(0,1fr) 300px}.ed.nolib .ed-lib{display:none}
.ed *{box-sizing:border-box}
.ed button,.ed select,.ed input,.ed textarea{font:inherit;color:inherit}
.ed-top{grid-area:menu;display:flex;align-items:center;gap:2px;padding:0 8px;background:#262626;border-bottom:1px solid #161616}
.ed-top .t{font-weight:700;color:#8fb6ff;margin-right:6px;font-size:15px}
.ed-mi{position:relative}
.ed-mb{background:none;border:0;padding:4px 9px;border-radius:5px;cursor:pointer;color:var(--tx)}
.ed-mb:hover,.ed-mi.open .ed-mb{background:#3a3a3a}
.ed-dd{display:none;position:absolute;left:0;top:calc(100% + 3px);min-width:250px;background:#2d2d2d;border:1px solid #474747;border-radius:8px;padding:5px;box-shadow:0 10px 30px rgba(0,0,0,.55);z-index:20}
.ed-mi.open .ed-dd{display:block}
.ed-di{display:flex;justify-content:space-between;gap:18px;width:100%;text-align:left;background:none;border:0;border-radius:5px;padding:5px 10px;cursor:pointer;color:var(--tx)}
.ed-di:hover{background:var(--ac);color:#fff}.ed-di .k{color:var(--mut)}.ed-di:hover .k{color:#e6efff}
.ed-dd .hd{padding:4px 10px 2px;font-size:11px;text-transform:uppercase;letter-spacing:.07em;color:var(--mut)}
.ed-dd .hr{height:1px;background:#444;margin:4px 6px}
.ed-title{flex:1;text-align:center;color:#cfcfcf;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 10px}
.ed-lvl{max-width:300px;min-width:0;height:24px}
.ed-tools{grid-area:opt;display:flex;flex-wrap:nowrap;gap:8px;align-items:center;padding:0 10px;background:var(--pn);border-bottom:1px solid #1a1a1a;overflow-x:auto}
.ed-ti{font-weight:600;white-space:nowrap;padding:0 4px}
.ed-opt{display:flex;gap:6px;align-items:center;white-space:nowrap;color:#cfcfcf}
.ed-tools .sep{width:1px;height:22px;background:var(--ln);margin:0 2px;flex:none}
.ed-btn{background:#3a3a3a;border:1px solid #4a4a4a;border-radius:6px;padding:4px 10px;cursor:pointer;white-space:nowrap}
.ed-btn:hover{background:#454545}.ed-btn:disabled{opacity:.4;cursor:default}
.ed-btn.flat{background:transparent;border-color:transparent}.ed-btn.flat:hover{background:#3a3a3a}
.ed-btn.on{background:#3a3a3a;border-color:#5a5a5a;box-shadow:inset 0 0 0 1px #7a7a7a}
.ed-btn.go{background:var(--ac);border-color:#4a8cf7;color:#fff}.ed-btn.go:hover{background:#4a8cf7}
.ed-btn.warn{background:#6b2f2f;border-color:#8a3c3c}
.ed-btn.bad{background:#6a5218;border-color:#9a7a2a}
.ed-btn.sm{padding:1px 6px;font-size:11px;border-radius:5px}
.ed-btn.tb{width:34px;height:32px;padding:0;display:flex;align-items:center;justify-content:center;font-size:16px;background:transparent;border:1px solid transparent;border-radius:6px}
.ed-btn.tb:hover{background:#3a3a3a}
.ed-btn.tb.on{background:#3f3f3f;border-color:#6a6a6a;box-shadow:none}
.ed select,.ed input[type=text],.ed input[type=number],.ed textarea{background:#1f1f1f;border:1px solid #4a4a4a;border-radius:6px;padding:3px 7px}
.ed input[type=checkbox]{accent-color:var(--ac)}
.ed-sp{flex:1}
.ed-strip{grid-area:strip;display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 0;background:var(--pn);border-right:1px solid #1a1a1a;overflow-y:auto}
.ed-strip .hsep{width:26px;height:1px;background:var(--ln);margin:5px 0;flex:none}
.ed-ph{display:flex;align-items:flex-end;gap:2px;height:32px;padding:0 6px;background:#262626;border-bottom:1px solid #1a1a1a;flex:none}
.ed-ph .tab{padding:6px 12px;border-radius:6px 6px 0 0;color:var(--mut)}.ed-ph .tab.on{background:var(--pn);color:#fff}
.ed-lib{grid-area:lib;display:flex;flex-direction:column;min-height:0;background:var(--pn);border-right:1px solid #1a1a1a}
.ed-pal{flex:1;overflow:auto;padding:8px}
.ed-pal input[type=text]{width:100%;margin-bottom:6px}
.ed-grp{margin:10px 0 5px;font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--mut)}
.ed-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.ed-pi{background:#262626;border:1px solid #3a3a3a;border-radius:6px;height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:grab;touch-action:none;overflow:hidden;font-size:9px;text-align:center;color:#b5b5b5;padding:2px;line-height:1.1}
.ed-pi:hover{border-color:var(--ac);background:#2f2f2f}
.ed-pi .ic{font-size:20px;line-height:22px;height:28px;display:flex;align-items:center}
.ed-pi img{height:28px;max-width:100%;object-fit:contain;image-rendering:pixelated}
.ed-pi.wide{grid-column:span 2}
.ed-pi{position:relative}
.ed-pi.armed{border-color:var(--ac);box-shadow:0 0 0 2px var(--ac) inset}
.ed-pi .star{position:absolute;top:1px;right:2px;font-size:11px;line-height:11px;color:#777;cursor:pointer;opacity:0}
.ed-pi:hover .star,.ed-pi .star.on{opacity:1}.ed-pi .star.on{color:#ffd54a}
.ed-pi .num{position:absolute;top:1px;left:3px;font-size:10px;font-weight:bold;color:#ffd54a}
.ed-fav{margin-bottom:4px;padding-bottom:6px;border-bottom:1px solid #3a3a3a}
.ed-fav .ed-pi .star{display:none}
.ed-center{grid-area:center;display:flex;flex-direction:column;min-width:0;min-height:0;background:#202020}
.ed-doc{display:flex;align-items:flex-end;height:30px;padding:0 8px;background:#252525;border-bottom:1px solid #1a1a1a;flex:none}
.ed-doc .tab{background:#202020;border:1px solid #333;border-bottom:0;border-radius:6px 6px 0 0;padding:5px 14px;color:#e6e6e6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.ed-mini{height:50px;flex:none;background:#151515;border-bottom:1px solid #1a1a1a;cursor:pointer;touch-action:none;display:block;width:100%}
.ed-map{position:relative;overflow:auto;background:#202020;touch-action:none;flex:1;min-height:0;padding:0}
.ed-map.pan{cursor:grab}.ed-map.paint{cursor:crosshair}.ed-map.erase{cursor:not-allowed}
.ed-dock{grid-area:dock;display:flex;flex-direction:column;min-height:0;background:var(--pn);border-left:1px solid #1a1a1a}
.ed-props{flex:1 1 55%;min-height:120px;overflow:auto;padding:10px 12px}
.ed-props h3{margin:0 0 8px;font-size:14px;font-weight:600}
.ed-props h4{margin:14px 0 6px;font-size:11px;text-transform:uppercase;letter-spacing:.07em;color:var(--mut)}
.ed-props label{display:block;margin:8px 0 2px;color:var(--mut);font-size:11px;text-transform:uppercase;letter-spacing:.06em}
.ed-props label.ck{display:flex;gap:6px;align-items:center;text-transform:none;letter-spacing:0;font-size:12px;color:var(--tx);margin:5px 0}
.ed-props input[type=text],.ed-props input[type=number],.ed-props select,.ed-props textarea{width:100%}
.ed-props .acts{display:flex;gap:6px;margin-top:14px;flex-wrap:wrap}
.ed-layers{flex:0 0 auto;max-height:48%;display:flex;flex-direction:column;min-height:0}
.ed-lhead{display:flex;align-items:center;gap:6px;padding:7px 10px;border-bottom:1px solid #222;color:var(--mut);font-size:12px}
.ed-lhead input{flex:1;min-width:0;accent-color:var(--ac)}.ed-lhead .v{width:36px;text-align:right;color:var(--tx)}
.ed-lrows{overflow:auto;flex:1;padding:4px 6px}
.ed-lrow{display:flex;align-items:center;gap:8px;padding:4px 6px;border-radius:6px;cursor:pointer}
.ed-lrow:hover{background:#353535}.ed-lrow.on{background:#3f4a5e}
.ed-lrow.off .th,.ed-lrow.off .nm{opacity:.45}
.ed-lrow .eye,.ed-lrow .lk{background:none;border:0;padding:2px;color:#bdbdbd;cursor:pointer;display:flex;flex:none}
.ed-lrow .lk{opacity:.25;margin-left:auto}.ed-lrow .lk.on{opacity:1}.ed-lrow:hover .lk{opacity:.7}.ed-lrow .lk.on:hover{opacity:1}
.ed-lrow .th{width:40px;height:26px;flex:none;border:1px solid #555;border-radius:3px;background:#1a1a1a center/cover;display:flex;align-items:center;justify-content:center;font-size:15px}
.ed-lrow .nm{display:flex;flex-direction:column;min-width:0}
.ed-lrow .nm b{font-weight:500;white-space:nowrap}.ed-lrow .nm small{color:var(--mut);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ed-lfoot{display:flex;align-items:center;justify-content:flex-end;gap:2px;padding:4px 8px;border-top:1px solid #222}
.ed-lfoot select{margin-right:auto;height:26px;padding:0 6px}
.ed-lfoot .ed-btn.tb{width:30px;height:28px;font-size:14px}
.ed-bot{grid-area:bot;display:flex;align-items:center;gap:14px;padding:0 10px;background:#262626;border-top:1px solid #161616;color:var(--mut);font-size:12px;white-space:nowrap;overflow:hidden}
.ed-zoom{width:58px;height:22px;text-align:right}.ed-pct{margin-left:-10px}
.ed-bot .pos{color:#cfcfcf;font-variant-numeric:tabular-nums;margin-left:auto}
.ed-world{position:relative}
.ed-sky{position:absolute;inset:0;background:linear-gradient(#2a4a6a,#5a86b0 70%,#7aa6c8)}
.ed-gridlines{position:absolute;inset:0;pointer-events:none;opacity:.16}
.ed-scr{position:absolute;top:0;bottom:0;border-left:2px dashed rgba(255,255,255,.35);pointer-events:none}
.ed-scr .hd{position:absolute;top:4px;left:6px;display:flex;gap:3px;align-items:center;pointer-events:auto;flex-wrap:wrap}
.ed-scr .hd b{font-size:12px;color:#fff;text-shadow:0 1px 2px #000;margin-right:4px;white-space:nowrap}
.ed-scr .hd .ed-btn{background:rgba(20,28,40,.75)}
.ed-scr.arena{background:rgba(160,40,40,.12)}
.ed-floor{position:absolute;left:0;right:0;border-top:1px solid rgba(255,255,255,.25);pointer-events:none}
.ed-water{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(rgba(57,181,253,.35),rgba(20,80,160,.55));pointer-events:none}
.ed-el{position:absolute;cursor:grab;touch-action:none}
.ed-el.sel{outline:3px solid #ffd54a;outline-offset:1px;z-index:5}
.ed-el.bad{outline:2px dashed #ff5a5a;outline-offset:2px}
.ed-el.sel.bad{outline:3px solid #ffd54a}
.ed-el.flash{animation:edflash .9s ease 2}
@keyframes edflash{50%{outline:4px solid #ff5a5a;outline-offset:4px}}
.ed-el.drag{opacity:.85;cursor:grabbing;z-index:6}
.ed-seg{border-top:6px solid var(--g);background:linear-gradient(var(--d),color-mix(in srgb,var(--d) 70%,#000));box-shadow:inset 0 0 0 1px rgba(0,0,0,.35)}
.ed-float{border-radius:4px;background:linear-gradient(var(--g),var(--d));box-shadow:0 2px 0 rgba(0,0,0,.4),inset 0 0 0 1px rgba(0,0,0,.35)}
.ed-range{border-radius:4px;border:2px dashed rgba(255,255,255,.7)}
.ed-wind{background:repeating-linear-gradient(0deg,rgba(200,240,255,.18) 0 6px,rgba(200,240,255,.05) 6px 12px);border:1px dashed rgba(220,245,255,.6)}
.ed-hd{position:absolute;top:0;bottom:0;width:12px;cursor:ew-resize}
.ed-hd:hover,.ed-el.sel .ed-hd{background:rgba(255,213,74,.55)}
.ed-hd.l{left:-4px}.ed-hd.r{right:-4px}
.ed-pt{display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
.ed-pt .ic{font-size:var(--fs);line-height:1;filter:drop-shadow(0 1px 1px rgba(0,0,0,.6));pointer-events:none}
.ed-pt img{max-width:100%;max-height:100%;object-fit:contain;object-position:bottom;image-rendering:pixelated;filter:drop-shadow(0 1px 1px rgba(0,0,0,.6));pointer-events:none}
.ed-pt .ed-wing{position:absolute;top:8%;width:46%;max-width:none;max-height:none;pointer-events:none}.ed-pt .ed-wing.l{right:72%}.ed-pt .ed-wing.r{left:72%;transform:scaleX(-1)}
.ed-pt .ed-carry{position:absolute;bottom:92%;left:50%;transform:translateX(-50%);width:42%;height:42%;display:flex;align-items:flex-end;justify-content:center;pointer-events:none}
.ed-pt .ed-carry img{width:100%;height:100%}
.ed-pt .lb{position:absolute;top:100%;left:50%;transform:translateX(-50%);font-size:10px;white-space:nowrap;background:rgba(0,0,0,.55);padding:0 4px;border-radius:3px;pointer-events:none;max-width:170px;overflow:hidden;text-overflow:ellipsis}
.ed-thread{position:absolute;width:1px;background:rgba(255,255,255,.6);pointer-events:none}
.ed-box{position:absolute;border:2px dashed #ffd54a;background:rgba(255,213,74,.12);pointer-events:none;z-index:8}
.ed-brush{position:absolute;pointer-events:none;border:2px solid rgba(255,255,255,.8);background:rgba(255,255,255,.18);z-index:7}
.ed-prob{display:block;width:100%;text-align:left;margin:3px 0;padding:6px 8px;border-radius:6px;border:1px solid #33405a;background:#1f2838;cursor:pointer;font-size:12px}
.ed-prob:hover{border-color:#6c8cc0}
.ed-prob.erro{border-left:4px solid #ff5a5a}.ed-prob.aviso{border-left:4px solid #ffb84a}.ed-prob.dica{border-left:4px solid #6cb0ff}
.ed-shot{position:absolute;pointer-events:none;image-rendering:pixelated}
.ed-trail{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.ed-trail .die{pointer-events:auto;cursor:help}
.ed-di:disabled{opacity:.45;cursor:default}.ed-di:disabled:hover{background:none;color:var(--tx)}
.ed-bd{position:absolute;border:2px dashed rgba(255,230,140,.75);border-radius:6px;background:rgba(255,230,140,.08);cursor:grab;touch-action:none;display:flex;align-items:flex-start;justify-content:center}
.ed-bd:hover .lb,.ed-bd.sel .lb{display:block}
.ed-bd:hover{border-color:#ffe066}
.ed-bd.sel{border-color:#ffe066;border-style:solid;background:rgba(255,224,102,.18);box-shadow:0 0 0 2px rgba(0,0,0,.5)}
.ed-bd img{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;opacity:.55;pointer-events:none;image-rendering:pixelated}
.ed-bd .lb{display:none;position:relative;margin-top:-18px;font-size:10px;white-space:nowrap;background:rgba(0,0,0,.65);color:#ffe9a8;padding:0 4px;border-radius:3px;pointer-events:none}
.ed-hint{color:#8fa2bc;font-size:12px}
.ed-hint kbd{background:#2a3546;border:1px solid #3a4860;border-radius:4px;padding:0 4px;font:11px monospace;color:#e8eef6}
.ed-ghost{position:fixed;z-index:100000;pointer-events:none;opacity:.85;transform:translate(-50%,-100%)}
.ed-modal{position:fixed;inset:0;z-index:100001;background:rgba(5,8,14,.7);display:flex;align-items:center;justify-content:center;padding:16px}
.ed-modal>div{background:#1b2333;border:1px solid #3a4860;border-radius:12px;padding:18px;max-width:640px;width:100%;max-height:90vh;overflow:auto;color:#e8eef6;font:13px/1.45 system-ui,sans-serif}
.ed-modal h3{margin:0 0 10px}
.ed-modal table{width:100%;border-collapse:collapse}.ed-modal td{padding:3px 6px;border-bottom:1px solid #2c3748;vertical-align:top}
.ed-modal td:first-child{white-space:nowrap;color:#ffd54a;font-family:monospace}
.ed-modal input.gh{width:100%;box-sizing:border-box;font:12px monospace;background:#0f141c;color:#e8eef6;border:1px solid #3a4860;border-radius:6px;padding:6px;margin:2px 0 8px}
.ed-modal ul.gh{margin:4px 0 10px;padding-left:18px;max-height:160px;overflow:auto}
.ed-modal a{color:#7cc4ff}
.ed-modal textarea{width:100%;font:11px monospace;background:#0f141c;color:#e8eef6;border:1px solid #3a4860;border-radius:6px;padding:6px}
.ed-modal .ed-btn{background:#2a3546;border:1px solid #3a4860;border-radius:7px;padding:5px 10px;cursor:pointer;color:#e8eef6}
.ed-modal .ed-btn.go{background:#2f7d4f;border-color:#3f9a64}
.ed-row{display:flex;gap:6px;align-items:center}.ed-row select{flex:1;min-width:0}
.ed-veil{position:absolute;inset:0;pointer-events:none;z-index:4}
.ed-star{position:absolute;width:3px;height:3px;background:#fff;pointer-events:none;animation:edtw 2.2s ease-in-out infinite alternate}
@keyframes edtw{from{opacity:.25}to{opacity:1}}
.ed-trig{border:2px dashed rgba(255,213,74,.85);background:rgba(255,213,74,.13);border-radius:4px}
.ed-trig .tz{position:absolute;left:4px;top:2px;font-size:11px;white-space:nowrap;color:#ffe9a8;text-shadow:0 1px 2px #000;pointer-events:none}
.ed-tgt{position:absolute;border:2px dashed rgba(255,255,255,.8);background:rgba(255,255,255,.12);border-radius:3px;cursor:move;display:flex;align-items:flex-end;justify-content:center;gap:2px}
.ed-tgt.gate{background:repeating-linear-gradient(0deg,rgba(150,150,160,.45) 0 10px,rgba(110,110,120,.45) 10px 12px)}
.ed-tgt.bridge{background:rgba(190,140,90,.3)}
.ed-tgt img{height:100%;object-fit:contain;opacity:.6;image-rendering:pixelated;pointer-events:none}
.ed-tgt .ic{font-size:var(--fs);opacity:.7;pointer-events:none}
.ed-tline{position:absolute;height:0;border-top:2px dotted rgba(255,213,74,.9);transform-origin:0 0;pointer-events:none}
.ed-ph .tab.btn{cursor:pointer}.ed-ph .tab.btn:hover{color:#fff}
.ed-bag{display:flex;flex-direction:column;gap:6px}
.ed-bagi{display:flex;gap:6px;align-items:center;background:#262626;border:1px solid #3a3a3a;border-radius:6px;padding:5px;cursor:pointer}
.ed-bagi:hover{border-color:var(--ac)}.ed-bagi.armed{border-color:var(--ac);box-shadow:0 0 0 2px var(--ac) inset}
.ed-bagi canvas{width:64px;height:30px;flex:none;background:#1a2433;border-radius:3px;image-rendering:pixelated}
.ed-bagi .nm{flex:1;min-width:0;display:flex;flex-direction:column}
.ed-bagi .nm b{font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ed-bagi .nm small{color:var(--mut);font-size:11px}
.ed-back{position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:99998;background:#2a3546;color:#fff;border:2px solid #ffd54a;border-radius:999px;padding:6px 14px;font:600 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 3px 12px rgba(0,0,0,.5);opacity:.9}
.ed-back:hover{opacity:1}
@media (max-width:820px){
 .ed{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto minmax(0,1fr) 150px auto;grid-template-areas:"menu" "opt" "strip" "center" "lib" "bot"}
 .ed-top{overflow-x:auto}.ed-title{display:none}
 .ed-dd{position:fixed;top:34px;left:8px;right:8px;min-width:0;max-height:70vh;overflow:auto}
 .ed-layers{max-height:24vh}
 .ed-strip{flex-direction:row;overflow-x:auto;padding:3px 6px;border-right:0;border-bottom:1px solid #1a1a1a}
 .ed-strip .hsep{width:1px;height:22px;margin:0 4px}
 .ed-lib{border-right:0;border-top:1px solid #1a1a1a}
 .ed-grid{grid-template-columns:repeat(auto-fill,minmax(54px,1fr))}
 .ed-dock{position:fixed;right:0;bottom:0;left:0;max-height:52vh;z-index:7;border-left:0;border-top:2px solid #4a4a4a;display:none}
 .ed-dock:has(.ed-props.open){display:flex}
 .ed-btn{padding:3px 7px;font-size:12px}
 .ed-btn .tx{display:none}
 .ed-lvl{max-width:46vw}
 .ed-top{padding-right:0}.ed-tools{padding-right:0}
 .ed-top>.ed-btn:last-child,.ed-tools>.ed-btn.go{position:sticky;right:0;z-index:2;flex:none;min-width:40px;border-radius:0;box-shadow:-8px 0 8px rgba(0,0,0,.35)}
 .ed-top>.ed-btn:last-child{background:#262626}
}
@media (max-width:820px) and (max-height:480px){
 .ed,.ed.nolib{grid-template-columns:200px minmax(0,1fr);grid-template-rows:auto auto auto minmax(0,1fr);grid-template-areas:"menu menu" "opt opt" "lib strip" "lib center"}
 .ed.nolib{grid-template-columns:0 minmax(0,1fr)}
 .ed-bot{display:none}.ed-lib{border-top:0;border-right:1px solid #1a1a1a}
 .ed-doc{display:none}.ed-mini{height:34px}
}
@media (pointer:coarse){
 .ed-btn,.ed-mb{min-height:36px}.ed-btn.tb,.ed-lfoot .ed-btn.tb{flex:none;min-width:36px;height:36px}
 .ed-top>*,.ed-tools>*{flex-shrink:0}.ed-title{flex-shrink:1}
 .ed{grid-template-rows:38px 42px minmax(0,1fr) 28px}
}
@media (pointer:coarse) and (max-width:820px){.ed{grid-template-rows:auto auto auto minmax(0,1fr) 150px auto}.ed-dd{top:calc(40px + var(--st))}}
@media (pointer:coarse) and (max-width:820px) and (max-height:480px){.ed,.ed.nolib{grid-template-rows:auto auto auto minmax(0,1fr)}}`;

// ------------------------------------------------------------------
// Editor
// ------------------------------------------------------------------

const H_TOP = 10;
/** Largura da tela do jogo e altura do chão (px do jogo), para casar o editor com a câmera. */
const SCREEN_PX = 1280;
const FLOOR_PX = 472;
const H_BOT = -3;
const LAST = 'skullshift.editor.last';
/** Favoritas e recentes da paleta (preferência do editor, não da fase). */
const PALETTE = 'skullshift.editor.palette.v1';
function loadPalette(): PaletteState {
  try {
    return sanePalette(JSON.parse(window.localStorage.getItem(PALETTE) ?? 'null'));
  } catch {
    return sanePalette(null);
  }
}
function savePalette(st: PaletteState): void {
  try {
    window.localStorage.setItem(PALETTE, JSON.stringify(st));
  } catch {
    /* sem espaço: fica só nesta sessão */
  }
}
/** Peça da paleta. */
interface PalItem {
  kind: Kind;
  variant?: string;
  icon?: string;
  img?: string | null;
  name: string;
  wide?: boolean;
}
const CLIP = 'skullshift.editor.clip';

type Tool = 'move' | 'paint' | 'hole' | 'erase' | 'pan';
const SVG = (d: string) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON_EYE = SVG('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>');
const ICON_EYE_OFF = SVG('<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/>');
const ICON_LOCK = SVG('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>');

const TOOLS: Array<[Tool, string, string, string]> = [
  ['move', '🖐', 'Mover / selecionar', 'V'],
  ['paint', '🖌', 'Pincel de chão', 'B'],
  ['hole', '⛏', 'Abrir buraco', 'G'],
  ['erase', '🧽', 'Borracha', 'X'],
  ['pan', '✋', 'Arrastar a vista', 'H'],
];

interface DragState {
  mode: 'move' | 'left' | 'right' | 'new' | 'box' | 'paint' | 'erase' | 'pan' | 'target';
  id?: number;
  kind?: Kind;
  variant?: string;
  startX: number;
  startY: number;
  /** Ponto de partida no mapa (tiles). */
  g0: number;
  h0: number;
  orig?: El;
  ghost?: HTMLElement;
  moved: boolean;
  /** Lista antes do arraste (pincel/borracha). */
  base?: El[];
  scroll?: [number, number];
}

/** Volta para o editor depois de "Testar". */
let testing: { level: number; hadStart: boolean; restoreStart?: [number, number]; maker?: string } | null = null;
let backBtn: HTMLButtonElement | null = null;
let offBackKey: (() => void) | null = null;
let current: Editor | null = null;
/** Oficina: uid da fase que estava sendo testada (para reabrir o editor nela). */
let testingMaker: string | undefined;
let clipboard: Clip | null = null;

class Editor {
  private root: HTMLDivElement;
  private map!: HTMLDivElement;
  private world!: HTMLDivElement;
  private mini!: HTMLCanvasElement;
  private props!: HTMLDivElement;
  private status!: HTMLDivElement;
  private msgEl!: HTMLSpanElement;
  private posEl!: HTMLSpanElement;
  private levelSel!: HTMLSelectElement;
  private pal!: HTMLDivElement;
  private paintInput!: HTMLInputElement;
  private toolBtns = new Map<Tool, HTMLButtonElement>();
  private probBtn!: HTMLButtonElement;
  private idx: number;
  private def!: Def;
  private els: El[] = [];
  private sel = new Set<number>();
  private undo: El[][] = [];
  private redo: El[][] = [];
  private zoom = 0.5;
  private drag: DragState | null = null;
  private edits = loadEdits();
  private filter = '';
  private palState = loadPalette();
  /** Peças da paleta da fase aberta, por chave (só as que ela aceita). */
  private palItems = new Map<string, PalItem>();
  private palTop?: HTMLDivElement;
  /** Peça escolhida (clique na paleta ou Shift+1…9): vai para o próximo clique no mapa. */
  private armed: string | null = null;
  private hidden = new Set<string>();
  /** Camadas travadas: aparecem, mas não dá para clicar nem arrastar. */
  private locked = new Set<string>();
  /** Peça do fundo selecionada (índice em `def.backdrop`). */
  private bdSel: number | null = null;
  /** Fotos do jogo de verdade, uma por cenário (prévia), da fase `shotsOf`. */
  private shots: string[] = [];
  private shotsOf = '';
  private shotsStale = false;
  private shotAlpha = 0.75;
  private capturing = false;
  private shotBtn?: HTMLButtonElement;
  private makerBtn?: HTMLButtonElement;
  private layersEl?: HTMLDivElement;
  private docTab?: HTMLSpanElement;
  private titleEl!: HTMLDivElement;
  private zoomIn!: HTMLInputElement;
  private toolIcon!: HTMLSpanElement;
  private optMove!: HTMLElement;
  private optPaint!: HTMLElement;
  /** Camada ativa (painel Camadas) e "Seleção automática: só a camada ativa". */
  private activeLayer = 'terrain';
  private autoLayer = false;
  private closed = false;
  private tool: Tool = 'move';
  private paintH = 0;
  private hover = { g: 0, h: 0 };
  private spaceDown = false;
  private problems: Problem[] = [];
  private unreachable = new Set<number>();
  private art = new Map<string, string | null>();
  private paused: string[] = [];
  private brushEl?: HTMLDivElement;
  private boxEl?: HTMLDivElement;
  private flashTimer?: number;

  /** Modo Oficina: a fase é uma fase criada pelo jogador (uid), guardada à parte da história. */
  private maker: string | null = null;
  /** Rastro do último teste desta fase (item 4), se houver. */
  private trail: TestTrail | null = null;
  private trailShow = true;
  private trailItem?: HTMLButtonElement;
  /** Bolsa de trechos (item 9): trechos guardados neste navegador e o escolhido para colar. */
  private bag: BagItem[] = loadBag();
  private bagArmed: string | null = null;
  /** Aba da biblioteca: peças ou bolsa. */
  private libTab: 'pal' | 'bag' = 'pal';
  private libTabs: HTMLSpanElement[] = [];
  /** Gatilho (id) esperando o clique no mapa que define o alvo. */
  private pickTarget: number | null = null;
  /** Ouvindo uma trilha (▶ nas propriedades): a trilha que tocava antes, para voltar a ela. */
  private hearing: { id: string; prev?: Track } | null = null;
  private hearBtn?: HTMLButtonElement;

  constructor(
    private game: Phaser.Game,
    level?: number,
    opts?: { maker?: string },
  ) {
    this.maker = opts?.maker ?? null;
    let last = 0;
    try {
      last = Number(window.localStorage.getItem(LAST) ?? 0) || 0;
    } catch {
      /* sem armazenamento */
    }
    this.idx = Math.max(0, Math.min(LEVELS.length - 1, level ?? last));
    if (!document.getElementById('ed-css')) {
      const st = document.createElement('style');
      st.id = 'ed-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    this.root = document.createElement('div');
    this.root.className = 'ed';
    document.body.appendChild(this.root);
    trailDisarm();
    this.build();
    this.load(this.idx);
    window.addEventListener('keydown', this.onKey, true);
    window.addEventListener('keyup', this.onKeyUp, true);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    window.addEventListener('resize', this.onResize);
    this.pauseGame(true);
  }

  // ---------- jogo por baixo ----------

  private pauseGame(on: boolean): void {
    const mgr = this.game.scene;
    if (on) {
      // A cortina das transições ('fade') continua rodando.
      this.paused = mgr.getScenes(true).map((s) => s.scene.key).filter((k) => k !== 'fade');
      for (const k of this.paused) mgr.pause(k);
      if (this.game.input.keyboard) this.game.input.keyboard.enabled = false;
    } else {
      for (const k of this.paused) if (mgr.isPaused(k)) mgr.resume(k);
      if (this.game.input.keyboard) this.game.input.keyboard.enabled = true;
    }
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    window.removeEventListener('keydown', this.onKey, true);
    window.removeEventListener('keyup', this.onKeyUp, true);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('pointerdown', this.closeMenus, true);
    this.stopHearing();
    this.root.remove();
    document.querySelector('.ed-modal')?.remove();
    document.querySelector('.ed-ghost')?.remove();
    this.pauseGame(false);
    current = null;
  }

  private onResize = (): void => this.drawMini();

  // ---------- montagem ----------

  private btn(parent: HTMLElement, text: string, fn: () => void, cls = '', title = ''): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = `ed-btn ${cls}`;
    // Ícone + texto (o texto some no celular).
    const m = /^(\S+)\s(.+)$/u.exec(text);
    if (m && !/^[\p{L}\p{N}]/u.test(m[1])) {
      b.append(document.createTextNode(m[1] + ' '));
      const t = document.createElement('span');
      t.className = 'tx';
      t.textContent = m[2];
      b.appendChild(t);
    } else b.textContent = text;
    if (title) b.title = title;
    b.addEventListener('click', fn);
    parent.appendChild(b);
    return b;
  }

  private sep(parent: HTMLElement, cls = 'sep'): void {
    const s = document.createElement('div');
    s.className = cls;
    parent.appendChild(s);
  }

  private build(): void {
    // ---- Barra de menus (Arquivo, Editar, Fase, Camada, Ver, Ajuda), título e fase ----
    const top = document.createElement('div');
    top.className = 'ed-top';
    const logo = document.createElement('span');
    logo.className = 't';
    logo.textContent = '✎';
    logo.title = 'Editor de fases';
    top.appendChild(logo);
    const kinds = Object.entries(BACKDROP_NAME) as Array<[BackdropKind, string]>;
    if (this.maker)
      this.menu(top, 'Arquivo', [
        ['Compartilhar (código)…', '', () => void this.makerShare()],
        null,
        ['Voltar à Oficina', 'Esc', () => this.close()],
      ]);
    else this.menu(top, 'Arquivo', [
      ['Código da fase…', '', () => void this.shareCode()],
      ['Enviar para o jogo (GitHub)…', '', () => this.githubDialog()],
      null,
      ['Exportar todas as fases…', '', () => this.exportAll()],
      ['Importar…', '', () => this.importDialog()],
      null,
      ['Restaurar fase original', '', () => this.restore()],
      null,
      ['Fechar editor', '', () => this.close()],
    ]);
    this.menu(top, 'Editar', [
      ['Desfazer', 'Ctrl+Z', () => this.doUndo()],
      ['Refazer', 'Ctrl+Y', () => this.doRedo()],
      null,
      ['Copiar', 'Ctrl+C', () => this.copy()],
      ['Colar', 'Ctrl+V', () => this.paste()],
      ['Guardar na bolsa…', 'Shift+B', () => this.bagSave()],
      ['Apagar', 'Delete', () => (this.bdSel !== null && !this.sel.size ? this.removeBackdrop(this.bdSel) : this.remove())],
      null,
      ['Selecionar tudo', 'Ctrl+A', () => this.selectAll()],
      ['Desmarcar', 'Esc', () => this.selectNone()],
    ]);
    this.menu(top, 'Fase', [
      ...(this.maker
        ? []
        : ([
            ['Fase anterior', 'PgUp', () => this.load(Math.max(0, this.idx - 1))],
            ['Próxima fase', 'PgDn', () => this.load(Math.min(LEVELS.length - 1, this.idx + 1))],
            null,
          ] as Array<[string, string, () => void] | null>)),
      ['Testar daqui', 'T', () => this.test(true)],
      ['Testar do início', 'Shift+T', () => this.test(false)],
      null,
      ['Verificar problemas…', '', () => this.showProblems()],
    ]);
    this.menu(top, 'Camada', [
      ['Nova peça de fundo', '', null],
      ...kinds.map(([k, n]): [string, string, () => void] => [`＋ ${n}`, '', () => this.addBackdrop(k)]),
      null,
      ['Voltar ao fundo padrão', '', () => this.resetBackdrop()],
      null,
      ['Mostrar todas as camadas', '', () => {
        this.hidden.clear();
        this.render();
      }],
      ['Destravar todas as camadas', '', () => {
        this.locked.clear();
        this.render();
      }],
    ]);
    const ver = this.menu(top, 'Ver', [
      ['Aumentar', '+', () => this.setZoom(this.zoom * 1.25)],
      ['Diminuir', '−', () => this.setZoom(this.zoom / 1.25)],
      ['Caber na tela', '0', () => this.fit()],
      null,
      ['Prévia do jogo (fotografar)', 'P', () => void this.capturePreview()],
      ['Mostrar/ocultar prévia', '', () => {
        if (this.hidden.has('preview')) this.hidden.delete('preview');
        else this.hidden.add('preview');
        this.render();
      }],
      ['Rastro do último teste', '', () => {
        this.trailShow = !this.trailShow;
        this.render();
      }],
      null,
      ['Painel Biblioteca', '', () => this.root.classList.toggle('nolib')],
    ]);
    this.trailItem = ver.get('Rastro do último teste');
    this.menu(top, 'Ajuda', [['Atalhos do teclado', '?', () => this.help()]]);
    this.titleEl = document.createElement('div');
    this.titleEl.className = 'ed-title';
    top.appendChild(this.titleEl);
    this.probBtn = this.btn(top, '✓ Sem problemas', () => this.showProblems(), 'flat', 'Verificação da fase');
    this.levelSel = document.createElement('select');
    this.levelSel.className = 'ed-lvl';
    this.levelSel.title = 'Fase';
    this.levelSel.addEventListener('change', () => this.load(Number(this.levelSel.value)));
    top.appendChild(this.levelSel);
    if (this.maker) {
      this.levelSel.style.display = 'none';
      this.makerBtn = this.btn(top, '🔗 Compartilhar', () => void this.makerShare(), 'go', 'Gera o código da fase (precisa vencer a fase antes)');
    }
    this.btn(top, '✕', () => this.close(), 'flat', 'Sair do editor');
    this.root.appendChild(top);

    // ---- Barra de opções da ferramenta ----
    const tools = document.createElement('div');
    tools.className = 'ed-tools';
    this.toolIcon = document.createElement('span');
    this.toolIcon.className = 'ed-ti';
    tools.appendChild(this.toolIcon);
    this.sep(tools);
    const al = document.createElement('label');
    al.className = 'ed-opt';
    const ac = document.createElement('input');
    ac.type = 'checkbox';
    ac.checked = this.autoLayer;
    const as = document.createElement('select');
    for (const [v, n] of [['any', 'Qualquer camada'], ['layer', 'Só a camada ativa']]) {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = n;
      as.appendChild(o);
    }
    as.value = this.autoLayer ? 'layer' : 'any';
    const syncAuto = (v: boolean) => {
      this.autoLayer = v;
      ac.checked = v;
      as.value = v ? 'layer' : 'any';
    };
    ac.addEventListener('change', () => syncAuto(ac.checked));
    as.addEventListener('change', () => syncAuto(as.value === 'layer'));
    al.append(ac, document.createTextNode('Seleção automática:'), as);
    al.title = 'Com "Só a camada ativa", cliques e laço pegam só o que está na camada escolhida no painel Camadas';
    tools.appendChild(al);
    this.optMove = al;
    const hl = document.createElement('label');
    hl.className = 'ed-opt';
    hl.title = 'Altura do pincel de chão (1–6 no teclado)';
    hl.textContent = 'Altura:';
    const hi = document.createElement('input');
    hi.type = 'number';
    hi.min = '-2';
    hi.max = '8';
    hi.value = '0';
    hi.style.width = '56px';
    hi.addEventListener('change', () => {
      this.paintH = Math.max(-2, Math.min(8, Math.round(Number(hi.value) || 0)));
      hi.value = String(this.paintH);
    });
    hl.appendChild(hi);
    this.paintInput = hi;
    this.optPaint = hl;
    tools.appendChild(hl);
    this.sep(tools, 'ed-sp');
    this.btn(tools, '▶ Testar daqui', () => this.test(true), 'go', 'Começa no cenário que está na tela (T)');
    this.btn(tools, '⏮ Do início', () => this.test(false), 'flat', 'Começa do início da história (Shift+T)');
    this.shotBtn = this.btn(tools, '📷 Prévia do jogo', () => void this.capturePreview(), 'flat', 'Fotografa cada cenário no jogo de verdade e mostra por baixo do editor (P)');
    this.root.appendChild(tools);

    // ---- Caixa de ferramentas vertical ----
    const strip = document.createElement('div');
    strip.className = 'ed-strip';
    for (const [tl, ic, name, key] of TOOLS) this.toolBtns.set(tl, this.btn(strip, ic, () => this.setTool(tl), 'tb', `${name} (${key})`));
    this.sep(strip, 'hsep');
    this.btn(strip, '↶', () => this.doUndo(), 'tb', 'Desfazer (Ctrl+Z)');
    this.btn(strip, '↷', () => this.doRedo(), 'tb', 'Refazer (Ctrl+Y)');
    this.sep(strip, 'hsep');
    this.btn(strip, '＋', () => this.setZoom(this.zoom * 1.25), 'tb', 'Aumentar (+)');
    this.btn(strip, '－', () => this.setZoom(this.zoom / 1.25), 'tb', 'Diminuir (-)');
    this.btn(strip, '⤢', () => this.fit(), 'tb', 'Caber (0)');
    this.sep(strip, 'hsep');
    this.btn(strip, '📷', () => void this.capturePreview(), 'tb', 'Prévia do jogo (P)');
    this.btn(strip, '▦', () => this.root.classList.toggle('nolib'), 'tb', 'Mostrar/ocultar a Biblioteca');
    this.root.appendChild(strip);

    // ---- Biblioteca (peças para arrastar) ----
    const lib = document.createElement('div');
    lib.className = 'ed-lib';
    const lh = document.createElement('div');
    lh.className = 'ed-ph';
    this.libTabs = (['pal', 'bag'] as const).map((k) => {
      const t = document.createElement('span');
      t.className = `tab btn${this.libTab === k ? ' on' : ''}`;
      t.textContent = k === 'pal' ? 'Biblioteca' : '🎒 Bolsa';
      t.title = k === 'pal' ? 'Peças para arrastar' : 'Trechos guardados (Shift+B guarda a seleção)';
      t.addEventListener('click', () => this.setLibTab(k));
      lh.appendChild(t);
      return t;
    });
    lib.appendChild(lh);
    this.pal = document.createElement('div');
    this.pal.className = 'ed-pal';
    lib.appendChild(this.pal);
    this.root.appendChild(lib);

    // ---- Documento: aba, minimapa e a fase ----
    const center = document.createElement('div');
    center.className = 'ed-center';
    const doc = document.createElement('div');
    doc.className = 'ed-doc';
    this.docTab = document.createElement('span');
    this.docTab.className = 'tab';
    doc.appendChild(this.docTab);
    center.appendChild(doc);
    this.mini = document.createElement('canvas');
    this.mini.className = 'ed-mini';
    this.mini.title = 'Minimapa: clique ou arraste para ir até lá';
    const goMini = (ev: PointerEvent) => {
      const r = this.mini.getBoundingClientRect();
      const n = screenCount(this.def as any) * SCREEN_TILES;
      const g = ((ev.clientX - r.left) / r.width) * n;
      this.map.scrollLeft = g * this.tp() - this.map.clientWidth / 2;
    };
    this.mini.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      goMini(ev);
      const mv = (e: PointerEvent) => goMini(e);
      const up = () => {
        window.removeEventListener('pointermove', mv);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', mv);
      window.addEventListener('pointerup', up);
    });
    center.appendChild(this.mini);
    this.map = document.createElement('div');
    this.map.className = 'ed-map';
    this.world = document.createElement('div');
    this.world.className = 'ed-world';
    this.map.appendChild(this.world);
    this.map.addEventListener('pointerdown', this.onMapDown);
    this.map.addEventListener('scroll', () => this.drawMini());
    this.map.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          this.setZoom(this.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1), e);
        } else if (!e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          // Roda do mouse anda para os lados (a fase é comprida).
          this.map.scrollLeft += e.deltaY;
          e.preventDefault();
        }
      },
      { passive: false },
    );
    center.appendChild(this.map);
    this.root.appendChild(center);

    // ---- Painéis da direita: Propriedades em cima, Camadas embaixo ----
    const dock = document.createElement('div');
    dock.className = 'ed-dock';
    const ph = document.createElement('div');
    ph.className = 'ed-ph';
    ph.innerHTML = '<span class="tab on">Propriedades</span>';
    dock.appendChild(ph);
    this.props = document.createElement('div');
    this.props.className = 'ed-props';
    dock.appendChild(this.props);
    const lh2 = document.createElement('div');
    lh2.className = 'ed-ph';
    lh2.innerHTML = '<span class="tab on">Camadas</span>';
    dock.appendChild(lh2);
    this.layersEl = document.createElement('div');
    this.layersEl.className = 'ed-layers';
    dock.appendChild(this.layersEl);
    this.root.appendChild(dock);

    // ---- Barra de status ----
    this.status = document.createElement('div');
    this.status.className = 'ed-bot';
    this.zoomIn = document.createElement('input');
    this.zoomIn.type = 'number';
    this.zoomIn.className = 'ed-zoom';
    this.zoomIn.title = 'Zoom (%)';
    this.zoomIn.addEventListener('change', () => this.setZoom((Number(this.zoomIn.value) || 100) / 100));
    const pct = document.createElement('span');
    pct.textContent = '%';
    pct.className = 'ed-pct';
    this.msgEl = document.createElement('span');
    this.posEl = document.createElement('span');
    this.posEl.className = 'pos';
    this.status.append(this.zoomIn, pct, this.msgEl, this.posEl);
    this.root.appendChild(this.status);
    document.addEventListener('pointerdown', this.closeMenus, true);
    this.setTool('move');
  }

  private closeMenus = (ev: PointerEvent): void => {
    if ((ev.target as HTMLElement).closest?.('.ed-mi')) return;
    this.root.querySelectorAll('.ed-mi.open').forEach((m) => m.classList.remove('open'));
  };

  /** Menu suspenso da barra de cima (itens: [nome, atalho, ação] ou null para separador). */
  private menu(bar: HTMLElement, name: string, items: Array<[string, string, (() => void) | null] | null>): Map<string, HTMLButtonElement> {
    const out = new Map<string, HTMLButtonElement>();
    const mi = document.createElement('div');
    mi.className = 'ed-mi';
    const b = document.createElement('button');
    b.className = 'ed-mb';
    b.textContent = name;
    const list = document.createElement('div');
    list.className = 'ed-dd';
    for (const it of items) {
      if (!it) {
        const hr = document.createElement('div');
        hr.className = 'hr';
        list.appendChild(hr);
        continue;
      }
      const [label, key, fn] = it;
      if (!fn) {
        const hd = document.createElement('div');
        hd.className = 'hd';
        hd.textContent = label;
        list.appendChild(hd);
        continue;
      }
      const r = document.createElement('button');
      r.className = 'ed-di';
      const l = document.createElement('span');
      l.textContent = label;
      const k = document.createElement('span');
      k.className = 'k';
      k.textContent = key;
      r.append(l, k);
      out.set(label, r);
      r.addEventListener('click', () => {
        mi.classList.remove('open');
        fn();
      });
      list.appendChild(r);
    }
    b.addEventListener('click', () => {
      const was = mi.classList.contains('open');
      this.root.querySelectorAll('.ed-mi.open').forEach((m) => m.classList.remove('open'));
      if (!was) mi.classList.add('open');
    });
    b.addEventListener('pointerenter', () => {
      if (!this.root.querySelector('.ed-mi.open') || mi.classList.contains('open')) return;
      this.root.querySelectorAll('.ed-mi.open').forEach((m) => m.classList.remove('open'));
      mi.classList.add('open');
    });
    mi.append(b, list);
    bar.appendChild(mi);
    return out;
  }

  /** Nome de cada camada no painel (de cima para baixo, como no Photoshop). */
  private static LAYERS: Array<[string, string, string]> = [
    ['other', 'Outros', '🧩'], ['deco', 'Enfeites', '🌼'], ['versus', 'Itens (versus)', '⚔'], ['story', 'Itens (história)', '🎁'],
    ['enemy', 'Inimigos', '👾'], ['terrain', 'Terreno', '⛰'], ['backdrop', 'Fundo (parallax)', '☁'], ['preview', 'Prévia do jogo', '📷'],
  ];

  /** Painel Camadas: olho, miniatura, nome, quantidade e cadeado; clique ativa a camada. */
  private renderLayers(): void {
    const el = this.layersEl;
    if (!el) return;
    el.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'ed-lhead';
    const ol = document.createElement('label');
    ol.textContent = 'Opacidade da prévia:';
    const rg = document.createElement('input');
    rg.type = 'range';
    rg.min = '0.15';
    rg.max = '1';
    rg.step = '0.05';
    rg.value = String(this.shotAlpha);
    const pv = document.createElement('span');
    pv.className = 'v';
    pv.textContent = `${Math.round(this.shotAlpha * 100)}%`;
    rg.addEventListener('input', () => {
      this.shotAlpha = Number(rg.value);
      pv.textContent = `${Math.round(this.shotAlpha * 100)}%`;
      this.world.querySelectorAll<HTMLElement>('.ed-shot').forEach((im) => (im.style.opacity = rg.value));
    });
    head.append(ol, rg, pv);
    el.appendChild(head);
    const count: Record<string, number> = {};
    for (const e of this.els) count[this.layerOf(e.kind)] = (count[this.layerOf(e.kind)] ?? 0) + 1;
    const def = this.def as any;
    const hasShots = this.shotsOf === def.id && this.shots.length > 0;
    const rows = document.createElement('div');
    rows.className = 'ed-lrows';
    for (const [k, n, ic] of Editor.LAYERS) {
      const row = document.createElement('div');
      row.className = `ed-lrow${this.activeLayer === k ? ' on' : ''}${this.hidden.has(k) ? ' off' : ''}`;
      const eye = document.createElement('button');
      eye.className = 'eye';
      eye.innerHTML = this.hidden.has(k) ? ICON_EYE_OFF : ICON_EYE;
      eye.title = this.hidden.has(k) ? 'Mostrar a camada' : 'Ocultar a camada';
      eye.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.hidden.has(k)) this.hidden.delete(k);
        else this.hidden.add(k);
        if (k === 'backdrop' && this.hidden.has(k)) this.bdSel = null;
        this.render();
      });
      const th = document.createElement('div');
      th.className = 'th';
      const img = k === 'preview' && hasShots ? this.shots[0] : null;
      if (img) th.style.backgroundImage = `url(${img})`;
      else th.textContent = ic;
      const nm = document.createElement('div');
      nm.className = 'nm';
      const b = document.createElement('b');
      b.textContent = n;
      const sm = document.createElement('small');
      sm.textContent =
        k === 'preview' ? (hasShots ? `${this.shots.length} fotos${this.shotsStale ? ' · desatualizada' : ''}` : 'sem foto (📷 ou P)')
        : k === 'backdrop' ? `${this.backdropItems().length} peças${def.backdrop ? ' · editado' : ''}`
        : `${count[k] ?? 0} elemento(s)`;
      nm.append(b, sm);
      row.append(eye, th, nm);
      if (k !== 'preview') {
        const lk = document.createElement('button');
        lk.className = `lk${this.locked.has(k) ? ' on' : ''}`;
        lk.innerHTML = ICON_LOCK;
        lk.title = this.locked.has(k) ? 'Destravar' : 'Travar (aparece, mas não dá para mexer)';
        lk.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.locked.has(k)) this.locked.delete(k);
          else this.locked.add(k);
          for (const id of [...this.sel]) {
            const x = this.els.find((y) => y.id === id);
            if (x && this.locked.has(this.layerOf(x.kind))) this.sel.delete(id);
          }
          if (k === 'backdrop' && this.locked.has(k)) this.bdSel = null;
          this.render();
          this.renderProps();
        });
        row.appendChild(lk);
      } else {
        const sp = document.createElement('span');
        sp.className = 'lk on';
        sp.innerHTML = ICON_LOCK;
        sp.title = 'Só referência: a foto não se mexe';
        row.appendChild(sp);
      }
      row.addEventListener('click', () => {
        this.activeLayer = k;
        this.renderLayers();
        this.updateDoc();
      });
      rows.appendChild(row);
    }
    el.appendChild(rows);
    // Barra de ícones embaixo do painel.
    const foot = document.createElement('div');
    foot.className = 'ed-lfoot';
    const add = document.createElement('select');
    add.title = 'Nova peça de fundo (no meio da tela)';
    const o0 = document.createElement('option');
    o0.textContent = '＋ Fundo';
    o0.value = '';
    add.appendChild(o0);
    for (const [kk, nm] of Object.entries(BACKDROP_NAME)) {
      const o = document.createElement('option');
      o.value = kk;
      o.textContent = nm;
      add.appendChild(o);
    }
    add.addEventListener('change', () => {
      if (add.value) this.addBackdrop(add.value as BackdropKind);
      add.value = '';
    });
    foot.appendChild(add);
    this.btn(foot, '⟲', () => this.resetBackdrop(), 'tb', 'Voltar ao fundo padrão');
    this.btn(foot, '📷', () => void this.capturePreview(), 'tb', 'Prévia do jogo (P)');
    this.btn(foot, '⧉', () => this.copy(), 'tb', 'Copiar seleção (Ctrl+C)');
    this.btn(foot, '🗑', () => (this.bdSel !== null && !this.sel.size ? this.removeBackdrop(this.bdSel) : this.remove()), 'tb', 'Apagar seleção (Delete)');
    el.appendChild(foot);
  }

  /** Aba do documento e título: "Fase @ zoom% (camada ativa)" e o ponto de rascunho. */
  private updateDoc(): void {
    if (!this.docTab) return;
    const draft = this.def.id in this.edits;
    const ln = Editor.LAYERS.find(([k]) => k === this.activeLayer)?.[1] ?? '';
    this.docTab.textContent = `${this.def.name} @ ${Math.round(this.zoom * 100)}% (${ln})${draft ? '*' : ''}`;
    this.titleEl.textContent = `${this.def.name} (${this.def.id})${draft ? ' •' : ''}`;
    if (document.activeElement !== this.zoomIn) this.zoomIn.value = String(Math.round(this.zoom * 100));
  }

  private setTool(t: Tool): void {
    this.tool = t;
    for (const [k, b] of this.toolBtns) b.classList.toggle('on', k === t);
    this.map.classList.toggle('pan', t === 'pan');
    this.map.classList.toggle('paint', t === 'paint' || t === 'hole');
    this.map.classList.toggle('erase', t === 'erase');
    const td = TOOLS.find(([k]) => k === t);
    if (this.toolIcon && td) {
      this.toolIcon.textContent = `${td[1]}  ${td[2]}`;
      this.optMove.style.display = t === 'move' ? '' : 'none';
      this.optPaint.style.display = t === 'paint' || t === 'hole' ? '' : 'none';
    }
    if (t !== 'paint' && t !== 'hole') {
      this.brushEl?.remove();
      this.brushEl = undefined;
    }
  }

  private fillLevels(): void {
    this.levelSel.innerHTML = '';
    const shared = sharedEdits();
    LEVELS.forEach((d, i) => {
      if ((d.id === 'maker' || d.id === 'dungeon_room') && i !== this.idx) return;
      const o = document.createElement('option');
      o.value = String(i);
      o.textContent = `${d.id in this.edits ? '● ' : shared[d.id] ? '☁ ' : ''}${i + 1}. ${d.name} (${d.id})`;
      this.levelSel.appendChild(o);
    });
    this.levelSel.value = String(this.idx);
  }

  private load(i: number): void {
    this.idx = i;
    this.def = LEVELS[i];
    try {
      if (!this.maker && LEVELS[i].id !== 'maker' && LEVELS[i].id !== 'dungeon_room') window.localStorage.setItem(LAST, String(i));
    } catch {
      /* sem armazenamento */
    }
    this.els = listElements(this.def as any);
    this.sel.clear();
    this.bdSel = null;
    this.undo = [];
    this.redo = [];
    this.trail = lastTrail(trailKey(this.def.id, this.maker));
    this.trailShow = true;
    this.fillLevels();
    this.buildPalette();
    this.fitZoom();
    this.render();
    this.renderProps();
    this.map.scrollLeft = 0;
    this.map.scrollTop = Math.max(0, this.world.offsetHeight - this.map.clientHeight);
  }

  private fitZoom(): void {
    if (this.map.clientHeight > 0) this.zoom = Math.max(0.25, Math.min(1.2, (this.map.clientHeight - 16) / ((H_TOP - H_BOT) * 64)));
  }
  private fit(): void {
    const g = (this.map.scrollLeft + this.map.clientWidth / 2) / this.tp();
    this.fitZoom();
    this.render();
    this.map.scrollLeft = g * this.tp() - this.map.clientWidth / 2;
  }

  // ---------- arte do jogo ----------

  /** Figura (data URL) de uma textura do jogo, se estiver carregada. */
  private tex(keys: string[], frame?: string | number): string | null {
    const id = `${keys.join('|')}#${frame ?? ''}`;
    if (this.art.has(id)) return this.art.get(id)!;
    let url: string | null = null;
    const tm = this.game.textures;
    for (const k of keys) {
      if (!tm.exists(k)) continue;
      try {
        const t = tm.get(k);
        const f = frame ?? (t.frameTotal > 2 ? 0 : undefined);
        const u = tm.getBase64(k, f as any);
        if (u && u.length > 100) {
          url = u;
          break;
        }
      } catch {
        /* textura sem imagem */
      }
    }
    this.art.set(id, url);
    return url;
  }
  private enemyArt(id: string): string | undefined {
    const b = enemyBase(id);
    return this.tex([`${id}_idle`, `${b}_idle`]) ?? (b ? `./assets/chars/${b}_avatar.png` : undefined);
  }
  private itemArt(id: ItemId): string | null {
    return this.tex([ITEM_TEXTURE[id] ?? id]);
  }
  private decoArt(kind: string): string | null {
    return DECO_ART[kind] ? this.tex(DECO_ART[kind]) : null;
  }

  // ---------- paleta ----------

  private buildPalette(): void {
    const p = this.pal;
    p.innerHTML = '';
    const search = document.createElement('input');
    search.type = 'text';
    search.placeholder = 'Procurar… (F)';
    search.value = this.filter;
    search.addEventListener('input', () => {
      this.filter = search.value.toLowerCase();
      this.buildPalette();
      const s = this.pal.querySelector('input') as HTMLInputElement;
      s.focus();
      s.setSelectionRange(this.filter.length, this.filter.length);
    });
    p.appendChild(search);
    const can = new Set(creatable(this.def as any));
    this.palItems.clear();
    const groups: Array<[string, PalItem[]]> = [];
    const group = (title: string, items: PalItem[]) => {
      const ok = items.filter((x) => can.has(x.kind));
      for (const it of ok) this.palItems.set(paletteKey(it.kind, it.variant), it);
      groups.push([title, ok.filter((x) => !this.filter || x.name.toLowerCase().includes(this.filter) || (x.variant ?? '').includes(this.filter))]);
    };
    group('Terreno', [
      { kind: 'seg', icon: '▬', name: 'Chão', wide: true },
      { kind: 'float', icon: '▭', name: 'Plataforma', wide: true },
      { kind: 'wind', icon: '💨', name: 'Vento' },
      { kind: 'hanger', icon: '🕷️', name: 'Aranha pendurada' },
      { kind: 'sign', icon: '🪧', name: 'Placa' },
      { kind: 'secret', icon: '🎞️', name: 'Item secreto' },
    ]);
    group('Inimigos', ENEMIES.map((id) => ({ kind: 'enemy' as Kind, variant: id, img: enemyBase(id) && !(VARIANTS as any[]).some((v) => v.id === id) ? `./assets/chars/${enemyBase(id)}_avatar.png` : this.enemyArt(id), icon: '👾', name: enemyName(id) })));
    group('Itens (história)', ITEMS.map((id) => ({ kind: 'story' as Kind, variant: id, icon: ITEM_ICON[id], img: this.itemArt(id), name: ITEM_NAME[id] })));
    group('Itens (versus)', ITEMS.map((id) => ({ kind: 'versus' as Kind, variant: id, icon: ITEM_ICON[id], img: this.itemArt(id), name: `${ITEM_NAME[id]} VS` })));
    group('Enfeites', Object.entries(DECO).map(([k, [ic, n]]) => ({ kind: 'deco' as Kind, variant: k, icon: ic, img: this.decoArt(k), name: n })));
    group('Quebra-cabeça', [
      { kind: 'gift', icon: '🎁', name: 'Presente' }, { kind: 'ladder', icon: '🪜', name: 'Escada' }, { kind: 'spring', icon: '🌀', name: 'Mola' },
      { kind: 'switch', icon: '🔀', name: 'Alavanca de cor' }, { kind: 'block', variant: 'red', icon: '🟥', name: 'Bloco vermelho' }, { kind: 'block', variant: 'blue', icon: '🟦', name: 'Bloco azul' },
      { kind: 'stone', icon: '🪨', name: 'Pedra de ouro' }, { kind: 'tree', icon: '🌲', name: 'Árvore' }, { kind: 'sheep', icon: '🐑', img: this.tex(['sheep_idle']), name: 'Ovelha' }, { kind: 'crab', icon: '🦀', name: 'Caranguejo' },
    ]);
    group('Casa assombrada', [
      { kind: 'hdoor', icon: '🚪', name: 'Porta' }, { kind: 'lever', icon: '🎚️', name: 'Alavanca' }, { kind: 'ghost', icon: '👻', name: 'Piso-fantasma' },
      { kind: 'crumble', icon: '🧱', name: 'Piso falso' }, { kind: 'candle', icon: '🕯️', name: 'Vela' },
    ]);
    // Oficina: gatilho de área, uma peça por ação (a ação é a variante).
    group('Gatilhos', TRIGGER_ACT_KINDS.map((a) => ({ kind: 'trigger' as Kind, variant: a, icon: TRIGGER_ICON[a], name: TRIGGER_ACTS[a].text })));
    // Oficina (item 12): peças que levam outra junto (o baú solta um inimigo; a variante é o inimigo).
    group('Combinações', [{ kind: 'chest' as Kind, variant: 'goblin', icon: '🧰', img: this.tex(['prop_chest']), name: 'Baú com inimigo' }]);
    if (this.libTab === 'bag') {
      p.innerHTML = '';
      this.palTop = undefined;
      this.renderBag();
      return;
    }
    this.palTop = document.createElement('div');
    this.palTop.className = 'ed-fav';
    p.appendChild(this.palTop);
    this.renderPalTop();
    for (const [title, list] of groups) {
      if (!list.length) continue;
      const h = document.createElement('div');
      h.className = 'ed-grp';
      h.textContent = `${title} (${list.length})`;
      p.appendChild(h);
      const g = document.createElement('div');
      g.className = 'ed-grid';
      for (const it of list) g.appendChild(this.palNode(it));
      p.appendChild(g);
    }
  }

  /** Faixa "Favoritas e recentes" (com o número do atalho Shift+1…9). */
  private renderPalTop(): void {
    const top = this.palTop;
    if (!top) return;
    top.innerHTML = '';
    const keys = this.filter ? [] : paletteTop(this.palState, (k) => this.palItems.has(k));
    if (!keys.length) return;
    const h = document.createElement('div');
    h.className = 'ed-grp';
    h.textContent = 'Favoritas e recentes';
    h.title = 'Shift+1–9: peças do topo · clique direito ou ☆ fixa uma peça';
    top.appendChild(h);
    const g = document.createElement('div');
    g.className = 'ed-grid';
    keys.forEach((k, i) => g.appendChild(this.palNode({ ...this.palItems.get(k)!, wide: false }, i + 1)));
    top.appendChild(g);
  }

  /** Uma peça da paleta: arrastar cria, clicar escolhe, clique direito/estrela fixa. */
  private palNode(it: PalItem, num?: number): HTMLDivElement {
    const key = paletteKey(it.kind, it.variant);
    const fav = this.palState.fav.includes(key);
    const d = document.createElement('div');
    d.className = `ed-pi${it.wide ? ' wide' : ''}${this.armed === key ? ' armed' : ''}`;
    d.dataset.key = key;
    d.title = `${it.name} — arraste para o mapa ou clique e depois clique no mapa${num ? ` (Shift+${num})` : ''} · clique direito: ${fav ? 'Desafixar' : 'Fixar'}`;
    if (it.img) {
      const im = document.createElement('img');
      im.src = it.img;
      im.draggable = false;
      im.addEventListener('error', () => {
        const ic = document.createElement('div');
        ic.className = 'ic';
        ic.textContent = it.icon ?? '◻';
        im.replaceWith(ic);
      });
      d.appendChild(im);
    } else {
      const ic = document.createElement('div');
      ic.className = 'ic';
      ic.textContent = it.icon ?? '◻';
      d.appendChild(ic);
    }
    const n = document.createElement('div');
    n.textContent = it.name;
    d.appendChild(n);
    if (num) {
      const b = document.createElement('span');
      b.className = 'num';
      b.textContent = String(num);
      d.appendChild(b);
    }
    const star = document.createElement('span');
    star.className = `star${fav ? ' on' : ''}`;
    star.textContent = fav ? '★' : '☆';
    star.title = fav ? 'Desafixar' : 'Fixar';
    star.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.toggleFav(key);
    });
    d.appendChild(star);
    d.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.toggleFav(key);
    });
    d.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.startNew(e, it.kind, it.variant, d);
    });
    return d;
  }

  private toggleFav(key: string): void {
    const was = this.palState.fav.includes(key);
    this.palState = paletteToggleFav(this.palState, key);
    savePalette(this.palState);
    // As estrelas da lista toda mudam: refaz a paleta (mantém a rolagem).
    const sc = this.pal.scrollTop;
    this.buildPalette();
    this.pal.scrollTop = sc;
    this.flash(`${this.palItems.get(key)?.name ?? key}: ${was ? 'desafixada' : 'fixada no topo da paleta'}.`);
  }

  /** Escolhe uma peça (clique na paleta ou Shift+1…9): o próximo clique no mapa a coloca. */
  private arm(key: string | null): void {
    this.armed = key && this.palItems.has(key) ? key : null;
    if (this.armed) this.bagArmed = null;
    this.pal.querySelectorAll('.ed-pi.armed').forEach((x) => x.classList.remove('armed'));
    if (!this.armed) return;
    this.pal.querySelectorAll<HTMLElement>('.ed-pi').forEach((x) => x.dataset.key === this.armed && x.classList.add('armed'));
    if (this.tool !== 'move') this.setTool('move');
    this.flash(`${this.palItems.get(this.armed)!.name}: clique no mapa para colocar (Esc cancela).`);
  }

  /** Coloca uma peça nova no mapa (soltar da paleta ou clique com peça escolhida). */
  private placeNew(kind: Kind, variant: string | undefined, p: { g: number; h: number }): boolean {
    if (kind === 'trigger' && this.els.filter((e) => e.kind === 'trigger').length >= TRIGGER_MAX) {
      this.flash(`No máximo ${TRIGGER_MAX} gatilhos por fase.`);
      return false;
    }
    if (kind === 'chest' && this.els.filter((e) => e.kind === 'chest').length >= CHEST_MAX) {
      this.flash(`No máximo ${CHEST_MAX} baús por fase.`);
      return false;
    }
    const r = addElement(this.def as any, this.els, kind, p.g - 0.5, kind === 'seg' ? 0 : Math.round(p.h), variant);
    if (r.id < 0) {
      this.flash(kind === 'sign' ? 'Esse cenário já tem uma placa.' : 'Não dá para pôr isso aqui.');
      return false;
    }
    this.palState = paletteUse(this.palState, paletteKey(kind, variant));
    savePalette(this.palState);
    this.renderPalTop();
    this.commit(r.els);
    this.selectOnly(r.id);
    return true;
  }

  // ---------- desenho ----------

  private tp(): number {
    return 64 * this.zoom;
  }
  private yOf(h: number): number {
    return (H_TOP - h) * this.tp();
  }
  private layerOf(k: Kind): string {
    return k === 'seg' || k === 'float' || k === 'wind' ? 'terrain' : k === 'enemy' ? 'enemy' : k === 'story' ? 'story' : k === 'versus' ? 'versus' : k === 'deco' ? 'deco' : 'other';
  }

  private setZoom(z: number, at?: { clientX: number }): void {
    const r = this.map.getBoundingClientRect();
    const px = at ? at.clientX - r.left : this.map.clientWidth / 2;
    const g = (this.map.scrollLeft + px) / this.tp();
    const bottom = this.map.scrollHeight - this.map.scrollTop;
    this.zoom = Math.max(0.2, Math.min(1.6, z));
    this.render();
    this.map.scrollLeft = g * this.tp() - px;
    this.map.scrollTop = this.map.scrollHeight - bottom;
  }

  /** Recalcula os problemas e desenha tudo. */
  private render(): void {
    const chk = checkLevel(this.def as any, this.els);
    this.problems = chk.problems;
    this.unreachable = chk.unreachable;
    const errs = this.problems.filter((p) => p.level === 'erro').length;
    const warns = this.problems.filter((p) => p.level === 'aviso').length;
    this.probBtn.textContent = errs || warns ? `⚠ ${errs} erro(s) · ${warns} aviso(s)` : this.problems.length ? `ℹ ${this.problems.length} dica(s)` : '✓ Sem problemas';
    this.probBtn.className = `ed-btn ${errs ? 'warn' : warns ? 'bad' : ''}`;
    const tp = this.tp();
    const n = screenCount(this.def as any);
    const W = n * SCREEN_TILES * tp;
    const H = (H_TOP - H_BOT) * tp;
    const w = this.world;
    w.innerHTML = '';
    this.brushEl = undefined;
    this.boxEl = undefined;
    w.style.width = `${W}px`;
    w.style.height = `${H}px`;
    const def = this.def as any;
    const sky = document.createElement('div');
    sky.className = 'ed-sky';
    const th = def.theme;
    if (th === 'cave' || th === 'haunted') sky.style.background = 'linear-gradient(#1a1626,#2c2a40)';
    else if (th === 'volcano' || def.ember) sky.style.background = 'linear-gradient(#3a1a1a,#8a3a2a)';
    else if (th === 'sky') sky.style.background = 'linear-gradient(#8ac8ff,#e0f0ff)';
    w.appendChild(sky);
    const water = document.createElement('div');
    water.className = 'ed-water';
    water.style.top = `${this.yOf(-1.2)}px`;
    if (def.swamp) water.style.background = 'linear-gradient(rgba(70,110,50,.45),rgba(30,60,30,.65))';
    if (th === 'volcano') water.style.background = 'linear-gradient(rgba(255,120,40,.55),rgba(160,30,10,.7))';
    w.appendChild(water);
    if (!this.hidden.has('preview') && this.shotsOf === def.id) {
      // Foto do jogo de verdade em cada cenário (mesmo enquadramento da câmera).
      this.shots.forEach((src, k) => {
        const im = document.createElement('img');
        im.className = 'ed-shot';
        im.src = src;
        im.draggable = false;
        im.style.left = `${k * SCREEN_TILES * tp}px`;
        im.style.top = `${this.yOf(0) - FLOOR_PX * this.zoom}px`;
        im.style.width = `${SCREEN_PX * this.zoom}px`;
        im.style.height = `${(SCREEN_PX * 9 / 16) * this.zoom}px`;
        im.style.opacity = String(this.shotAlpha);
        w.appendChild(im);
      });
    }
    const grid = document.createElement('div');
    grid.className = 'ed-gridlines';
    grid.style.backgroundImage = 'linear-gradient(90deg,#fff 1px,transparent 1px),linear-gradient(#fff 1px,transparent 1px)';
    grid.style.backgroundSize = `${tp}px ${tp}px`;
    w.appendChild(grid);
    const floor = document.createElement('div');
    floor.className = 'ed-floor';
    floor.style.top = `${this.yOf(0)}px`;
    w.appendChild(floor);
    const real = this.def.screens.length;
    for (let s = 0; s < n; s++) {
      const d = document.createElement('div');
      const arena = s >= real;
      d.className = `ed-scr${arena ? ' arena' : ''}`;
      d.style.left = `${s * SCREEN_TILES * tp}px`;
      d.style.width = `${SCREEN_TILES * tp}px`;
      const hd = document.createElement('div');
      hd.className = 'hd';
      const b = document.createElement('b');
      b.textContent = arena ? 'Arena do chefe' : `Cenário ${s + 1}${s === 2 ? ' · centro (versus)' : ''}`;
      hd.appendChild(b);
      if (!arena && this.zoom >= 0.3) {
        const sb = (t: string, title: string, fn: () => void, dis = false) => {
          this.btn(hd, t, fn, 'sm', title).disabled = dis;
        };
        sb('◀', 'Trocar com o cenário da esquerda', () => (this.dropTrail(), this.commit(swapScreens(def, this.els, s, -1))), s === 0);
        sb('▶', 'Trocar com o cenário da direita', () => (this.dropTrail(), this.commit(swapScreens(def, this.els, s, 1))), s === real - 1);
        sb('⧉', 'Duplicar este cenário (a cópia entra logo depois)', () => this.structOp(() => insertScreen(def, this.els, s + 1, s)));
        sb('＋', 'Inserir um cenário vazio depois deste', () => this.structOp(() => insertScreen(def, this.els, s + 1)));
        sb('⌫', 'Esvaziar este cenário (fica só o chão)', () => this.commit(clearScreen(this.els, s)));
        sb('✕', `Apagar este cenário (mínimo ${MIN_SCREENS})`, () => this.structOp(() => deleteScreen(def, this.els, s)), real <= MIN_SCREENS);
      }
      d.appendChild(hd);
      w.appendChild(d);
    }
    if (!this.hidden.has('backdrop')) this.backdropItems().forEach((it, i) => w.appendChild(this.bdNode(it, i, n)));
    this.drawTrail(w, W, H);
    const [gc, dc] = GROUND[def.tiles] ?? GROUND.tilemap;
    for (const e of this.els) {
      const layer = this.layerOf(e.kind);
      if (this.hidden.has(layer)) continue;
      const node = this.elNode(e, gc, dc);
      if (this.locked.has(layer)) {
        node.style.pointerEvents = 'none';
        node.style.opacity = '0.6';
        node.querySelectorAll<HTMLElement>('*').forEach((c) => (c.style.pointerEvents = 'none'));
      }
      w.appendChild(node);
    }
    // Véu da luz da fase (item 8), como no jogo: some junto com a prévia.
    const light = LIGHTS[(saneLight(def.light) ?? 'day') as LightKind];
    if (light.color !== undefined && !this.hidden.has('preview')) {
      const v = document.createElement('div');
      v.className = 'ed-veil';
      const c = light.color;
      v.style.background = `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${light.alpha ?? 0.3})`;
      if (light.stars) {
        // Estrelas fixas (mesmo lugar a cada desenho), no alto do céu.
        const rnd = (k: number) => {
          const x = Math.sin(k * 12.9898) * 43758.5453;
          return x - Math.floor(x);
        };
        const sky = this.yOf(4);
        for (let k = 0; k < n * 14; k++) {
          const st = document.createElement('div');
          st.className = 'ed-star';
          const sz = rnd(k + 0.7) < 0.3 ? 3 : 2;
          st.style.cssText = `left:${Math.round(rnd(k + 0.1) * W)}px;top:${Math.round(rnd(k + 0.4) * sky)}px;width:${sz}px;height:${sz}px;animation-delay:${(rnd(k + 0.9) * 2.2).toFixed(2)}s`;
          v.appendChild(st);
        }
      }
      w.appendChild(v);
    }
    if (this.shotBtn) {
      const has = this.shotsOf === def.id && this.shots.length > 0;
      this.shotBtn.textContent = this.capturing ? '📷 Fotografando…' : has && this.shotsStale ? '📷 Prévia (atualizar)' : '📷 Prévia do jogo';
      this.shotBtn.classList.toggle('bad', has && this.shotsStale);
    }
    this.drawMini();
    this.updateStatus();
    this.renderLayers();
    this.updateDoc();
  }

  /** Rastro do último teste: linha pontilhada por traço, ✖ nas mortes e bandeira se venceu. */
  private drawTrail(w: HTMLElement, W: number, H: number): void {
    const t = this.trail;
    if (this.trailItem) {
      const lb = this.trailItem.firstElementChild as HTMLElement | null;
      if (lb) lb.textContent = `${t && this.trailShow ? '✓ ' : ''}Rastro do último teste`;
      this.trailItem.disabled = !t;
      this.trailItem.title = t ? 'Mostra por onde o herói passou e onde morreu no último teste' : 'Sem rastro: teste a fase (T) para ver por onde o herói passou.';
    }
    if (!t || !this.trailShow) return;
    const NS = 'http://www.w3.org/2000/svg';
    const tp = this.tp();
    const pt = (x: number, y: number): [number, number] => {
      const { g, h } = trailGrid(x, y);
      return [Math.round(g * tp * 10) / 10, Math.round(this.yOf(h) * 10) / 10];
    };
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'ed-trail');
    svg.setAttribute('width', String(W));
    svg.setAttribute('height', String(H));
    const sw = Math.max(1.5, 3 * this.zoom);
    t.runs.forEach((r, i) => {
      const pts: string[] = [];
      for (let k = 0; k + 1 < r.length; k += 2) pts.push(pt(r[k], r[k + 1]).join(','));
      const last = i === t.runs.length - 1;
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('opacity', last ? '1' : '0.4');
      for (const [stroke, width, dash] of [['rgba(0,0,0,.75)', sw + 2.5, ''], ['#fff', sw, `${sw * 2.5} ${sw * 2}`]] as const) {
        const pl = document.createElementNS(NS, 'polyline');
        pl.setAttribute('points', pts.join(' '));
        pl.setAttribute('fill', 'none');
        pl.setAttribute('stroke', stroke);
        pl.setAttribute('stroke-width', String(width));
        pl.setAttribute('stroke-linecap', 'round');
        pl.setAttribute('stroke-linejoin', 'round');
        if (dash) pl.setAttribute('stroke-dasharray', dash);
        g.appendChild(pl);
      }
      svg.appendChild(g);
    });
    const fs = Math.max(12, 30 * this.zoom);
    const mark = (x: number, y: number, txt: string, fill: string, title: string, cls = '') => {
      const [px, py] = pt(x, y);
      const tx = document.createElementNS(NS, 'text');
      tx.setAttribute('x', String(px));
      tx.setAttribute('y', String(py));
      tx.setAttribute('text-anchor', 'middle');
      tx.setAttribute('dominant-baseline', 'central');
      tx.setAttribute('font-size', String(fs));
      tx.setAttribute('font-weight', '700');
      tx.setAttribute('fill', fill);
      tx.setAttribute('stroke', '#000');
      tx.setAttribute('stroke-width', '1.5');
      tx.setAttribute('paint-order', 'stroke');
      if (cls) tx.setAttribute('class', cls);
      tx.textContent = txt;
      const ti = document.createElementNS(NS, 'title');
      ti.textContent = title;
      tx.appendChild(ti);
      svg.appendChild(tx);
    };
    for (let k = 0; k + 1 < t.deaths.length; k += 2) mark(t.deaths[k], t.deaths[k + 1], '✖', '#ff3b3b', 'Morreu aqui', 'die');
    const lr = t.runs[t.runs.length - 1];
    if (t.end === 'win' && lr && lr.length >= 2) mark(lr[lr.length - 2], lr[lr.length - 1] - 40, '⚑', '#7dff8a', 'Venceu aqui');
    w.appendChild(svg);
  }

  /** Cenários mudaram de lugar: o rastro ficaria fora do lugar. */
  private dropTrail(): void {
    if (!this.trail) return;
    clearTrail();
    this.trail = null;
  }

  private elNode(e: El, gc: string, dc: string): HTMLElement {
    const tp = this.tp();
    const d = document.createElement('div');
    d.className = `ed-el${this.sel.has(e.id) ? ' sel' : ''}${this.unreachable.has(e.id) ? ' bad' : ''}`;
    d.dataset.id = String(e.id);
    if (this.unreachable.has(e.id)) d.title = 'Fora de alcance: não dá para chegar aqui pulando';
    const x = gOf(e) * tp;
    const place = (left: number, top: number, wd: number, ht: number) => {
      d.style.left = `${left}px`;
      d.style.top = `${top}px`;
      d.style.width = `${wd}px`;
      d.style.height = `${ht}px`;
    };
    const handles = () => {
      for (const side of ['l', 'r'] as const) {
        const hd = document.createElement('div');
        hd.className = `ed-hd ${side}`;
        hd.title = 'Arraste para mudar o tamanho';
        hd.addEventListener('pointerdown', (ev) => {
          if (this.tool !== 'move' || this.spaceDown) return;
          this.startDrag(ev, e, side === 'l' ? 'left' : 'right');
        });
        d.appendChild(hd);
      }
    };
    if (e.kind === 'seg') {
      d.classList.add('ed-seg');
      d.style.setProperty('--g', gc);
      d.style.setProperty('--d', dc);
      place(x, this.yOf(e.h), (e.len ?? 1) * tp, this.yOf(H_BOT) - this.yOf(e.h));
      handles();
    } else if (e.kind === 'float') {
      d.classList.add('ed-float');
      d.style.setProperty('--g', gc);
      d.style.setProperty('--d', dc);
      place(x, this.yOf(e.h), (e.len ?? 1) * tp, tp * 0.6);
      handles();
    } else if (e.kind === 'wind') {
      d.classList.add('ed-wind');
      const g = groundAtEl(this.els, e.screen, e.tile) ?? 0;
      place(x, this.yOf(H_TOP - 0.5), (e.len ?? 1) * tp, this.yOf(g) - this.yOf(H_TOP - 0.5));
      handles();
      const ic = document.createElement('div');
      ic.textContent = '💨 vento';
      ic.style.cssText = 'text-align:center;margin-top:30%;font-size:12px;pointer-events:none';
      d.appendChild(ic);
    } else if (e.kind === 'trigger') {
      this.triggerNode(d, e, place);
      handles();
    } else if (e.kind === 'ghost' || e.kind === 'crumble') {
      d.classList.add('ed-range');
      d.style.background = e.kind === 'ghost' ? 'rgba(170,140,255,.45)' : 'rgba(200,120,80,.55)';
      place(x, this.yOf(e.h), (e.len ?? 1) * tp, tp * 0.5);
      handles();
    } else if (e.kind === 'ladder') {
      const toH = (e.data as number[])[3] ?? e.h + 3;
      d.classList.add('ed-pt');
      place(x + tp * 0.2, this.yOf(toH), tp * 0.6, Math.max(tp * 0.5, this.yOf(e.h) - this.yOf(toH)));
      d.style.background = 'repeating-linear-gradient(0deg,#c07d45 0 4px,transparent 4px 14px),linear-gradient(90deg,#8f5532 0 18%,transparent 18% 82%,#8f5532 82%)';
      this.label(d, `Escada ${e.h}→${toH}`);
    } else if (e.kind === 'hanger') {
      const sz = tp * 0.9;
      const top = this.yOf(H_TOP - 2.2);
      d.classList.add('ed-pt');
      place(x + (tp - sz) / 2, top, sz, sz);
      const th = document.createElement('div');
      th.className = 'ed-thread';
      th.style.left = `${sz / 2}px`;
      th.style.bottom = '100%';
      th.style.height = `${top}px`;
      d.appendChild(th);
      const a = this.enemyArt('spider');
      if (a) this.img(d, a, '🕷️', sz);
      else this.icon(d, '🕷️', sz);
      this.label(d, 'Aranha pendurada');
    } else {
      // Pontos: figura em pé em cima da altura.
      const h = shownH(this.els, e);
      let sz = tp * 0.95;
      let icon = KIND_ICON[e.kind] ?? '◆';
      let img: string | null | undefined;
      let name = KIND_NAME[e.kind];
      const data = e.data as any;
      let wings = false;
      let lift = 0;
      let carry: ItemId | undefined;
      if (e.kind === 'enemy') {
        img = this.enemyArt(data[1]);
        icon = '👾';
        name = enemyName(data[1]);
        sz = tp * 1.3;
        if (data[2] === 1) {
          wings = true;
          lift = 1.5;
          name += ' com asas';
        }
        if (data[3]) {
          carry = data[3] as ItemId;
          name += ` · carrega ${ITEM_NAME[carry] ?? carry}`;
        }
      } else if (e.kind === 'chest') {
        const c = data as ChestDef;
        img = this.tex(['prop_chest']);
        name = `Baú: ${enemyName(c.e)}${c.w ? ' com asas' : ''}`;
        sz = tp * 0.95;
      } else if (e.kind === 'story' || e.kind === 'versus') {
        icon = ITEM_ICON[data[1] as ItemId] ?? '❔';
        img = this.itemArt(data[1]);
        name = `${ITEM_NAME[data[1] as ItemId] ?? data[1]}${e.kind === 'versus' ? ' (versus)' : ''}`;
        sz = tp * 0.75;
      } else if (e.kind === 'deco') {
        const dd = DECO[data[1]];
        icon = dd?.[0] ?? '◆';
        name = dd?.[1] ?? data[1];
        img = this.decoArt(data[1]);
        sz = tp * (BIG_DECO.has(data[1]) ? 2 : 0.9);
      } else if (e.kind === 'sign') {
        name = `“${data[1]}”`;
      } else if (e.kind === 'vstart') {
        icon = data === 0 ? '①' : '②';
        name = `Início versus P${data + 1}`;
      } else if (e.kind === 'start') {
        img = this.tex(['skull_idle']);
        name = '🚩 Início';
      } else if (e.kind === 'block') {
        icon = data[3] === 'blue' ? '🟦' : '🟥';
      } else if (e.kind === 'sheep') {
        img = this.tex(['sheep_idle']);
      } else if (e.kind === 'hdoor') {
        name = `Porta ${data.id}${data.exit ? ' (saída)' : data.to ? ` → ${data.to}` : ''}`;
      } else if (e.kind === 'candle' && data.big) {
        name = 'Vela grande';
      }
      d.classList.add('ed-pt');
      place(x + (tp - sz) / 2, this.yOf(h + lift) - sz, sz, sz);
      if (img) this.img(d, img, icon, sz);
      else this.icon(d, icon, sz);
      if (wings) {
        for (const side of ['l', 'r']) {
          const w = document.createElement('img');
          w.className = `ed-wing ${side}`;
          w.src = wingArt();
          w.draggable = false;
          d.appendChild(w);
        }
      }
      if (carry) {
        const c = document.createElement('div');
        c.className = 'ed-carry';
        const art = this.itemArt(carry);
        if (art) {
          const im = document.createElement('img');
          im.src = art;
          im.draggable = false;
          c.appendChild(im);
        } else {
          c.textContent = ITEM_ICON[carry] ?? '❔';
          c.style.fontSize = `${sz * 0.35}px`;
        }
        d.appendChild(c);
      }
      this.label(d, name);
    }
    d.addEventListener('pointerdown', (ev) => this.onElDown(ev, e));
    return d;
  }

  private img(d: HTMLElement, src: string, fallback: string, sz: number): void {
    const im = document.createElement('img');
    im.src = src;
    im.draggable = false;
    im.addEventListener('error', () => {
      im.remove();
      this.icon(d, fallback, sz);
    });
    d.appendChild(im);
  }
  private icon(d: HTMLElement, icon: string, sz: number): void {
    const ic = document.createElement('div');
    ic.className = 'ic';
    ic.style.setProperty('--fs', `${sz * 0.85}px`);
    ic.textContent = icon;
    d.prepend(ic);
  }
  private label(d: HTMLElement, text: string): void {
    if (this.zoom < 0.35) return;
    const lb = document.createElement('div');
    lb.className = 'lb';
    lb.textContent = text;
    d.appendChild(lb);
  }

  // ---------- minimapa ----------

  private drawMini(): void {
    const c = this.mini;
    if (!this.def || !c.isConnected) return;
    const dpr = window.devicePixelRatio || 1;
    const Wc = c.clientWidth;
    const Hc = c.clientHeight;
    if (!Wc || !Hc) return;
    c.width = Wc * dpr;
    c.height = Hc * dpr;
    const x = c.getContext('2d');
    if (!x) return;
    x.scale(dpr, dpr);
    const n = screenCount(this.def as any) * SCREEN_TILES;
    const tw = Wc / n;
    const th = Hc / (H_TOP - H_BOT);
    const y = (h: number) => (H_TOP - h) * th;
    x.fillStyle = '#20324a';
    x.fillRect(0, 0, Wc, Hc);
    const [gc, dc] = GROUND[(this.def as any).tiles] ?? GROUND.tilemap;
    for (const e of this.els) {
      const g = gOf(e);
      if (e.kind === 'seg') {
        x.fillStyle = dc;
        x.fillRect(g * tw, y(e.h), (e.len ?? 1) * tw, Hc - y(e.h));
        x.fillStyle = gc;
        x.fillRect(g * tw, y(e.h), (e.len ?? 1) * tw, 2);
      } else if (e.kind === 'float') {
        x.fillStyle = this.unreachable.has(e.id) ? '#ff5a5a' : gc;
        x.fillRect(g * tw, y(e.h), (e.len ?? 1) * tw, 3);
      }
    }
    for (const e of this.els) {
      const col = e.kind === 'enemy' ? '#ff6a6a' : e.kind === 'story' || e.kind === 'secret' || e.kind === 'key' ? '#ffd54a' : e.kind === 'start' ? '#7aff8a' : null;
      if (!col) continue;
      x.fillStyle = col;
      x.fillRect(gOf(e) * tw + tw / 2 - 1.5, y(shownH(this.els, e)) - 5, 3, 4);
    }
    x.strokeStyle = 'rgba(255,255,255,.35)';
    x.lineWidth = 1;
    for (let s = 1; s < n / SCREEN_TILES; s++) {
      x.beginPath();
      x.moveTo(s * SCREEN_TILES * tw + 0.5, 0);
      x.lineTo(s * SCREEN_TILES * tw + 0.5, Hc);
      x.stroke();
    }
    x.strokeStyle = '#ffd54a';
    for (const id of this.sel) {
      const e = this.els.find((q) => q.id === id);
      if (e) x.strokeRect(gOf(e) * tw - 1, y(shownH(this.els, e)) - 6, (e.len ?? 1) * tw + 2, 8);
    }
    const tp = this.tp();
    x.strokeStyle = '#fff';
    x.lineWidth = 2;
    x.strokeRect((this.map.scrollLeft / tp) * tw, 1, (this.map.clientWidth / tp) * tw, Hc - 2);
  }

  // ---------- ponteiro ----------

  /** Ponteiro -> posição no mapa (tiles, com fração). */
  private at(ev: { clientX: number; clientY: number }): { g: number; h: number; inside: boolean } {
    const r = this.map.getBoundingClientRect();
    const x = ev.clientX - r.left + this.map.scrollLeft;
    const y = ev.clientY - r.top + this.map.scrollTop;
    const inside = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
    return { g: x / this.tp(), h: H_TOP - y / this.tp(), inside };
  }

  private onElDown(ev: PointerEvent, e: El): void {
    if ((ev.target as HTMLElement).classList.contains('ed-hd')) return;
    if (this.tool !== 'move' || this.spaceDown || ev.button === 1) return; // o mapa cuida
    if (ev.button === 0 && this.mapPick(ev, this.at(ev))) return;
    const layer = this.layerOf(e.kind);
    if (this.autoLayer && layer !== this.activeLayer) return; // fora da camada ativa: o mapa cuida (laço)
    if (layer !== this.activeLayer) {
      this.activeLayer = layer;
      this.renderLayers();
      this.updateDoc();
    }
    if (this.bdSel !== null) {
      this.bdSel = null;
      this.world.querySelectorAll('.ed-bd.sel').forEach((x) => x.classList.remove('sel'));
    }
    this.startDrag(ev, e, 'move');
  }

  private startDrag(ev: PointerEvent, e: El, mode: 'move' | 'left' | 'right'): void {
    ev.preventDefault();
    ev.stopPropagation();
    if (ev.shiftKey && mode === 'move') {
      // Shift+clique: junta ou tira da seleção.
      if (this.sel.has(e.id)) this.sel.delete(e.id);
      else this.sel.add(e.id);
      this.refreshSel();
      return;
    }
    if (!this.sel.has(e.id) || mode !== 'move') {
      this.sel.clear();
      this.sel.add(e.id);
      this.refreshSel();
    }
    const p = this.at(ev);
    this.drag = { id: e.id, mode, startX: ev.clientX, startY: ev.clientY, g0: p.g, h0: p.h, orig: e, moved: false };
  }

  private onMapDown = (ev: PointerEvent): void => {
    if (this.drag) return;
    const t = ev.target as HTMLElement;
    if (t.closest('.hd')) return; // botões dos cenários
    if (this.bdSel !== null && !t.closest('.ed-bd')) {
      this.bdSel = null;
      this.world.querySelectorAll('.ed-bd.sel').forEach((x) => x.classList.remove('sel'));
    }
    const p = this.at(ev);
    if (ev.button === 0 && !this.spaceDown && this.tool === 'move' && this.mapPick(ev, p)) return;
    if (this.armed && ev.button === 0 && !this.spaceDown && this.tool === 'move' && !t.closest('.ed-el')) {
      ev.preventDefault();
      const it = this.palItems.get(this.armed);
      this.arm(null);
      if (it && p.inside) this.placeNew(it.kind, it.variant, p);
      return;
    }
    if (this.tool === 'pan' || this.spaceDown || ev.button === 1) {
      ev.preventDefault();
      this.drag = { mode: 'pan', startX: ev.clientX, startY: ev.clientY, g0: p.g, h0: p.h, moved: false, scroll: [this.map.scrollLeft, this.map.scrollTop] };
      return;
    }
    if (this.tool === 'paint' || this.tool === 'hole') {
      ev.preventDefault();
      this.drag = { mode: 'paint', startX: ev.clientX, startY: ev.clientY, g0: p.g, h0: p.h, moved: true, base: this.els };
      this.paintAt(ev);
      return;
    }
    if (this.tool === 'erase') {
      ev.preventDefault();
      this.drag = { mode: 'erase', startX: ev.clientX, startY: ev.clientY, g0: p.g, h0: p.h, moved: false, base: this.els };
      this.eraseAt(ev);
      return;
    }
    if (!t.closest('.ed-el')) {
      // Arrastar no vazio: seleção em caixa (como o "multigrab").
      ev.preventDefault();
      if (!ev.shiftKey && this.sel.size) {
        this.sel.clear();
        this.refreshSel();
      }
      this.drag = { mode: 'box', startX: ev.clientX, startY: ev.clientY, g0: p.g, h0: p.h, moved: false };
    }
  };

  private startNew(ev: PointerEvent, kind: Kind, variant: string | undefined, src: HTMLElement): void {
    ev.preventDefault();
    const ghost = src.cloneNode(true) as HTMLElement;
    ghost.classList.add('ed-ghost');
    ghost.style.width = `${src.offsetWidth}px`;
    ghost.style.left = `${ev.clientX}px`;
    ghost.style.top = `${ev.clientY}px`;
    document.body.appendChild(ghost);
    this.drag = { mode: 'new', kind, variant, startX: ev.clientX, startY: ev.clientY, g0: 0, h0: 0, ghost, moved: false };
  }

  private onMove = (ev: PointerEvent): void => {
    const p = this.at(ev);
    if (p.inside) {
      this.hover = { g: p.g, h: p.h };
      const s = Math.floor(p.g / SCREEN_TILES);
      this.posEl.textContent = `cenário ${s + 1} · tile ${Math.floor(p.g) - s * SCREEN_TILES} · altura ${Math.floor(p.h)}`;
      this.brush(p);
    }
    const dr = this.drag;
    if (!dr) return;
    if (Math.abs(ev.clientX - dr.startX) + Math.abs(ev.clientY - dr.startY) > 3) dr.moved = true;
    switch (dr.mode) {
      case 'new':
        dr.ghost!.style.left = `${ev.clientX}px`;
        dr.ghost!.style.top = `${ev.clientY}px`;
        return;
      case 'pan':
        this.map.scrollLeft = dr.scroll![0] - (ev.clientX - dr.startX);
        this.map.scrollTop = dr.scroll![1] - (ev.clientY - dr.startY);
        return;
      case 'paint':
        this.paintAt(ev);
        return;
      case 'erase':
        this.eraseAt(ev);
        return;
      case 'box':
        this.drawBox(dr, p);
        return;
      default:
        break;
    }
    if (!dr.moved) return;
    // Prévia do arraste: aplica numa cópia e redesenha só o que mudou.
    const next = this.dragResult(ev, dr);
    const [gc, dc] = GROUND[(this.def as any).tiles] ?? GROUND.tilemap;
    const saved = this.els;
    this.els = next;
    for (const id of dr.mode === 'move' ? this.sel : new Set([dr.id!])) {
      const e = next.find((x) => x.id === id);
      const node = this.world.querySelector(`[data-id="${id}"]`);
      if (!e || !node) continue;
      const nn = this.elNode(e, gc, dc);
      nn.classList.add('drag');
      node.replaceWith(nn);
    }
    this.els = saved;
    const e = next.find((x) => x.id === dr.id);
    if (e) this.msgEl.textContent = `${KIND_NAME[e.kind]} → cenário ${e.screen + 1} · tile ${e.tile}${hasHeight(e.kind) || e.kind === 'seg' || e.kind === 'float' ? ` · altura ${e.h}` : ''}${e.len !== undefined ? ` · tamanho ${e.len}` : ''}${this.sel.size > 1 ? ` (+${this.sel.size - 1})` : ''}`;
  };

  /** Mostra onde o pincel vai pintar. */
  private brush(p: { g: number; h: number }): void {
    if (this.tool !== 'paint' && this.tool !== 'hole') return;
    if (!this.brushEl || !this.brushEl.isConnected) {
      this.brushEl = document.createElement('div');
      this.brushEl.className = 'ed-brush';
      this.world.appendChild(this.brushEl);
    }
    const tp = this.tp();
    const g = Math.floor(p.g);
    const paint = this.tool === 'paint';
    Object.assign(this.brushEl.style, {
      left: `${g * tp}px`,
      width: `${tp}px`,
      top: `${paint ? this.yOf(this.paintH) : 0}px`,
      height: `${paint ? this.yOf(H_BOT) - this.yOf(this.paintH) : this.yOf(H_BOT)}px`,
      background: paint ? 'rgba(255,255,255,.18)' : 'rgba(255,80,80,.18)',
    });
  }

  private paintAt(ev: PointerEvent): void {
    const p = this.at(ev);
    const g = Math.floor(p.g);
    if (g < 0) return;
    const s = Math.floor(g / SCREEN_TILES);
    if (s >= screenCount(this.def as any)) return;
    const t = g - s * SCREEN_TILES;
    const next = paintGround(this.els, s, t, t, this.tool === 'paint' ? this.paintH : null);
    if (next !== this.els) {
      this.els = next;
      this.render();
      this.brush(p);
    }
  }

  private eraseAt(ev: PointerEvent): void {
    const hit = document.elementsFromPoint(ev.clientX, ev.clientY).find((n) => n instanceof HTMLElement && n.dataset.id !== undefined && this.world.contains(n)) as HTMLElement | undefined;
    if (!hit) return;
    const id = Number(hit.dataset.id);
    const e = this.els.find((x) => x.id === id);
    if (!e || e.kind === 'seg') return; // chão sai com a ferramenta de buraco
    const next = removeElement(this.els, id);
    if (next !== this.els) {
      this.els = next;
      this.sel.delete(id);
      this.render();
    }
  }

  private drawBox(dr: DragState, p: { g: number; h: number }): void {
    if (!dr.moved) return;
    if (!this.boxEl || !this.boxEl.isConnected) {
      this.boxEl = document.createElement('div');
      this.boxEl.className = 'ed-box';
      this.world.appendChild(this.boxEl);
    }
    const tp = this.tp();
    const [x0, x1] = [Math.min(dr.g0, p.g), Math.max(dr.g0, p.g)];
    const [h0, h1] = [Math.min(dr.h0, p.h), Math.max(dr.h0, p.h)];
    Object.assign(this.boxEl.style, { left: `${x0 * tp}px`, width: `${(x1 - x0) * tp}px`, top: `${this.yOf(h1)}px`, height: `${(h1 - h0) * tp}px` });
  }

  private dragResult(ev: PointerEvent, dr: DragState): El[] {
    const p = this.at(ev);
    const o = dr.orig!;
    if (dr.mode === 'target') {
      // Alvo do gatilho: muda o deslocamento (dx) e a altura (th); a zona fica onde está.
      const d0 = o.data as TriggerDef;
      const dx = Math.max(-TRIGGER_DX_MAX, Math.min(TRIGGER_DX_MAX, (d0.dx ?? 0) + Math.round(p.g - dr.g0)));
      const th = Math.max(-2, Math.min(9, (d0.th ?? 0) + Math.round(p.h - dr.h0)));
      return setField(setField(this.els, o.id, 'dx', dx), o.id, 'th', th);
    }
    if (dr.mode === 'move') {
      const dg = Math.round(p.g - dr.g0);
      const dh = Math.round(p.h - dr.h0);
      if (this.sel.size > 1) return moveMany(this.def as any, this.els, [...this.sel], dg, dh);
      return moveElement(this.def as any, this.els, o.id, gOf(o) + dg, o.h + dh);
    }
    const g0 = gOf(o);
    const end = g0 + (o.len ?? 1);
    if (dr.mode === 'left') {
      const ng = Math.min(end - 1, Math.max(o.screen * SCREEN_TILES, Math.round(p.g)));
      return resizeElement(this.els, o.id, ng - o.screen * SCREEN_TILES, end - ng);
    }
    const ne = Math.max(g0 + 1, Math.min((o.screen + 1) * SCREEN_TILES, Math.round(p.g)));
    return resizeElement(this.els, o.id, o.tile, ne - g0);
  }

  private onUp = (ev: PointerEvent): void => {
    const dr = this.drag;
    if (!dr) return;
    this.drag = null;
    switch (dr.mode) {
      case 'new': {
        dr.ghost?.remove();
        const p = this.at(ev);
        if (!dr.moved) {
          // Clique sem arrastar: escolhe a peça (o próximo clique no mapa a coloca).
          this.arm(paletteKey(dr.kind!, dr.variant));
          return;
        }
        if (!p.inside) return;
        this.arm(null);
        this.placeNew(dr.kind!, dr.variant, p);
        return;
      }
      case 'pan':
        return;
      case 'paint':
      case 'erase':
        if (this.els !== dr.base) {
          const after = this.els;
          this.els = dr.base!;
          this.commit(after);
        }
        return;
      case 'box': {
        this.boxEl?.remove();
        if (!dr.moved) return;
        const p = this.at(ev);
        for (const id of inRect(this.els, dr.g0, p.g, dr.h0, p.h)) {
          const e = this.els.find((x) => x.id === id)!;
          if (e.kind !== 'seg' && !this.hidden.has(this.layerOf(e.kind)) && !this.locked.has(this.layerOf(e.kind)) && (!this.autoLayer || this.layerOf(e.kind) === this.activeLayer)) this.sel.add(id);
        }
        this.refreshSel();
        if (this.sel.size) this.flash(`${this.sel.size} selecionado(s). Arraste um para mover todos.`);
        return;
      }
      default:
        break;
    }
    if (!dr.moved) {
      this.render();
      return;
    }
    this.commit(this.dragResult(ev, dr));
  };

  // ---------- teclado ----------

  private onKeyUp = (ev: KeyboardEvent): void => {
    if (ev.key === ' ') this.spaceDown = false;
    ev.stopPropagation();
  };

  private onKey = (ev: KeyboardEvent): void => {
    const tag = (ev.target as HTMLElement)?.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    // O jogo por baixo não recebe nada enquanto o editor está aberto.
    ev.stopPropagation();
    if (typing) {
      // Enter num campo de janela que pede um nome (bolsa): confirma.
      const t0 = ev.target as HTMLElement;
      if (ev.key === 'Enter' && t0.dataset.enter !== undefined) {
        ev.preventDefault();
        (t0.closest('.ed-modal')?.querySelector('.ed-btn.go') as HTMLButtonElement | null)?.click();
        return;
      }
      if (ev.key === 'Escape') {
        const t = ev.target as HTMLElement;
        if (t.closest('.ed-modal')) t.closest('.ed-modal')!.remove();
        else t.blur();
      }
      return;
    }
    const modal = document.querySelector('.ed-modal');
    if (modal) {
      if (ev.key === 'Escape') modal.remove();
      return;
    }
    const k = ev.key;
    const mod = ev.ctrlKey || ev.metaKey;
    const lk = k.toLowerCase();
    if (mod) {
      const acts: Record<string, () => void> = {
        z: () => (ev.shiftKey ? this.doRedo() : this.doUndo()),
        y: () => this.doRedo(),
        c: () => this.copy(),
        x: () => this.cut(),
        v: () => this.paste(),
        d: () => this.duplicate(),
        a: () => this.selectAll(),
        s: () => this.flash('Tudo já é salvo sozinho, a cada mudança.'),
      };
      if (acts[lk]) {
        ev.preventDefault();
        acts[lk]();
      }
      return;
    }
    if (k === ' ') {
      this.spaceDown = true;
      ev.preventDefault();
      return;
    }
    if (k === 'Escape') {
      // Não fecha o editor (fácil demais de apertar sem querer): tira a seleção e volta a mover.
      if (this.pickTarget !== null) {
        this.pickTarget = null;
        this.flash('Escolha do alvo cancelada.');
      } else if (this.bagArmed) {
        this.armBag(null);
        this.updateStatus();
      } else if (this.armed) {
        this.arm(null);
        this.updateStatus();
      } else if (this.sel.size) this.selectNone();
      else if (this.tool !== 'move') this.setTool('move');
      else this.flash('Para sair, use ✕ Fechar.');
      return;
    }
    // Shift+1…9 (pelo código da tecla: com Shift o texto muda conforme o teclado): peças do topo.
    if (ev.shiftKey && /^Digit[1-9]$/.test(ev.code)) {
      ev.preventDefault();
      const keys = paletteTop(this.palState, (key) => this.palItems.has(key));
      const key = keys[Number(ev.code.slice(5)) - 1];
      if (!key) return this.flash('Nada nesse número ainda: use ou fixe peças para enchê-las no topo da paleta.');
      // Com o mouse no mapa, coloca ali; senão, fica pronta para o próximo clique.
      if (this.map.matches(':hover') && this.tool === 'move') {
        const it = this.palItems.get(key)!;
        this.arm(null);
        this.placeNew(it.kind, it.variant, this.hover);
      } else this.arm(key);
      return;
    }
    if (k === '?') return this.help();
    if (k === 'PageUp') return this.load(Math.max(0, this.idx - 1));
    if (k === 'PageDown') return this.maker ? undefined : this.load(Math.min(LEVELS.length - 1, this.idx + 1));
    if (k === '+' || k === '=') return this.setZoom(this.zoom * 1.25);
    if (k === '-') return this.setZoom(this.zoom / 1.25);
    if (k === '0') return this.fit();
    if (lk === 't') return this.test(!ev.shiftKey);
    if (lk === 'b' && ev.shiftKey) return this.bagSave();
    if (lk === 'f') {
      ev.preventDefault();
      if (this.libTab !== 'pal') this.setLibTab('pal');
      (this.pal.querySelector('input') as HTMLInputElement)?.focus();
      return;
    }
    const tool = TOOLS.find((t) => t[3].toLowerCase() === lk);
    if (tool) return this.setTool(tool[0]);
    if (/^[1-6]$/.test(k)) {
      this.paintH = Number(k) - 1;
      this.paintInput.value = String(this.paintH);
      this.setTool('paint');
      this.flash(`Pincel de chão na altura ${this.paintH}.`);
      return;
    }
    if (k === 'Delete' || k === 'Backspace') {
      ev.preventDefault();
      if (this.bdSel !== null && !this.sel.size) this.removeBackdrop(this.bdSel);
      else this.remove();
      return;
    }
    if ((k === 'p' || k === 'P') && !ev.ctrlKey && !ev.metaKey) {
      void this.capturePreview();
      return;
    }
    const dx = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0;
    const dh = k === 'ArrowUp' ? 1 : k === 'ArrowDown' ? -1 : 0;
    if ((dx || dh) && this.sel.size) {
      ev.preventDefault();
      const step = ev.shiftKey ? 5 : 1;
      this.commit(moveMany(this.def as any, this.els, [...this.sel], dx * step, dh));
    } else if (dx) {
      ev.preventDefault();
      this.map.scrollLeft += dx * SCREEN_TILES * this.tp() * 0.5;
    }
  };

  // ---------- ações ----------

  private commit(next: El[] | null): void {
    if (!next || next === this.els) {
      this.render();
      return;
    }
    this.undo.push(this.els);
    if (this.undo.length > 300) this.undo.shift();
    this.redo = [];
    this.els = next;
    for (const id of [...this.sel]) if (!next.some((e) => e.id === id)) this.sel.delete(id);
    this.save();
    this.render();
    this.renderProps();
  }

  /** Mudança no número de cenários: a fase muda junto (o desfazer recomeça daqui). */
  private structOp(fn: () => { def: any; els: El[] } | null): void {
    const r = fn();
    if (!r) {
      this.flash(`A fase precisa de pelo menos ${MIN_SCREENS} cenários.`);
      return;
    }
    this.dropTrail();
    const ed = editableOf(writeElements(r.def, r.els));
    applyEditable(this.def as any, ed);
    this.els = listElements(this.def as any);
    this.undo = [];
    this.redo = [];
    this.sel.clear();
    this.persist(ed);
    this.fillLevels();
    this.render();
    this.renderProps();
    this.flash('Cenários mudaram (o desfazer recomeça daqui).');
  }

  /** Guarda a fase: rascunho da história ou, na Oficina, a fase do jogador (pede nova prova). */
  private persist(ed: Editable): boolean {
    if (this.maker) {
      const lv = editMaker(this.maker, ed);
      this.updateMakerBtn();
      return !!lv;
    }
    this.edits[this.def.id] = ed;
    return saveEdits(this.edits);
  }

  private updateMakerBtn(): void {
    if (!this.makerBtn || !this.maker) return;
    const ok = !!getMaker(this.maker)?.cleared;
    this.makerBtn.classList.toggle('go', ok);
    this.makerBtn.classList.toggle('bad', !ok);
    this.makerBtn.title = ok ? 'Gera o código para mandar a um amigo' : 'Vença a fase (Testar) para poder compartilhar';
  }

  /** Oficina: código da fase, só depois da prova de conclusão (vencer a versão atual). */
  private async makerShare(): Promise<void> {
    const lv = this.maker ? getMaker(this.maker) : undefined;
    if (!lv) return;
    if (!lv.cleared) {
      this.modal('Falta a prova de conclusão', (b) => {
        const p = document.createElement('p');
        p.textContent = 'Para compartilhar, vença esta fase uma vez (▶ Testar do início e chegue ao fim). Qualquer mudança depois pede uma nova prova.';
        b.appendChild(p);
        this.btn(b, '⏮ Fazer a prova agora', () => {
          document.querySelector('.ed-modal')?.remove();
          this.test(false);
        }, 'go');
      });
      return;
    }
    const ed = shareEd(lv.uid);
    if (!ed) return;
    const code = await encodeLevel('maker', ed);
    const rev = ed.props?.share?.r ?? 1;
    navigator.clipboard?.writeText(code).catch(() => undefined);
    this.modal(`Código de "${lv.name}"`, (b) => {
      const p = document.createElement('p');
      p.className = 'ed-hint';
      p.textContent = `Copiado (${code.length} letras). O amigo abre a Oficina, clica em "Jogar código" e cola.`;
      const ta = document.createElement('textarea');
      ta.rows = 6;
      ta.readOnly = true;
      ta.value = code;
      b.append(p);
      if (rev > 1) {
        const v = document.createElement('p');
        v.className = 'ed-hint';
        v.textContent = `Versão ${rev}: quem já tem a fase recebe o aviso para trocar.`;
        b.append(v);
      }
      b.append(ta);
      setTimeout(() => ta.select(), 0);
    });
  }

  private save(): void {
    if (this.shotsOf === this.def.id) this.shotsStale = true;
    const ed = editableOf(writeElements(this.def as any, this.els));
    applyEditable(this.def as any, ed);
    const ok = this.persist(ed);
    this.fillLevels();
    if (!ok) this.flash('Não deu para salvar neste navegador (armazenamento cheio ou bloqueado). Use Exportar.');
  }

  private doUndo(): void {
    const prev = this.undo.pop();
    if (!prev) return this.flash('Nada para desfazer.');
    this.redo.push(this.els);
    this.els = prev;
    for (const id of [...this.sel]) if (!prev.some((e) => e.id === id)) this.sel.delete(id);
    this.save();
    this.render();
    this.renderProps();
  }
  private doRedo(): void {
    const nx = this.redo.pop();
    if (!nx) return this.flash('Nada para refazer.');
    this.undo.push(this.els);
    this.els = nx;
    for (const id of [...this.sel]) if (!nx.some((e) => e.id === id)) this.sel.delete(id);
    this.save();
    this.render();
    this.renderProps();
  }

  private remove(): void {
    if (!this.sel.size) return;
    const next = removeMany(this.els, [...this.sel]);
    if (next.length === this.els.length) {
      this.flash('O início da fase não pode ser apagado (só movido).');
      return;
    }
    this.sel.clear();
    this.commit(next);
  }

  private copy(): Clip | null {
    if (!this.sel.size) {
      this.flash('Escolha algo para copiar.');
      return null;
    }
    const clip = copyEls(this.els, [...this.sel]);
    if (!clip.items.length) return null;
    clipboard = clip;
    try {
      window.localStorage.setItem(CLIP, JSON.stringify(clip));
    } catch {
      /* sem armazenamento */
    }
    this.flash(`${clip.items.length} elemento(s) copiado(s). Ctrl+V cola onde o mouse estiver (até em outra fase).`);
    return clip;
  }
  private cut(): void {
    if (this.copy()) this.remove();
  }

  private paste(at?: number, clipIn?: Clip): void {
    let clip = clipIn ?? clipboard;
    if (!clip) {
      try {
        clip = JSON.parse(window.localStorage.getItem(CLIP) ?? 'null');
      } catch {
        clip = null;
      }
    }
    if (!clip?.items?.length) return this.flash('Nada copiado ainda.');
    const g = at ?? Math.max(0, Math.floor(this.hover.g));
    const r = pasteEls(this.def as any, this.els, this.fitClip(clip), g, 0);
    if (!r.ids.length) return this.flash(clip.items.length ? 'Essas peças não cabem nesta fase (ou não dá para colar aqui).' : 'Não deu para colar aqui.');
    this.commit(r.els);
    this.sel = new Set(r.ids);
    this.refreshSel();
    this.flash(`${r.ids.length} peça(s) coladas.${r.ids.length < clip.items.length ? ' Algumas peças não cabem nesta fase.' : ''}`);
  }

  /**
   * Só o que esta fase aceita: peças de um sistema que ela não tem (quebra-cabeça, casa
   * assombrada, gatilho fora da Oficina) ficam de fora, e os gatilhos até o máximo da fase.
   */
  private fitClip(clip: Clip): Clip {
    const can = new Set(creatable(this.def as any));
    let room = TRIGGER_MAX - this.els.filter((e) => e.kind === 'trigger').length;
    let chests = CHEST_MAX - this.els.filter((e) => e.kind === 'chest').length;
    const out: Clip['items'] = [];
    for (const it of clip.items) {
      if (SYSTEM_KINDS.has(it.kind) && !can.has(it.kind)) continue;
      if (it.kind === 'trigger' && room-- <= 0) continue;
      if (it.kind === 'chest') {
        // O baú vem com a combinação (inimigo e asas), limpa de novo; a posição o colar refaz.
        const c = chests-- > 0 ? saneChest({ ...(it.data as object), screen: 0 }) : null;
        if (c) out.push({ ...it, data: c });
        continue;
      }
      // Inimigo: asas/carrega viajam na tupla (o que não vale sai).
      out.push(it.kind === 'enemy' && Array.isArray(it.data) ? { ...it, data: saneFoe(it.data) } : it);
    }
    return { items: out };
  }

  /** Copia a seleção para logo depois dela. */
  private duplicate(): void {
    if (!this.sel.size) return;
    const pick = this.els.filter((e) => this.sel.has(e.id));
    const clip = copyEls(this.els, [...this.sel]);
    if (!clip.items.length) return;
    const g0 = Math.min(...pick.map(gOf));
    const w = Math.max(...clip.items.map((i) => i.dg + (i.len ?? 1)));
    this.paste(g0 + w, clip);
  }

  private selectAll(): void {
    this.sel = new Set(this.els.filter((e) => !this.hidden.has(this.layerOf(e.kind)) && !this.locked.has(this.layerOf(e.kind)) && e.kind !== 'seg').map((e) => e.id));
    this.refreshSel();
  }
  private selectNone(): void {
    this.sel.clear();
    this.refreshSel();
  }
  private selectOnly(id: number): void {
    this.sel = new Set([id]);
    this.refreshSel();
  }
  private refreshSel(): void {
    this.world.querySelectorAll('.ed-el.sel').forEach((n) => n.classList.remove('sel'));
    for (const id of this.sel) this.world.querySelector(`[data-id="${id}"]`)?.classList.add('sel');
    this.drawMini();
    this.renderProps();
    if (this.libTab === 'bag') this.buildPalette();
  }

  /** Vai até um elemento (ou um tile) e pisca. */
  private reveal(id?: number, g?: number): void {
    const e = id !== undefined ? this.els.find((x) => x.id === id) : undefined;
    const gg = e ? gOf(e) : (g ?? 0);
    this.map.scrollLeft = gg * this.tp() - this.map.clientWidth / 2;
    if (e) {
      this.selectOnly(e.id);
      const n = this.world.querySelector(`[data-id="${e.id}"]`);
      n?.classList.add('flash');
      setTimeout(() => n?.classList.remove('flash'), 1900);
    }
  }

  private restore(): void {
    const p = pristineOf(this.def.id);
    if (!p) return;
    if (!window.confirm(`Voltar "${this.def.name}" ao original? (as edições desta fase somem)`)) return;
    applyEditable(this.def as any, p);
    // Se a fase está editada no jogo (versão ou GitHub), o rascunho "volta ao original" fica
    // guardado até ser enviado. Senão, é só apagar o rascunho.
    if (sharedEdits()[this.def.id]) this.edits[this.def.id] = null;
    else delete this.edits[this.def.id];
    saveEdits(this.edits);
    this.fillLevels();
    this.load(this.idx);
    this.flash('Fase restaurada.');
  }

  // ---------- janelas ----------

  private modal(title: string, body: (box: HTMLDivElement) => void): HTMLDivElement {
    document.querySelector('.ed-modal')?.remove();
    const m = document.createElement('div');
    m.className = 'ed-modal';
    const box = document.createElement('div');
    const h = document.createElement('h3');
    h.textContent = title;
    box.appendChild(h);
    body(box);
    const acts = document.createElement('div');
    acts.style.cssText = 'display:flex;justify-content:flex-end;margin-top:12px;gap:6px';
    this.btn(acts, 'Fechar', () => m.remove());
    box.appendChild(acts);
    m.appendChild(box);
    m.addEventListener('pointerdown', (e) => e.target === m && m.remove());
    document.body.appendChild(m);
    return m;
  }

  private help(): void {
    this.modal('Atalhos do editor', (b) => {
      const rows: Array<[string, string]> = [
        ['V · B · G · X · H', 'Mover/selecionar · pincel de chão · abrir buraco · borracha · arrastar a vista'],
        ['1–6', 'Pincel de chão na altura 0 a 5'],
        ['Shift+1–9: peças do topo', 'Pega a peça de \u201cFavoritas e recentes\u201d com esse número (mouse no mapa: põe ali; senão, no próximo clique)'],
        ['Clique na paleta · clique direito', 'Escolhe a peça para o próximo clique no mapa · Fixar/Desafixar no topo'],
        ['Espaço + arrastar', 'Arrastar a vista (com qualquer ferramenta); botão do meio também'],
        ['Arrastar no vazio', 'Seleção em caixa · Shift junta à seleção'],
        ['Shift + clique', 'Junta ou tira um elemento da seleção'],
        ['Setas · Shift+setas', 'Move a seleção 1 tile · 5 tiles (sem seleção: anda pela fase)'],
        ['Ctrl+C · X · V', 'Copiar · recortar · colar no lugar do mouse (vale entre fases)'],
        ['Ctrl+D · Ctrl+A', 'Duplicar ao lado · selecionar tudo'],
        ['Delete', 'Apagar a seleção'],
        ['Shift+B', 'Guardar a seleção na bolsa (aba 🎒 Bolsa: clique num trecho e depois no mapa para colar)'],
        ['Ctrl+Z · Ctrl+Y', 'Desfazer · refazer'],
        ['Ctrl+roda · + · − · 0', 'Zoom · caber a altura'],
        ['T · Shift+T', 'Testar daqui · testar do início'],
        ['P', 'Prévia do jogo: foto de cada cenário por baixo do editor'],
        ['F2 (no teste)', 'Voltar ao editor'],
        ['PageUp · PageDown', 'Fase anterior · próxima'],
        ['F · ?', 'Procurar na paleta · esta ajuda'],
        ['Esc', 'Tirar a seleção · voltar a mover (✕ Fechar sai do editor)'],
      ];
      const t = document.createElement('table');
      for (const [a, c] of rows) {
        const tr = document.createElement('tr');
        const td1 = document.createElement('td');
        td1.textContent = a;
        const td2 = document.createElement('td');
        td2.textContent = c;
        tr.append(td1, td2);
        t.appendChild(tr);
      }
      b.appendChild(t);
    });
  }

  private async shareCode(): Promise<void> {
    const ed = editableOf(writeElements(this.def as any, this.els));
    let code = '';
    try {
      code = await encodeLevel(this.def.id, ed);
    } catch {
      this.flash('Este navegador não consegue gerar o código. Use Exportar.');
      return;
    }
    navigator.clipboard?.writeText(code).catch(() => undefined);
    this.modal(`Código da fase "${this.def.name}"`, (b) => {
      const p = document.createElement('p');
      p.className = 'ed-hint';
      p.textContent = `Copiado (${code.length} letras). Quem tiver o jogo abre o editor, clica em Importar e cola o código.`;
      const ta = document.createElement('textarea');
      ta.rows = 6;
      ta.readOnly = true;
      ta.value = code;
      b.append(p, ta);
      setTimeout(() => ta.select(), 0);
    });
  }

  // ---------- GitHub ----------

  /** Janela "Enviar para o GitHub": as fases editadas passam a valer no jogo. */
  private githubDialog(): void {
    const TOKEN = 'skullshift.github.token';
    const TARGET = 'skullshift.github.target';
    const get = (k: string) => {
      try {
        return window.localStorage.getItem(k) ?? '';
      } catch {
        return '';
      }
    };
    const set = (k: string, v: string | null) => {
      try {
        if (v === null) window.localStorage.removeItem(k);
        else window.localStorage.setItem(k, v);
      } catch {
        /* sem armazenamento */
      }
    };
    let target: RepoTarget = DEFAULT_TARGET;
    try {
      target = { ...DEFAULT_TARGET, ...(JSON.parse(get(TARGET) || '{}') as Partial<RepoTarget>) };
    } catch {
      /* padrão */
    }
    const name = (id: string) => LEVELS.find((d) => d.id === id)?.name ?? id;
    this.modal('Enviar para o jogo (GitHub)', (b) => {
      const plan = publishPlan(sharedEdits(), this.edits);
      const intro = document.createElement('p');
      intro.className = 'ed-hint';
      intro.textContent =
        'As fases que você editou ficam guardadas só neste navegador. Enviando, elas vão para o arquivo de fases do jogo no GitHub: quem abrir o jogo publicado passa a jogar com elas (é só recarregar a página), e elas entram nas próximas versões.';
      b.appendChild(intro);
      const ul = document.createElement('ul');
      ul.className = 'gh';
      for (const id of plan.changed) {
        const li = document.createElement('li');
        li.textContent = `● ${name(id)} — editada`;
        ul.appendChild(li);
      }
      for (const id of plan.removed) {
        const li = document.createElement('li');
        li.textContent = `⟲ ${name(id)} — volta ao original`;
        ul.appendChild(li);
      }
      if (!ul.children.length) {
        const li = document.createElement('li');
        li.textContent = 'Nenhuma mudança para enviar (edite uma fase primeiro).';
        ul.appendChild(li);
      }
      b.appendChild(ul);
      const field = (label: string, value: string, type = 'text', ph = '') => {
        const l = document.createElement('label');
        l.textContent = label;
        const i = document.createElement('input');
        i.className = 'gh';
        i.type = type;
        i.value = value;
        i.placeholder = ph;
        i.autocomplete = 'off';
        i.spellcheck = false;
        b.append(l, i);
        return i;
      };
      const repo = field('Repositório (dono/nome)', target.repo);
      const branch = field('Ramo (branch) que o jogo usa', target.branch);
      const token = field('Token do GitHub', get(TOKEN), 'password', 'github_pat_…');
      const help = document.createElement('p');
      help.className = 'ed-hint';
      help.innerHTML =
        'Crie um token em <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com/settings/personal-access-tokens</a>: “Only select repositories” → este repositório, e em “Repository permissions” → <b>Contents: Read and write</b>. O token fica salvo só neste navegador; não envie para ninguém.';
      b.appendChild(help);
      const msg = field('Mensagem do commit', `Editor de fases: ${[...plan.changed, ...plan.removed].map(name).join(', ') || 'fases'}`);
      const status = document.createElement('p');
      status.style.cssText = 'min-height:1.4em;margin:6px 0 0;font-weight:600';
      const acts = document.createElement('div');
      acts.style.cssText = 'display:flex;gap:6px;margin-top:4px;flex-wrap:wrap';
      const send = this.btn(acts, '⇪ Enviar para o GitHub', () => void go(), 'go');
      this.btn(acts, 'Esquecer token', () => {
        set(TOKEN, null);
        token.value = '';
        status.textContent = 'Token apagado deste navegador.';
      });
      b.append(acts, status);
      if (!plan.changed.length && !plan.removed.length) send.disabled = true;
      const go = async () => {
        const t: RepoTarget = { repo: repo.value.trim(), branch: branch.value.trim(), path: target.path };
        if (!/^[\w.-]+\/[\w.-]+$/.test(t.repo) || !t.branch) {
          status.textContent = 'Confira o repositório (dono/nome) e o ramo.';
          return;
        }
        if (!token.value.trim()) {
          status.textContent = 'Cole o token do GitHub.';
          token.focus();
          return;
        }
        set(TOKEN, token.value.trim());
        set(TARGET, JSON.stringify({ repo: t.repo, branch: t.branch }));
        send.disabled = true;
        status.style.color = '#e8eef6';
        status.textContent = 'Enviando…';
        const r = await publishDrafts(t, token.value, this.edits, msg.value.trim() || 'Editor de fases');
        send.disabled = false;
        status.style.color = r.ok ? '#7be39b' : '#ff8a80';
        status.textContent = r.msg;
        if (r.ok && r.file) {
          // Enviado: o que estava em rascunho agora é a versão do jogo.
          savePublished(r.file);
          for (const id of Object.keys(this.edits)) delete this.edits[id];
          saveEdits(this.edits);
          this.fillLevels();
          this.updateStatus();
          send.disabled = true;
          if (r.url) {
            const a = document.createElement('a');
            a.href = r.url;
            a.target = '_blank';
            a.rel = 'noopener';
            a.textContent = ' Ver o commit';
            status.appendChild(a);
          }
        }
      };
    });
  }

  private exportAll(): void {
    // O arquivo completo: o que já está no jogo + os rascunhos deste navegador.
    const all = layerEdits(sharedEdits(), this.edits);
    const ids = Object.keys(all);
    if (!ids.length) return this.flash('Nenhuma fase editada ainda.');
    const text = JSON.stringify(all, null, 1);
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      a.download = 'leveledits.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch {
      /* download bloqueado: o texto aparece abaixo */
    }
    navigator.clipboard?.writeText(text).catch(() => undefined);
    this.modal(`Exportar: ${ids.length} fase(s) editada(s)`, (b) => {
      const p = document.createElement('p');
      p.className = 'ed-hint';
      p.textContent = 'O arquivo leveledits.json foi baixado e o texto foi copiado. Para valer em todas as cópias do jogo, ele vai em src/data/leveledits.json.';
      const ta = document.createElement('textarea');
      ta.rows = 12;
      ta.readOnly = true;
      ta.value = text;
      b.append(p, ta);
    });
  }

  private importDialog(): void {
    this.modal('Importar', (b) => {
      const p = document.createElement('p');
      p.className = 'ed-hint';
      p.textContent = 'Cole um código de fase (SKS1-…) ou o texto de um leveledits.json, ou abra o arquivo.';
      const ta = document.createElement('textarea');
      ta.rows = 6;
      const acts = document.createElement('div');
      acts.style.cssText = 'display:flex;gap:6px;margin-top:8px';
      this.btn(acts, 'Importar texto', () => void this.importText(ta.value), 'go');
      this.btn(acts, 'Abrir arquivo…', () => {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = '.json,application/json,.txt';
        inp.addEventListener('change', async () => {
          const f = inp.files?.[0];
          if (f) await this.importText(await f.text());
        });
        inp.click();
      });
      b.append(p, ta, acts);
      setTimeout(() => ta.focus(), 0);
    });
  }

  private async importText(text: string): Promise<void> {
    const t = text.trim();
    const apply = (id: string, raw: unknown): boolean => {
      const d = LEVELS.find((x) => x.id === id);
      const ed = saneEditable(raw);
      if (!d || !ed) return false;
      this.edits[id] = ed;
      applyEditable(d as any, ed);
      return true;
    };
    let n = 0;
    let goTo = -1;
    const one = await decodeLevel(t);
    if (one) {
      if (apply(one.id, one.ed)) {
        n = 1;
        goTo = LEVELS.findIndex((x) => x.id === one.id);
      }
    } else {
      try {
        const data = JSON.parse(t) as Record<string, any>;
        for (const [id, ed] of Object.entries(data)) if (apply(id, ed)) n++;
      } catch {
        this.flash('Não é um código nem um arquivo de fases válido.');
        return;
      }
    }
    if (!n) return this.flash('Nenhuma fase conhecida nesse texto.');
    saveEdits(this.edits);
    document.querySelector('.ed-modal')?.remove();
    this.load(goTo >= 0 ? goTo : this.idx);
    this.flash(`Importado: ${n} fase(s).`);
  }

  private showProblems(): void {
    this.selectNone();
    this.props.classList.add('open');
    this.props.querySelector('#ed-probs')?.scrollIntoView({ behavior: 'smooth' });
  }

  // ---------- testar ----------

  private test(here: boolean): void {
    const i = this.idx;
    const def = this.def as any;
    const hadStart = 'storyStart' in def;
    const restoreStart: [number, number] | undefined = def.storyStart ? [...def.storyStart] as [number, number] : undefined;
    if (here) {
      // Começa no cenário que está no meio da tela, num chão de verdade.
      const real = def.screens.length;
      const s = Math.max(0, Math.min(real - 1, Math.floor((this.map.scrollLeft + this.map.clientWidth / 2) / this.tp() / SCREEN_TILES)));
      let t = 2;
      for (let k = 1; k < SCREEN_TILES - 1; k++)
        if (groundAtEl(this.els, s, k) !== null) {
          t = k;
          break;
        }
      def.storyStart = [s, t];
    }
    const keys = this.paused.filter((k) => k !== 'fade');
    trailArm(trailKey(this.def.id, this.maker));
    this.close();
    const from = this.game.scene.getScene(keys[0] ?? 'menu');
    setFreePlay(true);
    for (const k of keys.slice(1)) this.game.scene.stop(k);
    testing = { level: i, hadStart, restoreStart: here ? restoreStart : undefined, ...(this.maker ? { maker: this.maker } : {}) };
    // Oficina: vencer ou sair da fase volta para o editor (e a vitória vale como prova de conclusão).
    if (this.maker) setMakerReturn(() => backToEditor(this.game));
    if (!here) testing.hadStart = true; // nada a restaurar
    from.scene.start('loading', { next: 'game', data: { mode: 'story', devices: soloDevices(from), level: i } });
    showBack(this.game);
  }

  // ---------- fundo (parallax) e prévia do jogo ----------

  private levelPx(): number {
    return screenCount(this.def as any) * SCREEN_PX;
  }

  /** Peças do fundo que valem agora (as editadas ou as padrão da fase). */
  private backdropItems(): BackdropItem[] {
    return backdropOf(this.def as any, this.levelPx(), SCREEN_PX);
  }

  /** Muda o fundo: a lista passa a ser da fase (def.backdrop) e é gravada. */
  private editBackdrop(fn: (list: BackdropItem[]) => void): void {
    const list = this.backdropItems().map((it) => ({ ...it }));
    fn(list);
    (this.def as any).backdrop = list;
    this.save();
    this.render();
    this.renderProps();
  }

  /**
   * Cenário em que a peça "mora" (onde fica mais perto do meio da tela) e a posição dela no
   * editor: x/y na tela do jogo quando a câmera está nesse cenário, somados ao começo dele.
   */
  private bdPlace(it: BackdropItem, n: number): { scr: number; ex: number; ey: number } {
    const f = it.f;
    const scr = f > 0 ? Math.max(0, Math.min(n - 1, Math.round((it.x - SCREEN_PX / 2) / (SCREEN_PX * f)))) : 0;
    const sx = it.x - scr * SCREEN_PX * f;
    const sy = it.k === 'sail' ? FLOOR_PX + 32 : it.y;
    return { scr, ex: scr * SCREEN_PX + sx, ey: sy };
  }

  /** Tamanho aproximado do desenho (px do jogo) e onde fica a âncora (canto ou pé). */
  private bdBox(it: BackdropItem): { w: number; h: number; ax: number; ay: number; img: string | null } {
    const tm = this.game.textures;
    const size = (key: string, sc: number): [number, number] => {
      if (!tm.exists(key)) return [120 * sc, 120 * sc];
      const fr = tm.getFrame(key);
      return [fr.width * sc, fr.height * sc];
    };
    switch (it.k) {
      case 'cloud': {
        const [w, h] = size(`cloud_0${it.v ?? 1}`, it.s ?? 1);
        return { w, h, ax: 0, ay: 0, img: this.tex([`cloud_0${it.v ?? 1}`]) };
      }
      case 'hill':
        return { w: it.s ?? 400, h: (it.v ?? 180) / 2 + 20, ax: 0.5, ay: 1, img: null };
      case 'house': {
        const [w, h] = size(`bld_yellow_house${it.v ?? 1}`, it.s ?? 0.45);
        return { w, h, ax: 0.5, ay: 1, img: this.tex([`bld_yellow_house${it.v ?? 1}`]) };
      }
      case 'tree': {
        const [w, h] = size('tree1', it.s ?? 0.8);
        return { w, h, ax: 0.5, ay: 1, img: this.tex(['tree1', 'tree'], 0) };
      }
      case 'dead_tree': {
        const [w, h] = size('dead_tree', it.s ?? 0.65);
        return { w, h, ax: 0.5, ay: 1, img: this.tex(['dead_tree']) };
      }
      case 'sail': {
        const h = it.v ?? 60;
        return { w: h * 1.25, h: h + 14, ax: 0.5, ay: 1, img: null };
      }
      case 'brace': {
        const [w, h] = size('mine_brace', 1);
        return { w, h, ax: 0.5, ay: 1, img: this.tex(['mine_brace']) };
      }
      default: {
        const [w, h] = size('web_px', it.s ?? 1);
        return { w, h, ax: 0.5, ay: 1, img: this.tex(['web_px']) };
      }
    }
  }

  private bdNode(it: BackdropItem, i: number, n: number): HTMLElement {
    const z = this.zoom;
    const { ex, ey } = this.bdPlace(it, n);
    const b = this.bdBox(it);
    const d = document.createElement('div');
    d.className = `ed-bd${this.bdSel === i ? ' sel' : ''}`;
    const left = (ex - b.w * b.ax) * z;
    const top = this.yOf(0) + (ey - FLOOR_PX - b.h * b.ay) * z;
    d.style.left = `${left}px`;
    d.style.top = `${top}px`;
    d.style.width = `${Math.max(14, b.w * z)}px`;
    d.style.height = `${Math.max(14, b.h * z)}px`;
    d.title = `${BACKDROP_NAME[it.k]} · parallax ${Math.round(it.f * 100)}% (arraste; Delete apaga)`;
    if (b.img && !(this.shotsOf === (this.def as any).id && !this.hidden.has('preview'))) {
      const im = document.createElement('img');
      im.src = b.img;
      im.draggable = false;
      d.appendChild(im);
    }
    const lb = document.createElement('span');
    lb.className = 'lb';
    lb.textContent = `${BACKDROP_NAME[it.k]} · ${Math.round(it.f * 100)}%`;
    d.appendChild(lb);
    if (this.locked.has('backdrop')) {
      d.style.pointerEvents = 'none';
      return d;
    }
    if (this.autoLayer && this.activeLayer !== 'backdrop') d.style.pointerEvents = 'none';
    d.addEventListener('pointerdown', (ev) => {
      // Com peça da paleta, trecho da bolsa ou escolha de alvo, o clique segue para o mapa.
      if ((this.armed || this.bagArmed || this.pickTarget !== null) && ev.button === 0) return;
      ev.preventDefault();
      ev.stopPropagation();
      this.sel.clear();
      this.bdSel = i;
      if (this.activeLayer !== 'backdrop') {
        this.activeLayer = 'backdrop';
        this.renderLayers();
        this.updateDoc();
      }
      this.world.querySelectorAll('.ed-pt.sel,.ed-el.sel,.sel').forEach((x) => x !== d && x.classList.remove('sel'));
      d.classList.add('sel');
      this.renderProps();
      const x0 = ev.clientX;
      const y0 = ev.clientY;
      let moved = false;
      d.setPointerCapture(ev.pointerId);
      const move = (e: PointerEvent) => {
        const dx = e.clientX - x0;
        const dy = it.k === 'sail' ? 0 : e.clientY - y0;
        if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
        d.style.left = `${left + dx}px`;
        d.style.top = `${top + dy}px`;
      };
      const up = (e: PointerEvent) => {
        d.removeEventListener('pointermove', move);
        d.removeEventListener('pointerup', up);
        d.removeEventListener('pointercancel', up);
        if (!moved) return;
        const nx = ex + (e.clientX - x0) / z;
        const ny = ey + (it.k === 'sail' ? 0 : (e.clientY - y0) / z);
        this.editBackdrop((list) => {
          const cur = list[i];
          if (!cur) return;
          // Volta para coordenadas de tela do jogo, no cenário onde a peça caiu.
          const scr = Math.max(0, Math.min(n - 1, Math.floor(nx / SCREEN_PX)));
          cur.x = Math.round(nx - scr * SCREEN_PX + scr * SCREEN_PX * cur.f);
          if (cur.k !== 'sail') cur.y = Math.round(ny);
        });
      };
      d.addEventListener('pointermove', move);
      d.addEventListener('pointerup', up);
      d.addEventListener('pointercancel', up);
    });
    return d;
  }

  private renderBackdropProps(i: number): void {
    const p = this.props;
    p.classList.add('open');
    const it = this.backdropItems()[i];
    const h = document.createElement('h3');
    h.textContent = `Fundo: ${BACKDROP_NAME[it.k]}`;
    p.appendChild(h);
    const f = this.form(p);
    const set = (fn: (x: BackdropItem) => void) => this.editBackdrop((list) => list[i] && fn(list[i]));
    f.sel('Peça', it.k, Object.entries(BACKDROP_NAME).map(([k, n]) => [k, n]), (v) => set((x) => {
      x.k = v as BackdropKind;
      if (!BACKDROP_LAYERS[x.k].includes(x.f)) x.f = BACKDROP_LAYERS[x.k][0];
      delete x.s;
      delete x.v;
    }));
    const fs = [...new Set([...BACKDROP_LAYERS[it.k], 0.1, 0.2, 0.3, 0.4, 0.5, 0.7, it.f])].sort((a, b) => a - b);
    f.sel('Profundidade (parallax)', String(it.f), fs.map((v) => [String(v), `${Math.round(v * 100)}% ${v <= 0.15 ? '(bem longe)' : v >= 0.5 ? '(perto)' : ''}`]), (v) => set((x) => {
      // Mantém a peça no mesmo lugar da tela do cenário onde ela está.
      const n = screenCount(this.def as any);
      const { scr } = this.bdPlace(x, n);
      const sx = x.x - scr * SCREEN_PX * x.f;
      x.f = Number(v);
      x.x = Math.round(sx + scr * SCREEN_PX * x.f);
    }));
    const sc = it.k === 'hill' ? it.s ?? 400 : Math.round((it.s ?? 1) * 100);
    f.num(it.k === 'hill' ? 'Largura' : 'Tamanho (%)', sc, it.k === 'hill' ? 100 : 10, it.k === 'hill' ? 1200 : 400, (v) => set((x) => (x.s = x.k === 'hill' ? v : v / 100)));
    if (it.k === 'cloud') f.num('Desenho (1–8)', it.v ?? 1, 1, 8, (v) => set((x) => (x.v = v)));
    if (it.k === 'house') f.num('Desenho (1–3)', it.v ?? 1, 1, 3, (v) => set((x) => (x.v = v)));
    if (it.k === 'sail') f.num('Altura do navio', it.v ?? 60, 30, 140, (v) => set((x) => (x.v = v)));
    const acts = document.createElement('div');
    acts.className = 'ed-acts';
    this.btn(acts, '⧉ Duplicar', () => this.editBackdrop((list) => {
      list.push({ ...list[i], x: list[i].x + 120 });
      this.bdSel = list.length - 1;
    }), '', 'Cópia ao lado');
    this.btn(acts, '🗑 Apagar', () => this.removeBackdrop(i), 'warn', 'Delete');
    p.appendChild(acts);
    const tip = document.createElement('p');
    tip.style.cssText = 'font-size:11px;color:#9fb0c8;margin:8px 0 0';
    tip.textContent = 'Peças com parallax menor ficam mais longe e andam mais devagar que o chão. Use 📷 Prévia do jogo para ver o resultado exato.';
    p.appendChild(tip);
  }

  private removeBackdrop(i: number): void {
    this.bdSel = null;
    this.editBackdrop((list) => list.splice(i, 1));
    this.flash('Peça do fundo apagada.');
  }

  private addBackdrop(k: BackdropKind): void {
    if (this.locked.has('backdrop')) return this.flash('A camada Fundo está travada.');
    this.hidden.delete('backdrop');
    const n = screenCount(this.def as any);
    const f = BACKDROP_LAYERS[k][0];
    const cx = (this.map.scrollLeft + this.map.clientWidth / 2) / this.zoom;
    const scr = Math.max(0, Math.min(n - 1, Math.floor(cx / SCREEN_PX)));
    const it: BackdropItem = { k, x: Math.round(cx - scr * SCREEN_PX + scr * SCREEN_PX * f), y: k === 'cloud' ? 120 : 500, f };
    if (k === 'cloud') it.v = 1;
    this.editBackdrop((list) => {
      list.push(it);
      this.bdSel = list.length - 1;
    });
  }

  private resetBackdrop(): void {
    if (!(this.def as any).backdrop) return this.flash('O fundo já é o original.');
    delete (this.def as any).backdrop;
    this.bdSel = null;
    this.save();
    this.render();
    this.renderProps();
    this.flash('Fundo voltou ao original.');
  }

  /**
   * Prévia exata: abre a fase no jogo por trás do editor, fotografa cada cenário com a câmera
   * do jogo (sem o herói e sem a interface) e fecha. As fotos ficam por baixo dos elementos.
   */
  private async capturePreview(): Promise<void> {
    if (this.capturing) return;
    const g = this.game;
    if (g.scale.height !== SCREEN_PX * 9 / 16 || g.scale.width !== SCREEN_PX) return this.flash('A prévia só funciona com a tela deitada (paisagem).');
    if (this.paused.includes('game')) return this.flash('Feche a partida em andamento para gerar a prévia.');
    this.capturing = true;
    this.render();
    this.flash('Fotografando os cenários no jogo…');
    const frames = (k: number) => new Promise<void>((res) => {
      const step = (left: number) => (left <= 0 ? res() : requestAnimationFrame(() => step(left - 1)));
      step(k);
    });
    const snd = g.sound as Phaser.Sound.BaseSoundManager | null;
    const mute = snd?.mute ?? false;
    if (snd) snd.mute = true;
    const def = this.def as any;
    const shots: string[] = [];
    try {
      const from = g.scene.getScene(this.paused[0] ?? 'menu');
      g.scene.start('loading', { next: 'game', data: { mode: 'story', devices: soloDevices(from), level: this.idx } });
      let sc: any = null;
      for (let t = 0; t < 300; t++) {
        await frames(1);
        const s: any = g.scene.getScene('game');
        if (s && g.scene.isActive('game') && s.level && s.players?.length) {
          sc = s;
          break;
        }
      }
      if (!sc) throw new Error('a fase não abriu');
      // Deixa a cena desenhar alguns quadros e tira o escurecido de entrada da câmera.
      await frames(4);
      g.scene.pause('game');
      sc.cameras.main.resetFX();
      sc.cameras.main.setAlpha(1);
      const ui: any = g.scene.getScene('ui');
      if (ui) {
        g.scene.pause('ui');
        ui.scene.setVisible(false);
      }
      for (const pl of sc.players ?? []) {
        pl.sprite?.setVisible(false);
        pl.shield?.setVisible(false);
      }
      // Tudo o que é interface dentro da cena (balões, títulos, marcadores) fica de fora.
      for (const o of sc.children.list as any[]) if (o.depth >= 20 && o.setVisible) o.setVisible(false);
      const count = Math.min(sc.level.screenCount ?? def.screens.length, screenCount(def));
      for (let k = 0; k < count; k++) {
        sc.cameras.main.centerOn(k * SCREEN_PX + SCREEN_PX / 2, SCREEN_PX * 9 / 32);
        await frames(3);
        const src = await new Promise<string>((res) => g.renderer.snapshot((img: any) => res(img?.src ?? ''), 'image/jpeg', 0.85));
        shots.push(src);
      }
    } catch (err) {
      this.flash(`Não deu para gerar a prévia: ${(err as Error).message}`);
    } finally {
      for (const k of ['game', 'ui', 'loading']) if (g.scene.isActive(k) || g.scene.isPaused(k)) g.scene.stop(k);
      if (snd) snd.mute = mute;
      this.capturing = false;
    }
    if (shots.length) {
      this.shots = shots;
      this.shotsOf = def.id;
      this.shotsStale = false;
      this.hidden.delete('preview');
      this.flash('Prévia pronta: é o jogo de verdade por baixo. Ajuste a transparência em Camadas.');
    }
    this.render();
  }

  // ---------- propriedades ----------

  private renderProps(): void {
    const p = this.props;
    p.innerHTML = '';
    p.classList.toggle('open', this.sel.size > 0);
    if (this.sel.size > 1) return this.renderMulti();
    if (!this.sel.size && this.bdSel !== null && this.backdropItems()[this.bdSel]) return this.renderBackdropProps(this.bdSel);
    const e = this.els.find((x) => this.sel.has(x.id));
    if (!e) return this.renderLevel();
    const h = document.createElement('h3');
    h.textContent = KIND_NAME[e.kind];
    p.appendChild(h);
    const f = this.form(p);
    const def = this.def as any;
    const field = (key: number | string, v: unknown) => this.commit(setField(this.els, e.id, key, v));
    const n = screenCount(def);
    if (e.kind !== 'vstart') f.num('Cenário', e.screen + 1, 1, n, (s) => this.commit(moveElement(def, this.els, e.id, (s - 1) * SCREEN_TILES + e.tile, e.h)));
    f.num('Tile (0–19)', e.tile, 0, SCREEN_TILES - 1, (t) => this.commit(moveElement(def, this.els, e.id, e.screen * SCREEN_TILES + t, e.h)));
    if (hasHeight(e.kind) || e.kind === 'seg' || e.kind === 'float') f.num('Altura', e.h, -2, 9, (hh) => this.commit(moveElement(def, this.els, e.id, gOf(e), hh)));
    if (hasLength(e.kind)) f.num('Tamanho (tiles)', e.len ?? 1, 1, SCREEN_TILES, (l) => this.commit(resizeElement(this.els, e.id, e.tile, l)));
    const d = e.data as any;
    switch (e.kind) {
      case 'enemy': {
        const foe = (key: number, v: unknown) => this.commit(foeFix(setField(this.els, e.id, key, v), e.id));
        f.sel('Inimigo', d[1], ENEMIES.map((id) => [id, `${enemyName(id)} (${id})`]), (v) => foe(1, v));
        // Combinações (item 12): só a Oficina cria (o jogo respeita em qualquer fase).
        if (def.id === 'maker') {
          const ck = f.check('Com asas', d[2] === 1, (b) => foe(2, b ? 1 : 0));
          if (!wingsOk(d[1])) {
            ck.disabled = true;
            ck.parentElement!.title = wingsWhy(d[1]);
            ck.parentElement!.append(` (${wingsWhy(d[1])})`);
          }
          f.sel('Carrega', typeof d[3] === 'string' ? d[3] : '', [['', 'Nada'], ...CARRY_ITEMS.map((id) => [id, ITEM_NAME[id] ?? id] as [string, string])], (v) => foe(3, v || undefined));
        }
        break;
      }
      case 'chest': {
        const c = d as ChestDef;
        const set = (patch: Partial<ChestDef>) => {
          const nc = saneChest({ ...c, ...patch }, n);
          if (nc) this.commit(this.els.map((x) => (x.id === e.id ? { ...x, data: nc } : x)));
        };
        f.sel('Inimigo', c.e, ENEMIES.map((id) => [id, `${enemyName(id)} (${id})`]), (v) => set({ e: v }));
        const ck = f.check('Sai com asas', c.w === 1, (b) => set({ w: b ? 1 : undefined }));
        if (!wingsOk(c.e)) {
          ck.disabled = true;
          ck.parentElement!.title = wingsWhy(c.e);
          ck.parentElement!.append(` (${wingsWhy(c.e)})`);
        }
        break;
      }
      case 'story':
      case 'versus':
        f.sel('Item', d[1], ITEMS.map((id) => [id, ITEM_NAME[id]]), (v) => field(1, v));
        break;
      case 'deco':
        f.sel('Enfeite', d[1], Object.entries(DECO).map(([k, [, nm]]) => [k, nm]), (v) => field(1, v));
        break;
      case 'sign':
        f.text('Texto da placa', d[1], (v) => field(1, v), true);
        break;
      case 'ladder':
        f.num('Altura de cima', d[3], 0, 9, (v) => field(3, v));
        break;
      case 'block':
        f.sel('Cor', d[3], [['red', 'Vermelho'], ['blue', 'Azul']], (v) => field(3, v));
        break;
      case 'tree':
        f.num('Tamanho da ponte', d[3], 1, 10, (v) => field(3, v));
        break;
      case 'crab':
        f.num('Distância que anda', d[3], 1, 10, (v) => field(3, v));
        break;
      case 'secret':
        f.text('Id do item secreto', d.id, (v) => field('id', v));
        break;
      case 'hdoor': {
        f.text('Id da porta', d.id, (v) => field('id', v));
        const others = this.els.filter((x) => x.kind === 'hdoor' && x.id !== e.id).map((x) => (x.data as any).id as string);
        f.sel('Leva até', d.to ?? '', [['', '(nenhuma)'], ...others.map((o) => [o, o] as [string, string])], (v) => field('to', v || undefined));
        f.sel('Símbolo', d.symbol ?? '', [['', '(nenhum)'], ['moon', 'Lua'], ['redmoon', 'Lua vermelha'], ['sun', 'Sol'], ['star', 'Estrela'], ['skull', 'Caveira']], (v) => field('symbol', v || undefined));
        f.check('Saída', !!d.exit, (b) => field('exit', b || undefined));
        f.check('Porta errada (volta ao começo)', !!d.trick, (b) => field('trick', b || undefined));
        break;
      }
      case 'lever':
        f.text('Grupo', d.group, (v) => field('group', v));
        f.num('Tempo ligado (ms)', d.ms, 500, 30000, (v) => field('ms', v));
        break;
      case 'ghost':
        f.text('Grupo (alavanca)', d.group, (v) => field('group', v));
        break;
      case 'candle':
        f.check('Vela grande (abre a saída)', !!d.big, (b) => field('big', b || undefined));
        break;
      case 'trigger':
        this.triggerProps(e, f);
        break;
      default:
        break;
    }
    for (const q of this.problems.filter((x) => x.id === e.id)) {
      const w = document.createElement('div');
      w.className = `ed-prob ${q.level}`;
      w.textContent = q.msg;
      p.appendChild(w);
    }
    const acts = document.createElement('div');
    acts.className = 'acts';
    if (e.kind !== 'start' && e.kind !== 'vstart') {
      this.btn(acts, '🗑 Apagar', () => this.remove(), 'warn', 'Delete');
      if (e.kind !== 'sign' && e.kind !== 'secret') this.btn(acts, '⧉ Duplicar', () => this.duplicate(), '', 'Ctrl+D');
      this.btn(acts, '⎘ Copiar', () => this.copy(), '', 'Ctrl+C');
      this.btn(acts, '🎒 Guardar na bolsa', () => this.bagSave(), '', 'Shift+B');
    }
    this.btn(acts, 'OK', () => this.selectNone());
    p.appendChild(acts);
  }

  private renderMulti(): void {
    const p = this.props;
    const pick = this.els.filter((e) => this.sel.has(e.id));
    const h = document.createElement('h3');
    h.textContent = `${pick.length} elementos selecionados`;
    p.appendChild(h);
    const count = new Map<string, number>();
    for (const e of pick) count.set(KIND_NAME[e.kind], (count.get(KIND_NAME[e.kind]) ?? 0) + 1);
    const ul = document.createElement('div');
    ul.className = 'ed-hint';
    ul.textContent = [...count].map(([k, n]) => `${n}× ${k}`).join(' · ');
    p.appendChild(ul);
    const tip = document.createElement('p');
    tip.className = 'ed-hint';
    tip.textContent = 'Arraste qualquer um para mover todos. Setas movem 1 tile (Shift: 5).';
    p.appendChild(tip);
    // Inimigos selecionados: trocar todos de uma vez.
    const enemies = pick.filter((e) => e.kind === 'enemy');
    if (enemies.length > 1) {
      this.form(p).sel('Trocar todos os inimigos por', '', [['', '(escolha)'], ...ENEMIES.map((id) => [id, enemyName(id)] as [string, string])], (v) => {
        if (!v) return;
        let out = this.els;
        for (const e of enemies) out = foeFix(setField(out, e.id, 1, v), e.id);
        this.commit(out);
      });
    }
    const acts = document.createElement('div');
    acts.className = 'acts';
    this.btn(acts, '🗑 Apagar todos', () => this.remove(), 'warn', 'Delete');
    this.btn(acts, '⧉ Duplicar ao lado', () => this.duplicate(), '', 'Ctrl+D');
    this.btn(acts, '⎘ Copiar', () => this.copy(), '', 'Ctrl+C');
    this.btn(acts, '🎒 Guardar na bolsa', () => this.bagSave(), '', 'Shift+B');
    this.btn(acts, 'OK', () => this.selectNone());
    p.appendChild(acts);
  }

  /** Sem seleção: verificação, propriedades da fase e ajuda. */
  private renderLevel(): void {
    const p = this.props;
    const def = this.def as any;
    const h = document.createElement('h3');
    h.textContent = def.name;
    p.appendChild(h);
    const count = (k: Kind) => this.els.filter((x) => x.kind === k).length;
    const sum = document.createElement('div');
    sum.className = 'ed-hint';
    sum.textContent = `${def.screens.length} cenários${def.boss ? ' + arena do chefe' : ''} · ${count('enemy')} inimigos · ${count('story')} itens · ${count('float')} plataformas · ${count('deco')} enfeites`;
    p.appendChild(sum);
    const pr = document.createElement('h4');
    pr.textContent = 'Verificação';
    pr.id = 'ed-probs';
    p.appendChild(pr);
    if (def.shmup || def.undersea || def.chase) {
      const ok = document.createElement('div');
      ok.className = 'ed-hint';
      ok.textContent = 'Fase de voo/perseguição/fundo do mar: o alcance dos pulos não é checado.';
      p.appendChild(ok);
    }
    if (!this.problems.length) {
      const ok = document.createElement('div');
      ok.className = 'ed-hint';
      ok.textContent = '✓ Nada de estranho: dá para chegar do início ao fim.';
      p.appendChild(ok);
    }
    for (const q of this.problems.slice(0, 40)) {
      const b = document.createElement('button');
      b.className = `ed-prob ${q.level}`;
      b.textContent = q.msg;
      b.addEventListener('click', () => this.reveal(q.id, q.g));
      p.appendChild(b);
    }
    const t = document.createElement('h4');
    t.textContent = 'Propriedades da fase';
    p.appendChild(t);
    const f = this.form(p);
    const setProp = (k: keyof LevelProps, v: unknown) => {
      const ed = editableOf(writeElements(def, this.els));
      ed.props = { ...(ed.props as LevelProps), [k]: v };
      applyEditable(def, ed);
      this.persist(ed);
      this.fillLevels();
      this.render();
      this.renderProps();
    };
    f.text('Nome', def.name ?? '', (v) => v.trim() && setProp('name', v.trim()));
    f.text('Frase de abertura', def.intro ?? '', (v) => setProp('intro', v), true);
    f.text('Frase da vitória', def.winText ?? '', (v) => setProp('winText', v), true);
    f.sel('Tema (céu, água, música)', def.theme ?? 'shore', THEMES, (v) => setProp('theme', v));
    f.sel('Tiles do chão', def.tiles ?? 'tilemap', TILESETS, (v) => setProp('tiles', v));
    f.check('Limpar o cenário para avançar', !!def.clearToAdvance, (b) => setProp('clearToAdvance', b));
    f.check('Água do pântano', !!def.swamp, (b) => setProp('swamp', b));
    f.check('Céu de brasa', !!def.ember, (b) => setProp('ember', b));
    // Música e luz (item 8): a trilha de uma área do jogo e o véu de dia/entardecer/noite.
    f.sel('Música', saneMusic(def.music) ?? '', [['', 'Da área (padrão)'], ...MAKER_MUSIC.map((m) => [m.id, tr(m.text)] as [string, string])], (v) => {
      setProp('music', saneMusic(v));
      if (this.hearing) this.hear(v);
    });
    const ms = p.lastElementChild as HTMLSelectElement;
    const row = document.createElement('div');
    row.className = 'ed-row';
    ms.replaceWith(row);
    row.appendChild(ms);
    this.hearBtn = this.btn(row, '▶', () => (this.hearing ? this.stopHearing() : this.hear(ms.value)), 'sm');
    this.syncHear();
    f.sel('Luz', saneLight(def.light) ?? 'day', LIGHT_KINDS.map((k) => [k, LIGHTS[k].text] as [string, string]), (v) => setProp('light', saneLight(v)));
    if (this.maker) {
      // Condição de vitória (só na Oficina). As opções usam o texto do jogo, como o jogador vai ler.
      const goal = saneGoal(def.goal);
      const label = (k: GoalKind) => {
        const n = k === goal?.k ? (goal.n ?? '') : (GOALS[k].def ?? 'N');
        return trf(goalKey(k, n), n);
      };
      f.sel(
        'Condição de vitória',
        goal?.k ?? '',
        [['', tr('Sem condição (só chegar ao fim)')], ...GOAL_KINDS.map((k) => [k, label(k)] as [string, string])],
        (v) => setProp('goal', v ? saneGoal({ k: v, n: v === goal?.k ? goal.n : undefined }) : undefined),
      );
      const g = goal && GOALS[goal.k];
      if (goal && g?.min !== undefined && g.max !== undefined) {
        const what = goal.k === 'kills' ? 'Inimigos a derrotar' : goal.k === 'coins' ? 'Moedas a pegar' : 'Tempo limite (segundos)';
        f.num(`${what} (${g.min}–${g.max})`, goal.n ?? g.def ?? g.min, g.min, g.max, (n) => setProp('goal', saneGoal({ k: goal.k, n })));
      }
      const tip = document.createElement('div');
      tip.className = 'ed-hint';
      tip.textContent = 'Mudar a condição pede uma nova prova de conclusão antes de compartilhar.';
      p.appendChild(tip);
    }
    const help = document.createElement('div');
    help.className = 'ed-hint';
    help.innerHTML = `<h4>Como usar</h4>
      <p><b>Arraste</b> da paleta para criar. No mapa, <b>arraste</b> para mover; as pontas amarelas mudam o tamanho; arrastar no vazio seleciona vários.</p>
      <p><b>Pincel</b> (<kbd>B</kbd>) pinta chão na altura escolhida; <b>Buraco</b> (<kbd>G</kbd>) abre vão; <b>Borracha</b> (<kbd>X</kbd>) apaga o que tocar.</p>
      <p>Os botões no topo de cada cenário trocam de lugar, duplicam, inserem, esvaziam e apagam cenários.</p>
      <p><b>Testar daqui</b> (<kbd>T</kbd>) joga a partir do cenário na tela; <kbd>F2</kbd> ou o botão no alto voltam ao editor.</p>
      <p>Tudo é salvo neste navegador. <b>Código</b> manda uma fase para alguém; <b>Exportar</b> guarda todas. <kbd>?</kbd> mostra todos os atalhos.</p>`;
    p.appendChild(help);
  }

  // ---------- música (item 8) ----------

  /** Toca a trilha escolhida (vazio = a da área, como o jogo escolhe) para ouvir no editor. */
  private hear(id: string): void {
    const def = this.def as any;
    const track = (saneMusic(id) ?? def.prologue?.world ?? def.trial?.world ?? areaOfLevel(this.idx)?.id ?? 'mare') as Track;
    if (!this.hearing) this.hearing = { id, prev: currentTrack() };
    else this.hearing.id = id;
    playMusic(track, def.id);
    this.syncHear();
  }
  /** Para de ouvir e volta à trilha que tocava antes de abrir o editor. */
  private stopHearing(): void {
    const h = this.hearing;
    if (!h) return;
    this.hearing = null;
    if (h.prev) playMusic(h.prev);
    else stopMusic();
    this.syncHear();
  }
  private syncHear(): void {
    const b = this.hearBtn;
    if (!b || !b.isConnected) return;
    b.textContent = this.hearing ? '■' : '▶';
    b.title = this.hearing ? 'Parar de ouvir' : 'Ouvir a trilha';
  }

  // ---------- bolsa de trechos (item 9) ----------

  private setLibTab(k: 'pal' | 'bag'): void {
    this.libTab = k;
    this.libTabs.forEach((t, i) => t.classList.toggle('on', (i === 0 ? 'pal' : 'bag') === k));
    this.root.classList.remove('nolib');
    this.pal.scrollTop = 0;
    this.buildPalette();
  }

  /** Escolhe um trecho da bolsa: o próximo clique no mapa cola ali (Esc cancela). */
  private armBag(id: string | null): void {
    const it = id ? this.bag.find((b) => b.id === id) : undefined;
    this.bagArmed = it ? it.id : null;
    if (it) {
      this.arm(null);
      this.pickTarget = null;
      if (this.tool !== 'move') this.setTool('move');
      this.flash(`“${it.name}”: clique no mapa para colar (Esc cancela).`);
    }
    this.pal.querySelectorAll<HTMLElement>('.ed-bagi').forEach((x) => x.classList.toggle('armed', x.dataset.id === this.bagArmed));
  }

  /** Clique no mapa que escolhe o alvo de um gatilho ou cola o trecho da bolsa. Verdadeiro se usou o clique. */
  private mapPick(ev: PointerEvent, p: { g: number; h: number; inside: boolean }): boolean {
    if (this.pickTarget === null && !this.bagArmed) return false;
    ev.preventDefault();
    ev.stopPropagation();
    if (this.pickTarget !== null) {
      const id = this.pickTarget;
      this.pickTarget = null;
      const e = this.els.find((x) => x.id === id && x.kind === 'trigger');
      if (!e || !p.inside) return true;
      const dx = Math.max(-TRIGGER_DX_MAX, Math.min(TRIGGER_DX_MAX, Math.floor(p.g) - gOf(e)));
      const th = Math.max(-2, Math.min(9, Math.floor(p.h)));
      this.commit(setField(setField(this.els, id, 'dx', dx), id, 'th', th));
      this.selectOnly(id);
      this.flash('Alvo do gatilho escolhido.');
      return true;
    }
    const it = this.bag.find((b) => b.id === this.bagArmed);
    this.armBag(null);
    if (it && p.inside) this.paste(Math.max(0, Math.floor(p.g)), it.clip);
    return true;
  }

  /** Janela que pede um nome (Enter confirma). */
  private askName(title: string, value: string, ok: string, done: (name: string) => void): void {
    const m = this.modal(title, (b) => {
      const l = document.createElement('label');
      l.textContent = 'Nome';
      const i = document.createElement('input');
      i.type = 'text';
      i.className = 'gh';
      i.maxLength = 24;
      i.value = value;
      i.dataset.enter = '';
      b.append(l, i);
      setTimeout(() => i.select(), 0);
    });
    const acts = m.querySelector('.ed-modal>div>div:last-child') as HTMLElement;
    const go = this.btn(acts, ok, () => {
      const v = (m.querySelector('input') as HTMLInputElement).value;
      m.remove();
      done(v);
    }, 'go');
    acts.prepend(go);
  }

  /** Guarda a seleção na bolsa, com nome (botão 🎒 e Shift+B). */
  private bagSave(): void {
    if (!this.sel.size) return this.flash('Escolha algo no mapa para guardar na bolsa.');
    const clip = copyEls(this.els, [...this.sel]);
    if (!clip.items.length) return this.flash('O início da fase não vai para a bolsa.');
    if (this.bag.length >= BAG_MAX) return this.flash(`A bolsa está cheia (${BAG_MAX}). Apague um trecho.`);
    this.askName('Guardar na bolsa', `Trecho ${this.bag.length + 1}`, '🎒 Guardar', (name) => {
      const r = bagAdd(this.bag, name, clip);
      if (!r.ok) return this.flash(r.reason === 'full' ? `A bolsa está cheia (${BAG_MAX}). Apague um trecho.` : r.reason === 'big' ? 'Trecho grande demais para a bolsa.' : 'Nada nesta seleção vai para a bolsa.');
      this.bag = r.bag;
      this.flash(saveBag(this.bag) ? 'Trecho guardado na bolsa.' : 'Não deu para guardar neste navegador (armazenamento cheio ou bloqueado).');
      if (this.libTab === 'bag') this.buildPalette();
    });
  }

  private bagChanged(next: BagItem[], msg: string): void {
    this.bag = next;
    if (this.bagArmed && !next.some((b) => b.id === this.bagArmed)) this.bagArmed = null;
    this.flash(saveBag(next) ? msg : 'Não deu para guardar neste navegador (armazenamento cheio ou bloqueado).');
    if (this.libTab === 'bag') this.buildPalette();
  }

  /** Aba Bolsa: trechos guardados (nome, peças, miniatura); clicar escolhe para colar. */
  private renderBag(): void {
    const p = this.pal;
    const sc = p.scrollTop;
    const h = document.createElement('div');
    h.className = 'ed-grp';
    h.textContent = `Bolsa de trechos (${this.bag.length}/${BAG_MAX})`;
    p.appendChild(h);
    const save = this.btn(p, '🎒 Guardar na bolsa', () => this.bagSave(), 'go', 'Guarda a seleção com um nome (Shift+B)');
    save.disabled = !this.sel.size;
    save.style.width = '100%';
    const tip = document.createElement('p');
    tip.className = 'ed-hint';
    tip.textContent = this.bag.length
      ? 'Clique num trecho e depois no mapa para colar (Esc cancela). Fica neste navegador e vale para qualquer fase.'
      : 'A bolsa está vazia. Selecione peças no mapa e guarde aqui para colar em qualquer fase, em outro dia.';
    p.appendChild(tip);
    const list = document.createElement('div');
    list.className = 'ed-bag';
    for (const it of this.bag) {
      const row = document.createElement('div');
      row.className = `ed-bagi${this.bagArmed === it.id ? ' armed' : ''}`;
      row.dataset.id = it.id;
      const w = clipWidth(it.clip);
      row.title = `${it.name} · ${it.clip.items.length} peça(s) · ${w} tile(s) de largura`;
      row.appendChild(this.bagThumb(it));
      const nm = document.createElement('div');
      nm.className = 'nm';
      const b = document.createElement('b');
      b.textContent = it.name;
      const sm = document.createElement('small');
      sm.textContent = `${it.clip.items.length} peça(s) · ${w} tile(s)`;
      nm.append(b, sm);
      row.appendChild(nm);
      const ren = this.btn(row, '✎', () => undefined, 'sm flat', 'Renomear');
      const del = this.btn(row, '🗑', () => undefined, 'sm flat', 'Apagar da bolsa');
      ren.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.askName('Renomear trecho', it.name, 'Renomear', (name) => this.bagChanged(bagRename(this.bag, it.id, name), 'Trecho renomeado.'));
      });
      del.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (window.confirm(`Apagar “${it.name}” da bolsa?`)) this.bagChanged(bagRemove(this.bag, it.id), 'Trecho apagado da bolsa.');
      });
      row.addEventListener('click', () => this.armBag(this.bagArmed === it.id ? null : it.id));
      list.appendChild(row);
    }
    p.appendChild(list);
    p.scrollTop = sc;
  }

  /** Miniatura simples de um trecho: chão, plataformas e pontos coloridos. */
  private bagThumb(it: BagItem): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 60;
    const x = c.getContext('2d');
    if (!x) return c;
    const w = Math.max(6, clipWidth(it.clip));
    const tw = c.width / w;
    const th = c.height / (H_TOP - H_BOT);
    const y = (h: number) => (H_TOP - h) * th;
    for (const i of it.clip.items) {
      const len = i.len ?? 1;
      if (i.kind === 'seg') {
        x.fillStyle = '#8a5a3a';
        x.fillRect(i.dg * tw, y(i.h), len * tw, c.height - y(i.h));
        x.fillStyle = '#7cc456';
        x.fillRect(i.dg * tw, y(i.h), len * tw, 3);
      } else if (i.kind === 'float' || i.kind === 'ghost' || i.kind === 'crumble') {
        x.fillStyle = i.kind === 'float' ? '#7cc456' : '#b090ff';
        x.fillRect(i.dg * tw, y(i.h), len * tw, 4);
      } else if (i.kind === 'trigger' || i.kind === 'wind') {
        x.fillStyle = i.kind === 'trigger' ? 'rgba(255,213,74,.45)' : 'rgba(200,240,255,.3)';
        x.fillRect(i.dg * tw, y(i.h + TRIGGER_TALL), len * tw, TRIGGER_TALL * th);
      } else {
        x.fillStyle = i.kind === 'enemy' ? '#ff6a6a' : i.kind === 'deco' ? '#6ad27a' : '#ffd54a';
        x.fillRect(i.dg * tw + tw / 2 - 3, y(i.h) - 7, 6, 6);
      }
    }
    return c;
  }

  // ---------- gatilho de área (item 10) ----------

  /** Zona tracejada (largura n, altura TRIGGER_TALL), o fantasma do alvo e a linha até ele. */
  private triggerNode(d: HTMLElement, e: El, place: (l: number, t: number, w: number, h: number) => void): void {
    const tp = this.tp();
    const t = triggerOf(e);
    const act = TRIGGER_ACTS[t.a] ?? TRIGGER_ACTS.gate;
    const top = this.yOf(e.h + TRIGGER_TALL);
    const zw = (e.len ?? 1) * tp;
    const zh = this.yOf(e.h) - top;
    d.classList.add('ed-trig');
    place(gOf(e) * tp, top, zw, zh);
    d.title = `Gatilho de área: ${act.text}. Dispara uma vez quando o herói entra na faixa.`;
    const lb = document.createElement('div');
    lb.className = 'tz';
    lb.textContent = this.zoom >= 0.35 ? `${TRIGGER_ICON[t.a] ?? '⚡'} ${act.text}${t.a === 'sign' && t.t ? `: “${t.t}”` : ''}` : (TRIGGER_ICON[t.a] ?? '⚡');
    d.appendChild(lb);
    const tg = triggerSpots(t).target;
    if (!tg) return;
    const ghost = document.createElement('div');
    ghost.className = `ed-tgt ${t.a}`;
    let gw = tp;
    let gh = tp;
    if (t.a === 'gate') gh = (t.w ?? 3) * tp;
    else if (t.a === 'bridge') {
      gw = (t.w ?? 4) * tp;
      gh = tp * 0.5;
    } else {
      const ids = t.e?.length ? t.e : ['goblin'];
      gw = ids.length * tp;
      for (const id of ids) {
        const a = this.enemyArt(id);
        if (a) this.img(ghost, a, '👾', tp * 0.9);
        else this.icon(ghost, '👾', tp * 0.9);
      }
    }
    const gx = (tg.g - gOf(e)) * tp;
    const gy = (t.a === 'bridge' ? this.yOf(tg.h) : this.yOf(tg.h) - gh) - top;
    Object.assign(ghost.style, { left: `${gx}px`, top: `${gy}px`, width: `${gw}px`, height: `${gh}px` });
    ghost.title = `Alvo: ${act.text.toLowerCase()} · arraste para mudar o lugar`;
    ghost.addEventListener('pointerdown', (ev) => this.onTargetDown(ev, e));
    const [x1, y1, x2, y2] = [zw / 2, zh / 2, gx + gw / 2, gy + gh / 2];
    const line = document.createElement('div');
    line.className = 'ed-tline';
    Object.assign(line.style, { left: `${x1}px`, top: `${y1}px`, width: `${Math.hypot(x2 - x1, y2 - y1)}px`, transform: `rotate(${Math.atan2(y2 - y1, x2 - x1)}rad)` });
    d.append(line, ghost);
  }

  /** Arrastar o fantasma do alvo muda dx/th do gatilho. */
  private onTargetDown(ev: PointerEvent, e: El): void {
    if (this.tool !== 'move' || this.spaceDown || ev.button !== 0) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (this.mapPick(ev, this.at(ev))) return;
    if (this.sel.size !== 1 || !this.sel.has(e.id)) this.selectOnly(e.id);
    const p = this.at(ev);
    this.drag = { mode: 'target', id: e.id, startX: ev.clientX, startY: ev.clientY, g0: p.g, h0: p.h, orig: e, moved: false };
  }

  /** Painel do gatilho: ação, tamanho do portão/ponte, inimigos, texto da placa e o alvo. */
  private triggerProps(e: El, f: ReturnType<Editor['form']>): void {
    const def = this.def as any;
    const t = triggerOf(e);
    const set = (patch: Partial<TriggerDef>) => {
      const nd = saneTrigger({ ...t, ...patch }, screenCount(def));
      if (!nd) {
        this.flash(t.a === 'sign' || patch.a === 'sign' ? 'A placa precisa de um texto.' : 'Escolha pelo menos um inimigo.');
        this.renderProps();
        return;
      }
      this.commit(this.els.map((x) => (x.id === e.id ? { ...x, data: nd } : x)));
    };
    f.sel('Ação', t.a, TRIGGER_ACT_KINDS.map((a) => [a, TRIGGER_ACTS[a].text] as [string, string]), (v) => {
      const a = v as TriggerAct;
      // Trocar a ação mantém a zona e o alvo; o resto volta ao padrão da ação nova.
      set({ a, w: TRIGGER_ACTS[a].wDef, dx: t.dx ?? 4, th: t.th ?? 0, e: t.e ?? ['goblin'], t: t.t ?? 'Cuidado!' });
    });
    const A = TRIGGER_ACTS[t.a];
    if (A.wMin !== undefined && A.wMax !== undefined)
      f.num(`${t.a === 'gate' ? 'Altura do portão' : 'Comprimento da ponte'} (${A.wMin}–${A.wMax})`, t.w ?? A.wDef ?? A.wMin, A.wMin, A.wMax, (w) => set({ w }));
    if (t.a === 'foes') {
      const ids = t.e ?? [];
      const opts = ENEMIES.map((id) => [id, enemyName(id)] as [string, string]);
      for (let i = 0; i < Math.min(TRIGGER_FOES_MAX, ids.length + 1); i++)
        f.sel(i === 0 ? `Inimigos (até ${TRIGGER_FOES_MAX})` : '', ids[i] ?? '', i === 0 ? opts : [['', '(nenhum)'], ...opts], (v) => {
          const list = [...ids];
          if (v) list[i] = v;
          else list.splice(i, 1);
          set({ e: list.filter(Boolean) });
        });
    }
    if (t.a === 'sign') {
      f.text(`Texto (até ${TRIGGER_TEXT_MAX} letras)`, t.t ?? '', (v) => set({ t: v }), true);
      (this.props.lastElementChild as HTMLTextAreaElement).maxLength = TRIGGER_TEXT_MAX;
    }
    const tg = triggerSpots(t).target;
    const hint = document.createElement('div');
    hint.className = 'ed-hint';
    if (tg) {
      const s = Math.floor(tg.g / SCREEN_TILES);
      hint.textContent = `Alvo: cenário ${s + 1}, tile ${tg.g - s * SCREEN_TILES}, altura ${tg.h}. Arraste o fantasma no mapa ou use Escolher alvo.`;
      this.props.appendChild(hint);
      const b = this.btn(this.props, '🎯 Escolher alvo', () => {
        this.bagArmed = null;
        this.arm(null);
        this.pickTarget = e.id;
        this.flash('Clique no mapa onde fica o alvo (Esc cancela).');
      }, '', 'O próximo clique no mapa define o alvo');
      b.style.marginTop = '6px';
    } else {
      hint.textContent = 'A placa aparece no alto da tela quando o herói entra na faixa.';
      this.props.appendChild(hint);
    }
    const tip = document.createElement('div');
    tip.className = 'ed-hint';
    tip.style.marginTop = '6px';
    tip.textContent = 'Dispara uma vez por partida (morrer não rearma). Mudar o gatilho pede nova prova.';
    this.props.appendChild(tip);
  }

  /** Campos de formulário. */
  private form(p: HTMLElement) {
    const lab = (t: string) => {
      const l = document.createElement('label');
      l.textContent = t;
      return l;
    };
    return {
      num: (label: string, v: number, min: number, max: number, set: (n: number) => void) => {
        const i = document.createElement('input');
        i.type = 'number';
        i.value = String(v ?? '');
        i.min = String(min);
        i.max = String(max);
        i.addEventListener('change', () => {
          const n = Number(i.value);
          if (Number.isFinite(n)) set(Math.max(min, Math.min(max, Math.round(n))));
        });
        p.append(lab(label), i);
      },
      sel: (label: string, v: string, opts: Array<[string, string]>, set: (s: string) => void) => {
        const s = document.createElement('select');
        for (const [val, txt] of opts) {
          const o = document.createElement('option');
          o.value = val;
          o.textContent = txt;
          s.appendChild(o);
        }
        if (!opts.some(([val]) => val === v)) {
          const o = document.createElement('option');
          o.value = v;
          o.textContent = v;
          s.appendChild(o);
        }
        s.value = v;
        s.addEventListener('change', () => set(s.value));
        p.append(lab(label), s);
      },
      text: (label: string, v: string, set: (s: string) => void, area = false) => {
        const i = area ? document.createElement('textarea') : document.createElement('input');
        if (area) (i as HTMLTextAreaElement).rows = 3;
        else (i as HTMLInputElement).type = 'text';
        i.value = v ?? '';
        i.addEventListener('change', () => set(i.value));
        p.append(lab(label), i);
      },
      check: (label: string, v: boolean, set: (b: boolean) => void) => {
        const l = document.createElement('label');
        l.className = 'ck';
        const c = document.createElement('input');
        c.type = 'checkbox';
        c.checked = v;
        c.addEventListener('change', () => set(c.checked));
        l.append(c, document.createTextNode(label));
        p.appendChild(l);
        return c;
      },
    };
  }

  // ---------- rodapé ----------

  private flash(msg: string): void {
    this.msgEl.textContent = msg;
    window.clearTimeout(this.flashTimer);
    this.flashTimer = window.setTimeout(() => this.updateStatus(), 3500);
  }
  private updateStatus(): void {
    if (this.drag) return;
    if (this.maker) {
      const lv = getMaker(this.maker);
      this.msgEl.textContent = `Oficina · ${lv?.name ?? this.def.name} · ${this.els.length} elementos · ${lv?.cleared ? '✓ prova de conclusão feita: pode compartilhar' : '⚠ vença a fase (Testar do início) para poder compartilhar'}`;
      this.updateMakerBtn();
      return;
    }
    const drafts = Object.keys(this.edits).length;
    const id = this.def.id;
    const state = id in this.edits ? (this.edits[id] ? 'rascunho neste navegador (⇪ GitHub para valer no jogo)' : 'volta ao original quando enviar') : sharedEdits()[id] ? 'editada no jogo' : 'original';
    this.msgEl.textContent = `${this.def.name} · ${this.els.length} elementos · ${state} · ${drafts} rascunho(s) para enviar`;
  }
}

/** Botão "✎ Voltar ao editor" durante o teste (e a tecla F2). */
function showBack(game: Phaser.Game): void {
  hideBack();
  const b = document.createElement('button');
  b.className = 'ed-back';
  b.textContent = '✎ Voltar ao editor (F2)';
  b.addEventListener('click', () => backToEditor(game));
  document.body.appendChild(b);
  backBtn = b;
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'F2' && testing) {
      e.preventDefault();
      backToEditor(game);
    }
  };
  window.addEventListener('keydown', onKey);
  offBackKey = () => window.removeEventListener('keydown', onKey);
}

function hideBack(): void {
  offBackKey?.();
  offBackKey = null;
  backBtn?.remove();
  backBtn = null;
}

/** Desfaz o início temporário do "Testar daqui". */
function endTest(): number | null {
  const t = testing;
  if (!t) return null;
  testing = null;
  testingMaker = t.maker;
  hideBack();
  const def = LEVELS[t.level] as any;
  if (!t.hadStart) delete def.storyStart;
  else if (t.restoreStart) def.storyStart = t.restoreStart;
  return t.level;
}

function backToEditor(game: Phaser.Game): void {
  const level = endTest();
  if (level === null) return;
  // Para tudo o que estiver rodando e volta ao menu; o editor abre por cima dele.
  const scenes = game.scene.getScenes(true).filter((s) => s.scene.key !== 'fade');
  for (const s of scenes.slice(1)) s.scene.stop();
  const maker = testingMaker;
  testingMaker = undefined;
  const host = maker ? 'maker' : 'menu';
  const hs = game.scene.getScene(host);
  hs.events.once('create', () => setTimeout(() => openEditor(game, level, maker ? { maker } : undefined), 50));
  if (scenes[0]) scenes[0].scene.start(host);
  else game.scene.start(host);
}

/** Abre o editor por cima do jogo (na fase `level`, ou na última aberta). */
export function openEditor(game: Phaser.Game, level?: number, opts?: { maker?: string }): void {
  if (current) return;
  endTest();
  current = new Editor(game, level, opts);
}
