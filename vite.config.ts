
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, (process as any).cwd(), '');
  return {
    plugins: [react()],
    base: './', // CRITICAL: Makes paths relative for Electron (file:// protocol)
    define: {
      // Polyfill process.env for the Gemini SDK to work.
      // With contextIsolation:true in Electron, window.process is no longer available.
      // Vite's define will inject these values into the renderer bundle.
      'process.env.API_KEY': JSON.stringify(env.API_KEY),
      // Add other process.env variables needed by the frontend if any
    }
  };
});
