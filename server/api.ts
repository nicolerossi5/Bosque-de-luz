// Lógica de la API, compartida por el servidor local (index.ts) y por AWS Lambda (lambda.ts).
//   GET  /api/salud  -> { ok: true }
//   POST /api/pista  -> { nivelId, estado: { jugadoras, activa }, nivelDePista } => { texto, nivelDePista }
//   GET  /api/ranking?claro=<id>&jugador=<id> -> { claro, general }
//   POST /api/ranking -> { nivelId, jugador, nombre, acciones, segundos } => { puesto, total, movimientos, mejoro }
import type { Jugadora } from '../src/contrato';
import { niveles } from '../src/niveles';
import { pedirPista } from './espiritu';
import { contarPedido } from './memoria';
import { guardarResultado, rankingDelClaro, rankingGeneral } from './ranking';

const LIMITE_POR_MINUTO = 20; // por persona (IP), para cuidar el costo de la IA
export const TAMANO_MAXIMO = 10_000; // bytes del cuerpo del pedido

export interface Pedido {
  metodo: string;
  ruta: string;
  ip: string;
  /** Parámetros de la URL (?claro=1), si vienen aparte de la ruta (en Lambda). */
  consulta?: string;
  /** Texto del cuerpo (JSON), si hay. */
  cuerpo: string;
}

export interface Respuesta {
  estado: number;
  cuerpo: unknown;
}

function esJugadora(j: unknown, ancho: number, alto: number): j is Jugadora {
  if (!j || typeof j !== 'object') return false;
  const { x, y, orientacion } = j as Record<string, unknown>;
  return Number.isInteger(x) && Number.isInteger(y) && (x as number) >= 0 && (y as number) >= 0
    && (x as number) < ancho && (y as number) < alto && (orientacion === '/' || orientacion === '\\');
}

export async function atender(pedido: Pedido): Promise<Respuesta> {
  const [ruta, consultaEnRuta] = pedido.ruta.split('?');
  const consulta = new URLSearchParams(pedido.consulta ?? consultaEnRuta ?? '');
  try {
    if (pedido.metodo === 'GET' && ruta === '/api/salud') return { estado: 200, cuerpo: { ok: true } };

    if (pedido.metodo === 'POST' && ruta === '/api/pista') {
      if (!(await contarPedido(pedido.ip, LIMITE_POR_MINUTO))) {
        return { estado: 429, cuerpo: { error: 'El Espíritu necesita descansar un momento.' } };
      }
      if (pedido.cuerpo.length > TAMANO_MAXIMO) return { estado: 413, cuerpo: { error: 'Pedido demasiado grande.' } };

      let datos: { nivelId?: unknown; estado?: { jugadoras?: unknown; activa?: unknown }; nivelDePista?: unknown };
      try { datos = JSON.parse(pedido.cuerpo); } catch { return { estado: 400, cuerpo: { error: 'Datos de tablero no válidos.' } }; }

      // El nivel se toma del servidor, nunca del navegador.
      const nivel = niveles.find((n) => n.id === datos?.nivelId);
      const jugadoras = datos?.estado?.jugadoras;
      const activa = datos?.estado?.activa;
      if (!nivel || !Array.isArray(jugadoras) || jugadoras.length !== nivel.jugadoras.length
        || !jugadoras.every((j) => esJugadora(j, nivel.ancho, nivel.alto))
        || !Number.isInteger(activa) || (activa as number) < 0 || (activa as number) >= jugadoras.length) {
        return { estado: 400, cuerpo: { error: 'Datos de tablero no válidos.' } };
      }

      const pista = await pedirPista(nivel, { jugadoras, activa: activa as number }, Number(datos.nivelDePista) || 1);
      // Registro para Amazon CloudWatch (sin datos personales).
      console.log(JSON.stringify({ nivel: 'info', evento: 'pista', nivelId: nivel.id, nivelDePista: pista.nivelDePista, origen: pista.origen, costoUSD: pista.uso?.costoUSD ?? 0 }));
      return { estado: 200, cuerpo: { texto: pista.texto, nivelDePista: pista.nivelDePista } };
    }

    if (pedido.metodo === 'GET' && ruta === '/api/ranking') {
      if (!(await contarPedido(pedido.ip, 60, 'ranking'))) return { estado: 429, cuerpo: { error: 'Demasiadas consultas, espera un momento.' } };
      const claro = consulta.get('claro');
      const jugador = consulta.get('jugador') ?? undefined;
      if (claro !== null && !niveles.some((n) => n.id === claro)) return { estado: 400, cuerpo: { error: 'Ese claro no existe.' } };
      const [delClaro, general] = await Promise.all([claro ? rankingDelClaro(claro, jugador) : null, rankingGeneral(jugador)]);
      return { estado: 200, cuerpo: { claro: delClaro, general } };
    }

    if (pedido.metodo === 'POST' && ruta === '/api/ranking') {
      if (!(await contarPedido(pedido.ip, 30, 'resultado'))) return { estado: 429, cuerpo: { error: 'Demasiados envíos, espera un momento.' } };
      if (pedido.cuerpo.length > TAMANO_MAXIMO) return { estado: 413, cuerpo: { error: 'Pedido demasiado grande.' } };
      let datos: Record<string, unknown>;
      try { datos = JSON.parse(pedido.cuerpo); } catch { return { estado: 400, cuerpo: { error: 'Datos no válidos.' } }; }
      const resultado = await guardarResultado(datos ?? {});
      console.log(JSON.stringify({ nivel: 'info', evento: 'ranking', nivelId: datos?.nivelId, ok: resultado.ok, ...(resultado.ok ? { puesto: resultado.puesto, mejoro: resultado.mejoro } : { error: resultado.error }) }));
      return resultado.ok ? { estado: 200, cuerpo: resultado } : { estado: 400, cuerpo: { error: resultado.error } };
    }

    return { estado: 404, cuerpo: { error: 'Ruta no encontrada.' } };
  } catch (error) {
    console.error(JSON.stringify({ nivel: 'error', evento: ruta, mensaje: error instanceof Error ? error.message : String(error) }));
    return { estado: 500, cuerpo: { error: 'El Espíritu no pudo hablar ahora.' } };
  }
}
