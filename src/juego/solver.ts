import type { Direccion, Jugadora, Nivel } from '../contrato';
import { alternarOrientacion } from './piezas';
import { bloqueaPaso, casillaHacia } from './reglas';
import { trazarRayo } from './rayo';

const DIRECCIONES: Direccion[] = ['N', 'E', 'S', 'O'];

export interface OpcionesSolver {
  /** Permite inclinar los cristales (por defecto sí). */
  inclinar?: boolean;
  /** Índices de los cristales que se pueden mover; los demás quedan quietos. */
  moviles?: number[];
}

export interface Analisis {
  /** Menor número de movimientos para despertar todas las flores, o null si no hay forma. */
  optimo: number | null;
  /** Cuántas posiciones distintas de los cristales ganan el claro. */
  ganadoras: number;
}

function clave(cristales: Jugadora[]): string {
  return cristales.map((cristal) => `${cristal.x},${cristal.y},${cristal.orientacion}`).join('|');
}

function gana(nivel: Nivel, cristales: Jugadora[]): boolean {
  return trazarRayo(nivel, nivel.piezas, cristales).floresIluminadas.length === nivel.flores.length;
}

function vecinos(nivel: Nivel, cristales: Jugadora[], indice: number, inclinar: boolean): Jugadora[][] {
  const actual = cristales[indice];
  if (!actual) return [];
  const opciones: Jugadora[] = [];
  for (const dir of DIRECCIONES) {
    const destino = casillaHacia(actual.x, actual.y, dir);
    const pisada = cristales.some((otro, otroIndice) => otroIndice !== indice && otro.x === destino.x && otro.y === destino.y);
    if (!bloqueaPaso(nivel, destino.x, destino.y) && !pisada) opciones.push({ ...destino, orientacion: actual.orientacion });
  }
  if (inclinar) opciones.push({ x: actual.x, y: actual.y, orientacion: alternarOrientacion(actual.orientacion) });
  return opciones.map((opcion) => cristales.map((cristal, i) => (i === indice ? opcion : cristal)));
}

/** Recorre todas las posiciones alcanzables (búsqueda en anchura; cambiar de cristal no cuenta). */
export function analizar(nivel: Nivel, opciones: OpcionesSolver = {}): Analisis {
  const inclinar = opciones.inclinar ?? true;
  const moviles = opciones.moviles ?? nivel.jugadoras.map((_, indice) => indice);
  const inicio = nivel.jugadoras.map((jugadora) => ({ ...jugadora }));
  const vistos = new Set([clave(inicio)]);
  let frontera = [inicio];
  let optimo: number | null = null;
  let ganadoras = 0;
  for (let pasos = 0; frontera.length > 0; pasos += 1) {
    const siguiente: Jugadora[][] = [];
    for (const cristales of frontera) {
      if (gana(nivel, cristales)) {
        ganadoras += 1;
        optimo ??= pasos;
      }
      for (const indice of moviles) {
        for (const vecino of vecinos(nivel, cristales, indice, inclinar)) {
          const id = clave(vecino);
          if (vistos.has(id)) continue;
          vistos.add(id);
          siguiente.push(vecino);
        }
      }
    }
    frontera = siguiente;
  }
  return { optimo, ganadoras };
}

export function resolver(nivel: Nivel, opciones: OpcionesSolver = {}): number | null {
  return analizar(nivel, opciones).optimo;
}
