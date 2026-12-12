/**
 * Progreso en este dispositivo. La nube reemplazará este módulo;
 * el resto del juego solo entra por cargarProgreso y guardarProgreso.
 */
export interface Progreso {
  completados: string[];
  estrellas: Record<string, number>;
}

const CLAVE = 'bosque-de-luz.progreso';

function vacio(): Progreso {
  return { completados: [], estrellas: {} };
}

export function cargarProgreso(): Progreso {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return vacio();
    const dato = JSON.parse(crudo) as { completados?: unknown; estrellas?: unknown };
    const completados = Array.isArray(dato.completados)
      ? [...new Set(dato.completados.filter((id): id is string => typeof id === 'string'))]
      : [];
    const estrellas: Record<string, number> = {};
    if (dato.estrellas && typeof dato.estrellas === 'object') {
      for (const [id, valor] of Object.entries(dato.estrellas)) {
        if (valor === 1 || valor === 2 || valor === 3) estrellas[id] = valor;
      }
    }
    return { completados, estrellas };
  } catch (error) {
    console.error('No se pudo leer el progreso', error);
    return vacio();
  }
}

export function guardarProgreso(progreso: Progreso): void {
  localStorage.setItem(
    CLAVE,
    JSON.stringify({ completados: [...progreso.completados], estrellas: { ...progreso.estrellas } }),
  );
}

/** 3 si llega al óptimo, 2 si no se pasa de la mitad de más, 1 si no. Sin óptimo, 3. */
export function estrellasDe(movimientos: number, optimo: number | undefined): 1 | 2 | 3 {
  if (optimo === undefined || optimo <= 0) return 3;
  if (movimientos <= optimo) return 3;
  if (movimientos <= Math.ceil(optimo * 1.5)) return 2;
  return 1;
}
