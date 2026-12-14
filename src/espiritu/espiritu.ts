// El Espíritu del Bosque dentro del juego: botón "Pedir pista", el zorrito y su burbuja.
// Las pistas vienen de la mini API (/api/pista), que resuelve el tablero y usa Amazon Bedrock.
import './espiritu.css';
import { obtenerEstadoTablero } from '../juego';
import { plantilla } from './plantilla';
import { URL_API as API } from '../config';
import { guardarNombre, nombreValido, nuevaJugadora, omitirNombre } from '../ranking/jugador';

const IMG = `${import.meta.env.BASE_URL}arte/espiritu.webp`;
const TOTAL_PISTAS = 3;
/** Cada cuánto aparece una palabra: ritmo de habla tranquilo (una pista de 14 palabras ≈ 1,4 s). */
const MS_POR_PALABRA = 100;
/** Si la Lambda o la IA no responden en este tiempo, el Espíritu avisa en vez de quedarse callado. */
const ESPERA_MAXIMA_MS = 12_000;

let raiz: HTMLElement;
let texto: HTMLElement;
let info: HTMLElement;
let botonOtra: HTMLButtonElement;
let nivelPista = 1;
let escribiendo: number | undefined;
let espera: number | undefined;
let pedido = 0; // para descartar respuestas viejas si se pide otra pista rápido
/** Mientras da la bienvenida: qué hacer al terminar (ir al mapa). */
let alTerminarBienvenida: (() => void) | null = null;

function elemento<T extends HTMLElement>(nombre: string): T {
  const el = raiz.querySelector<T>(`[data-esp="${nombre}"]`);
  if (!el) throw new Error(`Falta ${nombre} en el Espíritu`);
  return el;
}

function limpiar(): void {
  window.clearTimeout(espera);
  if (escribiendo !== undefined) cancelAnimationFrame(escribiendo);
  escribiendo = undefined;
  texto.textContent = '';
}

/**
 * Habla palabra por palabra, cada una aparece con un fundido suave.
 * Todas las palabras ocupan su lugar desde el inicio (invisibles), así la burbuja no crece a saltos.
 */
function escribir(frase: string, msPorPalabra = MS_POR_PALABRA): void {
  if (escribiendo !== undefined) cancelAnimationFrame(escribiendo);
  const palabras = frase.split(/(\s+)/).map((trozo) => {
    if (/^\s+$/.test(trozo)) return document.createTextNode(trozo);
    const palabra = document.createElement('span');
    palabra.className = 'palabra';
    palabra.textContent = trozo;
    return palabra;
  });
  texto.replaceChildren(...palabras);
  const visibles = palabras.filter((nodo): nodo is HTMLSpanElement => nodo instanceof HTMLSpanElement);
  const inicio = performance.now();
  let mostradas = 0;
  const paso = (ahora: number) => {
    const deberian = Math.min(visibles.length, Math.floor((ahora - inicio) / msPorPalabra) + 1);
    for (; mostradas < deberian; mostradas++) visibles[mostradas].classList.add('vista');
    escribiendo = mostradas < visibles.length ? requestAnimationFrame(paso) : undefined;
  };
  escribiendo = requestAnimationFrame(paso);
}

async function obtenerPista(nivel: number): Promise<string> {
  const estado = obtenerEstadoTablero();
  if (!estado) return 'Entra a un claro del bosque y te susurraré el camino.';
  // Tiempo máximo: sin esto, una conexión colgada dejaba la burbuja vacía para siempre.
  const control = new AbortController();
  const reloj = window.setTimeout(() => control.abort(), ESPERA_MAXIMA_MS);
  try {
    const respuesta = await fetch(`${API}/api/pista`, {
      signal: control.signal,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nivelId: estado.nivelId,
        estado: { jugadoras: estado.jugadoras, activa: estado.activa },
        nivelDePista: nivel,
      }),
    });
    const datos = (await respuesta.json()) as { texto?: string; error?: string };
    if (respuesta.ok && datos.texto) return datos.texto;
    return datos.error ?? 'El viento se llevó mis palabras… inténtalo de nuevo en un momento.';
  } catch {
    return 'El viento se llevó mis palabras… inténtalo de nuevo en un momento.';
  } finally {
    window.clearTimeout(reloj);
  }
}

