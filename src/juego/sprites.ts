interface Punto {
  x: number;
  y: number;
}

function trazo(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function dibujarMusgo(ctx: CanvasRenderingContext2D, punto: Punto, celda: number): void {
  ctx.save();
  ctx.translate(punto.x, punto.y + celda * 0.04);
  const piedra = ctx.createRadialGradient(0, -celda * 0.02, celda * 0.04, 0, 0, celda * 0.34);
  piedra.addColorStop(0, 'rgba(92, 128, 86, 0.5)');
  piedra.addColorStop(0.72, 'rgba(42, 72, 48, 0.28)');
  piedra.addColorStop(1, 'rgba(24, 48, 32, 0)');
  ctx.fillStyle = piedra;
  ctx.beginPath();
  ctx.ellipse(0, 0, celda * 0.36, celda * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(186, 214, 160, 0.14)';
  ctx.beginPath();
  ctx.ellipse(-celda * 0.06, -celda * 0.03, celda * 0.12, celda * 0.035, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function dibujarRoca(ctx: CanvasRenderingContext2D, punto: Punto, celda: number): void {
  ctx.save();
  ctx.translate(punto.x, punto.y);
  ctx.fillStyle = '#1a1520';
  ctx.beginPath();
  ctx.ellipse(0, celda * 0.02, celda * 0.2, celda * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#322c3a';
  ctx.beginPath();
  ctx.ellipse(-celda * 0.04, -celda * 0.02, celda * 0.1, celda * 0.07, -0.4, 0, Math.PI * 2);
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
  const abierta = iluminada ? apertura : 0;
  ctx.save();
  ctx.translate(punto.x, punto.y);
  if (abierta > 0.02) {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, celda * 0.4);
    glow.addColorStop(0, `rgba(255, 186, 110, ${0.15 + abierta * 0.55})`);
    glow.addColorStop(1, 'rgba(255, 186, 110, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, celda * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.scale(0.48 + abierta * 0.62, 0.48 + abierta * 0.62);
  ctx.rotate(abierta * Math.sin(ahora / 480) * 0.1);
  for (let petalo = 0; petalo < 5; petalo += 1) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.fillStyle = abierta > 0.08 ? `hsl(${330 + petalo * 8} 76% ${58 + abierta * 10}%)` : '#8d8a92';
    ctx.beginPath();
    ctx.ellipse(0, -celda * (0.08 + abierta * 0.08), celda * 0.055, celda * (0.08 + abierta * 0.07), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.fillStyle = abierta > 0.08 ? '#ffe7a8' : '#6e6b73';
  ctx.arc(0, 0, celda * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function dibujarEspejo(
  ctx: CanvasRenderingContext2D,
  punto: Punto,
  celda: number,
  angulo: number,
  fijo: boolean,
  ahora: number,
): void {
  const largo = celda * 0.72;
  const grosor = celda * 0.11;
  ctx.save();
  ctx.translate(punto.x, punto.y);
  ctx.rotate(angulo);
  ctx.shadowColor = fijo ? 'rgba(186, 206, 224, 0.35)' : 'rgba(198, 228, 255, 0.9)';
  ctx.shadowBlur = fijo ? 8 : 18;
  ctx.globalAlpha = fijo ? 0.78 : 1;
  const cristal = ctx.createLinearGradient(-grosor, 0, grosor, 0);
  cristal.addColorStop(0, 'rgba(176, 206, 230, 0.35)');
  cristal.addColorStop(0.5, 'rgba(255, 255, 255, 0.96)');
  cristal.addColorStop(1, 'rgba(198, 226, 255, 0.45)');
  ctx.fillStyle = cristal;
  trazo(ctx, -grosor / 2, -largo / 2, grosor, largo, grosor);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.save();
  trazo(ctx, -grosor / 2, -largo / 2, grosor, largo, grosor);
  ctx.clip();
  const recorrido = (Math.sin(ahora / 680) + 1) / 2;
  const brillo = ctx.createLinearGradient(0, -largo * 0.2, 0, largo * 0.2);
  brillo.addColorStop(0, 'rgba(255, 255, 255, 0)');
  brillo.addColorStop(0.5, 'rgba(255, 255, 255, 0.9)');
  brillo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = brillo;
  ctx.fillRect(-grosor, -largo / 2 + recorrido * largo - largo * 0.18, grosor * 2, largo * 0.36);
  ctx.restore();
  if (fijo) {
    ctx.fillStyle = 'rgba(220, 228, 236, 0.8)';
    ctx.fillRect(-grosor * 0.8, -largo / 2 - 1.5, grosor * 1.6, 2);
    ctx.fillRect(-grosor * 0.8, largo / 2 - 0.5, grosor * 1.6, 2);
  }
  ctx.restore();
}

export function dibujarFuente(ctx: CanvasRenderingContext2D, cx: number, cy: number, celda: number, ahora: number): void {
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
