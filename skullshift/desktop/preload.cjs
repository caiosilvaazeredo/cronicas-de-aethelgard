// Expõe ao jogo só o necessário (window.skullshiftSteam); ver src/game/platform.ts.
const { contextBridge, ipcRenderer } = require('electron');

// ---------- Steam Cloud ----------
// O jogo guarda tudo no localStorage (chaves "skullshift.*"). Antes de o jogo abrir, se a cópia
// da nuvem for mais nova que a local, ela entra no lugar; depois, a cada 20 s (e ao fechar), o
// que mudou sobe para a nuvem. "skullshift.cloud.at" marca a hora da última mudança sincronizada.
const AT = 'skullshift.cloud.at';
function snapshot() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('skullshift.') && k !== AT) data[k] = localStorage.getItem(k);
  }
  return data;
}
let pushed = '';
try {
  const raw = ipcRenderer.sendSync('steam:cloudLoad');
  const cloud = raw ? JSON.parse(raw) : null;
  const localAt = Number(localStorage.getItem(AT)) || 0;
  if (cloud && typeof cloud.at === 'number' && cloud.data && typeof cloud.data === 'object' && cloud.at > localAt) {
    for (const [k, v] of Object.entries(cloud.data)) if (k.startsWith('skullshift.') && typeof v === 'string') localStorage.setItem(k, v);
    localStorage.setItem(AT, String(cloud.at));
  }
  pushed = JSON.stringify(snapshot());
} catch (err) {
  console.warn('Steam Cloud indisponível:', err && err.message);
}
function push(sync) {
  try {
    const data = snapshot();
    const json = JSON.stringify(data);
    if (json === pushed) return;
    const at = Date.now();
    localStorage.setItem(AT, String(at));
    const text = JSON.stringify({ at, data });
    if (sync) ipcRenderer.sendSync('steam:cloudSaveSync', text);
    else ipcRenderer.send('steam:cloudSave', text);
    pushed = json;
  } catch {
    /* sem armazenamento */
  }
}
setInterval(() => push(false), 20000);
window.addEventListener('beforeunload', () => push(true));

contextBridge.exposeInMainWorld('skullshiftSteam', {
  personaName: ipcRenderer.sendSync('steam:name') || undefined,
  activateAchievement: (api) => ipcRenderer.send('steam:achievement', String(api)),
  setResolution: (w, h) => ipcRenderer.send('window:resolution', Number(w), Number(h)),
  setWindow: (o) => ipcRenderer.send('window:set', { mode: Number(o.mode), monitor: Number(o.monitor), w: Number(o.w), h: Number(o.h), vsync: !!o.vsync }),
  windowState: () => ipcRenderer.sendSync('window:state'),
  onWindowMode: (cb) => ipcRenderer.on('window:mode', (_e, m) => cb(Number(m))),
  relaunch: () => {
    push(true);
    ipcRenderer.send('app:relaunch');
  },
  setPresence: (text) => ipcRenderer.send('steam:presence', String(text ?? '')),
  saveNow: () => push(false),
  quit: () => {
    push(true);
    ipcRenderer.send('app:quit');
  },
});
