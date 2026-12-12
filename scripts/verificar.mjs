import { createServer } from 'vite';

const servidor = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

try {
  const modulo = await servidor.ssrLoadModule('/src/juego/verificar.ts');
  modulo.verificarNiveles();
  console.log('Niveles verificados: el rayo resuelve los tres claros.');
} finally {
  await servidor.close();
}
