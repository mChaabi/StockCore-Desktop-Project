const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("gaviliaDesktop", {
  saveRevisionPdf: (html, filename) =>
    ipcRenderer.invoke("save-revision-pdf", { html, filename }),
});