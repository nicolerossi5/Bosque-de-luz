import type { Nivel } from '../contrato';
import { niveles } from '../niveles';
import { cambiarCristal, crearPartida, deshacerJugadora, moverJugadora } from './partida';
import { bloqueaPaso, casillaHacia } from './reglas';
import { trazarRayo } from './rayo';
import { resolver } from './solver';

function assert(condicion: boolean, mensaje: string): void {
  if (!condicion) throw new Error(mensaje);
}

/** Casillas que alcanza caminando un cristal, con los demás quietos: si son pocas, nace encerrado. */
function casillasAlcanzables(nivel: Nivel, indice: number): number {
  const cristal = nivel.jugadoras[indice];
  if (!cristal) return 0;
  const otros = nivel.jugadoras.filter((_, k) => k !== indice);
  const vistos = new Set([`${cristal.x},${cristal.y}`]);
  const pila: { x: number; y: number }[] = [{ x: cristal.x, y: cristal.y }];
  while (pila.length > 0) {
    const actual = pila.pop()!;
    for (const dir of ['N', 'E', 'S', 'O'] as const) {
      const destino = casillaHacia(actual.x, actual.y, dir);
      const id = `${destino.x},${destino.y}`;
      if (vistos.has(id) || bloqueaPaso(nivel, destino.x, destino.y)) continue;
      if (otros.some((otro) => otro.x === destino.x && otro.y === destino.y)) continue;
      vistos.add(id);
      pila.push(destino);
    }
  }
  return vistos.size;
}

function nivelEn(indice: number): Nivel {
  const nivel = niveles[indice];
  if (!nivel) throw new Error(`Falta el nivel ${indice + 1}`);
  return nivel;
}

const pasillo: Nivel = {
  id: 'pasillo',
  nombre: 'pasillo',
  ancho: 4,
  alto: 3,
  fuente: { x: 0, y: 0, dir: 'E' },
  jugadoras: [
    { x: 2, y: 1, orientacion: '\\' },
    { x: 3, y: 2, orientacion: '/' },
  ],
  piezas: [],
  flores: [{ x: 2, y: 2 }],
};

function verificarMemoria(): void {
  const partida = crearPartida(pasillo);
  assert(!partida.completada, 'el pasillo no nace resuelto');
  assert(cambiarCristal(partida) === 'ok' && partida.activa === 1 && partida.movimientos === 0, 'cambiar de cristal no cuenta');
  deshacerJugadora(partida);
  assert(partida.activa === 0, 'deshacer vuelve al cristal anterior');
  assert(moverJugadora(partida, 'S') === 'bloqueado', 'no se pisan las flores');
  assert(moverJugadora(partida, 'O') === 'ok' && partida.despiertas.length === 0, 'el primer paso aún no despierta');
  assert(moverJugadora(partida, 'E') === 'ok', 'se puede volver');
  assert(moverJugadora(partida, 'N') === 'ganado' && partida.completada, 'reflejar hacia la flor gana');
  assert(deshacerJugadora(partida) === 'ok' && partida.despiertas.length === 0, 'la flor se duerme al deshacer');
  assert(bloqueaPaso(pasillo, 0, 0), 'no se pisa la fuente');
}

function verificarObstaculos(): void {
  const fila = (pieza: 'roca' | 'arbusto' | 'agua' | 'hueco'): Nivel => ({
    id: pieza,
    nombre: pieza,
    ancho: 4,
    alto: 1,
    fuente: { x: 0, y: 0, dir: 'E' },
    jugadoras: [],
    piezas: [{ tipo: pieza, x: 2, y: 0 }],
    flores: [{ x: 3, y: 0 }],
  });
  for (const tapa of ['roca', 'arbusto'] as const) {
    const nivel = fila(tapa);
    const rayo = trazarRayo(nivel, nivel.piezas, []);
    assert(rayo.motivoFin === 'obstaculo' && rayo.floresIluminadas.length === 0, `${tapa} detiene la luz`);
    assert(bloqueaPaso(nivel, 2, 0), `${tapa} no se puede pisar`);
  }
  for (const suelo of ['agua', 'hueco'] as const) {
    const nivel = fila(suelo);
    assert(trazarRayo(nivel, nivel.piezas, []).floresIluminadas.length === 1, `la luz pasa sobre ${suelo}`);
    assert(bloqueaPaso(nivel, 2, 0), `${suelo} no se puede pisar`);
  }
}

