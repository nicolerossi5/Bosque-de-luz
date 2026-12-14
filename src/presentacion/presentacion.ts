// Película de presentación de Lumara: se reproduce sola dentro del propio juego (con su arte y su
// música) para grabarla de principio a fin. Se abre con ?presentacion en la URL.
// Para probar una escena suelta: ?presentacion&escena=juego|espiritu|arquitectura|ranking|final
import './presentacion.css';
import { pausarEfectos, usarOtraMusica } from '../audio';
import { empezarBanda, VOLUMEN, volumenBanda } from './banda';
import type { Nivel } from '../contrato';
import { escuchar } from '../eventos';
import { iniciarTablero, mostrarTablero, ocultarTablero, pausarTablero, reanudarTablero } from '../juego';
import { niveles } from '../niveles';
import { setLuzDelBosque } from '../mundo/bosque';
import { dejarDeNarrar, narrar, pistaEnVivo } from '../espiritu/espiritu';
import { despedir } from '../pantallas/comun';
import { mostrarMapa } from '../pantallas/mapa';
import { mostrarAyuda } from '../pantallas/ayuda';
import { mostrarRanking } from '../ranking/pantalla';
import type { Puesto, RespuestaRanking } from '../ranking/api';
import { resolver } from '../../server/solucionador';
import { escenaArquitectura } from './arquitectura';
import { apagarLetras, capaPresentacion, capitulo, leer, letras, pausa, quitarSubtitulo, subtitulo } from './comun';

const MS_POR_JUGADA = 560;

const TECLAS: Record<string, { code: string; key: string }> = {
  N: { code: 'ArrowUp', key: 'ArrowUp' },
  S: { code: 'ArrowDown', key: 'ArrowDown' },
  E: { code: 'ArrowRight', key: 'ArrowRight' },
  O: { code: 'ArrowLeft', key: 'ArrowLeft' },
  inclinar: { code: 'Space', key: ' ' },
  cambiar: { code: 'ShiftLeft', key: 'Shift' },
};

/** Volumen de la banda sonora en cada parte (el cierre sube poco a poco dentro de su escena). */
const MUSICA: Record<string, number> = {
  apertura: VOLUMEN.intro, objetivo: VOLUMEN.intro, juego: VOLUMEN.demo, espiritu: VOLUMEN.demo,
  arquitectura: VOLUMEN.tecnico, ranking: VOLUMEN.ranking, final: VOLUMEN.ranking,
};


/** Juega un claro solo, con las jugadas del solucionador y las mismas teclas que usaría la jugadora. */
async function jugarSolo(nivel: Nivel, alJugar?: (accion: string, i: number, total: number) => Promise<void> | void, hasta?: number): Promise<void> {
  const { acciones } = resolver(nivel, { jugadoras: nivel.jugadoras, activa: 0 });
  const total = hasta ?? acciones.length;
  for (let i = 0; i < total; i++) {
    // Si toca explicar algo, el juego espera a que se lea antes de hacer la jugada.
    await alJugar?.(acciones[i], i, acciones.length);
    const tecla = TECLAS[acciones[i]];
    window.dispatchEvent(new KeyboardEvent('keydown', { code: tecla.code, key: tecla.key, bubbles: true }));
    await pausa(acciones[i] === 'cambiar' ? 420 : MS_POR_JUGADA);
  }
}

function esperarVictoria(): Promise<void> {
  return new Promise((listo) => {
    const soltar = escuchar('nivel-completado', () => { soltar(); listo(); });
  });
}

// ---------------- Ranking de ejemplo ----------------

/**
 * En la película el ranking muestra a las dos creadoras como ejemplo de cómo se ve después de
 * jugar. Solo aquí: se responde en el navegador y no se escribe nada en la tabla real.
 */
