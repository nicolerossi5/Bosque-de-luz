import type { Nivel } from '../contrato';
import type { Progreso } from '../juego/progreso';
import { imagenSinFondo } from '../juego/sprites';
import { divisor, encabezado } from './adornos';
import { filaEstrellas, parrafo, presentar } from './comun';
import { confirmar } from './modal';
import './mapa.css';

type EstadoClaro = 'hecho' | 'listo' | 'apagado';
interface Punto { x: number; y: number }

let piedra: Promise<string> | null = null;

function urlPiedra(): Promise<string> {
  piedra ??= imagenSinFondo('arte/piedra.jpg', 46).catch((error: unknown) => {
    console.warn(error);
    return '';
  });
  return piedra;
}

function estadoDe(lista: Nivel[], progreso: Progreso, indice: number): EstadoClaro {
  const nivel = lista[indice];
  if (!nivel) return 'apagado';
  if (progreso.completados.includes(nivel.id)) return 'hecho';
  const anterior = lista[indice - 1];
  if (!anterior || progreso.completados.includes(anterior.id)) return 'listo';
  return 'apagado';
}

/** Senda en zigzag: filas que van y vuelven, con un leve vaivén para que no parezca una rejilla. */
function posiciones(total: number, ancho: number): Punto[] {
  const columnas = ancho >= 900 ? 5 : ancho >= 560 ? 4 : 2;
  const filas = Math.ceil(total / columnas);
  return Array.from({ length: total }, (_, indice) => {
    const fila = Math.floor(indice / columnas);
    const enFila = indice % columnas;
    const columna = fila % 2 === 0 ? enFila : columnas - 1 - enFila;
    const margen = columnas === 2 ? 24 : 9;
    const x = margen + (columna / (columnas - 1)) * (100 - margen * 2);
    // La última fila queda un poco más arriba para que sus placas no choquen con los botones de abajo.
    const [arriba, alto] = columnas === 2 ? [7, 80] : [19, 54];
    const base = filas === 1 ? 50 : arriba + (fila / (filas - 1)) * alto;
    return { x, y: base + (columna % 2 === 0 ? -3 : 3) };
  });
}

function curva(a: Punto, b: Punto): string {
  const horizontal = Math.abs(b.x - a.x) > Math.abs(b.y - a.y);
  const medio = horizontal ? (a.x + b.x) / 2 : (a.y + b.y) / 2;
  return horizontal
    ? `M ${a.x} ${a.y} C ${medio} ${a.y}, ${medio} ${b.y}, ${b.x} ${b.y}`
    : `M ${a.x} ${a.y} C ${a.x + 9} ${medio}, ${b.x + 9} ${medio}, ${b.x} ${b.y}`;
}

function crearPiedra(
  nivel: Nivel,
  estado: EstadoClaro,
  progreso: Progreso,
  alElegir: (nivel: Nivel) => void,
  esActual: boolean,
): HTMLButtonElement {
  const claro = document.createElement('button');
  claro.type = 'button';
  claro.className = `piedra piedra-${estado}${esActual ? ' piedra-actual' : ''}`;
  if (esActual) {
    claro.setAttribute('aria-current', 'location');
    claro.setAttribute('aria-description', 'Seleccionar esta roca reinicia el claro.');
    const aqui = document.createElement('span');
    aqui.className = 'piedra-aqui';
    aqui.textContent = 'Estás aquí';
    claro.append(aqui);
  }
  claro.disabled = estado === 'apagado';
  claro.setAttribute('aria-label', `Claro ${nivel.id}: ${nivel.nombre}`);
  const imagen = document.createElement('img');
  imagen.className = 'piedra-img';
  imagen.alt = '';
  void urlPiedra().then((url) => {
    if (url) imagen.src = url;
  });
  const cara = document.createElement('span');
  cara.className = 'piedra-cara';
  const numero = document.createElement('span');
  numero.className = 'piedra-numero';
  numero.textContent = nivel.id;
  cara.append(numero);
  if (estado === 'hecho') cara.append(filaEstrellas(progreso.estrellas[nivel.id] ?? 3));
  const placa = document.createElement('span');
  placa.className = 'piedra-placa';
  placa.textContent = nivel.nombre;
  claro.append(imagen, cara, placa);
  if (estado !== 'apagado') claro.addEventListener('click', () => alElegir(nivel));
  return claro;
}

