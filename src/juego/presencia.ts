import type { Orientacion } from '../contrato';
import { DURACION_FLOR_MS, DURACION_PASO_MS } from '../config';
import { anguloEspejo } from './piezas';

const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const duracionPaso = reducido ? 1 : DURACION_PASO_MS;
export const duracionFlor = reducido ? 1 : DURACION_FLOR_MS;

export interface Viaje {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  inicio: number;
}

export interface GiroVisual {
  desde: number;
  hasta: number;
  inicio: number;
}

function curva(t: number): number {
  const acotado = Math.min(1, Math.max(0, t));
  return 1 - (1 - acotado) ** 3;
}

export function pose(
  viaje: Viaje | null,
  x: number,
  y: number,
  ahora: number,
): { x: number; y: number; viaje: Viaje | null } {
  if (!viaje) return { x, y, viaje: null };
  const t = (ahora - viaje.inicio) / duracionPaso;
  if (t >= 1) return { x, y, viaje: null };
  const avance = curva(t);
  return {
    x: viaje.x0 + (viaje.x1 - viaje.x0) * avance,
    y: viaje.y0 + (viaje.y1 - viaje.y0) * avance,
    viaje,
  };
}

export function temblorDe(inicio: number, ahora: number): { valor: number; inicio: number } {
  if (!inicio) return { valor: 0, inicio: 0 };
  const t = (ahora - inicio) / 280;
  if (t >= 1) return { valor: 0, inicio: 0 };
  return { valor: Math.sin(t * Math.PI * 6) * (1 - t) * 0.13, inicio };
}

export function anguloDe(
  giro: GiroVisual | null,
  orientacion: Orientacion,
  ahora: number,
): { angulo: number; giro: GiroVisual | null } {
  const base = anguloEspejo(orientacion);
  if (!giro) return { angulo: base, giro: null };
  const t = (ahora - giro.inicio) / duracionPaso;
  if (t >= 1) return { angulo: base, giro: null };
  return { angulo: giro.desde + (giro.hasta - giro.desde) * curva(t), giro };
}