function rankingDeEjemplo(): void {
  const optimos = niveles.map((n) => n.movimientosOptimos ?? 10);
  const puesto = (p: number, nombre: string, movimientos: number, segundos: number, claros?: number): Puesto =>
    ({ puesto: p, nombre, movimientos, segundos, tuyo: false, ...(claros ? { claros } : {}) });
  const general = {
    total: 2,
    totalClaros: 10,
    tuPuesto: null,
    mejores: [
      puesto(1, 'Nicole Jara', optimos.reduce((a, b) => a + b, 0) + 3, 1260, 10),
      puesto(2, 'Nicole Rossi', optimos.reduce((a, b) => a + b, 0) + 7, 1415, 10),
    ],
  };
  const delClaro = (i: number) => {
    const jara = { movimientos: optimos[i] + (i % 4 === 3 ? 1 : 0), segundos: 18 + i * 11 };
    const rossi = { movimientos: optimos[i] + (i % 3 === 2 ? 2 : 0), segundos: 15 + i * 12 };
    const rossiPrimero = rossi.movimientos < jara.movimientos || (rossi.movimientos === jara.movimientos && rossi.segundos < jara.segundos);
    const orden = rossiPrimero ? [['Nicole Rossi', rossi], ['Nicole Jara', jara]] as const : [['Nicole Jara', jara], ['Nicole Rossi', rossi]] as const;
    return { total: 2, tuPuesto: null, mejores: orden.map(([n, d], k) => puesto(k + 1, n, d.movimientos, d.segundos)) };
  };
  const fetchOriginal = window.fetch.bind(window);
  window.fetch = async (entrada, opciones) => {
    const url = String(entrada instanceof Request ? entrada.url : entrada);
    if (url.includes('/api/ranking') && (opciones?.method ?? 'GET') === 'GET') {
      const claro = new URL(url, location.href).searchParams.get('claro');
      const indice = niveles.findIndex((n) => n.id === claro);
      const datos: RespuestaRanking = { claro: indice >= 0 ? delClaro(indice) : null, general };
      await pausa(250);
      return new Response(JSON.stringify(datos), { headers: { 'Content-Type': 'application/json' } });
    }
    return fetchOriginal(entrada, opciones);
  };
}

// ---------------- Escenas ----------------

async function escenaApertura(capa: HTMLElement): Promise<void> {
  document.body.classList.add('pres-acercando');
  const velo = document.createElement('div');
  velo.className = 'pres-velo';
  capa.append(velo);
  await pausa(200);
  velo.classList.add('abre');
  await pausa(2600);

  const titulo = document.createElement('section');
  titulo.className = 'pres-titulo';
  titulo.append(letras('Lumara', 'pres-titulo-nombre', 140));
  const frase = document.createElement('p');
  frase.className = 'pres-titulo-frase';
  frase.textContent = 'Un bosque que perdió su luz. Un puzle para devolvérsela.';
  titulo.append(frase);
  capa.append(titulo);
  await pausa(5200);
  await apagarLetras(titulo, 90);
  velo.remove();

  void volumenBanda(VOLUMEN.narracion, 1200);
  await narrar('Hace mucho tiempo, este bosque perdió su luz. Las flores se durmieron y las luciérnagas casi se apagaron.', 1800);
  await narrar('Soy el Espíritu del Bosque. ¿Me ayudas a devolverle su brillo?', 1500);
  await dejarDeNarrar();
  void volumenBanda(VOLUMEN.intro, 1500);
}

async function escenaObjetivo(capa: HTMLElement): Promise<void> {
  const caja = document.createElement('section');
  caja.className = 'pres-capitulo pres-objetivo';
  caja.append(letras('Aprender a pensar, jugando', 'pres-capitulo-titulo', 40));
  const chips = document.createElement('div');
  chips.className = 'pres-chips';
  for (const [i, t] of ['✦ Lógica paso a paso', '☾ La luz como maestra', '❀ Para cualquier edad'].entries()) {
    const c = document.createElement('span');
    c.textContent = t;
    c.style.animationDelay = `${1300 + i * 420}ms`;
    chips.append(c);
  }
  caja.append(chips);
  capa.append(caja);
  await pausa(5500);
  await apagarLetras(caja);
}

