const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pbDesktop', {
  platform: process.platform,
  onSaved: (cb) => ipcRenderer.on('pb-saved', (e, info) => cb(info)),
  reveal: (p) => ipcRenderer.send('pb-reveal', p)
});
