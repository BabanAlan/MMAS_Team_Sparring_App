const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let mainWindow = null;
let scoreboardWindow = null;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'Team Sparring',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const isDev = !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
    if (scoreboardWindow && !scoreboardWindow.isDestroyed()) {
      scoreboardWindow.close();
    }
  });
}

function createScoreboardWindow() {
  if (scoreboardWindow && !scoreboardWindow.isDestroyed()) {
    scoreboardWindow.focus();
    return;
  }

  scoreboardWindow = new BrowserWindow({
    width: 800,
    height: 600,
    title: 'Табло',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const isDev = !app.isPackaged;
  if (isDev) {
    scoreboardWindow.loadURL('http://localhost:5173?type=scoreboard');
  } else {
    scoreboardWindow.loadFile(path.join(__dirname, '../dist/index.html'), {
      query: { type: 'scoreboard' },
    });
  }

  scoreboardWindow.on('closed', () => {
    scoreboardWindow = null;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('scoreboard-closed');
    }
  });
}

app.whenReady().then(() => {
  createMainWindow();

  ipcMain.on('open-scoreboard', () => {
    createScoreboardWindow();
  });

  ipcMain.on('update-scoreboard', (_event, blue, red) => {
    if (scoreboardWindow && !scoreboardWindow.isDestroyed()) {
      scoreboardWindow.webContents.send('score-update', { blue, red });
    }
  });

  ipcMain.on('close-scoreboard', () => {
    if (scoreboardWindow && !scoreboardWindow.isDestroyed()) {
      scoreboardWindow.close();
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
