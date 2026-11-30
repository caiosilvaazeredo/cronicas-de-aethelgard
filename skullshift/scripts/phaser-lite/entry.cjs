// Phaser enxuto do Skullshift: igual ao phaser-arcade-physics, sem o que o jogo não usa
// (mapas de tiles, vídeo, DOM, fontes bitmap, malhas, shaders, som do Phaser...).
// Gerado por scripts/build-phaser.mjs -> vendor/phaser-lite.js.
var CONST = require('../../node_modules/phaser/src/const');
var Extend = require('../../node_modules/phaser/src/utils/object/Extend');
var Phaser = {
  Actions: require('../../node_modules/phaser/src/actions'),
  Animations: require('../../node_modules/phaser/src/animations'),
  BlendModes: require('../../node_modules/phaser/src/renderer/BlendModes'),
  Cache: require('../../node_modules/phaser/src/cache'),
  Cameras: require('../../node_modules/phaser/src/cameras'),
  Core: require('../../node_modules/phaser/src/core'),
  Class: require('../../node_modules/phaser/src/utils/Class'),
  Data: require('../../node_modules/phaser/src/data'),
  Display: require('../../node_modules/phaser/src/display'),
  Events: require('../../node_modules/phaser/src/events'),
  Game: require('../../node_modules/phaser/src/core/Game'),
  GameObjects: require('./gameobjects.cjs'),
  Geom: require('../../node_modules/phaser/src/geom'),
  Input: require('../../node_modules/phaser/src/input'),
  Loader: require('./loader.cjs'),
  Math: require('../../node_modules/phaser/src/math'),
  Physics: { Arcade: require('../../node_modules/phaser/src/physics/arcade') },
  Plugins: require('../../node_modules/phaser/src/plugins'),
  Renderer: require('../../node_modules/phaser/src/renderer'),
  Scale: require('../../node_modules/phaser/src/scale'),
  ScaleModes: require('../../node_modules/phaser/src/renderer/ScaleModes'),
  Scene: require('../../node_modules/phaser/src/scene/Scene'),
  Scenes: require('../../node_modules/phaser/src/scene'),
  Structs: require('../../node_modules/phaser/src/structs'),
  Textures: require('../../node_modules/phaser/src/textures'),
  Time: require('../../node_modules/phaser/src/time'),
  Tweens: require('../../node_modules/phaser/src/tweens'),
  Utils: require('../../node_modules/phaser/src/utils'),
};
Phaser = Extend(false, Phaser, CONST);
module.exports = Phaser;
globalThis.Phaser = Phaser;
