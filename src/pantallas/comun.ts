export function ocultarPantallas(): void {
  const raiz = document.getElementById('pantallas');
  if (!raiz) return;
  raiz.hidden = true;
  raiz.replaceChildren();
}

export function tarjeta(): HTMLElement {
  const raiz = document.getElementById('pantallas');
  if (!raiz) throw new Error('Falta #pantallas');
  raiz.hidden = false;
  raiz.replaceChildren();
  const caja = document.createElement('section');
  caja.className = 'tarjeta';
  raiz.append(caja);
  return caja;
}

export function titulo(texto: string): HTMLHeadingElement {
  const nodo = document.createElement('h1');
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
