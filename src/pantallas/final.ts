import { boton, parrafo, presentar, titulo } from './comun';

export function mostrarFinal(estrellas: number, maximo: number, alJugar: () => void): void {
  presentar((caja) => {
    caja.append(
      titulo('El bosque ha despertado'),
      parrafo(`${estrellas} de ${maximo} estrellas`, 'total-estrellas'),
      parrafo('La luz ya recorre los claros.'),
      boton('Volver a jugar', alJugar, 'boton-principal'),
    );
  }, 'final');
}
