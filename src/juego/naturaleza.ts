import { dibujarFlorPintada, dibujarFuentePintada } from './piezasPintadas';
import { dibujarSprite } from './sprites';

interface Punto {
  x: number;
  y: number;
}

export function dibujarHueco(ctx: CanvasRenderingContext2D, punto: Punto, celda: number): void {
  if (dibujarSprite(ctx, 'hueco', punto, celda, 1.06)) return;
  ctx.save();
  ctx.translate(punto.x, punto.y);
  ctx.fillStyle = 'rgba(3, 4, 8, 0.82)';
  ctx.beginPath();
  ctx.roundRect(-celda * 0.5, -celda * 0.5, celda, celda, celda * 0.08);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

export function dibujarRoca(ctx: CanvasRenderingContext2D, punto: Punto, celda: number): void {
  if (dibujarSprite(ctx, 'roca', punto, celda, 1.12, 0.04)) return;
  ctx.save();
  ctx.translate(punto.x, punto.y + celda * 0.02);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, celda * 0.12, celda * 0.22, celda * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3c342c';
  ctx.beginPath();
  ctx.moveTo(-celda * 0.22, celda * 0.08);
  ctx.quadraticCurveTo(-celda * 0.28, -celda * 0.08, -celda * 0.04, -celda * 0.18);
  ctx.quadraticCurveTo(celda * 0.12, -celda * 0.26, celda * 0.22, -celda * 0.04);
  ctx.quadraticCurveTo(celda * 0.26, celda * 0.1, celda * 0.04, celda * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a7268';
  ctx.beginPath();
  ctx.ellipse(-celda * 0.05, -celda * 0.06, celda * 0.07, celda * 0.035, -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6d8f62';
  ctx.beginPath();
  ctx.ellipse(celda * 0.08, celda * 0.04, celda * 0.05, celda * 0.022, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function dibujarArbusto(ctx: CanvasRenderingContext2D, punto: Punto, celda: number): void {
  if (dibujarSprite(ctx, 'arbusto', punto, celda, 1.1, 0.03)) return;
  ctx.save();
  ctx.translate(punto.x, punto.y);
  const copas = [
    { x: -celda * 0.1, y: celda * 0.05, r: 0.16, color: '#2c6438' },
    { x: celda * 0.11, y: celda * 0.04, r: 0.15, color: '#214e2e' },
    { x: 0, y: -celda * 0.08, r: 0.18, color: '#3c8a48' },
  ];
  for (const copa of copas) {
    ctx.fillStyle = copa.color;
    ctx.beginPath();
    ctx.arc(copa.x, copa.y, celda * copa.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(214, 236, 170, 0.55)';
  ctx.beginPath();
  ctx.arc(-celda * 0.02, -celda * 0.13, celda * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function dibujarAgua(ctx: CanvasRenderingContext2D, punto: Punto, celda: number): void {
  if (dibujarSprite(ctx, 'agua', punto, celda, 1.12)) return;
  ctx.save();
  ctx.translate(punto.x, punto.y + celda * 0.02);
  const charco = ctx.createRadialGradient(0, 0, celda * 0.02, 0, 0, celda * 0.32);
  charco.addColorStop(0, 'rgba(214, 242, 250, 0.9)');
  charco.addColorStop(0.45, 'rgba(86, 176, 206, 0.72)');
  charco.addColorStop(1, 'rgba(40, 100, 140, 0)');
  ctx.fillStyle = charco;
  ctx.beginPath();
  ctx.ellipse(0, 0, celda * 0.3, celda * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(236, 250, 255, 0.7)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-celda * 0.02, -celda * 0.015, celda * 0.09, celda * 0.035, -0.4, Math.PI, Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();
}

export function dibujarFlor(
  ctx: CanvasRenderingContext2D,
  punto: Punto,
  celda: number,
  despierta: boolean,
  apertura: number,
  ahora: number,
  color?: 'azul' | 'rosa' | 'dorado',
): void {
  const abierta = despierta ? apertura : 0;
  if (dibujarFlorPintada(ctx, punto, celda, abierta, ahora, color)) return;
  const tono = color === 'azul' ? 205 : color === 'dorado' ? 42 : 332;
  ctx.save();
  ctx.translate(punto.x, punto.y);
  if (abierta > 0.02) {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, celda * 0.42);
    glow.addColorStop(0, `hsla(${tono} 80% 62% / ${0.18 + abierta * 0.6})`);
    glow.addColorStop(1, `hsla(${tono} 80% 62% / 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, celda * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.scale(0.48 + abierta * 0.62, 0.48 + abierta * 0.62);
  ctx.rotate(abierta * Math.sin(ahora / 480) * 0.1);
  for (let petalo = 0; petalo < 5; petalo += 1) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.fillStyle = abierta > 0.08 ? `hsl(${tono + petalo * 6} 76% ${58 + abierta * 10}%)` : color ? `hsl(${tono} 22% 46%)` : '#8d8a92';
    ctx.beginPath();
    ctx.ellipse(0, -celda * (0.08 + abierta * 0.08), celda * 0.055, celda * (0.08 + abierta * 0.07), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = abierta > 0.08 ? '#ffe7a8' : '#6e6b73';
  ctx.beginPath();
  ctx.arc(0, 0, celda * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function dibujarFuente(ctx: CanvasRenderingContext2D, cx: number, cy: number, celda: number, ahora: number): void {
  if (dibujarFuentePintada(ctx, cx, cy, celda, ahora)) return;
  const late = 0.84 + 0.16 * Math.sin(ahora / 460);
  const radio = celda * 0.34 * late;
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, radio);
  halo.addColorStop(0, `rgba(255, 244, 214, ${0.55 + late * 0.25})`);
  halo.addColorStop(0.42, 'rgba(255, 196, 96, 0.28)');
  halo.addColorStop(1, 'rgba(255, 180, 70, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, radio, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(late, late * 1.2);
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath();
  ctx.ellipse(0, 0, celda * 0.055, celda * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 214, 140, 0.85)';
  ctx.beginPath();
  ctx.ellipse(-celda * 0.012, -celda * 0.02, celda * 0.02, celda * 0.028, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
