import { imagenSinFondo } from '../juego/sprites';
import { divisor, esquinas } from './adornos';
import { boton, presentar, titulo } from './comun';
import { ESCENAS, lienzoDeEscena } from './escenas';
import './ayuda.css';

interface Pagina {
  titulo: string;
  texto: string[];
  teclas?: string[];
  visual: () => Visual;
}

interface Visual {
  contenido: HTMLElement;
  nota?: HTMLElement;
}
const OBSTACULOS: { nombre: string; archivo: string; efecto: string }[] = [
  { nombre: 'Roca', archivo: 'roca', efecto: 'Tapa la luz' },
  { nombre: 'Arbusto', archivo: 'arbusto', efecto: 'Tapa la luz' },
  { nombre: 'Agua', archivo: 'agua', efecto: 'La luz pasa' },
  { nombre: 'Hueco', archivo: 'hueco', efecto: 'La luz pasa' },
];

function galeriaObstaculos(): Visual {
  const caja = document.createElement('div');
  caja.className = 'guia-obstaculos';
  const { contenido, nota } = lienzoDeEscena(ESCENAS.obstaculos);
  caja.append(contenido);
  const fila = document.createElement('div');
  fila.className = 'guia-fichas';
  for (const obstaculo of OBSTACULOS) {
    const ficha = document.createElement('figure');
    const imagen = document.createElement('img');
    imagen.alt = '';
    void imagenSinFondo(`arte/piezas/${obstaculo.archivo}.jpg`).then((url) => (imagen.src = url)).catch(() => undefined);
    const nombre = document.createElement('figcaption');
    const efecto = document.createElement('small');
    efecto.textContent = obstaculo.efecto;
    nombre.append(obstaculo.nombre, efecto);
    ficha.append(imagen, nombre);
    fila.append(ficha);
  }
  caja.append(fila);
  return { contenido: caja, nota };
}

const PAGINAS: Pagina[] = [
  {
    titulo: 'Eres un cristal de luz',
    texto: [
      'Camina por el claro. Cuando te paras en el camino del rayo, lo reflejas y lo mandas en otra dirección.',
      'Lleva la luz hasta la flor: se abre mientras la luz la toca y se cierra si el rayo se va.',
    ],
    teclas: ['← ↑ → ↓', 'W A S D', 'Deslizar'],
    visual: () => lienzoDeEscena(ESCENAS.caminar),
  },
  {
    titulo: 'Inclínate para girar la luz',
    texto: [
      'Tu cristal puede inclinarse hacia un lado o hacia el otro. Al cambiar, el rayo sale por el lado contrario.',
      'Inclinarte cuenta como un movimiento.',
    ],
    teclas: ['Espacio', 'Inclinar', 'Tocar el claro'],
    visual: () => lienzoDeEscena(ESCENAS.inclinar),
  },
  {
    titulo: 'Dos cristales',
    texto: [
      'En algunos claros hay dos cristales. Cambia al otro cuando lo necesites: no cuenta como movimiento.',
      'El cristal que dejas quieto sigue reflejando la luz. El que tiene el anillo dorado es el que mueves.',
    ],
    teclas: ['Shift', 'Cambiar'],
    visual: () => lienzoDeEscena(ESCENAS.dosCristales),
  },
  {
    titulo: 'Los obstáculos del bosque',
    texto: [
      'Las rocas y los arbustos tapan la luz. El agua y los huecos la dejan pasar por encima.',
      'Ninguno se puede pisar: separan el claro en zonas, y cada cristal solo llega a algunas. Piensa qué cristal va a cada sitio.',
    ],
    visual: galeriaObstaculos,
  },
  {
    titulo: 'Los espejos del bosque',
    texto: [
      'Reconocerás los espejos fijos por su marco dorado con flores. Doblan la luz igual que tus cristales, pero no se mueven ni se pueden pisar.',
      'Sigue el rayo con la vista: a veces la flor se alcanza dando la vuelta por un espejo.',
    ],
    visual: () => lienzoDeEscena(ESCENAS.espejo),
  },
  {
    titulo: 'El prisma',
    texto: [
      'El prisma parte el rayo en dos y lo manda hacia los lados.',
      'Úsalo para iluminar dos flores a la vez. Para completar un claro, todas sus flores deben brillar juntas.',
    ],
    visual: () => lienzoDeEscena(ESCENAS.prisma),
  },
  {
    titulo: 'Los vitrales de color',
    texto: [
      'Al cruzar un vitral, la luz se tiñe de rosa, azul o dorado.',
      'Una flor de color solo despierta con luz de su mismo color. Las flores sin color aceptan cualquier luz.',
    ],
    visual: () => lienzoDeEscena(ESCENAS.filtro),
  },
  {
    titulo: 'Pequeños trucos',
    texto: [
      'Deshaz tu último paso o vuelve a empezar el claro cuando quieras.',
      'Si te atascas, el Espíritu del Bosque te da pistas. Cuantos menos movimientos uses, más estrellas ganas.',
    ],
    teclas: ['Z  Deshacer', 'R  Reiniciar', '★ ★ ★'],
    visual: () => {
      const imagen = document.createElement('img');
      imagen.className = 'guia-espiritu';
      imagen.src = `${import.meta.env.BASE_URL}arte/espiritu.webp`;
      imagen.alt = 'El Espíritu del Bosque';
      return { contenido: imagen };
    },
  },
];

