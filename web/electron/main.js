const { app, BrowserWindow, globalShortcut, ipcMain, screen, session, systemPreferences } = require("electron");
const path = require("path");

let mainWindow;
let hiddenByShortcut = false;

function showWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow();
  }

  mainWindow.setAlwaysOnTop(true, "floating");
  mainWindow.show();
  mainWindow.moveTop();
  mainWindow.focus();
}

function toggleWindow() {
  if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible()) {
    hiddenByShortcut = true;
    mainWindow.setAlwaysOnTop(false);
    mainWindow.hide();
    return;
  }
  hiddenByShortcut = false;
  showWindow();
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    show: false,
    backgroundColor: "#0a0a0a",
    opacity: 1,
    skipTaskbar: true,

    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const area = screen.getPrimaryDisplay().workArea;
  mainWindow.setPosition(
    Math.round(area.x + (area.width - 1400) / 2),
    Math.round(area.y + (area.height - 900) / 2),
  );
  mainWindow.on("hide", () => {
    if (!hiddenByShortcut && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });
  mainWindow.loadURL("http://127.0.0.1:3002");
  // mainWindow.webContents.openDevTools({ mode: "right" });
  mainWindow.setContentProtection(true);
  if (process.platform === "darwin") {
    mainWindow.setHiddenInMissionControl(true);
    mainWindow.excludedFromShownWindowsMenu = true;
    app.dock?.hide();
  }
}


ipcMain.on("window:set-opacity", (event, value) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const opacity = Math.min(1, Math.max(0.15, Number(value)));
  if (win && Number.isFinite(opacity)) win.setOpacity(opacity);
});

function allowMicrophone(_webContents, permission) {
  return permission === "media" || permission === "microphone" || permission === "audioCapture";
}

app.whenReady().then(async () => {
  session.defaultSession.setPermissionCheckHandler((_webContents, permission) =>
    allowMicrophone(null, permission),
  );
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(allowMicrophone(null, permission));
  });

  if (process.platform === "darwin") {
    const granted = await systemPreferences.askForMediaAccess("microphone");
    if (!granted) {
      console.error("Microphone access denied. Turn on Electron under System Settings → Privacy & Security → Microphone, then restart.");
    }
    app.setActivationPolicy("accessory");
  }

  createWindow();
  const shortcut =
    process.platform === "darwin"
      ? "Command+Shift+O"
      : "Alt+Shift+O";

  const registered = globalShortcut.register(shortcut, toggleWindow);
  if (!registered) {
    console.error(`${shortcut} could not be registered.`);
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});