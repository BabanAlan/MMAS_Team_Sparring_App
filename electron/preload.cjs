const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  openScoreboard: () => ipcRenderer.send('open-scoreboard'),
  updateScoreboard: (blue, red) => ipcRenderer.send('update-scoreboard', blue, red),
  closeScoreboard: () => ipcRenderer.send('close-scoreboard'),
  onScoreUpdate: (callback) => ipcRenderer.on('score-update', (_e, data) => callback(data)),
  onScoreboardClosed: (callback) => ipcRenderer.on('scoreboard-closed', () => callback()),
});

window.electronLoaded = true;
