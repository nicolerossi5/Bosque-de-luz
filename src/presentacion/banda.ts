// Banda sonora de la película: una sola pista (bosque_sendero_aventura, 3:20) cuyo volumen cambia con
// cada parte, siempre con transiciones suaves.

const base = import.meta.env.BASE_URL;
const pista = new Audio(`${base}audio/presentacion.mp3`);
pista.preload = 'auto';
pista.volume = 0;

let animacion = 0;

/** Lleva el volumen de la música a `destino` (0 a 1) en `ms` milisegundos, con una curva suave. */
export function volumenBanda(destino: number, ms = 1800): Promise<void> {
  cancelAnimationFrame(animacion);
  const desde = pista.volume;
  const inicio = performance.now();
  return new Promise((listo) => {
    const paso = (ahora: number) => {
      const t = Math.min(1, (ahora - inicio) / ms);
      const suave = t * t * (3 - 2 * t);
      pista.volume = Math.min(1, Math.max(0, desde + (destino - desde) * suave));
      if (t < 1) animacion = requestAnimationFrame(paso);
      else listo();
    };
    animacion = requestAnimationFrame(paso);
  });
}

/**
 * Refuerzo de volumen: el navegador no deja pasar de 1 (el volumen del archivo), así que la
 * música pasa por una ganancia y un limitador que evita que sature en las partes fuertes.
 */
let reforzada = false;
function reforzar(): void {
  if (reforzada) return;
  reforzada = true;
  try {
    const ctx = new AudioContext();
    const ganancia = ctx.createGain();
    ganancia.gain.value = 1.9;
    const limitador = ctx.createDynamicsCompressor();
    limitador.threshold.value = -5;
    limitador.knee.value = 0;
    limitador.ratio.value = 20;
    limitador.attack.value = 0.001;
    limitador.release.value = 0.25;
    ctx.createMediaElementSource(pista).connect(ganancia).connect(limitador).connect(ctx.destination);
    void ctx.resume();
  } catch (error) {
    console.warn('No se pudo reforzar la música; suena como el archivo.', error);
  }
}

/** Empieza la música (tiene que ser después de un clic, por las reglas de los navegadores). */
export function empezarBanda(volumen: number): void {
  reforzar();
  pista.currentTime = 0;
  void pista.play().catch(console.warn);
  void volumenBanda(volumen, 2500);
}

/** Volumen de cada parte: la canción suena completa, como en el archivo, en toda la película. */
export const VOLUMEN = {
  intro: 1,
  narracion: 1,
  demo: 1,
  tecnico: 1,
  ranking: 1,
  cierre: 1,
} as const;
