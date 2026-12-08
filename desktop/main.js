// Peilbalk voor de Mac: dezelfde webapp in een eigen venster, met systeemgeluid via macOS (CoreAudio tap).
const { app, BrowserWindow, session, desktopCapturer, protocol, net, shell, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);
const SMOKE = process.argv.includes('--smoke');
const ROOT = path.join(__dirname, 'app');
let win;

function createWindow() {
  win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 820, minHeight: 560, backgroundColor: '#1b1b1b', show: !SMOKE,
    title: 'Peilbalk',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, backgroundThrottling: false }
  });
  win.loadURL('app://peilbalk/index.html');
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) { e.preventDefault(); shell.openExternal(url); } });
}

app.whenReady().then(() => {
  // bestanden van de app serveren via app:// (veilig en met werkende worklets en fetch)
  protocol.handle('app', (req) => {
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname);
    if (!p || p === '/') p = '/index.html';
    const f = path.normalize(path.join(ROOT, p));
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) return new Response('Niet gevonden', { status: 404 });
    return net.fetch(pathToFileURL(f).toString());
  });

  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(['media', 'display-capture', 'clipboard-sanitized-write', 'fullscreen', 'notifications'].includes(perm)));
  ses.setPermissionCheckHandler((wc, perm) => ['media', 'display-capture', 'clipboard-sanitized-write', 'fullscreen'].includes(perm));
  // "Intern": systeemgeluid van de Mac via loopback (macOS 14.2+ gebruikt de CoreAudio tap)
  ses.setDisplayMediaRequestHandler((request, callback) => {
    desktopCapturer.getSources({ types: ['screen'] }).then((sources) => {
      if (!sources.length) return callback({});
      callback({ video: sources[0], audio: 'loopback' });
    }).catch(() => callback({}));
  }, { useSystemPicker: false });

  // downloads (video's en opnames) direct bewaren in Films/Peilbalk of Muziek/Peilbalk
  ses.on('will-download', (e, item) => {
    const name = item.getFilename();
    const isAudio = /\.(wav|m4a|mp3|flac)$/i.test(name);
    const dir = path.join(app.getPath(isAudio ? 'music' : 'videos'), 'Peilbalk');
    fs.mkdirSync(dir, { recursive: true });
    let target = path.join(dir, name), k = 2;
    while (fs.existsSync(target)) { const ext = path.extname(name); target = path.join(dir, path.basename(name, ext) + ' ' + (k++) + ext); }
    item.setSavePath(target);
    item.once('done', (ev, state) => { if (win && !win.isDestroyed()) win.webContents.send('pb-saved', { state, path: target, folder: isAudio ? 'Muziek › Peilbalk' : 'Films › Peilbalk' }); });
  });
  ipcMain.on('pb-reveal', (e, p) => { if (p) shell.showItemInFolder(p); });

  createWindow();

  if (SMOKE) {
    // rooktest voor de build: laden, fouten verzamelen, rapport wegschrijven en stoppen
    const errs = [];
    win.webContents.on('console-message', (ev) => { if (ev.level === 'error' || ev.level === 3) errs.push(String(ev.message)); });
    win.webContents.on('render-process-gone', (e, d) => errs.push('renderer weg: ' + d.reason));
    setTimeout(async () => {
      let info = {};
      try { info = await win.webContents.executeJavaScript(`({title:document.title,tabs:[...document.querySelectorAll('#tabbar button')].map(b=>b.dataset.tab),mods:document.querySelectorAll('#row .mod').length,desktop:!!window.pbDesktop,canInt:!!(navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia),webcodecs:!!window.VideoEncoder,worklet:!!(window.AudioContext&&'audioWorklet' in AudioContext.prototype)})`); } catch (e) { errs.push('eval: ' + e.message); }
      const out = process.env.PB_SMOKE_OUT || path.join(app.getPath('temp'), 'peilbalk-smoke.json');
      fs.writeFileSync(out, JSON.stringify({ info, errs }, null, 2));
      app.quit();
    }, 8000);
  }
});

app.on('window-all-closed', () => app.quit());
