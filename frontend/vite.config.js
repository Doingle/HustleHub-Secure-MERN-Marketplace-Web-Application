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
    
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/test/setup.js',
      css: false,
    },
  };
});
