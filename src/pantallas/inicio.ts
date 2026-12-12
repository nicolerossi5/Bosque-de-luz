import { TITULO_JUEGO } from '../config';
import { boton, parrafo, tarjeta, titulo } from './comun';

export function mostrarInicio(alJugar: () => void): void {
  const caja = tarjeta();
  const sobre = parrafo('Un bosque sin su luz', 'sobre');
  const cuento = parrafo(
    'Eres un cristal de luz. Camina con las flechas, inclínate con espacio y despierta las flores. Cada claro le devuelve un poco de color al bosque.',
  );
  caja.append(sobre, titulo(TITULO_JUEGO), cuento, boton('Entrar al bosque', alJugar, 'boton-principal'));
}
