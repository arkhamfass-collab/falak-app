const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('piperTTS', {
  available: () => ipcRenderer.invoke('piper:available'),
  speak: (text, rate) => ipcRenderer.invoke('piper:speak', text, rate),
});
