import Phaser from 'phaser';

/**
 * A fase (GameScene + UIScene e todos os sistemas: chefes, mar, nave, quebra-cabeça...) fica num
 * arquivo à parte, baixado só depois que o menu aparece (prefetchGame) ou quando alguém abre a
 * fase. Qualquer scene.start/launch/run/switch para 'game' ou 'ui' antes disso espera o download
 * e segue sozinho; o resto do jogo não precisa saber.
 */
const LAZY = new Set(['game', 'ui']);
let loading: Promise<void> | null = null;
let ready = false;

export function gameReady(): boolean {
  return ready;
}

export function prefetchGame(game: Phaser.Game): Promise<void> {
  if (!loading) {
    loading = Promise.all([import('../scenes/GameScene'), import('../scenes/UIScene')])
      .then(([g, u]) => {
        game.scene.add('game', g.GameScene, false);
        game.scene.add('ui', u.UIScene, false);
        // Mesma ordem de desenho de antes: ... história, fase, interface, configurações ...
        game.scene.moveBelow('settings', 'game');
        game.scene.moveBelow('settings', 'ui');
        ready = true;
      })
      .catch((err: unknown) => {
        // Sem internet e sem cópia offline: tenta de novo no próximo pedido.
        loading = null;
        throw err;
      });
  }
  return loading;
}

type Starter = (this: Phaser.Scenes.ScenePlugin, key: string, data?: object) => Phaser.Scenes.ScenePlugin;

/** Faz scene.start('game') etc. esperarem o arquivo da fase. Chamar uma vez, antes do jogo. */
export function installLazyGame(): void {
  const proto = Phaser.Scenes.ScenePlugin.prototype as unknown as Record<string, Starter>;
  let pending = 0;
  for (const m of ['start', 'launch', 'run', 'switch']) {
    const orig = proto[m];
    proto[m] = function (this: Phaser.Scenes.ScenePlugin, key: string, data?: object) {
      if (ready || typeof key !== 'string' || !LAZY.has(key)) return orig.call(this, key, data);
      // Só vale o último pedido (dois toques seguidos não abrem a fase duas vezes).
      const ticket = ++pending;
      const retry = (n: number): void => {
        prefetchGame(this.systems.game)
          .then(() => {
            if (ticket === pending) orig.call(this, key, data);
          })
          .catch(() => {
            if (n > 0) window.setTimeout(() => retry(n - 1), 1500);
          });
      };
      retry(5);
      return this;
    };
  }
}
