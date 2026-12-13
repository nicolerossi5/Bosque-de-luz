import { TITULO_JUEGO } from '../config';
import { divisor, encabezado } from './adornos';
import { boton, parrafo, presentar } from './comun';

/**
 * Final del juego: sin tarjeta, para que se vea el bosque entero iluminado.
 * El texto aparece poco a poco en la parte de arriba (ver .tarjeta.final en pantallas.css).
 */
export function mostrarFinal(estrellas: number, maximo: number, alJugar: () => void): void {
  presentar((caja) => {
    caja.append(
      encabezado(`${TITULO_JUEGO} vuelve a brillar`, 'titulo-grande'),
      parrafo('La luz ya recorre todos los claros del bosque.', 'lema'),
      divisor(),
      parrafo(`★ ${estrellas} de ${maximo} estrellas`, 'total-estrellas'),
      boton('Volver a jugar', alJugar, 'boton-principal'),
    );
  }, 'final');
}
