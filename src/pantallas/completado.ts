import { formatearTiempo } from '../formato';
import { divisor, esquinas } from './adornos';
import { boton, filaEstrellas, parrafo, presentar, titulo } from './comun';

export interface OpcionesCompletado {
  movimientos: number;
  segundos: number;
  estrellas: 1 | 2 | 3;
  haySiguiente: boolean;
  alSiguiente: () => void;
  alRepetir: () => void;
  alMapa: () => void;
}

export function mostrarNivelCompletado(opciones: OpcionesCompletado): void {
  presentar((caja) => {
    caja.setAttribute('aria-label', 'Nivel completado');
    const mov = opciones.movimientos === 1 ? '1 movimiento' : `${opciones.movimientos} movimientos`;
    const cifras = document.createElement('div');
    cifras.className = 'completado-cifras';
    cifras.append(parrafo(mov, 'cifras'), parrafo(`Tiempo ${formatearTiempo(opciones.segundos)}`, 'cifras'));
    caja.append(
      titulo('¡La luz vuelve al bosque!'),
      divisor(),
      filaEstrellas(opciones.estrellas),
      cifras,
    );
    if (opciones.haySiguiente) caja.append(boton('Siguiente nivel', opciones.alSiguiente, 'boton-principal'));
    const acciones = document.createElement('div');
    acciones.className = 'completado-acciones';
    acciones.append(
      boton('Repetir nivel', opciones.alRepetir, 'boton-fantasma'),
      boton('Volver al mapa', opciones.alMapa, opciones.haySiguiente ? 'boton-fantasma' : 'boton-principal'),
    );
    caja.append(acciones);
    esquinas(caja);
  }, 'completado');
}
