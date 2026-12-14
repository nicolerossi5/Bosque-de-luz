// Conversación con la API del ranking (la misma Lambda del Espíritu).
import { URL_API } from '../config';
import type { Accion } from '../contrato';
import { idJugador, nombreJugador } from './jugador';

export interface Puesto {
  puesto: number;
  nombre: string;
  movimientos: number;
  segundos: number;
  tuyo: boolean;
  claros?: number;
}

export interface Tabla {
  total: number;
  mejores: Puesto[];
  tuPuesto: Puesto | null;
  totalClaros?: number;
}

export interface RespuestaRanking {
  claro: Tabla | null;
  general: Tabla;
}

const ESPERA_MS = 10_000;

async function pedir<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const control = new AbortController();
  const reloj = window.setTimeout(() => control.abort(), ESPERA_MS);
  try {
    const r = await fetch(`${URL_API}${ruta}`, { ...opciones, signal: control.signal });
    const datos = (await r.json()) as T & { error?: string };
    if (!r.ok) throw new Error(datos.error ?? 'El bosque no responde.');
    return datos;
  } finally {
    window.clearTimeout(reloj);
  }
}

export function leerRanking(claro?: string): Promise<RespuestaRanking> {
  const consulta = new URLSearchParams({ jugador: idJugador() });
  if (claro) consulta.set('claro', claro);
  return pedir<RespuestaRanking>(`/api/ranking?${consulta}`);
}

export interface ResultadoEnvio {
  puesto: number;
  total: number;
  movimientos: number;
  mejoro: boolean;
}

/** Manda la partida resuelta (con sus jugadas). Sin nombre no se envía nada. */
export async function enviarResultado(nivelId: string, acciones: Accion[], segundos: number): Promise<ResultadoEnvio | null> {
  const nombre = nombreJugador();
  if (!nombre) return null;
  return pedir<ResultadoEnvio>('/api/ranking', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nivelId, jugador: idJugador(), nombre, acciones, segundos: Math.max(1, segundos) }),
  });
}
