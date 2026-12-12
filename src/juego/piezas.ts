import type { Pieza } from '../contrato';

export type Espejo = Extract<Pieza, { tipo: 'espejo' }>;

export function copiarPiezas(piezas: Pieza[]): Pieza[] {
  return piezas.map((pieza) => ({ ...pieza }));
}

export function piezaEn(piezas: Pieza[], x: number, y: number): Pieza | undefined {
  return piezas.find((pieza) => pieza.x === x && pieza.y === y);
}

export function alternarOrientacion(orientacion: '/' | '\\'): '/' | '\\' {
  return orientacion === '/' ? '\\' : '/';
}

/**
 * Barra vertical, girada en el canvas (la Y crece hacia abajo).
 * '/' queda de abajo-izquierda a arriba-derecha.
 * '\\' queda de arriba-izquierda a abajo-derecha.
 */
export function anguloEspejo(orientacion: '/' | '\\'): number {
  return orientacion === '/' ? Math.PI / 4 : -Math.PI / 4;
}

export function esEspejoGiratorio(pieza: Pieza): pieza is Espejo {
  return pieza.tipo === 'espejo' && pieza.fija !== true;
}
