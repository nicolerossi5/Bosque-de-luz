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
  const radio = celda * (tocada ? 0.5 : 0.32);
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, radio);
  halo.addColorStop(0, `rgba(255, 244, 214, ${tocada ? 0.92 : 0.4})`);
  halo.addColorStop(0.5, `rgba(255, 210, 140, ${tocada ? 0.34 : 0.1})`);
  halo.addColorStop(1, 'rgba(255, 200, 120, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, radio, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.rotate(angulo);
  ctx.shadowColor = tocada ? 'rgba(255, 228, 170, 0.95)' : 'rgba(198, 228, 255, 0.65)';
  ctx.shadowBlur = tocada ? 18 : 8;
  ctx.globalAlpha = conCara ? 1 : 0.78;
  cristal(ctx, celda * (conCara ? 0.17 : 0.15), celda * 0.5, ahora);
  ctx.restore();
  if (!conCara) {
    ctx.restore();
    return;
  }
  const parpadeo = Math.sin(ahora / 900) > 0.93 ? 0.3 : 1;
  ctx.fillStyle = '#3a2e24';
  ctx.beginPath();
  ctx.ellipse(-celda * 0.045, -celda * 0.015, celda * 0.02, celda * 0.026 * parpadeo, 0, 0, Math.PI * 2);
  ctx.ellipse(celda * 0.045, -celda * 0.015, celda * 0.02, celda * 0.026 * parpadeo, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2e24';
  ctx.lineWidth = Math.max(1, celda * 0.016);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, celda * 0.028, celda * 0.034, 0.3, Math.PI - 0.3);
  ctx.stroke();
  ctx.restore();
}
