interface Punto {
  x: number;
  y: number;
}

function trazo(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function dibujarRoca(ctx: CanvasRenderingContext2D, punto: Punto, celda: number): void {
  ctx.save();
  ctx.translate(punto.x, punto.y);
  ctx.fillStyle = '#16121c';
  ctx.beginPath();
  ctx.ellipse(0, celda * 0.04, celda * 0.26, celda * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c2636';
  ctx.beginPath();
  ctx.ellipse(-celda * 0.05, -celda * 0.02, celda * 0.15, celda * 0.11, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.ellipse(-celda * 0.08, -celda * 0.06, celda * 0.045, celda * 0.028, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function dibujarFlor(
  ctx: CanvasRenderingContext2D,
  punto: Punto,
  celda: number,
  iluminada: boolean,
  apertura: number,
  ahora: number,
): void {
  ctx.save();
  ctx.translate(punto.x, punto.y);
  if (iluminada) {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, celda * 0.36);
    glow.addColorStop(0, `rgba(255, 186, 96, ${0.28 + apertura * 0.5})`);
    glow.addColorStop(1, 'rgba(255, 186, 96, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, celda * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }
  const escala = 0.82 + apertura * 0.38;
  ctx.scale(escala, escala);
  ctx.rotate(apertura * Math.sin(ahora / 480) * 0.12);
  for (let i = 0; i < 5; i += 1) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.fillStyle = apertura > 0.04 ? `hsl(${332 + i * 8} 78% ${58 + apertura * 8}%)` : '#b7b4bc';
    ctx.beginPath();
    ctx.ellipse(0, -celda * 0.16, celda * 0.07, celda * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.fillStyle = apertura > 0.04 ? '#ffe7a8' : '#8a8790';
  ctx.arc(0, 0, celda * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function dibujarEspejo(
  ctx: CanvasRenderingContext2D,
  punto: Punto,
  celda: number,
  angulo: number,
  fijo: boolean,
): void {
  const largo = celda * 0.7;
  const grosor = celda * 0.13;
  ctx.save();
  ctx.translate(punto.x, punto.y);
  ctx.rotate(angulo);
  ctx.fillStyle = 'rgba(5, 8, 16, 0.82)';
  trazo(ctx, -grosor * 0.95, -largo * 0.54, grosor * 1.9, largo * 1.08, grosor);
  ctx.fill();
  const cristal = ctx.createLinearGradient(0, -largo / 2, 0, largo / 2);
  cristal.addColorStop(0, 'rgba(214, 236, 255, 0.55)');
  cristal.addColorStop(0.5, 'rgba(255, 255, 255, 0.98)');
  cristal.addColorStop(1, 'rgba(186, 214, 255, 0.7)');
  ctx.shadowColor = fijo ? 'rgba(180, 190, 210, 0.45)' : 'rgba(210, 235, 255, 0.95)';
  ctx.shadowBlur = fijo ? 6 : 18;
  ctx.globalAlpha = fijo ? 0.8 : 1;
  ctx.fillStyle = cristal;
  trazo(ctx, -grosor / 2, -largo / 2, grosor, largo, grosor);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  trazo(ctx, -grosor * 0.16, -largo * 0.22, grosor * 0.28, largo * 0.32, grosor);
  ctx.fill();
  if (fijo) {
    ctx.fillStyle = 'rgba(214, 222, 234, 0.95)';
    ctx.fillRect(-grosor, -largo / 2 - 2, grosor * 2, 3);
    ctx.fillRect(-grosor, largo / 2 - 1, grosor * 2, 3);
  }
  ctx.restore();
}

export function dibujarFuente(ctx: CanvasRenderingContext2D, cx: number, cy: number, celda: number, ahora: number): void {
  const radio = celda * 0.2 * (0.92 + 0.08 * Math.sin(ahora / 380));
  const glow = ctx.createRadialGradient(cx, cy, radio * 0.15, cx, cy, radio * 2.5);
  glow.addColorStop(0, 'rgba(255, 250, 236, 0.98)');
  glow.addColorStop(0.42, 'rgba(255, 206, 120, 0.5)');
  glow.addColorStop(1, 'rgba(255, 180, 70, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, radio * 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4efe4';
  ctx.beginPath();
  ctx.arc(cx, cy, radio, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 220, 160, 0.9)';
  ctx.beginPath();
  ctx.arc(cx - radio * 0.28, cy - radio * 0.3, radio * 0.26, 0, Math.PI * 2);
  ctx.fill();
}
