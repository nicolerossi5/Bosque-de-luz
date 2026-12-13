import { lienzoDe } from './sprites';
import { pintarCentrado } from './tenido';

interface Punto {
  x: number;
  y: number;
}

function cristal(ctx: CanvasRenderingContext2D, grosor: number, largo: number, ahora: number): void {
  const vidrio = ctx.createLinearGradient(-grosor, 0, grosor, 0);
  vidrio.addColorStop(0, 'rgba(186, 216, 236, 0.5)');
  vidrio.addColorStop(0.5, 'rgba(255, 255, 255, 0.96)');
  vidrio.addColorStop(1, 'rgba(206, 228, 248, 0.5)');
  ctx.fillStyle = vidrio;
  ctx.beginPath();
  ctx.roundRect(-grosor / 2, -largo / 2, grosor, largo, grosor);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-grosor / 2, -largo / 2, grosor, largo, grosor);
  ctx.clip();
  const recorrido = (Math.sin(ahora / 680) + 1) / 2;
  const brillo = ctx.createLinearGradient(0, -largo * 0.2, 0, largo * 0.2);
  brillo.addColorStop(0, 'rgba(255, 255, 255, 0)');
  brillo.addColorStop(0.5, 'rgba(255, 255, 255, 0.9)');
  brillo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = brillo;
  ctx.fillRect(-grosor, -largo / 2 + recorrido * largo - largo * 0.18, grosor * 2, largo * 0.36);
  ctx.restore();
}

export function dibujarEspejoFijo(
  ctx: CanvasRenderingContext2D,
  punto: Punto,
  celda: number,
  angulo: number,
  ahora: number,
): void {
  const imagen = lienzoDe('espejo');
  if (imagen) {
    ctx.save();
    ctx.translate(punto.x, punto.y);
    ctx.rotate(angulo);
    pintarCentrado(ctx, imagen, celda * 1.2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.12 + 0.1 * Math.sin(ahora / 900 + punto.x);
    pintarCentrado(ctx, imagen, celda * 1.2);
    ctx.restore();
    return;
  }
  const largo = celda * 0.58;
  const grosor = celda * 0.15;
  ctx.save();
  ctx.translate(punto.x, punto.y);
  ctx.fillStyle = 'rgba(92, 130, 78, 0.55)';
  ctx.beginPath();
  ctx.ellipse(0, celda * 0.2, celda * 0.2, celda * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(angulo);
  ctx.fillStyle = '#6b4428';
  ctx.beginPath();
  ctx.roundRect(-grosor / 2 - 3.5, -largo / 2 - 4, grosor + 7, largo + 8, 7);
  ctx.fill();
  ctx.fillStyle = '#8d6240';
  ctx.beginPath();
  ctx.roundRect(-grosor / 2 - 1.5, -largo / 2 - 2, grosor + 3, largo + 4, 5);
  ctx.fill();
  ctx.fillStyle = '#6f9a62';
  ctx.beginPath();
  ctx.ellipse(0, -largo / 2 - 1, grosor * 0.7, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(grosor * 0.15, largo / 2, grosor * 0.5, 2.6, 0.5, 0, Math.PI * 2);
  ctx.fill();
  cristal(ctx, grosor * 0.72, largo * 0.82, ahora);
  ctx.restore();
}

export function dibujarJugadora(
  ctx: CanvasRenderingContext2D,
  punto: Punto,
  celda: number,
  angulo: number,
  tocada: boolean,
  ahora: number,
  temblor: number,
  conCara: boolean,
): void {
  ctx.save();
  ctx.translate(punto.x + temblor * celda, punto.y);
  const radio = celda * (tocada ? 0.52 : 0.36);
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, radio);
  halo.addColorStop(0, `rgba(255, 244, 214, ${tocada ? 0.7 : 0.28})`);
  halo.addColorStop(0.5, `rgba(255, 210, 140, ${tocada ? 0.26 : 0.08})`);
  halo.addColorStop(1, 'rgba(255, 200, 120, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, radio, 0, Math.PI * 2);
  ctx.fill();
  if (conCara) dibujarAnillo(ctx, celda, ahora);
  ctx.rotate(angulo);
  const imagen = lienzoDe('cristal');
  ctx.globalAlpha = conCara ? 1 : 0.8;
  if (imagen) {
    ctx.scale(1.5, 1);
    pintarCentrado(ctx, imagen, celda * 1.22);
    if (tocada) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.3 + 0.15 * Math.sin(ahora / 260);
      pintarCentrado(ctx, imagen, celda * 1.22);
    }
  } else {
    cristal(ctx, celda * 0.16, celda * 0.5, ahora);
  }
  ctx.restore();
}

/** Anillo dorado bajo el cristal que se mueve, con tres chispas que lo rodean. */
function dibujarAnillo(ctx: CanvasRenderingContext2D, celda: number, ahora: number): void {
  const rx = celda * 0.3;
  const ry = celda * 0.11;
  const abajo = celda * 0.3;
  ctx.save();
  ctx.strokeStyle = `rgba(255, 220, 140, ${0.55 + 0.25 * Math.sin(ahora / 420)})`;
  ctx.shadowColor = 'rgba(255, 200, 110, 0.9)';
  ctx.shadowBlur = celda * 0.12;
  ctx.lineWidth = Math.max(1.5, celda * 0.022);
  ctx.beginPath();
  ctx.ellipse(0, abajo, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff4d0';
  for (let i = 0; i < 3; i += 1) {
    const giro = ahora / 1100 + (i * Math.PI * 2) / 3;
    const tam = celda * (0.022 + 0.01 * Math.sin(ahora / 300 + i));
    estrella(ctx, Math.cos(giro) * rx, abajo + Math.sin(giro) * ry, tam);
  }
  ctx.restore();
}

function estrella(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 2);
  ctx.quadraticCurveTo(x, y, x + r * 2, y);
  ctx.quadraticCurveTo(x, y, x, y + r * 2);
  ctx.quadraticCurveTo(x, y, x - r * 2, y);
  ctx.quadraticCurveTo(x, y, x, y - r * 2);
  ctx.fill();
}
