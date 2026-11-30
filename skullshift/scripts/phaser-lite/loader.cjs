// Só os tipos de arquivo que o jogo baixa: imagem, folha de sprites e SVG.
var Loader = {
  Events: require('../../node_modules/phaser/src/loader/events'),
  FileTypes: {
    ImageFile: require('../../node_modules/phaser/src/loader/filetypes/ImageFile'),
    SpriteSheetFile: require('../../node_modules/phaser/src/loader/filetypes/SpriteSheetFile'),
    SVGFile: require('../../node_modules/phaser/src/loader/filetypes/SVGFile'),
  },
  File: require('../../node_modules/phaser/src/loader/File'),
  FileTypesManager: require('../../node_modules/phaser/src/loader/FileTypesManager'),
  GetURL: require('../../node_modules/phaser/src/loader/GetURL'),
  LoaderPlugin: require('../../node_modules/phaser/src/loader/LoaderPlugin'),
  MergeXHRSettings: require('../../node_modules/phaser/src/loader/MergeXHRSettings'),
  MultiFile: require('../../node_modules/phaser/src/loader/MultiFile'),
  XHRLoader: require('../../node_modules/phaser/src/loader/XHRLoader'),
  XHRSettings: require('../../node_modules/phaser/src/loader/XHRSettings'),
};
module.exports = require('../../node_modules/phaser/src/utils/object/Extend')(false, Loader, require('../../node_modules/phaser/src/loader/const'));
