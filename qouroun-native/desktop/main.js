const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const path = require('path');
const piper = require('./piper-run');
const base = app.isPackaged ? process.resourcesPath : __dirname;
ipcMain.handle('piper:available', () => { try { return piper.available(base); } catch (e) { return false; } });
ipcMain.handle('piper:speak', async (_e, text, rate) => { const b = await piper.synth(base, text, rate); return new Uint8Array(b); });
function createWindow() {
  const win = new BrowserWindow({ width: 1200, height: 900, autoHideMenuBar: true, title: 'الحاسب الفلكي للقرون', webPreferences: { contextIsolation: true, preload: path.join(__dirname, 'preload.js') } });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'index.html'));
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
