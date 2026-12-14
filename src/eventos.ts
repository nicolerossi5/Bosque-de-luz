import type { Accion, EstadoTablero } from './contrato';

export interface EventosJuego {
  'nivel-completado': { nivelId: string; movimientos: number; segundos: number; acciones: Accion[] };
  /** Al cargar un nivel, al reiniciarlo y tras cada movimiento. */
  'tablero-cambio': EstadoTablero;
}

type Oyente<T> = (datos: T) => void;

const oyentes = new Map<keyof EventosJuego, Set<Oyente<never>>>();

export function emitir<K extends keyof EventosJuego>(nombre: K, datos: EventosJuego[K]): void {
  const lista = oyentes.get(nombre);
  if (!lista) return;
  for (const fn of [...lista]) {
    (fn as Oyente<EventosJuego[K]>)(datos);
  }
}

export function escuchar<K extends keyof EventosJuego>(
  nombre: K,
  fn: Oyente<EventosJuego[K]>,
): () => void {
  const lista = oyentes.get(nombre) ?? new Set<Oyente<never>>();
  oyentes.set(nombre, lista);
  lista.add(fn as Oyente<never>);
  return () => {
    lista.delete(fn as Oyente<never>);
  };
}
