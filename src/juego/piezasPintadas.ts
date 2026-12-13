import type { ColorLuz } from '../contrato';
import { lienzoDe } from './sprites';
import { pintarCentrado, spriteTenido, TONO } from './tenido';

interface Punto {
  x: number;
  y: number;
}

const LUZ_BLANCA: [number, number, number] = [255, 232, 180];

function halo(ctx: CanvasRenderingContext2D, x: number, y: number, radio: number, tono: [number, number, number], alfa: number): void {
  const brillo = ctx.createRadialGradient(x, y, 0, x, y, radio);
  brillo.addColorStop(0, `rgba(${tono.join(',')}, ${alfa})`);
  brillo.addColorStop(1, `rgba(${tono.join(',')}, 0)`);
  ctx.fillStyle = brillo;
  ctx.beginPath();
  ctx.arc(x, y, radio, 0, Math.PI * 2);
  ctx.fill();
}

/** Capullo dormido que se funde en una flor abierta y luminosa. False si aún no hay imágenes. */
export function dibujarFlorPintada(
  ctx: CanvasRenderingContext2D,
  punto: Punto,
  celda: number,
  apertura: number,
  ahora: number,
  color?: ColorLuz,
): boolean {
  const dormida = spriteTenido('flor-dormida', color);
  const abierta = spriteTenido('flor-abierta', color);
  if (!dormida || !abierta) return false;
  const tono = color ? TONO[color] : LUZ_BLANCA;
  ctx.save();
  ctx.translate(punto.x, punto.y);
  if (apertura > 0.02) {
    ctx.globalCompositeOperation = 'lighter';
    halo(ctx, 0, 0, celda * 0.6, tono, 0.12 + apertura * 0.38);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (apertura < 0.98) {
    const respiro = 1 + Math.sin(ahora / 900 + punto.x) * 0.02;
    ctx.globalAlpha = (1 - apertura) * 0.92;
    pintarCentrado(ctx, dormida, celda * 1.18 * respiro, celda * 0.06);
  }
  if (apertura > 0.02) {
    ctx.globalAlpha = apertura;
    ctx.rotate(Math.sin(ahora / 700) * 0.04 * apertura);
    pintarCentrado(ctx, abierta, celda * (0.8 + apertura * 0.45));
  }
  ctx.restore();
  return true;
}

/** Cuenco de piedra con un orbe de sol; el orbe queda justo en el centro de la casilla. */
export function dibujarFuentePintada(ctx: CanvasRenderingContext2D, cx: number, cy: number, celda: number, ahora: number): boolean {
  const imagen = lienzoDe('fuente');
  if (!imagen) return false;
  const late = 0.85 + 0.15 * Math.sin(ahora / 460);
  const lado = celda * 1.15;
  ctx.save();
  ctx.translate(cx, cy);
  pintarCentrado(ctx, imagen, lado, -lado * 0.05);
  ctx.globalCompositeOperation = 'lighter';
  halo(ctx, 0, 0, celda * 0.42 * late, [255, 214, 130], 0.45 * late);
  ctx.restore();
  return true;
}

/** Ventanita de vitral con el vidrio del color que da a la luz. */
export function dibujarVitralPintado(ctx: CanvasRenderingContext2D, punto: Punto, celda: number, color: ColorLuz, ahora: number): boolean {
  const imagen = spriteTenido('vitral', color);
  if (!imagen) return false;
  const late = 0.8 + 0.2 * Math.sin(ahora / 640);
  ctx.save();
  ctx.translate(punto.x, punto.y);
  ctx.globalCompositeOperation = 'lighter';
  halo(ctx, 0, -celda * 0.08, celda * 0.5, TONO[color], 0.32 * late);
  ctx.globalCompositeOperation = 'source-over';
  pintarCentrado(ctx, imagen, celda * 1.1, celda * 0.08);
  ctx.restore();
  return true;
}