/** Acceso al intento en pausa desde la parte superior del mapa. */
function accesoContinuar(actual: Nivel, alVolver: () => void): HTMLElement {
  const acceso = document.createElement('div');
  acceso.className = 'mapa-continuar';
  const volver = document.createElement('button');
  volver.type = 'button';
  volver.className = 'boton-volver';
  volver.innerHTML = '<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>';
  volver.querySelector('span')!.textContent = `Continuar «${actual.nombre}»`;
  volver.addEventListener('click', alVolver);
  const nota = parrafo('Conserva tus movimientos y tu tiempo. Si eliges la roca de este claro, el intento se reinicia.');
  nota.id = 'mapa-continuar-nota';
  volver.setAttribute('aria-describedby', nota.id);
  acceso.append(volver, nota);
  return acceso;
}

function botonReinicio(alEmpezarDeCero: () => void): HTMLElement {
  const pie = document.createElement('div');
  pie.className = 'mapa-pie';
  const reinicio = document.createElement('button');
  reinicio.type = 'button';
  reinicio.className = 'boton-reinicio';
  reinicio.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7 M4 4v4h4" /></svg><span>Empezar de cero</span>';
  reinicio.addEventListener('click', async () => {
    const acepta = await confirmar({
      titulo: '¿Empezar de cero?',
      texto: [
        'Se reiniciarán todos los niveles: el bosque volverá a apagarse y perderás las estrellas que has ganado.',
        'Esto no se puede deshacer.',
      ],
      aceptar: 'Sí, reiniciar',
      cancelar: 'Cancelar',
    });
    if (acepta) alEmpezarDeCero();
  });
  pie.append(reinicio);
  return pie;
}

export function mostrarMapa(
  lista: Nivel[],
  progreso: Progreso,
  alElegir: (nivel: Nivel) => void,
  alEmpezarDeCero: () => void,
  alInicio: () => void,
  enCurso?: { nivel: Nivel; alVolver: () => void },
): void {
  presentar((caja) => {
    const inicio = document.createElement('button');
    inicio.type = 'button';
    inicio.className = 'boton-inicio';
    inicio.setAttribute('aria-label', 'Volver a la pantalla de inicio');
    inicio.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 12 5l8 6.5 M6.5 9.8V19h4v-5h3v5h4V9.8" /></svg><span>Inicio</span>';
    inicio.addEventListener('click', alInicio);
    caja.append(inicio);

    const senda = document.createElement('div');
    senda.className = 'senda';
    const trazo = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    trazo.setAttribute('class', 'senda-trazo');
    trazo.setAttribute('viewBox', '0 0 100 100');
    trazo.setAttribute('preserveAspectRatio', 'none');
    trazo.setAttribute('aria-hidden', 'true');
    senda.append(trazo);
    const estados = lista.map((_, indice) => estadoDe(lista, progreso, indice));
    const piedras = lista.map((nivel, indice) =>
      crearPiedra(nivel, estados[indice], progreso, alElegir, nivel.id === enCurso?.nivel.id),
    );
    senda.append(...piedras);

    const colocar = () => {
      if (senda.dataset.colocada && !senda.isConnected) {
        window.removeEventListener('resize', colocar);
        return;
      }
      senda.dataset.colocada = '1';
      const puntos = posiciones(lista.length, window.innerWidth);
      piedras.forEach((nodo, indice) => {
        nodo.style.left = `${puntos[indice].x}%`;
        nodo.style.top = `${puntos[indice].y}%`;
      });
      trazo.innerHTML = puntos
        .slice(1)
        .map((punto, indice) => {
          const encendido = estados[indice] === 'hecho' ? 'tramo-luz' : '';
          return `<path class="tramo ${encendido}" d="${curva(puntos[indice], punto)}"/>`;
        })
        .join('');
    };
    colocar();
    window.addEventListener('resize', colocar);

    caja.append(
      encabezado('Mapa del bosque'),
      parrafo('El siguiente claro late. Los demás esperan su luz.', 'lema'),
      divisor(),
    );
    if (enCurso) caja.append(accesoContinuar(enCurso.nivel, enCurso.alVolver));
    caja.append(senda, botonReinicio(alEmpezarDeCero));
  }, 'mapa');
}
