/** Cámbialo aquí: menús, pestaña del navegador y pantalla de inicio leen esta constante. */
export const TITULO_JUEGO = 'Bosque de Luz';

export const DURACION_PASO_MS = 120;
export const DURACION_FLOR_MS = 720;
/** Deja la flor abierta un momento antes de retirar el tablero. */
export const DEMORA_REPETICION_MS = DURACION_FLOR_MS + 200;
export const DEMORA_COMPLETADO_MS = Math.max(1050, DEMORA_REPETICION_MS);
/** Tiempo para ver cómo se ilumina el bosque antes de mostrar el mensaje del claro. */
export const CONTEMPLAR_BOSQUE_MS = 2400;
