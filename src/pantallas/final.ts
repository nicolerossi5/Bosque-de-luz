import { divisor, encabezado, esquinas } from './adornos';
import { boton, parrafo, presentar } from './comun';

export function mostrarFinal(estrellas: number, maximo: number, alJugar: () => void): void {
  presentar((caja) => {
    caja.append(
      encabezado('El bosque ha despertado'),
      divisor(),
      parrafo(`${estrellas} de ${maximo} estrellas`, 'total-estrellas'),
      parrafo('La luz ya recorre los claros.'),
      boton('Volver a jugar', alJugar, 'boton-principal'),
    );
    esquinas(caja);
  }, 'final');
}
