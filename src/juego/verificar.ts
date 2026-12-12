import type { Direccion, Jugadora, Nivel, Pieza } from '../contrato';
import { niveles } from '../niveles';
import { cambiarCristal, crearPartida, deshacerJugadora, moverJugadora } from './partida';
import { alternarOrientacion } from './piezas';
import { bloqueaPaso, casillaHacia } from './reglas';
import { trazarRayo } from './rayo';

const DIRECCIONES: Direccion[] = ['N', 'E', 'S', 'O'];

function assert(condicion: boolean, mensaje: string): void {
  if (!condicion) throw new Error(mensaje);
}

function mascaraDe(nivel: Nivel, piezas: Pieza[], cristales: Jugadora[]): number {
  let mascara = 0;
  for (const flor of trazarRayo(nivel, piezas, cristales).floresIluminadas) {
    const indice = nivel.flores.findIndex((candidata) => candidata.x === flor.x && candidata.y === flor.y);
    if (indice >= 0) mascara |= 1 << indice;
  }
  return mascara;
}

function resolver(nivel: Nivel, piezas: Pieza[], inclinar: boolean, soloPrimero: boolean): number | null {
  const meta = (1 << nivel.flores.length) - 1;
  const inicio = nivel.jugadoras.map((jugadora) => ({ ...jugadora }));
  if (mascaraDe(nivel, piezas, inicio) === meta) return 0;
  const cola = [{ cristales: inicio, pasos: 0 }];
  const vistos = new Set([clave(inicio)]);
  for (let i = 0; i < cola.length; i += 1) {
    const nodo = cola[i];
    if (!nodo) continue;
    const limite = soloPrimero ? 1 : nodo.cristales.length;
    for (let indice = 0; indice < limite; indice += 1) {
      const actual = nodo.cristales[indice];
      if (!actual) continue;
      const opciones: Jugadora[] = [];
      for (const dir of DIRECCIONES) {
        const destino = casillaHacia(actual.x, actual.y, dir);
        const pisada = nodo.cristales.some((otro, otroIndice) => otroIndice !== indice && otro.x === destino.x && otro.y === destino.y);
        if (!bloqueaPaso(nivel, destino.x, destino.y) && !pisada) opciones.push({ ...destino, orientacion: actual.orientacion });
      }
      if (inclinar) opciones.push({ x: actual.x, y: actual.y, orientacion: alternarOrientacion(actual.orientacion) });
      for (const opcion of opciones) {
        const cristales = nodo.cristales.map((cristal, cristalIndice) => (cristalIndice === indice ? opcion : { ...cristal }));
        const m = mascaraDe(nivel, piezas, cristales);
        const id = clave(cristales);
        if (vistos.has(id)) continue;
        vistos.add(id);
        if (m === meta) return nodo.pasos + 1;
        cola.push({ cristales, pasos: nodo.pasos + 1 });
      }
    }
  }
  return null;
}

function clave(cristales: Jugadora[]): string {
  return cristales.map((cristal) => `${cristal.x},${cristal.y},${cristal.orientacion}`).join('|');
}

function juntoALaFuente(nivel: Nivel): boolean {
  return nivel.piezas.some((pieza) => Math.abs(pieza.x - nivel.fuente.x) + Math.abs(pieza.y - nivel.fuente.y) === 1);
}

function rayoLimpio(nivel: Nivel): boolean {
  const camino = trazarRayo(nivel, nivel.piezas, nivel.jugadoras).camino;
  return camino.every((punto) => !nivel.piezas.some((pieza) => pieza.x === punto.x && pieza.y === punto.y));
}

function nivelEn(indice: number): Nivel {
  const nivel = niveles[indice];
  if (!nivel) throw new Error(`Falta el nivel ${indice + 1}`);
  return nivel;
}

