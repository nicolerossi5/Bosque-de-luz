// Empaqueta la mini API (server/index.ts) en un solo archivo para Node.js.
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    ssr: 'server/index.ts',
    outDir: 'dist-server',
    emptyOutDir: true,
    target: 'node20',
  },
  ssr: {
    // Incluir también las dependencias (SDK de AWS) para desplegar un único archivo.
    noExternal: true,
  },
});
