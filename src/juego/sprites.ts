/**
 * Imágenes pintadas de las piezas. Vienen sobre un fondo liso; al cargarlas se vuelve
 * transparente todo el fondo conectado con el borde, conservando los halos suaves.
 */
export type NombreSprite =
  | 'roca'
  | 'arbusto'
  | 'agua'
  | 'hueco'
  | 'prisma'
  | 'cristal'
  | 'flor-dormida'
  | 'flor-abierta'
  | 'vitral'
  | 'fuente'
  | 'espejo'
  | 'agua-horizontal'
  | 'agua-vertical'
  | 'agua-grande';

const NOMBRES: NombreSprite[] = [
  'roca',
  'arbusto',
  'agua',
  'hueco',
  'prisma',
  'cristal',
  'flor-dormida',
  'flor-abierta',
  'vitral',
  'fuente',
  'espejo',
  'agua-horizontal',
  'agua-vertical',
  'agua-grande',
];
const LADO = 320;
/** Tamaño de todas las piezas pintadas respecto a la casilla. */
export const ESCALA_PIEZAS = 0.88;
const UMBRAL_FONDO = 22;
const UMBRAL_SOLIDO = 120;

const listos = new Map<NombreSprite, HTMLCanvasElement>();
let cargando = false;

interface Punto {
  x: number;
  y: number;
}

export function cargarSprites(): void {
  if (cargando) return;
  cargando = true;
  for (const nombre of NOMBRES) {
    const imagen = new Image();
    imagen.decoding = 'async';
    const lado = nombre.startsWith('agua-') ? LADO * 2 : LADO;
    imagen.onload = () => listos.set(nombre, recortarFondo(imagen, UMBRAL_SOLIDO, lado));
    imagen.onerror = () => console.warn(`No se pudo cargar la pieza ${nombre}; se dibuja a mano.`);
    imagen.src = `${import.meta.env.BASE_URL}arte/piezas/${nombre}.jpg`;
  }
}

export function lienzoDe(nombre: NombreSprite): HTMLCanvasElement | undefined {
  return listos.get(nombre);
}

/** Dibuja la pieza centrada en la casilla. Devuelve false si aún no está lista. */
export function dibujarSprite(
  ctx: CanvasRenderingContext2D,
  nombre: NombreSprite,
  punto: Punto,
  celda: number,
  escala = 1.1,
  subir = 0,
): boolean {
  const lienzo = listos.get(nombre);
  if (!lienzo) return false;
  const lado = celda * escala * ESCALA_PIEZAS;
  ctx.drawImage(lienzo, punto.x - lado / 2, punto.y - lado / 2 - subir * celda, lado, lado);
  return true;
}

/** Carga una imagen pintada y devuelve una URL con el fondo ya transparente. */
export function imagenSinFondo(ruta: string, solido = UMBRAL_SOLIDO): Promise<string> {
  return new Promise((resolver, rechazar) => {
    const imagen = new Image();
    imagen.onload = () => resolver(recortarFondo(imagen, solido).toDataURL('image/png'));
    imagen.onerror = () => rechazar(new Error(`No se pudo cargar ${ruta}`));
    imagen.src = `${import.meta.env.BASE_URL}${ruta}`;
  });
}

function recortarFondo(imagen: HTMLImageElement, solido = UMBRAL_SOLIDO, lado = LADO): HTMLCanvasElement {
  const lienzo = document.createElement('canvas');
  lienzo.width = lado;
  lienzo.height = lado;
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  if (!ctx) return lienzo;
  ctx.drawImage(imagen, 0, 0, lado, lado);
  const datos = ctx.getImageData(0, 0, lado, lado);
  const px = datos.data;
  const fondo = colorDeEsquinas(px, lado);
  const distancia = (i: number) =>
    Math.max(Math.abs(px[i] - fondo[0]), Math.abs(px[i + 1] - fondo[1]), Math.abs(px[i + 2] - fondo[2]));

  const visto = new Uint8Array(lado * lado);
  const pila: number[] = [];
  for (let k = 0; k < lado; k += 1) pila.push(k, (lado - 1) * lado + k, k * lado, k * lado + lado - 1);
  while (pila.length > 0) {
    const celda = pila.pop() as number;
    if (visto[celda]) continue;
    visto[celda] = 1;
    const i = celda * 4;
    const d = distancia(i);
    if (d >= solido) continue;
    const alfa = Math.max(0, (d - UMBRAL_FONDO) / (solido - UMBRAL_FONDO));
    for (let c = 0; c < 3; c += 1) {
      px[i + c] = alfa > 0 ? Math.min(255, Math.max(0, fondo[c] + (px[i + c] - fondo[c]) / alfa)) : 0;
    }
    px[i + 3] = Math.round(alfa * 255);
    const x = celda % lado;
    if (x > 0) pila.push(celda - 1);
    if (x < lado - 1) pila.push(celda + 1);
    if (celda >= lado) pila.push(celda - lado);
    if (celda < lado * (lado - 1)) pila.push(celda + lado);
  }
  ctx.putImageData(datos, 0, 0);
  return lienzo;
}

function colorDeEsquinas(px: Uint8ClampedArray, lado: number): [number, number, number] {
  const suma = [0, 0, 0];
  const esquinas = [0, lado - 4, lado * (lado - 4), lado * (lado - 4) + lado - 4];
  for (const base of esquinas) {
    for (let dy = 0; dy < 4; dy += 1) {
      for (let dx = 0; dx < 4; dx += 1) {
        const i = (base + dy * lado + dx) * 4;
        for (let c = 0; c < 3; c += 1) suma[c] += px[i + c];
      }
    }
  }
  return [suma[0] / 64, suma[1] / 64, suma[2] / 64];
}
