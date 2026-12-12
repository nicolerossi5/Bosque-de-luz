/**
 * Diseñador de claros (solo para desarrollo). Prueba miles de tableros al azar y se queda
 * con el que mejor cumple el plan: dificultad justa, ambos cristales necesarios y obstáculos que importan.
 */
import type { ColorLuz, Direccion, Jugadora, Nivel, Pieza } from '../src/contrato';
import { analizar } from '../src/juego/solver';
import { frenaLuz, paso, trazarRayo } from '../src/juego/rayo';
import { bloqueaPaso } from '../src/juego/reglas';

export interface Plan {
  id: string;
  nombre: string;
  ancho: number;
  alto: number;
  piezas: Partial<Record<'roca' | 'arbusto' | 'agua' | 'hueco' | 'prisma' | 'espejo', number>>;
  filtros?: ColorLuz[];
  flores: (ColorLuz | null)[];
  optimo: [number, number];
  /** Tutorial: se puede ganar solo con el primer cristal (y sin inclinar si se pide). */
  tutorial?: 'caminar' | 'inclinar';
  intentos: number;
  semilla: number;
}

export type Rng = () => number;

export function rng(semilla: number): Rng {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIRS: Direccion[] = ['N', 'E', 'S', 'O'];

export function crear(plan: Plan, azar: Rng): Nivel | null {
  const libres: { x: number; y: number }[] = [];
  for (let y = 0; y < plan.alto; y += 1) for (let x = 0; x < plan.ancho; x += 1) libres.push({ x, y });
  const tomar = () => libres.splice(Math.floor(azar() * libres.length), 1)[0];
  const fuenteCasilla = tomar();
  const dirs = DIRS.filter((dir) => {
    const p = paso(dir);
    const nx = fuenteCasilla.x + p.x * 2;
    const ny = fuenteCasilla.y + p.y * 2;
    return nx >= 0 && ny >= 0 && nx < plan.ancho && ny < plan.alto;
  });
  if (dirs.length === 0) return null;
  const dir = dirs[Math.floor(azar() * dirs.length)];
  const piezas: Pieza[] = [];
  for (const [tipo, cuantas] of Object.entries(plan.piezas)) {
    for (let i = 0; i < (cuantas ?? 0); i += 1) {
      const c = tomar();
      if (tipo === 'espejo') piezas.push({ tipo: 'espejo', x: c.x, y: c.y, orientacion: azar() < 0.5 ? '/' : '\\' });
      else piezas.push({ tipo: tipo as 'roca', x: c.x, y: c.y });
    }
  }
  for (const color of plan.filtros ?? []) {
    const c = tomar();
    piezas.push({ tipo: 'filtro', x: c.x, y: c.y, color });
  }
  const flores = plan.flores.map((color) => {
    const c = tomar();
    return color ? { x: c.x, y: c.y, color } : { x: c.x, y: c.y };
  });
  const jugadoras: Jugadora[] = [0, 1].map(() => {
    const c = tomar();
    return { x: c.x, y: c.y, orientacion: azar() < 0.5 ? '/' : '\\' };
  });
  const p = paso(dir);
  if (frenaLuz(piezas, fuenteCasilla.x + p.x, fuenteCasilla.y + p.y)) return null;
  return {
    id: plan.id,
    nombre: plan.nombre,
    ancho: plan.ancho,
    alto: plan.alto,
    fuente: { ...fuenteCasilla, dir },
    jugadoras,
    piezas,
    flores,
  };
}

export const OBSTACULOS = new Set(['roca', 'arbusto', 'agua', 'hueco']);

/** Ningún cristal puede nacer encerrado: cada uno debe poder recorrer al menos estas casillas. */
export const CASILLAS_MINIMAS = 6;

/** Casillas que alcanza caminando cada cristal (con los demás quietos en su lugar). */
export function movilidad(nivel: Nivel): number[] {
  return nivel.jugadoras.map((cristal, indice) => {
    const otros = nivel.jugadoras.filter((_, k) => k !== indice);
    const vistos = new Set([`${cristal.x},${cristal.y}`]);
    const pila: [number, number][] = [[cristal.x, cristal.y]];
    while (pila.length > 0) {
      const [x, y] = pila.pop()!;
      for (const dir of DIRS) {
        const p = paso(dir);
        const nx = x + p.x;
        const ny = y + p.y;
        const id = `${nx},${ny}`;
        if (vistos.has(id) || bloqueaPaso(nivel, nx, ny) || otros.some((o) => o.x === nx && o.y === ny)) continue;
        vistos.add(id);
        pila.push([nx, ny]);
      }
    }
    return vistos.size;
  });
}

export function hayAtrapado(nivel: Nivel): boolean {
  return movilidad(nivel).some((casillas) => casillas < CASILLAS_MINIMAS);
}

export function sinPieza(nivel: Nivel, indice: number): Nivel {
  return { ...nivel, piezas: nivel.piezas.filter((_, i) => i !== indice) };
}

export const rechazos: Record<string, number> = {};
const rechazar = (motivo: string): null => {
  rechazos[motivo] = (rechazos[motivo] ?? 0) + 1;
  return null;
};

/** Puntúa un tablero; null si no cumple el plan. */
function puntuar(plan: Plan, nivel: Nivel): { puntos: number; optimo: number; detalle: string } | null {
  if (hayAtrapado(nivel)) return rechazar('cristal atrapado');
  const { optimo, ganadoras } = analizar(nivel);
  if (optimo === null) return rechazar('sin solución');
  if (optimo < plan.optimo[0]) return rechazar(`muy fácil (${optimo})`);
  if (optimo > plan.optimo[1]) return rechazar('muy largo');
  if (trazarRayo(nivel, nivel.piezas, nivel.jugadoras).floresIluminadas.length > 0) return rechazar('flor ya encendida');
  if (plan.tutorial) {
    const inclinar = plan.tutorial === 'inclinar';
    if (analizar(nivel, { moviles: [0], inclinar }).optimo === null) return null;
    if (inclinar && analizar(nivel, { inclinar: false }).optimo !== null) return null;
    return { puntos: -ganadoras, optimo, detalle: `ganadoras ${ganadoras}` };
  }
  if (analizar(nivel, { moviles: [0] }).optimo !== null) return rechazar('basta el cristal 1');
  if (analizar(nivel, { moviles: [1] }).optimo !== null) return rechazar('basta el cristal 2');
  let importan = 0;
  let total = 0;
  for (let i = 0; i < nivel.piezas.length; i += 1) {
    const pieza = nivel.piezas[i];
    const sin = analizar(sinPieza(nivel, i)).optimo;
    if (OBSTACULOS.has(pieza.tipo)) {
      total += 1;
      if (sin === null || sin < optimo) importan += 1;
    } else if (sin !== null) {
      return rechazar(`${pieza.tipo} sobra`);
    }
  }
  if (total > 0 && importan / total < 0.5) return rechazar('obstáculos de adorno');
  const puntos = optimo * 2 + importan * 3 - Math.log2(ganadoras + 1) * 2;
  return { puntos, optimo, detalle: `importan ${importan}/${total}, ganadoras ${ganadoras}` };
}

export function disenar(plan: Plan): { nivel: Nivel; detalle: string } | null {
  const azar = rng(plan.semilla);
  let mejor: { nivel: Nivel; puntos: number; detalle: string } | null = null;
  for (let i = 0; i < plan.intentos; i += 1) {
    const nivel = crear(plan, azar);
    if (!nivel) continue;
    const nota = puntuar(plan, nivel);
    if (!nota) continue;
    if (!mejor || nota.puntos > mejor.puntos) {
      mejor = { nivel: { ...nivel, movimientosOptimos: nota.optimo }, puntos: nota.puntos, detalle: `óptimo ${nota.optimo}, ${nota.detalle}` };
    }
  }
  return mejor && { nivel: mejor.nivel, detalle: mejor.detalle };
}