function verificarMemoria(): void {
  const primero = crearPartida(nivelEn(0));
  assert(cambiarCristal(primero) === 'ok' && primero.activa === 1 && primero.movimientos === 0, 'cambiar de cristal no cuenta');
  deshacerJugadora(primero);
  assert(primero.activa === 0, 'deshacer vuelve al cristal anterior');
  assert(moverJugadora(primero, 'O') === 'ok' && primero.despiertas.length === 0, 'el primer paso aún no despierta');
  assert(moverJugadora(primero, 'N') === 'ganado' && primero.completada, 'dos pasos ganan el primer claro');
  assert(deshacerJugadora(primero) === 'ok' && primero.despiertas.length === 0, 'la flor se duerme al deshacer');

  const muro: Nivel = {
    id: 'muro',
    nombre: 'muro',
    ancho: 4,
    alto: 1,
    fuente: { x: 0, y: 0, dir: 'E' },
    jugadoras: [{ x: 0, y: 0, orientacion: '/' }],
    piezas: [{ tipo: 'agua', x: 1, y: 0 }],
    flores: [{ x: 3, y: 0 }],
  };
  const cortado = trazarRayo(muro, muro.piezas, [{ x: 2, y: 0, orientacion: '\\' }]);
  assert(cortado.motivoFin === 'obstaculo' && cortado.floresIluminadas.length === 0, 'el agua detiene el rayo');
  assert(cortado.camino.every((punto) => punto.x === 0), 'el rayo no entra en el agua');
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

export function verificarNiveles(): void {
  assert(niveles.length === 10, 'Se esperaban 10 niveles');
  niveles.forEach((nivel, indice) => {
    assert(nivel.id === String(indice + 1), `El nivel ${indice + 1} no tiene el id esperado`);
    assert(nivel.jugadoras.length >= 2, `El nivel ${nivel.id} necesita al menos dos cristales`);
    assert(nivel.flores.length >= 1, `El nivel ${nivel.id} no tiene flores`);
    assert(nivel.piezas.some((pieza) => pieza.tipo === 'hueco'), `El nivel ${nivel.id} no tiene cuadros cerrados`);
    assert(!juntoALaFuente(nivel), `El nivel ${nivel.id} tiene un obstáculo junto a la fuente`);
    assert(rayoLimpio(nivel), `El rayo inicial del nivel ${nivel.id} atraviesa un obstáculo`);
    for (const jugadora of nivel.jugadoras) {
      assert(!bloqueaPaso(nivel, jugadora.x, jugadora.y), `Un cristal del nivel ${nivel.id} nace bloqueado`);
    }
    const pasos = resolver(nivel, nivel.piezas, true, false);
    assert(pasos !== null && pasos > 0, `El nivel ${nivel.id} no tiene solución o nace resuelto`);
    assert(pasos === nivel.movimientosOptimos, `Nivel ${nivel.id}: óptimo real ${pasos}, escrito ${nivel.movimientosOptimos}`);
  });

  const primero = nivelEn(0);
  const segundo = nivelEn(1);
  assert(resolver(primero, primero.piezas, false, true) !== null, 'El nivel 1 se resuelve con el primer cristal, sin inclinarse');
  assert(resolver(segundo, segundo.piezas, false, false) === null, 'El nivel 2 exige inclinarse');
  assert(niveles.some((nivel) => nivel.flores.length > 1), 'Falta un claro con más de una flor');
  assert(niveles.some((nivel) => nivel.piezas.some((pieza) => pieza.tipo === 'prisma')), 'Falta un prisma');
  assert(niveles.some((nivel) => nivel.piezas.some((pieza) => pieza.tipo === 'filtro')), 'Falta un filtro');
  for (const id of ['7', '8', '10']) {
    const nivel = niveles.find((candidato) => candidato.id === id);
    assert(Boolean(nivel), `Falta el nivel ${id}`);
    const primera = nivel?.jugadoras[0];
    const sola: Nivel | undefined = nivel && primera ? { ...nivel, jugadoras: [primera] } : undefined;
    assert(Boolean(sola) && resolver(sola as Nivel, (sola as Nivel).piezas, true, true) === null, `El nivel ${id} se resuelve sin el segundo cristal`);
  }
  const hueco = nivelEn(2).piezas.find((pieza) => pieza.tipo === 'hueco');
  assert(Boolean(hueco), 'El nivel 3 presenta cuadros cerrados');
  if (hueco) {
    const contra = trazarRayo(nivelEn(2), nivelEn(2).piezas, [{ x: hueco.x, y: hueco.y - 1, orientacion: '\\' }]);
    assert(contra.motivoFin === 'obstaculo', 'Un cuadro cerrado detiene la luz');
    assert(!contra.camino.some((punto) => punto.x === hueco.x && punto.y === hueco.y), 'El rayo no entra en el cuadro cerrado');
  }
  verificarMemoria();
  verificarBucle();
  verificarPrisma();
  verificarFiltro();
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