/** Mientras llega la pista: tres lucecitas que laten, para que se note que el Espíritu está pensando. */
function pensar(): void {
  const puntos = document.createElement('span');
  puntos.className = 'pensando';
  puntos.setAttribute('role', 'status');
  puntos.setAttribute('aria-label', 'El Espíritu está pensando');
  for (let i = 0; i < 3; i++) puntos.append(document.createElement('i'));
  texto.replaceChildren(puntos);
}

async function hablar(): Promise<void> {
  limpiar();
  const yaVisible = raiz.classList.contains('hablando');
  raiz.classList.add('hablando');
  info.textContent = `Pista ${nivelPista} de ${TOTAL_PISTAS}`;
  botonOtra.hidden = nivelPista >= TOTAL_PISTAS;
  const mio = ++pedido;
  pensar();
  const inicio = performance.now();
  const frase = await obtenerPista(nivelPista);
  if (mio !== pedido || !raiz.classList.contains('hablando')) return;
  // Si la burbuja recién aparece, esperar a que termine de entrar antes de escribir.
  const faltan = Math.max(0, (yaVisible ? 120 : 450) - (performance.now() - inicio));
  espera = window.setTimeout(() => escribir(frase), faltan);
}

function callar(): void {
  pedido++;
  if (alTerminarBienvenida) { terminarBienvenida(); return; }
  limpiar();
  raiz.classList.remove('hablando');
}

/** Cuánto tarda en aparecer toda una frase palabra por palabra (más el último fundido). */
function duracionDe(frase: string, msPorPalabra = MS_POR_PALABRA): number {
  return frase.split(/\s+/).filter(Boolean).length * msPorPalabra + 320;
}

const esperar = (ms: number) => new Promise<void>((listo) => { espera = window.setTimeout(listo, ms); });

/** La bienvenida habla un poco más rápido que las pistas: es un saludo, no hay nada que pensar. */
const MS_BIENVENIDA = 65;

function terminarBienvenida(): void {
  const alListo = alTerminarBienvenida;
  alTerminarBienvenida = null;
  window.clearTimeout(espera);
  // Primero se van el zorrito, la burbuja (con su texto) y el velo, todos juntos y suaves.
  // "bienvenida" sigue puesta mientras tanto, así no asoman los botones de las pistas.
  raiz.classList.remove('hablando');
  // El mapa empieza a aparecer mientras el Espíritu se va.
  window.setTimeout(() => alListo?.(), 260);
  window.setTimeout(() => {
    if (alTerminarBienvenida) return; // empezó otra bienvenida
    raiz.classList.remove('bienvenida');
    elemento<HTMLFormElement>('saludo').hidden = true;
    elemento('saludo').classList.remove('oculto');
    limpiar();
  }, 700);
}

/** Habla, espera a que se lea y se despide. */
async function despedirseCon(frase: string): Promise<void> {
  // El campo se desvanece y se pliega suave (sin salto de la burbuja).
  elemento('saludo').classList.add('oculto');
  escribir(frase, MS_BIENVENIDA);
  await esperar(duracionDe(frase, MS_BIENVENIDA) + 900);
  if (alTerminarBienvenida) {
    pedido++;
    terminarBienvenida();
  }
}

/**
 * La primera vez que se juega: el Espíritu entra como cuando da una pista, saluda y pregunta el
 * nombre para el ranking, dentro de su misma burbuja (con el fondo oscurecido y desenfocado).
 */
export async function darBienvenida(alListo: () => void): Promise<void> {
  limpiar();
  alTerminarBienvenida = alListo;
  const formulario = elemento<HTMLFormElement>('saludo');
  const entrada = elemento<HTMLInputElement>('saludo-nombre');
  const aviso = elemento('saludo-aviso');
  formulario.hidden = true;
  formulario.classList.remove('oculto');
  entrada.value = '';
  aviso.textContent = '';
  raiz.classList.add('bienvenida', 'hablando');
  const saludo = '¡Hola! Soy el Espíritu del Bosque y te doy la bienvenida a Lumara. ¿Cómo te llamas?';
  await esperar(450); // que el zorrito y la burbuja terminen de entrar
  if (!alTerminarBienvenida) return;
  escribir(saludo, MS_BIENVENIDA);
  await esperar(duracionDe(saludo, MS_BIENVENIDA));
  if (!alTerminarBienvenida) return;
  formulario.hidden = false;
  entrada.focus();
}

