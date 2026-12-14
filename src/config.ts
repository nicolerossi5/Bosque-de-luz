/** Cámbialo aquí: menús, pestaña del navegador y pantalla de inicio leen esta constante. */
export const TITULO_JUEGO = 'Lumara';

/**
 * Dónde está la API (pistas del Espíritu y ranking). En local, Vite pasa /api al servidor (npm run api).
 * Publicado, se llama directo a la Lambda: su URL es pública (no es una clave) y su CORS solo acepta
 * pedidos desde https://lumara.amplify.app.
 */
export const URL_API = import.meta.env.PROD ? 'https://5qggzx6fjnedud2eqzc6aiib240ndbia.lambda-url.us-east-2.on.aws' : '';

export const DURACION_PASO_MS = 120;
export const DURACION_FLOR_MS = 720;
/** Deja la flor abierta un momento antes de retirar el tablero. */
export const DEMORA_REPETICION_MS = DURACION_FLOR_MS + 200;
export const DEMORA_COMPLETADO_MS = Math.max(1050, DEMORA_REPETICION_MS);
/** Tiempo para ver cómo se ilumina el bosque antes de mostrar el mensaje del claro. */
export const CONTEMPLAR_BOSQUE_MS = 2400;
