import type { Direccion, Nivel, Orientacion, Pieza } from '../contrato';
import { niveles } from '../niveles';
import { crearPartida, deshacerJugadora, inclinarJugadora, moverJugadora } from './partida';
import { alternarOrientacion } from './piezas';
import { bloqueaPaso, casillaHacia } from './reglas';
import { trazarRayo } from './rayo';

const DIRECCIONES: Direccion[] = ['N', 'E', 'S', 'O'];

function assert(condicion: boolean, mensaje: string): void {
  if (!condicion) throw new Error(mensaje);
}

function bits(mascara: number): number {
  let cuenta = 0;
  let resto = mascara;
  while (resto) {
    cuenta += resto & 1;
    resto >>= 1;
  }
  return cuenta;
}

function mascaraDe(nivel: Nivel, piezas: Pieza[], x: number, y: number, orientacion: Orientacion): number {
  let mascara = 0;
  for (const flor of trazarRayo(nivel, piezas, { x, y, orientacion }).floresIluminadas) {
    const indice = nivel.flores.findIndex((candidata) => candidata.x === flor.x && candidata.y === flor.y);
    if (indice >= 0) mascara |= 1 << indice;
  }
  return mascara;
}

function resolver(nivel: Nivel, piezas: Pieza[], inclinar: boolean): number | null {
  const meta = (1 << nivel.flores.length) - 1;
  const inicio = mascaraDe(nivel, piezas, nivel.jugadora.x, nivel.jugadora.y, nivel.jugadora.orientacion);
  if (inicio === meta) return 0;
  const cola = [{ x: nivel.jugadora.x, y: nivel.jugadora.y, o: nivel.jugadora.orientacion, m: inicio, pasos: 0 }];
  const vistos = new Set([`${cola[0].x},${cola[0].y},${cola[0].o},${cola[0].m}`]);
  for (let i = 0; i < cola.length; i += 1) {
    const nodo = cola[i];
    if (!nodo) continue;
    const opciones: Array<{ x: number; y: number; o: Orientacion }> = [];
    for (const dir of DIRECCIONES) {
      const destino = casillaHacia(nodo.x, nodo.y, dir);
      if (!bloqueaPaso(nivel, destino.x, destino.y)) opciones.push({ x: destino.x, y: destino.y, o: nodo.o });
    }
    if (inclinar) opciones.push({ x: nodo.x, y: nodo.y, o: alternarOrientacion(nodo.o) });
    for (const opcion of opciones) {
      const m = nodo.m | mascaraDe(nivel, piezas, opcion.x, opcion.y, opcion.o);
      const id = `${opcion.x},${opcion.y},${opcion.o},${m}`;
      if (vistos.has(id)) continue;
      vistos.add(id);
      if (m === meta) return nodo.pasos + 1;
      cola.push({ ...opcion, m, pasos: nodo.pasos + 1 });
    }
  }
  return null;
}

function maxRayo(nivel: Nivel, piezas: Pieza[]): number {
  let maximo = bits(mascaraDe(nivel, piezas, nivel.jugadora.x, nivel.jugadora.y, nivel.jugadora.orientacion));
  const cola = [{ x: nivel.jugadora.x, y: nivel.jugadora.y, o: nivel.jugadora.orientacion }];
  const vistos = new Set([`${cola[0].x},${cola[0].y},${cola[0].o}`]);
  for (let i = 0; i < cola.length; i += 1) {
    const nodo = cola[i];
    if (!nodo) continue;
    const opciones: Array<{ x: number; y: number; o: Orientacion }> = [];
    for (const dir of DIRECCIONES) {
      const destino = casillaHacia(nodo.x, nodo.y, dir);
      if (!bloqueaPaso(nivel, destino.x, destino.y)) opciones.push({ x: destino.x, y: destino.y, o: nodo.o });
    }
    opciones.push({ x: nodo.x, y: nodo.y, o: alternarOrientacion(nodo.o) });
    for (const opcion of opciones) {
      const id = `${opcion.x},${opcion.y},${opcion.o}`;
      if (vistos.has(id)) continue;
      vistos.add(id);
      maximo = Math.max(maximo, bits(mascaraDe(nivel, piezas, opcion.x, opcion.y, opcion.o)));
      cola.push(opcion);
    }
  }
  return maximo;
}

function opacar(piezas: Pieza[], tipo: 'arbusto' | 'agua'): Pieza[] {
  return piezas.map((pieza) => (pieza.tipo === tipo ? { tipo: 'roca', x: pieza.x, y: pieza.y } : pieza));
}

function sinEspejos(piezas: Pieza[]): Pieza[] {
  return piezas.filter((pieza) => pieza.tipo !== 'espejo');
}

function nivelEn(indice: number): Nivel {
  const nivel = niveles[indice];
  if (!nivel) throw new Error(`Falta el nivel ${indice + 1}`);
  return nivel;
}

