import { DURACION_GIRO_MS } from '../config';
import { alternarOrientacion, anguloEspejo, type Espejo } from './piezas';

interface Giro {
  desde: number;
  hasta: number;
  inicio: number;
}

const reduceMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const duracionGiro = reduceMovimiento ? 1 : DURACION_GIRO_MS;
export const duracionFlor = reduceMovimiento ? 1 : 720;

const giros = new Map<string, Giro>();

function clave(x: number, y: number): string {
  return `${x},${y}`;
}

export function limpiarGiros(): void {
  giros.clear();
}

export function anguloVisual(espejo: Espejo, ahora: number): number {
  const giro = giros.get(clave(espejo.x, espejo.y));
  if (!giro) return anguloEspejo(espejo.orientacion);
  const t = Math.min(1, (ahora - giro.inicio) / duracionGiro);
  if (t >= 1) giros.delete(clave(espejo.x, espejo.y));
  const eased = 1 - (1 - t) ** 3;
  return giro.desde + (giro.hasta - giro.desde) * eased;
}

/** Anima el giro y devuelve la orientación nueva. El rayo usa esa orientación al momento. */
export function prepararGiro(espejo: Espejo, ahora: number): '/' | '\\' {
  const siguiente = alternarOrientacion(espejo.orientacion);
  giros.set(clave(espejo.x, espejo.y), {
    desde: anguloVisual(espejo, ahora),
    hasta: anguloEspejo(siguiente),
    inicio: ahora,
  });
  return siguiente;
}
