import type { ColorLuz, Nivel } from '../contrato';
import { dibujarEspejoFijo, dibujarJugadora } from './cristales';
import type { Geometria } from './geometria';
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
  dibujarBruma(ctx, geo, nivel.ancho, nivel.alto);
  dibujarRejilla(ctx, geo, nivel.ancho, nivel.alto);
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
    if (pieza.tipo === 'filtro') dibujarFiltro(ctx, centro(geo, pieza.x, pieza.y), geo.celda, pieza.color);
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

function dibujarBruma(ctx: CanvasRenderingContext2D, geo: Geometria, columnas: number, filas: number): void {
  const pad = geo.celda * 0.85;
  const x = geo.origenX - pad;
  const y = geo.origenY - pad;
  const ancho = geo.celda * columnas + pad * 2;
  const alto = geo.celda * filas + pad * 2;
  const alcance = Math.max(ancho, alto) * 0.58;
  const bruma = ctx.createRadialGradient(x + ancho / 2, y + alto / 2, alcance * 0.2, x + ancho / 2, y + alto / 2, alcance);
  bruma.addColorStop(0, 'rgba(5, 8, 14, 0.34)');
  bruma.addColorStop(0.62, 'rgba(5, 8, 14, 0.14)');
  bruma.addColorStop(1, 'rgba(5, 8, 14, 0)');
  ctx.fillStyle = bruma;
  ctx.fillRect(x, y, ancho, alto);
}

function dibujarRejilla(ctx: CanvasRenderingContext2D, geo: Geometria, columnas: number, filas: number): void {
  const x0 = geo.origenX;
  const y0 = geo.origenY;
  const ancho = geo.celda * columnas;
  const alto = geo.celda * filas;
  ctx.save();
  ctx.strokeStyle = 'rgba(214, 226, 255, 0.09)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let columna = 0; columna <= columnas; columna += 1) {
    const x = x0 + columna * geo.celda;
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y0 + alto);
  }
  for (let fila = 0; fila <= filas; fila += 1) {
    const y = y0 + fila * geo.celda;
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + ancho, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 236, 206, 0.2)';
  for (let fila = 0; fila <= filas; fila += 1) {
    for (let columna = 0; columna <= columnas; columna += 1) {
      ctx.beginPath();
      ctx.arc(x0 + columna * geo.celda, y0 + fila * geo.celda, 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

const TINTA: Record<ColorLuz, { halo: string; nucleo: string; sombra: string }> = {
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

function largoDe(puntos: Punto[]): number {
  let total = 0;
  for (let i = 1; i < puntos.length; i += 1) {
    total += Math.hypot(puntos[i].x - puntos[i - 1].x, puntos[i].y - puntos[i - 1].y);
  }
  return total;
}

function dibujarRayo(ctx: CanvasRenderingContext2D, escena: Escena): void {
  const tramos = escena.resultado.tramos.length > 0 ? escena.resultado.tramos : [];
  for (const tramo of tramos) trazarTramo(ctx, escena, tramo);
}

function trazarTramo(ctx: CanvasRenderingContext2D, escena: Escena, tramo: TramoRayo): void {
  const puntos = puntosDelTramo(escena, tramo);
  if (puntos.length < 2) return;
  const camino = new Path2D();
  camino.moveTo(puntos[0].x, puntos[0].y);
  for (let i = 1; i < puntos.length; i += 1) camino.lineTo(puntos[i].x, puntos[i].y);
  const tinta = TINTA[tramo.color];
  const pulso = 0.75 + 0.25 * Math.sin(escena.ahora / 260);
  const grosor = escena.geo.celda * 0.1;
  const largo = largoDe(puntos);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(${tinta.halo}, ${0.5 * pulso})`;
  ctx.lineWidth = grosor * 2.6;
  ctx.shadowColor = tinta.sombra;
  ctx.shadowBlur = 22 * pulso;
  ctx.stroke(camino);
  ctx.shadowBlur = 6;
  ctx.strokeStyle = `rgba(${tinta.nucleo}, 0.95)`;
  ctx.lineWidth = grosor * 0.42;
  ctx.stroke(camino);
  ctx.shadowBlur = 0;
  ctx.setLineDash([escena.geo.celda * 0.22, Math.max(largo, 1)]);
  ctx.lineDashOffset = -((escena.ahora * 0.16) % (largo + escena.geo.celda));
  ctx.strokeStyle = 'rgba(255, 255, 245, 0.92)';
  ctx.lineWidth = grosor * 0.55;
  ctx.stroke(camino);
  ctx.restore();
}
