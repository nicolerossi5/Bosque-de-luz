import type { Jugadora, Nivel } from '../contrato';
import { dibujar } from '../juego/dibujo';
import { medir, prepararLienzo } from '../juego/geometria';
import { anguloEspejo } from '../juego/piezas';
import { trazarRayo } from '../juego/rayo';

/** Un cuadro de la animación: dónde están los cristales, cuál se mueve y qué se explica. */
export interface Cuadro {
  cristales: Jugadora[];
  nota: string;
  activa?: number;
}

export interface Escena {
  nivel: Omit<Nivel, 'jugadoras'>;
  cuadros: Cuadro[];
}

const DURACION_CUADRO = 7000;
const TRANSICION = 320;

function base(ancho: number, alto: number, fuente: Nivel['fuente']): Omit<Nivel, 'jugadoras' | 'piezas' | 'flores'> {
  return { id: 'guia', nombre: 'guía', ancho, alto, fuente };
}

const cristal = (x: number, y: number, orientacion: '/' | '\\'): Jugadora => ({ x, y, orientacion });

export const ESCENAS = {
  caminar: {
    nivel: { ...base(4, 3, { x: 0, y: 1, dir: 'E' }), piezas: [], flores: [{ x: 2, y: 2 }] },
    cuadros: [
      { cristales: [cristal(2, 0, '\\')], nota: 'El rayo pasa de largo…' },
      { cristales: [cristal(2, 1, '\\')], nota: 'Párate en el rayo: lo reflejas hacia la flor.' },
    ],
  },
  inclinar: {
    nivel: { ...base(4, 3, { x: 0, y: 1, dir: 'E' }), piezas: [], flores: [{ x: 2, y: 2 }] },
    cuadros: [
      { cristales: [cristal(2, 1, '/')], nota: 'Inclinado así, la luz sube y se pierde.' },
      { cristales: [cristal(2, 1, '\\')], nota: 'Inclínate al otro lado: ¡la luz baja a la flor!' },
    ],
  },
  dosCristales: {
    nivel: { ...base(4, 4, { x: 0, y: 0, dir: 'E' }), piezas: [], flores: [{ x: 0, y: 3 }] },
    cuadros: [
      { cristales: [cristal(2, 0, '\\'), cristal(3, 3, '/')], activa: 1, nota: 'Un cristal manda la luz hacia abajo.' },
      { cristales: [cristal(2, 0, '\\'), cristal(2, 3, '/')], activa: 1, nota: 'El otro la recoge y la lleva a la flor.' },
      { cristales: [cristal(2, 0, '\\'), cristal(2, 3, '/')], activa: 0, nota: 'Cambia de cristal: el anillo dorado muestra cuál mueves.' },
    ],
  },
  obstaculos: {
    nivel: {
      ...base(5, 3, { x: 0, y: 1, dir: 'E' }),
      piezas: [
        { tipo: 'roca', x: 4, y: 1 },
        { tipo: 'agua', x: 2, y: 2 },
        { tipo: 'arbusto', x: 4, y: 0 },
        { tipo: 'hueco', x: 0, y: 2 },
      ],
      flores: [{ x: 2, y: 0 }],
    },
    cuadros: [
      { cristales: [cristal(3, 2, '\\')], nota: 'La roca frena el rayo.' },
      { cristales: [cristal(2, 1, '\\')], nota: 'La luz pasa sobre el agua, pero tú no puedes pisarla.' },
      { cristales: [cristal(2, 1, '/')], nota: 'Busca el camino hasta la flor.' },
    ],
  },
  espejo: {
    nivel: {
      ...base(5, 3, { x: 0, y: 0, dir: 'E' }),
      piezas: [{ tipo: 'espejo', x: 3, y: 0, orientacion: '\\' }],
      flores: [{ x: 1, y: 2 }],
    },
    cuadros: [
      { cristales: [cristal(4, 2, '/')], nota: 'El espejo del bosque dobla la luz, pero no se mueve.' },
      { cristales: [cristal(3, 2, '/')], nota: 'Recoge la luz donde cae y llévala a la flor.' },
    ],
  },
  prisma: {
    nivel: {
      ...base(5, 3, { x: 0, y: 0, dir: 'E' }),
      piezas: [{ tipo: 'prisma', x: 2, y: 1 }],
      flores: [{ x: 0, y: 1 }, { x: 4, y: 1 }],
    },
    cuadros: [
      { cristales: [cristal(2, 0, '/')], nota: 'Así la luz se escapa hacia arriba.' },
      { cristales: [cristal(2, 0, '\\')], nota: 'Al tocar el prisma, el rayo se parte en dos.' },
    ],
  },
  filtro: {
    nivel: {
      ...base(5, 3, { x: 0, y: 1, dir: 'E' }),
      piezas: [{ tipo: 'filtro', x: 2, y: 1, color: 'rosa' }],
      flores: [{ x: 1, y: 2, color: 'rosa' }, { x: 4, y: 1, color: 'rosa' }],
    },
    cuadros: [
      { cristales: [cristal(1, 1, '\\')], nota: 'Luz dorada: la flor rosa sigue dormida.' },
      { cristales: [cristal(1, 0, '\\')], nota: 'La luz cruza el vitral, se vuelve rosa y la despierta.' },
    ],
  },
} satisfies Record<string, Escena>;

