import type { ColorLuz } from '../contrato';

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
): void {
  ctx.save();
  ctx.translate(punto.x, punto.y);
  ctx.fillStyle = VIDRIO[color];
  ctx.strokeStyle = 'rgba(255, 255, 245, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-celda * 0.1, -celda * 0.28, celda * 0.2, celda * 0.56, celda * 0.06);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fillRect(-celda * 0.04, -celda * 0.2, celda * 0.03, celda * 0.22);
  ctx.restore();
}
