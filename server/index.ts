// Servidor local de la API (Node.js), en el puerto 8787. Vite le pasa las rutas /api.
// En AWS la misma lógica (api.ts) corre en una Lambda (lambda.ts).
import { createServer, type IncomingMessage } from 'node:http';
import { atender, TAMANO_MAXIMO } from './api';

const PUERTO = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '127.0.0.1';

/** Lee el cuerpo del pedido; null si pasa del tamaño máximo. */
async function leerCuerpo(req: IncomingMessage): Promise<string | null> {
  let total = 0;
  const partes: Buffer[] = [];
  for await (const parte of req) {
    total += (parte as Buffer).length;
    if (total > TAMANO_MAXIMO) return null;
    partes.push(parte as Buffer);
  }
  return Buffer.concat(partes).toString('utf8');
}

const servidor = createServer(async (req, res) => {
  const cuerpo = req.method === 'POST' ? await leerCuerpo(req) : '';
  const respuesta = cuerpo === null
    ? { estado: 413, cuerpo: { error: 'Pedido demasiado grande.' } }
    : await atender({
      metodo: req.method ?? 'GET',
      ruta: req.url ?? '/',
      ip: String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '?').split(',')[0].trim(),
      cuerpo,
    });
  res.writeHead(respuesta.estado, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(respuesta.cuerpo));
});

servidor.listen(PUERTO, HOST, () => console.log(`API del Bosque de Luz en http://${HOST}:${PUERTO}`));
