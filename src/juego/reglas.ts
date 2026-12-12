import type { Direccion, Nivel } from '../contrato';
import { piezaEn } from './piezas';
import { paso } from './rayo';

export function fueraDeTablero(nivel: Pick<Nivel, 'ancho' | 'alto'>, x: number, y: number): boolean {
  return x < 0 || y < 0 || x >= nivel.ancho || y >= nivel.alto;
}

/** Rocas, arbustos, agua, huecos, espejos, flores y la fuente impiden caminar. */
export function bloqueaPaso(nivel: Nivel, x: number, y: number): boolean {
  if (fueraDeTablero(nivel, x, y)) return true;
  if (nivel.fuente.x === x && nivel.fuente.y === y) return true;
  if (nivel.flores.some((flor) => flor.x === x && flor.y === y)) return true;
  return piezaEn(nivel.piezas, x, y) !== undefined;
}

export function casillaHacia(x: number, y: number, dir: Direccion): { x: number; y: number } {
  const avance = paso(dir);
  return { x: x + avance.x, y: y + avance.y };
}
