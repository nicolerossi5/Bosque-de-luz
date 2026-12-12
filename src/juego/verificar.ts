import type { Nivel, Pieza } from '../contrato';
import { niveles } from '../niveles';
import { copiarPiezas } from './piezas';
import { trazarRayo } from './rayo';

const SOLUCIONES: Record<string, Array<[number, number]>> = {
  '1': [[3, 2]],
  '2': [[3, 1], [3, 3]],
  '3': [[2, 4], [2, 1]],
};

const CAMINOS: Record<string, Array<[number, number]>> = {
  '1': [[0, 2], [1, 2], [2, 2], [3, 2], [3, 3], [3, 4]],
  '2': [[0, 1], [1, 1], [2, 1], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3]],
  '3': [[0, 4], [1, 4], [2, 4], [2, 3], [2, 2], [2, 1], [3, 1], [4, 1], [5, 1], [5, 2], [5, 3], [5, 4], [5, 5]],
};

function girar(piezas: Pieza[], x: number, y: number): void {
  const pieza = piezas.find((candidata) => candidata.tipo === 'espejo' && candidata.x === x && candidata.y === y);
  if (!pieza || pieza.tipo !== 'espejo') throw new Error(`No hay espejo en ${x},${y}`);
  if (pieza.fija) throw new Error(`El espejo de ${x},${y} es fijo`);
  pieza.orientacion = pieza.orientacion === '/' ? '\\' : '/';
}

function mismoCamino(nivelId: string, camino: { x: number; y: number }[]): boolean {
  const esperado = CAMINOS[nivelId];
  if (!esperado || esperado.length !== camino.length) return false;
  return esperado.every(([x, y], indice) => camino[indice]?.x === x && camino[indice]?.y === y);
}

function assert(condicion: boolean, mensaje: string): void {
  if (!condicion) throw new Error(mensaje);
}

function verificarNivel(nivel: Nivel): void {
  const inicial = trazarRayo(nivel, nivel.piezas);
  assert(
    inicial.floresIluminadas.length < nivel.flores.length,
    `El nivel ${nivel.id} ya nace resuelto`,
  );

  const piezas = copiarPiezas(nivel.piezas);
  const giros = SOLUCIONES[nivel.id];
  assert(Boolean(giros), `Falta la solución del nivel ${nivel.id}`);
  for (const [x, y] of giros ?? []) girar(piezas, x, y);

  const resuelto = trazarRayo(nivel, piezas);
  assert(
    resuelto.floresIluminadas.length === nivel.flores.length,
    `El nivel ${nivel.id} no ilumina todas las flores`,
  );
  assert(mismoCamino(nivel.id, resuelto.camino), `El camino del nivel ${nivel.id} no es el esperado`);
  assert(
    nivel.movimientosOptimos === undefined || giros?.length === nivel.movimientosOptimos,
    `Los movimientos óptimos del nivel ${nivel.id} no coinciden`,
  );
}

function verificarBucle(): void {
  const nivel: Nivel = {
    id: 'bucle',
    nombre: 'bucle',
    ancho: 3,
    alto: 3,
    fuente: { x: 1, y: 1, dir: 'E' },
    piezas: [
      { tipo: 'espejo', x: 1, y: 1, orientacion: '\\' },
      { tipo: 'espejo', x: 1, y: 2, orientacion: '/' },
      { tipo: 'espejo', x: 0, y: 2, orientacion: '\\' },
      { tipo: 'espejo', x: 0, y: 1, orientacion: '/' },
    ],
    flores: [{ x: 2, y: 2 }],
  };
  const resultado = trazarRayo(nivel, nivel.piezas);
  assert(resultado.motivoFin === 'bucle', 'Un circuito de espejos debería cortarse');
  assert(resultado.floresIluminadas.length === 0, 'El bucle de prueba no pasa por la flor');
  assert(resultado.camino.length <= nivel.ancho * nivel.alto * 4, 'El camino del bucle creció de más');
}

export function verificarNiveles(): void {
  assert(niveles.length === 3, 'Se esperaban 3 niveles');
  for (const nivel of niveles) verificarNivel(nivel);
  const fijo = niveles[2]?.piezas.find((pieza) => pieza.tipo === 'espejo' && pieza.x === 5 && pieza.y === 1);
  assert(fijo?.tipo === 'espejo' && fijo.fija === true, 'El nivel 3 debe traer un espejo fijo');
  verificarBucle();
}
