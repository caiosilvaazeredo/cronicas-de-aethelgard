import { initBounty } from './game/bounty';
import { BountyScene } from './scenes/BountyScene';
import { VillageScene } from './scenes/VillageScene';
import { MakerScene } from './scenes/MakerScene';
import { MinigameScene } from './scenes/MinigameScene';
import { DungeonScene } from './scenes/DungeonScene';
import { CoopScene } from './scenes/CoopScene';
import { installTransitions, TRANSITION_SCENE } from './ui/transition';
import Phaser from 'phaser';
import { GRAVITY, VIEW, W, applyView, computeView, gameBox } from './config';
import { scaleFor } from './ui/fit';
import { relayoutAll, viewChanged } from './ui/relayout';
import { PreloadScene } from './scenes/PreloadScene';
import { LoadingScene } from './scenes/LoadingScene';
import { ShopScene } from './scenes/ShopScene';
import { LoadoutScene } from './scenes/LoadoutScene';
import { JournalScene } from './scenes/JournalScene';
import { CreditsScene } from './scenes/CreditsScene';
import { BootScene } from './scenes/BootScene';
import { ControlsScene } from './scenes/ControlsScene';
import { HowToScene } from './scenes/HowToScene';
import { MenuScene } from './scenes/MenuScene';
import { OnlineScene } from './scenes/OnlineScene';
import { ReportScene } from './scenes/ReportScene';
import { MapScene } from './scenes/MapScene';
import { WorldScene } from './scenes/WorldScene';
import { MemoryScene } from './scenes/MemoryScene';
import { StoryScene } from './scenes/StoryScene';
import { SlotsScene } from './scenes/SlotsScene';
import { SettingsScene } from './scenes/SettingsScene';
import { RemapScene } from './scenes/RemapScene';
import { applySettings, settings } from './game/settings';
import { bootWindow } from './game/screenmode';
import { gfx, installQuality, SCALES } from './game/quality';
import { installMeter } from './ui/meter';
import { initPwa } from './game/pwa';
import { installLazyGame } from './game/gamechunk';
import { LEVELS } from './game/level';
import { applyStoredEdits, refreshPublished } from './editor/store';
import { checkStorage, markReady, watchCanvas, watchErrors } from './game/health';
import { LanguageScene } from './scenes/LanguageScene';
import { hookText, initI18n, langInfo } from './i18n';
import { retext, sharpenText } from './ui/sharptext';
import { installHiRes, updateHiRes } from './ui/hires';

applyView(computeView());
// Textos em resolução maior e suavizados (sem borrar nem serrilhar).
sharpenText(() => gfx().textRes);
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
  // A janela pode ter mudado enquanto o idioma e a fonte carregavam.
  applyView(computeView());
  laid = sizeNow();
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
    scene: [PreloadScene, BootScene, MenuScene, OnlineScene, SlotsScene, ControlsScene, HowToScene, MapScene, WorldScene, MemoryScene, StoryScene, SettingsScene, RemapScene, LoadingScene, ShopScene, LoadoutScene, JournalScene, CreditsScene, LanguageScene, DungeonScene, VillageScene, MinigameScene, MakerScene, CoopScene, ReportScene, BountyScene, TRANSITION_SCENE],
  });
  installTransitions(game);
  (window as unknown as { __skullshift: Phaser.Game }).__skullshift = game;
  game.events.once('ready', () => {
    document.getElementById('boot')?.remove();
    markReady();
    watchErrors();
    watchCanvas(game.canvas);
    void checkStorage();
    void initBounty();
    applySettings();
    // Versão de computador: janela, monitor e tamanho salvos.
    bootWindow();
    // Computador: desenha na resolução da janela (até 2×).
    installHiRes(game, () => gfx().hires, () => SCALES[gfx().renderScale] ?? 1);
    installQuality(game, Phaser, { rescale: updateHiRes, retext: () => retext(game) });
    installMeter(game);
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
 * Celular girou, a barra do navegador apareceu ou a janela mudou: se a diferença importa, troca o
 * tamanho do canvas e cada tela se refaz (src/ui/relayout.ts).
 */
let timer = 0;
function sizeNow() {
  const v = computeView();
  const b = gameBox();
  return { ...v, k: scaleFor(b.w, b.h, v.h) };
}
/** Tamanho em que as telas de agora foram montadas. */
let laid = sizeNow();

/** Escrevendo num campo da página: o teclado do celular muda a altura, e refazer apagaria o texto. */
function typing(): boolean {
  const el = document.activeElement as HTMLInputElement | null;
  return !!el && (el.isContentEditable || el.matches('textarea, input:not([type=range], [type=checkbox], [type=radio], [type=button], [type=color], [type=file])'));
}
function refit(): void {
  if (!game || typing()) return;
  if (!game.isRunning) return void (timer = window.setTimeout(refit, 300));
  const now = sizeNow();
  if (!viewChanged(laid, now)) return;
  const done = relayoutAll(game, () => {
    applyView(now);
    if (game.scale.height !== VIEW.h) game.scale.setGameSize(W, VIEW.h);
  });
  if (done) laid = now;
  else timer = window.setTimeout(refit, 300);
}
function onResize(): void {
  window.clearTimeout(timer);
  timer = window.setTimeout(refit, computeView().portrait === VIEW.portrait ? 400 : 150);
}
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', onResize);
window.addEventListener('focusout', onResize);