function mezclar(desde: number, hasta: number, t: number): number {
  return desde + (hasta - desde) * t;
}

/** Crea la escena animada con su explicación; se repite en bucle mientras siga en pantalla. */
export function lienzoDeEscena(escena: Escena): { contenido: HTMLElement; nota: HTMLElement } {
  const canvas = document.createElement('canvas');
  canvas.className = 'escena';
  canvas.style.aspectRatio = `${escena.nivel.ancho + 0.6} / ${escena.nivel.alto + 0.6}`;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Demostración del tablero');
  canvas.setAttribute('aria-describedby', 'guia-nota');
  const nota = document.createElement('div');
  nota.id = 'guia-nota';
  nota.className = 'escena-nota';
  const frases = escena.cuadros.map((cuadro, indice) => {
    const frase = document.createElement('span');
    frase.className = 'escena-frase';
    frase.classList.toggle('visible', indice === 0);
    frase.setAttribute('aria-hidden', 'true');
    frase.textContent = cuadro.nota;
    return frase;
  });
  const anuncio = document.createElement('span');
  anuncio.className = 'escena-nota-accesible';
  anuncio.setAttribute('aria-live', 'polite');
  anuncio.textContent = escena.cuadros[0].nota;
  nota.append(anuncio, ...frases);

  const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
  let fraseActual = 0;
  const mostrarFrase = (indice: number) => {
    if (indice === fraseActual) return;
    // La primera frase ya está visible al abrir la página. El fundido empieza con el primer cambio.
    nota.classList.add('con-fundido');
    frases[fraseActual].classList.remove('visible');
    frases[indice].classList.add('visible');
    anuncio.textContent = escena.cuadros[indice].nota;
    fraseActual = indice;
  };
  const encendidas = new Map<string, number>();
  let inicio: number | undefined;

  const pintar = (ahora: number) => {
    if (!canvas.isConnected) return;
    requestAnimationFrame(pintar);
    if (canvas.clientWidth < 2) return;
    inicio ??= ahora;
    const tiempo = ahora - inicio;
    const indice = Math.floor(tiempo / DURACION_CUADRO) % escena.cuadros.length;
    const cuadro = escena.cuadros[indice];
    mostrarFrase(indice);
    const previo = tiempo < DURACION_CUADRO
      ? cuadro
      : escena.cuadros[(indice - 1 + escena.cuadros.length) % escena.cuadros.length];
    const avance = reducirMovimiento.matches ? 1 : Math.min(1, (tiempo % DURACION_CUADRO) / TRANSICION);
    const nivel: Nivel = { ...escena.nivel, jugadoras: cuadro.cristales };
    const resultado = trazarRayo(nivel, nivel.piezas, cuadro.cristales);
    const despiertas = new Set(resultado.floresIluminadas.map((flor) => `${flor.x},${flor.y}`));
    for (const clave of [...encendidas.keys()]) if (!despiertas.has(clave)) encendidas.delete(clave);
    for (const clave of despiertas) if (!encendidas.has(clave)) encendidas.set(clave, ahora);
    const tocadas = new Set(resultado.camino.map((celda) => `${celda.x},${celda.y}`));
    const activa = cuadro.activa ?? 0;

    const geo = medir(canvas, nivel.ancho, nivel.alto);
    dibujar(prepararLienzo(canvas), {
      geo,
      nivel: { ...nivel },
      resultado,
      ahora,
      aperturaDe: (x, y) => Math.min(1, (ahora - (encendidas.get(`${x},${y}`) ?? ahora)) / 520),
      despiertas,
      cristales: cuadro.cristales.map((actual, i) => {
        const antes = previo.cristales[i] ?? actual;
        return {
          x: mezclar(antes.x, actual.x, avance),
          y: mezclar(antes.y, actual.y, avance),
          angulo: mezclar(anguloEspejo(antes.orientacion), anguloEspejo(actual.orientacion), avance),
          temblor: 0,
          tocada: tocadas.has(`${actual.x},${actual.y}`),
          cara: i === activa,
        };
      }),
    });
  };
  requestAnimationFrame(pintar);
  return { contenido: canvas, nota };
}