function verificarBucle(): void {
  const nivel: Nivel = {
    id: 'bucle',
    nombre: 'bucle',
    ancho: 3,
    alto: 3,
    fuente: { x: 1, y: 1, dir: 'E' },
    jugadoras: [{ x: 2, y: 0, orientacion: '/' }],
    piezas: [
      { tipo: 'espejo', x: 1, y: 1, orientacion: '\\' },
      { tipo: 'espejo', x: 1, y: 2, orientacion: '/' },
      { tipo: 'espejo', x: 0, y: 2, orientacion: '\\' },
      { tipo: 'espejo', x: 0, y: 1, orientacion: '/' },
    ],
    flores: [{ x: 2, y: 2 }],
  };
  const resultado = trazarRayo(nivel, nivel.piezas, nivel.jugadoras);
  assert(resultado.motivoFin === 'bucle', 'Un circuito de espejos debería cortarse');
  assert(resultado.floresIluminadas.length === 0, 'El bucle de prueba no pasa por la flor');
}

function verificarPrisma(): void {
  const nivel: Nivel = {
    id: 'prisma',
    nombre: 'prisma',
    ancho: 5,
    alto: 3,
    fuente: { x: 2, y: 0, dir: 'S' },
    jugadoras: [
      { x: 0, y: 0, orientacion: '/' },
      { x: 4, y: 0, orientacion: '/' },
    ],
    piezas: [{ tipo: 'prisma', x: 2, y: 1 }],
    flores: [{ x: 0, y: 1 }, { x: 4, y: 1 }],
  };
  const resultado = trazarRayo(nivel, nivel.piezas, nivel.jugadoras);
  assert(resultado.floresIluminadas.length === 2, 'el prisma parte el rayo hacia las dos flores');
  assert(!resultado.camino.some((punto) => punto.x === 2 && punto.y === 2), 'el prisma no deja seguir de frente');
}

function verificarFiltro(): void {
  const nivel: Nivel = {
    id: 'filtro',
    nombre: 'filtro',
    ancho: 4,
    alto: 2,
    fuente: { x: 0, y: 0, dir: 'E' },
    jugadoras: [{ x: 0, y: 1, orientacion: '/' }],
    piezas: [],
    flores: [{ x: 2, y: 0, color: 'rosa' }],
  };
  const sin = trazarRayo(nivel, nivel.piezas, nivel.jugadoras);
  assert(sin.floresIluminadas.length === 0, 'la flor rosa no despierta con luz dorada');
  nivel.piezas = [{ tipo: 'filtro', x: 1, y: 0, color: 'rosa' }];
  nivel.flores = [{ x: 2, y: 0, color: 'rosa' }, { x: 3, y: 0, color: 'dorado' }];
  const con = trazarRayo(nivel, nivel.piezas, nivel.jugadoras);
  assert(con.floresIluminadas.length === 1 && con.floresIluminadas[0]?.color === 'rosa', 'el filtro rosa despierta solo la flor rosa');
}

export function verificarNiveles(): void {
  assert(niveles.length === 10, 'Se esperaban 10 niveles');
  let anterior = 0;
  niveles.forEach((nivel, indice) => {
    assert(nivel.id === String(indice + 1), `El nivel ${indice + 1} no tiene el id esperado`);
    assert(nivel.jugadoras.length >= 2, `El nivel ${nivel.id} necesita al menos dos cristales`);
    assert(nivel.flores.length >= 1, `El nivel ${nivel.id} no tiene flores`);
    nivel.jugadoras.forEach((jugadora, i) => {
      assert(!bloqueaPaso(nivel, jugadora.x, jugadora.y), `Un cristal del nivel ${nivel.id} nace bloqueado`);
      assert(casillasAlcanzables(nivel, i) >= 6, `El cristal ${i + 1} del nivel ${nivel.id} nace encerrado`);
    });
    const pasos = resolver(nivel) ?? 0;
    assert(pasos > 0, `El nivel ${nivel.id} no tiene solución o nace resuelto`);
    assert(pasos === nivel.movimientosOptimos, `Nivel ${nivel.id}: óptimo real ${pasos}, escrito ${nivel.movimientosOptimos}`);
    assert(indice < 2 || pasos >= anterior, `El nivel ${nivel.id} es más corto que el anterior`);
    anterior = pasos;
    if (indice >= 2) {
      assert(resolver(nivel, { moviles: [0] }) === null, `El nivel ${nivel.id} se resuelve sin mover el segundo cristal`);
      assert(resolver(nivel, { moviles: [1] }) === null, `El nivel ${nivel.id} se resuelve sin mover el primer cristal`);
    }
  });
  assert(resolver(nivelEn(0), { inclinar: false, moviles: [0] }) !== null, 'El nivel 1 se resuelve caminando con el primer cristal');
  assert(resolver(nivelEn(1), { inclinar: false }) === null, 'El nivel 2 exige inclinarse');
  assert(niveles.some((nivel) => nivel.flores.length > 1), 'Falta un claro con más de una flor');
  assert(niveles.some((nivel) => nivel.piezas.some((pieza) => pieza.tipo === 'prisma')), 'Falta un prisma');
  assert(niveles.some((nivel) => nivel.piezas.some((pieza) => pieza.tipo === 'filtro')), 'Falta un filtro');
  verificarMemoria();
  verificarObstaculos();
  verificarBucle();
  verificarPrisma();
  verificarFiltro();
}
