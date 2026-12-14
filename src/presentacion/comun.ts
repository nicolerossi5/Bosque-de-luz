// Piezas comunes de la película de presentación: capa, subtítulos, títulos y tiempos.

export const pausa = (ms: number) => new Promise<void>((listo) => window.setTimeout(listo, ms));

let capa: HTMLElement;
let subtitulos: HTMLElement;

export function capaPresentacion(): HTMLElement {
  if (capa) return capa;
  capa = document.createElement('div');
  capa.id = 'presentacion';
  subtitulos = document.createElement('div');
  subtitulos.className = 'pres-subtitulo';
  subtitulos.setAttribute('aria-live', 'polite');
  capa.append(subtitulos);
  document.body.append(capa);
  return capa;
}

let ultimoTexto = '';

/** Espera lo necesario para leer el último subtítulo con calma (unas 3,5 palabras por segundo). */
export function leer(extra = 0): Promise<void> {
  const palabras = ultimoTexto.split(/\s+/).filter(Boolean).length;
  return pausa(Math.max(2600, palabras * 290) + extra);
}

/** Subtítulo abajo, con un pequeño título dorado encima. Cambia con un fundido. */
export async function subtitulo(texto: string, antetitulo = ''): Promise<void> {
  ultimoTexto = texto;
  subtitulos.classList.remove('visible');
  await pausa(subtitulos.textContent ? 320 : 0);
  subtitulos.replaceChildren();
  if (antetitulo) {
    const a = document.createElement('span');
    a.className = 'pres-antetitulo';
    a.textContent = antetitulo;
    subtitulos.append(a);
  }
  const t = document.createElement('span');
  t.className = 'pres-texto';
  t.textContent = texto;
  subtitulos.append(t);
  void subtitulos.offsetWidth;
  subtitulos.classList.add('visible');
}

export function quitarSubtitulo(): void {
  subtitulos.classList.remove('visible');
}

/** Texto que aparece letra por letra, con desenfoque y un brillo, como si se encendiera. */
export function letras(texto: string, clase: string, retrasoPorLetra = 55): HTMLElement {
  const el = document.createElement('div');
  el.className = clase;
  el.setAttribute('aria-label', texto);
  // Cada palabra va junta para que nunca se parta a la mitad al cambiar de renglón.
  let i = 0;
  texto.split(' ').forEach((palabra, n) => {
    if (n > 0) { el.append(' '); i++; }
    const caja = document.createElement('span');
    caja.className = 'pres-palabra';
    caja.setAttribute('aria-hidden', 'true');
    for (const letra of palabra) {
      const s = document.createElement('span');
      s.className = 'pres-letra';
      s.textContent = letra;
      s.style.animationDelay = `${i++ * retrasoPorLetra}ms`;
      caja.append(s);
    }
    el.append(caja);
  });
  return el;
}

/** Tarjeta de capítulo a pantalla completa: título grande y frase. */
export async function capitulo(titulo: string, frase = '', duracion = 3200, clase = ''): Promise<void> {
  const caja = document.createElement('section');
  caja.className = `pres-capitulo ${clase}`;
  caja.append(letras(titulo, 'pres-capitulo-titulo', 45));
  if (frase) {
    const p = document.createElement('p');
    p.className = 'pres-capitulo-frase';
    p.textContent = frase;
    p.style.animationDelay = `${titulo.length * 45 + 250}ms`;
    caja.append(p);
  }
  capaPresentacion().append(caja);
  await pausa(duracion);
  await apagarLetras(caja);
}

/**
 * Salida de un título dorado: la luz de cada letra se apaga en cascada con un último destello,
 * y al final se desvanece el fondo. Quita la caja al terminar.
 */
export async function apagarLetras(caja: HTMLElement, msPorLetra = 28): Promise<void> {
  const letrasDeCaja = [...caja.querySelectorAll<HTMLElement>('.pres-letra')];
  letrasDeCaja.forEach((l, i) => { l.style.animationDelay = `${i * msPorLetra}ms`; });
  caja.classList.add('pres-apagando');
  const total = letrasDeCaja.length * msPorLetra + 700;
  await pausa(Math.max(0, total - 350));
  caja.classList.add('sale');
  await pausa(500);
  caja.remove();
}
