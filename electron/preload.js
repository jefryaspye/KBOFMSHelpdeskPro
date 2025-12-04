
// electron/preload.js
const { contextBridge, ipcRenderer } = require('electron');

// Example: Expose a limited set of Node.js APIs to the renderer
// This is crucial when contextIsolation is true
contextBridge.exposeInMainWorld('electronAPI', {
  // You can expose functions here if needed, for example:
  // getAppVersion: () => ipcRenderer.invoke('get-app-version')
});

// If your app directly relies on process.env (like for API keys), 
// you would expose them here. However, for a secure setup, 
// sensitive keys should ideally be passed from the main process 
// to the renderer process via IPC, not directly exposed globally.
// For this app, we assume `process.env.API_KEY` is handled by Vite's define.

// You might also need to polyfill things if your renderer code expects certain globals
// that are removed by contextIsolation and you can't refactor it.
// e.g., window.global = window;
