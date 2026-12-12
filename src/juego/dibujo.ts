import type { ColorLuz, Nivel } from '../contrato';
import { dibujarEspejoFijo, dibujarJugadora } from './cristales';
import type { Geometria } from './geometria';
import { trazarHaz, type Tinta } from './haz';
import { dibujarMarco } from './marco';
import { dibujarAgua, dibujarArbusto, dibujarFlor, dibujarFuente, dibujarHueco, dibujarRoca } from './naturaleza';
import { anguloEspejo } from './piezas';
import { paso, type ResultadoRayo, type TramoRayo } from './rayo';
import { dibujarFiltro, dibujarPrisma } from './vidrio';

export interface Escena {
  geo: Geometria;
  nivel: Nivel;
  resultado: ResultadoRayo;
  ahora: number;
  aperturaDe: (x: number, y: number) => number;
  despiertas: Set<string>;
  cristales: Array<{ x: number; y: number; angulo: number; temblor: number; tocada: boolean; cara: boolean }>;
}

interface Punto {
  x: number;
  y: number;
}

function centro(geo: Geometria, x: number, y: number): Punto {
  return {
    x: geo.origenX + (x + 0.5) * geo.celda,
    y: geo.origenY + (y + 0.5) * geo.celda,
  };
}

export function dibujar(ctx: CanvasRenderingContext2D, escena: Escena): void {
  const { geo, nivel } = escena;
  dibujarMarco(ctx, geo, nivel.ancho, nivel.alto);
  for (const pieza of nivel.piezas) {
    if (pieza.tipo === 'hueco') dibujarHueco(ctx, centro(geo, pieza.x, pieza.y), geo.celda);
  }
  for (const pieza of nivel.piezas) {
    if (pieza.tipo === 'agua') dibujarAgua(ctx, centro(geo, pieza.x, pieza.y), geo.celda);
  }
  for (const pieza of nivel.piezas) {
    if (pieza.tipo === 'arbusto') dibujarArbusto(ctx, centro(geo, pieza.x, pieza.y), geo.celda);
  }
  for (const pieza of nivel.piezas) {
    if (pieza.tipo === 'roca') dibujarRoca(ctx, centro(geo, pieza.x, pieza.y), geo.celda);
  }
  for (const pieza of nivel.piezas) {
    if (pieza.tipo === 'filtro') dibujarFiltro(ctx, centro(geo, pieza.x, pieza.y), geo.celda, pieza.color, escena.ahora);
  }
  dibujarRayo(ctx, escena);
  for (const flor of nivel.flores) {
    dibujarFlor(
      ctx,
      centro(geo, flor.x, flor.y),
      geo.celda,
      escena.despiertas.has(`${flor.x},${flor.y}`),
      escena.aperturaDe(flor.x, flor.y),
      escena.ahora,
      flor.color,
    );
  }
  for (const pieza of nivel.piezas) {
    if (pieza.tipo === 'prisma') dibujarPrisma(ctx, centro(geo, pieza.x, pieza.y), geo.celda, escena.ahora);
  }
  for (const pieza of nivel.piezas) {
    if (pieza.tipo !== 'espejo') continue;
    dibujarEspejoFijo(ctx, centro(geo, pieza.x, pieza.y), geo.celda, anguloEspejo(pieza.orientacion), escena.ahora);
  }
  const quietos = escena.cristales.filter((cristal) => !cristal.cara);
  const activo = escena.cristales.find((cristal) => cristal.cara);
  for (const cristal of quietos) {
    dibujarJugadora(ctx, centro(geo, cristal.x, cristal.y), geo.celda, cristal.angulo, cristal.tocada, escena.ahora, 0, false);
  }
  if (activo) {
    dibujarJugadora(
      ctx,
      centro(geo, activo.x, activo.y),
      geo.celda,
      activo.angulo,
      activo.tocada,
      escena.ahora,
      activo.temblor,
      true,
    );
  }
  const fuente = centro(geo, nivel.fuente.x, nivel.fuente.y);
  dibujarFuente(ctx, fuente.x, fuente.y, geo.celda, escena.ahora);
}

const TINTA: Record<ColorLuz, Tinta> = {
  dorado: { halo: '255, 196, 90', nucleo: '255, 246, 214', sombra: '#ffc14d' },
  azul: { halo: '120, 190, 255', nucleo: '230, 244, 255', sombra: '#7ec8ff' },
  rosa: { halo: '255, 150, 190', nucleo: '255, 230, 240', sombra: '#ff9ec4' },
};

function puntosDelTramo(escena: Escena, tramo: TramoRayo): Punto[] {
  const puntos = tramo.celdas.map((casilla) => centro(escena.geo, casilla.x, casilla.y));
  const ultimo = puntos[puntos.length - 1];
  if (!ultimo || tramo.motivoFin === 'division') return puntos;
  const avance = paso(tramo.dirFinal);
  const factor = tramo.motivoFin === 'obstaculo' ? 0.72 : tramo.motivoFin === 'borde' ? 0.46 : 0.16;
  puntos.push({
    x: ultimo.x + avance.x * escena.geo.celda * factor,
    y: ultimo.y + avance.y * escena.geo.celda * factor,
  });
  return puntos;
}

function dibujarRayo(ctx: CanvasRenderingContext2D, escena: Escena): void {
  const tramos = escena.resultado.tramos.length > 0 ? escena.resultado.tramos : [];
  for (const tramo of tramos) {
    trazarHaz(ctx, puntosDelTramo(escena, tramo), TINTA[tramo.color], escena.geo.celda, escena.ahora);
  }
}

