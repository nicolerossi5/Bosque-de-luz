// El Espíritu del Bosque dentro del juego: botón "Pedir pista", el zorrito y su burbuja.
// Las pistas vienen de la mini API (/api/pista), que resuelve el tablero y usa Amazon Bedrock.
import './espiritu.css';
import { obtenerEstadoTablero } from '../juego';
import { plantilla } from './plantilla';

const IMG = `${import.meta.env.BASE_URL}arte/espiritu.webp`;
const TOTAL_PISTAS = 3;
/** Cada cuánto aparece una palabra: ritmo de habla tranquilo (una pista de 14 palabras ≈ 1,4 s). */
const MS_POR_PALABRA = 100;
/**
 * Dónde pedir las pistas. En local, Vite pasa /api al servidor del Espíritu (npm run api).
 * Publicado en Amplify, el juego llama directo a la Lambda del Espíritu (URL pública; su CORS
 * solo acepta pedidos desde https://lumara.amplify.app). No es una clave: no da acceso a nada más.
 */
const API = import.meta.env.PROD ? 'https://5qggzx6fjnedud2eqzc6aiib240ndbia.lambda-url.us-east-2.on.aws' : '';

let raiz: HTMLElement;
let texto: HTMLElement;
let info: HTMLElement;
let botonOtra: HTMLButtonElement;
let nivelPista = 1;
let escribiendo: number | undefined;
let espera: number | undefined;
let pedido = 0; // para descartar respuestas viejas si se pide otra pista rápido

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
function escribir(frase: string): void {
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
    const deberian = Math.min(visibles.length, Math.floor((ahora - inicio) / MS_POR_PALABRA) + 1);
    for (; mostradas < deberian; mostradas++) visibles[mostradas].classList.add('vista');
    escribiendo = mostradas < visibles.length ? requestAnimationFrame(paso) : undefined;
  };
  escribiendo = requestAnimationFrame(paso);
}

async function obtenerPista(nivel: number): Promise<string> {
  const estado = obtenerEstadoTablero();
  if (!estado) return 'Entra a un claro del bosque y te susurraré el camino.';
  try {
    const respuesta = await fetch(`${API}/api/pista`, {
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
  }
}

async function hablar(): Promise<void> {
  limpiar();
  const yaVisible = raiz.classList.contains('hablando');
  raiz.classList.add('hablando');
  info.textContent = `Pista ${nivelPista} de ${TOTAL_PISTAS}`;
  botonOtra.hidden = nivelPista >= TOTAL_PISTAS;
  const mio = ++pedido;
  const inicio = performance.now();
  const frase = await obtenerPista(nivelPista);
  if (mio !== pedido || !raiz.classList.contains('hablando')) return;
  // Si la burbuja recién aparece, esperar a que termine de entrar antes de escribir.
  const faltan = Math.max(0, (yaVisible ? 120 : 450) - (performance.now() - inicio));
  espera = window.setTimeout(() => escribir(frase), faltan);
}

function callar(): void {
  pedido++;
  limpiar();
  raiz.classList.remove('hablando');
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
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') callar(); });

  // El Espíritu solo aparece mientras se juega un nivel.
  const juego = document.getElementById('juego');
  const actualizar = () => {
    const jugando = Boolean(juego && !juego.hidden);
    raiz.classList.toggle('jugando', jugando);
    raiz.classList.toggle('sale-claro', jugando && Boolean(juego?.classList.contains('sale-claro')));
    if (!jugando) callar();
  };
  if (juego) new MutationObserver(actualizar).observe(juego, { attributeFilter: ['hidden', 'class'] });
  actualizar();
}
