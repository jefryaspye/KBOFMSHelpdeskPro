

const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), // Recommended for contextIsolation
      nodeIntegration: false, // Set to false when contextIsolation is true
      contextIsolation: true, // Enable context isolation for security
      sandbox: true, // Enable sandbox for renderer process
    },
    icon: path.join(__dirname, 'icon.ico') // Optional: looks for icon if present
  });

  // In development, load the local server. In production, load the built file.
  const isDev = !app.isPackaged;

  if (isDev) {
    win.loadURL('http://localhost:5173');
    // win.webContents.openDevTools(); // Uncomment to debug
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  win.setMenuBarVisibility(false); // Hide default menu bar for cleaner look
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
