import { dress, firefly } from '../game/ossianskin';
import { watchLoader } from '../game/health';
import { DEATH_Y } from '../config';
import { getCoins } from '../game/progress';
import { buzz, speechMs, textPx } from '../game/settings';
import { Assists } from '../game/assist';
import { trf } from '../i18n';
import { finishVillageGame } from '../game/villagegames';
import Phaser from 'phaser';
import { playFx } from '../game/fx';
import { duckMusic, jingle, playMusic, prepareMusic, setMusicIntensity, type Track, setMusicStage } from '../game/music';
import { between, chance, pickOne, rand, randState } from '../net/random';
import { coopPeerGone, type NetSession } from '../net/session';
import { coopMapData, LEVEL_MISMATCH, nextCoopLevel, type OnlineMatch } from '../net/match';
import { GAME_BUILD } from '../net/version';
import type { NetIntent } from '../net/input';
import { hashValues } from '../net/hash';
import { currentOnline, leaveOnline } from '../net/online';
import { BEATS, type Beat } from '../data/beats';
import { announceAchievements } from '../game/achievements';
import { FINALE_WORLDS, allyId, finaleWorldDef, makeFinaleAllies } from '../game/finale';
import { DEPTH, FLOOR_Y, GRAVITY, INVULN_TIME, BODY_FONT, FONT, H, PORTRAIT, RESPAWN_DELAY, SPLIT, TILE, VIEW, W, WATER_Y, computeSplit } from '../config';
import { EnemyAI } from '../game/ai';
import { CpuController, cpuSkill } from '../game/cpu';
import { ReplayBuffer } from '../game/replay';
import { GHOST_STEP_MS, MEDAL_COLOR, TrialBook, ghostAt, type GhostSample } from '../game/timetrial';

import { DeathLog } from '../game/deathmap';
import { loadCoop, markCoopGift } from '../game/coopsave';

let deathLog: DeathLog | undefined;
/** Salas do coop online em que a fala de abertura já saiu (uma vez por sala). */
const greeted = new WeakSet<object>();
/**
 * Vidas que sobram (caveiras do HUD) com `deaths` mortes: a mesma conta no início e depois de
 * cada morte. 0 = última vida; null = sem limite.
 */
/**
 * Distância (px) em que um golpe defendido quebra a defesa. Entre jogadores (Versus) segue
 * POINT_BLANK; inimigo de golpe curto (goblin-tocha, abelha, porco, morcego) só quebra se
 * estiver colado de verdade: metade do alcance do golpe dele.
 */
export function guardBreakRange(attackerIsPlayer: boolean, reach: number | undefined): number {
  return attackerIsPlayer || reach === undefined ? POINT_BLANK : Math.min(POINT_BLANK, reach * 0.5);
}

/** Atordoamento (ms) da defesa quebrada: mais curto quando a IA quebra a defesa do jogador. */
export function guardStunMs(attackerIsPlayer: boolean, victimIsPlayer: boolean): number {
  return !attackerIsPlayer && victimIsPlayer ? 600 : 950;
}

/** Plaquinha atrás do texto do lampejo de memória e véu escuro (contraste ≥ 4,5:1). */
export const MEMORY_PLATE = '#2a1a0ccc';
export const MEMORY_VEIL = 0.45;

