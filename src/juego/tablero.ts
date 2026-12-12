import type { EstadoTablero, Nivel, Pieza } from '../contrato';
import { emitir } from '../eventos';
import { dibujar } from './dibujo';
import { ajustarTamano, celdaEn, medir, prepararLienzo } from './geometria';
import { anguloVisual, duracionFlor, limpiarGiros, prepararGiro } from './giros';
import { pintarHud } from './hud';
import { enlazarInput } from './input';
import { copiarPiezas, esEspejoGiratorio, piezaEn } from './piezas';
import { trazarRayo, type ResultadoRayo } from './rayo';

let nivel: Nivel | null = null;
let piezas: Pieza[] = [];
let resultado: ResultadoRayo | null = null;
let movimientos = 0;
let segundos = 0;
let inicioMs = 0;
let corriendo = false;
let completado = false;
let frame = 0;
let animando = false;
let listo = false;
let alReiniciarExtra: (() => void) | null = null;
const brotes = new Map<string, number>();

function lienzo(): HTMLCanvasElement {
  const canvas = document.getElementById('tablero');
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error('Falta el canvas #tablero');
  return canvas;
}

export function obtenerEstadoTablero(): EstadoTablero | null {
  if (!nivel || !resultado) return null;
  return {
    nivelId: nivel.id,
    piezas: copiarPiezas(piezas),
    caminoRayo: resultado.camino.map((punto) => ({ x: punto.x, y: punto.y })),
    floresIluminadas: resultado.floresIluminadas.length,
    floresTotales: nivel.flores.length,
    movimientos,
    segundos,
  };
}

function publicar(): void {
  const estado = obtenerEstadoTablero();
  if (estado) emitir('tablero-cambio', estado);
}

function recalcular(): boolean {
  if (!nivel) return false;
  resultado = trazarRayo(nivel, piezas);
  const todas = nivel.flores.length > 0 && resultado.floresIluminadas.length === nivel.flores.length;
  if (!todas || completado) return false;
  completado = true;
  corriendo = false;
  segundos = Math.max(0, Math.floor((performance.now() - inicioMs) / 1000));
  return true;
}

function aperturaDeFlor(x: number, y: number, ahora: number): number {
  const clave = `${x},${y}`;
  const iluminada = resultado?.floresIluminadas.some((flor) => flor.x === x && flor.y === y) ?? false;
  if (!iluminada) {
    brotes.delete(clave);
    return 0;
  }
  const inicio = brotes.get(clave);
  if (inicio === undefined) {
    brotes.set(clave, ahora);
    return 0;
  }
  return Math.min(1, (ahora - inicio) / duracionFlor);
}

function anunciar(gano: boolean): void {
  if (gano && nivel) emitir('nivel-completado', { nivelId: nivel.id, movimientos, segundos });
}

function cuadro(ahora: number): void {
  if (!animando) return;
  frame = requestAnimationFrame(cuadro);
  if (!nivel || !resultado) return;
  if (corriendo) {
    const transcurridos = Math.max(0, Math.floor((ahora - inicioMs) / 1000));
    if (transcurridos !== segundos) {
      segundos = transcurridos;
      if (nivel) pintarHud(nivel.nombre, movimientos, segundos);
    }
  }
  const canvas = lienzo();
  ajustarTamano(canvas, nivel.ancho, nivel.alto);
  if (canvas.clientWidth < 2 || canvas.clientHeight < 2) return;
  const geo = medir(canvas, nivel.ancho, nivel.alto);
  dibujar(prepararLienzo(canvas), {
    geo,
    nivel,
    piezas,
    resultado,
    ahora,
    aperturaDe: (x, y) => aperturaDeFlor(x, y, ahora),
    iluminadas: new Set(resultado.floresIluminadas.map((flor) => `${flor.x},${flor.y}`)),
    anguloDe: (espejo) => anguloVisual(espejo, ahora),
  });
}

function asegurarBucle(): void {
  if (animando) return;
  animando = true;
  frame = requestAnimationFrame(cuadro);
}

export function iniciarTablero(nuevo: Nivel): void {
  nivel = nuevo;
  piezas = copiarPiezas(nuevo.piezas);
  movimientos = 0;
  segundos = 0;
  inicioMs = performance.now();
  corriendo = true;
  completado = false;
  brotes.clear();
  limpiarGiros();
  const gano = recalcular();
  pintarHud(nuevo.nombre, movimientos, segundos);
  publicar();
  asegurarBucle();
  anunciar(gano);
}

function girar(x: number, y: number): void {
  if (!nivel || completado) return;
  const pieza = piezaEn(piezas, x, y);
  if (!pieza || !esEspejoGiratorio(pieza)) return;
  const ahora = performance.now();
  pieza.orientacion = prepararGiro(pieza, ahora);
  movimientos += 1;
  const gano = recalcular();
  if (nivel) pintarHud(nivel.nombre, movimientos, segundos);
  publicar();
  anunciar(gano);
}

export function alReiniciar(fn: () => void): void {
  alReiniciarExtra = fn;
}

export function prepararJuego(): void {
  if (listo) return;
  listo = true;
  const canvas = lienzo();
  enlazarInput(
    canvas,
    girar,
    (px, py) => (nivel ? celdaEn(medir(canvas, nivel.ancho, nivel.alto), px, py, nivel.ancho, nivel.alto) : null),
    (x, y) => {
      const pieza = piezaEn(piezas, x, y);
      return !completado && Boolean(pieza && esEspejoGiratorio(pieza));
    },
  );
  document.getElementById('btn-reiniciar')?.addEventListener('click', () => {
    if (!nivel) return;
    alReiniciarExtra?.();
    iniciarTablero(nivel);
  });
}

export function mostrarTablero(): void {
  const juego = document.getElementById('juego');
  if (juego) juego.hidden = false;
}

export function ocultarTablero(): void {
  const juego = document.getElementById('juego');
  if (juego) juego.hidden = true;
  corriendo = false;
  animando = false;
  cancelAnimationFrame(frame);
}

export function soltarTablero(): void {
  ocultarTablero();
  nivel = null;
  resultado = null;
}
