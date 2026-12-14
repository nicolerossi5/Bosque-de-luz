// Quién juega: un identificador al azar (no es una cuenta) y el nombre que se muestra en el ranking.
// Todo se guarda solo en este navegador.

const CLAVE_ID = 'lumara:jugador';
const CLAVE_NOMBRE = 'lumara:nombre';
const CLAVE_OMITIDO = 'lumara:sin-nombre';

function leer(clave: string): string | null {
  try { return localStorage.getItem(clave); } catch { return null; }
}

function escribir(clave: string, valor: string | null): void {
  try {
    if (valor === null) localStorage.removeItem(clave);
    else localStorage.setItem(clave, valor);
  } catch { /* navegación privada: se juega igual, sin recordar */ }
}

export function idJugador(): string {
  let id = leer(CLAVE_ID);
  if (!id || !/^[a-z0-9-]{8,40}$/i.test(id)) {
    id = crypto.randomUUID?.() ?? `j-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    escribir(CLAVE_ID, id);
  }
  return id;
}

export function nombreJugador(): string | null {
  return leer(CLAVE_NOMBRE);
}

/** Revisión rápida en el navegador; el servidor vuelve a revisar (y filtra groserías). */
export function nombreValido(nombre: string): string | null {
  const limpio = nombre.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (limpio.length < 2) return null;
  if (limpio.length > 16) return null;
  if (!/^[\p{L}\p{N} _-]+$/u.test(limpio)) return null;
  return limpio;
}

export function guardarNombre(nombre: string): void {
  escribir(CLAVE_NOMBRE, nombre);
  escribir(CLAVE_OMITIDO, null);
}

/** "Ahora no": no se vuelve a preguntar en cada partida (se puede poner luego desde el ranking). */
export function omitirNombre(): void {
  escribir(CLAVE_OMITIDO, '1');
}

export function debePreguntarNombre(): boolean {
  return !nombreJugador() && leer(CLAVE_OMITIDO) !== '1';
}

/** Alguien nuevo (la bienvenida): identificador nuevo, para no mezclar sus marcas con las de otra persona. */
export function nuevaJugadora(): void {
  escribir(CLAVE_ID, null);
  escribir(CLAVE_NOMBRE, null);
  escribir(CLAVE_OMITIDO, null);
}
