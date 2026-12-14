// Empaqueta la mini API para Node.js:
//   dist-server/index.mjs  -> servidor local (npm run api)
//   dist-server/lambda.mjs -> función de AWS Lambda (handler: lambda.handler)
import { defineConfig } from 'vite';

export default defineConfig({
  // El servidor no necesita las imágenes ni la música de public/: no se copian al paquete.
  publicDir: false,
  build: {
    ssr: true,
    outDir: 'dist-server',
    emptyOutDir: true,
    target: 'node20',
    rollupOptions: {
      input: { index: 'server/index.ts', lambda: 'server/lambda.ts' },
      output: { format: 'es', entryFileNames: '[name].mjs', chunkFileNames: 'comun-[hash].mjs' },
    },
  },
  ssr: {
    // Incluir también las dependencias (SDK de AWS) para desplegar sin node_modules.
    noExternal: true,
  },
});
