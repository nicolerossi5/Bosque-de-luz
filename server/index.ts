// Mini API del juego (Node.js). En Amplify corre detrás de /api; en local, en el puerto 8787.
//   GET  /api/salud  -> { ok: true }
//   POST /api/pista  -> { nivelId, estado: { jugadoras, activa }, nivelDePista } => { texto, nivelDePista }
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { Jugadora } from '../src/contrato';
import { niveles } from '../src/niveles';
import { pedirPista } from './espiritu';

const PUERTO = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '127.0.0.1';
const LIMITE_POR_MINUTO = 20; // por persona (IP), para cuidar el costo de la IA

const pedidos = new Map<string, number[]>();

function permitido(ip: string): boolean {
  const ahora = Date.now();
  const recientes = (pedidos.get(ip) ?? []).filter((t) => ahora - t < 60_000);
  if (recientes.length >= LIMITE_POR_MINUTO) { pedidos.set(ip, recientes); return false; }
  recientes.push(ahora);
  pedidos.set(ip, recientes);
  if (pedidos.size > 5000) pedidos.clear();
  return true;
}

function responder(res: ServerResponse, estado: number, cuerpo: unknown): void {
  res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(cuerpo));
}

async function leerJSON(req: IncomingMessage): Promise<unknown> {
  let total = 0;
  const partes: Buffer[] = [];
  for await (const parte of req) {
    total += (parte as Buffer).length;
    if (total > 10_000) throw new Error('demasiado grande');
    partes.push(parte as Buffer);
  }
  return JSON.parse(Buffer.concat(partes).toString('utf8'));
}

function esJugadora(j: unknown, ancho: number, alto: number): j is Jugadora {
  if (!j || typeof j !== 'object') return false;
  const { x, y, orientacion } = j as Record<string, unknown>;
  return Number.isInteger(x) && Number.isInteger(y) && (x as number) >= 0 && (y as number) >= 0
    && (x as number) < ancho && (y as number) < alto && (orientacion === '/' || orientacion === '\\');
}

const servidor = createServer(async (req, res) => {
  const ruta = (req.url ?? '').split('?')[0];
  try {
    if (req.method === 'GET' && ruta === '/api/salud') return responder(res, 200, { ok: true });

    if (req.method === 'POST' && ruta === '/api/pista') {
      const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '?').split(',')[0].trim();
      if (!permitido(ip)) return responder(res, 429, { error: 'El Espíritu necesita descansar un momento.' });

      const datos = (await leerJSON(req)) as { nivelId?: unknown; estado?: { jugadoras?: unknown; activa?: unknown }; nivelDePista?: unknown };
      // El nivel se toma del servidor, nunca del navegador.
      const nivel = niveles.find((n) => n.id === datos.nivelId);
      const jugadoras = datos.estado?.jugadoras;
      const activa = datos.estado?.activa;
      if (!nivel || !Array.isArray(jugadoras) || jugadoras.length !== nivel.jugadoras.length
        || !jugadoras.every((j) => esJugadora(j, nivel.ancho, nivel.alto))
        || !Number.isInteger(activa) || (activa as number) < 0 || (activa as number) >= jugadoras.length) {
        return responder(res, 400, { error: 'Datos de tablero no válidos.' });
      }

      const pista = await pedirPista(nivel, { jugadoras, activa: activa as number }, Number(datos.nivelDePista) || 1);
      // Registro para CloudWatch (sin datos personales).
      console.log(JSON.stringify({ nivel: 'info', evento: 'pista', nivelId: nivel.id, nivelDePista: pista.nivelDePista, origen: pista.origen, costoUSD: pista.uso?.costoUSD ?? 0 }));
      return responder(res, 200, { texto: pista.texto, nivelDePista: pista.nivelDePista });
    }

    return responder(res, 404, { error: 'Ruta no encontrada.' });
  } catch (error) {
    console.error(JSON.stringify({ nivel: 'error', evento: 'pista', mensaje: error instanceof Error ? error.message : String(error) }));
    return responder(res, 500, { error: 'El Espíritu no pudo hablar ahora.' });
  }
});

servidor.listen(PUERTO, HOST, () => console.log(`API del Bosque de Luz en http://${HOST}:${PUERTO}`));
