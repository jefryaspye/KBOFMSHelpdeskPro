import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, (process as any).cwd(), '');
  return {
    plugins: [react()],
    base: './', // CRITICAL: Makes paths relative for Electron (file:// protocol)
    define: {
      // Polyfill process.env for the Gemini SDK to work
      'process.env.API_KEY': JSON.stringify(env.API_KEY)
    }
  };
});