/**
 * El rayo como luz viva: un núcleo fino, dos hebras que se trenzan a su alrededor,
 * destellos que viajan por él y motas que flotan a los lados.
 */
export interface Tinta {
  halo: string;
  nucleo: string;
  sombra: string;
}

interface Punto {
  x: number;
  y: number;
}

interface Muestra extends Punto {
  nx: number;
  ny: number;
}

/** Recorre la polilínea y devuelve el punto (con su normal) a la distancia s del inicio. */
function muestreador(puntos: Punto[]): { largo: number; en: (s: number) => Muestra } {
  const acumulado = [0];
  for (let i = 1; i < puntos.length; i += 1) {
    acumulado.push(acumulado[i - 1] + Math.hypot(puntos[i].x - puntos[i - 1].x, puntos[i].y - puntos[i - 1].y));
  }
  const largo = acumulado[acumulado.length - 1];
  const en = (s: number): Muestra => {
    let i = 1;
    while (i < puntos.length - 1 && acumulado[i] < s) i += 1;
    const a = puntos[i - 1];
    const b = puntos[i];
    const tramo = Math.max(1e-6, acumulado[i] - acumulado[i - 1]);
    const t = Math.min(1, Math.max(0, (s - acumulado[i - 1]) / tramo));
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, nx: -(b.y - a.y) / tramo, ny: (b.x - a.x) / tramo };
  };
  return { largo, en };
}

function destello(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 2.2);
  ctx.quadraticCurveTo(x, y, x + r * 2.2, y);
  ctx.quadraticCurveTo(x, y, x, y + r * 2.2);
  ctx.quadraticCurveTo(x, y, x - r * 2.2, y);
  ctx.quadraticCurveTo(x, y, x, y - r * 2.2);
  ctx.fill();
}

export function trazarHaz(ctx: CanvasRenderingContext2D, puntos: Punto[], tinta: Tinta, c: number, ahora: number): void {
  if (puntos.length < 2) return;
  const { largo, en } = muestreador(puntos);
  if (largo < 1) return;
  const camino = new Path2D();
  camino.moveTo(puntos[0].x, puntos[0].y);
  for (let i = 1; i < puntos.length; i += 1) camino.lineTo(puntos[i].x, puntos[i].y);
  const pulso = 0.85 + 0.15 * Math.sin(ahora / 340);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'lighter';

  ctx.shadowColor = tinta.sombra;
  ctx.shadowBlur = c * 0.22;
  ctx.strokeStyle = `rgba(${tinta.halo}, ${0.2 * pulso})`;
  ctx.lineWidth = c * 0.1;
  ctx.stroke(camino);
  ctx.shadowBlur = c * 0.05;
  ctx.strokeStyle = `rgba(${tinta.nucleo}, 0.95)`;
  ctx.lineWidth = c * 0.026;
  ctx.stroke(camino);
  ctx.shadowBlur = 0;

  const paso = Math.max(3, c * 0.05);
  const amplitud = c * 0.05;
  for (const fase of [0, Math.PI]) {
    ctx.beginPath();
    for (let s = 0; s <= largo; s += paso) {
      const m = en(s);
      const suave = Math.min(1, s / (c * 0.35), (largo - s) / (c * 0.35));
      const desvio = amplitud * suave * Math.sin(s / (c * 0.16) - ahora / 160 + fase);
      const x = m.x + m.nx * desvio;
      const y = m.y + m.ny * desvio;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(${tinta.halo}, 0.55)`;
    ctx.lineWidth = Math.max(1, c * 0.012);
    ctx.stroke();
  }

  ctx.shadowColor = tinta.sombra;
  ctx.shadowBlur = c * 0.12;
  ctx.fillStyle = 'rgba(255, 255, 248, 0.95)';
  const separacion = c * 0.75;
  const viaje = (ahora * c * 0.0011) % separacion;
  for (let s = viaje, i = 0; s < largo; s += separacion, i += 1) {
    const m = en(s);
    const brillo = 0.5 + 0.5 * Math.sin(ahora / 140 + i * 1.7);
    destello(ctx, m.x, m.y, c * (0.012 + 0.014 * brillo));
  }

  ctx.shadowBlur = 0;
  const motas = Math.ceil(largo / (c * 0.4));
  for (let i = 0; i < motas; i += 1) {
    const ciclo = (ahora / 2200 + i * 0.37) % 1;
    const s = (i * c * 0.4 + ciclo * c * 0.3) % largo;
    const m = en(s);
    const lado = Math.sin(i * 12.9898) * c * 0.06 + (Math.sin(i * 78.233) > 0 ? 1 : -1) * ciclo * c * 0.08;
    ctx.fillStyle = `rgba(${tinta.nucleo}, ${0.7 * Math.sin(ciclo * Math.PI)})`;
    ctx.beginPath();
    ctx.arc(m.x + m.nx * lado, m.y + m.ny * lado, Math.max(0.8, c * 0.012), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