async function escenaJuego(): Promise<void> {
  await capitulo('Eres un cristal de luz', 'Camina, inclínate y refleja el rayo hasta despertar todas las flores.', 3600);
  const claro = niveles[2];

  // El mapa: diez claros, el siguiente brilla.
  const nada = () => undefined;
  mostrarMapa(niveles, { completados: ['1', '2'], estrellas: { '1': 3, '2': 3 } }, nada, nada, nada, undefined, nada);
  await pausa(700);
  await subtitulo('Un mapa con diez claros, del más fácil al más difícil. La roca que brilla es el siguiente.', 'El mapa del bosque');
  await leer();
  quitarSubtitulo();
  await pausa(350);
  await new Promise<void>((listo) => despedir(() => listo()));

  // El claro, con sus botones de siempre señalados un momento.
  document.body.classList.add('pres-tablero');
  mostrarTablero();
  iniciarTablero(claro);
  await pausa(900);
  const ayuda = document.getElementById('btn-ayuda');
  const reiniciar = document.getElementById('btn-reiniciar');
  const mapa = document.getElementById('btn-mapa');
  [ayuda, reiniciar, mapa].forEach((b) => b?.classList.add('pres-resaltar'));
  await subtitulo('Siempre a mano: volver al mapa, ver cómo se juega y reiniciar el claro.', 'En cada claro');
  await leer(-400);
  [reiniciar, mapa].forEach((b) => b?.classList.remove('pres-resaltar'));

  // La guía "Cómo se juega", hojeada rápido.
  await pausarTablero();
  ayuda?.classList.remove('pres-resaltar');
  quitarSubtitulo();
  mostrarAyuda(nada, nada, 'Volver al claro');
  for (let pagina = 0; pagina < 4; pagina++) {
    await pausa(1700);
    if (pagina < 3) document.querySelector<HTMLButtonElement>('.guia-siguiente')?.click();
  }
  await new Promise<void>((listo) => despedir(() => { reanudarTablero(); listo(); }));
  await pausa(500);

  await subtitulo('Muévete por el claro e inclínate ( / ↔ \\ ) para mandar el rayo en otra dirección.', 'A jugar');
  await pausa(1400);
  const victoria = esperarVictoria();
  pausarEfectos(false);
  let dijoCambio = false;
  await jugarSolo(claro, async (accion, i, total) => {
    if (accion === 'cambiar' && !dijoCambio) {
      dijoCambio = true;
      await subtitulo('Hay dos cristales: cambia entre ellos para que la luz llegue más lejos.', 'Dos cristales');
      await leer(-600);
    }
    if (i === total - 3) {
      await subtitulo('Cada movimiento cuenta: menos movimientos, más estrellas.', 'Estrellas');
      await leer(-800);
    }
  });
  await victoria;
  await subtitulo('Cuando todas las flores despiertan…', '¡Claro resuelto!');
  await pausa(1500);
  pausarEfectos(true);
  quitarSubtitulo();
  ocultarTablero();
  document.body.classList.remove('pres-tablero');
  await pausa(300);
  setLuzDelBosque(0.1);
  await subtitulo('…una parte del bosque recupera su luz. Diez claros, diez rincones por iluminar.', 'El bosque despierta');
  await leer(1000);
  quitarSubtitulo();
}

async function escenaEspiritu(): Promise<void> {
  await capitulo('El Espíritu del Bosque', 'Pistas con inteligencia artificial que nunca mienten.', 3400);
  const claro = niveles[4];
  document.body.classList.add('pres-tablero');
  mostrarTablero();
  iniciarTablero(claro);
  await pausa(900);
  await subtitulo('¿Te atoraste? El Espíritu te ayuda sin regalarte la solución.', 'Pedir pista');
  pausarEfectos(false);
  // Las jugadas van mientras se lee: el texto se queda su tiempo completo de lectura.
  await Promise.all([jugarSolo(claro, undefined, 2), leer()]);
  quitarSubtitulo();
  await pistaEnVivo(1800);
  // El Espíritu se despide antes del siguiente texto, para que se lea con toda la luz.
  document.querySelector<HTMLButtonElement>('#espiritu-bosque [data-esp="gracias"]')?.click();
  pausarEfectos(true);
  await pausa(450);
  await subtitulo('Pistas graduales: primero hacia dónde ir, luego la zona y al final el lugar exacto.', 'Con Amazon Bedrock');
  await leer(-400);
  quitarSubtitulo();
  ocultarTablero();
  document.body.classList.remove('pres-tablero');
  await pausa(700);
}

async function escenaRanking(): Promise<void> {
  rankingDeEjemplo();
  const estrellas = Object.fromEntries(niveles.map((n) => [n.id, 3]));
  mostrarRanking(niveles, estrellas, () => undefined, '');
  await pausa(900);
  await subtitulo('Así se ve el Ranking del bosque cuando juegas: Guardianas de Lumara y la mejor marca de cada claro.', 'Ranking del bosque');
  await leer();
  const cartas = [...document.querySelectorAll<HTMLButtonElement>('.carta-claro')];
  await subtitulo('Gana quien usa menos movimientos; si hay empate, quien fue más rápido.', 'Cada claro, su ranking');
  for (const i of [0, 2, 4]) {
    cartas[i]?.click();
    await pausa(2000);
  }
  quitarSubtitulo();
  await new Promise<void>((listo) => despedir(() => listo()));
  await pausa(500);
}

