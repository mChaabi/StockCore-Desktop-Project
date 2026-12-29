const { app, BrowserWindow, shell } = require("electron");
const path = require("node:path");

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    title: "GAVILIA - Inventory",
    icon: path.join(__dirname, "GaviliaLogo.png"),
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://web.whatsapp.com/")) shell.openExternal(url);
    return { action: "deny" };
  });
  win.loadURL("http://127.0.0.1:5173");
});

app.on("window-all-closed", () => app.quit());