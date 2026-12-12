import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: true,
    port: 5173,
    // En local, las pistas del Espíritu van a la mini API (npm run api).
    proxy: {
      '/api': 'http://127.0.0.1:8787',
    },
  },
});
