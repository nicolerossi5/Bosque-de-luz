import type { Accion, Direccion, EstadoTablero, Flor, Jugadora, Nivel } from '../contrato';
import { alternarOrientacion } from './piezas';
import { bloqueaPaso, casillaHacia } from './reglas';
import { trazarRayo, type ResultadoRayo } from './rayo';

interface Foto {
  jugadoras: Jugadora[];
  activa: number;
  despiertas: Flor[];
  movimientos: number;
}

export type ResultadoAccion = 'ok' | 'bloqueado' | 'ganado' | 'vacio';

export interface Partida {
  nivel: Nivel;
  jugadoras: Jugadora[];
  activa: number;
  despiertas: Flor[];
  movimientos: number;
  resultado: ResultadoRayo;
  completada: boolean;
  historial: Foto[];
  /** Jugadas que llevaron hasta aquí (sin las deshechas): el ranking las comprueba en el servidor. */
  acciones: Accion[];
}

function copiarJugadoras(jugadoras: Jugadora[]): Jugadora[] {
  return jugadoras.map((jugadora) => ({ x: jugadora.x, y: jugadora.y, orientacion: jugadora.orientacion }));
}

function copiarFlores(flores: Flor[]): Flor[] {
  return flores.map((flor) => ({ x: flor.x, y: flor.y }));
}

export function cristalActivo(partida: Partida): Jugadora {
  const jugadora = partida.jugadoras[partida.activa];
  if (!jugadora) throw new Error('No hay cristal activo');
  return jugadora;
}

function aplicarRayo(partida: Partida): boolean {
  partida.resultado = trazarRayo(partida.nivel, partida.nivel.piezas, partida.jugadoras);
  partida.despiertas = partida.resultado.floresIluminadas.map((flor) => ({ x: flor.x, y: flor.y }));
  const gano = partida.nivel.flores.length > 0 && partida.despiertas.length === partida.nivel.flores.length;
  if (gano) partida.completada = true;
  return gano;
}

export function crearPartida(nivel: Nivel): Partida {
  const partida: Partida = {
    nivel,
    jugadoras: copiarJugadoras(nivel.jugadoras),
    activa: 0,
    despiertas: [],
    movimientos: 0,
    resultado: trazarRayo(nivel, nivel.piezas, nivel.jugadoras),
    completada: false,
    historial: [],
    acciones: [],
  };
  aplicarRayo(partida);
  return partida;
}

function guardar(partida: Partida): void {
  partida.historial.push({
    jugadoras: copiarJugadoras(partida.jugadoras),
    activa: partida.activa,
    despiertas: copiarFlores(partida.despiertas),
    movimientos: partida.movimientos,
  });
}

function otroCristal(partida: Partida, x: number, y: number): boolean {
  return partida.jugadoras.some((jugadora, indice) => indice !== partida.activa && jugadora.x === x && jugadora.y === y);
}

export function moverJugadora(partida: Partida, dir: Direccion): ResultadoAccion {
  if (partida.completada) return 'vacio';
  const actual = cristalActivo(partida);
  const siguiente = casillaHacia(actual.x, actual.y, dir);
  if (bloqueaPaso(partida.nivel, siguiente.x, siguiente.y) || otroCristal(partida, siguiente.x, siguiente.y)) {
    return 'bloqueado';
  }
  guardar(partida);
  partida.acciones.push(dir);
  actual.x = siguiente.x;
  actual.y = siguiente.y;
  partida.movimientos += 1;
  return aplicarRayo(partida) ? 'ganado' : 'ok';
}

export function inclinarJugadora(partida: Partida): ResultadoAccion {
  if (partida.completada) return 'vacio';
  const actual = cristalActivo(partida);
  guardar(partida);
  partida.acciones.push('I');
  actual.orientacion = alternarOrientacion(actual.orientacion);
  partida.movimientos += 1;
  return aplicarRayo(partida) ? 'ganado' : 'ok';
}

export function cambiarCristal(partida: Partida): ResultadoAccion {
  if (partida.completada || partida.jugadoras.length < 2) return 'vacio';
  guardar(partida);
  partida.acciones.push('C');
  partida.activa = (partida.activa + 1) % partida.jugadoras.length;
  return aplicarRayo(partida) ? 'ganado' : 'ok';
}

export function deshacerJugadora(partida: Partida): ResultadoAccion {
  const previa = partida.historial.pop();
  if (!previa) return 'vacio';
  partida.acciones.pop();
  partida.jugadoras = copiarJugadoras(previa.jugadoras);
  partida.activa = previa.activa;
  partida.despiertas = copiarFlores(previa.despiertas);
  partida.movimientos = previa.movimientos;
  partida.completada = false;
  return aplicarRayo(partida) ? 'ganado' : 'ok';
}

export function reiniciarPartida(partida: Partida): void {
  partida.jugadoras = copiarJugadoras(partida.nivel.jugadoras);
  partida.activa = 0;
  partida.despiertas = [];
  partida.movimientos = 0;
  partida.historial = [];
  partida.acciones = [];
  partida.completada = false;
  aplicarRayo(partida);
}

export function estadoDe(partida: Partida, segundos: number): EstadoTablero {
  return {
    nivelId: partida.nivel.id,
    jugadoras: copiarJugadoras(partida.jugadoras),
    activa: partida.activa,
    floresDespiertas: copiarFlores(partida.despiertas),
    floresTotales: partida.nivel.flores.length,
    movimientos: partida.movimientos,
    segundos,
    caminoRayo: partida.resultado.camino.map((punto) => ({ x: punto.x, y: punto.y })),
  };
}

export function tocadaPorLuz(partida: Partida, x: number, y: number): boolean {
  return partida.resultado.camino.some((punto) => punto.x === x && punto.y === y);
}
