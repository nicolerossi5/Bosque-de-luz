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

function particulas(avanzar: HTMLButtonElement): void {
  const capa = document.createElement('div');
  capa.className = 'particulas';
  capa.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 10; i += 1) {
    const mota = document.createElement('span');
    mota.style.left = `${6 + ((i * 47) % 88)}%`;
    mota.style.animationDelay = `${(i % 5) * 0.12}s`;
    mota.style.animationDuration = `${1.4 + (i % 4) * 0.2}s`;
    capa.append(mota);
  }
  avanzar.append(capa);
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
    if (opciones.haySiguiente) {
      const avanzar = boton('Siguiente nivel', opciones.alSiguiente, 'boton-principal boton-con-particulas');
      particulas(avanzar);
      caja.append(avanzar);
    }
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