async function escenaFinal(capa: HTMLElement): Promise<void> {
  // Cinemática: la cámara se aleja despacio mientras el bosque se enciende zona por zona
  // y la música suma las cuerdas al final.
  document.body.classList.remove('pres-acercando');
  document.body.classList.add('pres-final-camara');
  void volumenBanda(VOLUMEN.cierre, 20000);
  await pausa(900);
  for (let z = 2; z <= 10; z++) {
    setLuzDelBosque(z / 10);
    await pausa(z === 10 ? 3300 : 2000);
  }
  const fin = document.createElement('section');
  fin.className = 'pres-final';
  fin.append(letras('Lumara vuelve a brillar', 'pres-final-titulo', 60));
  const equipo = document.createElement('p');
  equipo.className = 'pres-final-equipo';
  equipo.textContent = 'Nicole Rossi Pérez · Nicole Jara González';
  const aws = document.createElement('div');
  aws.className = 'pres-final-aws';
  for (const [i, s] of ['Amplify', 'Lambda', 'DynamoDB', 'Bedrock', 'CloudWatch', 'Budgets'].entries()) {
    const c = document.createElement('span');
    c.textContent = s;
    c.style.animationDelay = `${2600 + i * 180}ms`;
    aws.append(c);
  }
  const url = document.createElement('p');
  url.className = 'pres-final-url';
  url.textContent = 'Juega en lumara.amplify.app';
  const hackathon = document.createElement('p');
  hackathon.className = 'pres-final-hackathon';
  hackathon.textContent = 'Hackathon Código Facilito · Fundamentos de AWS';
  fin.append(equipo, aws, url, hackathon);
  capa.append(fin);
  // Termina justo cuando la canción se apaga sola (dura 3:20).
  await pausa(7800);
  const negro = document.createElement('div');
  negro.className = 'pres-velo cierra';
  void volumenBanda(0, 3500);
  capa.append(negro);
}

// ---------------- Inicio ----------------

const ESCENAS = ['apertura', 'objetivo', 'juego', 'espiritu', 'arquitectura', 'ranking', 'final'] as const;

export function iniciarPresentacion(): void {
  document.body.classList.add('modo-presentacion');
  // En la película solo suena la música: los efectos del tablero se callan (sin tocar las preferencias).
  pausarEfectos(true);
  setLuzDelBosque(0);
  // La película trae su propia banda sonora en lugar de la música por capas del juego.
  usarOtraMusica();
  const capa = capaPresentacion();
  const desde = new URLSearchParams(location.search).get('escena');
  const primera = Math.max(0, ESCENAS.indexOf((desde ?? 'apertura') as (typeof ESCENAS)[number]));

  // Los navegadores no dejan sonar nada antes de un clic: la película empieza al tocar la pantalla.
  const inicio = document.createElement('button');
  inicio.type = 'button';
  inicio.className = 'pres-empezar';
  inicio.innerHTML = '<span>✦</span> Comenzar la presentación <span>✦</span><small>Pon pantalla completa (F11) y empieza a grabar</small>';
  capa.append(inicio);
  inicio.addEventListener('click', async () => {
    inicio.remove();
    document.body.classList.add('pres-sin-cursor');
    empezarBanda(MUSICA[ESCENAS[primera]]);
    await pausa(600);
    const correr = {
      apertura: () => escenaApertura(capa),
      objetivo: () => escenaObjetivo(capa),
      juego: () => escenaJuego(),
      espiritu: () => escenaEspiritu(),
      arquitectura: () => escenaArquitectura(capa),
      ranking: () => escenaRanking(),
      final: () => escenaFinal(capa),
    };
    if (primera > ESCENAS.indexOf('juego')) setLuzDelBosque(0.1);
    const t0 = performance.now();
    const marca = (texto: string) => console.info(`[presentación] ${((performance.now() - t0) / 1000).toFixed(1)} s · ${texto}`);
    for (const escena of ESCENAS.slice(primera)) {
      marca(escena);
      void volumenBanda(MUSICA[escena]);
      await correr[escena]();
    }
    marca('fin');
  }, { once: true });
}