// ---------- Para la película de presentación (src/presentacion) ----------

const pausa = (ms: number) => new Promise<void>((listo) => window.setTimeout(listo, ms));

/** El Espíritu entra (si no estaba), dice la frase palabra por palabra y espera a que se lea. */
export async function narrar(frase: string, lectura = 1600, msPorPalabra = 70): Promise<void> {
  const yaVisible = raiz.classList.contains('hablando');
  pedido++;
  limpiar();
  raiz.classList.add('narrando', 'hablando');
  if (!yaVisible) await pausa(480);
  escribir(frase, msPorPalabra);
  // Tiempo para leer con calma: unas cuatro palabras por segundo como mínimo.
  const palabras = frase.split(/\s+/).filter(Boolean).length;
  await pausa(duracionDe(frase, msPorPalabra) + Math.max(lectura, palabras * 190));
}

/** El Espíritu se despide al terminar de narrar. */
export async function dejarDeNarrar(): Promise<void> {
  raiz.classList.remove('hablando');
  await pausa(520);
  raiz.classList.remove('narrando');
  limpiar();
}

/** Pide una pista real a la API (como si la jugadora tocara al zorrito) y espera a que se lea. */
export async function pistaEnVivo(lectura = 3200): Promise<string> {
  raiz.classList.remove('narrando');
  nivelPista = 1;
  await hablar();
  const frase = await new Promise<string>((listo) => {
    const mirar = () => {
      const t = texto.textContent ?? '';
      if (t && !texto.querySelector('.pensando')) listo(t);
      else window.setTimeout(mirar, 120);
    };
    mirar();
  });
  await pausa(duracionDe(frase) + lectura);
  return frase;
}

function prepararBienvenida(): void {
  const formulario = elemento<HTMLFormElement>('saludo');
  const entrada = elemento<HTMLInputElement>('saludo-nombre');
  const aviso = elemento('saludo-aviso');
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const nombre = nombreValido(entrada.value);
    if (!nombre) {
      aviso.textContent = 'Usa de 2 a 16 letras o números.';
      entrada.focus();
      return;
    }
    nuevaJugadora();
    guardarNombre(nombre);
    void despedirseCon(`¡Qué bonito nombre, ${nombre}! El bosque te estaba esperando.`);
  });
  entrada.addEventListener('input', () => { aviso.textContent = ''; });
  elemento('saludo-omitir').addEventListener('click', () => {
    nuevaJugadora();
    omitirNombre();
    void despedirseCon('Está bien. Si quieres aparecer en el ranking, búscame allí cuando quieras.');
  });
}

export function iniciarEspiritu(): void {
  raiz = document.createElement('div');
  raiz.id = 'espiritu-bosque';
  raiz.innerHTML = plantilla(IMG);
  document.body.append(raiz);

  texto = elemento('texto');
  info = elemento('info');
  botonOtra = elemento<HTMLButtonElement>('otra');
  const llamar = elemento<HTMLButtonElement>('llamar');
  const gracias = elemento<HTMLButtonElement>('gracias');
  for (const b of [llamar, botonOtra, gracias]) b.type = 'button';

  llamar.addEventListener('click', () => { nivelPista = 1; void hablar(); });
  botonOtra.addEventListener('click', () => { nivelPista = Math.min(TOTAL_PISTAS, nivelPista + 1); void hablar(); });
  gracias.addEventListener('click', callar);
  prepararBienvenida();
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') callar(); });

  // El Espíritu solo aparece mientras se juega un nivel.
  const juego = document.getElementById('juego');
  const actualizar = () => {
    const jugando = Boolean(juego && !juego.hidden);
    raiz.classList.toggle('jugando', jugando);
    raiz.classList.toggle('sale-claro', jugando && Boolean(juego?.classList.contains('sale-claro')));
    if (!jugando && !alTerminarBienvenida) callar();
  };
  if (juego) new MutationObserver(actualizar).observe(juego, { attributeFilter: ['hidden', 'class'] });
  actualizar();
}
