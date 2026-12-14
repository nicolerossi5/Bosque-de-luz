import '@fontsource/eagle-lake/latin-400.css';
import './estilos.css';
import { ajustarMusica, iniciarAudio, sonarTablero } from './audio';
import { CONTEMPLAR_BOSQUE_MS, DEMORA_COMPLETADO_MS, DEMORA_REPETICION_MS, TITULO_JUEGO } from './config';
import type { Nivel } from './contrato';
import { escuchar } from './eventos';
import {
  alReiniciar,
  claroEnCurso,
  iniciarTablero,
  mostrarTablero,
  pausarTablero,
  prepararJuego,
  reanudarTablero,
  soltarTablero,
} from './juego';
import { cargarProgreso, estrellasDe, guardarProgreso, type Progreso } from './juego/progreso';
import { cargarSprites } from './juego/sprites';
import { niveles } from './niveles';
import { iniciarBosque, setLuzDelBosque } from './mundo/bosque';
import { darBienvenida, iniciarEspiritu } from './espiritu/espiritu';
import { despedir } from './pantallas/comun';
import { mostrarNivelCompletado } from './pantallas/completado';
import { mostrarAyuda } from './pantallas/ayuda';
import { mostrarFinal } from './pantallas/final';
import { mostrarInicio } from './pantallas/inicio';
import { mostrarMapa } from './pantallas/mapa';
import { enviarResultado } from './ranking/api';
import { debePreguntarNombre } from './ranking/jugador';
import { mostrarRanking } from './ranking/pantalla';

document.title = TITULO_JUEGO;

const bosque = document.getElementById('bosque');
if (!bosque) throw new Error('Falta #bosque');
iniciarBosque(bosque);

const progreso: Progreso = cargarProgreso();
let vista = 0;
const menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const demora = menosMovimiento ? 280 : DEMORA_COMPLETADO_MS;
const demoraRepeticion = menosMovimiento ? 0 : DEMORA_REPETICION_MS;
const contemplar = menosMovimiento ? 300 : CONTEMPLAR_BOSQUE_MS;
const esperaSonidoLuz = Math.min(550, contemplar / 2);
// La restauración dura 3.5 s. Deja un margen antes de anunciar el siguiente claro.
const esperaDesbloqueo = Math.max(1500, esperaSonidoLuz + 3800 - contemplar);

function actualizarLuz(): void {
  const fraccion = progreso.completados.length / niveles.length;
  setLuzDelBosque(fraccion);
  ajustarMusica(fraccion);
}

function anotarVictoria(nivelId: string, estrellas: 1 | 2 | 3): void {
  const primeraVictoria = !progreso.completados.includes(nivelId);
  if (primeraVictoria) progreso.completados.push(nivelId);
  const previas = progreso.estrellas[nivelId] ?? 0;
  if (estrellas > previas) progreso.estrellas[nivelId] = estrellas;
  guardarProgreso(progreso);
  if (primeraVictoria) actualizarLuz();
}

function jugar(nivel: Nivel): void {
  vista += 1;
  despedir(() => {
    mostrarTablero();
    iniciarTablero(nivel);
  });
}

function empezarDeCero(): void {
  progreso.completados.splice(0);
  for (const clave of Object.keys(progreso.estrellas)) delete progreso.estrellas[clave];
  guardarProgreso(progreso);
  setLuzDelBosque(0);
  irAlMapa();
}

function irAlMapa(): void {
  vista += 1;
  soltarTablero();
  actualizarLuz();
  mostrarMapa(niveles, progreso, jugar, empezarDeCero, irAlInicio, undefined, verRanking);
}

/** Desde un claro: "Cómo se juega" se lee sin perder la partida; al terminar se vuelve a ella. */
async function verAyudaDesdeClaro(): Promise<void> {
  const marca = ++vista;
  await pausarTablero();
  if (marca !== vista) return;
  const volver = () => {
    vista += 1;
    despedir(() => {
      if (!reanudarTablero()) irAlMapa();
    });
  };
  mostrarAyuda(volver, volver, 'Volver al claro');
}

/** Desde un claro: el mapa se mira sin perder la partida, y se puede volver a ella. */
async function mirarMapa(): Promise<void> {
  const actual = claroEnCurso();
  const marca = ++vista;
  await pausarTablero();
  if (marca !== vista) return;
  if (!actual) {
    irAlMapa();
    return;
  }
  actualizarLuz();
  mostrarMapa(niveles, progreso, jugar, empezarDeCero, irAlInicio, {
    nivel: actual,
    alVolver: () => {
      vista += 1;
      despedir(() => {
        if (!reanudarTablero()) irAlMapa();
      });
    },
  });
}

function verRanking(): void {
  vista += 1;
  mostrarRanking(niveles, progreso.estrellas, irAlMapa);
}

function irAlInicio(): void {
  vista += 1;
  soltarTablero();
  setLuzDelBosque(0);
  // La primera vez, el Espíritu da la bienvenida y pregunta el nombre para el ranking.
  mostrarInicio(() => {
    if (!debePreguntarNombre()) return irAlMapa();
    // La pantalla de inicio se va y entra el Espíritu (ver darBienvenida en src/espiritu).
    vista += 1;
    // Alguien nuevo empieza su propio camino: claros, estrellas y bosque desde cero.
    despedir(() => void darBienvenida(empezarDeCero));
  });
}

