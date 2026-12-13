import type { Nivel } from '../contrato';
import type { Geometria } from './geometria';
import { dibujarAgua } from './naturaleza';
import { dibujarSprite, type NombreSprite } from './sprites';

interface Casilla {
  x: number;
  y: number;
}

/** Un estanque pintado que cubre varias casillas de agua. */
interface Estanque {
  nombre: NombreSprite;
  casillas: Casilla[];
}

/** Escala de los estanques de dos casillas de lado respecto a una casilla. */
const ESCALA_DOBLE = 2.2;

/**
 * Reparte el agua en estanques: primero bloques de 2×2, luego parejas
 * horizontales y verticales. Lo que sobra queda como charco de una casilla.
 */
export function planearEstanques(nivel: Nivel): { estanques: Estanque[]; sueltas: Casilla[] } {
  const libres = new Set(nivel.piezas.filter((pieza) => pieza.tipo === 'agua').map((pieza) => `${pieza.x},${pieza.y}`));
  const ordenadas = [...libres].map((clave) => clave.split(',').map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const estanques: Estanque[] = [];

  const tomar = (nombre: NombreSprite, casillas: Casilla[]) => {
    if (!casillas.every((c) => libres.has(`${c.x},${c.y}`))) return;
    casillas.forEach((c) => libres.delete(`${c.x},${c.y}`));
    estanques.push({ nombre, casillas });
  };

  for (const [x, y] of ordenadas) {
    tomar('agua-grande', [{ x, y }, { x: x + 1, y }, { x, y: y + 1 }, { x: x + 1, y: y + 1 }]);
  }
  for (const [x, y] of ordenadas) tomar('agua-horizontal', [{ x, y }, { x: x + 1, y }]);
  for (const [x, y] of ordenadas) tomar('agua-vertical', [{ x, y }, { x, y: y + 1 }]);

  const sueltas = [...libres].map((clave) => {
    const [x, y] = clave.split(',').map(Number);
    return { x, y };
  });
  return { estanques, sueltas };
}

function centro(geo: Geometria, casillas: Casilla[]): Casilla {
  const media = (valores: number[]) => valores.reduce((suma, v) => suma + v, 0) / valores.length;
  return {
    x: geo.origenX + (media(casillas.map((c) => c.x)) + 0.5) * geo.celda,
    y: geo.origenY + (media(casillas.map((c) => c.y)) + 0.5) * geo.celda,
  };
}

/** Dibuja el agua del nivel; si una imagen grande aún no carga, usa charcos sueltos. */
export function dibujarEstanques(ctx: CanvasRenderingContext2D, geo: Geometria, nivel: Nivel): void {
  const { estanques, sueltas } = planearEstanques(nivel);
  const charcos = [...sueltas];
  for (const estanque of estanques) {
    const listo = dibujarSprite(ctx, estanque.nombre, centro(geo, estanque.casillas), geo.celda, ESCALA_DOBLE);
    if (!listo) charcos.push(...estanque.casillas);
  }
  for (const casilla of charcos) dibujarAgua(ctx, centro(geo, [casilla]), geo.celda);
}
