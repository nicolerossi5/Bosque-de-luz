import type { Direccion, EstadoTablero, Nivel } from '../contrato';
import { sonarTablero } from '../audio';
import { emitir } from '../eventos';
import { aperturaDeFlor, limpiarBrotes, sincronizarBrotes } from './brotes';
import { pintarHud } from './hud';
import { enlazarInput } from './input';
import { anguloEspejo } from './piezas';
import {
  cambiarCristal,
  crearPartida,
  cristalActivo,
  deshacerJugadora,
  estadoDe,
  inclinarJugadora,
  moverJugadora,
  reiniciarPartida,
  tocadaPorLuz,
  type Partida,
  type ResultadoAccion,
} from './partida';
import { anguloDe, duracionPaso, pose, type GiroVisual, type Viaje } from './presencia';
import { pintarVista } from './vista';

let partida: Partida | null = null;
let segundos = 0;
let inicioMs = 0;
let corriendo = false;
let frame = 0;
let animando = false;
let listo = false;
let alReiniciarExtra: (() => void) | null = null;
let viaje: Viaje | null = null;
let giro: GiroVisual | null = null;
let temblorInicio = 0;

function lienzo(): HTMLCanvasElement {
  const canvas = document.getElementById('tablero');
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error('Falta el canvas #tablero');
  return canvas;
}

function juegoVisible(): boolean {
  const juego = document.getElementById('juego');
  return Boolean(juego && !juego.hidden && !juego.inert);
}

export function obtenerEstadoTablero(): EstadoTablero | null {
  return partida ? estadoDe(partida, segundos) : null;
}

function publicar(): void {
  const estado = obtenerEstadoTablero();
  if (estado) emitir('tablero-cambio', estado);
}

function anunciar(gano: boolean): void {
  if (!gano || !partida) return;
  segundos = Math.max(0, Math.floor((performance.now() - inicioMs) / 1000));
  corriendo = false;
  emitir('nivel-completado', { nivelId: partida.nivel.id, movimientos: partida.movimientos, segundos, acciones: [...partida.acciones] });
}

function ocupada(ahora: number): boolean {
  if (viaje && ahora - viaje.inicio < duracionPaso) return true;
  return Boolean(giro && ahora - giro.inicio < duracionPaso);
}

function trasAccion(resultado: ResultadoAccion, ahora: number): void {
  if (!partida || resultado === 'vacio' || resultado === 'bloqueado') return;
  sincronizarBrotes(partida.despiertas, ahora);
  pintarHud(partida.nivel.nombre, partida.movimientos, segundos);
  publicar();
  anunciar(resultado === 'ganado');
}

function sonarCambioDeLuz(actual: Partida, previa: EstadoTablero, seInclino = false): void {
  const tocaba = (x: number, y: number) => previa.caminoRayo.some((punto) => punto.x === x && punto.y === y);
  if (actual.despiertas.some((flor) => !previa.floresDespiertas.some((otra) => otra.x === flor.x && otra.y === flor.y))) {
    sonarTablero('capullo_abrir');
    return;
  }
  const enciendeCristal = actual.jugadoras.some(({ x, y }, indice) => {
    const cristal = previa.jugadoras[indice];
    return cristal && !tocaba(cristal.x, cristal.y) && tocadaPorLuz(actual, x, y);
  });
  const enciendeEspejo = actual.nivel.piezas.some(({ tipo, x, y }) =>
    tipo === 'espejo' && !tocaba(x, y) && tocadaPorLuz(actual, x, y),
  );
  if (enciendeEspejo) {
    sonarTablero('espejo_activar');
    return;
  }
  const cristalPrevio = previa.jugadoras[previa.activa];
  const cristalActual = cristalActivo(actual);
  const estabaIluminado = cristalPrevio && tocaba(cristalPrevio.x, cristalPrevio.y);
  if (estabaIluminado && !tocadaPorLuz(actual, cristalActual.x, cristalActual.y)) {
    sonarTablero('haz_luz_desconexion');
    return;
  }
  const extiendeHaz = actual.resultado.camino.some(({ x, y }) => !tocaba(x, y));
  if (enciendeCristal || (!estabaIluminado && extiendeHaz)) sonarTablero('haz_luz_conectar');
  else if (seInclino) sonarTablero('espejo_girar');
}

function mover(dir: Direccion): void {
  if (!partida || !juegoVisible() || partida.completada) return;
  const ahora = performance.now();
  if (ocupada(ahora)) return;
  const desdeX = cristalActivo(partida).x;
  const desdeY = cristalActivo(partida).y;
  const previa = estadoDe(partida, segundos);
  const resultado = moverJugadora(partida, dir);
  if (resultado === 'bloqueado') {
    temblorInicio = ahora;
    sonarTablero('accion_incorrecta');
    return;
  }
  const llegada = cristalActivo(partida);
  viaje = { x0: desdeX, y0: desdeY, x1: llegada.x, y1: llegada.y, inicio: ahora };
  sonarCambioDeLuz(partida, previa);
  trasAccion(resultado, ahora);
}

function inclinar(): void {
  if (!partida || !juegoVisible() || partida.completada) return;
  const ahora = performance.now();
  if (ocupada(ahora)) return;
  const desde = anguloDe(giro, cristalActivo(partida).orientacion, ahora).angulo;
  const previa = estadoDe(partida, segundos);
  const resultado = inclinarJugadora(partida);
  sonarCambioDeLuz(partida, previa, true);
  giro = { desde, hasta: anguloEspejo(cristalActivo(partida).orientacion), inicio: ahora };
  trasAccion(resultado, ahora);
}