function verificarMemoria(): void {
  const primero = crearPartida(nivelEn(0));
  assert(moverJugadora(primero, 'O') === 'ok' && primero.despiertas.length === 0, 'el primer paso aún no despierta');
  assert(moverJugadora(primero, 'N') === 'ganado' && primero.completada, 'dos pasos ganan el primer claro');
  assert(deshacerJugadora(primero) === 'ok' && !primero.completada, 'deshacer cancela la victoria');
  assert(primero.despiertas.length === 0 && primero.movimientos === 1, 'la flor se duerme al deshacer');

  const sexto = crearPartida(nivelEn(5));
  assert(moverJugadora(sexto, 'O') === 'bloqueado' && sexto.movimientos === 0, 'salir del tablero no cuenta');
  for (const dir of ['E', 'N', 'N', 'E'] as const) moverJugadora(sexto, dir);
  assert(sexto.despiertas.some((flor) => flor.x === 2 && flor.y === 4), 'la primera luciérnaga despierta');
  moverJugadora(sexto, 'S');
  assert(sexto.despiertas.length === 1 && !sexto.completada, 'la flor sigue despierta lejos del rayo');

  const segundo = crearPartida(nivelEn(1));
  inclinarJugadora(segundo);
  assert(segundo.jugadora.orientacion === '\\' && segundo.movimientos === 1, 'inclinarse cuenta un movimiento');
}

function verificarBucle(): void {
  const nivel: Nivel = {
    id: 'bucle',
    nombre: 'bucle',
    ancho: 3,
    alto: 3,
    fuente: { x: 1, y: 1, dir: 'E' },
    jugadora: { x: 2, y: 0, orientacion: '/' },
    piezas: [
      { tipo: 'espejo', x: 1, y: 1, orientacion: '\\' },
      { tipo: 'espejo', x: 1, y: 2, orientacion: '/' },
      { tipo: 'espejo', x: 0, y: 2, orientacion: '\\' },
      { tipo: 'espejo', x: 0, y: 1, orientacion: '/' },
    ],
    flores: [{ x: 2, y: 2 }],
  };
  const resultado = trazarRayo(nivel, nivel.piezas, nivel.jugadora);
  assert(resultado.motivoFin === 'bucle', 'Un circuito de espejos debería cortarse');
  assert(resultado.floresIluminadas.length === 0, 'El bucle de prueba no pasa por la flor');
}

export function verificarNiveles(): void {
  assert(niveles.length === 8, 'Se esperaban 8 niveles');
  niveles.forEach((nivel, indice) => {
    assert(nivel.id === String(indice + 1), `El nivel ${indice + 1} no tiene el id esperado`);
    assert(!bloqueaPaso(nivel, nivel.jugadora.x, nivel.jugadora.y), `La jugadora del nivel ${nivel.id} nace bloqueada`);
    const pasos = resolver(nivel, nivel.piezas, true);
    assert(pasos !== null && pasos > 0, `El nivel ${nivel.id} no tiene solución o nace resuelto`);
    assert(pasos === nivel.movimientosOptimos, `Nivel ${nivel.id}: óptimo real ${pasos}, escrito ${nivel.movimientosOptimos}`);
  });

  const primero = nivelEn(0);
  const segundo = nivelEn(1);
  const tercero = nivelEn(2);
  const cuarto = nivelEn(3);
  const quinto = nivelEn(4);
  const sexto = nivelEn(5);
  const septimo = nivelEn(6);
  const octavo = nivelEn(7);

  assert(resolver(primero, primero.piezas, false) !== null, 'El nivel 1 se resuelve solo caminando');
  assert(resolver(segundo, segundo.piezas, false) === null, 'El nivel 2 exige inclinarse');
  assert(tercero.piezas.some((pieza) => pieza.tipo === 'arbusto'), 'El nivel 3 presenta arbustos');
  assert(resolver(tercero, opacar(tercero.piezas, 'arbusto'), true) === null, 'En el nivel 3 la luz tiene que cruzar el arbusto');
  assert(cuarto.piezas.some((pieza) => pieza.tipo === 'agua'), 'El nivel 4 presenta agua');
  assert(resolver(cuarto, opacar(cuarto.piezas, 'agua'), true) === null, 'En el nivel 4 la luz tiene que cruzar el agua');
  assert(quinto.piezas.some((pieza) => pieza.tipo === 'espejo'), 'El nivel 5 presenta un espejo fijo');
  assert(resolver(quinto, sinEspejos(quinto.piezas), true) === null, 'El nivel 5 necesita el espejo fijo');
  for (const nivel of [sexto, septimo, octavo]) {
    assert(nivel.flores.length >= 2, `El nivel ${nivel.id} debería tener varias flores`);
    assert(maxRayo(nivel, nivel.piezas) < nivel.flores.length, `El nivel ${nivel.id} despierta todas las flores de un solo rayo`);
  }
  assert(resolver(octavo, opacar(octavo.piezas, 'agua'), true) === null, 'En el nivel 8 la luz tiene que cruzar el agua');
  assert(resolver(octavo, sinEspejos(octavo.piezas), true) === null, 'El nivel 8 necesita el espejo fijo');
  verificarMemoria();
  verificarBucle();
}
