// Ranking de Lumara: por claro (menos movimientos; el tiempo desempata) y general ("Guardianes de
// Lumara": más claros resueltos, luego menos movimientos en total, luego menos tiempo).
// Para que sea justo, el juego manda la LISTA DE JUGADAS y aquí se vuelven a jugar con las mismas
// reglas del juego (src/juego/partida.ts): solo cuenta si de verdad despiertan todas las flores,
// y los movimientos los calcula el servidor, no el navegador.
import type { Accion, Nivel } from '../src/contrato';
import { cambiarCristal, crearPartida, inclinarJugadora, moverJugadora } from '../src/juego/partida';
import { niveles } from '../src/niveles';
import { guardarMarca, marcasDelClaro, type Marca } from './memoria';

const ACCIONES_VALIDAS = new Set<Accion>(['N', 'E', 'S', 'O', 'I', 'C']);
const MAX_ACCIONES = 400;
const MAX_SEGUNDOS = 24 * 3600;
const PUESTOS = 10;

// Palabras que no pueden aparecer en un nombre público (lista corta, sin acentos ni mayúsculas).
const PROHIBIDAS = [
  'puta', 'puto', 'pendej', 'verga', 'mierda', 'culo', 'coño', 'cono', 'chinga', 'cabron', 'joto',
  'maric', 'zorra', 'perra', 'nazi', 'hitler', 'fuck', 'shit', 'bitch', 'dick', 'cock', 'pussy', 'cunt',
  'nigg', 'sexo', 'porn', 'idiota', 'estupid', 'imbecil', 'polla', 'teta', 'pene', 'vagina',
];

/** Limpia y valida un nombre público: 2 a 16 letras, números, espacios, guion o guion bajo. */
export function limpiarNombre(crudo: unknown): string | null {
  if (typeof crudo !== 'string') return null;
  const nombre = crudo.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (nombre.length < 2 || nombre.length > 16) return null;
  if (!/^[\p{L}\p{N} _-]+$/u.test(nombre)) return null;
  const plano = nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ]/g, '')
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's');
  if (PROHIBIDAS.some((mala) => plano.includes(mala))) return null;
  return nombre;
}

function esIdJugador(id: unknown): id is string {
  return typeof id === 'string' && /^[a-z0-9-]{8,40}$/i.test(id);
}

/** Vuelve a jugar las jugadas en el servidor. Devuelve los movimientos si resuelven el claro. */
export function comprobarJugadas(nivel: Nivel, acciones: unknown): number | null {
  if (!Array.isArray(acciones) || acciones.length === 0 || acciones.length > MAX_ACCIONES) return null;
  const partida = crearPartida(nivel);
  for (const accion of acciones) {
    if (!ACCIONES_VALIDAS.has(accion)) return null;
    if (partida.completada) return null; // jugadas de más después de ganar: algo no cuadra
    const resultado = accion === 'I' ? inclinarJugadora(partida) : accion === 'C' ? cambiarCristal(partida) : moverJugadora(partida, accion);
    if (resultado === 'bloqueado' || resultado === 'vacio') return null;
  }
  return partida.completada ? partida.movimientos : null;
}

export interface PuestoPublico {
  puesto: number;
  nombre: string;
  movimientos: number;
  segundos: number;
  tuyo: boolean;
}

function ordenarMarcas(a: Marca, b: Marca): number {
  return a.movimientos - b.movimientos || a.segundos - b.segundos || a.fecha - b.fecha;
}

/** Los mejores del claro y, si no está entre ellos, el puesto de la jugadora. */
export async function rankingDelClaro(nivelId: string, jugador?: string) {
  const marcas = (await marcasDelClaro(nivelId)).sort(ordenarMarcas);
  const publico = (m: Marca, i: number): PuestoPublico => ({
    puesto: i + 1, nombre: m.nombre, movimientos: m.movimientos, segundos: m.segundos, tuyo: m.jugador === jugador,
  });
  const mejores = marcas.slice(0, PUESTOS).map(publico);
  const indice = jugador ? marcas.findIndex((m) => m.jugador === jugador) : -1;
  const tuPuesto = indice >= PUESTOS ? publico(marcas[indice], indice) : null;
  return { nivelId, total: marcas.length, mejores, tuPuesto };
}

/** "Guardianes de Lumara": suma de todos los claros por jugadora. */
export async function rankingGeneral(jugador?: string) {
  const porJugador = new Map<string, { nombre: string; claros: number; movimientos: number; segundos: number; fecha: number }>();
  const listas = await Promise.all(niveles.map((n) => marcasDelClaro(n.id)));
  for (const lista of listas) {
    for (const m of lista) {
      const suma = porJugador.get(m.jugador) ?? { nombre: m.nombre, claros: 0, movimientos: 0, segundos: 0, fecha: 0 };
      suma.claros += 1;
      suma.movimientos += m.movimientos;
      suma.segundos += m.segundos;
      if (m.fecha >= suma.fecha) { suma.fecha = m.fecha; suma.nombre = m.nombre; } // el nombre más reciente
      porJugador.set(m.jugador, suma);
    }
  }
  const todos = [...porJugador.entries()]
    .sort(([, a], [, b]) => b.claros - a.claros || a.movimientos - b.movimientos || a.segundos - b.segundos);
  const publico = ([id, s]: (typeof todos)[number], i: number) => ({
    puesto: i + 1, nombre: s.nombre, claros: s.claros, movimientos: s.movimientos, segundos: s.segundos, tuyo: id === jugador,
  });
  const mejores = todos.slice(0, PUESTOS).map(publico);
  const indice = jugador ? todos.findIndex(([id]) => id === jugador) : -1;
  return { total: todos.length, totalClaros: niveles.length, mejores, tuPuesto: indice >= PUESTOS ? publico(todos[indice], indice) : null };
}

export type ResultadoGuardar =
  | { ok: true; movimientos: number; puesto: number; total: number; mejoro: boolean }
  | { ok: false; error: string };

/** Guarda una partida resuelta si es la mejor marca de esa jugadora en ese claro. */
export async function guardarResultado(datos: {
  nivelId?: unknown; jugador?: unknown; nombre?: unknown; acciones?: unknown; segundos?: unknown;
}): Promise<ResultadoGuardar> {
  const nivel = niveles.find((n) => n.id === datos.nivelId);
  if (!nivel) return { ok: false, error: 'Ese claro no existe.' };
  if (!esIdJugador(datos.jugador)) return { ok: false, error: 'Falta tu identificador.' };
  const nombre = limpiarNombre(datos.nombre);
  if (!nombre) return { ok: false, error: 'Ese nombre no se puede usar en el ranking.' };
  const segundos = Number(datos.segundos);
  if (!Number.isInteger(segundos) || segundos < 1 || segundos > MAX_SEGUNDOS) return { ok: false, error: 'Tiempo no válido.' };
  const movimientos = comprobarJugadas(nivel, datos.acciones);
  if (movimientos === null) return { ok: false, error: 'Esas jugadas no resuelven el claro.' };

  const mejoro = await guardarMarca({ nivelId: nivel.id, jugador: datos.jugador, nombre, movimientos, segundos, fecha: Date.now() });
  const { mejores, tuPuesto, total } = await rankingDelClaro(nivel.id, datos.jugador);
  const puesto = mejores.find((p) => p.tuyo)?.puesto ?? tuPuesto?.puesto ?? total;
  return { ok: true, movimientos, puesto, total, mejoro };
}
