const { app, BrowserWindow } = require("electron");

app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 1280, height: 800 });
  win.loadURL("http://127.0.0.1:5173");
});

app.on("window-all-closed", () => app.quit());