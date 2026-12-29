const { app, BrowserWindow, dialog, shell } = require("electron");
const { spawn } = require("node:child_process");
const path = require("node:path");
const fs = require("node:fs");
const readline = require("node:readline");
let win,
  server,
  closing = false,
  timer;
function fail(message) {
  if (closing) return;
  closing = true;
  dialog.showErrorBox(
    "Veloura",
    message + "\nCheck " + app.getPath("userData") + " / backend.log",
  );
  app.quit();
}
function start() {
  const root = app.isPackaged
    ? process.resourcesPath
    : path.resolve(__dirname, "../../bin");
  const java = app.isPackaged
    ? path.join(root, "runtime", "bin", "java.exe")
    : "java";
  const log = fs.createWriteStream(
    path.join(app.getPath("userData"), "backend.log"),
  );
  log.on("error", (e) => fail(e.message));
  server = spawn(
    java,
    ["-jar", path.join(root, "veloura.jar"), "--server.port=0"],
    {
      windowsHide: true,
      env: { ...process.env, VELOURA_PARENT: String(process.pid) },
      cwd: app.getPath("userData"),
    },
  );
  server.on("error", (e) => fail(e.message));
  server.on("exit", () =>
    fail(
      "The server stopped. Check if another instance has the database open.",
    ),
  );
  server.stderr.pipe(log, { end: false });
  timer = setTimeout(() => fail("Startup timed out."), 90000);
  readline.createInterface({ input: server.stdout }).on("line", (line) => {
    log.write(line + "\n");
    const m = line.match(/^VELOURA_PORT=(\d+)$/);
    if (!m || win || closing) return;
    clearTimeout(timer);
    win = new BrowserWindow({
      width: 1360,
      height: 860,
      minWidth: 920,
      minHeight: 640,
      backgroundColor: "#111214",
      title: "GAVILIA - Inventory",
      icon: path.join(__dirname, "GaviliaLogo.png"),
      autoHideMenuBar: true,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
      },
    });
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith("https://web.whatsapp.com/")) shell.openExternal(url);
      return { action: "deny" };
    });
    win.webContents.on("will-navigate", (e) => e.preventDefault());
    win
      .loadURL("http://127.0.0.1:" + m[1] + "/index.html")
      .catch((e) => fail(e.message));
  });
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app
    .whenReady()
    .then(start)
    .catch((e) => fail(e.message));
  app.on("window-all-closed", () => app.quit());
  app.on("before-quit", () => {
    closing = true;
    clearTimeout(timer);
    // Java observes the parent exit and closes H2 via the JVM shutdown hook.
    if (server) {
      server.unref();
      server.stdin.destroy();
      server.stdout.destroy();
      server.stderr.destroy();
    }
  });
}

ipcMain.handle("save-revision-pdf", async (_event, { html, filename }) => {
  const defaultPath = path.join(
    app.getPath("downloads"),
    filename || "GAVILIA-Store-Revision.pdf",
  );
  const { canceled, filePath } = await dialog.showSaveDialog({
    title: "Save Store Revision PDF",
    defaultPath,
    filters: [{ name: "PDF Files", extensions: ["pdf"] }],
  });
  if (canceled || !filePath) return { saved: false };

  const pdfWin = new BrowserWindow({
    show: false,
    webPreferences: { sandbox: true },
  });
  await pdfWin.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(html));
  const pdfBuffer = await pdfWin.webContents.printToPDF({
    landscape: true,
    printBackground: true,
    margins: { marginType: "custom", top: 0.4, bottom: 0.4, left: 0.4, right: 0.4 },
  });
  fsSync.writeFileSync(filePath, pdfBuffer);
  pdfWin.destroy();
  return { saved: true, filePath };
});