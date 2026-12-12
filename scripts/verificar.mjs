import { createServer } from 'vite';

const servidor = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

try {
  const modulo = await servidor.ssrLoadModule('/src/juego/verificar.ts');
  modulo.verificarNiveles();
  console.log('Niveles verificados: los ocho claros tienen solución.');
} finally {
  await servidor.close();
}
