import type { Flor } from '../contrato';
import { duracionFlor } from './presencia';

const brotes = new Map<string, number>();

export function limpiarBrotes(): void {
  brotes.clear();
}

export function sincronizarBrotes(flores: Flor[], ahora: number): void {
  const vivas = new Set(flores.map((flor) => `${flor.x},${flor.y}`));
  for (const clave of brotes.keys()) {
    if (!vivas.has(clave)) brotes.delete(clave);
  }
  for (const flor of flores) {
    const clave = `${flor.x},${flor.y}`;
    if (!brotes.has(clave)) brotes.set(clave, ahora);
  }
}

export function aperturaDeFlor(x: number, y: number, ahora: number): number {
  const inicio = brotes.get(`${x},${y}`);
  if (inicio === undefined) return 0;
  return Math.max(0, Math.min(1, (ahora - inicio) / duracionFlor));
}
