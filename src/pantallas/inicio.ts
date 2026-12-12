import { TITULO_JUEGO } from '../config';
import { divisor, encabezado } from './adornos';
import { mostrarAyuda } from './ayuda';
import { boton, parrafo, presentar } from './comun';

export function mostrarInicio(alJugar: () => void): void {
  presentar((caja) => {
    const botones = document.createElement('div');
    botones.className = 'inicio-botones';
    botones.append(
      boton('Jugar', alJugar, 'boton-principal'),
      boton('Cómo se juega', () => mostrarAyuda(alJugar, () => mostrarInicio(alJugar)), 'boton-fantasma'),
    );
    caja.append(
      encabezado(TITULO_JUEGO, 'titulo-grande'),
      parrafo('El bosque perdió su luz. ¿Puedes devolvérsela?', 'lema'),
      divisor(),
      botones,
    );
  }, 'inicio');
}
