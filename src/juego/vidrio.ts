import type { ColorLuz } from '../contrato';
import { dibujarVitralPintado } from './piezasPintadas';
import { dibujarSprite } from './sprites';

interface Punto {
  x: number;
  y: number;
}

const VIDRIO: Record<ColorLuz, string> = {
  azul: 'rgba(130, 196, 255, 0.72)',
  rosa: 'rgba(255, 156, 196, 0.72)',
  dorado: 'rgba(255, 214, 140, 0.75)',
};

export function dibujarPrisma(ctx: CanvasRenderingContext2D, punto: Punto, celda: number, ahora: number): void {
  const pulso = 0.75 + 0.25 * Math.sin(ahora / 500);
  if (dibujarSprite(ctx, 'prisma', punto, celda, 1.12 + pulso * 0.03, 0.06)) return;
  ctx.save();
  ctx.translate(punto.x, punto.y);
  ctx.shadowColor = '#fff1c4';
  ctx.shadowBlur = 12 * pulso;
  ctx.fillStyle = `rgba(255, 248, 230, ${0.55 + pulso * 0.2})`;
  ctx.beginPath();
  ctx.moveTo(0, -celda * 0.28);
  ctx.lineTo(celda * 0.26, 0);
  ctx.lineTo(0, celda * 0.28);
  ctx.lineTo(-celda * 0.26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255, 255, 245, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-celda * 0.16, -celda * 0.08);
  ctx.lineTo(0, celda * 0.02);
  ctx.lineTo(celda * 0.14, -celda * 0.1);
  ctx.stroke();
  ctx.restore();
}

export function dibujarFiltro(
  ctx: CanvasRenderingContext2D,
  punto: Punto,
  celda: number,
  color: ColorLuz,
  ahora = 0,
): void {
  if (dibujarVitralPintado(ctx, punto, celda, color, ahora)) return;
  const ancho = celda * 0.2;
  const alto = celda * 0.3;
  ctx.save();
  ctx.translate(punto.x, punto.y);
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, celda * 0.46);
  halo.addColorStop(0, VIDRIO[color]);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, celda * 0.46, 0, Math.PI * 2);
  ctx.fill();
  const ventana = new Path2D();
  ventana.moveTo(-ancho, alto);
  ventana.lineTo(-ancho, -alto * 0.35);
  ventana.quadraticCurveTo(-ancho, -alto, 0, -alto * 1.08);
  ventana.quadraticCurveTo(ancho, -alto, ancho, -alto * 0.35);
  ventana.lineTo(ancho, alto);
  ventana.closePath();
  ctx.fillStyle = VIDRIO[color];
  ctx.fill(ventana);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let petalo = 0; petalo < 5; petalo += 1) {
    const angulo = (petalo / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(Math.sin(angulo) * celda * 0.05, -Math.cos(angulo) * celda * 0.05, celda * 0.03, celda * 0.045, angulo, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffe7a3';
  ctx.beginPath();
  ctx.arc(0, 0, celda * 0.025, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e2b462';
  ctx.lineWidth = Math.max(2, celda * 0.035);
  ctx.lineJoin = 'round';
  ctx.stroke(ventana);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.fillRect(-ancho * 0.62, -alto * 0.5, celda * 0.025, alto * 0.9);
  ctx.restore();
}
