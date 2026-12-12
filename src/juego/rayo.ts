import type { ColorLuz, Direccion, Flor, Jugadora, Nivel, Pieza } from '../contrato';
import { piezaEn } from './piezas';

export type MotivoFin = 'borde' | 'obstaculo' | 'bucle' | 'limite' | 'division';

export interface TramoRayo {
  celdas: { x: number; y: number }[];
  dirFinal: Direccion;
  motivoFin: MotivoFin;
  color: ColorLuz;
}

export interface ResultadoRayo {
  camino: { x: number; y: number }[];
  direccionFinal: Direccion;
  floresIluminadas: Flor[];
  motivoFin: MotivoFin;
  tramos: TramoRayo[];
}

const DELTA: Record<Direccion, { x: number; y: number }> = {
  N: { x: 0, y: -1 },
  E: { x: 1, y: 0 },
  S: { x: 0, y: 1 },
  O: { x: -1, y: 0 },
};

const PERPENDICULARES: Record<Direccion, [Direccion, Direccion]> = {
  N: ['E', 'O'],
  S: ['E', 'O'],
  E: ['N', 'S'],
  O: ['N', 'S'],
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

interface Haz {
  x: number;
  y: number;
  dir: Direccion;
  color: ColorLuz;
  desde?: { x: number; y: number };
}

export function paso(dir: Direccion): { x: number; y: number } {
  return DELTA[dir];
}

export function reflejar(orientacion: '/' | '\\', dir: Direccion): Direccion {
  return REFLEJO[orientacion][dir];
}

function fuera(nivel: Pick<Nivel, 'ancho' | 'alto'>, x: number, y: number): boolean {
  return x < 0 || y < 0 || x >= nivel.ancho || y >= nivel.alto;
}

/** Rocas y arbustos tapan la luz. El agua y los huecos no se pisan, pero la luz pasa por encima. */
export function frenaLuz(piezas: Pieza[], x: number, y: number): boolean {
  const tipo = piezaEn(piezas, x, y)?.tipo;
  return tipo === 'roca' || tipo === 'arbusto';
}

function aceptaColor(flor: Flor, color: ColorLuz): boolean {
  return !flor.color || flor.color === color;
}

/**
 * Avanza desde la fuente. Puede haber varios rayos a la vez:
 * un prisma parte el rayo en dos, perpendiculares a la entrada.
 * Un filtro cambia el color. Rocas y arbustos detienen la luz.
 */
export function trazarRayo(
  nivel: Pick<Nivel, 'ancho' | 'alto' | 'fuente' | 'flores'>,
  piezas: Pieza[],
  jugadoras: Jugadora[],
): ResultadoRayo {
  const cola: Haz[] = [{ x: nivel.fuente.x, y: nivel.fuente.y, dir: nivel.fuente.dir, color: 'dorado' }];
  const visitados = new Set<string>();
  const tramos: TramoRayo[] = [];
  const camino: { x: number; y: number }[] = [];
  const vistosCamino = new Set<string>();
  const floresIluminadas: Flor[] = [];
  const floresVistas = new Set<string>();
  const maxPasos = Math.max(1, nivel.ancho * nivel.alto * 4);

  const anotar = (x: number, y: number, color: ColorLuz) => {
    const clave = `${x},${y}`;
    if (!vistosCamino.has(clave)) {
      vistosCamino.add(clave);
      camino.push({ x, y });
    }
    const flor = nivel.flores.find((candidata) => candidata.x === x && candidata.y === y);
    if (!flor || !aceptaColor(flor, color)) return;
    const id = `${flor.x},${flor.y}`;
    if (floresVistas.has(id)) return;
    floresVistas.add(id);
    floresIluminadas.push(flor);
  };

  while (cola.length > 0 && tramos.length < maxPasos) {
    const haz = cola.shift();
    if (!haz) break;
    const celdas: { x: number; y: number }[] = haz.desde ? [haz.desde] : [];
    let x = haz.x;
    let y = haz.y;
    let dir = haz.dir;
    let color = haz.color;
    let motivo: MotivoFin = 'limite';

    if (fuera(nivel, x, y)) motivo = 'borde';
    else if (frenaLuz(piezas, x, y)) motivo = 'obstaculo';
    else {
      for (let i = 0; i < maxPasos; i += 1) {
        const estado = `${x},${y},${dir},${color}`;
        if (visitados.has(estado)) {
          motivo = 'bucle';
          break;
        }
        visitados.add(estado);
        celdas.push({ x, y });
        anotar(x, y, color);

        const pieza = piezaEn(piezas, x, y);
        if (pieza?.tipo === 'prisma') {
          for (const lado of PERPENDICULARES[dir]) {
            const avance = DELTA[lado];
            cola.push({ x: x + avance.x, y: y + avance.y, dir: lado, color, desde: { x, y } });
          }
          motivo = 'division';
          break;
        }
        if (pieza?.tipo === 'filtro' && pieza.color !== color) {
          tramos.push({ celdas: [...celdas], dirFinal: dir, motivoFin: 'division', color });
          celdas.splice(0, celdas.length, { x, y });
          color = pieza.color;
        }
        if (pieza?.tipo === 'espejo') dir = reflejar(pieza.orientacion, dir);
        const cristal = jugadoras.find((candidata) => candidata.x === x && candidata.y === y);
        if (cristal) dir = reflejar(cristal.orientacion, dir);

        const avance = DELTA[dir];
        const nx = x + avance.x;
        const ny = y + avance.y;
        if (fuera(nivel, nx, ny)) {
          motivo = 'borde';
          break;
        }
        if (frenaLuz(piezas, nx, ny)) {
          motivo = 'obstaculo';
          break;
        }
        x = nx;
        y = ny;
      }
    }

    if (celdas.length > 0) tramos.push({ celdas, dirFinal: dir, motivoFin: motivo, color });
  }

  const primero = tramos[0];
  return {
    camino,
    direccionFinal: primero?.dirFinal ?? nivel.fuente.dir,
    floresIluminadas,
    motivoFin: primero?.motivoFin ?? 'borde',
    tramos,
  };
}
