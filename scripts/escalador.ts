/**
 * Búsqueda local para claros complejos: parte de un tablero con solución y mueve
 * una cosa a la vez, quedándose con los cambios que lo hacen más difícil y más justo.
 */
import type { Direccion, Nivel } from '../src/contrato';
import { analizar } from '../src/juego/solver';
import { frenaLuz, paso, trazarRayo } from '../src/juego/rayo';
import { crear, hayAtrapado, OBSTACULOS, rng, sinPieza, type Plan, type Rng } from './disenador';

interface Nota {
  suave: number;
  valido: boolean;
  optimo: number;
  detalle: string;
}

function notaDe(plan: Plan, nivel: Nivel, umbral: number): Nota | null {
  if (hayAtrapado(nivel)) return null;
  const { optimo, ganadoras } = analizar(nivel);
  if (optimo === null || optimo === 0) return null;
  if (trazarRayo(nivel, nivel.piezas, nivel.jugadoras).floresIluminadas.length > 0) return null;
  const obstaculos = nivel.piezas.filter((pieza) => OBSTACULOS.has(pieza.tipo)).length;
  let suave = Math.min(optimo, plan.optimo[1]) * 2 - Math.log2(ganadoras + 1) * 2;
  if (suave + obstaculos * 3 < umbral) return null;
  let valido = optimo >= plan.optimo[0] && optimo <= plan.optimo[1];
  for (const movil of [0, 1]) {
    if (analizar(nivel, { moviles: [movil] }).optimo !== null) {
      suave -= 12;
      valido = false;
    }
  }
  let importan = 0;
  for (let i = 0; i < nivel.piezas.length; i += 1) {
    const sin = analizar(sinPieza(nivel, i)).optimo;
    if (OBSTACULOS.has(nivel.piezas[i].tipo)) {
      if (sin === null || sin < optimo) importan += 1;
    } else if (sin !== null) {
      suave -= 10;
      valido = false;
    }
  }
  suave += importan * 3;
  if (obstaculos > 0 && importan / obstaculos < 0.5) valido = false;
  return { suave, valido, optimo, detalle: `óptimo ${optimo}, importan ${importan}/${obstaculos}, ganadoras ${ganadoras}` };
}

function ocupada(nivel: Nivel, x: number, y: number): boolean {
  return (
    (nivel.fuente.x === x && nivel.fuente.y === y) ||
    nivel.piezas.some((p) => p.x === x && p.y === y) ||
    nivel.flores.some((f) => f.x === x && f.y === y) ||
    nivel.jugadoras.some((j) => j.x === x && j.y === y)
  );
}

function casillaLibre(nivel: Nivel, azar: Rng): { x: number; y: number } {
  for (;;) {
    const x = Math.floor(azar() * nivel.ancho);
    const y = Math.floor(azar() * nivel.alto);
    if (!ocupada(nivel, x, y)) return { x, y };
  }
}

/** Copia el claro moviendo una sola cosa: la fuente, una pieza, una flor o un cristal. */
function mutar(nivel: Nivel, azar: Rng): Nivel | null {
  const copia: Nivel = structuredClone(nivel);
  const total = 1 + copia.piezas.length + copia.flores.length + copia.jugadoras.length;
  let elegido = Math.floor(azar() * total);
  const destino = casillaLibre(copia, azar);
  if (elegido === 0) {
    const dirs: Direccion[] = ['N', 'E', 'S', 'O'];
    copia.fuente = azar() < 0.5 ? { ...destino, dir: copia.fuente.dir } : { ...copia.fuente, dir: dirs[Math.floor(azar() * 4)] };
    const p = paso(copia.fuente.dir);
    const fx = copia.fuente.x + p.x;
    const fy = copia.fuente.y + p.y;
    if (fx < 0 || fy < 0 || fx >= copia.ancho || fy >= copia.alto || frenaLuz(copia.piezas, fx, fy)) return null;
    return copia;
  }
  elegido -= 1;
  if (elegido < copia.piezas.length) {
    const pieza = copia.piezas[elegido];
    // Un espejo fijo a veces se gira en su lugar en vez de mudarse.
    if (pieza.tipo === 'espejo' && azar() < 0.35) pieza.orientacion = pieza.orientacion === '/' ? '\\' : '/';
    else Object.assign(pieza, destino);
    return copia;
  }
  elegido -= copia.piezas.length;
  if (elegido < copia.flores.length) return Object.assign(copia.flores[elegido], destino) && copia;
  elegido -= copia.flores.length;
  const cristal = copia.jugadoras[elegido];
  if (azar() < 0.3) cristal.orientacion = cristal.orientacion === '/' ? '\\' : '/';
  else Object.assign(cristal, destino);
  return copia;
}

export function escalar(plan: Plan, pasos: number, reinicios: number): { nivel: Nivel; detalle: string } | null {
  const azar = rng(plan.semilla);
  let mejor: { nivel: Nivel; nota: Nota } | null = null;
  for (let r = 0; r < reinicios; r += 1) {
    let actual: { nivel: Nivel; nota: Nota } | null = null;
    while (!actual) {
      const nivel = crear(plan, azar);
      const nota = nivel && notaDe(plan, nivel, -Infinity);
      if (nivel && nota) actual = { nivel, nota };
    }
    for (let i = 0; i < pasos; i += 1) {
      const candidato = mutar(actual.nivel, azar);
      if (!candidato) continue;
      const nota = notaDe(plan, candidato, actual.nota.suave);
      if (!nota || nota.suave < actual.nota.suave) continue;
      actual = { nivel: candidato, nota };
      if (nota.valido && (!mejor || nota.suave > mejor.nota.suave)) {
        mejor = { nivel: { ...candidato, movimientosOptimos: nota.optimo }, nota };
        console.log(`  reinicio ${r + 1}, paso ${i}: ${nota.detalle}`);
      }
    }
  }
  return mejor && { nivel: mejor.nivel, detalle: mejor.nota.detalle };
}
