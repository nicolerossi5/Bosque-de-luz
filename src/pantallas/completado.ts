import { formatearTiempo } from '../formato';
import { divisor, esquinas } from './adornos';
import { boton, filaEstrellas, parrafo, presentar, titulo } from './comun';

export interface OpcionesCompletado {
  nombre: string;
  movimientos: number;
  segundos: number;
  estrellas: 1 | 2 | 3;
  haySiguiente: boolean;
  alSiguiente: () => void;
  alMapa: () => void;
}

function particulas(caja: HTMLElement): void {
  const capa = document.createElement('div');
  capa.className = 'particulas';
  capa.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 18; i += 1) {
    const mota = document.createElement('span');
    mota.style.left = `${6 + ((i * 47) % 88)}%`;
    mota.style.animationDelay = `${(i % 7) * 0.18}s`;
    mota.style.animationDuration = `${2.2 + (i % 5) * 0.35}s`;
    capa.append(mota);
  }
  caja.append(capa);
}

export function mostrarNivelCompletado(opciones: OpcionesCompletado): void {
  presentar((caja) => {
    particulas(caja);
    const mov = opciones.movimientos === 1 ? '1 movimiento' : `${opciones.movimientos} movimientos`;
    caja.append(
      titulo('¡La luz vuelve al bosque!'),
      divisor(),
      filaEstrellas(opciones.estrellas),
      parrafo(opciones.nombre),
      parrafo(mov, 'cifras'),
      parrafo(`Tiempo ${formatearTiempo(opciones.segundos)}`, 'cifras'),
    );
    if (opciones.haySiguiente) caja.append(boton('Siguiente nivel', opciones.alSiguiente, 'boton-principal'));
    caja.append(boton('Volver al mapa', opciones.alMapa, opciones.haySiguiente ? 'boton-fantasma' : 'boton-principal'));
    esquinas(caja);
  }, 'completado');
}
