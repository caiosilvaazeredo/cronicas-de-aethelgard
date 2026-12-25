import { VillageScene } from './scenes/VillageScene';
import { MakerScene } from './scenes/MakerScene';
import { MinigameScene } from './scenes/MinigameScene';
import { DungeonScene } from './scenes/DungeonScene';
import { CoopScene } from './scenes/CoopScene';
import { installTransitions, TRANSITION_SCENE } from './ui/transition';
import Phaser from 'phaser';
import { GRAVITY, VIEW, W, computeView } from './config';
import { PreloadScene } from './scenes/PreloadScene';
import { LoadingScene } from './scenes/LoadingScene';
import { ShopScene } from './scenes/ShopScene';
import { LoadoutScene } from './scenes/LoadoutScene';
import { JournalScene } from './scenes/JournalScene';
import { CreditsScene } from './scenes/CreditsScene';
import { BootScene } from './scenes/BootScene';
import { ControlsScene } from './scenes/ControlsScene';
import type { GameScene } from './scenes/GameScene';
import { HowToScene } from './scenes/HowToScene';
import { MenuScene } from './scenes/MenuScene';
import { OnlineScene } from './scenes/OnlineScene';
import { MapScene } from './scenes/MapScene';
import { WorldScene } from './scenes/WorldScene';
import { MemoryScene } from './scenes/MemoryScene';
import { StoryScene } from './scenes/StoryScene';
import { SlotsScene } from './scenes/SlotsScene';
import { SettingsScene } from './scenes/SettingsScene';
import { RemapScene } from './scenes/RemapScene';
import { applySettings, settings } from './game/settings';
import { applyResolution } from './game/platform';
import { initPwa } from './game/pwa';
import { installLazyGame } from './game/gamechunk';
import { LEVELS } from './game/level';
import { applyStoredEdits, refreshPublished } from './editor/store';
import { checkStorage, markReady, watchCanvas, watchErrors } from './game/health';
import { LanguageScene } from './scenes/LanguageScene';
import { hookText, initI18n, langInfo } from './i18n';
import { sharpenText } from './ui/sharptext';
import { installHiRes } from './ui/hires';

Object.assign(VIEW, computeView());
// Textos em resolução maior e suavizados (sem borrar nem serrilhar).
sharpenText();
initPwa();
// A fase vem num arquivo à parte (src/game/gamechunk.ts).
installLazyGame();
// Fases editadas no editor (as que vieram com o jogo e as deste navegador).
applyStoredEdits(LEVELS as never);

/** Carrega a fonte antes de desenhar qualquer texto (sem ela, usa a reserva). */
async function loadFace(family: string, url: string): Promise<void> {
  try {
    const res = await fetch(url);
    if (!res.ok) return;
    const face = new FontFace(family, await res.arrayBuffer());
    await face.load();
    (document.fonts as unknown as { add(f: FontFace): void }).add(face);
  } catch {
    /* fonte reserva */
  }
}
async function loadFont(): Promise<void> {
  // Cada idioma pode trocar as fontes (mesmo nome de família, arquivo com o alfabeto dele).
  // '' = nenhuma: o navegador usa a fonte do aparelho (japonês, chinês, coreano).
  const l = langInfo();
  const jobs: Array<Promise<void>> = [];
  if (l.display !== '') jobs.push(loadFace('Anak Manja PT', `./fonts/${l.display ?? 'anak-manja-pt.woff2'}`));
  if (l.body !== '') jobs.push(loadFace('Matcha Style', `./fonts/${l.body ?? 'matcha-style.woff2'}`));
  await Promise.all(jobs);
}
let game: Phaser.Game;

/**
 * Proteção: animação tocando sem quadro atual (criada antes de a textura chegar, ou trocada no
 * meio pelas texturas geradas aos poucos) derrubava o jogo ("isLast" de null). Agora ela só para.
 */
{
  const proto = Phaser.Animations.AnimationState.prototype as unknown as { update: (t: number, d: number) => void; isPlaying: boolean; currentFrame: unknown };
  const orig = proto.update;
  proto.update = function (this: typeof proto, t: number, d: number) {
    if (this.isPlaying && !this.currentFrame) {
      this.isPlaying = false;
      return;
    }
    try {
      orig.call(this, t, d);
    } catch {
      // O quadro sumiu no meio do avanço (salto grande de tempo, textura trocada): só para.
      this.isPlaying = false;
    }
  };
}

function boot(): void {
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: W,
    height: VIEW.h,
    backgroundColor: '#0e1a2b',
    pixelArt: true,
    // Celular: pede a GPU de alto desempenho; sem contexto de menu no toque longo.
    render: { powerPreference: 'high-performance' },
    disableContextMenu: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: GRAVITY }, debug: false } },
    input: { gamepad: true, activePointers: 5 },
    scene: [PreloadScene, BootScene, MenuScene, OnlineScene, SlotsScene, ControlsScene, HowToScene, MapScene, WorldScene, MemoryScene, StoryScene, SettingsScene, RemapScene, LoadingScene, ShopScene, LoadoutScene, JournalScene, CreditsScene, LanguageScene, DungeonScene, VillageScene, MinigameScene, MakerScene, CoopScene, TRANSITION_SCENE],
  });
  installTransitions(game);
  (window as unknown as { __skullshift: Phaser.Game }).__skullshift = game;
  game.events.once('ready', () => {
    document.getElementById('boot')?.remove();
    markReady();
    watchErrors();
    watchCanvas(game.canvas);
    void checkStorage();
    applySettings();
    applyResolution(settings().resolution);
    // Computador: desenha na resolução da janela (até 2×).
    installHiRes(game, () => settings().hires);
  });
}
// Fases editadas publicadas no GitHub depois desta versão: busca junto com o idioma (até 2,5 s).
const published = refreshPublished(LEVELS as never).catch(() => false);
initI18n()
  .then(() => published)
  .then(() => {
    hookText();
    return loadFont();
  })
  .finally(boot);

/**
 * Celular girou (ou a janela mudou de formato): troca o tamanho do canvas e reorganiza.
 * Menus são redesenhados; a partida continua, só a câmera e a interface mudam.
 */
let timer = 0;
function onResize(): void {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (!game) return;
    const v = computeView();
    if (v.portrait === VIEW.portrait && Math.abs(v.h - VIEW.h) < 60) return;
    Object.assign(VIEW, v);
    game.scale.setGameSize(W, VIEW.h);
    for (const s of game.scene.getScenes(true)) {
      const key = s.scene.key;
      if (key === 'game') (s as GameScene).relayout();
      else if (key === 'menu' || key === 'slots' || key === 'settings' || key === 'controls' || key === 'howto' || key === 'map' || key === 'world' || key === 'memory' || key === 'vn' || key === 'language' || key === 'coop') {
        s.scene.restart((s as unknown as { lastData?: object }).lastData);
      }
    }
  }, 150);
}
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', onResize);

