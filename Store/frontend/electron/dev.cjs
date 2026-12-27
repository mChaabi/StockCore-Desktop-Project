const { app, BrowserWindow, shell } = require("electron");

app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 1280, height: 800 });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://wa.me/")) shell.openExternal(url);
    return { action: "deny" };
  });
  win.loadURL("http://127.0.0.1:5173");
});

app.on("window-all-closed", () => app.quit());