function armarPagina(pagina: Pagina): HTMLElement {
  const cuerpo = document.createElement('div');
  cuerpo.className = 'guia-cuerpo';
  const visual = document.createElement('div');
  visual.className = 'guia-visual';
  const { contenido, nota } = pagina.visual();
  visual.append(contenido);
  const texto = document.createElement('div');
  texto.className = 'guia-texto';
  const nombre = document.createElement('h2');
  nombre.textContent = pagina.titulo;
  texto.append(nombre);
  for (const linea of pagina.texto) {
    const parrafo = document.createElement('p');
    parrafo.textContent = linea;
    texto.append(parrafo);
  }
  if (pagina.teclas) {
    const teclas = document.createElement('div');
    teclas.className = 'guia-teclas';
    for (const tecla of pagina.teclas) {
      const chip = document.createElement('kbd');
      chip.textContent = tecla;
      teclas.append(chip);
    }
    texto.append(teclas);
  }
  if (nota) texto.append(nota);
  cuerpo.append(visual, texto);
  return cuerpo;
}

/** `textoVolver` cambia según desde dónde se abre (el inicio o un claro en curso). */
export function mostrarAyuda(alJugar: () => void, alVolver: () => void, textoVolver = 'Volver al inicio'): void {
  presentar((caja) => {
    let actual = 0;
    const hoja = document.createElement('div');
    hoja.className = 'guia-hoja';
    const puntos = document.createElement('div');
    puntos.className = 'guia-puntos';
    const anterior = boton('Anterior', () => ir(actual - 1), 'guia-boton guia-anterior');
    const siguiente = boton('Siguiente', () => (actual === PAGINAS.length - 1 ? alJugar() : ir(actual + 1)), 'guia-boton guia-siguiente');
    const marcas = PAGINAS.map((pagina, indice) => {
      const marca = boton('', () => ir(indice), 'guia-punto');
      marca.setAttribute('aria-label', `Página ${indice + 1}: ${pagina.titulo}`);
      return marca;
    });
    puntos.append(...marcas);

    function ir(indice: number): void {
      actual = Math.max(0, Math.min(PAGINAS.length - 1, indice));
      hoja.replaceChildren(armarPagina(PAGINAS[actual]));
      marcas.forEach((marca, i) => marca.classList.toggle('activo', i === actual));
      anterior.disabled = actual === 0;
      siguiente.textContent = actual === PAGINAS.length - 1 ? '¡A jugar!' : 'Siguiente';
    }

    const navegacion = document.createElement('div');
    navegacion.className = 'guia-nav';
    navegacion.append(anterior, puntos, siguiente);
    ir(0);
    caja.append(titulo('Cómo se juega'), divisor(), hoja, navegacion, boton(textoVolver, alVolver, 'boton-fantasma guia-volver'));
    esquinas(caja);
  }, 'ayuda');
}
