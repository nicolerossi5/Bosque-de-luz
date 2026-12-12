import { formatearTiempo } from '../formato';
import { boton, parrafo, tarjeta, titulo } from './comun';

export interface OpcionesCompletado {
  nombre: string;
  movimientos: number;
  segundos: number;
  optimo?: number;
  bosqueCompleto: boolean;
  haySiguiente: boolean;
  alSiguiente: () => void;
  alMapa: () => void;
  alFinal: () => void;
}

export function mostrarNivelCompletado(opciones: OpcionesCompletado): void {
  const caja = tarjeta();
  const mov = opciones.movimientos === 1 ? '1 movimiento' : `${opciones.movimientos} movimientos`;
  const optimo = opciones.optimo === undefined ? '' : ` · se puede en ${opciones.optimo}`;
  caja.append(
    titulo('El claro despierta'),
    parrafo(`${opciones.nombre}. La luz encontró el camino.`),
    parrafo(`${mov}${optimo}`, 'cifras'),
    parrafo(`Tiempo ${formatearTiempo(opciones.segundos)}`, 'cifras'),
  );
  if (opciones.bosqueCompleto) {
    caja.append(boton('Ver el bosque', opciones.alFinal, 'boton-principal'));
  } else if (opciones.haySiguiente) {
    caja.append(boton('Siguiente claro', opciones.alSiguiente, 'boton-principal'));
  }
  caja.append(boton('Volver al mapa', opciones.alMapa, 'boton-fantasma'));
}
