import type { Direccion, EstadoTablero, Flor, Jugadora, Nivel } from '../contrato';
import { alternarOrientacion } from './piezas';
import { bloqueaPaso, casillaHacia } from './reglas';
import { trazarRayo, type ResultadoRayo } from './rayo';

interface Foto {
  jugadora: Jugadora;
  despiertas: Flor[];
  movimientos: number;
}

export type ResultadoAccion = 'ok' | 'bloqueado' | 'ganado' | 'vacio';

export interface Partida {
  nivel: Nivel;
  jugadora: Jugadora;
  despiertas: Flor[];
  movimientos: number;
  resultado: ResultadoRayo;
  completada: boolean;
  historial: Foto[];
}

function copiarJugadora(jugadora: Jugadora): Jugadora {
  return { x: jugadora.x, y: jugadora.y, orientacion: jugadora.orientacion };
}

function copiarFlores(flores: Flor[]): Flor[] {
  return flores.map((flor) => ({ x: flor.x, y: flor.y }));
}

function aplicarRayo(partida: Partida): boolean {
  partida.resultado = trazarRayo(partida.nivel, partida.nivel.piezas, partida.jugadora);
  for (const flor of partida.resultado.floresIluminadas) {
    const ya = partida.despiertas.some((despierta) => despierta.x === flor.x && despierta.y === flor.y);
    if (!ya) partida.despiertas.push({ x: flor.x, y: flor.y });
  }
  const gano = partida.nivel.flores.length > 0 && partida.despiertas.length === partida.nivel.flores.length;
  if (gano) partida.completada = true;
  return gano;
}

export function crearPartida(nivel: Nivel): Partida {
  const partida: Partida = {
    nivel,
    jugadora: copiarJugadora(nivel.jugadora),
    despiertas: [],
    movimientos: 0,
    resultado: trazarRayo(nivel, nivel.piezas, nivel.jugadora),
    completada: false,
    historial: [],
  };
  aplicarRayo(partida);
  return partida;
}

function guardar(partida: Partida): void {
  partida.historial.push({
    jugadora: copiarJugadora(partida.jugadora),
    despiertas: copiarFlores(partida.despiertas),
    movimientos: partida.movimientos,
  });
}

export function moverJugadora(partida: Partida, dir: Direccion): ResultadoAccion {
  if (partida.completada) return 'vacio';
  const siguiente = casillaHacia(partida.jugadora.x, partida.jugadora.y, dir);
  if (bloqueaPaso(partida.nivel, siguiente.x, siguiente.y)) return 'bloqueado';
  guardar(partida);
  partida.jugadora.x = siguiente.x;
  partida.jugadora.y = siguiente.y;
  partida.movimientos += 1;
  return aplicarRayo(partida) ? 'ganado' : 'ok';
}

export function inclinarJugadora(partida: Partida): ResultadoAccion {
  if (partida.completada) return 'vacio';
  guardar(partida);
  partida.jugadora.orientacion = alternarOrientacion(partida.jugadora.orientacion);
  partida.movimientos += 1;
  return aplicarRayo(partida) ? 'ganado' : 'ok';
}

export function deshacerJugadora(partida: Partida): ResultadoAccion {
  const previa = partida.historial.pop();
  if (!previa) return 'vacio';
  partida.jugadora = copiarJugadora(previa.jugadora);
  partida.despiertas = copiarFlores(previa.despiertas);
  partida.movimientos = previa.movimientos;
  partida.completada = false;
  return aplicarRayo(partida) ? 'ganado' : 'ok';
}

export function reiniciarPartida(partida: Partida): void {
  partida.jugadora = copiarJugadora(partida.nivel.jugadora);
  partida.despiertas = [];
  partida.movimientos = 0;
  partida.historial = [];
  partida.completada = false;
  aplicarRayo(partida);
}

export function estadoDe(partida: Partida, segundos: number): EstadoTablero {
  return {
    nivelId: partida.nivel.id,
    jugadora: copiarJugadora(partida.jugadora),
    floresDespiertas: copiarFlores(partida.despiertas),
    floresTotales: partida.nivel.flores.length,
    movimientos: partida.movimientos,
    segundos,
    caminoRayo: partida.resultado.camino.map((punto) => ({ x: punto.x, y: punto.y })),
  };
}

export function tocadaPorLuz(partida: Partida): boolean {
  const { x, y } = partida.jugadora;
  return partida.resultado.camino.some((punto) => punto.x === x && punto.y === y);
}
