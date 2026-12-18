const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktop", {
  platform: process.platform,
  setOpacity: (value) => ipcRenderer.send("window:set-opacity", value),
});
