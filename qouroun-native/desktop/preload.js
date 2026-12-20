const { contextBridge, ipcRenderer } = require('electron');
const clean = e => { throw new Error(String((e && e.message) || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '')); };
contextBridge.exposeInMainWorld('piperTTS', {
  available: () => ipcRenderer.invoke('piper:available'),
  speak: (text, rate, id) => ipcRenderer.invoke('piper:speak', text, rate, id).catch(clean),
});
contextBridge.exposeInMainWorld('desktopApi', {
  edgeSpeak: (text, voice, rate) => ipcRenderer.invoke('edge:speak', text, voice, rate).catch(clean),
  getLocation: () => ipcRenderer.invoke('geo:get'),
});
