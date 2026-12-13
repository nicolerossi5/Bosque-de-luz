import './pantallas.css';

function reducido(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function raizPantallas(): HTMLElement {
  const raiz = document.getElementById('pantallas');
  if (!raiz) throw new Error('Falta #pantallas');
  return raiz;
}

function alSalir(nodo: Element, despues: () => void): void {
  if (reducido()) {
    despues();
    return;
  }
  nodo.classList.remove('entra');
  nodo.classList.add('sale');
  let listo = false;
  const terminar = () => {
    if (listo) return;
    listo = true;
    despues();
  };
  nodo.addEventListener('animationend', (evento: Event) => {
    const animacion = evento as AnimationEvent;
    if (animacion.target === nodo && animacion.animationName === 'pantalla-sale') terminar();
  });
  window.setTimeout(terminar, 380);
}

export function ocultarPantallas(): void {
  const raiz = document.getElementById('pantallas');
  if (!raiz) return;
  raiz.hidden = true;
  raiz.style.pointerEvents = '';
  raiz.replaceChildren();
}

/** Sale la pantalla actual, si la hay, y entra la nueva. */
export function presentar(armar: (caja: HTMLElement) => void, clase = ''): void {
  const raiz = raizPantallas();
  const mostrar = () => {
    raiz.hidden = false;
    raiz.style.pointerEvents = '';
    raiz.replaceChildren();
    const caja = document.createElement('section');
    caja.className = ['tarjeta', 'entra', clase].filter(Boolean).join(' ');
    armar(caja);
    raiz.append(caja);
    caja.querySelector<HTMLButtonElement>('.boton-principal, .piedra-listo')?.focus();
  };
  const actual = raiz.querySelector('.tarjeta');
  if (raiz.hidden || !actual) {
    mostrar();
    return;
  }
  raiz.style.pointerEvents = 'none';
  alSalir(actual, mostrar);
}

/**
 * La pantalla se va primero y recién entonces aparece el juego. Antes el tablero entraba debajo
 * mientras el mapa se desvanecía, y se veían los dos a la vez (rocas y "Empezar de cero" sobre el tablero).
 */
export function despedir(despues: () => void): void {
  const raiz = document.getElementById('pantallas');
  const actual = raiz?.querySelector('.tarjeta');
  if (!raiz || raiz.hidden || !actual) {
    ocultarPantallas();
    despues();
    return;
  }
  raiz.style.pointerEvents = 'none';
  alSalir(actual, () => {
    ocultarPantallas();
    despues();
  });
}

export function titulo(texto: string, clase?: string): HTMLHeadingElement {
  const nodo = document.createElement('h1');
  if (clase) nodo.className = clase;
  nodo.textContent = texto;
  return nodo;
}

export function parrafo(texto: string, clase?: string): HTMLParagraphElement {
  const nodo = document.createElement('p');
  if (clase) nodo.className = clase;
  nodo.textContent = texto;
  return nodo;
}

export function boton(texto: string, alClick: () => void, clase: string): HTMLButtonElement {
  const nodo = document.createElement('button');
  nodo.type = 'button';
  nodo.className = clase;
  nodo.textContent = texto;
  nodo.addEventListener('click', alClick);
  return nodo;
}

export function filaEstrellas(llenas: number, total = 3): HTMLSpanElement {
  const fila = document.createElement('span');
  fila.className = 'estrellas';
  fila.setAttribute('role', 'img');
  fila.setAttribute('aria-label', `${llenas} de ${total} estrellas`);
  for (let i = 1; i <= total; i += 1) {
    const estrella = document.createElement('span');
    estrella.className = i <= llenas ? 'llena' : 'vacia';
    estrella.textContent = '★';
    estrella.setAttribute('aria-hidden', 'true');
    fila.append(estrella);
  }
  return fila;
}