function irAlFinal(): void {
  vista += 1;
  soltarTablero();
  const total = Object.values(progreso.estrellas).reduce((suma, n) => suma + n, 0);
  mostrarFinal(total, niveles.length * 3, irAlMapa);
}

/**
 * En pantallas anchas "?" y Reiniciar van al costado del tablero; en celular se quedan en la
 * barra de arriba, junto al Mapa (al lado del tablero no hay espacio).
 */
/**
 * Pantallas grandes (monitor de 27", TV): los botones, textos y paneles estaban pensados para una
 * laptop y se veían chiquitos. --escala-ui los agranda en proporción (ver estilos.css); el tablero
 * ya se ajusta solo. Referencia: 1680×1000 → 1; nunca menos de 1 ni más de 2.2 (4K).
 */
function ajustarEscalaUI(): void {
  const escala = Math.min(2.2, Math.max(1, Math.min(window.innerWidth / 1680, window.innerHeight / 1000)));
  document.documentElement.style.setProperty('--escala-ui', escala.toFixed(3));
  // La barra del claro ya crece con el ancho hasta ~1920 px; de ahí en adelante (27", 4K) se agranda con zoom.
  const escalaClaro = Math.min(2, Math.max(1, Math.min(window.innerWidth / 1920, window.innerHeight / 1080)));
  document.documentElement.style.setProperty('--escala-claro', escalaClaro.toFixed(3));
}

function acomodarControles(): void {
  const controles = document.getElementById('controles-claro');
  const hud = document.getElementById('hud');
  const lienzo = document.getElementById('lienzo-wrap');
  if (!controles || !hud || !lienzo) return;
  const ancha = window.matchMedia('(min-width: 761px)');
  const colocar = () => (ancha.matches ? lienzo : hud).append(controles);
  ancha.addEventListener('change', colocar);
  colocar();
}

function arrancar(): void {
  iniciarAudio();
  ajustarMusica(progreso.completados.length / niveles.length);
  ajustarEscalaUI();
  window.addEventListener('resize', ajustarEscalaUI);
  acomodarControles();
  cargarSprites();
  prepararJuego();
  alReiniciar(() => {
    vista += 1;
  });
  document.getElementById('btn-mapa')?.addEventListener('click', mirarMapa);
  document.getElementById('btn-ayuda')?.addEventListener('click', verAyudaDesdeClaro);
  escuchar('nivel-completado', (datos) => {
    const marca = vista;
    // Al ranking: el servidor vuelve a jugar estas jugadas para comprobarlas (sin nombre no se envía).
    const ranking = enviarResultado(datos.nivelId, datos.acciones, datos.segundos).catch(() => null);
    const indice = niveles.findIndex((nivel) => nivel.id === datos.nivelId);
    const actual = niveles[indice];
    if (!actual) return;
    const primeraVictoria = !progreso.completados.includes(datos.nivelId);
    const estrellas = estrellasDe(datos.movimientos, actual.movimientosOptimos);
    const siguiente = niveles[indice + 1];
    const esUltimo = indice === niveles.length - 1;

    const mostrarResultado = () => {
      if (marca !== vista) return;
      if (!primeraVictoria) sonarTablero('nivel_completado');
      if (esUltimo && progreso.completados.length === niveles.length) {
        irAlFinal();
        return;
      }
      mostrarNivelCompletado({
        ranking,
        movimientos: datos.movimientos,
        segundos: datos.segundos,
        estrellas,
        haySiguiente: Boolean(siguiente),
        alSiguiente: () => {
          if (siguiente) jugar(siguiente);
        },
        alRepetir: () => jugar(actual),
        alMapa: irAlMapa,
      });
      if (primeraVictoria && siguiente && !progreso.completados.includes(siguiente.id)) {
        window.setTimeout(() => {
          if (marca === vista) sonarTablero('nivel_desbloqueado');
        }, esperaDesbloqueo);
      }
    };

    const completar = async () => {
      if (marca !== vista) return;
      await pausarTablero();
      if (marca !== vista) return;
      anotarVictoria(datos.nivelId, estrellas);
      if (primeraVictoria) {
        window.setTimeout(() => {
          if (marca === vista) sonarTablero('zona_restaurada');
        }, esperaSonidoLuz);
        window.setTimeout(mostrarResultado, contemplar);
      } else mostrarResultado();
    };
    window.setTimeout(completar, primeraVictoria ? demora : demoraRepeticion);
  });
  setLuzDelBosque(0);
  iniciarEspiritu();
  irAlInicio();
}

/** Película de presentación (?presentacion): el juego se muestra solo, para grabar el video. */
async function arrancarPresentacion(): Promise<void> {
  iniciarAudio();
  ajustarEscalaUI();
  window.addEventListener('resize', ajustarEscalaUI);
  acomodarControles();
  cargarSprites();
  prepararJuego();
  setLuzDelBosque(0);
  iniciarEspiritu();
  const { iniciarPresentacion } = await import('./presentacion/presentacion');
  iniciarPresentacion();
}

async function main(): Promise<void> {
  if (new URLSearchParams(location.search).has('presentacion')) {
    await arrancarPresentacion();
    return;
  }
  if (import.meta.env.DEV) {
    const { verificarNiveles } = await import('./juego/verificar');
    verificarNiveles();
  }
  arrancar();
}

main().catch((error: unknown) => {
  console.error(error);
  const aviso = document.createElement('p');
  aviso.className = 'error-fatal';
  aviso.textContent = error instanceof Error ? error.message : 'No se pudo abrir el bosque';
  document.body.append(aviso);
});
