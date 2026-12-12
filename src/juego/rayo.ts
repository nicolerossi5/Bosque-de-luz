import type { Direccion, Flor, Jugadora, Nivel, Pieza } from '../contrato';
import { piezaEn } from './piezas';

export type MotivoFin = 'borde' | 'obstaculo' | 'bucle' | 'limite';

export interface ResultadoRayo {
  camino: { x: number; y: number }[];
  direccionFinal: Direccion;
  floresIluminadas: Flor[];
  motivoFin: MotivoFin;
}

const DELTA: Record<Direccion, { x: number; y: number }> = {
  N: { x: 0, y: -1 },
  E: { x: 1, y: 0 },
  S: { x: 0, y: 1 },
  O: { x: -1, y: 0 },
};

/**
 * El espejo siempre gira el rayo 90 grados.
 * '/': E→N, N→E, O→S, S→O.
 * '\': E→S, S→E, O→N, N→O.
 */
const REFLEJO: Record<'/' | '\\', Record<Direccion, Direccion>> = {
  '/': { E: 'N', N: 'E', O: 'S', S: 'O' },
  '\\': { E: 'S', S: 'E', O: 'N', N: 'O' },
};

export function paso(dir: Direccion): { x: number; y: number } {
  return DELTA[dir];
}

export function reflejar(orientacion: '/' | '\\', dir: Direccion): Direccion {
  return REFLEJO[orientacion][dir];
}

function fuera(nivel: Pick<Nivel, 'ancho' | 'alto'>, x: number, y: number): boolean {
  return x < 0 || y < 0 || x >= nivel.ancho || y >= nivel.alto;
}

function frenaLuz(piezas: Pieza[], x: number, y: number): boolean {
  const tipo = piezaEn(piezas, x, y)?.tipo;
  return tipo === 'roca' || tipo === 'arbusto' || tipo === 'agua' || tipo === 'hueco';
}

/**
 * Avanza casilla por casilla desde la fuente.
 * Cada cristal y cada espejo fijo reflejan. Rocas, arbustos, agua y huecos detienen la luz.
 * Una flor en el camino se marca y el rayo sigue.
 * El borde o un estado repetido (bucle) también lo paran.
 */
export function trazarRayo(
  nivel: Pick<Nivel, 'ancho' | 'alto' | 'fuente' | 'flores'>,
  piezas: Pieza[],
  jugadoras: Jugadora[],
): ResultadoRayo {
  const camino: { x: number; y: number }[] = [];
  const floresIluminadas: Flor[] = [];
  const floresVistas = new Set<string>();
  const visitados = new Set<string>();

  let x = nivel.fuente.x;
  let y = nivel.fuente.y;
  let dir = nivel.fuente.dir;

  const cerrar = (motivoFin: MotivoFin): ResultadoRayo => ({
    camino,
    direccionFinal: dir,
    floresIluminadas,
    motivoFin,
  });

  // Cada paso es una casilla y una dirección. Repetir ese par es un bucle.
  const maxPasos = Math.max(1, nivel.ancho * nivel.alto * 4);

  for (let pasoActual = 0; pasoActual < maxPasos; pasoActual += 1) {
    if (fuera(nivel, x, y)) return cerrar('borde');

    const estado = `${x},${y},${dir}`;
    if (visitados.has(estado)) return cerrar('bucle');
    visitados.add(estado);

    const pieza = piezaEn(piezas, x, y);
    if (frenaLuz(piezas, x, y)) return cerrar('obstaculo');

    camino.push({ x, y });

    const flor = nivel.flores.find((candidata) => candidata.x === x && candidata.y === y);
    if (flor) {
      const clave = `${flor.x},${flor.y}`;
      if (!floresVistas.has(clave)) {
        floresVistas.add(clave);
        floresIluminadas.push(flor);
      }
    }

    if (pieza?.tipo === 'espejo') dir = reflejar(pieza.orientacion, dir);
    const cristal = jugadoras.find((candidata) => candidata.x === x && candidata.y === y);
    if (cristal) dir = reflejar(cristal.orientacion, dir);

    const avance = DELTA[dir];
    const nx = x + avance.x;
    const ny = y + avance.y;
    if (fuera(nivel, nx, ny)) return cerrar('borde');
    if (frenaLuz(piezas, nx, ny)) return cerrar('obstaculo');

    x = nx;
    y = ny;
  }

  return cerrar('limite');
}
