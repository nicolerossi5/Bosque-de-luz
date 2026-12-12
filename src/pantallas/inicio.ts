import { TITULO_JUEGO } from '../config';
import { boton, parrafo, tarjeta, titulo } from './comun';

export function mostrarInicio(alJugar: () => void): void {
  const caja = tarjeta();
  const sobre = parrafo('Un bosque sin su luz', 'sobre');
  const cuento = parrafo(
    'Camina e inclínate con espacio. Shift deja el cristal quieto y pasas al otro. La flor solo cuenta mientras el rayo la toca. Los cuadros oscuros no se pueden cruzar.',
  );
  caja.append(sobre, titulo(TITULO_JUEGO), cuento, boton('Entrar al bosque', alJugar, 'boton-principal'));
}
