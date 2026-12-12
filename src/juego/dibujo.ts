import type { Nivel } from '../contrato';
import type { Geometria } from './geometria';
import type { Espejo } from './piezas';
import { paso, type ResultadoRayo } from './rayo';
import { dibujarEspejo, dibujarFlor, dibujarFuente, dibujarRoca } from './sprites';

export interface Escena {
  geo: Geometria;
  nivel: Nivel;
  piezas: Nivel['piezas'];
  resultado: ResultadoRayo;
  ahora: number;
  apertura: number;
  iluminadas: Set<string>;
  anguloDe: (espejo: Espejo) => number;
}

interface Punto {
  x: number;
  y: number;
}

function trazo(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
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
  dibujarCeldas(ctx, geo, nivel);
  for (const pieza of escena.piezas) {
    if (pieza.tipo === 'roca') dibujarRoca(ctx, centro(geo, pieza.x, pieza.y), geo.celda);
  }
  dibujarRayo(ctx, escena);
  nivel.flores.forEach((flor, orden) => {
    const apertura = escena.apertura === 0 ? 0 : Math.min(1, Math.max(0, escena.apertura * 1.25 - orden * 0.12));
    dibujarFlor(
      ctx,
      centro(geo, flor.x, flor.y),
      geo.celda,
      escena.iluminadas.has(`${flor.x},${flor.y}`),
      apertura,
      escena.ahora,
    );
  });
  for (const pieza of escena.piezas) {
    if (pieza.tipo !== 'espejo') continue;
    dibujarEspejo(ctx, centro(geo, pieza.x, pieza.y), geo.celda, escena.anguloDe(pieza), pieza.fija === true);
  }
  const fuente = centro(geo, nivel.fuente.x, nivel.fuente.y);
  dibujarFuente(ctx, fuente.x, fuente.y, geo.celda, escena.ahora);
}

function dibujarMarco(ctx: CanvasRenderingContext2D, geo: Geometria, columnas: number, filas: number): void {
  const pad = geo.celda * 0.16;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 28;
  trazo(ctx, geo.origenX - pad, geo.origenY - pad, geo.celda * columnas + pad * 2, geo.celda * filas + pad * 2, 28);
  ctx.fillStyle = 'rgba(7, 10, 22, 0.46)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255, 220, 170, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function dibujarCeldas(ctx: CanvasRenderingContext2D, geo: Geometria, nivel: Nivel): void {
  const hueco = geo.celda * 0.1;
  const lado = geo.celda - hueco;
  for (let y = 0; y < nivel.alto; y += 1) {
    for (let x = 0; x < nivel.ancho; x += 1) {
      const px = geo.origenX + x * geo.celda + hueco / 2;
      const py = geo.origenY + y * geo.celda + hueco / 2;
      const esFuente = nivel.fuente.x === x && nivel.fuente.y === y;
      trazo(ctx, px, py, lado, lado, geo.celda * 0.18);
      ctx.fillStyle = esFuente ? 'rgba(255, 214, 140, 0.12)' : 'rgba(232, 236, 255, 0.05)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(198, 214, 255, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

function puntosDelRayo(escena: Escena): Punto[] {
  const puntos = escena.resultado.camino.map((casilla) => centro(escena.geo, casilla.x, casilla.y));
  const ultimo = puntos[puntos.length - 1];
  if (!ultimo) return puntos;
  const avance = paso(escena.resultado.direccionFinal);
  const factor = escena.resultado.motivoFin === 'roca' ? 0.72 : escena.resultado.motivoFin === 'borde' ? 0.46 : 0.16;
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
  const puntos = puntosDelRayo(escena);
  if (puntos.length < 2) return;
  const camino = new Path2D();
  camino.moveTo(puntos[0].x, puntos[0].y);
  for (let i = 1; i < puntos.length; i += 1) camino.lineTo(puntos[i].x, puntos[i].y);

  const pulso = 0.75 + 0.25 * Math.sin(escena.ahora / 260);
  const grosor = escena.geo.celda * 0.1;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(255, 196, 90, ${0.5 * pulso})`;
  ctx.lineWidth = grosor * 2.6;
  ctx.shadowColor = '#ffc14d';
  ctx.shadowBlur = 22 * pulso;
  ctx.stroke(camino);
  ctx.shadowBlur = 6;
  ctx.strokeStyle = 'rgba(255, 246, 214, 0.95)';
  ctx.lineWidth = grosor * 0.42;
  ctx.stroke(camino);
  ctx.shadowBlur = 0;
  ctx.setLineDash([escena.geo.celda * 0.22, Math.max(largoDe(puntos), 1)]);
  ctx.lineDashOffset = -((escena.ahora * 0.16) % (largoDe(puntos) + escena.geo.celda));
  ctx.strokeStyle = 'rgba(255, 255, 245, 0.92)';
  ctx.lineWidth = grosor * 0.55;
  ctx.stroke(camino);
  ctx.restore();
}
