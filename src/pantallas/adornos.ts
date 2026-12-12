/** Ornamentos dorados del bosque nocturno: floritura de hojas, divisor y esquinas. */
const FLORITURA = `
<svg class="floritura" viewBox="0 0 120 30" aria-hidden="true">
  <path d="M118 15 H44" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <path d="M44 15 C36 6 24 4 13 8 C21 12 32 16 44 15 Z" fill="currentColor"/>
  <path d="M44 15 C36 24 24 26 13 22 C21 18 32 14 44 15 Z" fill="currentColor" opacity=".7"/>
  <path d="M82 15 C78 8 70 6 63 8 C67 12 73 15 82 15 Z" fill="currentColor" opacity=".85"/>
  <path d="M82 15 C78 22 70 24 63 22 C67 18 73 15 82 15 Z" fill="currentColor" opacity=".6"/>
  <circle cx="7" cy="15" r="2.6" fill="#fff1c4"/>
</svg>`;

const ESQUINA = `
<svg viewBox="0 0 60 60" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">
    <path d="M5 55 V20 Q5 5 20 5 H55"/>
    <path d="M11 48 V23 Q11 11 23 11 H48" opacity=".45"/>
    <path d="M22 5 q-1 11 9 12 q7 0 7 -6"/>
    <path d="M5 22 q11 1 12 -9"/>
  </g>
  <circle cx="38" cy="11" r="1.9" fill="#fff1c4"/>
  <circle cx="11" cy="38" r="1.9" fill="#fff1c4"/>
</svg>`;

/** Título con una floritura de hojas a cada lado. */
export function encabezado(texto: string, clase = ''): HTMLElement {
  const caja = document.createElement('div');
  caja.className = ['encabezado', clase].filter(Boolean).join(' ');
  const titulo = document.createElement('h1');
  titulo.textContent = texto;
  caja.innerHTML = FLORITURA;
  caja.append(titulo);
  caja.insertAdjacentHTML('beforeend', FLORITURA);
  return caja;
}

/** Línea dorada con una estrella en medio. */
export function divisor(): HTMLElement {
  const linea = document.createElement('div');
  linea.className = 'divisor';
  linea.setAttribute('aria-hidden', 'true');
  linea.innerHTML = '<span></span><b>✦</b><span></span>';
  return linea;
}

/** Filigrana dorada en las cuatro esquinas de una tarjeta. */
export function esquinas(caja: HTMLElement): void {
  for (const lugar of ['ai', 'ad', 'bi', 'bd']) {
    const esquina = document.createElement('i');
    esquina.className = `esquina esquina-${lugar}`;
    esquina.innerHTML = ESQUINA;
    caja.append(esquina);
  }
}