function deshacer(): void {
  if (!partida || !juegoVisible()) return;
  const ahora = performance.now();
  const antes = partida.activa;
  const visual = pose(viaje, cristalActivo(partida).x, cristalActivo(partida).y, ahora);
  const anguloPrevio = anguloDe(giro, cristalActivo(partida).orientacion, ahora).angulo;
  const resultado = deshacerJugadora(partida);
  if (resultado === 'vacio') return;
  alReiniciarExtra?.();
  const actual = cristalActivo(partida);
  if (partida.activa === antes) {
    viaje = { x0: visual.x, y0: visual.y, x1: actual.x, y1: actual.y, inicio: ahora };
    giro = { desde: anguloPrevio, hasta: anguloEspejo(actual.orientacion), inicio: ahora };
  } else {
    viaje = null;
    giro = null;
  }
  temblorInicio = 0;
  if (!partida.completada) corriendo = true;
  trasAccion(resultado, ahora);
}

function cambiar(): void {
  if (!partida || !juegoVisible() || partida.completada || partida.jugadoras.length < 2) return;
  const ahora = performance.now();
  const resultado = cambiarCristal(partida);
  sonarTablero('cristal_seleccionar');
  viaje = null;
  giro = null;
  temblorInicio = 0;
  trasAccion(resultado, ahora);
}

function reiniciar(): void {
  if (!partida || !juegoVisible()) return;
  alReiniciarExtra?.();
  reiniciarPartida(partida);
  viaje = null;
  giro = null;
  temblorInicio = 0;
  limpiarBrotes();
  sincronizarBrotes(partida.despiertas, performance.now());
  segundos = 0;
  inicioMs = performance.now();
  corriendo = true;
  pintarHud(partida.nivel.nombre, partida.movimientos, segundos);
  publicar();
  anunciar(partida.completada);
}

function cuadro(ahora: number): void {
  if (!animando || !partida) return;
  frame = requestAnimationFrame(cuadro);
  if (corriendo) {
    const transcurridos = Math.max(0, Math.floor((ahora - inicioMs) / 1000));
    if (transcurridos !== segundos) {
      segundos = transcurridos;
      pintarHud(partida.nivel.nombre, partida.movimientos, segundos);
    }
  }
  const vista = pintarVista(lienzo(), partida, ahora, { viaje, giro, temblorInicio }, (x, y) => aperturaDeFlor(x, y, ahora));
  viaje = vista.viaje;
  giro = vista.giro;
  temblorInicio = vista.temblorInicio;
}

function asegurarBucle(): void {
  if (animando) return;
  animando = true;
  frame = requestAnimationFrame(cuadro);
}

export function iniciarTablero(nuevo: Nivel): void {
  partida = crearPartida(nuevo);
  segundos = 0;
  inicioMs = performance.now();
  corriendo = true;
  viaje = null;
  giro = null;
  temblorInicio = 0;
  limpiarBrotes();
  sincronizarBrotes(partida.despiertas, inicioMs);
  pintarHud(nuevo.nombre, 0, 0);
  // "Cambiar" solo aparece en los claros con dos cristales.
  const botonCambiar = document.getElementById('btn-cambiar');
  if (botonCambiar) botonCambiar.hidden = nuevo.jugadoras.length < 2;
  publicar();
  asegurarBucle();
  anunciar(partida.completada);
}

export function alReiniciar(fn: () => void): void {
  alReiniciarExtra = fn;
}

export function prepararJuego(): void {
  if (listo) return;
  listo = true;
  enlazarInput(lienzo(), { mover, inclinar, cambiar, deshacer, reiniciar, activo: juegoVisible });
  document.getElementById('btn-cambiar')?.addEventListener('pointerdown', (evento) => {
    evento.preventDefault();
    cambiar();
  });
  document.getElementById('btn-reiniciar')?.addEventListener('click', reiniciar);
}

export function mostrarTablero(): void {
  const juego = document.getElementById('juego');
  if (juego) juego.hidden = false;
}

export function ocultarTablero(): void {
  const juego = document.getElementById('juego');
  if (juego) {
    juego.hidden = true;
    juego.inert = false;
    juego.classList.remove('sale-claro');
  }
  corriendo = false;
  animando = false;
  cancelAnimationFrame(frame);
}

export function soltarTablero(): void {
  ocultarTablero();
  partida = null;
}

/** El claro que se está jugando y aún no se completa (para poder volver a él desde el mapa). */
export function claroEnCurso(): Nivel | null {
  return partida && !partida.completada ? partida.nivel : null;
}

/** Congela la partida y deja que el tablero se desvanezca antes de ocultarlo. */
export async function pausarTablero(): Promise<void> {
  const juego = document.getElementById('juego');
  if (!juego || juego.hidden || juego.inert) return;
  if (partida && corriendo) segundos = Math.max(0, Math.floor((performance.now() - inicioMs) / 1000));
  corriendo = false;
  juego.inert = true;
  juego.classList.add('sale-claro');
  await Promise.allSettled(juego.getAnimations().map((salida) => salida.finished));
  if (juego.classList.contains('sale-claro')) ocultarTablero();
}

/** Vuelve a la partida pausada justo donde quedó; el reloj sigue desde donde se detuvo. */
export function reanudarTablero(): boolean {
  if (!partida || partida.completada) return false;
  mostrarTablero();
  inicioMs = performance.now() - segundos * 1000;
  corriendo = true;
  viaje = null;
  giro = null;
  pintarHud(partida.nivel.nombre, partida.movimientos, segundos);
  publicar();
  asegurarBucle();
  return true;
}
