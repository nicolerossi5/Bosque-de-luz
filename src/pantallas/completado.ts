import { formatearTiempo } from '../formato';
import { divisor, esquinas } from './adornos';
import { boton, filaEstrellas, parrafo, presentar } from './comun';

export interface OpcionesCompletado {
  nombre: string;
  movimientos: number;
  segundos: number;
  estrellas: 1 | 2 | 3;
  haySiguiente: boolean;
  alSiguiente: () => void;
  alRepetir: () => void;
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
    caja.setAttribute('aria-label', 'Nivel completado');
    particulas(caja);
    const mov = opciones.movimientos === 1 ? '1 movimiento' : `${opciones.movimientos} movimientos`;
    const cifras = document.createElement('div');
    cifras.className = 'completado-cifras';
    cifras.append(parrafo(mov, 'cifras'), parrafo(`Tiempo ${formatearTiempo(opciones.segundos)}`, 'cifras'));
    caja.append(
      filaEstrellas(opciones.estrellas),
      parrafo(opciones.nombre, 'completado-nombre'),
      cifras,
      divisor(),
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