/** Mistura duas cores 0xRRGGBB (`k` = quanto de `b`, de 0 a 1). */
export function mixColor(a: number, b: number, k: number): number {
  const ch = (sh: number) => Math.round(((a >> sh) & 255) * (1 - k) + ((b >> sh) & 255) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/**
 * R4-02: o perigo do mar, com `used` vidas já gastas (mortes + feridas), só fere se sobrar vida
 * depois; na última vida, mata. A ferida conta em `wounds`, nunca em `deaths`.
 */
export function hazardOutcome(limit: number, used: number): 'wound' | 'death' {
  return used + 1 >= limit ? 'death' : 'wound';
}

export function livesLeft(limit: number, deaths: number): number | null {
  return limit === Infinity ? null : Math.max(0, limit - 1 - deaths);
}

/** Mortes da história guardadas no navegador (src/game/deathmap.ts). */
export function deaths(): DeathLog {
  return (deathLog ??= new DeathLog({
    get: () => {
      try {
        return localStorage.getItem('skullshift.deaths.v1');
      } catch {
        return null;
      }
    },
    set: (v) => localStorage.setItem('skullshift.deaths.v1', v),
  }));
}
(window as unknown as { __skullshiftDeaths: () => unknown }).__skullshiftDeaths = () => deaths().report();

let book: TrialBook | undefined;
/** Recordes e fantasmas do contra-relógio (fora dos saves; vale para todos). */
export function trialBook(): TrialBook {
  return (book ??= new TrialBook({
    get: () => {
      try {
        return localStorage.getItem('skullshift.trial.v1');
      } catch {
        return null;
      }
    },
    set: (v) => localStorage.setItem('skullshift.trial.v1', v),
  }));
}
import { CHARS, CHAR_TO_ITEM, ITEM_TEXTURE, ITEM_TO_CHAR, SHIFT_TIP, armorPower, type CharId, type EnemyId, type ItemId } from '../game/characters';
import { say, setButtonDevice } from '../game/buttons';
import { GRUMPY_LINES, openDoor, type HouseDoor } from '../game/houses';
import { pickLabel, PlayerController, emptyIntent, soloDevices, type Controller, type DeviceId, type Intent } from '../game/controls';
import { Fighter, type HitBox } from '../game/Fighter';
import { LEVELS, Level, SKY_FALL_Y, bldKeysForLevel, levelFor, setDecoArea, type LevelDef } from '../game/level';
import { loadBld } from '../game/bld';
import { MinotaurBoss, SpiderQueenBoss, type Boss } from '../game/boss';
import { PrincesBoss } from '../game/princes';
import { SeaSystem } from '../game/sea';
import { FieldSystem } from '../game/field';
import { SharkKingBoss } from '../game/sharkking';
import { ShamanBoss } from '../game/shamanboss';
import { GnollKingBoss } from '../game/gnollking';
import { GnomeKingBoss, GoblinKingBoss, LizardKingBoss } from '../game/kings';
import { abilityOf, accessoryOffset, baseOf, variantColor, variantOf, variantTexture, type Accessory } from '../game/variants';
import { CENTER, areaOfLevel, areaTier, areaTitle } from '../game/areas';
import { levelUpBanner } from '../ui/levelup';
import { ngPlus, smithLevel, storyGold, addCoins, addStat, addXp, completeLevel, isDone, isSecretDone, getLevel, deathLimit, getDifficulty, findSecret, getPact, getReserve, ownedUpgrades, setReserve, giftsOf, hasSecret, hasSeen, markGift, markSeen, setPact } from '../game/progress';
import { getRun, saveRun } from '../game/dungeon';
import { clearGold, KING_LEVELS, PAY, paysAsKing, pocketItem } from '../game/upgrades';
import { SpeechBubble } from '../game/speech';
import { HauntSystem } from '../game/haunt';
import { ShmupSystem } from '../game/shmup';
import { EscapeSystem } from '../game/escape';
import { PuzzleSystem } from '../game/puzzle';
import { SecretSystem } from '../game/secretfx';
import { findSecretSpot } from '../game/secrets';
import { MausoleumSystem } from '../game/mausoleum';
import { ABILITIES, hasAbility, levelNeeds } from '../game/abilities';
import { playerName } from '../game/names';
import { settings, sfx } from '../game/settings';
import { addStat as addSeriesStat, champion, newSeries, recordWin, type Series, type StatKey } from '../game/series';
import { CRACKS, FIRST_SHIFT, PROLOGUE_SCENES, REVIVE_LINES, SHIFT_QUIPS, SPEAKER_NAME, type Line } from '../data/lore';
import { PLAYER_HEX, PLAYER_TINT } from '../ui/devices';
import { markerTextures } from '../game/coopart';
import type { UIScene, VictoryInfo } from './UIScene';
import { noTr, tr } from '../i18n';
import { readMs, worldPx } from '../ui/fit';
import { cloudRider } from '../game/cloudrider';
import { Culler } from '../game/cull';
import { MerchantBoss } from '../game/merchantboss';
import { steamPresence, steamSaveNow } from '../game/platform';
import { burst, castShadows, gfx, sceneryMark, solid, trackScenery } from '../game/quality';
import { makeFloatPlank, makeLockGate } from '../game/backdropart';
import { AreaTriggers } from '../game/areatrigger';
import { levelTriggers } from '../editor/triggers';
import { LIGHTS, levelMood } from '../editor/mood';
import { worldCurrent, worldEnd, worldLine, worldWin } from '../maker/worlds';
import { charsIn, finishActions, finishBeasts, prepareLazy, queueActions, queueBeasts } from '../game/lazytex';
import { levelArt } from '../game/warm';
import { activeMaker, isMakerSlot, makerReturn, mountMaker } from '../maker/slot';
import { endlessCurrent, endlessEnd, endlessLose, endlessRun, endlessSkip, endlessWin } from '../maker/endless';
import { trailArmed, trailBegin, trailDeath, trailEnd, trailKey, trailSample } from '../editor/trail';
import { clearMaker, diedMaker, getMaker, makerGhost, makerGoal, playedMaker } from '../maker/store';
import { GhostRec, decodeGhost, ghostPos, type Ghost } from '../maker/ghost';
import { foeCombo, levelChests } from '../editor/combos';
import { carryDropX, chestNear, hoverFeet, hoverVy, WING_SWOOP_DX } from '../game/combo';
import { makeComboArt } from '../game/propart';
import { goalEvent, goalFailed, goalLeft, goalMissing, goalOk, goalProgress, goalStart, goalTick, endlessCost, screenOfX, startedAtStart, type GoalState } from '../maker/rules';
import { goalKey } from '../editor/goals';
import { COOP_SFX, CoopDirector, coopKit, levelSolidAt, makeCoopFx, type CoopArgs, type CoopHost, type CoopSpeakerAt } from '../game/coopscene';
import { coopIdAt, coopIndex } from '../game/coopslot';
import { COOP_MUSIC, type CoopLevelKey } from '../game/coopLevels';
import { COOP_CHAPTERS, COOP_ONLINE_LINES, COOP_SPEAKER_NAME } from '../data/coop';
/** Coop online: sem comandos do amigo há este tempo (ms reais), o personagem daqui comenta que ele sumiu. */
const COOP_PEER_GONE_MS = 2500;
import type { Pi } from '../game/coop';

type Mode = 'story' | 'versus' | 'coop';

interface Item {
  kind: ItemId;
  sprite: Phaser.GameObjects.Sprite;
  glow: Phaser.GameObjects.Ellipse;
  /** Aviso "E pegar" que aparece quando um jogador está em cima. */
  prompt: Phaser.GameObjects.Text;
  /** Altura do chão onde o item está (para checar se o jogador está nele). */
  floor: number;
  home: boolean;
  active: boolean;
  respawnAt: number;
  /** Itens que caíram de arremessos somem depois de um tempo (0 = não somem). */
  expireAt: number;
  /** Forma exata (variante: lagarto azul, gnoll caçador...); sem isso, a forma base do item. */
  form?: CharId;
  /** Coop: prazo em passos do coop (o diretor desconta em `tickItems`), no lugar de `expireAt`. */
  stepsLeft?: number;
}

interface Projectile {
  sprite: Phaser.GameObjects.Sprite;
  /** Bomba explode ao cair; rede prende o jogador em vez de derrubar. */
  effect?: 'bomb' | 'net';
  /** Osso bumerangue (Gnoll Caçador): depois de um tempo volta para quem jogou. */
  boomerang?: { t: number; back: boolean };
  /** Item em que o projétil vira ao cair no chão (osso, arpão). */
  kind?: ItemId;
  gravity: number;
  glow?: Phaser.GameObjects.Image;
  owner: Fighter;
  vx: number;
  vy: number;
  life: number;
  bounced: boolean;
}

const ITEM_RESPAWN = 8000;
/** Caverna Submarina: quanto a água sobe (a superfície fica lá no alto). */
const UNDERSEA_TIDE = 400;
/** Aranha pendurada: altura dos pés enquanto está na teia. */
/** Impulso do tubarão saindo da água (bem mais alto que um pulo). */
const SHARK_LEAP_V = 1050;
const HANG_FEET = 236;

/** Aviso (ms) da aranha pendurada entre ver o jogador e soltar do fio. */
export const HANGER_WARN_MS = 350;

interface Hanger {
  f: Fighter;
  /** 'warn': viu alguém embaixo, o fio treme e a sombra aparece antes de soltar. */
  state: 'hang' | 'warn' | 'drop' | 'free';
  thread: Phaser.GameObjects.Graphics;
  bob?: Phaser.Tweens.Tween;
  /** Quando solta do fio (estado 'warn'). */
  dropAt?: number;
  target?: Fighter;
  /** Sombra no chão sob a aranha, do aviso até ela pousar. */
  shadow?: Phaser.GameObjects.Ellipse;
}
/** SEN5-03: pausa (ms) por tipo de acerto, e a folga mínima entre duas. */
const HIT_STOP = { hit: 50, boss: 40, guard: 30, break: 70, parry: 70 };
const STOP_GAP_MS = 200;
const FACE_RANGE = 460;
const SCREEN_TWEEN = 550;
/** Distância (entre os centros) em que o golpe quebra a defesa. */
const POINT_BLANK = 58;

export class GameScene extends Phaser.Scene {
  mode: Mode = 'story';
  /** Modo coop "O Elo Partido" (docs/coop/ARQUITETURA.md): o diretor da dupla. Fora do coop, indefinido. */
  coop?: CoopDirector;
  /** Coop: fase e dificuldade pedidas pela CoopScene (repassadas no recomeço). */
  private coopArgs?: CoopArgs;
  devices: DeviceId[] = [];
  level!: Level;
  players: Fighter[] = [];
  /** Fase da Oficina em jogo (uid) ou null. */
  makerUid: string | null = null;
  /** Oficina: esta fase está sendo jogada no desafio sem fim. */
  endless = false;
  /** Desafio sem fim: a próxima fase sorteada (depois da vitória). */
  private endlessNext: string | null = null;
  /** O desafio sem fim acabou nesta partida (a tela de fim só sai pelo MENU). */
  private endlessOverDone = false;
  /** Mundo do criador (item 6): esta fase é a da vez num mundo (o desafio sem fim tem precedência). */
  worldRun = false;
  /** Mundo: uid da próxima fase depois da vitória (null = acabou ou ainda não venceu). */
  worldNext: string | null = null;
  /** Mundo: a fase já foi vencida (a partida andou; R não recomeça mais a mesma). */
  private worldWon = false;
  /** Oficina (item 10): gatilhos de área desta partida. */
  private areaTriggers?: AreaTriggers;
  /** Rastro do teste do editor: esta partida grava por onde o herói passou. */
  private trailOn = false;
  /** Oficina: condição de vitória desta partida (sem condição = só chegar ao fim). */
  goalSt?: GoalState;
  /** Oficina: a partida começou no início guardado (o "Testar daqui" não vale como prova). */
  private makerFromStart = true;
  private controllers: Controller[] = [];
  private enemies: Array<{
    f: Fighter;
    ai: EnemyAI;
    acc?: Array<{ img: Phaser.GameObjects.Image; a: Accessory }>;
    /** Oficina (item 12): voa até levar o primeiro golpe (`base` = chão onde nasceu). */
    wing?: { base: number; phase: number; l: Phaser.GameObjects.Image; r: Phaser.GameObjects.Image };
    /** Oficina (item 12): item que cai quando ele for derrotado. */
    carry?: { kind: ItemId; img: Phaser.GameObjects.Image };
  }> = [];
  /** Oficina (item 12): baús que soltam um inimigo ao abrir (uma vez por partida). */
  private chests: Array<{ x: number; feet: number; e: string; w: boolean; base: Phaser.GameObjects.Image; lid: Phaser.GameObjects.Image; open: boolean }> = [];
  /** Oficina (item 13): gravador do caminho desta partida (só começando do início). */
  private makerRec?: GhostRec;
  /** Oficina (item 13): fantasma do recorde da fase refazendo o caminho. */
  private makerGhostRun?: { spr: Phaser.GameObjects.Sprite; g: Ghost; lastX: number; gone: boolean };
  private hangers: Hanger[] = [];
  /** Cena de conversa: o jogo congela enquanto os balões aparecem. */
  private cutscene = false;
  /** Fim da fase: a nuvem do Hex esperando no fim do mapa. */
  private goal?: { rig: Phaser.GameObjects.Container; shaman: Phaser.GameObjects.Sprite; done: boolean };
  private prevStart = true;
  /** Casa assombrada (portas, chave, alavancas, velas, escuridão). */
  private haunt?: HauntSystem;
  /** Chefe da fase (modo história) e estado da arena. */
  private boss?: Boss;
  private bossStarted = false;
  private rootedUntil = 0;
  /** Máscara "acima da água" (sobe junto com a maré). */
  private waterMaskG?: Phaser.GameObjects.Graphics;
  private rootWeb?: Phaser.GameObjects.Image;
  /** Fase de voo com tiro. */
  private shmup?: ShmupSystem;
  /** Fuga: onda de lava, chão desabando, tirolesas e meteoros. */
  private escape?: EscapeSystem;
  /** Fase de chave e porta. */
  private puzzle?: PuzzleSystem;
  /** Segredo escondido da fase (pé de feijão ou passagem por dentro do terreno). */
  private secrets?: SecretSystem;
  sea?: SeaSystem;
  private field?: FieldSystem;
  /** Desafio do mausoléu. */
  private mausoleum?: MausoleumSystem;
  /** Corrida e tiro: próximo disparo e próxima onda de inimigos. */
  private nextGunShot = 0;
  private nextGunSpawn = 0;
  /** Correntes de vento (faixas x do mundo). */
  private winds: Array<[number, number]> = [];
  /** Barreira de fogo das áreas travadas (só libera sem inimigos). */
  private lockWall?: Phaser.GameObjects.Container;
  private lockedScreen = -1;
  private skipLine?: () => void;
  private prevSkip = true;
  private quip?: SpeechBubble;
  /** História dentro da fase: falas e lampejos ainda por disparar, fila e o que está na tela. */
  private beatsLeft: Beat[] = [];
  private beatQueue: Beat[] = [];
  private beatBusyUntil = 0;
  /** Fim da faixa PERIGO da entrada do chefe: até lá nenhuma fala abre. */
  private bossWarnUntil = 0;
  private beatT0 = 0;
  /** Teias fixas no teto (área de cada uma), onde o morcego gruda. */
  private webs: Phaser.Geom.Rectangle[] = [];
  private items: Item[] = [];
  /** Caixa de reserva de cada jogador (um item guardado, como no Mario). */
  reserves: Array<ItemId | undefined> = [];
  /** Esta fase deixa usar a reserva (não vale no voo, no submerso nem no final). */
  reserveOn = false;
  /** Itens da reserva caindo do céu. */
  private falling: Array<{ pi: number; kind: ItemId; sprite: Phaser.GameObjects.Sprite; glow: Phaser.GameObjects.Image; x0: number; t0: number }> = [];
  private projectiles: Projectile[] = [];
  /** Versus: quem tem a vez de avançar (-1 = ninguém ainda). */
  leader = -1;
  /** Cenário (tela) atual da câmera. */
  screen = 0;
  /** Centro x da câmera (em pé, ela segue o jogador dentro do cenário). */
  private camX = 0;
  victoryInfo?: VictoryInfo;
  /** Versus: os últimos segundos guardados para o replay da vitória. */
  replay?: ReplayBuffer;
  replaying = false;
  /** História: tempo jogado na fase (sem contar conversas e pausas). */
  runMs = 0;
  private ghostRec: GhostSample[] = [];
  private ghost?: { spr: Phaser.GameObjects.Sprite; path: GhostSample[] };
  private victoryFx: Phaser.GameObjects.GameObject[] = [];
  /** Versus local: a série (melhor de N) com placar e estatísticas. */
  series?: Series;
  private transitioning = false;
  private checkpointX = 0;
  private deaths = 0;
  /**
   * R4-02: feridas do mar (história, Fácil e Padrão). Gastam vida junto com as mortes, mas não são
   * morte: ficam fora de `deaths`, do mapa de mortes e do `killFighter`. Público para o robô ler.
   */
  wounds = 0;
  /** Vidas gastas na fase: mortes mais feridas. */
  private get livesUsed(): number {
    return this.deaths + this.wounds;
  }
  /** Emissores reaproveitados: faíscas da lava/brasa e folhas (um por lado do vento). */
  private sparkFx?: Phaser.GameObjects.Particles.ParticleEmitter;
  private leafFx: (Phaser.GameObjects.Particles.ParticleEmitter | undefined)[] = [];
  private startTime = 0;
  /** Partida online (Versus pela rede): a cena roda em passos fixos com os comandos dos dois. */
  net?: NetSession;
  private netLocal?: () => NetIntent;
  private netEvents?: string[];
  /** Duração do passo atual (ms). No online é sempre 1/60 s; fora dele, o tempo do quadro. */
  stepDelta = 1000 / 60;
  /** Inimigos derrotados nesta partida (prêmio da arena da vila). */
  private kills = 0;
  ended = false;
  private winner?: Fighter;
  /** Recorta o que estiver abaixo da superfície da água (personagem afundando). */
  private aboveWater!: Phaser.Display.Masks.GeometryMask;

  /** Camada de interface (HUD, toque, vitória). */
  get ui(): UIScene | undefined {
    const u = this.scene.get('ui') as UIScene | undefined;
    return u && u.sys.isActive() ? u : undefined;
  }

  constructor() {
    super('game');
  }

  /** Fase atual (0, 1, 2). */
  levelIndex = 0;
  /** Nomes vindos de fora (online: o nome de cada um, igual nos dois aparelhos). */
  private names?: string[];
  private nameOf(i: number): string {
    // Opção "Esconder o nome do amigo": só o que aparece aqui (a sala e a regra não mudam).
    if (this.net && i !== this.net.seat && settings().hideNames) return trf('JOGADOR {0}', i + 1);
    return this.names?.[i] ?? (this.devices?.[i] === 'cpu' ? 'CPU' : playerName(i));
  }

  /** Habilidades e aprimoramentos de cada jogador (história: o save; versus: o que foi escolhido). */
  private perks: Array<Set<string>> = [];
  /** Casca de Osso já gasta nesta tentativa da fase. */
  private shellUsed = false;
  private loadouts?: string[][];

  /** Luta final: em que mundo está (uma barra de vida do Xamã por mundo). */
  private finalePhase = 0;
  private allies: Fighter[] = [];
  private bossAnchor?: Fighter;

  init(data: { mode?: Mode; devices?: DeviceId[]; level?: number; loadouts?: string[][]; finalePhase?: number; deaths?: number; net?: NetSession; netLocal?: () => NetIntent; netEvents?: string[]; names?: string[]; series?: Series; coop?: CoopArgs }): void {
    this.net = data.net;
    this.names = data.names;
    this.netLocal = data.netLocal;
    this.netEvents = data.netEvents;
    this.finalePhase = data.finalePhase ?? 0;
    // Reinício da cena (teleporte da luta final): nada de conversa ou pausa herdada.
    this.cutscene = false;
    this.goal = undefined;
    this.quip = undefined;
    this.allies = [];
    this.bossAnchor = undefined;
    this.loadouts = data.loadouts;
    this.perks = (data.loadouts ?? []).map((l) => new Set(l));
    this.levelIndex = Phaser.Math.Clamp(data.level ?? 0, 0, LEVELS.length - 1);
    this.mode = data.mode ?? 'story';
    // Coop: a fase vem pelo id (o índice do slot é só desta carga).
    this.coop = undefined;
    this.coopArgs = this.mode === 'coop' ? (data.coop ?? { level: coopIdAt(this.levelIndex) ?? 'coop_1', diff: 'normal' }) : undefined;
    if (this.coopArgs) this.levelIndex = coopIndex(this.coopArgs.level);
    this.makerUid = this.mode === 'story' && isMakerSlot(this.levelIndex) ? activeMaker() : null;
    this.goalSt = undefined;
    this.makerFromStart = true;
    if (this.makerUid) {
      const saved = getMaker(this.makerUid);
      this.makerFromStart = startedAtStart(LEVELS[this.levelIndex].storyStart, saved?.ed.storyStart);
      this.goalSt = goalStart(saved ? makerGoal(saved) : undefined, 0);
      // Teste começado no meio não conta como jogada (a vitória também não conta).
      if (this.makerFromStart) playedMaker(this.makerUid);
    }
    this.endless = !!this.makerUid && endlessCurrent() === this.makerUid;
    this.endlessOverDone = false;
    this.endlessNext = null;
    this.worldRun = !!this.makerUid && !this.endless && worldCurrent() === this.makerUid;
    this.worldNext = null;
    this.worldWon = false;
    this.areaTriggers = undefined;
    // Rastro do último teste (o editor armou antes de testar esta fase): cada partida é um traço novo.
    const tkey = trailKey(LEVELS[this.levelIndex].id, this.makerUid);
    this.trailOn = this.mode === 'story' && trailArmed() === tkey;
    if (this.trailOn) trailBegin(tkey);
    this.replay = this.mode === 'versus' ? new ReplayBuffer() : undefined;
    this.replaying = false;
    this.victoryFx = [];
    this.series = this.mode === 'versus' && !data.net ? (data.series ?? newSeries(settings().bestOf)) : undefined;
    this.devices = data.devices ?? (this.mode === 'story' ? soloDevices(this) : ['kb-left', 'kb-right']);
    this.players = [];
    this.controllers = [];
    this.enemies = [];
    this.chests = [];
    this.hangers = [];
    this.webs = [];
    this.items = [];
    this.falling = [];
    this.chaos = { nextDrop: 0, nextEvent: 0, event: undefined, until: 0, gravity: 0, orbs: [], hazards: [], windDir: 1 };
    this.reserves = [];
    this.projectiles = [];
    this.boss = undefined;
    this.shmup = undefined;
    this.escape = undefined;
    this.puzzle = undefined;
    this.secrets = undefined;
    this.sea = undefined;
    this.haunt = undefined;
    this.field = undefined;
    this.mausoleum = undefined;
    this.nextGunShot = 0;
    this.nextGunSpawn = 0;
    this.winds = [];
    this.bossStarted = false;
    this.rootedUntil = 0;
    this.lockWall = undefined;
    this.lockedScreen = -1;
    this.leader = -1;
    // Na luta final as mortes continuam contando de um mundo para o outro.
    this.deaths = data.deaths ?? 0;
    this.wounds = 0;
    this.ended = false;
    this.coopWon = false;
    this.coopEndRefresh = undefined;
    this.transitioning = false;
    this.winner = undefined;
    this.victoryInfo = undefined;
  }

  /** Baixa só os bichos que esta fase usa (os outros não vêm no carregamento inicial). */
  preload(): void {
    const raw = levelFor(LEVELS[this.levelIndex], this.mode === 'story');
    const def = raw.finale && this.mode === 'story' ? finaleWorldDef(raw, this.finalePhase) : raw;
    watchLoader(this);
    queueBeasts(this, charsIn(def));
    // Ataques etc. das criaturas principais (normalmente já baixados em segundo plano no menu).
    queueActions(this);
    loadBld(this, bldKeysForLevel(def));
  }

  create(): void {
    // Online: o relógio da partida começa do zero nos dois computadores.
    if (this.net) this.time.now = 0;
    // Estado das casas é por fase (a cena é reaproveitada ao reiniciar).
    this.housePrompt = undefined;
    this.houseBubble = undefined;
    this.enteringHouse = false;
    this.prevHouseKey = true;
    this.houseCd = 0;
    // Padrões do chefe que ainda estejam no meio param quando a cena sai (ou reinicia).
    this.events.once('shutdown', () => {
      this.boss?.destroy();
      // Coop: o troll e a barra dele (na UIScene, que continua aberta) saem junto.
      this.coop?.dispose();
      setMusicIntensity('normal');
      // Rastro: saiu no meio (voltou ao editor); não faz nada se a tentativa já acabou.
      if (this.trailOn) trailEnd('quit');
    });
    // Placas e falas citam o botão do controle do jogador (só com um jogador; no versus, o nome da ação).
    setButtonDevice(this.mode === 'story' && this.devices.length === 1 ? this.devices[0] : undefined);
    const raw = levelFor(LEVELS[this.levelIndex], this.mode === 'story');
    // Luta final: a arena é o mundo da vez (chão, céu e clima daquele mundo).
    const def = raw.finale && this.mode === 'story' ? finaleWorldDef(raw, this.finalePhase) : raw;
    // Memória: libera as folhas geradas que esta fase não usa e já gera as que ela cita
    // (os bichos citados foram baixados no preload).
    // (Fundos/blocos incluídos; a mesma conta que o mapa usa para preparar a fase: src/game/warm.ts.)
    const { ids: need, extra } = levelArt(def);
    finishBeasts(need);
    finishActions();
    prepareLazy(need, extra);
    // Árvores do mundo da fase (a mesma conta da música).
    setDecoArea((def.dungeon ? getRun()?.area : undefined) ?? def.prologue?.world ?? def.trial?.world ?? areaOfLevel(this.levelIndex)?.id);
    // A letra das placas conta o zoom, que em pé não é 1: a câmera já o recebe antes de a fase ser montada.
    if (this.split) computeSplit(VIEW.h);
    this.cameras.main.setZoom(this.viewZoom);
    const before = sceneryMark(this);
    this.level = new Level(this, def);
    // Opções de GRÁFICOS: só o enfeite que a fase acabou de criar (nada de regra).
    trackScenery(this, before);
    castShadows(this, () => this.fighters, DEPTH.fighters - 1.5);
    // A da partida anterior morreu com a cena: guardada, deixaria o jogador 2 sem mundo no JOGAR DE NOVO.
    this.cam2 = undefined;
    this.culler = new Culler(this, () => (this.cam2 ? [this.cameras.main, this.cam2] : [this.cameras.main]));
    // Coop: a RESERVA é o passe da forma (sem caixa).
    this.reserveOn = this.mode !== 'coop' && !def.shmup && !def.finale && !def.undersea && !def.secret;
    this.beatsLeft = this.mode === 'story' ? [...(BEATS[def.id] ?? [])] : [];
    // Rachadura na memória: só para quem viu o sonho (e uma vez só).
    const crack = CRACKS[def.id];
    if (this.mode === 'story' && crack && isDone(crack.dream) && !hasSeen(`crack-${def.id}`)) this.beatsLeft.push([crack.screen, 'c', crack.text]);
    this.beatQueue = [];
    this.beatBusyUntil = 0;
    this.talk = [];
    this.talkOn = false;
    this.talkCut = undefined;
    this.sideBars = [];
    this.flashRedraw = undefined;
    this.beatT0 = this.time.now;
    if (this.mode === 'story') {
      const r = getReserve() as ItemId | undefined;
      this.reserves = [r && r in ITEM_TO_CHAR ? r : undefined];
      // Bolso Fundo (Empório): caixa vazia começa com a forma daquele mundo (só grava se for usada).
      if (!this.reserves[0] && this.reserveOn && !this.makerUid && ownedUpgrades().includes('pocket')) this.reserves[0] = pocketItem(areaOfLevel(this.levelIndex)?.id);
      this.shellUsed = false;
    } else this.reserves = [undefined, undefined];
    // Trilha: tema da área (voo tem o seu; versus, o duelo).
    const moodMusic = levelMood(def as unknown as Record<string, unknown>).music;
    if (this.mode === 'versus') playMusic('versus');
    else if (def.shmup) playMusic('flight', def.id);
    // Coop: trilha da fase (coopLevels.ts); a luta do troll troca para 'boss' (host.bossMusic).
    else if (this.mode === 'coop') playMusic(COOP_MUSIC[def.id as CoopLevelKey] ?? 'mare', def.id);
    else if (def.village) playMusic('pradaria' as Track, def.village.kind === 'arena' ? 'dungeon' : 'vila');
    // Oficina (item 8): a trilha que o criador escolheu (fora de voo, vila e dungeon).
    else if (!def.dungeon && moodMusic) playMusic(moodMusic as Track, def.id);
    else playMusic(((def.dungeon ? getRun()?.area : undefined) ?? def.prologue?.world ?? def.trial?.world ?? areaOfLevel(this.levelIndex)?.id ?? 'mare') as Track, def.dungeon ? 'dungeon' : def.id);
    // Os instrumentos do chefe chegam antes dele.
    if (def.boss) prepareMusic(def.boss.kind === 'shaman' ? 'final' : 'boss', def.boss.kind === 'shaman' ? undefined : def.id);
    else if (this.mode === 'coop' && def.id === 'coop_boss') prepareMusic('boss', 'coop_boss');
    else prepareMusic('story');
    this.physics.world.setBounds(0, -400, this.level.width, H + 800);
    this.physics.world.setBoundsCollision(true, true, false, false);
    this.input.addPointer(4); // multitoque
    const ground = (x: number) => this.level.groundY(x) ?? FLOOR_Y;
    const mg = this.make.graphics({}, false);
    this.waterMaskG = mg;
    mg.fillStyle(0xffffff).fillRect(-W, -2000, this.level.width + 2 * W, 2000 + WATER_Y + 3);
    this.aboveWater = mg.createGeometryMask();

    if (this.mode === 'story') {
      const [sc, tile] = def.storyStart;
      this.screen = sc;
      const x = this.level.tileX(sc, tile);
      this.addPlayer(new Fighter(this, x, ground(x), 'skull', 0, this.nameOf(0), PLAYER_TINT[0], 'P1'), this.devices[0]);
      this.checkpointX = x;
      this.spawnStoryFoes(def);
      // Trono do Xamã: a caveira, de volta ao corpo, é o aldeão.
      if (def.finale) this.time.delayedCall(10, () => this.becomeMinion(this.players[0], true));
      // Prólogo: o Xamã desce e ensina a forma deste mundo.
      if (def.prologue) this.time.delayedCall(900, () => void this.prologueScene());
      // Prova de domínio: já começa na forma da prova.
      if (def.trial && def.trial.char !== 'skull' && this.mode === 'story') this.time.delayedCall(250, () => this.players[0]?.alive && this.transform(0, def.trial!.char));
      // O Despertar: outros esqueletos da vila assistem ao escolhido (cada um de uma cor).
      if (def.id === 'p_vila') {
        // Apagados, sem azul (a cor do Ossian), atrás das placas e longe delas: a regra se lê inteira (VIS-05).
        const tints = [0xc09c78, 0xb0a890, 0x96bf84, 0xbf84a2, 0xa896bf];
        [[7, -1], [11, -1], [14, 1], [23, -1], [27, 1]].forEach(([t, dir], k) => {
          const x = this.level.tileX(0, 0) + t * 64 + 32;
          const feet = this.level.groundY(x);
          if (feet === null || this.level.signSpots.some((q) => Math.abs(q.x - x) < 150)) return;
          const d = CHARS.skull;
          const sk = this.add
            .sprite(x, feet - (d.feetY - d.frame / 2), 'skull_idle')
            .play({ key: 'skull_idle', startFrame: k })
            .setTint(tints[k])
            .setFlipX(dir < 0)
            .setAlpha(0.95)
            .setDepth(DEPTH.deco - 0.5);
          // De vez em quando um deles acena (pulinho).
          this.tweens.add({ targets: sk, y: sk.y - 10, duration: 180, yoyo: true, repeat: -1, repeatDelay: 1800 + k * 700, delay: k * 400 });
        });
      }
      // Caverna Submarina: tudo debaixo d'água e a caveira vira Tubarão (nada livre).
      if (def.undersea) {
        this.level.tide = UNDERSEA_TIDE;
        for (const e of this.enemies) e.f.freeSwim = true;
        this.time.delayedCall(10, () => this.becomeShark(this.players[0]));
      }
      // Habilidades liberadas no save (no modo livre, todas).
      const p0 = this.players[0];
      const owned: string[] = ABILITIES.filter((a) => hasAbility(a.id)).map((a) => a.id);
      // Fase que pede uma habilidade ainda não liberada: ela vem emprestada só aqui, com a dica de como usar.
      const lent = ABILITIES.filter((a) => levelNeeds(def).includes(a.id) && !owned.includes(a.id));
      this.perks = [new Set([...ownedUpgrades(), ...owned, ...lent.map((a) => a.id)])];
      this.applyPerks(0);
      // A primeira depois da abertura; cada uma espera o tempo de ler a anterior.
      let at = this.openMs(def) + 400;
      for (const a of lent) {
        this.time.delayedCall(at, () => this.ui?.banner(a.name, 2600, a.how));
        at += Math.max(4000, readMs(say(a.how))) + 600;
      }
      if (def.puzzle) {
        const levelId = def.id;
        this.puzzle = new PuzzleSystem(
          {
            scene: this,
            level: this.level,
            player: () => this.players[0],
            pickLabel: () => pickLabel(this.devices[0]),
            giftsBefore: giftsOf(levelId),
            gift: (i) => {
              // Repetindo a fase, os presentes já guardados reaparecem: pagam pouco, e a trinca é uma vez só.
              const again = giftsOf(levelId).includes(i);
              markGift(levelId, i);
              const p = this.players[0];
              this.earn(again ? PAY.giftAgain : PAY.gift, p.x, p.feet - 120);
              // PR5-08: os três presentes da fase valem um prêmio a mais.
              if (again || giftsOf(levelId).length !== 3) return;
              this.earn(PAY.trio, p.x, p.feet - 150);
              this.popText(p.x, p.feet - 195, 'TRINCA DE PRESENTES!', '#ffe066');
            },
            win: (n) => this.storyWin(`${def.winText ?? 'Porta aberta!'}   ·   Presentes: ${n}/3`),
            popText: (x, y, text, color) => this.popText(x, y, text, color),
            killPlayer: () => this.killFighter(this.players[0], null, 'hazard'),
            // R5-08: como o mar (R4-02), no Fácil e no Padrão da história o beliscão do caranguejo fere.
            hurtPlayer: this.mode === 'story' && getDifficulty() !== 'hard' ? (p, fromX) => this.hurtByHazard(p, fromX) : undefined,
          },
          def.puzzle,
        );
      }
      this.setupSecret(def);
      if (def.field) {
        this.field = new FieldSystem(
          {
            scene: this,
            level: this.level,
            player: () => this.players[0],
            killPlayer: () => this.killFighter(this.players[0], null, 'hazard'),
            popText: (x, y, text, color) => this.popText(x, y, text, color),
          },
          def.field,
        );
      }
      if (def.sea) {
        this.sea = new SeaSystem(
          {
            scene: this,
            level: this.level,
            player: () => this.players[0],
            killPlayer: () => this.killFighter(this.players[0], null, 'hazard'),
            // R4-02: no Fácil e no Padrão, bala, água-viva e coral ferem em vez de matar.
            hurtPlayer: this.mode === 'story' && getDifficulty() !== 'hard' ? (p, fromX) => this.hurtByHazard(p, fromX) : undefined,
            popText: (x, y, text, color) => this.popText(x, y, text, color),
          },
          def.sea,
        );
      }
      if (def.mausoleum) {
        this.mausoleum = new MausoleumSystem({
          scene: this,
          player: () => this.players[0],
          x0: 40,
          x1: this.level.width - 40,
          floor: FLOOR_Y,
          waves: def.mausoleum.waves,
          failed: () => {
            if (this.ended) return;
            this.ended = true;
            this.wasted(0, 'A URNA QUEBROU', 2800);
            this.time.delayedCall(3000, () => this.restartMatch());
          },
          win: () => this.storyWin(def.winText ?? 'A urna está a salvo!'),
          popText: (x, y, text, color) => this.popText(x, y, text, color),
          bar: () => this.ui,
          killPlayer: () => this.killFighter(this.players[0], null, 'hazard'),
        });
      }
      if (def.retro) this.setupRetro();
      if (def.secretItem && !hasSecret(def.secretItem.id)) this.placeSecret(def.secretItem);
      if (def.shmup) this.setupShmup();
      if (def.chase)
        this.escape = new EscapeSystem(
          {
            scene: this,
            level: this.level,
            player: () => this.players[0],
            checkpointX: () => this.checkpointX,
            burn: () => this.killFighter(this.players[0], null, 'water'),
            popText: (x, y, text, color) => text && this.popText(x, y, text, color),
            paused: () => this.cutscene || this.ended,
          },
          def.chase,
        );
      if (def.winds) this.setupWinds(def.winds);
      this.setupAreaTriggers(def as unknown as Record<string, unknown>);
      this.setupChests(def as unknown as Record<string, unknown>);
      if (!def.shmup) this.setupLight(def as unknown as Record<string, unknown>);
      if (def.haunt) {
        this.haunt = new HauntSystem(
          {
            scene: this,
            level: this.level,
            player: () => this.players[0],
            pickLabel: () => pickLabel(this.devices[0]),
            moveTo: (x, feet, checkpoint) => this.teleport(x, feet, checkpoint),
            win: (sub) => this.storyWin(sub),
            popText: (x, y, text, color) => this.popText(x, y, text, color),
            lights: () => this.enemies.filter((e) => e.f.alive && (e.f.def.base ?? e.f.def.id) === 'torchgob').map((e) => ({ x: e.f.x, y: e.f.feet - 50 })),
            // Inimigos vivos e tiros inimigos: furos na escuridão para dar para vê-los (R2-06).
            foes: () => this.enemies.filter((e) => e.f.alive).map((e) => ({ x: e.f.x, feet: e.f.feet })),
            foeShots: () => this.projectiles.filter((p) => p.sprite.active && !p.owner.isPlayer).map((p) => ({ x: p.sprite.x, y: p.sprite.y })),
          },
          def.haunt,
        );
      }
    } else if (this.mode === 'coop') {
      this.setupCoop(def);
    } else {
      this.screen = Math.floor(def.screens.length / 2);
      // Em pé a câmera mostra menos: os dois começam mais perto, na plataforma longa.
      const [a, b] = this.portraitView ? [4, 10] : def.versusStart;
      this.addPlayer(new Fighter(this, this.level.tileX(this.screen, a), ground(this.level.tileX(this.screen, a)), 'skull', 0, this.nameOf(0), PLAYER_TINT[0], 'P1'), this.devices[0]);
      // Os dois começam como esqueleto; cor, aura e etiqueta diferenciam.
      this.addPlayer(new Fighter(this, this.level.tileX(this.screen, b), ground(this.level.tileX(this.screen, b)), 'skull', 1, this.nameOf(1), PLAYER_TINT[1], 'P2'), this.devices[1]);
      this.players[1].facing = -1;
      // Versus: cada um entra com as habilidades e aprimoramentos que escolheu.
      this.applyPerks(0);
      this.applyPerks(1);
      def.screens.forEach((s, si) => {
        for (const [t, kind, h] of s.versusItems ?? []) if (ITEM_TEXTURE[kind]) this.spawnItem(this.level.tileX(si, t), kind, true, 0, h);
      });
    }
    def.screens.forEach((s, si) => {
      // Aranha pendurada colada no início: vai um pouco mais para frente.
      for (const t of s.hangers ?? []) {
        let hx = this.level.tileX(si, t);
        if (this.mode === 'story' && this.players[0] && Math.abs(hx - this.players[0].x) < 260) hx = this.players[0].x + 260;
        this.addHanger(hx);
      }
    });
    if (this.mode === 'story') this.clearSpawnArea();

    this.camX = this.cameraTarget();
    this.setupCamera();

    // Interface em uma cena por cima (sem o zoom da câmera do mundo).
    this.scene.launch('ui', { game: this });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scene.stop('ui'));
    const dRun = def.dungeon ? getRun() : undefined;
    if (dRun) this.time.delayedCall(0, () => this.ui?.setHearts(dRun.hearts, dRun.maxHearts));
    else if (this.mode === 'story' && !def.village) {
      const limit = deathLimit(this.levelIndex);
      this.time.delayedCall(0, () => this.ui?.setLives(livesLeft(limit, this.livesUsed), limit - 1));
    }
    if (def.village) {
      // Placar no topo: inimigos derrotados na arena, cronômetro na corrida.
      const total = def.screens.reduce((n, sc) => n + (sc.enemies?.length ?? 0), 0);
      const kind = def.village.kind;
      const tick = () => {
        if (this.ended) return;
        const txt = kind === 'arena' ? trf('Inimigos: {0}/{1}', Math.min(this.kills, total), total) : trf('Tempo: {0}s', ((this.time.now - this.startTime) / 1000).toFixed(1));
        this.ui?.setVillageInfo(txt);
      };
      this.time.addEvent({ delay: 100, loop: true, callback: tick });
    }
    if (this.net) this.startNet();
    const title = this.coopArgs ? `COOP · ${COOP_CHAPTERS[this.coopArgs.level]?.title ?? def.name}` : this.mode === 'story' ? (def.dungeon || def.village ? def.name : `${this.levelTag()} — ${def.name}`) : `VERSUS · ${def.name}`;
    this.time.delayedCall(0, () => this.ui?.banner(title, 1600, def.intro));
    // Steam: os amigos veem em que fase o jogador está.
    steamPresence(tr(title));
    // Falas da fase só depois que o título e a frase de abertura saem: antes o
    // balão aparecia por baixo da frase.
    if (def.intro) this.beatBusyUntil = this.time.now + this.openMs(def) + 800;

    const kb = this.input.keyboard!;
    // (Online: os botões do fim são outros — revanche e sair — e ficam na interface.)
    // No desafio sem fim o R não recomeça (sairia do desafio): segue com CONTINUAR/ENTER ou MENU.
    kb.on('keydown-R', () => this.ended && !this.net && !this.replaying && !this.endless && !this.endlessOverDone && !endlessRun() && !this.worldWon && (this.midSeries ? this.nextRound() : this.restartMatch()));
    kb.on('keydown-ENTER', () => {
      if (!this.ended || this.net || this.replaying) return;
      if (this.hasNextLevel) this.nextLevel();
      else this.scene.start('menu', { stage: 'modes' });
    });

    this.startTime = this.time.now;
    this.setupTrial();
    this.showDeathMarks();
    this.kills = 0;
    this.idleSince = -1;
    this.napping = undefined;
    this.comboN = 0;
    this.stopMs = this.stopNextAt = 0;
    this.stopEdges = [];
  }

  /** Quanto a frase de abertura fica na tela (a mesma conta da faixa, em UIScene.banner). */
  private openMs(def: LevelDef): number {
    return def.intro ? Math.max(3000, readMs(say(def.intro))) : 3000;
  }

  // ---------- câmera / orientação ----------

  /** Deitado: o cenário inteiro. Em pé: faixa do meio com zoom, seguindo o jogador. */
  /** 2 jogadores no toque com o celular em pé: tela dividida, P2 de ponta-cabeça. */
  get split(): boolean {
    return !this.net && VIEW.portrait && this.mode === 'versus' && this.devices.length === 2 && this.devices.every((d) => d === 'touch');
  }

  private cam2?: Phaser.Cameras.Scene2D.Camera;
  /** Corta o cenário fora da tela (ver cull.ts). */
  private culler?: Culler;
  /** Modo foto (pausa): a câmera anda com o jogo parado, então o corte do cenário roda à mão. */
  recull(): void {
    this.culler?.update();
  }

  private setupCamera(): void {
    const cam = this.cameras.main;
    if (this.split) {
      computeSplit(VIEW.h);
      const half = VIEW.h / 2;
      cam.setViewport(0, half + SPLIT.hudS, W, SPLIT.bandH).setZoom(SPLIT.zoom).setRotation(0);
      // Segunda câmera: mesma ação, girada 180° para quem está do outro lado.
      if (!this.cam2) this.cam2 = this.cameras.add(0, 0, W, SPLIT.bandH);
      this.cam2.setViewport(0, half - SPLIT.hudS - SPLIT.bandH, W, SPLIT.bandH).setZoom(SPLIT.zoom).setRotation(Math.PI);
      this.cam2.setBackgroundColor('#0e1a2b');
    } else {
      if (this.cam2) {
        this.cameras.remove(this.cam2);
        this.cam2 = undefined;
      }
      if (VIEW.portrait) cam.setViewport(0, PORTRAIT.hudH, W, PORTRAIT.worldH).setZoom(this.viewZoom);
      // (zoom em pé: a faixa mostra ~680 px de altura do mundo, do céu até a água)
      else cam.setViewport(0, 0, W, H).setZoom(1);
    }
    // Dividida com zoom abaixo de 1, sobra tela dos lados do cenário (o céu tem 1280 px): molduras lisas em
    // vez do pedaço de chão do cenário vizinho sobre o vazio.
    this.sideBars.forEach((b) => b.destroy());
    const side = this.split && SPLIT.zoom < 1 ? (W / SPLIT.zoom - W) / 2 + 4 : 0;
    this.sideBars = side ? [-side / 2, W + side / 2].map((x) => this.add.rectangle(x, H / 2, side, H * 4, 0x10223a).setScrollFactor(0).setDepth(DEPTH.hud)) : [];
    this.applyCamera();
  }

  private sideBars: Phaser.GameObjects.Rectangle[] = [];

  /**
   * Câmera "em pé" (mostra só um pedaço do cenário e muda onde os jogadores nascem e podem andar).
   * No online a partida é sempre a da tela deitada para os dois; em pé a câmera mostra o cenário inteiro.
   */
  private get portraitView(): boolean {
    return VIEW.portrait && !this.net;
  }

  private get viewZoom(): number {
    // Jogos da vila em pé: um pouco mais afastado, para ver mais da arena e do percurso.
    const village = VIEW.portrait && LEVELS[this.levelIndex]?.village ? 0.8 : 1;
    return this.split ? SPLIT.zoom : this.portraitView ? PORTRAIT.zoom * village : 1;
  }

  private get halfView(): number {
    return this.portraitView ? Math.min(W / 2, W / this.viewZoom / 2) : W / 2;
  }

  private applyCamera(): void {
    const band = this.split ? SPLIT.bandH : PORTRAIT.worldH;
    const cy = VIEW.portrait ? 655 - band / this.viewZoom / 2 : H / 2;
    this.cameras.main.centerOn(this.camX, cy);
    this.cam2?.centerOn(this.camX, cy);
  }

  /** Inimigos e itens de história de cada cenário (história e coop). */
  private spawnStoryFoes(def: LevelDef): void {
    const ground = (x: number) => this.level.groundY(x) ?? FLOOR_Y;
    def.screens.forEach((s, si) => {
      for (const tup of s.enemies ?? []) {
        const [t, rawChar] = tup;
        const ex = this.level.tileX(si, t);
        const char = this.resolveWing(rawChar);
        // Inimigo que o jogo não conhece (fase editada à mão ou código estragado): fica de fora.
        if (!CHARS[char as CharId] && !variantOf(char)) continue;
        const f = new Fighter(this, ex, ground(ex), char as CharId, 1, 'enemy');
        this.setupSwim(f);
        f.facing = -1;
        // R4-10: golpe para trás só no 1º quadro ativo (história, livre e coop; o Versus fica como está).
        f.tightBack = this.mode !== 'versus';
        f.onProjectile = (ff) => this.spawnProjectile(ff);
        this.physics.add.collider(f.sprite, this.level.ground);
        // Casa assombrada: os inimigos são assombrações (lilás e translúcidos).
        if (def.haunt && def.theme === 'haunted') f.sprite.setTint(0xc8b8ff);
        this.enemies.push({ f, ai: new EnemyAI(f, this.foeTarget(f), this.level, abilityOf(char), variantOf(char)?.mound), acc: this.setupVariant(f) });
        this.dungeonArmor(f);
        const combo = foeCombo(tup as readonly unknown[]);
        if (combo.wings || combo.carry) this.setupCombo(this.enemies[this.enemies.length - 1], combo.wings, combo.carry, ground(ex));
      }
      for (const [t, kind, h] of s.storyItems ?? []) if (ITEM_TEXTURE[kind]) this.spawnItem(this.level.tileX(si, t), kind, true, 0, h);
    });
  }

  /**
   * Coop "O Elo Partido" (docs/coop/ARQUITETURA.md §3.2): a dupla, os inimigos e as peças da fase como na
   * história, mas sem o que é só da história (prólogo, prova, perks, segredos, Xamã). Placas, chave, maré e
   * perigos enxergam os dois jogadores (`players` dos sistemas).
   */
  private setupCoop(def: LevelDef): void {
    const args = this.coopArgs!;
    this.coopGifts = 0;
    this.coopBest = loadCoop().best?.[args.level];
    this.screen = def.storyStart[0];
    // Online: os dois assentos guardam a fase vencida no próprio save do coop (V3).
    this.coop = new CoopDirector(this.coopHost(), { ...args, save: args.save ?? true });
    this.coop.spawnPlayers();
    // As habilidades da dupla não dependem do save da história (e são iguais nos dois aparelhos, no online).
    // Sem picareta (escala qualquer paredão/portão) nem cambalhota (salto 1,34×): as réguas de altura do coop
    // contam com o passe da aranha e o degrau (testes v1, S1-3). Ficam as de chave, pedra e árvore.
    const kit = coopKit(ABILITIES.map((ab) => ab.id as string));
    this.perks = [new Set(kit), new Set(kit)];
    this.applyPerks(0);
    this.applyPerks(1);
    this.spawnStoryFoes(def);
    const all = () => this.players;
    const kill = (p?: Fighter) => this.killFighter(p ?? this.players[0], null, 'hit');
    const pop = (x: number, y: number, text: string, color: string) => this.popText(x, y, text, color);
    if (def.puzzle) {
      this.puzzle = new PuzzleSystem(
        {
          scene: this,
          level: this.level,
          player: () => this.players[0],
          players: all,
          pickLabel: () => pickLabel(this.devices[0]),
          giftsBefore: loadCoop().gifts?.[args.level] ?? [],
          gift: (i) => {
            this.coopGifts++;
            if (args.save !== false) markCoopGift(args.level, i);
          },
          win: () => this.coop?.win(),
          popText: pop,
          killPlayer: kill,
        },
        def.puzzle,
      );
    }
    if (def.field) this.field = new FieldSystem({ scene: this, level: this.level, player: () => this.players[0], players: all, killPlayer: kill, popText: pop }, def.field);
    if (def.sea) this.sea = new SeaSystem({ scene: this, level: this.level, player: () => this.players[0], players: all, killPlayer: kill, popText: pop }, def.sea);
    if (def.winds) this.setupWinds(def.winds);
    if (def.haunt)
      // No coop a HauntSystem serve à escuridão e às tochas/velas (só desenho): portas e alavancas dela são da história.
      this.haunt = new HauntSystem(
        {
          scene: this,
          level: this.level,
          player: () => this.players[0],
          players: all,
          pickLabel: () => pickLabel(this.devices[0]),
          moveTo: () => undefined,
          win: () => this.coop?.win(),
          popText: pop,
          lights: () => this.coopLights(),
          foes: () => this.enemies.filter((e) => e.f.alive).map((e) => ({ x: e.f.x, feet: e.f.feet })),
          foeShots: () => this.projectiles.filter((p) => p.sprite.active && !p.owner.isPlayer).map((p) => ({ x: p.sprite.x, y: p.sprite.y })),
        },
        def.haunt,
      );
  }

  /** Coop no escuro: goblins-tocha, tocha no chão ou no ar, e o osso-balão de quem caiu (o parceiro precisa achar). */
  private coopLights(): Array<{ x: number; y: number; r?: number }> {
    const s = this.coop?.state;
    const out: Array<{ x: number; y: number; r?: number }> = [];
    for (const e of this.enemies) if (e.f.alive && (e.f.def.base ?? e.f.def.id) === 'torchgob') out.push({ x: e.f.x, y: e.f.feet - 50 });
    for (const it of this.items) if (it.active) out.push({ x: it.sprite.x, y: it.sprite.y, r: it.kind === 'torch' ? 130 : 60 });
    if (s?.pass) out.push({ x: s.pass.x, y: s.pass.y, r: baseOf(CHARS[s.pass.form as CharId]) === 'torchgob' ? 200 : 70 });
    for (const b of s?.balloons ?? []) if (b) out.push({ x: b.x, y: b.y, r: 90 });
    const key = (this.puzzle as unknown as { key?: { x: number; y: number; visible?: boolean } } | undefined)?.key;
    if (key && key.visible !== false) out.push({ x: key.x, y: key.y, r: 46 });
    return out;
  }

  /** O que o diretor do coop usa da cena (coopscene.ts, CoopHost). */
  private coopHost(): CoopHost {
    const lv = this.level;
    const solid = { segments: [] as number[][], floats: [] as number[][] };
    lv.def.screens.forEach((sc, si) => {
      for (const [a, n, h = 0] of sc.segments) solid.segments.push([si * 20 + a, n, h]);
      for (const [a, n, h = 0] of sc.floats ?? []) solid.floats.push([si * 20 + a, n, h]);
    });
    return {
      scene: this,
      players: () => this.players,
      screen: () => this.screen,
      screenCount: () => this.level.screenCount,
      transitioning: () => this.transitioning,
      goScreen: (n) => this.goScreen(n),
      checkpointX: () => this.checkpointX,
      setCheckpointX: (x) => (this.checkpointX = x),
      groundY: (x) => this.level.groundY(x),
      nearestGround: (x, dir, min, max) => this.level.nearestGround(x, dir, min, max),
      dryAt: (x) => {
        // Como o checkpoint da história: só chão que fica seco mesmo com a maré cheia.
        const tide = lv.def.sea?.tide;
        const gy = this.level.groundY(x);
        return gy !== null && (!tide || gy < DEATH_Y - tide.high - 12);
      },
      closedGates: () => {
        // Só no coop (este host é do coop): os portões fechados da PuzzleSystem (corpo estático ligado).
        const gs = (this.puzzle as unknown as { gates?: Array<{ zone: Phaser.GameObjects.Zone; x: number; top: number; height: number }> } | undefined)?.gates;
        if (!gs?.length) return [];
        return gs
          .filter((g) => (g.zone.body as Phaser.Physics.Arcade.StaticBody | null)?.enable)
          .map((g) => ({ x1: g.x - TILE / 2, x2: g.x + TILE / 2, top: g.top, bottom: g.top + g.height * TILE }));
      },
      lever: () => (this.puzzle as unknown as { active?: string } | undefined)?.active,
      shotIn: (pi, box) => {
        const p = this.projectiles.find((q) => q.sprite.active && q.life > 0 && q.owner === this.players[pi] && overlap(projBox(q), box));
        if (!p) return false;
        p.life = 0;
        this.sparks(p.sprite.x, p.sprite.y);
        return true;
      },
      solidAt: (x, y) => levelSolidAt(solid, x, y),
      deathY: () => this.level.deathY,
      tileX: (sc, t) => this.level.tileX(sc, t),
      spawnPlayer: (pi, char, x, feet) => {
        const name = COOP_SPEAKER_NAME[pi === 0 ? 'pico' : 'bolota'];
        const f = new Fighter(this, x, feet, char, 0, name, PLAYER_TINT[pi], pi === 0 ? 'P1' : 'P2');
        this.addPlayer(f, this.devices[pi] ?? (pi === 0 ? 'kb-left' : 'kb-right'));
        if (pi === 1) f.facing = 1;
        return f;
      },
      transform: (pi, char, quick) => {
        const p = this.players[pi];
        if (!p) return;
        if (!quick) return this.transform(pi, char);
        // Passe: troca na hora, só um sopro (o giro do Xamã não é da dupla).
        p.applyChar(char);
        this.ui?.hud?.setChar(pi, char);
        this.fx('dust', p.x, p.feet - 20, 1, p.color);
      },
      spawnItem: (x, kind, ttl, floorY) => this.spawnItem(x, kind, false, ttl, undefined, floorY, undefined, true),
      tickItems: () => {
        for (const it of this.items) {
          if (!it.active || it.stepsLeft === undefined || --it.stepsLeft > 0) continue;
          it.active = false;
          it.sprite.setVisible(false);
          it.glow.setVisible(false);
          it.prompt.setVisible(false);
        }
      },
      formOnField: (kind) => {
        // Só o cenário atual: item ou inimigo de outro cenário não destrava a dupla.
        const a = this.screen * W;
        const here = (x: number) => x >= a && x < a + W;
        if (this.items.some((it) => it.active && it.kind === kind && here(it.sprite.x))) return true;
        const drops = (f: Fighter) => f.alive && f.def.drops === kind && here(f.x);
        return this.enemies.some((e) => drops(e.f)) || this.hangers.some((h) => drops(h.f));
      },
      hitPlayer: (pi) => this.players[pi] && this.killFighter(this.players[pi], null, 'hit'),
      popText: (x, y, text, color) => this.popText(x, y, text, color),
      banner: (text, ms, sub) => this.ui?.banner(text, ms, sub),
      speak: (who, text, ms) => this.coopSpeak(who, text, ms),
      sfx: (key, rate) => (key === 'win' || key === 'lose' ? jingle(key) : COOP_SFX[key] && sfx(COOP_SFX[key], rate)),
      bossMusic: () => playMusic('boss', 'coop_boss'),
      shake: (ms, k) => this.cameras.main.shake(ms, k),
      flashes: () => settings().flashes,
      boom: (x, y) => playFx(this, 'fx_boom2', x, y, 0.9),
      setChar: (pi, char) => this.ui?.hud?.setChar(pi, char),
      bar: () => this.ui,
      restart: () => this.restartMatch(),
      win: (t) => this.coopWin(t),
      fx: makeCoopFx(this),
    };
  }

  /** Fala do coop: sobre Pico (0), sobre Bolota (1), entre os dois ou legenda no alto. */
  private coopSpeak(who: CoopSpeakerAt, text: string, ms: number): void {
    if (this.ended) return;
    this.talk.push([who, text, ms]);
    this.talkCut?.();
    this.nextTalk();
  }

  /** Falas do coop, uma de cada vez: a próxima só abre depois que a anterior fechou de verdade. */
  private talk: Array<[CoopSpeakerAt, string, number]> = [];
  private talkOn = false;
  /** Fecha já o balão que só está aberto pelo tempo a mais do texto lento. */
  private talkCut?: () => void;
  private nextTalk(): void {
    if (this.talkOn || !this.talk.length || this.ended) return;
    this.talkOn = true;
    const go = () => {
      this.talkOn = false;
      this.nextTalk();
    };
    // A frase de abertura ainda está sendo lida: a fala espera (só o texto; a partida não para).
    const wait = 2500 - (this.ui?.bannerAge() ?? Infinity);
    if (wait > 0) return void this.time.delayedCall(wait, go);
    const [who, text, ms] = this.talk.shift()!;
    const bubble = this.coopSay(who, text);
    let open = true;
    const end = () => {
      if (!open) return;
      open = false;
      this.talkCut = undefined;
      bubble.close();
      this.time.delayedCall(200, go);
    };
    // Velocidade do texto: no lento o balão fica mais, mas só enquanto ninguém tem o que dizer. A regra da dupla
    // conta o tempo de sempre (`beatBusy`), igual nos dois aparelhos.
    this.time.delayedCall(ms, () => open && (this.talk.length ? end() : (this.talkCut = end)));
    this.time.delayedCall(speechMs(ms), end);
  }

  private coopSay(who: CoopSpeakerAt, text: string): SpeechBubble {
    this.ui?.clearBanner();
    const cam = this.cameras.main;
    const at = (p: Fighter | undefined) => (p ? { x: p.x, y: p.feet - p.labelHeight - 56 } : { x: cam.worldView.centerX, y: cam.worldView.y + 120 });
    const [a, b] = this.players;
    // Com o troll na arena, a legenda desce abaixo da barra dele e das marcas I/II/III (topo do balão em y ≥ 175).
    const capY = () => cam.worldView.y + (this.coop?.boss ? 200 : 0);
    const b0 =
      who === 'caption'
        ? new SpeechBubble(this, () => ({ x: cam.worldView.right - 24, y: capY() }), text, '', 0xfff7dc, true)
        : who === 'troll'
          ? new SpeechBubble(this, () => ({ x: cam.worldView.right - 24, y: capY() }), text, COOP_SPEAKER_NAME.troll, 0x7fae5a, true)
        : who === 'both'
          ? new SpeechBubble(this, () => {
              const pa = at(a);
              const pb = at(b);
              return { x: (pa.x + pb.x) / 2, y: Math.min(pa.y, pb.y) };
            }, text, `${COOP_SPEAKER_NAME.pico} e ${COOP_SPEAKER_NAME.bolota}`, 0xfff7dc)
          : new SpeechBubble(this, () => at(this.players[who as Pi]), text, COOP_SPEAKER_NAME[who === 0 ? 'pico' : 'bolota'], PLAYER_TINT[who as number]);
    // Na luta, nenhum balão encosta na barra do troll nem nas marcas I/II/III.
    if (this.coop?.boss) b0.floorTop = () => cam.worldView.y + 178;
    return b0;
  }

  /** Fase do coop vencida: faixa e volta ao mapa do coop (o save já foi marcado pelo diretor). */
  private coopGifts = 0;
  private coopBest?: number;
  private coopWin(timeS: number): void {
    if (this.ended) return;
    this.ended = true;
    this.coopWon = true;
    this.fighters.forEach((f) => (f.intent = emptyIntent()));
    // A vinheta já tocou no win() do diretor (uma só por vitória).
    const total = LEVELS[this.levelIndex].puzzle?.gifts.length ?? 0;
    const parts = [total ? trf('Presentes {0}/{1}', this.coopGifts, total) : '', `${timeS.toFixed(1)} s`, this.coopBest !== undefined && timeS < this.coopBest ? tr('NOVO RECORDE!') : ''];
    this.ui?.banner('PASSARAM OS DOIS!', 2200, parts.filter(Boolean).join('  ·  '));
    const args = this.coopArgs!;
    const net = this.net;
    const match = net ? currentOnline() : null;
    if (net && match) return this.coopNetEnd(net, match, args);
    const to = { key: 'coop', data: { stage: 'map', justDone: args.level, devices: this.devices, diff: args.diff } };
    this.time.delayedCall(2600, () => this.scene.start(to.key, to.data));
  }

  /** Esta cena venceu a fase do coop (o diretor já salvou): a saída do amigo não é mais "O AMIGO SAIU". */
  private coopWon = false;
  /** Coop online: redesenha o fim (o amigo saiu, a fase seguinte não bate); vazio fora do fim. */
  private coopEndRefresh?: () => void;

  /**
   * Coop online, fim da fase (V4/V5). Cada um avisa o outro pelo canal de controle em que quadro terminou e só
   * segue quando o outro também terminar (ou depois de 15 s): ninguém sai antes e congela o relógio do outro.
   * Depois, no próprio GameScene: PRÓXIMA FASE (os dois pedem; quem criou a sala mede de novo e começa a fase
   * seguinte na MESMA sala) ou MAPA. Depois do chefe não há próxima: os dois vão ao mapa e ao final.
   */
  private coopNetEnd(net: NetSession, match: OnlineMatch, args: CoopArgs): void {
    const mine = () => this.sys.isActive() && this.net === net;
    const toMap = () => mine() && leaveOnline(this, { key: 'coop', data: coopMapData(net.seat, args.level, args.diff) });
    const next = nextCoopLevel(args.level);
    const peer = this.nameOf(1 - net.seat);
    const K = VIEW.portrait ? 1.6 : 1;
    const cam = this.cameras.main;
    const line = (dy: number, size: number, color: string) =>
      this.add
        .text(cam.width / 2, cam.height / 2 + dy * K, '', { fontFamily: FONT, fontSize: `${size * K}px`, color, stroke: '#1d1a2b', strokeThickness: 8 * K, align: 'center', wordWrap: { width: cam.width - 120 } })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(DEPTH.fx + 50);
    const main = line(90, 34, '#ffe066');
    const sub = line(150, 26, '#fff7dc');
    const rep = line(206, 22, '#bfe9ff').setText(tr('DENUNCIAR / BLOQUEAR (X/D/toque)'));
    /** Com o painel de denúncia aberto, as teclas são dele. */
    const reporting = () => this.scene.isActive('report');
    const report = () => this.ui?.openReport();
    let stage: 'wait' | 'menu' | 'asked' = 'wait';
    main.setText(trf('esperando {0}…', peer));
    const draw = () => {
      if (!main.active) return;
      const alone = match.peerLeft;
      const bad = match.mismatch;
      if (stage === 'asked' && !alone && !bad) {
        main.setText(trf('esperando {0}…', peer));
        sub.setText(tr('MAPA (B/Esc)'));
        return;
      }
      // A letra antes do texto: o encaixe mede o texto na letra que vai ficar.
      main.setColor(bad || alone ? '#ffb3a8' : '#ffe066').setFontSize(`${(bad ? 24 : 34) * K}px`);
      main.setText(bad ? tr(LEVEL_MISMATCH) : alone ? trf('{0} saiu da partida coop', peer) : tr('PRÓXIMA FASE ▶ (A/Enter/toque)'));
      // MP R3 V6: o amigo já pediu a próxima fase.
      const wants = stage === 'menu' && !alone && !bad && match.peerWantsRematch;
      sub.setText(wants ? `${trf('{0} quer a próxima!', peer)}   ·   ${tr('MAPA (B/Esc)')}` : tr('MAPA (B/Esc)'));
    };
    const goNext = () => {
      if (stage !== 'menu' || reporting() || !mine() || match.peerLeft || match.mismatch || !next) return;
      stage = 'asked';
      match.rematch(next);
      draw();
    };
    const goMap = () => stage !== 'wait' && !reporting() && toMap();
    const decide = () => {
      if (stage !== 'wait' || !mine()) return;
      window.clearTimeout(timer);
      // Depois do chefe sai sozinho: espera fechar a denúncia.
      if (!next && reporting()) return void window.setTimeout(decide, 300);
      // Depois do chefe não há próxima fase: os dois vão ao mapa (o final vem com justDone: 'coop_boss').
      if (!next) return void toMap();
      stage = 'menu';
      draw();
    };
    match.done(net.lock.frame);
    const timer = window.setTimeout(decide, 15000);
    const offs = [match.onPeerDone(decide)];
    // O amigo já tinha saído (a fase terminou aqui com os comandos que já tinham chegado).
    if (match.peerLeft) decide();
    offs.push(match.onMismatch(() => mine() && draw()));
    // MP R3 V6: redesenha quando o amigo pede a próxima.
    offs.push(match.onPeerRematch(() => mine() && draw()));
    // O amigo saiu: ninguém mais a esperar (só sobra o MAPA).
    this.coopEndRefresh = () => (stage === 'wait' ? decide() : draw());
    main.setInteractive({ useHandCursor: true }).on('pointerdown', goNext);
    sub.setInteractive({ useHandCursor: true }).on('pointerdown', goMap);
    rep.setInteractive({ useHandCursor: true }).on('pointerdown', report);
    this.events.on('coop-next', goNext);
    this.events.on('coop-map', goMap);
    const kb = this.input.keyboard;
    kb?.on('keydown-ENTER', goNext);
    kb?.on('keydown-ESC', goMap);
    kb?.on('keydown-D', report);
    const pad = (_p: unknown, b: { index: number }) => (b.index === 0 ? goNext() : b.index === 1 ? goMap() : b.index === 2 ? report() : undefined);
    this.input.gamepad?.on('down', pad);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.clearTimeout(timer);
      offs.forEach((off) => off());
      this.coopEndRefresh = undefined;
      this.events.off('coop-next', goNext);
      this.events.off('coop-map', goMap);
      kb?.off('keydown-ENTER', goNext);
      kb?.off('keydown-ESC', goMap);
      kb?.off('keydown-D', report);
      this.input.gamepad?.off('down', pad);
    });
  }

  /** Alvo dos inimigos: o jogador (história) ou o vivo mais perto (coop). */
  private foeTarget(f: Fighter): () => Fighter {
    return this.mode === 'coop' ? () => this.nearestPlayer(f) ?? this.players[0] : () => this.players[0];
  }

  /** Para onde a câmera quer olhar, presa ao cenário atual. */
  private cameraTarget(screen = this.screen): number {
    const a = screen * W;
    if (!this.portraitView) return a + W / 2;
    let x: number;
    const lead = this.players[this.leader];
    const alive = this.players.filter((p) => p.alive);
    if (this.mode === 'story') x = this.players[0].x;
    else if (this.mode === 'coop') x = this.coop?.cameraX() ?? a + W / 2;
    else if (lead && lead.alive) x = lead.x + (lead.team === 0 ? 1 : -1) * 120;
    else x = alive.length ? alive.reduce((s, p) => s + p.x, 0) / alive.length : a + W / 2;
    return Phaser.Math.Clamp(x, a + this.halfView, a + W - this.halfView);
  }

  /** Chamado quando o celular gira: reposiciona a câmera e recria a interface. */
  relayout(): void {
    // (o getter `ui` não serve: com as configurações por cima, a interface está pausada.)
    const ui = this.scene.get('ui') as UIScene;
    const keep = ui.sys.isActive() || ui.sys.isPaused() ? ui.turnKeep() : undefined;
    if (!this.transitioning) this.camX = this.cameraTarget();
    this.setupCamera();
    this.scene.stop('ui');
    this.scene.launch('ui', { game: this, keep });
    this.level.redrawSigns();
    this.flashRedraw?.();
    // Com o jogo parado ninguém mais corta o cenário: refaz o corte assim que a câmera nova valer.
    this.events.once(Phaser.Scenes.Events.RENDER, () => {
      for (let i = 0; i < 6; i++) this.recull();
    });
  }

  /** Quem aqui é o Ossian da pessoa deste aparelho (-1 no coop: lá são Pico e Bolota). */
  get skinSeat(): number {
    return this.mode === 'coop' ? -1 : (this.net?.seat ?? 0);
  }

  private addPlayer(f: Fighter, device: DeviceId): void {
    f.sprite.setCollideWorldBounds(true);
    f.onProjectile = (s) => this.spawnProjectile(s);
    // SEN5-11: pulo duplo = duas nuvens pequenas (o pisão faz quatro, a corrida uma rala).
    f.onDoubleJump = (ff) => {
      for (const s of [-10, 10]) this.fx('dust', ff.x + s, ff.feet - 4, 0.75, ff.color);
    };
    if (this.goalSt && this.players.length === 0) f.onJump = () => this.makerEvent('jump');
    f.onStep = (ff, kind, power) => this.stepFx(ff, kind, power);
    f.onHurt = (ff) => this.hurtFx(ff);
    f.onSwing = (ff) => this.swingWind(ff);
    this.setupSwim(f);
    this.physics.add.collider(f.sprite, this.level.ground);
    const i = this.players.length;
    if (i === this.skinSeat) {
      // Roupa de Caça-Falhas: só desenho (ossianskin.ts). Transformado, um vaga-lume o acompanha.
      dress(f.sprite);
      firefly(this, () => (f.sprite.active ? f.sprite : undefined), ['villager_']);
    }
    this.players.push(f);
    if (device === 'cpu')
      this.controllers.push(
        new CpuController({
          level: this.level,
          self: () => this.players[i],
          foe: () => this.players[1 - i],
          goal: i === 0 ? 1 : -1,
          itemNear: () => this.items.some((it) => it.active && Math.abs(it.sprite.x - f.x) < 40 && Math.abs(f.feet - it.floor) < 30),
          dt: () => this.stepDelta / 1000,
          // MP R3 V8: sorteio com semente (mesma semente, mesma partida), a vez e o nível escolhido no Loadout.
          rand,
          leader: () => this.leader,
          shots: () => this.projectiles.filter((p) => p.owner.team !== f.team).map((p) => ({ x: p.sprite.x, y: p.sprite.y, vx: p.vx })),
          skill: cpuSkill(),
        }),
      );
    else this.controllers.push(new PlayerController(this, device, () => this.ui?.pads[i]));
  }

  private get fighters(): Fighter[] {
    return [...this.players, ...this.enemies.map((e) => e.f)];
  }

  /** Modo história: segue para a próxima fase com os mesmos controles. */
  get hasNextLevel(): boolean {
    return this.mode === 'story';
  }

  /** História: volta ao mapa (a próxima fase já foi liberada na vitória). */
  nextLevel(): void {
    if (this.endless && this.endlessNext) return this.endlessPlay(this.endlessNext);
    if (this.worldRun && this.worldNext) return this.endlessPlay(this.worldNext);
    if (this.makerUid) return this.leaveMaker();
    // A última fase do Santuário (ilha central) leva ao epílogo.
    if (LEVELS[this.levelIndex].id === CENTER.levels[CENTER.levels.length - 1]) this.scene.start('vn', { devices: this.devices, epilogue: true });
    else if (LEVELS[this.levelIndex].trial) this.scene.start('village', { devices: this.devices });
    else this.scene.start('map', { devices: this.devices, justCompleted: this.levelIndex });
  }

  /** Série em andamento (a rodada acabou, mas ninguém levou ainda). */
  get midSeries(): boolean {
    return !!this.series && this.ended && champion(this.series) < 0;
  }

  /** Próxima rodada da série: mesma fase e poderes, placar mantido. */
  nextRound(): void {
    this.scene.restart({ mode: this.mode, devices: this.devices, level: this.levelIndex, loadouts: this.loadouts, series: this.series });
  }

  private seriesStat(pi: number, key: StatKey): void {
    if (this.series && !this.ended && pi >= 0) addSeriesStat(this.series, pi, key);
  }

  restartMatch(): void {
    // Coop online (a dupla caiu): recomeça a fase nos dois aparelhos com a MESMA sessão. A regra pede no
    // mesmo quadro nos dois; `hold` para o passo fixo aqui, e a cena nova volta a simular do quadro seguinte.
    const net = this.coop && this.net ? this.net : undefined;
    net?.hold();
    const online = net ? { net, names: this.names, netLocal: this.netLocal } : {};
    // Na luta final, recomeça no mundo em que estava (não volta ao primeiro).
    this.scene.restart({ mode: this.mode, devices: this.devices, level: this.levelIndex, loadouts: this.loadouts, finalePhase: this.finalePhase, ...(this.coopArgs ? { coop: this.coopArgs } : {}), ...online });
  }

  update(time: number, delta: number): void {
    this.stepDelta = delta;
    this.culler?.update();
    if (this.replaying) return;
    if (this.ended) {
      this.updateVictory(delta);
      return;
    }
    // Start do controle: pausa.
    const anyStart = (this.input.gamepad?.gamepads ?? []).some((p) => p && p.connected && p.buttons[9]?.pressed);
    if (anyStart && !this.prevStart) this.ui?.openPause();
    this.prevStart = anyStart;
    // Música por situação: conversa = só piano e harpa; chefe lutando ou fuga = rasgueado cheio e mais rápido.
    setMusicIntensity(this.cutscene ? 'calm' : this.bossFighting() || this.escape ? 'tense' : 'normal');
    if (this.cutscene) {
      // Tudo parado; só o cenário respira. Atacar/pular (ou tocar) passa a fala.
      const it = this.controllers[0].read();
      const skip = it.attack || it.jump || it.pick;
      if (skip && !this.prevSkip) this.skipLine?.();
      this.prevSkip = skip;
      this.level.update(time, delta);
      this.boss?.syncVisual(time);
      this.applyCamera();
      return;
    }
    if (this.hitStopTick(delta)) return;
    const dt = delta / 1000;
    if (this.mode === 'story') this.trialTick(delta);
    if (this.goalSt) {
      goalTick(this.goalSt, this.runMs);
      if (this.makerCheckFail()) return;
    }
    if (this.trailOn) {
      const p0 = this.players[0];
      if (p0?.alive) trailSample(p0.x, p0.feet, time);
    }

    this.players.forEach((p, i) => {
      if (this.coop) {
        // Coop: lido SEMPRE (o caído guia o balão); o golpe de quem reanima o parceiro não "vaza".
        const raw = this.controllers[i].read();
        this.coop.noteInput(i, raw);
        p.intent = !p.alive || this.coop.held(i) ? emptyIntent() : this.coop.suppress(i) ? { ...raw, attack: false } : raw;
      } else p.intent = p.alive ? this.withStopEdges(i, this.controllers[i].read()) : emptyIntent();
      if (i === 0) this.napCheck(p, this.time.now);
      // Corrida e tiro: ATACAR dispara ossos em vez do golpe corpo a corpo.
      if (i === 0 && this.mode === 'story' && LEVELS[this.levelIndex].gun) {
        p.noteAttack(p.intent.attack);
        p.intent = { ...p.intent, attack: false };
      }
      // Preso na teia da Aranha-Rainha: não anda nem pula (dá para atacar e defender).
      if (i === 0 && time < this.rootedUntil) p.intent = { ...p.intent, move: 0, jump: false, jumpHeld: false, sprint: false };
      p.faceTarget = this.nearestFoe(p)?.x ?? null;
    });
    for (const e of this.enemies) {
      // Nos 2 primeiros segundos da fase os inimigos ainda não agem (dá tempo de se situar).
      const awake = this.mode === 'versus' || this.time.now - this.startTime > 2000;
      const active = awake && e.f.alive && !this.transitioning && this.level.screenOf(e.f.x) === this.screen;
      const hanging = this.hangers.some((h) => h.f === e.f && h.state !== 'free');
      e.f.intent = active && !hanging ? e.ai.read() : emptyIntent();
    }
    // Escadas: perto de uma, o ▲ do toque aparece e "para cima" sobe em vez de pular.
    const climb = this.puzzle?.climb ?? this.secrets?.climb;
    if (climb && this.players[0]) {
      const p0 = this.players[0];
      const lad = this.puzzle ? this.puzzle.ladderFor(p0) : climb.ladderFor(p0);
      this.ui?.pads[0]?.showClimb(!!lad || climb.isClimbing);
      if (p0.intent.climb && (lad?.dir === 'up' || climb.isClimbing)) p0.intent = { ...p0.intent, jump: false, jumpHeld: false };
    }
    // Coop: a escada do parceiro (cada um sobe a sua).
    if (this.coop && this.puzzle) {
      const pz = this.puzzle;
      this.players.forEach((p, i) => {
        if (i === 0) return;
        const lad = pz.ladderFor(p);
        const on = pz.climbingOf(p);
        this.ui?.pads[i]?.showClimb(!!lad || on);
        if (p.intent.climb && (lad?.dir === 'up' || on)) p.intent = { ...p.intent, jump: false, jumpHeld: false };
      });
    }
    if (this.mode === 'story') this.updateHouses(time);
    this.updateHangers();
    this.updateWebTraps();
    this.updateRoot(time);

    this.fighters.forEach((f) => f.update(delta));
    this.updateAccessories();
    this.updateCombos();
    this.level.update(time, delta);

    if (this.mode === 'story') this.updateStoryScreens();
    else if (this.coop) this.coop.updateScreens();
    else this.updateVersusScreens();
    if (!this.transitioning) this.camX += (this.cameraTarget() - this.camX) * 0.12;
    this.applyCamera();
    // Coop: a regra da dupla (passe, balão, degrau, câmera) em passo fixo.
    this.coop?.tick(delta);

    this.updateSpiderSense();
    if (this.waterMaskG) this.waterMaskG.y = -Math.round(this.level.tide);
    this.updateAssists();
    for (const f of this.fighters) {
      if (!f.alive || f.zipping) continue;
      if (f.waterY !== undefined) f.waterY = this.level.waterY;
      if (f.freeSwim) continue; // debaixo d'água: nada livre
      if (f.def.swim && f.waterY !== undefined) continue; // o lagarto nada
      if (baseOf(f.def) === 'shark' && this.level.hasWater && !this.level.isLava) {
        // O tubarão nunca se afoga: ao cair (descendo) na água, afunda e é lançado para cima.
        if (f.feet > this.level.waterY + 4 && f.body.velocity.y >= 0) this.sharkLeap(f);
        continue;
      }
      const fell = this.level.hasWater ? f.feet > this.level.deathY : f.feet > SKY_FALL_Y;
      if (fell && this.netCatch(f)) continue;
      if (this.level.hasWater && f.feet > this.level.deathY) this.killFighter(f, null, 'water');
      else if (!this.level.hasWater && f.feet > SKY_FALL_Y) this.killFighter(f, null, 'fall');
    }

    this.resolveMelee();
    this.updateProjectiles(dt);
    this.updateItems(time);
    if (this.coop) this.coop.updateBeats();
    else {
      this.updateReserve(time);
      this.updateBeats(time);
    }
    if (this.mode === 'versus' && !this.ended) this.updateChaos(time);
    this.haunt?.update(time);
    this.updateBossArena(time, dt);
    this.coop?.updateBoss();
    this.coop?.updateBossFx();
    this.escape?.update(time, dt);
    this.puzzle?.update(time, dt);
    if (!this.ended) this.areaTriggers?.update();
    if (this.chests.length) this.updateChests();
    this.secrets?.update(time, dt);
    this.sea?.update(time, dt);
    this.field?.update(time, dt);
    this.mausoleum?.update(time, dt);
    this.updateGun(time);
    this.updateWinds(dt);
    if (this.shmup) {
      this.shmup.update(time, dt);
      this.camX = this.shmup.camX;
      const n = this.level.screenOf(this.camX);
      if (n !== this.screen) {
        this.screen = n;
        this.ui?.hud?.setScreen(n, 0xfff7dc);
      }
      this.applyCamera();
    }
    this.updateLockWall();
    this.updateCheckpoint();
    this.checkGoal();
    this.recordReplay(time);
    if (this.ended) return;

    if (this.mode === 'versus') {
      this.ui?.hud?.setGo(this.leader === -1 ? 0 : this.leader === 0 ? 1 : -1, PLAYER_HEX[this.leader] ?? '#fff');
    } else {
      const cleared = !this.enemies.some((e) => e.f.alive && this.level.screenOf(e.f.x) === this.screen);
      this.ui?.hud?.setGo(cleared && !this.shmup && !this.puzzle && !this.mausoleum && this.screen < this.level.screenCount - 1 ? 1 : 0, '#fff7dc');
    }
  }

  // ---------- cenários e transições ----------

  /** Muda a câmera para outro cenário com um deslize. */
  private goScreen(n: number): void {
    if (n === this.screen || n < 0 || n >= this.level.screenCount) return;
    const dir = Math.sign(n - this.screen);
    this.screen = n;
    this.transitioning = true;
    this.ui?.hud?.setScreen(n, this.mode === 'versus' && this.leader >= 0 ? PLAYER_TINT[this.leader] : 0xfff7dc);
    // Em pé, entra pela borda de onde veio.
    const a = n * W;
    const to = this.portraitView ? (dir > 0 ? a + this.halfView : a + W - this.halfView) : a + W / 2;
    this.tweens.add({
      targets: this,
      camX: to,
      duration: SCREEN_TWEEN,
      ease: 'Sine.easeInOut',
      onComplete: () => (this.transitioning = false),
    });

    if (this.mode !== 'versus') {
      // Checkpoint na entrada do novo cenário (história e coop).
      const entry = dir > 0 ? a + 70 : a + W - 70;
      this.checkpointX = this.level.nearestGround(entry, -dir, a + 40, a + W - 40);
      return;
    }
    // Versus: quem não tem a vez reaparece no novo cenário, à frente de quem tem.
    const other = this.players[1 - this.leader];
    if (other && other.alive) {
      other.vanish();
      this.revive(1 - this.leader, () => this.versusSpawnX(1 - this.leader));
    }
  }

  private updateStoryScreens(): void {
    const p = this.players[0];
    if (!p.alive || this.transitioning) return;
    // Área travada: a barreira de fogo segura o jogador até derrotar todos os inimigos dela.
    if (this.lockedScreen === this.screen) {
      const edge = (this.screen + 1) * W - 30;
      if (p.x > edge) p.body.reset(edge, p.sprite.y);
    }
    // Arena do chefe: não dá para voltar.
    if (this.bossStarted && p.x < this.screen * W + 50) p.body.reset(this.screen * W + 50, p.sprite.y);
    if (p.x > (this.screen + 1) * W) this.goScreen(this.screen + 1);
    else if (p.x < this.screen * W) this.goScreen(this.screen - 1);
  }

  private updateVersusScreens(): void {
    const a = this.screen * W;
    const b = a + W;
    this.players.forEach((p, i) => {
      if (!p.alive) return;
      const isLeader = i === this.leader;
      const dir = p.team === 0 ? 1 : -1;
      // Quem tem a vez sai pela borda da frente e leva a câmera junto.
      if (isLeader && !this.transitioning) {
        if (dir > 0 && p.x > b + 10 && this.screen < this.level.screenCount - 1) return this.goScreen(this.screen + 1);
        if (dir < 0 && p.x < a - 10 && this.screen > 0) return this.goScreen(this.screen - 1);
      }
      if (this.transitioning) return;
      // Presos à parte visível (em pé a câmera mostra só um pedaço do cenário).
      const va = Math.max(a, this.camX - this.halfView);
      const vb = Math.min(b, this.camX + this.halfView);
      const min = isLeader && dir < 0 ? -Infinity : va + 22;
      const max = isLeader && dir > 0 ? Infinity : vb - 22;
      if (p.x < min || p.x > max) p.body.reset(Phaser.Math.Clamp(p.x, min, max), p.sprite.y);
    });
  }

  /** Versus: ponto de renascer à frente de quem tem a vez, dentro do cenário atual. */
  private versusSpawnX(pi: number): number {
    const a = this.screen * W;
    const b = a + W;
    const lead = this.players[1 - pi];
    const dir = lead.team === 0 ? 1 : -1;
    const base = lead.alive ? lead.x : a + W / 2;
    let x = base + dir * 460;
    x = Phaser.Math.Clamp(x, a + 90, b - 90);
    return this.level.nearestGround(x, -dir, a + 60, b - 60);
  }

  private updateCheckpoint(): void {
    if (this.mode === 'versus') return;
    if (this.coop) {
      // Coop: o marco segue quem está MAIS ATRÁS (vivo e no chão), nunca deixa o atrasado sem chão.
      const cx = this.coop.checkpointCandidate();
      if (cx === undefined || this.transitioning) return;
      // (o candidato já vem só de chão firme e seco: coopscene.firmAt)
      if (cx > this.checkpointX + 320 && this.level.screenOf(cx) === this.screen && this.coop.firmAt(cx)) this.checkpointX = cx;
      return;
    }
    const p = this.players[0];
    if (!p.alive || !p.onGround || this.transitioning) return;
    // Avança o checkpoint conforme o jogador progride dentro do cenário.
    // Maré: o checkpoint só avança para chão que fica seco mesmo com a maré cheia.
    const tide = LEVELS[this.levelIndex].sea?.tide;
    const gy = this.level.groundY(p.x);
    if (tide && (gy === null || gy >= DEATH_Y - tide.high - 12)) return;
    if (p.x > this.checkpointX + 320 && this.level.screenOf(p.x) === this.screen && this.level.isGround(p.x)) {
      this.checkpointX = p.x;
    }
  }

  // ---------- combate ----------

  private nearestFoe(f: Fighter): Fighter | undefined {
    let best: Fighter | undefined;
    let bestD = FACE_RANGE;
    for (const o of this.fighters) {
      if (o === f || o.team === f.team || !o.alive) continue;
      const d = Math.abs(o.x - f.x);
      if (d < bestD && Math.abs(o.feet - f.feet) < 120) {
        bestD = d;
        best = o;
      }
    }
    return best;
  }

  private resolveMelee(): void {
    const all = this.fighters;
    for (const a of all) {
      if (!a.alive) continue;
      const hb = a.activeHitBox();
      if (!hb) continue;
      for (const b of all) {
        if (!b.alive || b.team === a.team || a.attackHits.has(b)) continue;
        // Contra-golpe: apertou ATAQUE no instante certo → a defesa de quem atacou quebra.
        // Vale mesmo se o golpe ia passar raspando.
        const near = { ...hb, x1: hb.x1 - 60, x2: hb.x2 + 60 };
        const parry = !b.invulnerable && overlap(near, bodyBox(b)) && b.parries(a.x);
        if (!parry && !overlap(hb, bodyBox(b))) continue;
        a.attackHits.add(b);
        if (b.invulnerable) continue;
        const dir = Math.sign(b.x - a.x) || a.facing;
        if (parry && a.isPlayer && a['attackPressAt'] === b['attackPressAt']) {
          // Os dois apertaram no mesmo quadro: choque. Sem isto o segundo jogador aparava sempre (a ordem da lista decidia).
          b.attackHits.add(a);
          a.knockback(-dir, 360);
          b.knockback(dir, 360);
          this.sparks((a.x + b.x) / 2, b.feet - 34);
          this.hitStop(HIT_STOP.guard, a, b);
          continue;
        }
        if (parry) {
          this.parryFx(b, a.x, HIT_STOP.parry);
          this.guardBreak(a, -dir, b);
          this.hitStop(HIT_STOP.parry, a, b, true);
          continue;
        }
        if (b.blocksFrom(a.x, hb.low)) {
          if (Math.abs(a.x - b.x) <= guardBreakRange(a.isPlayer, a.def.melee?.reach)) {
            // À queima-roupa: o golpe quebra a defesa e deixa o outro tonto.
            this.guardBreak(b, dir, a);
            this.hitStop(HIT_STOP.break, a, b, true);
            continue;
          }
          a.knockback(-dir, 360);
          b.knockback(dir, 180);
          this.sparks((a.x + b.x) / 2, b.feet - 34);
          this.hitStop(HIT_STOP.guard, a, b);
          continue;
        }
        this.hitStop(HIT_STOP.hit, a, b);
        this.killFighter(b, a, 'hit');
      }
      for (const p of this.projectiles) {
        if (p.bounced || p.owner.team === a.team) continue;
        if (overlap(hb, projBox(p))) this.deflect(p);
      }
    }
  }

  /** SEN5-03: quanto falta da pausa do acerto (ms) e quando outra pode começar. */
  private stopMs = 0;
  private stopNextAt = 0;
  /** Toques dados durante a pausa: valem no primeiro quadro depois dela. */
  private stopEdges: Array<Pick<Intent, 'jump' | 'attack' | 'pick' | 'reserve'>> = [];

  /**
   * SEN5-03: pausa curta no acerto, na defesa e no contra (só com jogador no meio). Na história e no
   * Versus local param a física e os lutadores. No coop e no online é só visual (a animação dos dois
   * segura): a regra segue igual nos dois aparelhos, cada um com a sua opção de movimento. Golpes em
   * sequência não somam: entre uma pausa e outra passam pelo menos STOP_GAP_MS (menos contra e quebra).
   */
  private hitStop(ms: number, a: Fighter, b: Fighter, strong = false): void {
    const now = this.time.now;
    if (!settings().motionFx || !(a.isPlayer || b.isPlayer)) return;
    if (this.stopMs > 1 || (!strong && now < this.stopNextAt)) return;
    this.stopNextAt = now + ms + STOP_GAP_MS;
    b.deathHold = ms;
    if (this.net || this.coop) {
      a.holdAnim(ms);
      b.holdAnim(ms);
      return;
    }
    this.stopMs = ms;
    // A física dorme pelo mesmo tempo sem ser pausada (pausa de conversa e de menu não se misturam).
    (this.physics.world as unknown as { _elapsed: number })._elapsed -= ms;
    for (const f of this.fighters) f.holdAnim(ms);
  }

  /** Um quadro da pausa: true = nada anda agora (os toques ficam guardados). */
  private hitStopTick(delta: number): boolean {
    if (this.stopMs <= 1) return false;
    this.stopMs -= delta;
    this.players.forEach((_, i) => {
      const it = this.controllers[i]?.read();
      const e = this.stopEdges[i];
      if (it) this.stopEdges[i] = { jump: it.jump || !!e?.jump, attack: it.attack || !!e?.attack, pick: it.pick || !!e?.pick, reserve: it.reserve || e?.reserve };
    });
    this.applyCamera();
    return true;
  }

  private withStopEdges(i: number, it: Intent): Intent {
    const e = this.stopEdges[i];
    if (!e) return it;
    delete this.stopEdges[i];
    return { ...it, jump: it.jump || e.jump, attack: it.attack || e.attack, pick: it.pick || e.pick, reserve: it.reserve || e.reserve };
  }

  /** Brilho do contra-golpe: meia-lua dourada piscando e "CONTRA!". */
  private parryFx(f: Fighter, fromX: number, stop = 0): void {
    this.seriesStat(this.players.indexOf(f), 'counters');
    if (this.mode === 'story' && f === this.players[0]) this.stat('parries');
    const dir = Math.sign(fromX - f.x) || f.facing;
    const arc = this.add
      .image(f.x + dir * (f.def.head * 0.3 + 6), f.feet - f.def.head * 0.5, 'guard_arc')
      .setTint(0xffe066)
      .setFlipX(dir < 0)
      .setScale((f.def.head + 34) / 116)
      .setDepth(DEPTH.fx);
    this.tweens.add({ targets: arc, scale: arc.scale * 1.5, alpha: 0, duration: 320, ease: 'Quad.easeOut', onComplete: () => arc.destroy() });
    this.sparks(f.x + dir * 30, f.feet - f.def.head * 0.5);
    sfx('select');
    this.popText(f.x, f.feet - f.labelHeight - 40, 'CONTRA!', '#ffe066');
    buzz([20, 30, 40]);
    // Um instante de câmera lenta para o momento ficar claro.
    this.physics.world.timeScale = 2.5;
    // (com a pausa do acerto antes, ela começa depois da pausa.)
    this.time.delayedCall(90 + (settings().motionFx && !this.net && !this.coop ? stop : 0), () => (this.physics.world.timeScale = 1));
  }

  /** Quebra a defesa de `b`. `by` é quem quebrou (define o tempo de tontura). */
  private guardBreak(b: Fighter, dir: number, by?: Fighter): void {
    b.stun(guardStunMs(by ? by.isPlayer : true, b.isPlayer));
    b.knockback(dir, 260);
    this.cameras.main.shake(140, 0.008);
    if (!b.def.guard) {
      // Bolha de energia estourando.
      const pop = this.add.image(b.x + b.facing * (b.def.head * 0.3 + 6), b.feet - b.def.head * 0.5, 'guard_arc').setFlipX(b.facing < 0).setTint(b.color ?? 0x9fe3ff).setDepth(DEPTH.fx);
      pop.setScale((b.def.head + 34) / 116);
      this.tweens.add({ targets: pop, scale: pop.scale * 1.6, alpha: 0, duration: 380, ease: 'Quad.easeOut', onComplete: () => pop.destroy() });
    }
    // Pedaços do escudo (ou da bolha) voando.
    for (let i = 0; i < 5; i++) {
      const piece = this.add.image(b.x + dir * 14, b.feet - 30, b.def.guard ? 'shield' : 'spark').setScale(0.45).setDepth(DEPTH.fx);
      if (!b.def.guard) piece.setTint(b.color ?? 0x9fe3ff);
      this.tweens.add({
        targets: piece,
        x: piece.x + dir * Phaser.Math.Between(30, 90),
        y: piece.y - Phaser.Math.Between(20, 70),
        angle: Phaser.Math.Between(-300, 300),
        alpha: 0,
        duration: 600,
        ease: 'Quad.easeOut',
        onComplete: () => piece.destroy(),
      });
    }
    this.sparks(b.x, b.feet - 34);
    this.popText(b.x, b.feet - 120, 'QUEBROU!', '#ffe066');
  }

  /** Cochilo: parada 20 s, a caveira cochila soltando "Z"s; qualquer comando acorda com um susto. */
  private idleSince = 0;
  private napping?: Phaser.Time.TimerEvent;

  private napCheck(p: Fighter, time: number): void {
    const it = p.intent;
    const busy = it.move !== 0 || it.jump || it.attack || it.guard || it.crouch || it.pick || it.sprint || !p.alive || this.mode !== 'story' || !p.onGround || p.def.id !== 'skull';
    if (busy) {
      if (this.napping && p.alive) {
        // Acordou assustada: "!" e um pulinho.
        this.napping.remove();
        this.napping = undefined;
        this.popText(p.x, p.feet - p.def.head - 40, '!', '#ffe066');
        sfx('clack', 1.2);
        p.squash(0.8, 1.25, 260);
      }
      this.idleSince = time;
      return;
    }
    if (this.idleSince < 0) this.idleSince = time;
    if (this.napping || time - this.idleSince < 20000) return;
    this.napping = this.time.addEvent({
      delay: 900,
      loop: true,
      callback: () => {
        if (!p.alive) return;
        const z = this.add.text(p.x + p.facing * 10, p.feet - p.def.head - 10, 'z', { fontFamily: FONT, fontSize: '22px', color: '#ffffff', stroke: '#10223a', strokeThickness: 5 }).setOrigin(0.5).setDepth(DEPTH.fx);
        noTr(z);
        this.tweens.add({ targets: z, x: z.x + 40, y: z.y - 70, scale: 1.8, alpha: 0, duration: 1600, ease: 'Sine.easeOut', onComplete: () => z.destroy() });
        // Respira devagar enquanto dorme.
        p.squash(1.04, 0.95, 850);
      },
    });
  }

  private comboN = 0;
  private comboAt = -9999;

  /** Golpes seguidos (até 1,2 s entre eles) sobem o tom do acerto, como uma escala musical. */
  private comboPitch(killer: Fighter | null): number {
    if (!killer || !this.players.includes(killer)) return 1;
    const now = this.time.now;
    this.comboN = now - this.comboAt < 1200 ? this.comboN + 1 : 0;
    this.comboAt = now;
    buzz(15);
    // Escala maior: dó, ré, mi, fá, sol, lá, si, dó.
    const steps = [0, 2, 4, 5, 7, 9, 11, 12];
    return Math.pow(2, steps[Math.min(this.comboN, steps.length - 1)] / 12);
  }

  /** Passos, derrapadas e pousos: poeira; faíscas em lava; respingos no brejo. */
  private stepFx(f: Fighter, kind: 'step' | 'skid' | 'land', power: number): void {
    const def = LEVELS[this.levelIndex];
    const scale = kind === 'step' ? 0.35 + power * 0.25 : kind === 'skid' ? 0.9 : 0.7 + power * 1.1;
    const x = kind === 'skid' ? f.x + f.facing * 14 : f.x - (kind === 'step' ? f.facing * 12 : 0);
    const tint = def.swamp ? 0x9fd8ff : undefined;
    // Passo e derrapada: nuvenzinha; pouso: nuvem grande. Com poucas partículas, o passo não levanta poeira.
    const key = kind === 'land' ? 'fx_dust2' : 'fx_dust1';
    const d = kind === 'step' && gfx().particles === 0 ? undefined : playFx(this, key, x, f.feet - 10 * scale, kind === 'land' ? scale : scale * 1.5, DEPTH.fighters - 1);
    if (d) {
      d.setAlpha(kind === 'step' ? 0.75 : 1);
      if (tint !== undefined) d.setTint(tint);
      if (kind === 'skid') d.setFlipX(f.facing < 0);
    }
    if (kind === 'land' && power > 0.4) {
      // Queda grande: mais uma nuvem para cada lado.
      for (const s of [-1, 1]) playFx(this, 'fx_dust1', f.x + s * 26, f.feet - 10, 1.1, DEPTH.fighters - 1)?.setFlipX(s < 0);
    }
    // No vulcão e no céu de brasa, o pouso solta uma chaminha.
    if (kind === 'land' && (def.ember || this.level.isLava)) playFx(this, 'fx_fire1', x, f.feet + 2, 0.8 + power * 0.6, DEPTH.fighters - 1);
    if (def.ember || this.level.isLava) {
      const n = kind === 'step' ? 2 : 6;
      // Um emissor só, reaproveitado (antes cada passo criava um e eles se acumulavam na cena).
      if (!this.sparkFx?.scene)
        this.sparkFx = this.add
          .particles(0, 0, 'spark', { speed: { min: 40, max: 140 }, angle: { min: 200, max: 340 }, lifespan: 360, scale: { start: 0.25, end: 0 }, tint: [0xffe066, 0xff7a1a], gravityY: 300, emitting: false })
          .setDepth(DEPTH.fx);
      this.sparkFx.explode(n, x, f.feet - 4);
    }
    if (kind === 'step') sfx('step', 0.9 + Math.random() * 0.3);
  }

  /** Dano na caveira: um ossinho se solta, quica no chão e some (só visual). */
  private hurtFx(f: Fighter): void {
    buzz(40);
    if (f.def.id !== 'skull' || !this.textures.exists('bone')) return;
    const b = this.add.image(f.x, f.feet - f.def.head * 0.6, 'bone', 0).setScale(0.45).setDepth(DEPTH.fighters + 1);
    const dir = Math.random() < 0.5 ? -1 : 1;
    const ground = this.level.landingY(f.x + dir * 70, f.feet - 40, f.feet + 200) ?? f.feet;
    this.tweens.add({ targets: b, x: f.x + dir * 70, duration: 620, ease: 'Linear' });
    this.tweens.add({ targets: b, angle: dir * 540, duration: 620 });
    this.tweens.add({
      targets: b,
      y: { from: b.y, to: b.y - 70 },
      duration: 220,
      ease: 'Quad.easeOut',
      onComplete: () =>
        this.tweens.add({
          targets: b,
          y: ground - 8,
          duration: 260,
          ease: 'Bounce.easeOut',
          onComplete: () => {
            sfx('clack', 1.3);
            this.tweens.add({ targets: b, alpha: 0, delay: 500, duration: 400, onComplete: () => b.destroy() });
          },
        }),
    });
  }

  /**
   * Vento da espadada: fumaça, brasas, folhas e bolhas por perto são empurradas no sentido do
   * golpe, arbustos e árvores balançam para esse lado (e soltam folhas), e riscos de vento passam.
   */
  private swingWind(f: Fighter): void {
    const dir = f.facing;
    const cx = f.x + dir * 50;
    const cy = f.feet - f.def.head * 0.5;
    const R = 260;
    for (const o of this.children.list) {
      if (o instanceof Phaser.GameObjects.Particles.ParticleEmitter) {
        o.forEachAlive((p) => {
          const px = p.x + o.x;
          const py = p.y + o.y;
          const dx = px - cx;
          const dy = py - cy;
          const d = Math.hypot(dx, dy);
          // Só o que está à frente do golpe (ou bem perto) e dentro do alcance.
          if (d > R || (dx * dir < -40 && d > 60)) return;
          const k = 1 - d / R;
          p.velocityX += dir * 420 * k;
          p.velocityY += (dy / (d || 1)) * 160 * k - 60 * k;
        }, this);
        continue;
      }
      if (!(o instanceof Phaser.GameObjects.Sprite || o instanceof Phaser.GameObjects.Image)) continue;
      const key = o.texture.key;
      if (key === 'torch_item_anim') {
        // Chama de tocha: tremula e deita com o vento do golpe.
        if (Math.abs(o.x - cx) < R && !this.tweens.isTweening(o)) this.tweens.add({ targets: o, angle: { from: dir * 28, to: 0 }, duration: 600, ease: 'Elastic.easeOut' });
        continue;
      }
      if (!(key.startsWith('bush') || /^tree\d?$/.test(key) || key === 'res_tree' || key === 'dead_tree')) continue;
      const dx = o.x - cx;
      if (Math.abs(dx) > R || dx * dir < -60 || Math.abs(o.y - f.feet) > 220) continue;
      if (this.tweens.isTweening(o)) continue;
      const k = 1 - Math.abs(dx) / R;
      const tree = key !== 'bush' && !key.startsWith('bush');
      this.tweens.add({ targets: o, angle: { from: dir * (tree ? 4 : 12) * k, to: 0 }, duration: 700, ease: 'Elastic.easeOut' });
      if (this.textures.exists('leaf') && Math.random() < 0.7) {
        // Um emissor por lado do vento, reaproveitado.
        const side = dir < 0 ? 0 : 1;
        let em = this.leafFx[side];
        if (!em?.scene) {
          em = this.add
            .particles(0, 0, 'leaf', { speedX: { min: dir * 120, max: dir * 260 }, speedY: { min: -120, max: -40 }, gravityY: 220, rotate: { min: 0, max: 360 }, lifespan: 900, scale: { start: 0.5, end: 0.3 }, alpha: { start: 1, end: 0 }, emitting: false })
            .setDepth(DEPTH.fx);
          this.leafFx[side] = em;
        }
        em.explode(tree ? 2 : 3, o.x, o.y - (tree ? 90 : 30));
      }
    }
    // Riscos de vento saindo do golpe.
    for (let i = 0; i < (gfx().trails ? 3 : 0); i++) {
      const y = cy - 30 + i * 26 + Phaser.Math.Between(-6, 6);
      const line = this.add.rectangle(cx, y, 40, 3, 0xffffff, 0.5).setDepth(DEPTH.fx);
      this.tweens.add({ targets: line, x: cx + dir * 120, width: 10, alpha: 0, duration: 260, delay: i * 30, ease: 'Quad.easeOut', onComplete: () => line.destroy() });
    }
  }

  /**
   * Segredos: metade das fases comuns da história esconde um pé de feijão (golpeie o chão que
   * brilha) ou uma passagem por dentro de um monte de terreno (entre pelo lado).
   */
  private setupSecret(def: (typeof LEVELS)[number]): void {
    const i = this.levelIndex;
    const plain = !def.shmup && !def.boss && !def.puzzle && !def.chase && !def.field && !def.sea && !def.undersea && !def.dungeon && !def.finale && !def.mausoleum && !def.haunt && !def.bonus;
    if (this.mode !== 'story' || !plain || i % 2 !== 0) return;
    const solidLook = def.theme !== 'sky' && def.theme !== 'haunted';
    const kind = solidLook && (i / 2) % 2 === 1 ? 'hollow' : 'vine';
    const lv = this.level;
    const find = (k: 'vine' | 'hollow') => findSecretSpot({ segments: lv.segments.map(([a, n, h]) => [a, n, h ?? 0]), floats: lv.floats.map(([a, n, h]) => [a, n, h ?? 0]), tiles: def.screens.length * 20, kind: k, seed: i, avoid: lv.busyRanges });
    // Sem lugar para o preferido, tenta o outro.
    const spot = find(kind) ?? (solidLook ? find(kind === 'vine' ? 'hollow' : 'vine') : null);
    if (!spot) return;
    this.secrets = new SecretSystem(
      {
        scene: this,
        level: lv,
        player: () => this.players[0],
        earn: (n, x, y) => this.earn(n, x, y),
        popText: (x, y, text, color) => this.popText(x, y, text, color),
      },
      spot,
    );
  }

  /** Ganha ouro (para o Empório), com um "+N" dourado subindo. */
  private earn(n: number, x: number, y: number, coin = true): void {
    // Na dungeon o ouro fica com a run (só é entregue se o guardião cair).
    const rn = LEVELS[this.levelIndex].dungeon ? getRun() : undefined;
    // Oficina: as moedas contam para a condição de vitória, mas não viram ouro.
    if (this.makerUid) {
      if (coin) this.makerEvent('coin', n);
    } else n = storyGold(n);
    if (rn) rn.gold += n;
    else if (!this.makerUid) addCoins(n);
    // As moedas voam até o contador de ouro (na interface, em coordenadas de tela).
    const cam = this.cameras.main;
    const sx = (x - cam.worldView.x) * cam.zoom + cam.x;
    const sy = (y - cam.worldView.y) * cam.zoom + cam.y;
    // Oficina: abate não vale moeda, então não mostra moeda nenhuma.
    if (this.makerUid && !coin) return;
    if (this.mode === 'story') this.ui?.flyCoins(sx, sy, n, rn ? rn.gold : this.goalSt ? this.goalSt.coins : getCoins());
    const t = this.add.text(x, y, `+${n}`, { fontFamily: FONT, fontSize: '20px', color: '#ffd84a', stroke: '#10223a', strokeThickness: 6 }).setOrigin(0.5).setDepth(DEPTH.fx + 2);
    const c = this.add.image(x - 22, y, 'gold').setScale(0.28).setDepth(DEPTH.fx + 2);
    this.tweens.add({ targets: [t, c], y: y - 34, alpha: 0, duration: 800, ease: 'Quad.easeOut', onComplete: () => (t.destroy(), c.destroy()) });
  }

  // ---------- história dentro da fase ----------

  /** Dispara as falas/lampejos do cenário atual, um de cada vez (nunca por cima de outra fala). */
  private updateBeats(time: number): void {
    if (!this.beatsLeft.length && !this.beatQueue.length) return;
    // Fases que não mudam de cenário (voo, fuga, mausoléu de uma tela só): as falas vêm com o tempo.
    const last = this.level.screenCount - 1;
    const auto = !!LEVELS[this.levelIndex].shmup || last <= 0;
    const elapsed = time - this.beatT0;
    this.beatsLeft = this.beatsLeft.filter((b) => {
      // Fala marcada para um cenário que a fase não tem (fase mais curta, editada) sai no último.
      const at = Math.min(b[0], last);
      // R4-07: no voo, a fase dura ~40 s; as falas vêm a cada 8 s para caberem nela.
      const due = auto ? elapsed > (this.shmup ? 4000 + b[0] * 8000 : 6000 + b[0] * 13000) : this.screen >= at && (at > 0 || elapsed > 2500);
      if (due) this.beatQueue.push(b);
      return !due;
    });
    if (!this.beatQueue.length || time < this.beatBusyUntil || this.cutscene || this.ended || this.quip) return;
    const p = this.players[0];
    if (!p || !p.alive) return;
    // Não fala no meio da entrada do chefe (faixa PERIGO); depois a fila volta a andar.
    if (time < this.bossWarnUntil) return;
    const [, kind, text] = this.beatQueue[0];
    const base = Math.max(2800, text.length * 58);
    // O voo só tem vãos curtos para a lembrança, que cobre a tela: lá ela não estica.
    const ms = this.shmup && (kind === 'f' || kind === 'c') ? base : speechMs(base);
    // Chefe: nenhuma fala disputa a atenção com a hora de atacar.
    if (this.bossStarted && this.boss && !this.boss.calmFor(time, ms)) return;
    if (this.shmup && !this.shmup.quietFor(kind === 'f' || kind === 'c' ? ms : 2400)) return;
    this.beatQueue.shift();
    this.beatBusyUntil = time + ms + 900;
    if (kind === 'f' || kind === 'c') {
      if (kind === 'c') markSeen(`crack-${LEVELS[this.levelIndex].id}`);
      this.memoryFlash(text, ms, kind === 'c');
      return;
    }
    // Ossian só fala com ele inteiro no quadro (não abre balão para alguém fora da tela).
    // No voo (R4-07), a caveira a pé fica escondida: quem fala é o cavaleiro, sempre no quadro.
    const vw = this.cameras.main.worldView;
    const sh = this.shmup;
    if (!sh && kind !== 'x' && (p.x < vw.x + 30 || p.x > vw.right - 30 || p.feet > vw.bottom || p.feet - 90 < vw.y)) {
      // Volta ao fim da fila: uma fala presa não segura as outras para sempre.
      this.beatQueue.push([0, kind, text]);
      this.beatBusyUntil = time + 400;
      return;
    }
    const at = () => {
      if (!sh) return { x: p.x, y: p.feet - p.labelHeight - 56 };
      const r = sh.riderPos();
      return { x: r.x, y: r.y - 90 };
    };
    const b =
      kind === 'x'
        ? new SpeechBubble(this, () => ({ x: this.cameras.main.worldView.right - 24, y: this.cameras.main.worldView.y + (this.bossStarted ? 130 : 0) }), text, trf('{0} (de longe)', tr(SPEAKER_NAME.shaman)), 0x9b6bf0, true)
        : new SpeechBubble(this, at, text, SPEAKER_NAME.skull, PLAYER_TINT[0]);
    this.quip = b;
    this.time.delayedCall(ms, () => {
      b.close();
      if (this.quip === b) this.quip = undefined;
    });
  }

  /** Lampejo de memória: a tela fica sépia por um instante e a caveira lembra de algo da vida de antes. */
  private memoryFlash(text: string, ms: number, crack = false): void {
    const cam = this.cameras.main;
    const p = this.players[0];
    const D = DEPTH.fx + 6;
    jingle('flash');
    duckMusic(ms);
    cam.flash(160, 255, 240, 210);
    const [w0, h0] = [cam.width, cam.height];
    const sepia = this.add.rectangle(w0 / 2, h0 / 2, w0 * 3, h0 * 3, 0xd9b478).setScrollFactor(0).setDepth(D).setBlendMode(Phaser.BlendModes.MULTIPLY).setAlpha(0);
    const dim = this.add.rectangle(w0 / 2, h0 / 2, w0 * 3, h0 * 3, 0x2a1a0c).setScrollFactor(0).setDepth(D).setAlpha(0);
    // Título, texto e trinca: refeitos inteiros quando o aparelho gira. Tudo preso à tela, mas o zoom da
    // câmera (em pé) amplia a partir do meio: as medidas partem do centro e do que se vê.
    let face: Array<Phaser.GameObjects.Text | Phaser.GameObjects.Graphics> = [];
    const draw = () => {
      const [w, h, z] = [cam.width, cam.height, cam.zoom];
      const y = h / 2 - (0.26 * h) / z;
      const label = this.add
        .text(w / 2, y, crack ? '· ALGO NÃO BATE ·' : '· LEMBRANÇA ·', { fontFamily: FONT, fontSize: `${worldPx(20, z, 11.3)}px`, color: crack ? '#e8d8ff' : '#ffe9b8', stroke: '#2a1a0c', strokeThickness: 6 })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(D + 1)
        .setAlpha(0);
      // R4-09: o "Tamanho do texto" chega à lembrança (até 125%, para caber na caixa em pé).
      const body = this.add
        .text(w / 2, y + Math.max(22, label.height / 2 + 6), `"${text}"`, { fontFamily: BODY_FONT, fontSize: `${Math.max(parseFloat(textPx(25, 1.25)), worldPx(25, z))}px`, color: '#fff7dc', stroke: '#2a1a0c', strokeThickness: 7, align: 'center', lineSpacing: 6, wordWrap: { width: Math.min(820, (w / z) * 0.86 - 32) }, backgroundColor: MEMORY_PLATE, padding: { x: 16, y: 8 } })
        .setOrigin(0.5, 0)
        .setScrollFactor(0)
        .setDepth(D + 1)
        .setAlpha(0);
      face = [label, body];
      if (!crack) return;
      // Rachadura: a lembrança trinca, com linhas brancas partindo de um canto.
      const g = this.add.graphics().setScrollFactor(0).setDepth(D + 0.5).setAlpha(0);
      const ox = w / 2 + (0.32 * w) / z;
      const oy = h / 2 - (0.38 * h) / z;
      for (let k = 0; k < 6; k++) {
        let x = ox;
        let yy = oy;
        const ang = Math.PI * (0.45 + k * 0.17);
        g.lineStyle(k % 2 ? 2 : 3, 0xffffff, 0.85).beginPath().moveTo(x, yy);
        for (let seg = 0; seg < 5; seg++) {
          const len = Phaser.Math.Between(50, 110);
          const a = ang + Phaser.Math.FloatBetween(-0.35, 0.35);
          x += Math.cos(a) * len;
          yy += Math.sin(a) * len;
          g.lineTo(x, yy);
        }
        g.strokePath();
      }
      face.push(g);
    };
    draw();
    // Por um instante, quem está ali é o aldeão que ela foi (um vulto por cima da caveira).
    const ghost =
      this.textures.exists('villager_idle') && p.def.id !== 'villager'
        ? this.add.sprite(p.x, p.feet, 'villager_idle').setOrigin(0.5, CHARS.villager.feetY / CHARS.villager.frame).play('villager_idle').setTint(0xffe2b0).setAlpha(0).setDepth(DEPTH.fighters + 2)
        : undefined;
    const follow = () => ghost?.setPosition(p.x, p.feet).setFlipX(p.facing < 0);
    this.events.on('update', follow);
    if (crack) this.time.delayedCall(200, () => this.cameras.main.shake(180, 0.006));
    this.tweens.add({ targets: sepia, alpha: 0.85, duration: 260 });
    // Véu escuro forte enquanto o texto está na tela: a lembrança se lê sobre qualquer cenário.
    this.tweens.add({ targets: dim, alpha: MEMORY_VEIL, duration: 260 });
    this.tweens.add({ targets: face.slice(0, 2), alpha: 1, duration: 320, delay: 120 });
    if (face[2]) this.tweens.add({ targets: face[2], alpha: 1, duration: 120, delay: 200 });
    if (ghost) this.tweens.add({ targets: ghost, alpha: 0.6, duration: 300, yoyo: true, hold: Math.max(400, ms - 900) });
    const wipe = () => {
      this.tweens.killTweensOf(face);
      face.forEach((o) => o.active && o.destroy());
    };
    // Girou: mesma lembrança e mesmo relógio (o de baixo), no tamanho novo.
    const redraw = () => {
      wipe();
      for (const r of [sepia, dim]) r.setPosition(cam.width / 2, cam.height / 2).setSize(cam.width * 3, cam.height * 3).setOrigin(0.5);
      draw();
      face.forEach((o) => o.setAlpha(1));
    };
    this.flashRedraw = redraw;
    const end = () => {
      if (this.flashRedraw === redraw) this.flashRedraw = undefined;
      this.events.off('update', follow);
      this.events.off('shutdown', end);
      ghost?.destroy();
      wipe();
      for (const r of [sepia, dim]) if (r.active) r.destroy();
    };
    this.events.once('shutdown', end);
    this.time.delayedCall(ms, () => {
      if (this.flashRedraw === redraw) this.flashRedraw = undefined;
      this.tweens.add({ targets: [sepia, dim, ...face], alpha: 0, duration: 450, onComplete: end });
    });
  }

  /** Redesenha a lembrança que está na tela (só enquanto há uma). */
  private flashRedraw?: () => void;

  private hasPerk(pi: number, id: string): boolean {
    return pi >= 0 && !!this.perks[pi]?.has(id);
  }

  /** Liga no jogador pi as habilidades (martelo, machado...) e efeitos (reflexo) que ele tem. */
  private applyPerks(pi: number): void {
    const p = this.players[pi];
    if (!p) return;
    for (const a of ABILITIES) if (this.hasPerk(pi, a.id)) p.abilities.add(a.id);
    if (this.hasPerk(pi, 'reflex')) p.parryBonus = 110;
    p.onPound = (f) => this.pound(f);
  }

  // ---------- versus: o caos (itens caindo, eventos, ajudantes) ----------

  private chaos: {
    nextDrop: number;
    nextEvent: number;
    event?: 'wind' | 'bones' | 'items' | 'lowgrav' | 'assist';
    until: number;
    gravity: number;
    orbs: Array<{ x: number; feet: number; img: Phaser.GameObjects.Container; expire: number }>;
    hazards: Array<{ x: number; y: number; vy: number; img: Phaser.GameObjects.Image; mark: Phaser.GameObjects.Ellipse; land: number; t0: number }>;
    windDir: number;
  } = { nextDrop: 0, nextEvent: 0, until: 0, gravity: 0, orbs: [], hazards: [], windDir: 1 };

  private static readonly DROP_ITEMS: ItemId[] = ['bone', 'harpoon', 'spear', 'crest', 'web', 'wing', 'torch', 'honey', 'ember', 'acorn', 'horn'];

  /**
   * A área "da tela" que conta para o jogo (onde caem itens, ossos, ajudantes). No online é sempre o
   * cenário inteiro atual, do tamanho da tela deitada: celular em pé ou outro zoom não mudam a partida.
   */
  private playView(): Phaser.Geom.Rectangle {
    if (this.net) return new Phaser.Geom.Rectangle(this.screen * W, 0, W, H);
    return this.cameras.main.worldView;
  }

  /** Um ponto de chão dentro da tela (para o item cair em cima de algo). */
  private groundInView(): [number, number] | null {
    const v = this.playView();
    for (let k = 0; k < 12; k++) {
      const x = between(Math.round(v.x + 80), Math.round(v.right - 80));
      const g = this.level.groundY(x);
      if (g !== null) return [x, g];
    }
    return null;
  }

  /** Item caindo do céu de paraquedas de fumaça: vira item no chão (some depois de um tempo). */
  private dropItem(kind: ItemId): void {
    const spot = this.groundInView();
    if (!spot) return;
    const [x, g] = spot;
    const top = this.playView().y - 40;
    const spr = this.add.sprite(x, top, ITEM_TEXTURE[kind], 0).setDepth(DEPTH.items + 1);
    if (kind === 'torch') spr.play('torch_flame');
    const glow = this.add.image(x, top, 'aura').setTint(0xfff1a8).setBlendMode(Phaser.BlendModes.ADD).setScale(0.6).setDepth(DEPTH.items);
    const mark = this.add.ellipse(x, g, 46, 12, 0xfff7a8, 0.5).setDepth(DEPTH.items);
    this.tweens.add({ targets: mark, scaleX: 1.4, alpha: 0.2, duration: 300, yoyo: true, repeat: -1 });
    this.tweens.add({
      targets: [spr, glow],
      y: g - 24,
      duration: 1400,
      ease: 'Sine.easeIn',
      onUpdate: () => spr.setX(x + Math.sin(this.time.now / 180) * 10),
      onComplete: () => {
        [spr, glow, mark].forEach((o) => o.destroy());
        this.spawnItem(x, kind, false, 12000, undefined, g);
      },
    });
  }

  /** Orbe do ajudante: quem pegar chama uma criatura que luta ao seu lado por um tempo. */
  private dropAssist(): void {
    const spot = this.groundInView();
    if (!spot) return;
    const [x, g] = spot;
    const glow = this.add.image(0, 0, 'aura').setTint(0xb46bff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.8);
    const core = this.add.circle(0, 0, 14, 0xe8d4ff).setStrokeStyle(4, 0x7a3ad0);
    const q = this.add.text(0, 0, '★', { fontFamily: FONT, fontSize: '18px', color: '#7a3ad0' }).setOrigin(0.5);
    const lab = this.add.text(0, -40, 'AJUDANTE', { fontFamily: FONT, fontSize: '14px', color: '#e8d4ff', stroke: '#2a1640', strokeThickness: 5 }).setOrigin(0.5);
    const img = this.add.container(x, this.playView().y - 40, [glow, core, q, lab]).setDepth(DEPTH.items + 1);
    this.tweens.add({ targets: img, y: g - 34, duration: 1200, ease: 'Bounce.easeOut' });
    this.tweens.add({ targets: glow, scale: 1.1, alpha: 0.5, duration: 500, yoyo: true, repeat: -1 });
    this.chaos.orbs.push({ x, feet: g, img, expire: this.time.now + 15000 });
  }

  /** Chama um ajudante para o jogador pi: criatura aleatória, do time dele, por 12 s. */
  private summonAssist(pi: number): void {
    const p = this.players[pi];
    const char = pickOne(['gnoll', 'goblin', 'lizard', 'shark', 'sgnome', 'torchgob', 'imp', 'minotaur'] as CharId[]);
    const x = p.x - p.facing * 60;
    const f = new Fighter(this, x, p.feet, char, p.team, 'enemy');
    this.setupSwim(f);
    f.facing = p.facing;
    f.onProjectile = (ff) => this.spawnProjectile(ff);
    this.physics.add.collider(f.sprite, this.level.ground);
    const foe = () => this.players[1 - pi] ?? null;
    this.enemies.push({ f, ai: new EnemyAI(f, foe, this.level) });
    f.sprite.setTint(PLAYER_TINT[pi]);
    this.time.delayedCall(260, () => f.sprite.active && f.sprite.clearTint());
    this.smokeBurst(x, p.feet, 0xb46bff, 1);
    sfx('pick');
    buzz(15);
    const tag = this.add.text(x, p.feet - 120, `AJUDANTE DE ${p.label}`, { fontFamily: FONT, fontSize: '16px', color: PLAYER_HEX[pi], stroke: '#10223a', strokeThickness: 6 }).setOrigin(0.5).setDepth(DEPTH.fx);
    const follow = () => (f.alive ? tag.setPosition(f.x, f.feet - f.labelHeight - 30) : tag.setVisible(false));
    this.events.on('update', follow);
    this.events.once('shutdown', () => this.events.off('update', follow));
    this.time.delayedCall(12000, () => {
      this.events.off('update', follow);
      tag.destroy();
      if (!f.alive) return;
      // Vai embora numa nuvem roxa.
      this.smokeBurst(f.x, f.feet, 0xb46bff, 1);
      f.kill('hit', 1);
      this.time.delayedCall(300, () => {
        this.enemies = this.enemies.filter((e) => e.f !== f);
        f.destroy();
      });
    });
  }

  /** Força da VENTANIA (px/s): antes 95, sempre para um lado; agora menor e contra quem tem a vez. */
  static readonly WIND_PX_S = 70;

  private updateChaos(time: number): void {
    const c = this.chaos;
    if (!c.nextDrop) {
      c.nextDrop = time + 6000;
      c.nextEvent = time + 18000;
      c.gravity = GRAVITY;
      this.physics.world.gravity.y = GRAVITY;
    }
    const dt = this.stepDelta / 1000;
    if (time > c.nextDrop) {
      c.nextDrop = time + between(8000, 13000);
      if (chance(0.25)) this.dropAssist();
      else this.dropItem(pickOne(GameScene.DROP_ITEMS));
    }
    // Eventos aleatórios, com aviso no meio da tela.
    if (!c.event && time > c.nextEvent) {
      const ev = pickOne(['wind', 'bones', 'items', 'lowgrav', 'assist'] as const);
      this.netEvents?.push(ev);
      c.event = ev;
      c.until = time + (ev === 'items' || ev === 'assist' ? 1500 : 8000);
      // Versus: o vento sopra contra quem tem a vez (freio de recuperação); sem líder, sorteia.
      const lead = this.mode === 'versus' ? this.leader : -1;
      c.windDir = lead === 0 ? -1 : lead === 1 ? 1 : chance(0.5) ? -1 : 1;
      const TEXT: Record<typeof ev, [string, string]> = {
        wind: ['VENTANIA!', lead >= 0 ? 'o vento sopra contra quem tem a vez' : c.windDir > 0 ? 'o vento empurra para a direita ➜' : '⬅ o vento empurra para a esquerda'],
        bones: ['CHUVA DE OSSOS!', 'olhe as sombras no chão'],
        items: ['CHUVA DE ITENS!', 'corra para pegar primeiro'],
        lowgrav: ['GRAVIDADE BAIXA!', 'pulos altíssimos'],
        assist: ['AJUDANTES!', 'pegue o orbe roxo: uma criatura luta com você'],
      };
      this.ui?.banner(TEXT[ev][0], 1600, TEXT[ev][1]);
      sfx('boss');
      if (ev === 'items') for (let k = 0; k < 4; k++) this.time.delayedCall(k * 250, () => this.dropItem(pickOne(GameScene.DROP_ITEMS)));
      if (ev === 'assist') for (let k = 0; k < 2; k++) this.time.delayedCall(k * 400, () => this.dropAssist());
      if (ev === 'lowgrav') this.physics.world.gravity.y = c.gravity * 0.45;
    }
    if (c.event && time > c.until) {
      if (c.event === 'lowgrav') this.physics.world.gravity.y = c.gravity;
      c.event = undefined;
      c.nextEvent = time + between(20000, 30000);
    }
    const fighters = [...this.players, ...this.enemies.map((e) => e.f)];
    if (c.event === 'wind') {
      // A vez troca no meio da ventania: o vento vira junto (só usa 'leader', que está no resumo).
      if (this.mode === 'versus' && this.leader >= 0) c.windDir = this.leader === 0 ? -1 : 1;
      for (const f of fighters) if (f.alive) f.body.x += c.windDir * GameScene.WIND_PX_S * dt;
      if (Math.random() < 0.5) {
        const v = this.cameras.main.worldView;
        const y = Phaser.Math.Between(Math.round(v.y + 40), Math.round(v.bottom - 120));
        const streak = this.add.rectangle(c.windDir > 0 ? v.x : v.right, y, Phaser.Math.Between(40, 120), 3, 0xffffff, 0.5).setDepth(DEPTH.fx);
        this.tweens.add({ targets: streak, x: streak.x + c.windDir * v.width, duration: 600, onComplete: () => streak.destroy() });
      }
    }
    if (c.event === 'bones' && chance(dt * 3)) {
      const spot = this.groundInView();
      if (spot) {
        const [x, g] = spot;
        const mark = this.add.ellipse(x, g, 50, 14, 0x10223a, 0.45).setDepth(DEPTH.items);
        const img = this.add.image(x, this.playView().y - 60, 'bone', 0).setScale(1.4).setDepth(DEPTH.fx);
        c.hazards.push({ x, y: img.y, vy: 0, img, mark, land: g, t0: time });
      }
    }
    c.hazards = c.hazards.filter((h) => {
      // Fica um instante parado no alto (a sombra avisa) e despenca.
      if (time - h.t0 > 650) h.vy += 2600 * dt;
      h.y += h.vy * dt;
      h.img.setY(h.y).setAngle(h.img.angle + 600 * dt);
      h.mark.setScale(0.6 + Math.min(1, (time - h.t0) / 900) * 0.6);
      for (const f of fighters)
        if (f.alive && !f.invulnerable && Math.abs(f.x - h.x) < 34 && h.y > f.feet - f.def.head && h.y < f.feet) {
          this.killFighter(f, null, 'hit');
          h.y = h.land;
        }
      if (h.y >= h.land) {
        this.fx('dust', h.x, h.land - 16, 1);
        h.img.destroy();
        h.mark.destroy();
        return false;
      }
      return true;
    });
    // Orbes de ajudante: pegar com o botão de pegar (ou só encostar, no toque).
    c.orbs = c.orbs.filter((o) => {
      if (time > o.expire) {
        o.img.destroy();
        return false;
      }
      for (let i = 0; i < this.players.length; i++) {
        const p = this.players[i];
        if (!p.alive || Math.abs(p.x - o.x) > 44 || Math.abs(p.feet - o.feet) > 40) continue;
        if (!p.intent.pick && this.devices[i] !== 'touch') continue;
        o.img.destroy();
        this.summonAssist(i);
        return false;
      }
      return true;
    });
  }

  // ---------- caixa de reserva ----------

  private setReserve(pi: number, kind: ItemId | undefined): void {
    this.reserves[pi] = kind;
    this.ui?.hud?.setReserve(pi, kind);
    if (this.mode === 'story' && pi === 0) setReserve(kind);
  }

  /** Solta o item guardado: ele cai do alto da tela, balançando e piscando, sobre o jogador. */
  dropReserve(pi: number): void {
    const kind = this.reserves[pi];
    const p = this.players[pi];
    if (!kind || !p || !p.alive || !this.reserveOn || this.cutscene || this.ended) return;
    if (this.falling.some((f) => f.pi === pi)) return;
    this.setReserve(pi, undefined);
    sfx('select');
    const view = this.playView();
    const x = Phaser.Math.Clamp(p.x, view.x + 40, view.right - 40);
    const glow = this.add.image(x, view.y - 30, 'aura').setTint(PLAYER_TINT[pi]).setScale(0.7, 0.6).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.items);
    const sprite = this.add.sprite(x, view.y - 30, ITEM_TEXTURE[kind], 0).setDepth(DEPTH.items + 1);
    if (kind === 'harpoon') sprite.setAngle(45);
    if (kind === 'torch') sprite.play('torch_flame');
    this.falling.push({ pi, kind, sprite, glow, x0: x, t0: this.time.now });
  }

  private updateReserve(time: number): void {
    this.players.forEach((p, i) => {
      if (p.intent.reserve) this.dropReserve(i);
    });
    const dt = this.stepDelta / 1000;
    this.falling = this.falling.filter((f) => {
      // Desce devagar, balançando (dá tempo de se posicionar). Com o Ímã de Ossos: reto, rápido e atrás de você.
      const magnet = this.hasPerk(f.pi, 'magnet');
      f.sprite.y += (magnet ? 300 : 150) * dt;
      if (magnet && this.players[f.pi]?.alive) f.x0 += (this.players[f.pi].x - f.x0) * Math.min(1, dt * 6);
      f.sprite.x = f.x0 + (magnet ? 0 : Math.sin((time - f.t0) / 260) * 22);
      f.sprite.setAlpha(Math.floor(time / 90) % 2 === 0 ? 1 : 0.55);
      f.glow.setPosition(f.sprite.x, f.sprite.y);
      const p = this.players[f.pi];
      const catchIt = p && p.alive && Math.abs(p.x - f.sprite.x) < 46 && f.sprite.y > p.feet - 130 && f.sprite.y < p.feet + 10;
      const done = () => {
        f.sprite.destroy();
        f.glow.destroy();
        return false;
      };
      if (catchIt) {
        const char = ITEM_TO_CHAR[f.kind];
        if (p.def.id === char) this.setReserve(f.pi, f.kind); // mesma forma: volta para a caixa
        else {
          const had = CHAR_TO_ITEM[p.def.base ?? p.def.id];
          if (had) this.setReserve(f.pi, had);
          this.transform(f.pi, char);
        }
        return done();
      }
      // Chegou ao chão: vira item normal (some depois de um tempo).
      const land = this.level.landingY(f.sprite.x, f.sprite.y - 160 * dt, f.sprite.y + 24);
      if (land !== null) {
        this.spawnItem(f.sprite.x, f.kind, false, 9000, undefined, land);
        return done();
      }
      if (f.sprite.y > this.level.deathY + 80 || f.sprite.y > SKY_FALL_Y) return done();
      return true;
    });
  }

  private popText(x: number, y: number, text: string, color: string): void {
    const t = this.add
      .text(x, y, text, { fontFamily: FONT, fontSize: '30px', color, stroke: '#10223a', strokeThickness: 8 })
      .setOrigin(0.5)
      .setDepth(DEPTH.fx + 2)
      .setScale(0);
    // Perto da borda (e com textos mais longos em outros idiomas), não deixa a frase sair da tela.
    const view = this.cameras.main.worldView;
    const half = t.width / 2 + 6;
    if (view.width > half * 2) t.x = Phaser.Math.Clamp(x, view.x + half, view.right - half);
    this.tweens.add({ targets: t, scale: 1, duration: 260, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, y: y - 30, alpha: 0, delay: 650, duration: 450, onComplete: () => t.destroy() });
  }

  private spawnProjectile(f: Fighter): void {
    const pd = f.def.projectile;
    if (!pd) return;
    // Altura do peito: quem está agachado escapa por baixo.
    const s = this.add.sprite(f.x + f.facing * 30, f.feet - 42, pd.tex).setDepth(DEPTH.projectiles);
    if (pd.spin) s.play(pd.tex);
    s.setFlipX(f.facing < 0);
    s.setAngle(pd.angle * f.facing);
    // Brilho na cor de quem atirou (jogadores).
    const glow =
      f.color !== undefined
        ? this.add.image(s.x, s.y, 'aura').setTint(f.color).setScale(0.55, 0.4).setDepth(DEPTH.projectiles - 1).setBlendMode(Phaser.BlendModes.ADD)
        : undefined;
    // Osso sai em arco e cai; o arpão vai quase reto. Os dois viram item ao cair no chão.
    const arc = pd.arc ?? (pd.tex === 'bone' ? { vy: -150, g: 430 } : { vy: -30, g: 110 });
    // O item vem do próprio projétil (bolota do gnomo vira bolota); osso e arpão como sempre.
    const kind: ItemId | undefined = pd.item ?? (pd.tex === 'bone' ? 'bone' : pd.tex === 'harpoon' ? 'harpoon' : undefined);
    const effect = pd.tex === 'bomb' ? 'bomb' : pd.tex === 'net_ball' || pd.tex === 'web_ball' ? 'net' : undefined;
    // Bomba: mira mais ou menos onde o jogador está (a força do arco depende da distância).
    let vx = pd.speed * f.facing;
    if (effect === 'bomb') {
      const t = this.players[0];
      const dist = t ? Math.min(520, Math.abs(t.x - f.x)) : 300;
      vx = f.facing * Math.max(120, dist * 0.95);
    }
    const boomerang = variantOf(f.def.id)?.ability === 'boomerang';
    this.projectiles.push({
      sprite: s,
      glow,
      kind: boomerang ? undefined : kind,
      effect,
      gravity: boomerang ? 40 : arc.g,
      owner: f,
      vx,
      vy: boomerang ? -30 : arc.vy,
      life: 3,
      bounced: false,
      boomerang: boomerang ? { t: 0, back: false } : undefined,
    });
    // Tubarão de Coral: mais dois arpões em leque.
    if (variantOf(f.def.id)?.ability === 'triple') {
      for (const dvy of [-170, 120]) {
        const s2 = this.add.sprite(s.x, s.y, pd.tex).setDepth(DEPTH.projectiles).setFlipX(f.facing < 0).setAngle(pd.angle * f.facing);
        this.projectiles.push({ sprite: s2, kind: undefined, gravity: arc.g, owner: f, vx: pd.speed * f.facing * 0.9, vy: arc.vy + dvy, life: 3, bounced: false });
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      p.life -= dt;
      if (p.boomerang && !p.bounced) {
        p.boomerang.t += dt;
        // Freia, dá meia-volta e acelera de volta.
        if (!p.boomerang.back && p.boomerang.t > 0.45) p.vx *= Math.pow(0.02, dt);
        if (!p.boomerang.back && p.boomerang.t > 0.75) {
          p.boomerang.back = true;
          p.vx = -Math.sign(p.vx || 1) * 560;
          p.vy = -20;
        }
      }
      p.sprite.x += p.vx * dt;
      p.vy += (p.bounced ? 1400 : p.gravity) * dt;
      p.sprite.y += p.vy * dt;
      if (p.bounced) p.sprite.angle += 720 * dt;
      else if (p.kind === 'harpoon') p.sprite.setAngle(45 * Math.sign(p.vx) + Math.atan2(p.vy, Math.abs(p.vx)) * (180 / Math.PI) * Math.sign(p.vx));
      p.glow?.setPosition(p.sprite.x, p.sprite.y).setVisible(!p.bounced);
      // Caiu: no chão vira item que dá para pegar; na água, some com um respingo.
      const landY = p.vy > 0 ? this.level.landingY(p.sprite.x, p.sprite.y - p.vy * dt + 10, p.sprite.y + 10) : null;
      if (landY !== null) {
        if (p.effect === 'bomb') this.explode(p.sprite.x, landY, p.owner);
        else if (p.kind) this.spawnItem(p.sprite.x, p.kind, false, 9000, undefined, landY);
        else this.fx('dust', p.sprite.x, landY - 8, 1);
        p.life = 0;
        continue;
      }
      if (!this.level.hasWater && p.sprite.y > SKY_FALL_Y) {
        p.life = 0;
        continue;
      }
      if (this.level.hasWater && !LEVELS[this.levelIndex].undersea && p.sprite.y > this.level.waterY + 4) {
        playFx(this, 'fx_splash', p.sprite.x, this.level.waterY - 20, 0.9);
        p.life = 0;
        continue;
      }
      if (p.bounced) continue;
      if (this.boss && p.owner.team === 0) {
        const r = projBox(p);
        if (this.boss.tryProjectile(new Phaser.Geom.Rectangle(r.x1, r.y1, r.x2 - r.x1, r.y2 - r.y1))) {
          this.sparks(p.sprite.x, p.sprite.y);
          p.life = 0;
          continue;
        }
      }
      // Espada Rebatedora: o golpe de espada de quem tem o aprimoramento rebate o projétil.
      let swatted = false;
      for (let i = 0; i < this.players.length && !swatted; i++) {
        const f = this.players[i];
        if (!f.alive || f.team === p.owner.team || !this.hasPerk(i, 'deflect')) continue;
        const hb = f.activeHitBox();
        if (!hb || !overlap(projBox(p), { ...hb, x1: hb.x1 - 18, x2: hb.x2 + 18, y1: hb.y1 - 18, y2: hb.y2 + 18 })) continue;
        swatted = true;
        this.sparks(p.sprite.x, p.sprite.y);
        sfx('select');
        this.popText(p.sprite.x, p.sprite.y - 30, 'REBATEU!', '#ffe066');
        p.owner = f;
        p.vx = f.facing * Math.max(420, Math.abs(p.vx) * 1.2);
        p.vy = Math.min(p.vy, -60);
        p.life = 3;
        p.boomerang = undefined;
        p.sprite.setFlipX(f.facing < 0).setTint(f.color ?? 0xffe066);
      }
      if (swatted) continue;
      for (const b of this.fighters) {
        if (!b.alive || b.team === p.owner.team || b.invulnerable) continue;
        if (!overlap(projBox(p), shotBox(b))) continue;
        // Contra-golpe: o tiro volta para quem atirou.
        if (b.parries(b.x - Math.sign(p.vx) * 10)) {
          this.parryFx(b, p.sprite.x);
          p.owner = b;
          p.vx = -p.vx * 1.15;
          p.vy = Math.min(p.vy, -40);
          p.life = 3;
          p.boomerang = undefined;
          p.sprite.setFlipX(!p.sprite.flipX).setTint(b.color ?? 0xffe066);
          break;
        }
        if (b.blocksFrom(b.x - Math.sign(p.vx) * 10)) {
          this.sparks(p.sprite.x, p.sprite.y);
          this.deflect(p);
        } else if (p.effect === 'net' && b === this.players[0] && this.mode === 'story') {
          // Rede de pesca: prende o jogador por um tempo em vez de derrubar.
          this.rootPlayer(1600, p.sprite.texture.key === 'web_ball' ? 'web_ball' : 'net_ball', p.sprite.texture.key === 'web_ball' ? 'PRESO NA TEIA!' : 'PRESO NA REDE!');
          p.life = 0;
        } else if (p.effect === 'bomb') {
          this.explode(p.sprite.x, p.sprite.y + 20, p.owner);
          p.life = 0;
        } else {
          this.killFighter(b, p.owner, 'hit');
          p.life = 0;
        }
        break;
      }
    }
    this.projectiles = this.projectiles.filter((p) => {
      if (p.life > 0 && p.sprite.y < H + 50) return true;
      p.sprite.destroy();
      p.glow?.destroy();
      return false;
    });
  }

  private deflect(p: Projectile): void {
    p.bounced = true;
    p.vx *= -0.25;
    p.vy = -380;
    p.life = 2;
  }

  /**
   * R4-02: perigo do mar na história (Fácil e Padrão). Tira 1 vida do contador, empurra para longe
   * do perigo e dá a invencibilidade normal, sem voltar ao checkpoint. Na última vida (e nas fases
   * em que a morte tem outra regra: vila, dungeon, Oficina, sem fim), derruba como antes.
   */
  private hurtByHazard(p: Fighter, fromX: number): void {
    if (!p.alive || p.invulnerable || this.ended) return;
    const def = LEVELS[this.levelIndex];
    const limit = deathLimit(this.levelIndex);
    if (this.boneSaves(p, Math.sign(p.x - fromX) || 1)) return;
    if (def.village || def.dungeon || this.makerUid || this.endless || hazardOutcome(limit, this.livesUsed) === 'death') return this.killFighter(p, null, 'hazard');
    this.wounds++;
    this.ui?.setLives(livesLeft(limit, this.livesUsed), limit - 1);
    const dir = Math.sign(p.x - fromX) || -p.facing || 1;
    p.body.setVelocityY(-340);
    p.knockback(dir, 460);
    p.protect(INVULN_TIME);
    sfx('hit');
    this.sparks(p.x, p.feet - 34);
    this.cameras.main.shake(100, 0.005);
    this.popText(p.x, p.feet - 150, tr('AI! −1 VIDA'), '#ff9f7a');
  }

  /** Ajudas motoras: só na história a pé (fora de voo, vila, dungeon, prova, Oficina e online). */
  private readonly assists = new Assists();
  private get assistOk(): boolean {
    const d = LEVELS[this.levelIndex];
    return this.mode === 'story' && !this.net && !this.makerUid && !this.endless && !d.shmup && !d.village && !d.dungeon && !d.trial;
  }

  /** Por quadro: recarrega no ponto de volta novo e guarda a última borda firme e seca. */
  private updateAssists(): void {
    const { safetyNet, boneShield } = settings();
    if ((!safetyNet && !boneShield) || !this.assistOk) return;
    this.assists.used = true;
    const p = this.players[0];
    if (!p?.alive) return this.assists.refill();
    if (this.assists.checkpoint(this.checkpointX) && boneShield) this.popText(p.x, p.feet - 150, 'ESCUDO PRONTO!', '#fff1c8');
    if (!p.onGround) return;
    const firm = (x: number) => this.level.landingY(x, p.feet - 8, p.feet + 8) !== null;
    if (firm(p.x - 26) && firm(p.x + 26) && this.dryFeet(p.feet)) this.assists.safe = { x: p.x, feet: p.feet };
  }

  /** Pés nesta altura ficam secos agora e com a maré cheia. */
  private dryFeet(feet: number): boolean {
    if (!this.level.hasWater) return true;
    return feet < this.level.deathY - 12 && feet < DEATH_Y - (LEVELS[this.levelIndex].sea?.tide?.high ?? 0) - 12;
  }

  /** Rede de segurança: a queda devolve à última borda firme do cenário (ou ao ponto de volta). */
  private netCatch(f: Fighter): boolean {
    if (f !== this.players[0] || this.ended || !this.assistOk || !settings().safetyNet) return false;
    const s = this.assists.safe;
    const x = s && this.level.screenOf(s.x) === this.screen && this.dryFeet(s.feet) ? s.x : this.safeSpawnX(this.checkpointX);
    const feet = s && x === s.x ? s.feet : this.level.groundY(x);
    if (feet === null || !this.dryFeet(feet) || !this.assists.take('net', true)) return false;
    this.smokeBurst(f.x, Math.min(f.feet, H - 40) - 20, 0xffffff, 1);
    f.body.reset(x, feet - (f.def.feetY - f.def.frame / 2));
    f.body.setVelocity(0, 0);
    f.protect(INVULN_TIME);
    this.fx('dust', x, feet - 20, 1.4);
    sfx('pick');
    this.popText(x, feet - 150, 'A REDE SEGUROU!', '#9fffb0');
    return true;
  }

  /** Escudo de osso: o golpe quebra o escudo, empurra e não derruba. */
  private boneSaves(p: Fighter, dir: number): boolean {
    if (p !== this.players[0] || this.ended || !this.assistOk || !this.assists.take('bone', settings().boneShield)) return false;
    p.knockback(dir, 380);
    p.protect(1500);
    sfx('hit');
    buzz(30);
    this.sparks(p.x, p.feet - 34);
    this.cameras.main.shake(100, 0.005);
    this.popText(p.x, p.feet - 150, 'ESCUDO QUEBRADO!', '#fff1c8');
    return true;
  }

  private killFighter(victim: Fighter, killer: Fighter | null, why: 'hit' | 'water' | 'fall' | 'eaten' | 'hazard'): void {
    if (!victim.alive) return;
    // R4-02: `hazard` (perigo de um sistema) age como golpe; só o mapa de mortes guarda a causa própria.
    const cause = why === 'hazard' ? 'hit' : why;
    // Recém-revivido: 1 s imune a tudo (inclusive água, lava e quedas).
    if (this.players.includes(victim) && this.time.now < victim.reviveGraceUntil) return;
    const dir = killer ? Math.sign(victim.x - killer.x) || 1 : 1;
    if (cause === 'hit' && this.boneSaves(victim, dir)) return;
    // Elite: o golpe tira uma "camada" de armadura em vez de derrubar.
    if (cause === 'hit' && victim.armor > 0) {
      // Dungeon: nível alto (ou a bênção da Fúria) tira mais de uma camada por golpe.
      // FOR5-07: o golpe do minotauro vale por dois.
      const power = killer && this.players.includes(killer) ? (LEVELS[this.levelIndex].dungeon?.power ?? 1) * armorPower(baseOf(killer.def)) : 1;
      victim.armor -= power;
      this.dropWings(victim);
      if (victim.armor < 0) {
        victim.armor = 0;
        return this.killFighter(victim, killer, cause);
      }
      sfx('hit', this.comboPitch(killer));
      // C10: acertou o elite ainda no preparo: o golpe dele não sai.
      if (victim.interrupt() && !victim.interruptShown) {
        victim.interruptShown = true;
        this.popText(victim.x, victim.feet - victim.labelHeight - 30, 'INTERROMPEU!', '#ffe066');
      }
      victim.knockback(dir, 420);
      victim.sprite.setTintFill(0xffffff);
      this.time.delayedCall(90, () => victim.sprite.active && victim.sprite.clearTint());
      this.sparks(victim.x, victim.feet - victim.def.head * 0.5);
      // Vida implícita: sem número dos golpes que faltam. Quanto menos falta, mais o inimigo
      // treme e mais forte é o clarão vermelho do golpe.
      victim.sprite.setTintFill(victim.armor ? 0xffffff : 0xff6a5a);
      if (!victim.armor) this.cameras.main.shake(80, 0.004);
      return;
    }
    const story = this.mode === 'story';
    if (!this.players.includes(victim)) this.kills++;
    // Osso Teimoso (Empório): transformado, o golpe fatal só desfaz a forma e a caveira segue de pé.
    // No Versus vale uma vez por vida e protege menos (num jogo de um golpe ele dobraria a vida);
    // quem acerta assim não ganha a vez (o retorno abaixo pula a troca de líder).
    const versus = this.mode === 'versus';
    if ((story || (versus && !victim.stubbornUsed)) && cause === 'hit' && this.players.includes(victim) && victim.def.id !== 'skull' && victim.def.id !== 'villager' && !LEVELS[this.levelIndex].undersea && !victim.shiftHide && this.hasPerk(this.players.indexOf(victim), 'stubborn')) {
      if (versus) victim.stubbornUsed = true;
      victim.knockback(dir, 380);
      this.transform(this.players.indexOf(victim), 'skull');
      victim.protect(versus ? 800 : 1500);
      this.popText(victim.x, victim.feet - 150, 'OSSO TEIMOSO!', '#d8b8ff');
      this.cameras.main.shake(120, 0.006);
      return;
    }
    // Casca de Osso (Empório): fase de rei, o primeiro golpe que derrubaria não tira vida (1 por tentativa).
    if (story && cause === 'hit' && victim === this.players[0] && !this.shellUsed && KING_LEVELS.includes(LEVELS[this.levelIndex].id) && this.hasPerk(0, 'shell')) {
      this.shellUsed = true;
      if (!this.shmup) victim.knockback(dir, 380);
      victim.protect(1500);
      sfx('hit');
      this.popText(victim.x, victim.feet - 150, 'CASCA DE OSSO!', '#d8b8ff');
      this.cameras.main.shake(120, 0.006);
      return;
    }
    // Ouro: cada inimigo derrotado pela caveira vale 1 (2 com o Dente de Ouro).
    if (story && victim.team !== 0 && killer === this.players[0]) this.stat('kills');
    if (story && victim.team !== 0 && killer === this.players[0]) this.makerEvent('kill');
    if (story && victim.team !== 0 && killer === this.players[0]) this.earn(this.hasPerk(0, 'goldtooth') ? 2 : 1, victim.x, victim.feet - victim.def.head - 20, false);
    // No final (o aldeão) ninguém deixa item: o corpo não troca mais de forma.
    const dropped = cause === 'hit' && !LEVELS[this.levelIndex].finale ? victim.def.drops : undefined;
    const x = victim.x;
    sfx(victim.isPlayer ? 'death' : 'hit', victim.isPlayer ? 1 : this.comboPitch(killer));
    if (victim.isPlayer) buzz([40, 30, 60]);
    // C7: tentou o contra e apertou antes da hora: diz por que não valeu.
    if (cause === 'hit' && killer && victim.counterEarly) this.popText(x, victim.feet - victim.labelHeight - 40, 'CEDO!', '#cfd6df');
    if (killer && killer !== victim && this.players.includes(victim)) {
      this.seriesStat(this.players.indexOf(killer), 'kos');
      if (this.replay) this.replay.lastKo = this.time.now;
    }
    victim.kill(cause === 'water' ? 'water' : 'hit', dir);
    if (story && victim === this.players[0] && !LEVELS[this.levelIndex].dungeon) deaths().add(LEVELS[this.levelIndex].id, x, victim.feet, why);
    if (story && victim === this.players[0] && this.makerUid) diedMaker(this.makerUid, screenOfX(x, W, this.level.screenCount));
    if (story && victim === this.players[0] && this.trailOn) trailDeath(x, victim.feet);
    // Desafio sem fim: cada morte custa uma vida; sem vidas, acaba o desafio.
    if (story && victim === this.players[0] && this.endless && !this.ended && endlessCost('death') && endlessLose()?.over) this.endlessOver();

    if (cause === 'water' && this.level.isLava) {
      this.lavaBurn(x, victim);
    } else if (cause === 'water') {
      this.waterSplash(x, victim);
    } else if (cause === 'eaten') {
      // Sem efeito: a aranha já fez o show.
    } else if (cause === 'fall') {
      // Caiu do céu: some num sopro de nuvem.
      this.smokeBurst(x, SKY_FALL_Y - 20, 0xffffff, 1.2);
    } else {
      this.fx('dust', x, victim.feet - 20, 2);
      this.sparks(x, victim.feet - 34);
      this.cameras.main.shake(120, 0.006);
    }
    const dropY = this.level.landingY(x, victim.feet - 40, victim.feet + 4);
    if (dropped && dropY !== null) this.spawnItem(x, dropped, false, 0, undefined, dropY, victim.def.base ? victim.def.id : undefined);
    // Oficina (item 12): o item que ele carregava cai onde foi derrotado (além do item de sempre).
    const carried = this.enemies.find((e) => e.f === victim)?.carry;
    if (carried && cause === 'hit') {
      const cx = carryDropX(x, victim.facing, !!(dropped && dropY !== null));
      const cy = this.level.landingY(cx, victim.feet - 40, victim.feet + 4) ?? this.level.landingY(x, victim.feet - 40, victim.feet + 4) ?? this.level.groundY(cx);
      if (cy !== null) this.spawnItem(cx, carried.kind, false, 0, undefined, cy);
    }

    const pi = this.players.indexOf(victim);
    if (pi === -1) {
      this.time.delayedCall(victim.deathMs, () => {
        for (const e of this.enemies) {
          if (e.f !== victim) continue;
          e.acc?.forEach(({ img }) => img.destroy());
          e.carry?.img.destroy();
          e.wing?.l.destroy();
          e.wing?.r.destroy();
        }
        this.enemies = this.enemies.filter((e) => e.f !== victim);
        victim.destroy();
      });
      return;
    }

    if (this.coop) {
      // Coop: o balão e a volta são do diretor (sem o Xamã).
      this.coop.died(pi, cause);
      return;
    }
    if (this.mode === 'story') {
      if (this.countStoryDeath(cause === 'eaten' ? 3400 : 700)) return;
      // Virou comida de aranha: dá tempo de ler a faixa antes de o Xamã voltar.
      this.time.delayedCall(cause === 'eaten' ? 3600 : RESPAWN_DELAY / 2, () => {
        if (!this.ended) this.revive(0, () => this.checkpointX);
      });
    } else {
      this.leader = 1 - pi;
      this.ui?.hud?.setScreen(this.screen, PLAYER_TINT[this.leader]);
      this.time.delayedCall(cause === 'eaten' ? 3600 : RESPAWN_DELAY / 2, () => {
        if (!this.ended && !victim.alive) this.revive(pi, () => this.versusSpawnX(pi));
      });
    }
  }

  /** Caiu na lava: o corpo afunda em brasa, sobe fumaça e fagulhas. */
  private lavaBurn(x: number, victim: Fighter): void {
    victim.sprite.setMask(this.aboveWater);
    victim.sprite.setTint(0xff6a1a);
    // Labareda subindo da lava.
    playFx(this, 'fx_fire3', x, this.level.waterY + 6, 2.2);
    playFx(this, 'fx_fire2', x - 30, this.level.waterY + 6, 1.3);
    playFx(this, 'fx_fire2', x + 30, this.level.waterY + 6, 1.3)?.setFlipX(true);
    this.smokeBurst(x, this.level.waterY - 4, 0xff6a1a, 1);
    for (let i = 0; i < 10; i++) {
      const e = this.add.image(x, this.level.waterY, 'spark').setTint(Phaser.Math.RND.pick([0xffe066, 0xff9f1c, 0xff5a1a])).setScale(0.35).setDepth(DEPTH.fx);
      this.tweens.add({
        targets: e,
        x: x + Phaser.Math.Between(-40, 40),
        y: this.level.waterY - Phaser.Math.Between(40, 110),
        alpha: 0,
        duration: Phaser.Math.Between(500, 900),
        onComplete: () => e.destroy(),
      });
    }
    this.cameras.main.shake(110, 0.005);
  }

  /** Queda na água: respingo na superfície, ondas, bolhas e o corpo afundando (recortado). */
  private waterSplash(x: number, victim: Fighter): void {
    victim.sprite.setMask(this.aboveWater);
    playFx(this, 'fx_splash', x, this.level.waterY - 30, 2.2);
    for (let i = 0; i < 3; i++) {
      const ring = this.add.ellipse(x, this.level.waterY + 8, 60, 14).setStrokeStyle(3, 0xd8f4ff, 0.9).setDepth(DEPTH.waterRocks).setScale(0.3);
      this.tweens.add({ targets: ring, scale: 2 + i * 0.6, alpha: 0, delay: i * 180, duration: 900, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
    }
    // Gotas para cima.
    for (let i = 0; i < 8; i++) {
      const d = this.add.circle(x, this.level.waterY, Phaser.Math.Between(2, 4), 0xd8f4ff).setDepth(DEPTH.fx);
      this.tweens.add({
        targets: d,
        x: x + Phaser.Math.Between(-50, 50),
        y: this.level.waterY - Phaser.Math.Between(30, 80),
        duration: 300,
        ease: 'Quad.easeOut',
        yoyo: true,
        onComplete: () => d.destroy(),
      });
    }
    // Bolhas subindo enquanto ele afunda.
    for (let i = 0; i < 6; i++) {
      const b = this.add.circle(x + Phaser.Math.Between(-12, 12), this.level.waterY + 70, Phaser.Math.Between(3, 6)).setStrokeStyle(2, 0xffffff, 0.8).setDepth(DEPTH.waterRocks);
      this.tweens.add({
        targets: b,
        y: this.level.waterY + 6,
        x: b.x + Phaser.Math.Between(-10, 10),
        delay: 200 + i * 130,
        duration: 600,
        ease: 'Sine.easeOut',
        onComplete: () => b.destroy(),
      });
    }
    this.cameras.main.shake(90, 0.004);
  }

  /**
   * O xamã chega numa nuvem trazendo o espírito do personagem pendurado (como o juiz de
   * pista que resgata o piloto), conjura, o corpo inteiro se forma no chão e ele vai embora
   * flutuando devagar.
   */
  /**
   * Fases com maré: renasce sempre em terra firme, num chão que fica acima da água mesmo com a
   * maré no ponto mais alto. Procura o mais perto no mesmo cenário (e, se não houver, na fase).
   */
  /**
   * Começo da fase justo: nenhum inimigo nasce colado na caveira (eles iam derrubá-la antes de o
   * jogador agir). Quem está a menos de 300 px vai para o chão mais próximo além disso, à frente.
   * E a caveira entra com o mesmo 1 s de proteção de quando revive.
   */
  private clearSpawnArea(): void {
    const p = this.players[0];
    if (!p) return;
    const min = 300;
    for (const e of this.enemies) {
      const f = e.f;
      if (!f.alive || Math.abs(f.x - p.x) >= min) continue;
      // Aranha pendurada no teto fica onde está (já nasce longe do início).
      if (this.hangers.some((h) => h.f === f)) continue;
      const want = p.x + min + 20;
      const x = this.level.nearestGround(want, 1, want, this.level.width - 48);
      const feet = this.level.groundY(x) ?? f.feet;
      f.body.reset(x, feet - (f.def.feetY - f.def.frame / 2));
    }
    p.reviveGraceUntil = this.time.now + 1000;
  }

  /**
   * Maré: renasce em terra firme, mas perto de onde morreu. Procura só no cenário atual,
   * preferindo voltar um pouco a avançar. Se nenhum chão do cenário fica acima da maré cheia
   * (fases de maré muito alta), usa o chão mais alto do cenário. Antes a busca ia para a fase
   * inteira e podia jogar a caveira muito para a frente.
   */
  private safeSpawnX(x: number): number {
    const tide = LEVELS[this.levelIndex].sea?.tide;
    if (!tide) return x;
    const limit = DEATH_Y - tide.high - 12;
    const a = Math.floor(x / W) * W;
    const ground: Array<[number, number]> = [];
    for (let cx = a + 48; cx <= a + W - 48; cx += 16) {
      const gy = this.level.groundY(cx);
      if (gy !== null) ground.push([cx, gy]);
    }
    // O ponto de volta já está em terra firme agora (ou mesmo com a maré cheia): fica nele.
    const gx = this.level.groundY(x);
    if (gx !== null && (gx < limit || gx < this.level.deathY - 20)) return x;
    // Andar para a frente "custa" o dobro de voltar.
    const cost = (cx: number) => (cx > x ? (cx - x) * 2 : x - cx);
    const best = (list: Array<[number, number]>) => list.reduce<[number, number] | undefined>((b, c) => (!b || cost(c[0]) < cost(b[0]) ? c : b), undefined)?.[0];
    const dry = best(ground.filter(([, gy]) => gy < limit));
    if (dry !== undefined) return dry;
    if (!ground.length) return x;
    const top = Math.min(...ground.map(([, gy]) => gy));
    return best(ground.filter(([, gy]) => gy <= top + 8)) ?? x;
  }

  private revive(pi: number, spawnX: () => number): void {
    // Voo: a morte e a volta são do ShmupSystem; nada de caveira a pé nem marcador P1.
    if (this.shmup) return;
    const p = this.players[pi];
    if (p.reviving || p.alive) return;
    p.reviving = true;
    const color = PLAYER_TINT[pi];
    const from = p.team === 0 ? -1 : 1; // chega por trás de quem vai renascer
    const x = this.safeSpawnX(spawnX());
    const floor = this.level.groundY(x) ?? FLOOR_Y;
    const hoverY = floor - 190;
    const d = CHARS[p.baseChar];
    const ghostFeet = 150; // pés do espírito abaixo do centro da nuvem
    const ghostY = ghostFeet - (d.feetY - d.frame / 2);

    const rope = this.add.graphics();
    rope.lineStyle(2, 0xfff7dc, 0.8).lineBetween(14 * -from, -10, 0, ghostFeet - 70);
    const ghost = this.add.sprite(0, ghostY, `${p.baseChar}_idle`).play(`${p.baseChar}_idle`);
    ghost.setAlpha(0.6).setTint(0xcfefff).setFlipX(from > 0);
    const glow = this.add.image(0, ghostY - 10, 'aura').setTint(color).setScale(0.9, 1).setAlpha(0.6);
    const ride = cloudRider(this, { flip: from > 0 });
    const shaman = ride.shaman;
    // Atrás dos personagens: o xamã nunca cobre ninguém.
    const rig = this.add.container(x + from * 420, hoverY - 300, [rope, glow, ghost, ...ride.parts]).setDepth(DEPTH.fighters - 2).setAlpha(0);
    const bob = this.tweens.add({ targets: ride.parts, y: '+=6', duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: [ghost, glow], angle: { from: -6, to: 6 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // 1) Chega planando.
    this.tweens.add({
      targets: rig,
      alpha: 1,
      x,
      y: hoverY,
      duration: 750,
      ease: 'Sine.easeOut',
      onComplete: () => {
        // No modo história, o Xamã murmura algo ao buscar a caveira (pista da lore).
        if (this.mode === 'story') {
          // O murmúrio não divide a tela com um balão que ficou aberto.
          this.quip?.close();
          this.quip = undefined;
          const line = Phaser.Utils.Array.GetRandom(REVIVE_LINES);
          const t = this.add
            .text(x, hoverY - 96, `"${line}"`, { fontFamily: BODY_FONT, fontSize: '18px', color: '#e2d2ff', stroke: '#1d1a2b', strokeThickness: 5, align: 'center', wordWrap: { width: 460 } })
            .setOrigin(0.5)
            .setDepth(DEPTH.fx + 1)
            .setAlpha(0);
          // Sempre inteira dentro da tela (o Xamã pode chegar rente à borda), abaixo do HUD de cima.
          const view = this.cameras.main.worldView;
          const half = t.width / 2 + 16;
          t.x = Phaser.Math.Clamp(t.x, view.x + half, view.right - half);
          t.y = Math.max(t.y, view.y + 70 + t.height / 2);
          this.tweens.add({ targets: t, alpha: 1, y: t.y - 8, duration: 300 });
          this.tweens.add({ targets: t, alpha: 0, delay: 1500, duration: 400, onComplete: () => t.destroy() });
        }
        // 2) Conjura: o espírito desce e vira o corpo inteiro.
        shaman.play('shaman_attack');
        this.time.delayedCall(320, () => {
          if (this.ended) return;
          rope.setVisible(false);
          this.tweens.killTweensOf([ghost, glow]);
          ghost.setAngle(0);
          this.tweens.add({
            targets: [ghost, glow],
            y: `+=${floor - hoverY - ghostFeet}`,
            duration: 240,
            ease: 'Quad.easeIn',
            onComplete: () => {
              ghost.setVisible(false);
              glow.setVisible(false);
              p.respawn(rig.x, this.level.groundY(rig.x) ?? floor);
              if (LEVELS[this.levelIndex].undersea && this.mode === 'story') this.becomeShark(p);
              if (LEVELS[this.levelIndex].finale && this.mode === 'story') this.becomeMinion(p, false);
              // Prólogo: renasce já na forma que está aprendendo.
              const lesson = LEVELS[this.levelIndex].prologue?.char ?? LEVELS[this.levelIndex].trial?.char;
              if (this.mode === 'story' && pi === 0 && lesson && lesson !== 'skull') this.time.delayedCall(450, () => p.alive && p.def.id !== lesson && this.transform(0, lesson));
              p.sprite.setTintFill(0xffffff);
              this.time.delayedCall(140, () => p.sprite.clearTint());
              this.ui?.hud?.setChar(pi, p.def.id);
              this.announce(pi);
              // História: os objetos de forma da fase voltam (sem isso, quem morria depois de usar o
              // objeto de um desafio obrigatório — canal, paredão, abismo — ficava sem como passar).
              if (this.mode === 'story' && pi === 0) this.restoreStoryItems();
              // Renasceu: o item da reserva cai sozinho (como no Mario ao levar dano).
              if (this.reserves[pi]) this.time.delayedCall(700, () => this.dropReserve(pi));
              if (this.hasPerk(pi, 'cloak')) p.protect(INVULN_TIME * 2);
            },
          });
        });
        // 3) Vai embora flutuando, sem pressa.
        shaman.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
          shaman.play('shaman_idle');
          this.tweens.add({
            targets: rig,
            x: rig.x + from * 160,
            y: hoverY - 340,
            alpha: 0,
            duration: 1300,
            ease: 'Sine.easeIn',
            onComplete: () => {
              bob.stop();
              rig.destroy();
            },
          });
        });
      },
    });
  }

  // ---------- nado (passiva do lagarto) ----------

  /** Água em que dá para nadar (não vale para a lava nem para o céu). */
  private setupSwim(f: Fighter): void {
    f.waterY = this.level.hasWater && !this.level.isLava ? this.level.waterY : undefined;
    f.onSwimFx = (ff, kind) => this.swimFx(ff, kind);
  }

  private swimFx(f: Fighter, kind: 'enter' | 'exit' | 'wake' | 'bubble'): void {
    const x = f.x;
    const ring = (rx: number, delay: number, size: number) => {
      const r = this.add.ellipse(rx, this.level.waterY + 8, 46, 12).setStrokeStyle(3, 0xd8f4ff, 0.9).setDepth(DEPTH.fighters + 0.6).setScale(0.3);
      this.tweens.add({ targets: r, scale: size, alpha: 0, delay, duration: 700, ease: 'Quad.easeOut', onComplete: () => r.destroy() });
    };
    if (kind === 'enter' || kind === 'exit') {
      playFx(this, 'fx_splash', x, this.level.waterY - 24, kind === 'enter' ? 1.5 : 1.1, DEPTH.fighters + 0.6);
      ring(x, 0, 2);
      ring(x, 120, 2.6);
      for (let i = 0; i < 6; i++) {
        const d = this.add.circle(x, this.level.waterY, Phaser.Math.Between(2, 4), 0xd8f4ff).setDepth(DEPTH.fx);
        this.tweens.add({ targets: d, x: x + Phaser.Math.Between(-36, 36), y: this.level.waterY - Phaser.Math.Between(20, 55), duration: 260, yoyo: true, ease: 'Quad.easeOut', onComplete: () => d.destroy() });
      }
      return;
    }
    if (kind === 'wake') {
      // Ondinha atrás e um "V" de rastro na superfície.
      ring(x - f.facing * 18, 0, 1.6);
      const v = this.add.graphics().setDepth(DEPTH.fighters + 0.6);
      v.lineStyle(2, 0xe8f8ff, 0.9);
      v.lineBetween(x - f.facing * 10, this.level.waterY + 10, x - f.facing * 40, this.level.waterY + 4);
      v.lineBetween(x - f.facing * 10, this.level.waterY + 12, x - f.facing * 40, this.level.waterY + 20);
      this.tweens.add({ targets: v, alpha: 0, duration: 450, onComplete: () => v.destroy() });
      return;
    }
    // Bolhas subindo de quem mergulha.
    for (let i = 0; i < 2; i++) {
      const b = this.add
        .circle(x + f.facing * 14 + Phaser.Math.Between(-6, 6), f.feet - f.def.head * 0.6, Phaser.Math.Between(3, 5))
        .setStrokeStyle(2, 0xffffff, 0.9)
        .setDepth(DEPTH.fighters + 0.6);
      this.tweens.add({
        targets: b,
        y: this.level.waterY + 6,
        x: b.x + Phaser.Math.Between(-8, 8),
        duration: Phaser.Math.Between(500, 800),
        ease: 'Sine.easeOut',
        onComplete: () => b.destroy(),
      });
    }
  }

  // ---------- sentido aranha (passiva da aranha) ----------

  /** A aranha nunca cai: no ar sem chão embaixo, o sentido aranha dispara. */
  private updateSpiderSense(): void {
    for (const f of this.fighters) {
      if ((f.def.base ?? f.def.id) !== 'spider' || !f.alive || f.zipping || !f.body.moves) continue;
      if (f.onGround || f.body.velocity.y <= 0) continue;
      if (this.level.landingY(f.x, f.feet, 5000) !== null) continue;
      this.spiderSense(f);
    }
  }

  private spiderSense(f: Fighter): void {
    f.zipping = true;
    f.body.setVelocity(0, 0);
    f.body.moves = false;
    const pi = this.players.indexOf(f);
    if (pi >= 0) this.ui?.showSpiderBadge(pi);

    // Sentido aranha: dois rabisquinhos vermelhos tremendo sobre a cabeça.
    const g = this.add.graphics().setDepth(DEPTH.fx + 2);
    const squiggles = this.time.addEvent({
      delay: 50,
      loop: true,
      callback: () => {
        g.clear();
        const hx = f.x;
        const hy = f.feet - f.def.head - 6;
        for (const side of [-1, 1]) {
          const pts: Phaser.Types.Math.Vector2Like[] = [];
          for (let i = 0; i < 4; i++) pts.push({ x: hx + side * (10 + i * 5), y: hy - i * 4 + (i % 2 ? -3 : 3) + Phaser.Math.Between(-1, 1) });
          g.lineStyle(5, 0x1d1a2b, 1).strokePoints(pts);
          g.lineStyle(3, 0xff2d2d, 1).strokePoints(pts);
        }
      },
    });
    this.cameras.main.flash(90, 255, 40, 40);
    // Câmera lenta rápida para o "momento" do sentido.
    this.physics.world.timeScale = 2.5;
    this.anims.globalTimeScale = 0.5;
    // Relógio da cena, não do navegador: no online ele anda pelo passo fixo (não dessincroniza).
    this.time.delayedCall(280, () => {
      this.physics.world.timeScale = 1;
      this.anims.globalTimeScale = 1;
    });

    // Chão seguro mais próximo, para um lado ou para o outro.
    const opts = [-1, 1]
      .map((d) => this.level.nearestGround(f.x, d))
      .filter((x) => this.level.groundY(x) !== null)
      .sort((a, b) => Math.abs(a - f.x) - Math.abs(b - f.x));
    const tx = opts[0] ?? this.checkpointX;
    const tyFeet = this.level.groundY(tx) ?? FLOOR_Y;
    const x0 = f.sprite.x;
    const y0 = f.sprite.y;
    const y1 = tyFeet - (f.def.feetY - f.def.frame / 2);
    const anchor = { x: (x0 + tx) / 2, y: Math.max(20, Math.min(y0, y1) - 160) };
    const web = this.add.graphics().setDepth(DEPTH.fighters - 1);

    this.time.delayedCall(220, () => {
      if (!f.alive) return;
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: 460,
        ease: 'Sine.easeInOut',
        onUpdate: (tw) => {
          const t = tw.getValue() ?? 0;
          f.sprite.x = x0 + (tx - x0) * t;
          f.sprite.y = y0 + (y1 - y0) * t - Math.sin(Math.PI * t) * 90;
          web.clear();
          web.lineStyle(4, 0x1d1a2b, 1).lineBetween(anchor.x, anchor.y, f.x, f.feet - f.def.head * 0.6);
          web.lineStyle(2, 0xeef6f8, 1).lineBetween(anchor.x, anchor.y, f.x, f.feet - f.def.head * 0.6);
        },
        onComplete: () => {
          web.destroy();
          squiggles.remove();
          g.destroy();
          f.body.moves = true;
          f.body.reset(tx, y1);
          f.zipping = false;
          this.fx('dust', tx, tyFeet - 6, 1);
        },
      });
    });
  }

  // ---------- aranhas penduradas ----------

  /** Aviso de item: monta cada pedaço já traduzido (o nome do personagem vai à parte). */
  private pickPrompt(key: string, name: string): string {
    const fill = (t: string, ...v: string[]) => t.replace(/\{(\d+)\}/g, (_, k) => v[Number(k)] ?? '');
    const keep = this.reserveOn ? fill(tr('\n▼+{0} guardar'), key) : '';
    return fill(tr('{0}  pegar\n{1}{2}'), key, tr(name), keep);
  }

  /** Aranha numa teia no teto, de cabeça para baixo, balançando no fio. */
  private addHanger(x: number): void {
    const f = new Fighter(this, x, HANG_FEET, 'spider', 2, 'enemy');
    f.body.setAllowGravity(false);
    f.body.moves = false;
    // De cabeça para baixo, o desenho do corpo fica mais para cima no quadro: o corpo físico (onde
    // o golpe acerta) acompanha, senão a aranha "pulava" ao soltar do fio ou ao ser acertada.
    f.sprite.setFlipY(true);
    f.body.setOffset(f.body.offset.x, f.def.frame - f.def.feetY);
    f.onProjectile = (ff) => this.spawnProjectile(ff);
    this.physics.add.collider(f.sprite, this.level.ground);
    // Teia no teto e o fio até a aranha.
    this.add.image(x, 0, 'web_px').setOrigin(0.5, 0).setScale(2).setDepth(DEPTH.clouds + 0.5);
    this.webs.push(new Phaser.Geom.Rectangle(x - 100, 0, 200, 168));
    const thread = this.add.graphics().setDepth(DEPTH.fighters - 1);
    const bob = this.tweens.add({ targets: f.sprite, y: '+=10', duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const ai = new EnemyAI(f, () => this.nearestPlayer(f), this.level);
    this.enemies.push({ f, ai });
    this.hangers.push({ f, state: 'hang', thread, bob });
  }

  /**
   * Aranha pendurada desvira para cair: corpo físico de volta ao normal, sem o desenho pular
   * (o corpo dela fica no mesmo lugar da tela) e com um esticão de susto.
   */
  private unflipHanger(f: Fighter): void {
    const d = f.def;
    const shift = 2 * d.feetY - d.frame - f.body.height;
    f.sprite.setFlipY(false);
    f.body.setOffset(f.body.offset.x, d.feetY - f.body.height);
    f.body.reset(f.sprite.x, f.sprite.y - shift);
    // Esticão de susto ao soltar do fio (só visual).
    this.tweens.add({ targets: f.sprite, scaleX: { from: 0.8, to: 1 }, scaleY: { from: 1.2, to: 1 }, duration: 200, ease: 'Back.easeOut' });
  }

  /** Morcego que encosta numa teia do teto gruda nela, e uma aranha desce para comê-lo. */
  private updateWebTraps(): void {
    for (const f of this.players) {
      if ((f.def.base ?? f.def.id) !== 'bat' || !f.alive || f.zipping || f.invulnerable) continue;
      const web = this.webs.find((w) => Phaser.Geom.Rectangle.Overlaps(w, new Phaser.Geom.Rectangle(f.body.x, f.body.y, f.body.width, f.body.height)));
      if (web) this.webEat(f, web);
    }
  }

  /**
   * Morcego preso na teia: a aranha desce, cospe teia até ele virar um casulo,
   * a tela pisca, o morcego some e só sobra a aranha mastigando no lugar dele.
   * Para jogador, a tela fica em preto e branco com "VIROU COMIDA DE ARANHA".
   */
  private webEat(f: Fighter, web: Phaser.Geom.Rectangle): void {
    f.zipping = true;
    f.body.setVelocity(0, 0);
    f.body.moves = false;
    const bx = f.x;
    const by = f.body.center.y;
    this.popText(bx, f.feet - f.def.head - 30, 'GRUDOU!', '#ffffff');
    const shake = this.tweens.add({ targets: f.sprite, angle: { from: -12, to: 12 }, duration: 90, yoyo: true, repeat: -1 });

    const spider = this.add.sprite(bx, -60, 'spider_idle').setFlipY(true).setDepth(DEPTH.fighters + 1).play('spider_idle');
    const thread = this.add.graphics().setDepth(DEPTH.fighters);
    const drawThread = () => {
      thread.clear();
      const len = spider.y - 30 - web.y;
      if (len <= 0) return;
      thread.fillStyle(0x1d1a2b, 1).fillRect(Math.round(spider.x) - 3, web.y, 6, len);
      thread.fillStyle(0xeef6f8, 1).fillRect(Math.round(spider.x) - 1, web.y, 3, len);
    };
    const strands = this.add.graphics().setDepth(DEPTH.fighters + 2);
    const cocoon = this.add.image(bx, by, 'cocoon').setDepth(DEPTH.fighters + 1).setAlpha(0).setScale(0.4);
    const spinY = () => spider.y + 26;

    this.tweens.add({
      targets: spider,
      y: by - 90,
      duration: 700,
      ease: 'Quad.easeIn',
      onUpdate: drawThread,
      onComplete: () => {
        spider.play('spider_attack');
        // Jatos de teia: fios em pixel indo da aranha até pontos em volta do morcego.
        const shots = this.time.addEvent({
          delay: 110,
          repeat: 10,
          callback: () => {
            strands.clear();
            for (let i = 0; i < 3; i++) {
              const tx = bx + Phaser.Math.Between(-26, 26);
              const ty = by + Phaser.Math.Between(-30, 30);
              const steps = 10;
              for (let k = 0; k <= steps; k++) {
                const x = Math.round(Phaser.Math.Linear(spider.x, tx, k / steps) / 2) * 2;
                const y = Math.round(Phaser.Math.Linear(spinY(), ty, k / steps) / 2) * 2;
                strands.fillStyle(0x1d1a2b, 1).fillRect(x - 2, y - 2, 6, 6);
                strands.fillStyle(0xeef6f8, 1).fillRect(x, y, 2, 2);
              }
            }
          },
        });
        this.tweens.add({ targets: cocoon, alpha: 1, scale: 1, duration: 1200, ease: 'Quad.easeIn' });
        // O morcego vai sumindo dentro do casulo.
        this.time.delayedCall(650, () => {
          f.sprite.setVisible(false);
          f.setMarkersVisible(false);
        });
        this.tweens.add({ targets: cocoon, angle: { from: -8, to: 8 }, duration: 160, yoyo: true, repeat: 7, delay: 300 });
        this.time.delayedCall(1300, () => {
          shots.remove();
          strands.destroy();
          shake.stop();
          // Pisca: o casulo some e a aranha aparece no lugar, mastigando.
          this.cameras.main.flash(260, 255, 255, 255);
          this.cam2?.flash(260, 255, 255, 255);
          cocoon.destroy();
          spider.setPosition(bx, by - 10).play('spider_idle');
          drawThread();
          this.tweens.add({ targets: spider, scaleY: { from: 1, to: 0.9 }, duration: 140, yoyo: true, repeat: 6 });
          const pi = this.players.indexOf(f);
          if (f.alive) {
            f.zipping = false;
            f.body.moves = true;
            this.killFighter(f, null, 'eaten');
            f.sprite.setVisible(false);
          }
          if (pi !== -1) this.wasted(pi, 'VIROU COMIDA DE ARANHA');
          else this.popText(bx, by - 60, 'NHAC!', '#ff5c5c');
          this.tweens.add({
            targets: spider,
            y: -80,
            duration: 900,
            delay: 2000,
            ease: 'Quad.easeIn',
            onUpdate: drawThread,
            onComplete: () => {
              spider.destroy();
              thread.destroy();
            },
          });
        });
      },
    });
  }

  /**
   * Tubarão caiu na água: a água vira trampolim. Ele mergulha inclinando o focinho para
   * baixo, vira para cima e é lançado alto, mantendo o controle no ar (cai onde o jogador levar).
   */
  private sharkLeap(f: Fighter): void {
    f.zipping = true;
    const vx = f.body.velocity.x;
    f.body.setVelocity(0, 0);
    f.body.moves = false;
    this.fx('splash', f.x, this.level.waterY - 40, 0.9);
    const dir = f.facing;
    const y0 = f.sprite.y;
    // 1) Mergulho: desce inclinando o focinho alguns graus para baixo, soltando bolhas.
    this.tweens.add({ targets: f.sprite, y: y0 + 60, x: f.sprite.x + dir * 24, angle: dir * 35, duration: 360, ease: 'Quad.easeOut' });
    const bubbles = this.add
      .particles(0, 0, 'bubble', { x: { min: -14, max: 14 }, speedY: { min: -90, max: -50 }, lifespan: 500, scale: { start: 0.12, end: 0.04 }, alpha: { start: 0.8, end: 0 }, frequency: 60 })
      .setDepth(DEPTH.fighters + 0.6);
    bubbles.startFollow(f.sprite);
    // 2) No fundo, vira o focinho para cima.
    this.time.delayedCall(380, () => {
      this.tweens.add({ targets: f.sprite, angle: -dir * 30, duration: 160, ease: 'Sine.easeInOut' });
    });
    // 3) Sai da água com tudo (física normal a partir daqui).
    this.time.delayedCall(560, () => {
      bubbles.stop();
      this.time.delayedCall(600, () => bubbles.destroy());
      if (!f.alive) return;
      this.fx('splash', f.x, this.level.waterY - 40, 1.2);
      f.body.moves = true;
      f.body.reset(f.sprite.x, f.sprite.y);
      f.body.setVelocity(vx * 0.5, -SHARK_LEAP_V);
      f.zipping = false;
      this.tweens.add({ targets: f.sprite, angle: 0, duration: 520, ease: 'Sine.easeOut' });
    });
  }

  /** Estilo "wasted": a tela perde a cor por um instante e a faixa de morte aparece. */
  private wasted(pi: number, text: string, hold = 3200): void {
    const cams = [this.cameras.main, this.cam2].filter((c): c is Phaser.Cameras.Scene2D.Camera => !!c);
    for (const cam of cams) {
      const fx = cam.postFX?.addColorMatrix();
      if (!fx) continue;
      fx.grayscale(1);
      this.time.delayedCall(hold + 100, () => cam.postFX.remove(fx as unknown as Phaser.FX.Controller));
    }
    this.ui?.showWasted(pi, text, hold);
  }

  private nearestPlayer(f: Fighter): Fighter | null {
    let best: Fighter | null = null;
    for (const p of this.players) {
      if (p.alive && (!best || Math.abs(p.x - f.x) < Math.abs(best.x - f.x))) best = p;
    }
    if (this.mode !== 'coop' || !best) return best;
    // Coop: o inimigo não troca de alvo a cada quadro. Só muda se o outro estiver 60 px mais perto, depois de
    // 600 ms, e nunca no meio do golpe. (`time.now` é o do passo fixo no online: igual nos dois aparelhos.)
    const cur = this.foeAim.get(f);
    const now = this.time.now;
    if (cur?.p.alive && cur.p !== best && (f.state === 'attack' || now - cur.at < 600 || Math.abs(cur.p.x - f.x) - Math.abs(best.x - f.x) < 60)) return cur.p;
    if (cur?.p !== best) this.foeAim.set(f, { p: best, at: now });
    return best;
  }
  private foeAim = new WeakMap<Fighter, { p: Fighter; at: number }>();

  private updateHangers(): void {
    const now = this.time.now;
    for (const h of this.hangers) {
      const f = h.f;
      h.thread.clear();
      if (!f.alive) {
        h.shadow?.destroy();
        h.shadow = undefined;
        continue;
      }
      if (h.state === 'hang' || h.state === 'warn') {
        // Fio em pixel art: contorno escuro + seda clara. No aviso, o fio treme.
        const tx = Math.round(f.x) + (h.state === 'warn' ? (Math.floor(now / 40) % 2 ? 2 : -2) : 0);
        h.thread.fillStyle(0x1d1a2b, 1).fillRect(tx - 3, 60, 6, f.feet - f.def.head - 50);
        h.thread.fillStyle(0xeef6f8, 1).fillRect(tx - 1, 60, 3, f.feet - f.def.head - 50);
      }
      if (h.state === 'hang') {
        // Alguém passou por baixo? Avisa ("!", fio tremendo e sombra no chão) e depois salta.
        const target = this.players.find((p) => p.alive && Math.abs(p.x - f.x) < 110 && p.feet > f.feet + 60);
        if (target) {
          h.state = 'warn';
          h.dropAt = now + HANGER_WARN_MS;
          h.target = target;
          h.bob?.stop();
          this.popText(f.x, f.feet - 20, '!', '#ff5c5c');
          const gy = this.level.groundY(f.x) ?? FLOOR_Y;
          h.shadow = this.add.ellipse(f.x, gy - 2, 34, 10, 0x000000, 0.35).setDepth(DEPTH.deco + 1);
          this.tweens.add({ targets: h.shadow, scaleX: 1.6, scaleY: 1.4, alpha: 0.5, duration: HANGER_WARN_MS + 300 });
        }
      } else if (h.state === 'warn') {
        if (now >= (h.dropAt ?? 0)) {
          h.state = 'drop';
          this.unflipHanger(f);
          f.body.moves = true;
          f.body.setAllowGravity(true);
          const tx = h.target?.alive ? h.target.x : f.x;
          f.body.setVelocity(Math.sign(tx - f.x) * 140, 120);
        }
      } else if (h.state === 'drop') {
        h.shadow?.setX(f.x);
        // Caindo: quem estiver embaixo é esmagado (a defesa não segura ataque de cima), mas o
        // contra no instante certo vale: a aranha fica tonta e o jogador vive.
        for (const p of this.players) {
          if (!p.alive || p.invulnerable) continue;
          if (!overlap(bodyBox(f), bodyBox(p))) continue;
          if (p.parries(f.x)) {
            this.parryFx(p, f.x);
            this.guardBreak(f, Math.sign(f.x - p.x) || p.facing, p);
            h.state = 'free';
            break;
          }
          this.killFighter(p, f, 'hit');
        }
        if (f.onGround) h.state = 'free';
        if (h.state === 'free') {
          h.shadow?.destroy();
          h.shadow = undefined;
        }
      }
    }
  }

  // ---------- itens / transformação ----------

  private spawnItem(x: number, kind: ItemId, home: boolean, ttl = 0, h?: number, floorY?: number, form?: CharId, stepped = false): void {
    const floor = floorY ?? (h !== undefined ? FLOOR_Y - h * 64 : this.level.groundY(x) ?? FLOOR_Y);
    const y = floor - 24;
    const glow = this.add.ellipse(x, floor - 2, 46, 12, 0xfff7a8, 0.45).setDepth(DEPTH.items);
    const sprite = this.add.sprite(x, y, ITEM_TEXTURE[kind], 0).setDepth(DEPTH.items);
    if (kind === 'harpoon') sprite.setAngle(45);
    if (kind === 'torch') sprite.play('torch_flame');
    this.tweens.add({ targets: sprite, y: y - 8, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: glow, alpha: 0.15, duration: 700, yoyo: true, repeat: -1 });
    const prompt = noTr(this.add
      .text(x, y - 46, '', {
        fontFamily: BODY_FONT,
        fontSize: '16px',
        color: '#ffffff',
        stroke: '#10223a',
        strokeThickness: 4,
        align: 'center',
        padding: { x: 10, y: 5 },
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.fx + 1)
      .setVisible(false));
    // Item de variante: na cor dela (o "leque" do lagarto azul sai azul).
    const tint = form ? variantColor(form) : undefined;
    if (form && tint !== undefined) {
      sprite.anims.stop();
      sprite.setTexture(variantTexture(this, ITEM_TEXTURE[kind], form, 0));
      glow.setFillStyle(tint, 0.45);
    }
    // Coop: o prazo conta passos do coop (lockstep), não o relógio da cena.
    const steps = stepped && ttl ? Math.max(1, Math.round(ttl / (1000 / 60))) : undefined;
    this.items.push({ kind, sprite, glow, prompt, floor, home, active: true, respawnAt: 0, expireAt: ttl && !steps ? this.time.now + ttl : 0, form, stepsLeft: steps });
  }

  // ---------- casas: bater na porta (o morador expulsa) ou entrar (saída da fase) ----------

  private houseCd = 0;
  private prevHouseKey = true;
  private housePrompt?: Phaser.GameObjects.Text;
  private houseBubble?: SpeechBubble;
  private enteringHouse = false;
  private lastGrumpy = -1;

  private updateHouses(time: number): void {
    const p = this.players[0];
    if (!p || !this.level.houses.length) return;
    const h = p.alive && p.onGround && !this.ended && !this.cutscene && !this.enteringHouse
      ? this.level.houses.find((d) => Math.abs(p.x - d.x) < d.w / 2 + 16 && Math.abs(p.feet - d.ground) < 26)
      : undefined;
    if (!this.housePrompt) {
      this.housePrompt = noTr(this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '18px', color: '#fff7dc', stroke: '#10223a', strokeThickness: 6 }))
        .setOrigin(0.5)
        .setDepth(DEPTH.fx + 3);
    }
    if (h) {
      this.housePrompt.setText(say(h.exit ? '▲ entrar' : '▲ bater')).setPosition(h.x, h.top - 22 + Math.sin(time / 200) * 3).setVisible(true);
      // Perto da porta, "para cima" bate/entra em vez de pular (como nas escadas).
      if (p.intent.climb) p.intent = { ...p.intent, jump: false, jumpHeld: false };
    } else this.housePrompt.setVisible(false);
    // O ▲ do toque aparece na porta também (perto de escada ele já aparece).
    if (h) this.ui?.pads[0]?.showClimb(true);
    else if (!this.puzzle && !this.secrets?.climb.ladderFor(p) && !this.secrets?.climb.isClimbing) this.ui?.pads[0]?.showClimb(false);
    const press = !!(p.intent.climb || p.intent.pick);
    if (h && press && !this.prevHouseKey && time > this.houseCd) {
      this.houseCd = time + 1600;
      if (h.exit) this.enterHouse(h);
      else this.knock(h);
    }
    this.prevHouseKey = press;
  }

  /** Bate na porta: a casa treme e o morador manda o Ossian embora (cada vez uma desculpa). */
  private knock(h: HouseDoor): void {
    sfx('door');
    sfx('clack');
    this.tweens.add({ targets: h.img, x: h.img.x + 3, duration: 50, yoyo: true, repeat: 3 });
    let i = Phaser.Math.Between(0, GRUMPY_LINES.length - 1);
    if (i === this.lastGrumpy) i = (i + 1) % GRUMPY_LINES.length;
    this.lastGrumpy = i;
    const text = GRUMPY_LINES[i];
    this.time.delayedCall(280, () => {
      this.houseBubble?.close();
      const b = new SpeechBubble(this, () => ({ x: h.x, y: h.top - 6 }), text, tr('Morador'), 0x8a6a4a);
      this.houseBubble = b;
      this.time.delayedCall(speechMs(Math.max(2400, text.length * 55)), () => {
        b.close();
        if (this.houseBubble === b) this.houseBubble = undefined;
      });
    });
  }

  /** Casa de saída: a porta abre, o Ossian entra e a fase termina. */
  private enterHouse(h: HouseDoor): void {
    const p = this.players[0];
    this.enteringHouse = true;
    this.housePrompt?.setVisible(false);
    openDoor(this, h);
    sfx('door');
    p.body.setVelocity(0, 0);
    p.body.setEnable(false);
    this.tweens.add({ targets: p.sprite, x: h.x, alpha: 0, duration: 520, delay: 160 });
    this.time.delayedCall(820, () => {
      p.sprite.setAlpha(1);
      p.body.setEnable(true);
      this.storyWin('');
    });
  }

  /** Reativa os objetos fixos da fase que já foram pegos (modo história, ao renascer). */
  private restoreStoryItems(): void {
    for (const it of this.items) {
      if (!it.home || it.active) continue;
      it.active = true;
      it.sprite.setVisible(true).setAlpha(0);
      it.glow.setVisible(true);
      this.tweens.add({ targets: it.sprite, alpha: 1, duration: 400 });
    }
  }

  /**
   * Pegar é opcional: em cima do item aparece "[botão] pegar → personagem" na cor do jogador,
   * e a transformação só acontece se ele apertar o botão de pegar.
   */
  private updateItems(time: number): void {
    for (const it of this.items) {
      if (!it.active) {
        it.prompt.setVisible(false);
        if (it.home && this.mode === 'versus' && time >= it.respawnAt) {
          it.active = true;
          it.sprite.setVisible(true);
          it.glow.setVisible(true);
        }
        continue;
      }
      // Item de arremesso: pisca no fim e some.
      if (it.stepsLeft !== undefined) {
        // Coop: vence no tickItems (passo do coop); aqui só pisca nos 2 s finais.
        it.sprite.setAlpha(it.stepsLeft < 120 && Math.floor(time / 120) % 2 === 0 ? 0.3 : 1);
      } else if (it.expireAt) {
        const left = it.expireAt - time;
        const blink = left < 2000 && Math.floor(time / 120) % 2 === 0;
        it.sprite.setAlpha(blink ? 0.3 : 1);
        if (left <= 0) {
          it.active = false;
          it.sprite.setVisible(false);
          it.glow.setVisible(false);
          it.prompt.setVisible(false);
          continue;
        }
      }
      const char = it.form ?? ITEM_TO_CHAR[it.kind];
      let shown = false;
      for (let i = 0; i < this.players.length; i++) {
        const p = this.players[i];
        if (!p.alive || p.def.id === char) continue;
        if (Math.abs(p.x - it.sprite.x) > 40 || Math.abs(p.feet - it.floor) > 30) continue;
        if (p.intent.pick && p.intent.crouch && this.reserveOn) {
          // Agachar + pegar: guarda na caixa sem transformar (o que estava lá cai no chão).
          const old = this.reserves[i];
          this.setReserve(i, it.kind);
          this.popText(p.x, p.feet - 110, 'GUARDADO!', '#9fe8ff');
          this.seriesStat(i, 'items');
          sfx('pick');
          buzz(15);
          it.active = false;
          it.sprite.setVisible(false);
          it.glow.setVisible(false);
          it.prompt.setVisible(false);
          if (it.home && this.mode === 'versus') it.respawnAt = time + ITEM_RESPAWN;
          if (old) this.time.delayedCall(10, () => this.spawnItem(it.sprite.x, old, false, 9000, undefined, it.floor));
          shown = true;
          break;
        }
        if (p.intent.pick) {
          // Já transformado e caixa vazia: a forma atual vai para a reserva (como a flor no Mario).
          const had = CHAR_TO_ITEM[p.def.base ?? p.def.id];
          if (had && this.reserveOn && !this.reserves[i]) this.setReserve(i, had);
          this.seriesStat(i, 'items');
          this.transform(i, char);
          it.active = false;
          it.sprite.setVisible(false);
          it.glow.setVisible(false);
          it.prompt.setVisible(false);
          if (it.home && this.mode === 'versus') it.respawnAt = time + ITEM_RESPAWN;
          shown = true;
          break;
        }
        if (!shown) {
          it.prompt
            .setText(this.pickPrompt(pickLabel(this.devices[i]), CHARS[char].name))
            .setBackgroundColor(PLAYER_HEX[i])
            // Acima da cabeça (e da etiqueta P1) de quem está em cima do item: nunca sobre o chão
            // nem por cima de uma placa no caminho.
            .setPosition(it.sprite.x, Math.max(this.cameras.main.worldView.y + 60, it.floor - 150))
            .setVisible(true);
          shown = true;
        }
      }
      if (!shown) it.prompt.setVisible(false);
    }
    this.items = this.items.filter((it) => {
      if (it.home || it.active) return true;
      it.sprite.destroy();
      it.glow.destroy();
      it.prompt.destroy();
      return false;
    });
  }

  /** Primeira transformação: o Xamã explica. Depois, cada forma nova ganha um comentário. */
  private firstShift(p: Fighter, char: CharId): void {
    if (!hasSeen('first-shift')) {
      markSeen('first-shift');
      markSeen(`shift-${char}`);
      void this.shamanExplains(p, char);
      return;
    }
    if (hasSeen(`shift-${char}`) || !settings().quips) return;
    markSeen(`shift-${char}`);
    const text = SHIFT_QUIPS[char] ?? SHIFT_QUIPS[CHARS[char].base ?? char];
    if (!text) return;
    this.quip?.close();
    const b = new SpeechBubble(this, () => ({ x: p.x, y: p.feet - p.labelHeight - 56 }), text, SPEAKER_NAME.skull, PLAYER_TINT[0]);
    this.quip = b;
    this.time.delayedCall(speechMs(Math.max(2600, text.length * 55)), () => {
      b.close();
      if (this.quip === b) this.quip = undefined;
    });
  }

  /**
   * Prólogo: o Xamã desce na nuvem e fala do mundo, vira a criatura de lá (num estalo de fumaça
   * roxa), transforma o Ossian nela e explica como jogar. Depois volta à forma dele e vai embora.
   */
  private async prologueScene(): Promise<void> {
    const def = LEVELS[this.levelIndex];
    const pr = def.prologue;
    const sc = PROLOGUE_SCENES[def.id];
    const p = this.players[0];
    if (!pr || !sc || !p?.alive || this.mode !== 'story') return;
    // A primeira transformação acontece aqui, guiada (sem a explicação genérica depois).
    markSeen('first-shift');
    markSeen(`shift-${pr.char}`);
    this.cutscene = true;
    this.prevSkip = true;
    this.physics.world.pause();
    this.quip?.close();
    // Galeria escura: a escuridão some enquanto o Xamã fala (e volta quando ele vai embora).
    this.haunt?.setDarkVisible(false);
    p.facing = 1;
    p.sprite.setFlipX(false);
    const ride = cloudRider(this);
    const shaman = ride.shaman;
    const hx = p.x + 210;
    const hy = p.feet - 150;
    const rig = this.add.container(hx + 500, hy - 260, ride.parts).setDepth(DEPTH.fighters - 2).setAlpha(0);
    const bob = this.tweens.add({ targets: ride.parts, y: '+=6', duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    await this.tweenP({ targets: rig, x: hx, y: hy, alpha: 1, duration: 800, ease: 'Sine.easeOut' });
    // O nome da fase e a frase de abertura saem antes do primeiro balão (nunca texto sobre texto).
    this.ui?.clearBanner();
    let asShaman = true;
    const say = async (lines: Line[]) => {
      for (const line of lines) {
        if (!this.scene.isActive()) return;
        const shamanLine = line.who === 'shaman';
        const bubble = shamanLine
          ? new SpeechBubble(this, () => ({ x: rig.x, y: rig.y - 84 }), line.text, SPEAKER_NAME.shaman, 0x9b6bf0)
          : new SpeechBubble(this, () => ({ x: p.x, y: p.feet - p.labelHeight - 56 }), line.text, SPEAKER_NAME.skull, PLAYER_TINT[0]);
        if (shamanLine && asShaman) shaman.play('shaman_attack').once('animationcomplete', () => asShaman && shaman.play('shaman_idle'));
        await this.lineWait(speechMs(Math.max(2400, line.text.length * 60)));
        bubble.close();
        await this.waitP(140);
      }
    };
    // Estalo de fumaça roxa no Xamã: troca de forma.
    const poof = (to: string, feetY: number, frame: number) => {
      this.smokeBurst(rig.x, rig.y + 10, 0xb46bff, 1);
      sfx('pick');
      shaman.setTexture(to).play(to).setFlipX(to !== 'shaman_idle');
      shaman.setY(to === 'shaman_idle' ? -6 : 34 - (feetY - frame / 2));
    };
    await say(sc.before);
    const cd = CHARS[pr.char];
    asShaman = false;
    poof(`${pr.char}_idle`, cd.feetY, cd.frame);
    await this.waitP(500);
    await say(sc.self);
    if (pr.char !== 'skull') {
      // Um raio roxo do Xamã até o Ossian: a transformação dele.
      const ray = this.add.graphics().setDepth(DEPTH.fx);
      ray.lineStyle(8, 0xb46bff, 0.6).lineBetween(rig.x, rig.y, p.x, p.feet - 50);
      ray.lineStyle(3, 0xf0e0ff, 1).lineBetween(rig.x, rig.y, p.x, p.feet - 50);
      this.tweens.add({ targets: ray, alpha: 0, duration: 500, onComplete: () => ray.destroy() });
      this.transform(0, pr.char);
      await this.waitP(1100);
    }
    await say(sc.ossian);
    poof('shaman_idle', 0, 0);
    asShaman = true;
    await this.waitP(450);
    await this.tweenP({ targets: rig, x: hx + 500, y: hy - 300, alpha: 0, duration: 800, ease: 'Sine.easeIn' });
    bob.stop();
    rig.destroy();
    this.haunt?.setDarkVisible(true);
    this.physics.world.resume();
    this.cutscene = false;
  }

  /** O Xamã desce na nuvem, conversa em balões com o jogo congelado e vai embora. */
  private async shamanExplains(p: Fighter, char: CharId): Promise<void> {
    this.cutscene = true;
    this.prevSkip = true;
    this.physics.world.pause();
    this.quip?.close();
    const side = p.facing; // chega à frente da caveira
    const ride = cloudRider(this, { flip: side > 0 });
    const shaman = ride.shaman;
    const hx = p.x + side * 170;
    const hy = p.feet - 150;
    const rig = this.add.container(hx + side * 500, hy - 260, ride.parts).setDepth(DEPTH.fighters - 2).setAlpha(0);
    const bob = this.tweens.add({ targets: ride.parts, y: '+=6', duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    await this.tweenP({ targets: rig, x: hx, y: hy, alpha: 1, duration: 800, ease: 'Sine.easeOut' });

    const lines: Line[] = [...FIRST_SHIFT];
    const quip = SHIFT_QUIPS[char];
    if (quip) lines.push({ who: 'skull', side: 'left', text: quip });
    for (const line of lines) {
      if (!this.scene.isActive()) return;
      const shamanLine = line.who === 'shaman';
      const bubble = shamanLine
        ? new SpeechBubble(this, () => ({ x: rig.x, y: rig.y - 74 }), line.text, SPEAKER_NAME.shaman, 0x9b6bf0)
        : new SpeechBubble(this, () => ({ x: p.x, y: p.feet - p.labelHeight - 56 }), line.text, SPEAKER_NAME.skull, PLAYER_TINT[0]);
      if (shamanLine) shaman.play('shaman_attack').once('animationcomplete', () => shaman.play('shaman_idle'));
      await this.lineWait(speechMs(Math.max(2400, line.text.length * 60)));
      bubble.close();
      await this.waitP(140);
    }
    await this.tweenP({ targets: rig, x: hx - side * 500, y: hy - 300, alpha: 0, duration: 800, ease: 'Sine.easeIn' });
    bob.stop();
    rig.destroy();
    this.physics.world.resume();
    this.cutscene = false;
  }

  private waitP(ms: number): Promise<void> {
    return new Promise((r) => this.time.delayedCall(ms, r));
  }

  private tweenP(cfg: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((r) => this.tweens.add({ ...cfg, onComplete: () => r() }));
  }

  /** Espera o tempo da fala, ou menos se o jogador apertar para passar. */
  private lineWait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        timer.remove();
        this.input.off('pointerdown', finish);
        this.skipLine = undefined;
        resolve();
      };
      const timer = this.time.delayedCall(ms, finish);
      this.input.once('pointerdown', finish);
      this.skipLine = finish;
    });
  }

  private transform(pi: number, char: CharId): void {
    if (this.mode === 'story' && pi === 0 && char !== 'skull') this.stat('shifts');
    if (char !== 'skull') this.seriesStat(pi, 'shifts');
    const p = this.players[pi];
    sfx('pick');
    buzz(15);
    // Magia do Xamã: o corpo gira cada vez mais rápido, raios roxos sobem em espiral e,
    // no clarão do meio, quem está girando já é a outra criatura.
    this.shiftSpin(p, () => {
      p.applyChar(char);
      this.ui?.hud?.setChar(pi, char);
    }, () => {
      if (this.mode === 'story' && pi === 0 && char !== 'skull') this.firstShift(p, char);
    });
    const t = this.add
      .text(p.x, p.feet - 110, CHARS[char].name.toUpperCase() + '!', {
        fontFamily: FONT,
        fontSize: '22px',
        color: '#ffe066',
        stroke: '#10223a',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.fx);
    this.tweens.add({ targets: t, y: t.y - 40, alpha: 0, duration: 900, onComplete: () => t.destroy() });
    // Dica do poder especial.
    const tip = SHIFT_TIP[char] ?? '';
    if (tip) {
      const text = say(tip);
      const h = noTr(this.add.text(p.x, p.feet - 80, '', { fontFamily: BODY_FONT, fontSize: `${worldPx(16, this.cameras.main.zoom)}px`, color: '#ffffff', stroke: '#10223a', strokeThickness: 5 }))
        .setText(text)
        .setOrigin(0.5)
        .setDepth(DEPTH.fx);
      // Inteira na tela, mesmo com a transformação perto da borda.
      const v = this.cameras.main.worldView;
      if (v.width > h.width + 24) h.x = Phaser.Math.Clamp(p.x, v.x + h.width / 2 + 12, v.right - h.width / 2 - 12);
      this.tweens.add({ targets: h, y: h.y - 30, alpha: 0, delay: readMs(text, 1800), duration: 700, onComplete: () => h.destroy() });
    }
  }

  /** Giro da transformação: 'swap' troca a forma no meio (no clarão); 'done' roda no fim. */
  private shiftSpin(p: Fighter, swap: () => void, done: () => void): void {
    const DUR = 640;
    const PURPLE = 0xb46bff;
    const t0 = this.time.now;
    p.shiftHide = true;
    p.protect(DUR + 250);
    const src = p.sprite;
    const clone = this.add.sprite(src.x, src.y, src.texture.key, src.frame.name).setDepth(DEPTH.fighters + 1).setOrigin(src.originX, src.originY);
    if (p === this.players[this.skinSeat]) dress(clone);
    const back = this.add.graphics().setDepth(DEPTH.fighters + 0.5).setBlendMode(Phaser.BlendModes.ADD);
    const front = this.add.graphics().setDepth(DEPTH.fighters + 1.5).setBlendMode(Phaser.BlendModes.ADD);
    const glow = this.add.image(p.x, p.feet - 40, 'aura').setTint(PURPLE).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.fighters + 0.4).setAlpha(0);
    let swapped = false;
    const finish = () => {
      this.events.off('update', tick);
      this.events.off('shutdown', finish);
      [clone, back, front, glow].forEach((o) => o.active && o.destroy());
      p.shiftHide = false;
      // Se uma conversa congelar o jogo logo em seguida, o corpo já tem de aparecer.
      if (p.sprite.active) p.sprite.setAlpha(1).setVisible(true);
    };
    const tick = () => {
      const t = (this.time.now - t0) / DUR;
      if (t >= 1 || !p.alive) {
        if (!swapped && p.alive) swap();
        finish();
        if (!p.alive) return;
        // Estouro final: anel roxo e faíscas.
        const ring = this.add.ellipse(p.x, p.feet - 4, 40, 12).setStrokeStyle(5, PURPLE).setDepth(DEPTH.fighters + 2);
        this.tweens.add({ targets: ring, scaleX: 4, scaleY: 3, alpha: 0, duration: 380, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const s = this.add.image(p.x, p.feet - 44, 'spark').setTint(i % 2 ? PURPLE : 0xe8d4ff).setDepth(DEPTH.fighters + 3).setScale(0.5).setBlendMode(Phaser.BlendModes.ADD);
          this.tweens.add({ targets: s, x: p.x + Math.cos(a) * 80, y: p.feet - 44 + Math.sin(a) * 64, alpha: 0, scale: 0.1, duration: 420, ease: 'Quad.easeOut', onComplete: () => s.destroy() });
        }
        done();
        return;
      }
      if (!swapped && t >= 0.5) {
        swapped = true;
        swap();
        this.cameras.main.flash(90, 190, 130, 255);
      }
      // O clone copia o corpo de verdade (posição, quadro e forma) e gira no lugar.
      const phase = t * t * Math.PI * 9; // acelera
      const turn = Math.cos(phase);
      clone
        .setTexture(src.texture.key, src.frame.name)
        .setOrigin(src.originX, src.originY)
        .setPosition(src.x, src.y - Math.sin(t * Math.PI) * 14)
        .setFlipX(src.flipX !== turn < 0)
        .setScale(Math.abs(src.scaleX) * Math.max(0.12, Math.abs(turn)), src.scaleY * (1 + Math.sin(t * Math.PI) * 0.08));
      const flash = Math.abs(t - 0.5) < 0.1;
      if (flash) clone.setTintFill(0xf0dcff);
      else clone.setTint(Phaser.Display.Color.GetColor(255 - 60 * Math.sin(t * Math.PI), 255 - 110 * Math.sin(t * Math.PI), 255));
      glow.setPosition(p.x, p.feet - 44).setAlpha(Math.sin(t * Math.PI) * 0.9).setScale(1.2 + Math.sin(t * Math.PI) * 0.5, 1.5);
      // Três raios em espiral subindo dos pés à cabeça; a parte de trás fica atrás do corpo.
      back.clear();
      front.clear();
      const head = Math.max(90, p.labelHeight);
      const N = 9;
      for (let k = 0; k < 3; k++) {
        const base = phase * 1.3 + (k * Math.PI * 2) / 3;
        let px = 0;
        let py = 0;
        for (let i = 0; i <= N; i++) {
          const u = i / N;
          const ang = base + u * Math.PI * 2.2;
          const R = (26 + 30 * Math.sin(u * Math.PI)) * (0.6 + 0.6 * Math.sin(t * Math.PI));
          const x = p.x + Math.cos(ang) * R + Phaser.Math.Between(-5, 5);
          const y = p.feet - u * (head + 18) + Phaser.Math.Between(-4, 4);
          if (i > 0) {
            const g = Math.sin(ang) > 0 ? front : back;
            g.lineStyle(7, PURPLE, 0.5).lineBetween(px, py, x, y);
            g.lineStyle(3, 0xf3e6ff, 0.95).lineBetween(px, py, x, y);
          }
          px = x;
          py = y;
        }
      }
    };
    this.events.on('update', tick);
    this.events.once('shutdown', finish);
    tick();
  }

  // ---------- fim de fase ----------

  /**
   * Conta uma morte no modo história e atualiza as vidas. Devolve true se acabaram as vidas
   * (a fase recomeça do início, sem a visual novel).
   */
  countStoryDeath(delay = 700): boolean {
    if (LEVELS[this.levelIndex].village) {
      // Jogo da vila: sem vidas, a tentativa acaba e o prêmio é o que já se fez.
      if (this.ended) return true;
      this.ended = true;
      this.time.delayedCall(delay, () => this.villageEnd(false));
      return true;
    }
    const dd = LEVELS[this.levelIndex].dungeon;
    const rn = dd ? getRun() : undefined;
    if (dd && rn) {
      // Dungeon: cada queda tira corações; sem corações, a run acaba (e perde tudo).
      this.deaths++;
      rn.hearts = Math.max(0, rn.hearts - dd.dmg);
      this.ui?.setHearts(rn.hearts, rn.maxHearts);
      saveRun();
      if (rn.hearts > 0) return false;
      this.ended = true;
      rn.over = 'lose';
      saveRun();
      this.time.delayedCall(delay, () => {
        this.wasted(0, 'A DUNGEON TE DERROTOU', 3000);
        this.time.delayedCall(3200, () => this.scene.start('dungeon', {}));
      });
      return true;
    }
    this.deaths++;
    // Oficina "sem morrer": a primeira morte já perde o desafio (a fase recomeça).
    if (this.makerEvent('death')) return true;
    const limit = deathLimit(this.levelIndex);
    this.ui?.setLives(livesLeft(limit, this.livesUsed), limit - 1);
    if (this.livesUsed < limit) return false;
    this.ended = true;
    this.time.delayedCall(delay, () => {
      this.wasted(0, 'A FASE RECOMEÇA', 3000);
      this.time.delayedCall(3200, () => this.restartMatch());
    });
    return true;
  }

  // ---------- fases de outros tipos ----------

  /** Martelada no chão: treme, levanta poeira, quebra pedras de ouro e atordoa quem está perto. */
  private pound(f: Fighter): void {
    this.cameras.main.shake(220, 0.01);
    sfx('boom');
    for (const s of [-70, -40, 40, 70]) this.fx('dust', f.x + s, f.feet - 6, Math.abs(s) > 50 ? 0.8 : 1.2);
    this.puzzle?.pound(f);
    for (const e of this.enemies) {
      if (e.f.alive && Math.abs(e.f.x - f.x) < 150 && Math.abs(e.f.feet - f.feet) < 60) e.f.stun(1400);
    }
  }

  /** Corrida e tiro: segurar ATACAR solta ossos retos; inimigos chegam pela frente em ondas. */
  private updateGun(time: number): void {
    const g = LEVELS[this.levelIndex].gun;
    if (!g || this.mode !== 'story' || this.ended || this.cutscene) return;
    const p = this.players[0];
    if (p.alive && p.intent.attackHeld && time >= this.nextGunShot && !p.zipping) {
      this.nextGunShot = time + 170;
      const s = this.add.sprite(p.x + p.facing * 34, p.feet - p.labelHeight * 0.55, 'bone').setDepth(DEPTH.projectiles).setScale(0.8).play('bone');
      this.projectiles.push({ sprite: s, gravity: 0, owner: p, vx: 860 * p.facing, vy: 0, life: 1.2, bounced: false });
      sfx('attack');
    }
    if (time >= this.nextGunSpawn && p.alive) {
      // LD5-08: no 1º cenário a onda pode vir mais espaçada (a tela que ensina).
      this.nextGunSpawn = time + (this.screen === 0 && g.first ? g.first : g.every);
      const near = this.enemies.filter((e) => e.f.alive && Math.abs(e.f.x - p.x) < W).length;
      const x = this.camX + this.halfView + 30;
      const ground = this.level.groundY(x);
      if (near < 6 && ground !== null && x < this.level.width - 80) {
        const f = this.spawnEnemy(pickOne(g.spawns), x, ground);
        f.facing = -1;
        if (LEVELS[this.levelIndex].retro) f.sprite.setTint(0xffffff);
      }
    }
  }

  /** Desenho perdido de 1930: preto e branco, contraste alto, vinheta, grão e riscos de película. */
  private setupRetro(): void {
    const cam = this.cameras.main;
    const fx = cam.postFX?.addColorMatrix();
    fx?.grayscale(1);
    fx?.contrast(0.35, true);
    cam.postFX?.addVignette(0.5, 0.5, 0.9, 0.45);
    const grain = this.add.tileSprite(0, 0, W, H, 'film_grain').setOrigin(0).setScrollFactor(0).setDepth(DEPTH.fx + 9).setAlpha(0.5);
    const scratches = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.fx + 9);
    this.time.addEvent({
      delay: 70,
      loop: true,
      callback: () => {
        grain.tilePositionX = Phaser.Math.Between(0, 256);
        grain.tilePositionY = Phaser.Math.Between(0, 256);
        grain.setAlpha(Phaser.Math.FloatBetween(0.35, 0.6));
        scratches.clear();
        for (let i = 0; i < 2; i++) {
          if (Math.random() < 0.5) continue;
          const x = Phaser.Math.Between(0, W);
          scratches.fillStyle(Math.random() < 0.5 ? 0xffffff : 0x000000, 0.35).fillRect(x, 0, 2, H);
        }
        // Tremido de projetor.
        cam.setAlpha(Math.random() < 0.06 ? 0.85 : 1);
      },
    });
  }

  /** Item secreto escondido na fase (rolo de filme). */
  private placeSecret(sec: { id: string; at: [number, number, number] }): void {
    const [sc, t, h] = sec.at;
    const x = this.level.tileX(sc, t);
    const y = FLOOR_Y - h * TILE - 44;
    const reel = this.add.image(x, y, 'film_reel').setDepth(DEPTH.items);
    this.tweens.add({ targets: reel, angle: 360, duration: 3000, repeat: -1 });
    this.tweens.add({ targets: reel, y: y - 8, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const ev = this.time.addEvent({
      delay: 100,
      loop: true,
      callback: () => {
        const p = this.players[0];
        if (!p.alive || Math.abs(p.x - x) > 40 || Math.abs(p.feet - 40 - y) > 60) return;
        ev.remove();
        findSecret(sec.id);
        sfx('pick');
        buzz(15);
        reel.destroy();
        this.popText(x, y - 60, 'ROLO DE FILME!', '#ffe066');
        this.time.delayedCall(700, () => this.popText(p.x, p.feet - 200, 'Uma fase secreta apareceu no mapa...', '#d8d0c0'));
      },
    });
  }

  /** Voo: a caveira some do chão e passa a voar montada no morcego. */
  private setupShmup(): void {
    const p = this.players[0];
    p.sprite.setVisible(false);
    p.setMarkersVisible(false);
    p.body.setEnable(false);
    this.shmup = new ShmupSystem({
      scene: this,
      width: this.level.width,
      intent: () => this.players[0].intent,
      halfView: () => this.halfView,
      top: 70,
      bottom: 560,
      color: PLAYER_TINT[0],
      died: (x, y) => {
        deaths().add(LEVELS[this.levelIndex].id, x, y, 'hit');
        return this.countStoryDeath(1200);
      },
      win: () => this.storyWin(LEVELS[this.levelIndex].winText ?? 'Céu limpo!'),
      popText: (x, y, text, color) => this.popText(x, y, text, color),
      boss: LEVELS[this.levelIndex].shmupBoss,
      pact: getPact(),
      level: LEVELS[this.levelIndex].id,
      ember: !!LEVELS[this.levelIndex].ember,
      bar: () => this.ui,
      device: this.devices[0],
    });
    // Depois da frase de abertura (nunca por cima dela).
    this.shmup.hint(this.openMs(LEVELS[this.levelIndex]) + 400);
    if (LEVELS[this.levelIndex].shmupBoss === 'imp' || LEVELS[this.levelIndex].shmupDay) return; // voo de dia
    // Noite: céu escurecido e estrelas piscando.
    this.add.rectangle(0, -400, W, H + 800, 0x0b1030, 0.55).setOrigin(0).setScrollFactor(0, 1).setDepth(DEPTH.clouds + 0.5);
    this.nightSky(DEPTH.clouds + 0.6);
  }

  /** Céu da noite: 40 estrelas piscando e a lua, presos à tela na horizontal (voo e luz da Oficina). */
  private nightSky(depth: number): void {
    const rng = new Phaser.Math.RandomDataGenerator(['night']);
    for (let i = 0; i < 40; i++) {
      const st = this.add.image(rng.between(0, W), rng.between(20, 420), 'spark').setScale(rng.realInRange(0.15, 0.3)).setTint(0xfff7dc).setScrollFactor(0, 1).setDepth(depth);
      this.tweens.add({ targets: st, alpha: 0.2, duration: rng.between(500, 1400), yoyo: true, repeat: -1 });
    }
    const moon = this.add.graphics().setScrollFactor(0, 1).setDepth(depth);
    moon.fillStyle(0xfff7dc, 0.18).fillCircle(W - 220, 150, 90);
    moon.fillStyle(0xf4f0d0, 1).fillCircle(W - 220, 150, 56);
    moon.fillStyle(0xd8d0b0, 1).fillCircle(W - 238, 136, 10).fillCircle(W - 200, 170, 7);
  }

  /**
   * Luz da fase (item 8 da Oficina): véu de cor por cima do cenário e dos lutadores (abaixo dos
   * textos do jogo e do HUD, que é outra cena). Grande e preso à câmera: cobre a tela com qualquer
   * zoom (retrato, tela dividida). Noite: as estrelas e a lua do voo, no céu.
   */
  private setupLight(def: Record<string, unknown>): void {
    const l = LIGHTS[levelMood(def).light];
    if (l.color === undefined) return;
    this.add.rectangle(W / 2, H / 2, W * 6, H * 6, l.color, l.alpha ?? 0.3).setScrollFactor(0).setDepth(DEPTH.fx + 1);
    if (l.stars) this.nightSky(DEPTH.clouds + 0.6);
  }

  /** Id de inimigo que o jogo conhece (o resto vira goblin): gatilhos e baús da Oficina. */
  private knownFoe(id: string): EnemyId {
    const ok = (id in CHARS && id !== 'skull' && id !== 'villager') || !!variantOf(id) || id === 'wing' || id === 'wing_fast' || id === 'wing_elite';
    return (ok ? id : 'goblin') as EnemyId;
  }

  /**
   * Combinações (item 12): asas (o corpo perde a gravidade e paira; o 1º golpe gasta a camada extra
   * de armadura e derruba as asas) e item carregado (pequeno, sobre a cabeça; cai ao derrotá-lo).
   */
  private setupCombo(e: GameScene['enemies'][number], wings: boolean, carry?: ItemId, groundFeet?: number): void {
    const f = e.f;
    // Chão real onde ele nasceu (logo após criar, `f.feet` ainda não assentou no chão).
    const floor = groundFeet ?? this.level.groundY(f.x) ?? FLOOR_Y;
    makeComboArt(this);
    if (wings && !e.wing) {
      const d = DEPTH.fighters - 0.1;
      // A fase do voo é regra (entra na velocidade): pelo índice do inimigo, nada de sorteio.
      e.wing = { base: floor, phase: (Math.max(0, this.enemies.indexOf(e)) * 0.73) % 2, l: this.add.image(f.x, f.feet, 'combo_wing').setOrigin(1, 0.7).setDepth(d), r: this.add.image(f.x, f.feet, 'combo_wing').setOrigin(1, 0.7).setFlipX(true).setDepth(d) };
      e.wing.r.setOrigin(0, 0.7);
      f.armor += 1;
      f.body.setAllowGravity(false);
      // A IA só anda onde há chão na altura dos pés: voando, todo passo é seguro.
      const air = Object.create(this.level) as Level;
      air.groundY = () => f.feet;
      e.ai = new EnemyAI(f, this.foeTarget(f), air, abilityOf(f.def.id as EnemyId), variantOf(f.def.id)?.mound);
    }
    if (carry && !e.carry) e.carry = { kind: carry, img: this.add.image(f.x, f.feet, ITEM_TEXTURE[carry], 0).setScale(0.6).setDepth(DEPTH.fighters + 0.3) };
  }

  /** Primeiro golpe num voador: as asas caem (penas) e ele volta a andar no chão. */
  private dropWings(f: Fighter): void {
    const e = this.enemies.find((x) => x.f === f);
    const w = e?.wing;
    if (!e || !w) return;
    e.wing = undefined;
    for (const img of [w.l, w.r]) {
      this.tweens.add({ targets: img, y: img.y + 70, angle: img === w.l ? -50 : 50, alpha: 0, duration: 600, ease: 'Quad.easeIn', onComplete: () => img.destroy() });
    }
    this.smokeBurst(f.x, f.feet - f.def.head * 0.6, 0xf4f0e6, 0.6);
    f.body.setAllowGravity(true);
    e.ai = new EnemyAI(f, this.foeTarget(f), this.level, abilityOf(f.def.id as EnemyId), variantOf(f.def.id)?.mound);
  }

  /** Voo, asinhas batendo e item carregado seguindo o inimigo (chamado a cada quadro). */
  private updateCombos(): void {
    const now = this.time.now;
    const p0 = this.players[0];
    for (const e of this.enemies) {
      const f = e.f;
      if (e.wing) {
        const w = e.wing;
        if (f.alive) {
          const swoop = !!p0?.alive && Math.abs(p0.x - f.x) < WING_SWOOP_DX && f.intent.move === 0;
          f.body.setVelocityY(hoverVy(f.feet, hoverFeet(w.base, this.level.groundY(f.x), now, w.phase, swoop)));
        }
        const flap = 0.55 + 0.45 * Math.abs(Math.sin(now / 90 + w.phase));
        const y = f.feet - f.def.head * 0.75;
        const vis = f.alive && f.sprite.visible;
        w.l.setPosition(f.x - 10, y).setScale(1, flap).setVisible(vis).setAlpha(f.sprite.alpha);
        w.r.setPosition(f.x + 10, y).setScale(1, flap).setVisible(vis).setAlpha(f.sprite.alpha);
      }
      if (e.carry) e.carry.img.setPosition(f.x, f.feet - f.def.head - 22).setVisible(f.alive && f.sprite.visible).setAlpha(f.sprite.alpha);
    }
  }

  /** Baús (item 12): o herói encosta, a tampa sobe e sai o inimigo (uma vez por partida). */
  private setupChests(def: Record<string, unknown>): void {
    const list = levelChests(def);
    if (!list.length) return;
    makeComboArt(this);
    for (const c of list) {
      const x = this.level.tileX(c.screen, c.tile);
      const feet = FLOOR_Y - c.h * TILE;
      const base = this.add.image(x, feet + 2, 'chest_base').setOrigin(0.5, 1).setDepth(DEPTH.items - 0.1);
      const lid = this.add.image(x, feet + 2 - base.height, 'chest_lid').setOrigin(0.5, 1).setDepth(DEPTH.items - 0.05);
      this.chests.push({ x, feet, e: c.e, w: !!c.w, base, lid, open: false });
    }
  }

  private updateChests(): void {
    const p = this.players[0];
    if (!p?.alive || this.ended || this.cutscene) return;
    for (const c of this.chests) {
      if (c.open || !chestNear(p.x, p.feet, c.x, c.feet)) continue;
      c.open = true;
      this.tweens.add({ targets: c.lid, y: c.lid.y - 46, angle: -28, alpha: 0, duration: 520, ease: 'Quad.easeOut' });
      this.smokeBurst(c.x, c.feet, 0xd8b040, 0.8);
      sfx('clack');
      this.spawnEnemy(this.knownFoe(c.e), c.x, c.feet, c.w);
    }
  }

  /** Gatilhos de área (item 10): só o jogador 0 dispara; recomeçar a fase cria tudo de novo. */
  private setupAreaTriggers(def: Record<string, unknown>): void {
    const list = levelTriggers(def);
    if (!list.length) return;
    makeLockGate(this);
    makeFloatPlank(this);
    this.areaTriggers = new AreaTriggers(
      {
        scene: this,
        level: this.level,
        player: () => this.players[0],
        spawnEnemy: (id, x, feet) => void this.spawnEnemy(this.knownFoe(id), x, feet),
        sign: (text) => this.ui?.signText(text, readMs(text)),
        sfx: (k) => sfx(k),
      },
      list,
    );
  }

  /** Correntes de vento: colunas translúcidas com riscos subindo. */
  private setupWinds(list: Array<[number, number, number]>): void {
    for (const [sc, tile, w] of list) {
      const x0 = sc * W + tile * TILE;
      const x1 = x0 + w * TILE;
      this.winds.push([x0, x1]);
      // Corrente de vento: só um véu fraco perto do chão, que some ao subir (nada de faixa lisa
      // atravessando o HUD), uma grade de respiro com contorno no chão e riscos pixelados subindo.
      const ground = this.level.groundY((x0 + x1) / 2);
      // Sobre um vão, o véu começa na água (e não há grade de respiro no ar).
      const gy = ground ?? WATER_Y;
      const veil = this.add.graphics().setDepth(DEPTH.deco);
      for (let k = 0; k < 8; k++) {
        const y = gy - (k + 1) * 46;
        if (y < 150) break;
        veil.fillStyle(0xdff6ff, 0.14 - k * 0.016).fillRect(x0 + 6, y, x1 - x0 - 12, 46);
      }
      const vent = this.add.graphics().setDepth(DEPTH.deco + 0.4).setVisible(ground != null);
      vent.fillStyle(0x1d1a2b, 1).fillRect(x0 + 2, gy - 12, x1 - x0 - 4, 14);
      vent.fillStyle(0x7a8aa0, 1).fillRect(x0 + 6, gy - 9, x1 - x0 - 12, 8);
      for (let x = x0 + 12; x < x1 - 10; x += 12) vent.fillStyle(0x1d1a2b, 1).fillRect(x, gy - 9, 3, 8);
      // (Mostra onde o vento sobe: não muda com a opção de partículas.)
      solid(this.add.particles(0, 0, 'streak', {
          x: { min: x0 + 8, max: x1 - 8 },
          y: { min: 440, max: 520 },
          speedY: { min: -520, max: -380 },
          lifespan: 900,
          scaleX: 0.25,
          scaleY: { start: 1.4, end: 0.6 },
          rotate: 90,
          alpha: { start: 0.7, end: 0 },
          frequency: 60,
        }))
        .setDepth(DEPTH.deco + 0.5);
    }
  }

  private updateWinds(dt: number): void {
    if (!this.winds.length) return;
    for (const p of this.players) {
      if (!p.alive || p.zipping) continue;
      const vy = p.body.velocity.y;
      const inWind = this.winds.some(([a, b]) => p.x > a && p.x < b) && p.feet > 150;
      if (inWind) p.body.setVelocityY(Math.max(vy - 2600 * dt, -460));
      // Planar: segurando pulo no ar, a queda fica lenta.
      else if (!p.onGround && p.intent.jumpHeld && vy > 80) p.body.setVelocityY(80);
    }
  }

  /** Inimigos vivos num cenário. */
  private enemiesIn(screen: number): number {
    return this.enemies.filter((e) => e.f.alive && this.level.screenOf(e.f.x) === screen).length;
  }

  /** Fases "limpe a área": barreira de fogo na borda até não sobrar inimigo no cenário. */
  private updateLockWall(): void {
    const def = LEVELS[this.levelIndex];
    if (this.mode !== 'story' || !def.clearToAdvance) return;
    const last = this.level.screenCount - 1;
    const locked = this.screen < last && this.enemiesIn(this.screen) > 0 ? this.screen : -1;
    if (locked === this.lockedScreen) return;
    if (this.lockedScreen !== -1 && locked === -1) {
      this.popText(this.players[0].x, this.players[0].feet - 170, 'ÁREA LIMPA!', '#9dffb0');
      const w = this.lockWall;
      // O portão afunda no chão (com poeira) em vez de só sumir.
      if (w) this.tweens.add({ targets: w, y: w.y + 300, alpha: 0, duration: 520, ease: 'Quad.easeIn', onComplete: () => w.destroy() });
      this.lockWall = undefined;
    }
    this.lockedScreen = locked;
    if (locked === -1) return;
    // Barreira: portão de paliçada com cadeado de caveira, assentado no chão (afunda quando a área
    // fica limpa), e um véu mágico fraco acima dele (não dá para pular por cima).
    this.lockWall?.destroy();
    makeLockGate(this);
    const x = (locked + 1) * W - 34;
    const ground = this.level.groundY(x - 40) ?? FLOOR_Y;
    const veil = this.add.rectangle(0, -150, 46, 700, 0xb02a2a, 0.12).setOrigin(0.5, 1);
    this.tweens.add({ targets: veil, alpha: 0.05, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const gate = this.add.image(0, 0, 'lock_gate').setOrigin(0.5, 1);
    const shade = this.add.ellipse(0, 2, 90, 14, 0x10223a, 0.35);
    const items: Phaser.GameObjects.GameObject[] = [veil, shade, gate];
    this.lockWall = this.add.container(x, ground + 4, items).setDepth(DEPTH.fighters + 1);
    // Brota do chão (cresce a partir da base).
    gate.setScale(1, 0);
    this.tweens.add({ targets: gate, scaleY: 1, duration: 380, ease: 'Back.easeOut' });
    const d = this.add.sprite(x, ground - 10, 'dust').setScale(1.6).setDepth(DEPTH.fx).play('dust');
    d.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => d.destroy());
  }

  /** Arena do chefe: ao entrar, o portão fecha atrás e o chefe aparece. */
  private updateBossArena(time: number, dt: number): void {
    const def = LEVELS[this.levelIndex];
    if (this.mode !== 'story' || !def.boss) return;
    const p = this.players[0];
    const last = this.level.screenCount - 1;
    if (!this.bossStarted && this.screen === last && !this.transitioning && p.alive && p.x > last * W + 220) {
      this.bossStarted = true;
      // A faixa PERIGO vai cobrir o meio da tela: fecha o balão aberto e segura a fila de falas.
      this.quip?.close();
      this.quip = undefined;
      this.bossWarnUntil = time + 4200;
      this.beatBusyUntil = Math.max(this.beatBusyUntil, time + 4200);
      const a = last * W;
      // Portão desce atrás do jogador: a mesma paliçada em pixel art das barreiras, em ferro.
      makeLockGate(this);
      const gx = a + 34;
      const gGround = this.level.groundY(gx) ?? FLOOR_Y;
      const gate = this.add.image(gx, gGround - 600, 'lock_gate').setOrigin(0.5, 1).setTint(0xa8b0c4).setDepth(DEPTH.fighters + 1);
      this.tweens.add({ targets: gate, y: gGround + 4, duration: 420, ease: 'Bounce.easeOut' });
      this.cameras.main.shake(200, 0.006);
      this.checkpointX = a + 160;
      // R4-06: o rei é o pico (GDD §7). No Fácil e no Padrão, o portão devolve as vidas da antessala.
      if (getDifficulty() !== 'hard' && !def.dungeon && !this.makerUid && this.livesUsed > 0) {
        const limit = deathLimit(this.levelIndex);
        if (limit !== Infinity) {
          this.deaths = 0;
          this.wounds = 0;
          this.ui?.setLives(livesLeft(limit, 0), limit - 1);
          this.popText(p.x, p.feet - 170, tr('+VIDAS'), '#9fffb0');
        }
      }
      const host = {
        scene: this as Phaser.Scene,
        player: () => this.players[0],
        x0: a + 50,
        x1: a + W - 10,
        floor: FLOOR_Y,
        ceiling: 30,
        killPlayer: () => this.killFighter(this.players[0], null, 'hit'),
        rootPlayer: (ms: number) => this.rootPlayer(ms),
        spawnEnemy: (char: CharId, x: number, feet: number) => this.spawnEnemy(char, x, feet),
        removeEnemy: (f: Fighter) => this.dismissEnemy(f),
        freeze: (on: boolean) => {
          this.cutscene = on;
          if (on) this.players[0].body.setVelocityX(0);
        },
        bar: () => this.ui,
        allies: () => this.allies,
        teleport: () => this.finaleTeleport(),
        // O rei chega depois da entrada e da fala do Xamã (sem cobrir os avisos).
        onFightStart: () => this.spawnFinaleAlly(),
        defeated: (text?: string) => this.storyWin(text ?? def.winText ?? 'Chefe derrotado!'),
        say: async (anchor: () => { x: number; y: number }, text: string, name: string, color: number) => {
          if (!this.scene.isActive() || this.ended) return;
          // Abaixo das barras de vida do chefe.
          const low = () => {
            const a = anchor();
            return { x: a.x, y: Math.max(a.y, this.cameras.main.worldView.y + 250) };
          };
          const b = new SpeechBubble(this, low, text, name, color);
          await this.lineWait(speechMs(Math.max(2400, text.length * 60)));
          b.close();
          await this.waitP(140);
        },
        choose: (title: string, options: string[]) => this.ui?.choose(title, options) ?? Promise.resolve(0),
        push: (vx: number) => {
          const pl = this.players[0];
          if (pl.alive && pl.body.blocked.down) pl.knockback(Math.sign(vx), Math.abs(vx));
        },
      };
      const k = def.boss.kind;
      if (k === 'sharkking') {
        // Arena da maré: bacia de areia no meio (tiles 4 a 15), plataformas altas nos lados.
        this.boss = new SharkKingBoss(host, {
          basin: [a + 4 * TILE + 20, a + 16 * TILE - 20],
          sideFeet: FLOOR_Y - 2 * TILE,
          high: 92,
          setTide: (px) => this.sea?.setTide(px),
          waterY: () => this.level.waterY,
          addLedge: (x, top, w) => {
            const zone = this.add.zone(x, top + 8, w, 16);
            this.physics.add.existing(zone, true);
            const body = zone.body as Phaser.Physics.Arcade.StaticBody;
            body.checkCollision.down = false;
            body.checkCollision.left = false;
            body.checkCollision.right = false;
            this.level.ground.add(zone);
            return () => zone.active && zone.destroy();
          },
        });
      } else if (k === 'shaman') {
        this.boss = new ShamanBoss(host, this.finalePhase);
      }
      else if (k === 'gnollking') this.boss = new GnollKingBoss(host);
      else if (k === 'gnomeking') this.boss = new GnomeKingBoss(host);
      else if (k === 'goblinking') this.boss = new GoblinKingBoss(host);
      else if (k === 'lizardking') this.boss = new LizardKingBoss(host);
      else if (k === 'merchant') this.boss = new MerchantBoss(host);
      else this.boss = k === 'minotaur' ? new MinotaurBoss(host) : k === 'spider' ? new SpiderQueenBoss(host) : new PrincesBoss(host, (pact) => setPact(pact));
      playMusic(k === 'shaman' ? 'final' : 'boss', k === 'shaman' ? undefined : def.id);
      // Luta final: três mundos por etapa da música.
      if (k === 'shaman') setMusicStage(Math.floor(this.finalePhase / 3));
      void this.boss.intro();
    }
    const bossHp = this.boss?.hp ?? 0;
    this.boss?.update(time, dt);
    // SEN5-03: o acerto no chefe também pesa (o golpe final já tem a pausa dele).
    const hitter = this.players[0];
    if (this.boss && this.boss.hp > 0 && this.boss.hp < bossHp && hitter?.activeHitBox()) this.hitStop(HIT_STOP.boss, hitter, hitter);
  }

  /** Teia (ou rede) prendendo o jogador: segue o corpo até soltar. */
  private updateRoot(time: number): void {
    if (!this.rootWeb) return;
    const p = this.players[0];
    if (time >= this.rootedUntil || !p?.alive) {
      this.rootWeb.destroy();
      this.rootWeb = undefined;
    } else this.rootWeb.setPosition(p.x, p.feet - 32);
  }

  private rootPlayer(ms: number, tex = 'web_ball', text = 'PRESO!'): void {
    this.rootedUntil = this.time.now + ms;
    this.rootWeb?.destroy();
    const p = this.players[0];
    // Atrás de quem está preso: a pose dele e o golpe que vem continuam à vista.
    this.rootWeb = this.add.image(p.x, p.feet - 32, tex).setScale(tex === 'web_ball' ? 2 : 1.6).setAlpha(0.6).setDepth(DEPTH.fighters - 0.5);
    this.popText(p.x, p.feet - 150, text, '#ffffff');
  }

  /** "Ilhas da Maré 3": a área e o número da fase dentro dela. */
  private levelTag(): string {
    if (this.makerUid) return 'Oficina';
    const a = areaOfLevel(this.levelIndex);
    if (LEVELS[this.levelIndex].trial) return 'Prova de domínio';
    if (!a) return `Fase ${this.levelIndex + 1}`;
    if (LEVELS[this.levelIndex].bonus) return `${areaTitle(a).name} · Área bônus`;
    return `${areaTitle(a).name} ${a.levels.indexOf(LEVELS[this.levelIndex].id) + 1}`;
  }

  /** Final: o corpo de aldeão (não troca de forma com itens). */
  /** Luta final: a caveira vira um lacaio do mundo da vez (com o giro roxo, na chegada). */
  private becomeMinion(p: Fighter, spin: boolean): void {
    if (!p.alive) return;
    const id = FINALE_WORLDS[this.finalePhase].minion();
    if (!spin) {
      p.applyChar(id, p.feet);
      this.ui?.hud?.setChar(0, id);
      return;
    }
    this.shiftSpin(p, () => {
      p.applyChar(id, p.feet);
      this.ui?.hud?.setChar(0, id);
    }, () => undefined);
  }

  /** O rei do mundo da vez aparece numa nuvem roxa e luta ao lado da caveira. */
  private spawnFinaleAlly(): void {
    if (this.ended || !this.boss) return;
    const w = FINALE_WORLDS[this.finalePhase];
    makeFinaleAllies(this);
    const p = this.players[0];
    const x = Phaser.Math.Clamp(p.x - 90, 80, this.level.width - 80);
    const f = new Fighter(this, x, FLOOR_Y, allyId(w), 0, 'enemy');
    f.facing = 1;
    f.protect(1e12);
    f.onProjectile = (ff) => this.spawnProjectile(ff);
    this.physics.add.collider(f.sprite, this.level.ground);
    // O alvo do rei é um "fantasma" invisível que acompanha o Xamã.
    const anchor = new Fighter(this, this.boss.x, FLOOR_Y, 'villager', 1, 'enemy');
    anchor.sprite.setVisible(false).setActive(false);
    anchor.body.setAllowGravity(false).setEnable(false);
    anchor.protect(1e12);
    this.bossAnchor = anchor;
    const follow = () => {
      if (this.boss && anchor.sprite.scene) anchor.sprite.setPosition(this.boss.x, this.boss.feet - 60);
    };
    this.events.on('update', follow);
    this.events.once('shutdown', () => this.events.off('update', follow));
    this.enemies.push({ f, ai: new EnemyAI(f, () => anchor, this.level) });
    this.allies.push(f);
    this.smokeBurst(x, FLOOR_Y, w.color, 1.2);
    // Tamanho de chefe: um "boneco" maior copia o desenho do rei quadro a quadro; o corpo de
    // verdade (colisão e golpes) continua o mesmo, só invisível.
    const big = this.add.sprite(f.x, f.feet, f.sprite.texture.key).setDepth(DEPTH.fighters - 0.1);
    f.sprite.setAlpha(0);
    const glow = this.add.image(f.x, f.feet - 60, 'aura').setTint(w.color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35).setDepth(DEPTH.fighters - 0.2);
    const sync = () => {
      if (!big.active) return;
      if (!f.sprite.active) {
        big.destroy();
        glow.destroy();
        return;
      }
      f.sprite.setAlpha(0);
      const d = f.def;
      big
        .setTexture(f.sprite.texture.key, f.sprite.frame.name)
        .setOrigin(0.5, d.feetY / d.frame)
        .setPosition(f.x, f.feet)
        .setFlipX(f.sprite.flipX)
        .setAngle(f.sprite.angle)
        .setScale(w.size);
      glow.setPosition(f.x, f.feet - d.head * 0.6).setScale(w.size * 1.2, w.size * 1.4);
    };
    this.events.on('update', sync);
    this.events.once('shutdown', () => this.events.off('update', sync));
    // Golpe especial do rei, de tempos em tempos: salta sobre o Xamã e cai com tudo.
    const special = () => {
      const bo = this.boss;
      if (!bo || this.ended || !f.alive || this.cutscene || !this.bossFighting()) return;
      const dir = Math.sign(bo.x - f.x) || 1;
      f.facing = dir as 1 | -1;
      f.body.setVelocity(dir * Math.min(520, Math.abs(bo.x - f.x) * 1.4), -620);
      big.setTintFill(0xffffff);
      this.time.delayedCall(100, () => big.active && big.clearTint());
      const tag = this.add.text(f.x, f.feet - 150, `${w.special}!`, { fontFamily: FONT, fontSize: '24px', color: '#ffe066', stroke: '#10223a', strokeThickness: 7 }).setOrigin(0.5).setDepth(DEPTH.fx + 2);
      this.tweens.add({ targets: tag, y: tag.y - 40, alpha: 0, duration: 1100, onComplete: () => tag.destroy() });
      this.time.delayedCall(820, () => {
        if (!this.boss || !f.alive) return;
        const ring = this.add.ellipse(f.x, f.feet - 4, 60, 16).setStrokeStyle(6, w.color).setDepth(DEPTH.fx);
        this.tweens.add({ targets: ring, scaleX: 5, scaleY: 3, alpha: 0, duration: 450, onComplete: () => ring.destroy() });
        this.cameras.main.shake(160, 0.008);
        this.fx('dust', f.x, f.feet - 16, 2);
        if (Math.abs(this.boss.x - f.x) < 170) {
          const hb = this.boss.hurtBox;
          this.boss.tryProjectile(new Phaser.Geom.Rectangle(hb.x + 2, hb.y + 2, 4, 4));
        }
      });
    };
    this.time.addEvent({ delay: 7000, startAt: 2000, loop: true, callback: special });
    this.ui?.banner(`${w.kingName().toUpperCase()} LUTA AO SEU LADO!`, 1800, 'o selo dele foi quebrado: agora ele está livre');
  }

  /**
   * Online: os dois jogadores passam a ser comandados pelos comandos da rede (o deste computador
   * entra com o mesmo atraso do outro) e a cena roda em passos fixos (ver src/net/session.ts).
   */
  private startNet(): void {
    const net = this.net!;
    const mine = this.controllers[net.seat];
    this.controllers = [0, 1].map((i) => ({ read: () => net.inputs[i] as ReturnType<Controller['read']> }));
    // Com o menu de pausa (ou os ajustes) aberto, as setas são do menu: o personagem fica parado.
    const quiet = () => !!this.ui?.paused || this.scene.isActive('settings') || this.scene.isActive('report');
    const readLocal = this.netLocal ?? (() => (quiet() ? emptyIntent() : mine.read()));
    net.attach(this, readLocal, () => this.netState());
    // Coop online: a cena recomeça com a mesma sessão (restartMatch); só os avisos desta carga valem.
    const gen = ++this.netGen;
    const mineNow = () => this.sys.isActive() && this.net === net && this.netGen === gen;
    if (this.coop) this.coopNetLines(net, mineNow);
    // O amigo saiu ou caiu, ou os dois jogos ficaram diferentes: avisa e volta ao menu.
    // 'this.net' continua: sem ele, R e ENTER virariam "jogar de novo" do Versus local.
    let over = false;
    const end = (title: string, sub: string) => {
      if (over || !mineNow()) return;
      over = true;
      // Ninguém ganha depois do aviso (a partida já não vale).
      this.ended = true;
      this.ui?.banner(title, 2600, sub);
      this.ui?.reportButton();
      // Está denunciando: espera fechar o painel para sair.
      const go = (): unknown => mineNow() && (this.scene.isActive('report') ? window.setTimeout(go, 300) : leaveOnline(this));
      window.setTimeout(go, 2800);
    };
    const closed = () => {
      if (!mineNow()) return;
      if (this.coop) {
        // Coop (V4): já venceu aqui → só sobra o MAPA; o outro terminou e os comandos dele até o fim já
        // chegaram → a fase termina aqui sozinha (e salva); senão, saiu no meio.
        const v = coopPeerGone(this.coopWon, currentOnline()?.peerDoneFrame, net.remoteThrough);
        if (v === 'map') return void this.coopEndRefresh?.();
        if (v === 'finish') return;
      }
      // Um dos dois pediu uma fase que o outro não tem (V6): versões diferentes.
      if (currentOnline()?.leftReason === 'version') return void end(tr('VERSÕES DIFERENTES'), tr('Vocês estão com versões diferentes do jogo. Atualizem os dois.'));
      // Saiu depois do fim: o resultado fica na tela; só a revanche some (ver UIScene).
      if (this.ended) {
        if (!over && !this.coop) this.ui?.banner('O AMIGO SAIU', 2200, 'sem revanche desta vez');
        over = true;
        return;
      }
      const peer = this.nameOf(1 - net.seat);
      // Coop: não há vencedor; a dupla se desfaz e os dois voltam ao menu (mesma política do Versus).
      if (this.coop) end('O AMIGO SAIU', currentOnline()?.leftReason === 'bye' ? trf('{0} saiu da partida coop', peer) : 'a conexão caiu · a dupla se desfez');
      else if (currentOnline()?.leftReason === 'bye') end('VITÓRIA POR W.O.!', trf('{0} desistiu da partida', peer));
      // MP R3 V3: caiu depois de sair da tela do jogo (aba escondida, menu): também é W.O.
      else if (currentOnline()?.leftReason === 'drop' && currentOnline()?.peerAway) end('VITÓRIA POR W.O.!', trf('{0} saiu da tela do jogo', peer));
      else end('O AMIGO CAIU', 'a conexão caiu · partida sem resultado');
    };
    const offs = [net.onClose(closed)];
    // Saiu enquanto esta fase carregava: o aviso já passou, e a faixa diria "ainda está carregando" por 30 s.
    if (net.closed) window.setTimeout(closed, 300);
    // Rastro da divergência (V7): guarda os dois detalhes no aparelho (o do outro chega pelo canal de controle).
    net.traceDesyncs({ build: GAME_BUILD, mode: this.mode, level: this.coopArgs?.level ?? this.levelIndex }, currentOnline()?.desyncRelay());
    // Divergiu: ninguém vence. Depois do fim, o resultado já mostrado continua valendo.
    offs.push(net.onDesync(() => !this.ended && end('PARTIDA ANULADA', this.coop ? 'os dois jogos ficaram diferentes' : 'os dois jogos ficaram diferentes · ninguém vence')));
    // Prova forte da vigia (anticheat.ts): anula sem acusar. Depois do fim, a tela de vitória fica; só o aviso muda.
    if (net.guard)
      offs.push(
        net.guard.onVoid(() => {
          if (!mineNow()) return;
          if (this.ended && !this.coop) return void (over || this.ui?.voidLine());
          if (!this.ended) end('PARTIDA ANULADA', this.coop ? 'os dois jogos ficaram diferentes' : 'os dois jogos ficaram diferentes · ninguém vence');
        }),
      );
    // O recomeço do coop usa a mesma sessão: a cena velha sai das listas (TEC-12).
    this.events.once('shutdown', () => offs.forEach((off) => off()));
  }

  /** Carga da cena online (sobe a cada startNet): os avisos de uma carga anterior não valem mais. */
  private netGen = 0;

  /**
   * Coop online: falas da dupla (COOP_ONLINE_LINES) no começo e quando o amigo some e volta. Só efeito
   * visual, cada aparelho no seu relógio real (fora da regra e do resumo): a fala de "sumiu" é do
   * personagem DESTE aparelho, sobre o parceiro. A queda passageira não encerra nada; a definitiva
   * (30 s, ou a conexão fechou) segue o caminho do Versus (onClose → aviso e menu).
   */
  private coopNetLines(net: NetSession, mineNow: () => boolean): void {
    // Só na chegada da dupla à partida: recomeço e fase seguinte já têm as falas da própria fase.
    const room = currentOnline() ?? net;
    if (!greeted.has(room)) {
      greeted.add(room);
      this.time.delayedCall(1900, () => this.coopSpeak('both', COOP_ONLINE_LINES.start, 3200));
    }
    const me: Pi = net.seat;
    const who = me === 0 ? 'pico' : 'bolota';
    let bubble: SpeechBubble | undefined;
    const poll = window.setInterval(() => {
      if (!mineNow() || net.closed) return window.clearInterval(poll);
      if (this.ended) return;
      // Ainda carregando a fase não é sumiço: a faixa da UIScene já diz.
      const gone = net.waitingMs > COOP_PEER_GONE_MS && !net.peerLoading;
      if (gone && !bubble) {
        const p = this.players[me];
        bubble = new SpeechBubble(this, () => (p ? { x: p.x, y: p.feet - p.labelHeight - 56 } : { x: this.cameras.main.worldView.centerX, y: 200 }), COOP_ONLINE_LINES.drop[who], COOP_SPEAKER_NAME[who], PLAYER_TINT[me]);
        // A cena está parada (sem comandos do amigo, o passo fixo não anda): a animação de entrada também.
        bubble.box.setAlpha(1).setScale(1);
      } else if (!gone && bubble && net.waitingMs < 200) {
        bubble.close();
        bubble = undefined;
        this.coopSpeak(me, COOP_ONLINE_LINES.back[who], 2600);
      }
    }, 250);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.clearInterval(poll));
  }

  /** Resumo de tudo que importa na partida (os dois computadores têm que dar o mesmo). */
  private netState(): { hash: number; detail: unknown } {
    const r = (v: number) => Math.round(v * 1000) / 1000;
    const fighter = (f: Fighter) => [f.def.id, r(f.x), r(f.feet), r(f.body.velocity.x), r(f.body.velocity.y), f.alive, f.state, f.facing, f.armor, ...f.netState()];
    const players = this.players.map(fighter);
    const enemies = this.enemies.map((e) => fighter(e.f));
    const items = this.items.filter((it) => it.active).map((it) => [it.kind, r(it.sprite.x), r(it.floor)]);
    const c = this.chaos;
    // Coop: o diretor, e o quebra-cabeça e o mar quando a fase tem (V2; o Versus não tem nenhum dos três).
    const misc = [this.screen, this.leader, c.event ?? '-', c.nextDrop, c.nextEvent, c.windDir, this.projectiles.length, c.hazards.length, c.orbs.length, randState(), r(this.time.now), this.reserves.map((i) => i ?? '-').join(), this.perks.map((p) => [...p].join()).join('|'), this.winner ? this.players.indexOf(this.winner) : -1, ...(this.coop ? [this.coop.hash()] : []), ...(this.puzzle?.netValues() ?? []), ...(this.sea?.netValues() ?? [])];
    const flat = [...players.flat(), '|', ...enemies.flat(), '|', ...items.flat(), '|', ...misc] as Array<number | string | boolean>;
    return { hash: hashValues(flat), detail: { players, enemies: enemies.length, items, misc } };
  }

  /** Soma um contador do save e avisa se alguma conquista saiu. */
  private stat(k: string): void {
    addStat(k);
    announceAchievements(this.ui ?? this);
  }

  /** O chefe está lutando agora (não na entrada nem numa fala)? */
  private bossFighting(): boolean {
    // Coop: o troll vivo na arena também conta (trilha 'tense').
    if (this.mode === 'coop' && this.coop?.boss && !this.coop.ended) return true;
    return !!this.boss && !(this.boss as unknown as { dying: boolean }).dying && (this.boss as unknown as { fighting: boolean }).fighting;
  }

  /** Barra do mundo caiu: todos são puxados para o próximo mundo. */
  private finaleTeleport(): void {
    if (this.ended) return;
    this.ended = true;
    const cam = this.cameras.main;
    for (const f of this.fighters) if (f.alive) this.tweens.add({ targets: f.sprite, angle: 720, scale: 0.1, alpha: 0, duration: 700, ease: 'Quad.easeIn' });
    cam.fadeOut(700, 60, 20, 90);
    cam.once('camerafadeoutcomplete', () =>
      // Cada mundo começa com as vidas cheias (justo numa luta de nove barras).
      this.scene.restart({ mode: 'story', devices: this.devices, level: this.levelIndex, finalePhase: this.finalePhase + 1, deaths: 0, loadouts: this.loadouts }),
    );
  }

  private becomeVillager(p: Fighter): void {
    if (!p.alive) return;
    p.applyChar('villager', p.feet);
    this.ui?.hud?.setChar(0, 'villager');
  }

  /** Reino das Asas: os inimigos são do reino inimigo do aliado (abelhas ou morcegos). */
  private resolveWing(char: EnemyId): EnemyId {
    if (char !== 'wing' && char !== 'wing_fast' && char !== 'wing_elite') return char;
    const bees = getPact() === 'bat';
    if (char === 'wing') return bees ? 'bee' : 'bat';
    if (char === 'wing_fast') return bees ? 'bee_ember' : 'bat_vampire';
    return bees ? 'bee_storm' : 'bat_vampire';
  }

  /** Caverna Submarina: vira Tubarão (com fumaça) e passa a nadar livre. */
  private becomeShark(p: Fighter): void {
    if (!p.alive) return;
    const as = LEVELS[this.levelIndex].underseaAs ?? 'shark';
    p.applyChar(as, p.feet);
    p.freeSwim = true;
    p.waterY = this.level.waterY;
    this.smokeBurst(p.x, p.feet, PLAYER_TINT[0], 0.8);
    this.ui?.hud?.setChar(0, as);
  }

  /** Variante: vida extra (elite) e acessórios desenhados que acompanham a cabeça. */
  private setupVariant(f: Fighter): Array<{ img: Phaser.GameObjects.Image; a: Accessory }> | undefined {
    const v = variantOf(f.def.id);
    if (!v) return undefined;
    f.armor = (v.hp ?? 1) - 1;
    const k = v.scale ?? 1;
    return (v.accessories ?? []).map((a) => ({ a, img: this.add.image(f.x, f.feet, `acc_${a}`).setScale(k).setDepth(DEPTH.fighters + (a === 'buoy' ? 0.1 : 0.2)) }));
  }

  /** Acessórios seguem a cabeça (ou a cintura, no caso da boia) de quem os usa. */
  private updateAccessories(): void {
    for (const e of this.enemies) {
      if (!e.acc) continue;
      const v = variantOf(e.f.def.id);
      for (const { img, a } of e.acc) {
        if (!v || !e.f.alive) {
          img.setVisible(false);
          continue;
        }
        const o = accessoryOffset(v.base, a, v.scale ?? 1);
        img.setPosition(e.f.x + e.f.facing * o.dx, e.f.feet - o.dy).setFlipX(e.f.facing < 0).setVisible(e.f.sprite.visible && !(e.f.sprite.anims.currentAnim?.key ?? '').includes('attack')).setAlpha(e.f.sprite.alpha);
      }
    }
  }

  /** Bomba do Goblin Bombardeiro: explode e derruba quem estiver perto (menos o dono). */
  private explode(x: number, y: number, owner: Fighter): void {
    playFx(this, 'fx_boom2', x, y - 30, 1.3);
    sfx('boom');
    this.cameras.main.shake(160, 0.008);
    for (const f of this.fighters) {
      if (!f.alive || f.team === owner.team || f.invulnerable) continue;
      if (Math.abs(f.x - x) < 80 && Math.abs(f.feet - 30 - y) < 90) this.killFighter(f, owner, 'hit');
    }
  }

  /** Inimigo criado no meio da fase (filhotes da Aranha-Rainha, gatilhos e baús da Oficina; `wings`: sai voando). */
  private spawnEnemy(char: EnemyId, x: number, feet: number, wings = false): Fighter {
    char = this.resolveWing(char);
    const f = new Fighter(this, x, feet, char as CharId, 1, 'enemy');
    f.facing = -1;
    f.tightBack = this.mode !== 'versus';
    f.onProjectile = (ff) => this.spawnProjectile(ff);
    this.physics.add.collider(f.sprite, this.level.ground);
    this.enemies.push({ f, ai: new EnemyAI(f, this.foeTarget(f), this.level, abilityOf(char), variantOf(char)?.mound), acc: this.setupVariant(f) });
    this.dungeonArmor(f);
    if (wings) this.setupCombo(this.enemies[this.enemies.length - 1], true, undefined, feet);
    this.smokeBurst(x, feet, 0x8a6ad0, 0.7);
    return f;
  }

  /**
   * Tira um inimigo da luta numa fumacinha, sem item e sem contar como derrotado (capangas do
   * chefe quando o jogador cai: antes ficavam invisíveis e vivos, batendo no jogador).
   */
  private dismissEnemy(f: Fighter): void {
    if (!f.alive) return;
    this.smokeBurst(f.x, f.feet, 0x8a6ad0, 0.7);
    f.alive = false;
    f.sprite.setVisible(false);
    f.setMarkersVisible(false);
    f.body.setEnable(false);
    for (const e of this.enemies) {
      if (e.f !== f) continue;
      e.acc?.forEach(({ img }) => img.destroy());
      e.carry?.img.destroy();
      e.wing?.l.destroy();
      e.wing?.r.destroy();
    }
    this.enemies = this.enemies.filter((e) => e.f !== f);
    f.destroy();
  }

  /**
   * Oficina: conta um acontecimento para a condição de vitória. Devolve true se o desafio
   * acabou de ser perdido (a fase recomeça).
   */
  private makerEvent(ev: 'death' | 'jump' | 'kill' | 'coin', n = 1): boolean {
    if (!this.goalSt || this.ended) return false;
    goalEvent(this.goalSt, ev, n);
    return this.makerCheckFail(ev === 'death');
  }

  /** Oficina: sem morrer / sem pular / tempo limite quebrados → desafio perdido na hora. */
  private makerCheckFail(fromDeath = false): boolean {
    if (!this.goalSt || this.ended) return false;
    const why = goalFailed(this.goalSt);
    if (!why) return false;
    this.makerFail(tr('DESAFIO PERDIDO'), tr(why), false, fromDeath);
    return true;
  }

  /**
   * Oficina: o desafio não foi cumprido. Durante a partida: faixa e a fase recomeça em ~2 s.
   * Na chegada (`atEnd`): tela de falha com repetir/voltar, sem vitória, recorde nem prova.
   */
  private makerFail(title: string, reason: string, atEnd: boolean, fromDeath = false): void {
    this.ended = true;
    this.fighters.forEach((f) => (f.intent = emptyIntent()));
    sfx('death');
    if (this.trailOn) trailEnd('fail');
    if (this.endless) {
      // Desafio sem fim: −1 vida (a falha que veio de uma morte já foi paga) e a fase recomeça
      // sozinha, também na chegada (sem a tela de repetir). Sem vidas, acaba o desafio.
      if (endlessCost('fail', fromDeath) && endlessLose()?.over) return this.endlessOver();
      atEnd = false;
    }
    if (!atEnd) {
      this.ui?.showGoalFail(title, reason, 2000);
      this.time.delayedCall(2200, () => this.restartMatch());
      return;
    }
    this.ui?.showGoalFail(title, `${reason}${reason ? '\n' : ''}${tr('A prova de conclusão pede a condição cumprida.')}`, 0);
  }

  /** Desafio sem fim: vidas e número da fase, no alto da tela (null fora do desafio). */
  makerEndlessLine(): string | null {
    const r = this.endless ? endlessRun() : null;
    if (!r) return null;
    return `♥ ${r.lives}   ·   ${trf('Fase {0}', r.cleared + 1)}`;
  }

  /** Mundo do criador: nome e "Fase i de n", no alto da tela (null fora de um mundo). */
  makerWorldLine(): string | null {
    const l = this.worldRun && !this.worldWon ? worldLine() : null;
    if (!l) return null;
    return `${l.name}   ·   ${trf('Fase {0} de {1}', l.at, l.of)}`;
  }

  /** Mundo: a vitória leva a outra fase do mundo (o botão vira PRÓXIMA FASE). */
  get worldHasNext(): boolean {
    return this.worldRun && !!this.worldNext;
  }

  /** Desafio sem fim (ou mundo): monta a fase sorteada e começa de novo (a mesma volta do hub). */
  private endlessPlay(uid: string): void {
    const lv = getMaker(uid);
    // A baixada sumiu no meio (apagada em outra aba): encerra o desafio e volta.
    if (!lv) return this.leaveMaker();
    const idx = mountMaker(lv.uid, lv.ed, lv.name);
    this.scene.start('loading', { next: 'game', data: { mode: 'story', devices: this.devices, level: idx } });
  }

  /** Desafio sem fim (pausa): pula a fase por uma vida; sem vidas, acaba. */
  endlessSkipLevel(): void {
    if (!this.endless || this.ended) return;
    const r = endlessSkip();
    if (!r) return this.leaveMaker();
    if (r.over || !r.next) return this.endlessOver();
    this.endlessPlay(r.next);
  }

  /** Sai da fase da Oficina (desafio sem fim: grava o recorde antes de voltar). */
  leaveMaker(): void {
    if (this.endless) endlessEnd();
    if (this.worldRun) worldEnd();
    makerReturn(this);
  }

  /** Desafio sem fim: acabaram as vidas. Grava o recorde na hora e mostra a tela de fim. */
  private endlessOver(): void {
    this.ended = true;
    this.fighters.forEach((f) => (f.intent = emptyIntent()));
    const r = endlessEnd();
    this.endless = false;
    this.endlessOverDone = true;
    const cleared = r?.cleared ?? 0;
    const tail = r?.record ? tr('NOVO RECORDE!') : ((r?.best ?? 0) === 1 ? tr('Recorde: 1 fase') : trf('Recorde: {0} fases', r?.best ?? 0));
    this.time.delayedCall(900, () => this.ui?.showGoalFail(tr('FIM DO DESAFIO'), `${trf('Fases vencidas: {0}', cleared)}\n${tail}`, 0, true));
  }

  /** Oficina: linha do desafio no alto da tela (null sem condição). */
  makerGoalLine(): string | null {
    const st = this.goalSt;
    const g = st?.goal;
    if (!st || !g) return null;
    let line = trf('Desafio: {0}', trf(goalKey(g.k, g.n ?? 0), g.n ?? 0));
    const pr = goalProgress(st);
    const left = goalLeft(st, this.runMs);
    if (pr) line += `   ${trf('{0}/{1}', pr.have, pr.need)}`;
    else if (left !== null) line += `   ${trf('{0}s', left)}`;
    return line;
  }

  /** Vitória no modo história (fim do mapa, porta de saída ou chefe derrotado). */
  private storyWin(sub: string, quiet = false): void {
    // O progresso novo sobe para a Steam Cloud na hora (sem esperar os 20 s do preload).
    this.time.delayedCall(500, () => steamSaveNow());
    if (LEVELS[this.levelIndex].dungeon) return this.dungeonRoomWin();
    if (LEVELS[this.levelIndex].village) {
      if (this.ended) return;
      this.ended = true;
      return this.villageEnd(true);
    }
    if (!this.ended && !quiet) jingle('win');
    if (this.ended) return;
    const secs = (this.runMs / 1000).toFixed(1);
    if (this.makerUid) {
      // Oficina: sem XP nem ouro; vale a prova de conclusão (libera compartilhar) e o recorde,
      // só com a condição de vitória cumprida e o teste começado do início.
      const st = this.goalSt;
      if (st) goalTick(st, this.runMs);
      if (st && !goalOk(st)) {
        const miss = goalMissing(st);
        const why = goalFailed(st);
        this.makerFail(tr('DESAFIO NÃO CUMPRIDO'), miss ? trf(miss.text, miss.n) : why ? tr(why) : '', true);
        return;
      }
      // MP R3 O2: fase baixada por código: a vitória é sua, mas a prova para compartilhar é do autor.
      const fromCode = getMaker(this.makerUid)?.from === 'code';
      const r = clearMaker(this.makerUid, this.runMs, this.makerFromStart, this.makerRec?.encode());
      const firstTag = fromCode ? tr('Você venceu esta fase! (a prova de conclusão é do autor)') : tr('Prova de conclusão feita: já dá para compartilhar!');
      const tag = !this.makerFromStart ? tr('Começou no meio: não vale como prova de conclusão.') : r.first ? firstTag : r.record ? tr('NOVO RECORDE!') : '';
      const g = st?.goal;
      const goalLine = g && r.first ? `\n${trf('Desafio: {0}', trf(goalKey(g.k, g.n ?? 0), g.n ?? 0))}` : '';
      let bonus = '';
      if (this.endless) {
        // Desafio sem fim: +1 fase; o "continuar" da vitória leva à próxima sorteada.
        const w = endlessWin();
        this.endlessNext = w?.next ?? null;
        if (w?.bonus) bonus = `${tr('+1 VIDA!')}\n`;
      } else if (this.worldRun) {
        // Mundo do criador: anda para a próxima fase (o progresso grava ao vencer a da frente).
        const w = worldWin();
        this.worldWon = true;
        this.worldNext = w.next;
        if (w.done) bonus = `${tr('MUNDO COMPLETO!')}\n`;
      }
      this.victory(0, tr('FASE CONCLUÍDA!'), `${bonus}${tag ? `${tag}\n` : ''}${trf('Tempo: {0}s', secs)}   ·   ${trf('Mortes: {0}', this.deaths)}${goalLine}`);
      return;
    }
    // Experiência: cresce com a área; chefe vale o triplo; repetir fase já vencida dá 25%.
    const def = LEVELS[this.levelIndex];
    const first = def.secret ? !isSecretDone(def.id) : !isDone(def.id);
    let xp = (20 + 8 * areaTier(areaOfLevel(this.levelIndex))) * (paysAsKing(def) ? 3 : 1);
    if (!first) xp = Math.max(1, Math.round(xp * 0.25));
    const ups = addXp(xp);
    sub = `${sub}   ·   +${xp} XP`;
    if (ups > 0) levelUpBanner(this.ui ?? this, getLevel(), 900, ups);
    // Prova de domínio: ouro na primeira vez e medalha (mais ouro) abaixo da meta de tempo.
    if (def.trial) {
      const medal = Number(secs) <= def.trial.par;
      if (first) addCoins(PAY.trial);
      if (medal && !hasSeen(`medal-${def.id}`)) {
        markSeen(`medal-${def.id}`);
        addCoins(PAY.medal);
      }
      sub = medal ? `MEDALHA!   ·   ${sub}` : `Meta da medalha: ${def.trial.par}s   ·   ${sub}`;
    }
    // Contra-relógio: medalha pelo tempo e recorde (com o fantasma do caminho).
    if (this.trialEligible && this.assists.used) sub = `COM AJUDA: SEM RECORDE   ·   ${sub}`;
    else if (this.trialEligible) {
      const r = trialBook().submit(def.id, Math.round(this.runMs), this.level.width, this.ghostRec);
      const parts = [];
      if (r.record && r.prevMs !== undefined) parts.push('NOVO RECORDE!');
      if (parts.length) sub = `${parts.join('  ·  ')}   ·   ${sub}`;
      if (r.medal) this.time.delayedCall(1300, () => this.ui?.medal(r.medal!, MEDAL_COLOR[r.medal!]));
    }
    completeLevel(this.levelIndex);
    this.time.delayedCall(600, () => announceAchievements(this.ui ?? this));
    addCoins(clearGold(def, first));
    this.victory(0, `${this.levelTag().toUpperCase()} CONCLUÍDA!`, `${sub}   ·   Tempo: ${secs}s   ·   Mortes: ${this.deaths}`);
  }

  /** Porta da casa assombrada: leva o jogador a outro ponto (e outro cenário) na hora. */
  private teleport(x: number, feet: number, checkpoint: boolean): void {
    const p = this.players[0];
    p.body.reset(x, feet - (p.def.feetY - p.def.frame / 2));
    p.body.setVelocity(0, 0);
    const n = this.level.screenOf(x);
    if (n !== this.screen) {
      this.screen = n;
      this.ui?.hud?.setScreen(n, 0xfff7dc);
    }
    this.camX = this.cameraTarget();
    this.applyCamera();
    if (checkpoint) this.checkpointX = x;
  }

  private checkGoal(): void {
    if (LEVELS[this.levelIndex].haunt && !this.coop) return; // casa assombrada: só pela porta de saída
    if (this.mode === 'story' && LEVELS[this.levelIndex].boss) return; // vence derrotando o chefe
    if (this.shmup) return; // voo: vence quando a rolagem termina
    if (this.puzzle || this.mausoleum) return; // chave e porta / mausoléu: vitória própria
    const end = this.level.width - 70;
    if (this.coop) {
      // Coop: a dupla junta no fim do último cenário (no Vau, vence derrotando o troll).
      if (!this.coop.state.boss && this.players.some((p) => p.alive && p.x >= end - 20) && this.coop.canFinish()) this.coop.win();
      return;
    }
    const [p1, p2] = this.players;
    if (this.mode === 'story' && (LEVELS[this.levelIndex].dungeon || LEVELS[this.levelIndex].village)) {
      if (p1.alive && p1.x >= end - 20) this.storyWin('');
      return;
    }
    // Casa no fim da fase: a saída é entrar nela (sem a nuvem do Hex).
    if (this.mode === 'story' && this.level.houses.some((h) => h.exit)) {
      if (p1.alive && p1.x >= end - 20 && !this.enteringHouse) this.storyWin('');
      return;
    }
    if (this.mode === 'story') {
      // História: a nuvem do Hex espera no fim; perto dela, a caveira comemora e vai embora com ele.
      if (!this.goal) this.goal = this.makeGoalCloud();
      if (!this.goal.done && p1.alive && (p1.x >= this.goal.rig.x - 240 && p1.onGround || p1.x >= end - 20)) void this.goalFinale(p1);
      return;
    }
    if (p1.alive && p1.x >= end) this.versusWin(0);
    else if (p2 && p2.alive && p2.x <= 70) this.versusWin(1);
  }

  /** Versus: alguém chegou ao outro lado. Na série, conta a rodada; a última mostra as estatísticas. */
  private versusWin(pi: number): void {
    const name = this.nameOf(pi).toUpperCase();
    if (!this.series) return this.victory(pi, `${name} VENCEU!`, 'Chegou ao fim do lado oposto');
    this.series = recordWin(this.series, pi);
    const score = this.series.wins.join(' – ');
    if (champion(this.series) >= 0) this.victory(pi, `${name} VENCEU!`, this.series.bestOf > 1 ? trf('Placar final {0}', score) : 'Chegou ao fim do lado oposto');
    else this.victory(pi, trf('{0} LEVA A RODADA!', name), trf('Placar {0}  ·  melhor de {1}', score, this.series.bestOf));
  }

  /** Fim de um jogo da vila: paga o prêmio e volta para a vila (que mostra o resultado). */
  private villageEnd(won: boolean): void {
    const v = LEVELS[this.levelIndex].village!;
    const secs = (this.time.now - this.startTime) / 1000;
    const r = finishVillageGame(v.kind, won, { secs, kills: this.kills });
    if (won) jingle('win');
    const title = won ? (v.kind === 'arena' ? 'ARENA LIMPA!' : 'CHEGOU!') : 'FIM DA TENTATIVA';
    this.ui?.banner(title, 1600, trf('+{0} ouro · +{1} XP', r.gold, r.xp));
    if (r.ups > 0) levelUpBanner(this.ui ?? this, getLevel(), 600, r.ups);
    this.time.delayedCall(2000, () => this.scene.start('village', { from: v.kind }));
  }

  /** Dungeon: armadura extra dos inimigos conforme a diferença de nível. */
  private dungeonArmor(f: Fighter): void {
    const d = LEVELS[this.levelIndex].dungeon;
    if (d) f.armor += d.armor;
    // Novo Jogo+: cada inimigo aguenta um golpe a mais (dois a partir da 2ª volta).
    if (this.mode === 'story') f.armor += Math.min(2, ngPlus());
  }

  /** Sala da dungeon vencida: guarda o XP na run e volta para o mapa da dungeon. */
  private dungeonRoomWin(): void {
    if (this.ended) return;
    this.ended = true;
    const d = LEVELS[this.levelIndex].dungeon!;
    const rn = getRun();
    if (rn) {
      rn.xp += d.xp;
      rn.lastFight = 'win';
      // Respiro entre as salas: cada luta vencida devolve um coração (mais com o Fôlego do Ferreiro).
      rn.hearts = Math.min(rn.maxHearts, rn.hearts + 1 + smithLevel('breath'));
      rn.fighting = undefined;
      saveRun();
    }
    jingle('win');
    this.ui?.banner(d.kind === 'boss' ? 'GUARDIÃO DERROTADO!' : 'SALA LIMPA!', 1400, `+${d.xp} XP para a run · +1 coração`);
    this.time.delayedCall(1700, () => this.scene.start('dungeon', {}));
  }

  /** A nuvem do Hex parada no fim do mapa, baixinha, esperando a caveira. */
  private makeGoalCloud(): { rig: Phaser.GameObjects.Container; shaman: Phaser.GameObjects.Sprite; done: boolean } {
    const x = this.level.width - 240;
    const floor = this.level.groundY(x) ?? this.level.groundY(x - 120) ?? FLOOR_Y;
    const glow = this.add.image(0, 10, 'aura').setTint(0x9b6bf0).setBlendMode(Phaser.BlendModes.ADD).setScale(2, 1).setAlpha(0.45);
    const ride = cloudRider(this, { scale: 0.42, flip: true, dx: 30 });
    const shaman = ride.shaman;
    const rig = this.add.container(x, floor - 200, [glow, ...ride.parts]).setDepth(DEPTH.fighters - 0.5);
    this.tweens.add({ targets: rig, y: rig.y - 10, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: glow, alpha: 0.2, duration: 900, yoyo: true, repeat: -1 });
    // De vez em quando o Hex acena, chamando.
    this.time.addEvent({
      delay: 3200,
      loop: true,
      callback: () => {
        if (this.goal?.done || !shaman.active) return;
        shaman.play('shaman_attack').once('animationcomplete', () => shaman.active && shaman.play('shaman_idle'));
      },
    });
    return { rig, shaman, done: false };
  }

  /** Fim da fase: comemora, anda até a nuvem, sobe e o Hex leva os dois para fora da tela. */
  private async goalFinale(p: Fighter): Promise<void> {
    const g = this.goal!;
    g.done = true;
    this.cutscene = true;
    this.prevSkip = true;
    this.physics.world.pause();
    this.quip?.close();
    this.tweens.killTweensOf(g.rig);
    jingle('win');
    // Inimigos por perto somem numa fumacinha (a fase acabou).
    for (const e of this.enemies) {
      if (!e.f.alive || Math.abs(e.f.x - p.x) > W) continue;
      this.smokeBurst(e.f.x, e.f.feet, 0x8a6ad0, 0.8);
      e.f.sprite.setVisible(false);
      e.f.setMarkersVisible(false);
    }
    p.setMarkersVisible(false);
    const spr = p.sprite;
    const id = p.def.id;
    const off = p.feet - spr.y; // dos pés ao centro do sprite (a física está parada)
    const ground = spr.y;
    spr.setFlipX(false).play(`${id}_idle`, true);
    // 1) Dois pulinhos de alegria, com faíscas.
    for (let k = 0; k < 2; k++) {
      await this.tweenP({ targets: spr, y: ground - 46, duration: 190, yoyo: true, ease: 'Sine.easeOut' });
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.45;
        const sp = this.add.image(spr.x, p.feet - 40, 'spark').setTint(i % 2 ? 0xffe066 : 0xd8b8ff).setScale(0.45).setDepth(DEPTH.fx).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: sp, x: sp.x + Math.cos(a) * 70, y: sp.y + Math.sin(a) * 70, alpha: 0, scale: 0.1, duration: 500, onComplete: () => sp.destroy() });
      }
    }
    // 2) Anda até a nuvem (o Hex acena).
    g.shaman.play('shaman_attack').once('animationcomplete', () => g.shaman.active && g.shaman.play('shaman_idle'));
    const tx = g.rig.x - 46;
    const top = g.rig.y + 30; // onde os pés ficam em cima da nuvem
    const standX = tx - 70;
    if (Math.abs(spr.x - standX) > 4) {
      spr.setFlipX(standX < spr.x).play(`${id}_run`, true);
      await this.tweenP({ targets: spr, x: standX, duration: (Math.abs(spr.x - standX) / 240) * 1000 });
    }
    // 3) Pula para a nuvem.
    spr.setFlipX(false).play(`${id}_idle`, true);
    this.tweens.add({ targets: spr, x: tx, duration: 420 });
    await this.tweenP({ targets: spr, y: Math.min(ground, top - off) - 70, duration: 230, ease: 'Sine.easeOut' });
    await this.tweenP({ targets: spr, y: top - off, duration: 190, ease: 'Sine.easeIn' });
    sfx('jump');
    await this.waitP(350);
    // 4) A nuvem leva os dois para fora da tela.
    const dx = W * 0.9;
    const dy = -460;
    this.tweens.add({ targets: g.rig, x: g.rig.x + dx, y: g.rig.y + dy, duration: 1500, ease: 'Sine.easeIn' });
    await this.tweenP({ targets: spr, x: spr.x + dx, y: spr.y + dy, duration: 1500, ease: 'Sine.easeIn' });
    if (!this.scene.isActive()) return;
    this.cutscene = false;
    this.storyWin(LEVELS[this.levelIndex].winText ?? 'Fragmento da coroa recuperado!', true);
  }

  /** Animação de vitória: holofote, comemoração do vencedor, confete, fogos e faixa. */
  private victory(pi: number, title: string, sub: string): void {
    this.ended = true;
    if (this.trailOn && this.mode === 'story') trailEnd('win');
    const win = this.players[pi];
    this.winner = win;
    this.fighters.forEach((f) => (f.intent = emptyIntent()));

    // Escurece o mundo e destaca o vencedor.
    const dim = this.add.rectangle(-W, -H, W * 3, H * 3, 0x0b1626, 0).setOrigin(0).setScrollFactor(0).setDepth(50);
    this.tweens.add({ targets: dim, fillAlpha: 0.6, duration: 500 });
    const glow = this.add.ellipse(win.x, win.feet - 2, 150, 34, 0xfff7a8, 0).setDepth(55);
    this.tweens.add({ targets: glow, fillAlpha: 0.55, duration: 500 });
    this.tweens.add({ targets: glow, scaleX: 1.2, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.victoryFx = [dim, glow];
    win.sprite.setDepth(60);
    win.faceTarget = null;
    win.facing = win.team === 0 ? -1 : 1; // vira para o mapa que atravessou
    this.cameras.main.flash(250, 255, 247, 220);

    // Comemoração: pula e ataca em loop.
    this.time.addEvent({
      delay: 950,
      loop: true,
      callback: () => {
        if (!win.alive) return;
        win.intent = { move: 0, jump: true, attack: false, guard: false, pick: false, crouch: false, jumpHeld: true, sprint: false };
        this.time.delayedCall(220, () => (win.intent = { move: 0, jump: false, attack: true, guard: false, pick: false, crouch: false, jumpHeld: false, sprint: false }));
      },
    });

    // AC-06: os dois anunciam o mesmo fim, no mesmo quadro (o Versus; no coop não há vencedor).
    if (this.net) this.net.guard?.result(this.net.lock.frame, pi, this.netState().hash);

    this.victoryInfo = { pi, title, sub, series: this.series };
    this.ui?.showVictory(this.victoryInfo);
  }

  /** Com ?mortes=1 no endereço: um X onde a caveira já morreu nesta fase (cor pela causa). */
  private showDeathMarks(): void {
    if (this.mode !== 'story' || !/[?&]mortes=1/.test(location.search)) return;
    const col: Record<string, number> = { hit: 0xff4a4a, water: 0x4ab0ff, fall: 0xffffff, eaten: 0xb46bff };
    const list = deaths().of(LEVELS[this.levelIndex].id);
    const g = this.add.graphics().setDepth(DEPTH.fx + 3);
    for (const [x, y, c] of list) {
      g.lineStyle(6, 0x10223a, 0.8).lineBetween(x - 12, y - 52, x + 12, y - 28).lineBetween(x + 12, y - 52, x - 12, y - 28);
      g.lineStyle(3, col[c] ?? 0xff4a4a, 0.9).lineBetween(x - 12, y - 52, x + 12, y - 28).lineBetween(x + 12, y - 52, x - 12, y - 28);
    }
    this.time.delayedCall(1800, () => this.ui?.setVillageInfo(trf('{0} mortes nesta fase', list.length)));
  }

  /** Fases com contra-relógio: as de atravessar (sem chefe, voo, vila, dungeon, prova ou casa assombrada). */
  get trialEligible(): boolean {
    const d = LEVELS[this.levelIndex];
    // Oficina: fora (todas as fases dela dividiriam o recorde do id `maker`); ela tem o próprio fantasma.
    return this.mode === 'story' && !this.net && !this.makerUid && !d.boss && !d.shmup && !d.dungeon && !d.village && !d.trial && !d.haunt && !d.finale;
  }

  private setupTrial(): void {
    this.runMs = 0;
    this.assists.reset();
    this.ghostRec = [];
    this.ghost = undefined;
    this.setupMakerGhost();
    if (!this.trialEligible || !settings().timeTrial) return;
    const best = trialBook().best(LEVELS[this.levelIndex].id);
    if (best?.ghost?.length) {
      const g0 = best.ghost[0];
      const spr = this.add.sprite(g0[0], g0[1], this.textures.exists(g0[3]) ? g0[3] : 'skull_idle').setAlpha(0.4).setTint(0x9fe8ff).setDepth(DEPTH.fighters - 0.5);
      this.ghost = { spr, path: best.ghost };
    }
    const tick = () => {
      if (this.ended) return;
      const rec = this.assists.used ? `   ·   ${tr('COM AJUDA: SEM RECORDE')}` : best ? trf('   ·   recorde {0}s', (best.ms / 1000).toFixed(1)) : '';
      this.ui?.setVillageInfo(`${(this.runMs / 1000).toFixed(1)}s${rec}`);
    };
    this.time.addEvent({ delay: 100, loop: true, callback: tick });
  }

  /**
   * Oficina (item 13): grava o caminho desta partida (só começando do início: o "Testar daqui" não
   * vale) e mostra o fantasma do recorde da fase. No desafio sem fim o fantasma não aparece (a fase
   * é sorteada e a corrida é contra as vidas), mas a vitória ainda pode gravar um novo.
   */
  private setupMakerGhost(): void {
    this.makerRec = undefined;
    this.makerGhostRun = undefined;
    if (!this.makerUid || !this.makerFromStart) return;
    this.makerRec = new GhostRec();
    if (this.endless) return;
    const lv = getMaker(this.makerUid);
    const g = lv ? decodeGhost(makerGhost(lv)) : null;
    const q = g ? ghostPos(g, 0) : null;
    if (!g || !q) return;
    const spr = this.add.sprite(q.x, q.y, 'skull_idle').setAlpha(0.4).setTint(0x9fe8ff).setDepth(DEPTH.fighters - 0.5);
    if (this.anims.exists('skull_idle')) spr.play('skull_idle');
    this.makerGhostRun = { spr, g, lastX: q.x, gone: false };
  }

  private makerGhostTick(): void {
    const p = this.players[0];
    if (this.makerRec && p?.alive) this.makerRec.tick(p.sprite.x, p.sprite.y, this.runMs);
    const gh = this.makerGhostRun;
    if (!gh || gh.gone) return;
    const q = ghostPos(gh.g, this.runMs);
    if (!q) return;
    if (q.done) {
      gh.gone = true;
      this.tweens.add({ targets: gh.spr, alpha: 0, duration: 300, onComplete: () => gh.spr.destroy() });
      return;
    }
    const moving = Math.abs(q.x - gh.lastX) > 0.5;
    gh.lastX = q.x;
    const anim = moving ? 'skull_run' : 'skull_idle';
    if (gh.spr.anims.currentAnim?.key !== anim && this.anims.exists(anim)) gh.spr.play(anim);
    gh.spr.setPosition(q.x, q.y);
    if (moving) gh.spr.setFlipX(q.dir < 0);
  }

  /** Conta o tempo, grava o caminho (para virar fantasma) e move o fantasma do recorde. */
  private trialTick(delta: number): void {
    if (this.ended) return;
    this.runMs += delta;
    this.makerGhostTick();
    if (!this.trialEligible) return;
    const p = this.players[0];
    while (p && this.ghostRec.length * GHOST_STEP_MS <= this.runMs && this.ghostRec.length < 9000) {
      const s = p.sprite;
      this.ghostRec.push([Math.round(s.x), Math.round(s.y), s.flipX ? -1 : 1, s.texture.key, s.frame.name]);
    }
    const g = this.ghost;
    if (g) {
      const q = ghostAt(g.path, this.runMs);
      if (q) {
        if (q[3] !== g.spr.texture.key || q[4] !== g.spr.frame.name) {
          if (this.textures.exists(q[3])) g.spr.setTexture(q[3], q[4]);
        }
        g.spr.setPosition(q[0], q[1]).setFlipX(q[2] < 0);
      }
    }
  }

  private recordReplay(time: number): void {
    if (!this.replay) return;
    const cam = this.cameras.main;
    this.replay.push({
      t: time,
      camX: cam.scrollX,
      camY: cam.scrollY,
      p: this.players.map((f) => {
        const s = f.sprite;
        return { x: s.x, y: s.y, tex: s.texture.key, frame: s.frame.name, flip: s.flipX, alpha: s.visible ? s.alpha : 0, angle: s.angle, sx: s.scaleX, sy: s.scaleY, ox: s.originX, oy: s.originY };
      }),
    });
  }

  /**
   * Replay da vitória: os últimos segundos de novo, com câmera lenta no golpe decisivo (ou na
   * chegada). Qualquer tecla, botão ou toque pula.
   */
  playReplay(): void {
    const rb = this.replay;
    if (!rb || this.replaying || rb.frames.length < 10) return;
    this.replaying = true;
    const frames = rb.frames;
    const t0 = frames[0].t;
    const t1 = frames[frames.length - 1].t;
    const cam = this.cameras.main;
    const keep = { x: cam.scrollX, y: cam.scrollY };
    this.scene.setVisible(false, 'ui');
    this.scene.pause('ui');
    this.victoryFx.forEach((o) => (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(false));
    this.players.forEach((f) => f.setShown(false));
    const ghosts = this.players.map((_, i) => ({
      ring: this.add.image(0, 0, markerTextures(this, (i + 1) as 1 | 2, PLAYER_TINT[i]).ring).setDepth(DEPTH.fighters - 1),
      spr: this.add.sprite(0, 0, frames[0].p[i]?.tex ?? 'skull_idle').setDepth(DEPTH.fighters),
    }));
    if (ghosts[this.skinSeat]) dress(ghosts[this.skinSeat].spr);
    const P = VIEW.portrait;
    const top = P ? PORTRAIT.hudH + 30 : 30;
    const dot = this.add.circle(40, top + 4, P ? 14 : 10, 0xe5533d).setScrollFactor(0).setDepth(DEPTH.hud);
    const label = this.add
      .text(62, top + 4, 'REPLAY', { fontFamily: FONT, fontSize: P ? '44px' : '30px', color: '#fff7dc', stroke: '#10223a', strokeThickness: 8 })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);
    const slow = this.add
      .text(W / 2, top + (P ? 70 : 50), 'CÂMERA LENTA', { fontFamily: FONT, fontSize: P ? '40px' : '28px', color: '#ffe066', stroke: '#10223a', strokeThickness: 8 })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setVisible(false);
    const bars = [0, 1].map((k) => this.add.rectangle(0, k ? VIEW.h : 0, W, 46, 0x000000).setOrigin(0, k).setScrollFactor(0).setDepth(DEPTH.hud - 1));
    const blink = this.tweens.add({ targets: dot, alpha: 0.2, duration: 450, yoyo: true, repeat: -1 });
    let t = t0;
    const draw = () => {
      const s = rb.at(t);
      if (!s) return;
      cam.setScroll(s.camX, s.camY);
      s.p.forEach((q, i) => {
        const g = ghosts[i];
        if (!g) return;
        if (this.textures.exists(q.tex)) g.spr.setTexture(q.tex, q.frame);
        g.spr.setPosition(q.x, q.y).setFlipX(q.flip).setAlpha(q.alpha).setAngle(q.angle).setScale(q.sx, q.sy).setOrigin(q.ox, q.oy);
        g.ring.setPosition(q.x, q.y + g.spr.displayHeight * (1 - q.oy) - 2).setVisible(q.alpha > 0);
      });
      const sl = rb.speedAt(t) < 1;
      slow.setVisible(sl);
    };
    const tick = (_: number, dms: number) => {
      t += dms * rb.speedAt(t);
      if (t >= t1) return finish();
      draw();
    };
    const skip = () => this.time.delayedCall(0, finish);
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      this.events.off(Phaser.Scenes.Events.UPDATE, tick);
      this.events.off('shutdown', stop);
      this.input.keyboard?.off('keydown', skip);
      this.input.off('pointerdown', skip);
      this.input.gamepad?.off('down', skip);
      blink.stop();
      [dot, label, slow, ...bars, ...ghosts.flatMap((g) => [g.ring, g.spr])].forEach((o) => o.destroy());
      cam.setScroll(keep.x, keep.y);
      this.players.forEach((f) => f.setShown(true));
      this.victoryFx.forEach((o) => (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(true));
      this.scene.setVisible(true, 'ui');
      this.scene.resume('ui');
      this.replaying = false;
    };
    draw();
    this.events.on(Phaser.Scenes.Events.UPDATE, tick);
    // TEC-06: saiu no meio do replay: sem isto o ouvinte seguia vivo na partida seguinte.
    const stop = () => void this.events.off(Phaser.Scenes.Events.UPDATE, tick);
    this.events.once('shutdown', stop);
    // Pular: espera um instante para a tecla que abriu o replay não fechá-lo.
    this.time.delayedCall(300, () => {
      if (done) return;
      this.input.keyboard?.on('keydown', skip);
      this.input.on('pointerdown', skip);
      this.input.gamepad?.on('down', skip);
    });
  }

  private updateVictory(delta: number): void {
    this.applyCamera();
    this.level.update(this.time.now, delta);
    for (const f of this.fighters) {
      if (f !== this.winner) f.intent = emptyIntent();
      f.update(delta);
    }
    if (this.winner) this.winner.intent = { ...this.winner.intent, jump: false, attack: false };
  }

  // ---------- efeitos ----------

  private fx(key: string, x: number, y: number, scale: number, tint?: number): void {
    // Poeira e respingo: os efeitos desenhados à mão (Particle FX).
    if (key === 'dust' || key === 'splash') {
      const s = playFx(this, key === 'dust' ? 'fx_dust2' : 'fx_splash', x, y, key === 'dust' ? scale * 1.1 : scale * 1.7);
      if (s && tint !== undefined) s.setTint(tint);
      return;
    }
    const s = this.add.sprite(x, y, key).setDepth(DEPTH.fx).setScale(scale).play(key);
    if (tint !== undefined) s.setTint(tint);
    s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.destroy());
  }

  /** Renascimento: efeito na cor do jogador + "P1!"/"P2!" saltando sobre ele. */
  private announce(pi: number): void {
    const p = this.players[pi];
    this.smokeBurst(p.x, p.feet, PLAYER_TINT[pi], 0.7);
    const t = this.add
      .text(p.x, p.feet - 120, `P${pi + 1}!`, {
        fontFamily: FONT,
        fontSize: '34px',
        color: PLAYER_HEX[pi],
        stroke: '#10223a',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.fx + 2)
      .setScale(0);
    this.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, delay: 700, duration: 500, onComplete: () => t.destroy() });
  }

  /** Fumaça (bolinhas cinza que crescem e sobem) + faíscas na cor do jogador + anel no chão. */
  private smokeBurst(x: number, feet: number, tint: number, size: number): void {
    const n = burst(14 * size);
    for (let i = 0; i < n; i++) {
      const px = x + Phaser.Math.Between(-30, 30) * size;
      const py = feet - Phaser.Math.Between(4, 70) * size;
      // Baforada cinza puxada 40% para a cor do efeito (Xamã roxo, lava laranja...).
      const shade = mixColor(Phaser.Math.RND.pick([0xf2f2ee, 0xdde3e6, 0xc9d1d6, 0xe9e4da]), tint, 0.4);
      // Atrás dos lutadores e mais rala: a caveira e o inimigo continuam visíveis na fumaça.
      const puff = this.add.image(px, py, 'puff').setTint(shade).setDepth(DEPTH.fighters - 1).setScale(0.15).setAlpha(0.7);
      this.tweens.add({
        targets: puff,
        x: px + (px - x) * 0.8 + Phaser.Math.Between(-10, 10),
        y: py - Phaser.Math.Between(25, 60) * size,
        scale: Phaser.Math.FloatBetween(0.7, 1.0) * size,
        alpha: 0,
        delay: Phaser.Math.Between(0, 90),
        duration: Phaser.Math.Between(650, 950),
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
    for (let i = 0; i < burst(10 * size); i++) {
      const s = this.add.image(x, feet - 36, 'spark').setTint(tint).setDepth(DEPTH.fighters + 3).setScale(0.45);
      const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const r = Phaser.Math.Between(40, 80) * size;
      this.tweens.add({
        targets: s,
        x: x + Math.cos(a) * r,
        y: feet - 36 + Math.sin(a) * r * 0.7,
        scale: 0,
        duration: 520,
        ease: 'Cubic.easeOut',
        onComplete: () => s.destroy(),
      });
    }
    const ring = this.add.ellipse(x, feet - 2, 50, 14).setStrokeStyle(3, tint, 0.9).setDepth(DEPTH.fighters - 1).setScale(0.4);
    this.tweens.add({ targets: ring, scale: 2.4, alpha: 0, duration: 500, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
  }

  private sparks(x: number, y: number): void {
    for (let i = 0; i < burst(6); i++) {
      const s = this.add.image(x, y, 'spark').setDepth(DEPTH.fx).setScale(0.5);
      const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const r = Phaser.Math.Between(20, 44);
      this.tweens.add({
        targets: s,
        x: x + Math.cos(a) * r,
        y: y + Math.sin(a) * r,
        scale: 0,
        duration: 260,
        onComplete: () => s.destroy(),
      });
    }
  }

}

function bodyBox(f: Fighter): HitBox {
  const b = f.body;
  return { x1: b.left, x2: b.right, y1: b.top, y2: b.bottom };
}

/**
 * Alvo dos tiros: a caixa de colisão (50 px) é mais baixa que o desenho, e o osso, que sai em
 * arco, passava por cima da cabeça (do lagarto, por exemplo) sem acertar. Para tiros, a altura é
 * a do corpo desenhado (até a cabeça); agachado, continua baixa (dá para escapar por baixo).
 */
function shotBox(f: Fighter): HitBox {
  const b = f.body;
  const tall = f.crouching ? b.height : Math.max(b.height, f.def.head * 0.85);
  return { x1: b.left - 4, x2: b.right + 4, y1: b.bottom - tall, y2: b.bottom };
}

function projBox(p: Projectile): HitBox {
  return { x1: p.sprite.x - 12, x2: p.sprite.x + 12, y1: p.sprite.y - 6, y2: p.sprite.y + 6 };
}

function overlap(a: HitBox, b: HitBox): boolean {
  return a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
}
