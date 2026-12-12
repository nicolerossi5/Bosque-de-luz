import type { ColorLuz } from '../contrato';
import { ESCALA_PIEZAS, lienzoDe, type NombreSprite } from './sprites';

/** Color con que se tiñen las partes blancas (pétalos, vidrio) de una pieza pintada. */
export const TONO: Record<ColorLuz, [number, number, number]> = {
  rosa: [255, 140, 186],
  azul: [118, 184, 255],
  dorado: [255, 202, 104],
};

const cache = new Map<string, HTMLCanvasElement>();

/**
 * Tiñe solo los píxeles claros y poco saturados (lo blanco de la pieza),
 * así el oro, las hojas y la piedra conservan su color.
 */
function tenir(origen: HTMLCanvasElement, tono: [number, number, number]): HTMLCanvasElement {
  const lienzo = document.createElement('canvas');
  lienzo.width = origen.width;
  lienzo.height = origen.height;
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  if (!ctx) return origen;
  ctx.drawImage(origen, 0, 0);
  const datos = ctx.getImageData(0, 0, lienzo.width, lienzo.height);
  const px = datos.data;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const mayor = Math.max(px[i], px[i + 1], px[i + 2]);
    const menor = Math.min(px[i], px[i + 1], px[i + 2]);
    const saturacion = mayor === 0 ? 0 : (mayor - menor) / mayor;
    const claridad = mayor / 255;
    const peso = Math.min(1, Math.max(0, (claridad - 0.55) / 0.25)) * Math.min(1, Math.max(0, 1 - saturacion * 3));
    for (let c = 0; c < 3; c += 1) px[i + c] = px[i + c] * (1 - peso + (peso * tono[c]) / 255);
  }
  ctx.putImageData(datos, 0, 0);
  return lienzo;
}

/** Pieza pintada, teñida si se pide un color. Undefined mientras la imagen no ha cargado. */
export function spriteTenido(nombre: NombreSprite, color?: ColorLuz): HTMLCanvasElement | undefined {
  const base = lienzoDe(nombre);
  if (!base || !color) return base;
  const clave = `${nombre}:${color}`;
  let tenido = cache.get(clave);
  if (!tenido) {
    tenido = tenir(base, TONO[color]);
    cache.set(clave, tenido);
  }
  return tenido;
}

/** Dibuja una imagen cuadrada centrada en el punto actual del contexto (ya trasladado). */
export function pintarCentrado(ctx: CanvasRenderingContext2D, imagen: HTMLCanvasElement, lado: number, subir = 0): void {
  const real = lado * ESCALA_PIEZAS;
  ctx.drawImage(imagen, -real / 2, -real / 2 - subir, real, real);
}
