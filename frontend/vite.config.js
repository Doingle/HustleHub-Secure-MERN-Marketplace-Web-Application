import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    server: {
      port: 5173,

      watch: env.VITE_WATCH_POLLING === 'true' ? { usePolling: true, interval: 300 } : undefined,
      
      proxy: {
        '/api': {
          target: env.VITE_PROXY_TARGET || 'https://localhost:3000',
          changeOrigin: true,
          secure: false,
        },
      },
    },
    
    build: {
      // Never inline assets as data: URIs. The API serves this build under a strict Content Security Policy
      // (font-src 'self', no data:), so small fonts must be emitted as real files, not embedded in the CSS.
      assetsInlineLimit: 0,
    },

    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/test/setup.js',
      css: false,
    },
  };
});
