export interface Geometria {
  celda: number;
  origenX: number;
  origenY: number;
}

/** Casillas de margen por lado, donde se dibuja el marco del tablero. */
const MARGEN = 0.3;

export function ajustarTamano(canvas: HTMLCanvasElement, columnas: number, filas: number): void {
  const padre = canvas.parentElement;
  if (!padre || columnas < 1 || filas < 1) return;
  const ancho = columnas + MARGEN * 2;
  const alto = filas + MARGEN * 2;
  const altoTope = window.innerHeight * 0.66;
  // Espacio que se deja libre a cada lado (los botones al costado del tablero, en pantallas anchas).
  const estilo = getComputedStyle(padre);
  const reserva = parseFloat(estilo.getPropertyValue('--reserva-lateral')) || 0;
  const altoDisponible = padre.clientHeight - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom);
  const escala = Math.min((padre.clientWidth - 2 * reserva) / ancho, altoDisponible / alto, altoTope / alto);
  if (escala <= 0) return;
  canvas.style.width = `${Math.floor(escala * ancho)}px`;
  canvas.style.height = `${Math.floor(escala * alto)}px`;
}

export function medir(canvas: HTMLCanvasElement, columnas: number, filas: number): Geometria {
  const ancho = canvas.clientWidth;
  const alto = canvas.clientHeight;
  const celda = Math.min(ancho / (columnas + MARGEN * 2), alto / (filas + MARGEN * 2));
  const tableroAncho = celda * columnas;
  const tableroAlto = celda * filas;
  return {
    celda,
    origenX: (ancho - tableroAncho) / 2,
    origenY: (alto - tableroAlto) / 2,
  };
}

export function celdaEn(
  geo: Geometria,
  px: number,
  py: number,
  columnas: number,
  filas: number,
): { x: number; y: number } | null {
  const x = Math.floor((px - geo.origenX) / geo.celda);
  const y = Math.floor((py - geo.origenY) / geo.celda);
  if (x < 0 || y < 0 || x >= columnas || y >= filas) return null;
  return { x, y };
}

export function prepararLienzo(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ancho = Math.max(1, canvas.clientWidth);
  const alto = Math.max(1, canvas.clientHeight);
  const densidad = Math.min(window.devicePixelRatio || 1, 2);
  const bufferAncho = Math.round(ancho * densidad);
  const bufferAlto = Math.round(alto * densidad);
  if (canvas.width !== bufferAncho || canvas.height !== bufferAlto) {
    canvas.width = bufferAncho;
    canvas.height = bufferAlto;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('El navegador no dio un contexto de canvas');
  ctx.setTransform(densidad, 0, 0, densidad, 0, 0);
  ctx.clearRect(0, 0, ancho, alto);
  return ctx;
}
