const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  // Add methods here if you need to communicate with main process
  // e.g., send: (channel, data) => ipcRenderer.send(channel, data)
});
