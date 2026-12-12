import { TITULO_JUEGO } from '../config';
import { boton, parrafo, presentar, titulo } from './comun';

const PASOS: { dibujo: string; texto: string }[] = [
  {
    texto: 'Gira los espejos',
    dibujo: `<svg class="dibujo" viewBox="0 0 88 64" aria-hidden="true">
      <path d="M18 50 L54 16"/>
      <path d="M48 12c14 1 22 14 16 26"/>
      <path d="M60 34 l8 1 -3 -8"/>
    </svg>`,
  },
  {
    texto: 'Guía la luz',
    dibujo: `<svg class="dibujo" viewBox="0 0 88 64" aria-hidden="true">
      <circle class="centro" cx="14" cy="18" r="4"/>
      <path d="M18 18 H52 V50"/>
      <path d="M44 42 l8 8 8 -8"/>
    </svg>`,
  },
  {
    texto: 'Despierta las flores',
    dibujo: `<svg class="dibujo" viewBox="0 0 88 64" aria-hidden="true">
      <circle class="petalo" cx="44" cy="18" r="7"/>
      <circle class="petalo" cx="30" cy="28" r="7"/>
      <circle class="petalo" cx="58" cy="28" r="7"/>
      <circle class="petalo" cx="34" cy="42" r="7"/>
      <circle class="petalo" cx="54" cy="42" r="7"/>
      <circle class="centro" cx="44" cy="32" r="4.5"/>
    </svg>`,
  },
];

export function mostrarInicio(alJugar: () => void): void {
  presentar((caja) => {
    caja.append(
      titulo(TITULO_JUEGO, 'titulo-brillo'),
      parrafo('El bosque perdió su luz. ¿Puedes devolvérsela?'),
      boton('Jugar', alJugar, 'boton-principal'),
      boton('Cómo se juega', () => mostrarAyuda(alJugar), 'boton-fantasma'),
    );
  });
}

function mostrarAyuda(alJugar: () => void): void {
  presentar((caja) => {
    const lista = document.createElement('ol');
    lista.className = 'pasos';
    for (const paso of PASOS) {
      const item = document.createElement('li');
      item.innerHTML = paso.dibujo;
      const texto = document.createElement('p');
      texto.textContent = paso.texto;
      item.append(texto);
      lista.append(item);
    }
    caja.append(titulo('Cómo se juega'), lista, boton('Volver', () => mostrarInicio(alJugar), 'boton-principal'));
  }, 'ayuda');
}
