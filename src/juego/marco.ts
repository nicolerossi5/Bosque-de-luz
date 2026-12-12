import type { Geometria } from './geometria';

/**
 * Panel de vidrio nocturno con filo dorado que enmarca el tablero,
 * con una losa redondeada por casilla para que se lea dónde se puede pisar.
 */
export function dibujarMarco(ctx: CanvasRenderingContext2D, geo: Geometria, columnas: number, filas: number): void {
  const c = geo.celda;
  const pad = c * 0.2;
  const x = geo.origenX - pad;
  const y = geo.origenY - pad;
  const ancho = c * columnas + pad * 2;
  const alto = c * filas + pad * 2;
  const radio = c * 0.3;
  ctx.save();

  ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
  ctx.shadowBlur = c * 0.35;
  ctx.shadowOffsetY = c * 0.08;
  const fondo = ctx.createLinearGradient(0, y, 0, y + alto);
  fondo.addColorStop(0, 'rgba(34, 29, 70, 0.6)');
  fondo.addColorStop(1, 'rgba(12, 12, 32, 0.68)');
  ctx.fillStyle = fondo;
  ctx.beginPath();
  ctx.roundRect(x, y, ancho, alto, radio);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  const brillo = ctx.createLinearGradient(0, y, 0, y + alto * 0.45);
  brillo.addColorStop(0, 'rgba(255, 240, 210, 0.09)');
  brillo.addColorStop(1, 'rgba(255, 240, 210, 0)');
  ctx.fillStyle = brillo;
  ctx.fill();

  dibujarLosas(ctx, geo, columnas, filas);

  const filo = ctx.createLinearGradient(x, y, x + ancho, y + alto);
  filo.addColorStop(0, '#f7dea0');
  filo.addColorStop(0.5, '#b8863e');
  filo.addColorStop(1, '#f7dea0');
  ctx.strokeStyle = filo;
  ctx.lineWidth = Math.max(2, c * 0.035);
  ctx.beginPath();
  ctx.roundRect(x, y, ancho, alto, radio);
  ctx.stroke();
  const hueco = Math.max(4, c * 0.07);
  ctx.strokeStyle = 'rgba(232, 194, 122, 0.32)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + hueco, y + hueco, ancho - hueco * 2, alto - hueco * 2, Math.max(2, radio - hueco));
  ctx.stroke();

  const esquina = radio * 0.293;
  for (const [ex, ey] of [
    [x + esquina, y + esquina],
    [x + ancho - esquina, y + esquina],
    [x + esquina, y + alto - esquina],
    [x + ancho - esquina, y + alto - esquina],
  ]) {
    dibujarGema(ctx, ex, ey, c * 0.07);
  }
  ctx.restore();
}

function dibujarLosas(ctx: CanvasRenderingContext2D, geo: Geometria, columnas: number, filas: number): void {
  const c = geo.celda;
  const margen = c * 0.05;
  ctx.lineWidth = 1;
  for (let fila = 0; fila < filas; fila += 1) {
    for (let columna = 0; columna < columnas; columna += 1) {
      ctx.fillStyle = (fila + columna) % 2 === 0 ? 'rgba(255, 246, 225, 0.05)' : 'rgba(255, 246, 225, 0.028)';
      ctx.strokeStyle = 'rgba(232, 194, 122, 0.12)';
      ctx.beginPath();
      ctx.roundRect(geo.origenX + columna * c + margen, geo.origenY + fila * c + margen, c - margen * 2, c - margen * 2, c * 0.14);
      ctx.fill();
      ctx.stroke();
    }
  }
}

function dibujarGema(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = 'rgba(255, 210, 120, 0.9)';
  ctx.shadowBlur = r * 2.5;
  ctx.fillStyle = '#ffe7a8';
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.7, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
