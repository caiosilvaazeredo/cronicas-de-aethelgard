// Compila a ponte nativa (skullsteam.node) com o Steamworks SDK que você baixou da Valve.
// Uso (na pasta desktop/):  node native/build.cjs /caminho/do/sdk     (ou o .zip do SDK)
// Precisa de: Node com npm (traz o node-gyp), Python 3 e um compilador C++
//   (Windows: Visual Studio Build Tools com "Desenvolvimento para desktop com C++";
//    macOS: Xcode Command Line Tools; Linux: build-essential).
// Saída: native/build/Release/skullsteam.node + a biblioteca da Steam ao lado.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const arg = process.argv[2] || process.env.STEAMWORKS_SDK;
if (!arg) {
  console.error('Uso: node native/build.cjs <pasta do SDK ou steamworks_sdk.zip>');
  process.exit(1);
}
let root = path.resolve(arg);
if (root.endsWith('.zip')) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'steamsdk-'));
  if (process.platform === 'win32') execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${root}' -DestinationPath '${tmp}'`], { stdio: 'inherit' });
  else execFileSync('unzip', ['-q', root, '-d', tmp]);
  root = tmp;
}
const sdk = [root, path.join(root, 'sdk')].find((p) => fs.existsSync(path.join(p, 'public', 'steam', 'steam_api.h')));
if (!sdk) {
  console.error('Não achei public/steam/steam_api.h em', root);
  process.exit(1);
}
const here = __dirname;
// node-gyp que vem dentro do npm (sem baixar nada); se não achar, usa o npx.
const npmGyp = [
  path.join(path.dirname(process.execPath), '..', 'lib', 'node_modules', 'npm', 'node_modules', 'node-gyp', 'bin', 'node-gyp.js'),
  path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'node_modules', 'node-gyp', 'bin', 'node-gyp.js'),
].find((p) => fs.existsSync(p));
const env = { ...process.env, STEAMWORKS_SDK: sdk };
if (npmGyp) execFileSync(process.execPath, [npmGyp, 'rebuild'], { cwd: here, env, stdio: 'inherit' });
else execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['--yes', 'node-gyp', 'rebuild'], { cwd: here, env, stdio: 'inherit', shell: process.platform === 'win32' });

const out = path.join(here, 'build', 'Release');
const lib = { win32: ['win64', 'steam_api64.dll'], darwin: ['osx', 'libsteam_api.dylib'], linux: ['linux64', 'libsteam_api.so'] }[process.platform];
if (lib) fs.copyFileSync(path.join(sdk, 'redistributable_bin', lib[0], lib[1]), path.join(out, lib[1]));
const readme = path.join(sdk, 'Readme.txt');
const ver = fs.existsSync(readme) && /^v(\d+\.\d+)/m.exec(fs.readFileSync(readme, 'utf8'));
console.log(`Pronto: ${path.join(out, 'skullsteam.node')}${ver ? ` (Steamworks SDK ${ver[1]})` : ''}`);
