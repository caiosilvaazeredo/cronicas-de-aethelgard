// Skullshift para computador: abre o build da web numa janela e liga a Steam (se estiver aberta).
const { app, BrowserWindow, ipcMain, protocol, net } = require('electron');
const { pathToFileURL } = require('url');

// O jogo é servido por app://skullshift/ (e não file://): módulos JS, fetch das fontes e o
// carregador do Phaser funcionam como na web.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);
const fs = require('fs');
const path = require('path');

/** App ID da Steam: troque 480 (Spacewar, o app de teste da Valve) pelo ID do jogo. */
function appId() {
  for (const p of [path.join(process.cwd(), 'steam_appid.txt'), path.join(path.dirname(process.execPath), 'steam_appid.txt'), path.join(__dirname, 'steam_appid.txt')]) {
    try {
      const n = parseInt(fs.readFileSync(p, 'utf8'), 10);
      if (n) return n;
    } catch {
      /* próximo */
    }
  }
  return 480;
}

/** Overlay da Steam no Electron (o mesmo truque do steamworks.js): GPU no processo e repintura contínua. */
function enableOverlay() {
  app.commandLine.appendSwitch('in-process-gpu');
  app.commandLine.appendSwitch('disable-direct-composition');
  const repaint = (bw) => {
    const t = setInterval(() => {
      if (bw.isDestroyed()) clearInterval(t);
      else if (!bw.webContents.isPainting()) bw.webContents.invalidate();
    }, 1000 / 60);
  };
  app.on('browser-window-created', (_e, bw) => repaint(bw));
}

/**
 * Liga a Steam e devolve uma interface única. Prefere a ponte nativa compilada com o Steamworks SDK
 * (native/build.cjs, SDK 1.65); sem ela, usa o steamworks.js (que traz um SDK mais antigo).
 */
function loadSteam(id) {
  try {
    const n = require('./native/build/Release/skullsteam.node');
    n.init(id);
    setInterval(() => n.runCallbacks(), 1000 / 30);
    app.on('will-quit', () => n.shutdown());
    enableOverlay();
    return {
      kind: 'Steamworks SDK (ponte nativa)',
      name: () => n.personaName(),
      achieve: (api) => n.isAchieved(api) || n.activateAchievement(api),
      cloud: { enabled: () => n.cloudEnabled(), exists: (f) => n.cloudExists(f), read: (f) => n.cloudRead(f), write: (f, t) => n.cloudWrite(f, t) },
      presence: (k, v) => n.setRichPresence(k, v),
    };
  } catch (e) {
    if (!/Cannot find module/.test(String(e && e.message))) console.warn('Ponte nativa da Steam falhou:', e && e.message);
  }
  try {
    const sw = require('steamworks.js');
    const c = sw.init(id);
    sw.electronEnableSteamOverlay();
    return {
      kind: 'steamworks.js',
      name: () => c.localplayer.getName(),
      achieve: (api) => c.achievement.isActivated(api) || c.achievement.activate(api),
      cloud: { enabled: () => c.cloud.isEnabledForAccount() && c.cloud.isEnabledForApp(), exists: (f) => c.cloud.fileExists(f), read: (f) => c.cloud.readFile(f), write: (f, t) => c.cloud.writeFile(f, t) },
      presence: (k, v) => c.localplayer.setRichPresence(k, v),
    };
  } catch (e) {
    console.warn('Steam indisponível, o jogo roda sem ela:', e && e.message);
  }
  return null;
}

const steam = loadSteam(appId());
if (steam) console.log('Steam ligada via', steam.kind);

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 960,
    minHeight: 540,
    useContentSize: true,
    backgroundColor: '#0e1a2b',
    autoHideMenuBar: true,
    title: 'Skullshift',
    icon: path.join(__dirname, 'game', 'icons', 'icon-512.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false },
  });
  win.setMenu(null);
  win.loadURL('app://skullshift/index.html');
  // F11 alterna a tela cheia, como nos jogos de PC.
  win.webContents.on('before-input-event', (_e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') win.setFullScreen(!win.isFullScreen());
  });
}

ipcMain.on('steam:name', (e) => {
  try {
    e.returnValue = steam ? steam.name() : '';
  } catch {
    e.returnValue = '';
  }
});
ipcMain.on('steam:achievement', (_e, api) => {
  try {
    if (steam) steam.achieve(api);
  } catch (err) {
    console.warn('Conquista não enviada:', api, err && err.message);
  }
});
// Steam Cloud: o save inteiro (as chaves skullshift.* do navegador) num arquivo só. A Steam
// sincroniza o arquivo entre computadores; o preload decide qual lado é o mais novo.
const CLOUD_FILE = 'skullshift_save.json';
ipcMain.on('steam:cloudLoad', (e) => {
  try {
    e.returnValue = steam && steam.cloud.enabled() && steam.cloud.exists(CLOUD_FILE) ? steam.cloud.read(CLOUD_FILE) : '';
  } catch {
    e.returnValue = '';
  }
});
function cloudSave(text) {
  try {
    if (steam && typeof text === 'string' && text.length < 4_000_000 && steam.cloud.enabled()) steam.cloud.write(CLOUD_FILE, text);
  } catch (err) {
    console.warn('Save não foi para a nuvem:', err && err.message);
  }
}
ipcMain.on('steam:cloudSave', (_e, text) => cloudSave(text));
// Última gravação ao fechar (síncrona: a janela espera a Steam receber o arquivo).
ipcMain.on('steam:cloudSaveSync', (e, text) => {
  cloudSave(text);
  e.returnValue = true;
});
// Rich Presence: "Minas dos Goblins 9 — Tesouro dos Goblins" na lista de amigos. O texto entra
// no token #Status (ver steam_richpresence.vdf, que vai para o painel do Steamworks).
ipcMain.on('steam:presence', (_e, text) => {
  try {
    if (!steam) return;
    const t = String(text ?? '').slice(0, 250);
    steam.presence('status', t || null);
    steam.presence('steam_display', t ? '#Status' : null);
  } catch {
    /* sem Steam */
  }
});
ipcMain.on('window:resolution', (_e, w, h) => {
  // Tamanho inválido derrubaria o processo principal (setContentSize não aceita NaN).
  if (!win || win.isFullScreen() || !Number.isInteger(w) || !Number.isInteger(h) || w < 640 || h < 360) return;
  win.setContentSize(w, h);
  win.center();
});
ipcMain.on('app:quit', () => app.quit());

app.whenReady().then(() => {
  const root = path.join(__dirname, 'game');
  protocol.handle('app', (req) => {
    const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '');
    const file = path.normalize(path.join(root, rel || 'index.html'));
    // Só arquivos dentro de game/ (startsWith(root) sozinho deixava passar uma pasta vizinha
    // com o nome começando igual, como game-velho/).
    if (file !== root && !file.startsWith(root + path.sep)) return new Response('', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
  createWindow();
});
app.on('window-all-closed', () => app.quit());
