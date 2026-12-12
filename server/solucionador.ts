// Encuentra la forma más corta de despertar todas las flores desde el estado actual.
// Usa EXACTAMENTE las mismas reglas que el juego (src/juego), así las pistas nunca mienten.
import type { Direccion, Jugadora, Nivel } from '../src/contrato';
import { trazarRayo } from '../src/juego/rayo';
import { bloqueaPaso, casillaHacia } from '../src/juego/reglas';
import { alternarOrientacion } from '../src/juego/piezas';

export type Accion = Direccion | 'inclinar' | 'cambiar';

export interface Solucion {
  resoluble: boolean;
  acciones: Accion[];
  /** Cómo deben quedar los cristales al final. */
  final: Jugadora[];
}

const MAX_ESTADOS = 300_000;
const DIRECCIONES: Direccion[] = ['N', 'E', 'S', 'O'];

interface Estado {
  jugadoras: Jugadora[];
  activa: number;
}

const clave = (e: Estado) => `${e.activa}|${e.jugadoras.map((j) => `${j.x},${j.y},${j.orientacion}`).join(';')}`;

export function ganado(nivel: Nivel, jugadoras: Jugadora[]): boolean {
  const { floresIluminadas } = trazarRayo(nivel, nivel.piezas, jugadoras);
  return nivel.flores.length > 0 && floresIluminadas.length === nivel.flores.length;
}

function siguientes(nivel: Nivel, e: Estado): Array<[Accion, Estado]> {
  const res: Array<[Accion, Estado]> = [];
  const actual = e.jugadoras[e.activa];
  for (const dir of DIRECCIONES) {
    const destino = casillaHacia(actual.x, actual.y, dir);
    const ocupada = e.jugadoras.some((j, i) => i !== e.activa && j.x === destino.x && j.y === destino.y);
    if (bloqueaPaso(nivel, destino.x, destino.y) || ocupada) continue;
    const jugadoras = e.jugadoras.map((j, i) => (i === e.activa ? { ...j, x: destino.x, y: destino.y } : j));
    res.push([dir, { jugadoras, activa: e.activa }]);
  }
  const giradas = e.jugadoras.map((j, i) => (i === e.activa ? { ...j, orientacion: alternarOrientacion(j.orientacion) } : j));
  res.push(['inclinar', { jugadoras: giradas, activa: e.activa }]);
  if (e.jugadoras.length > 1) res.push(['cambiar', { jugadoras: e.jugadoras, activa: (e.activa + 1) % e.jugadoras.length }]);
  return res;
}

/** Búsqueda en anchura: el primer estado ganador que encuentra usa la menor cantidad de acciones. */
export function resolver(nivel: Nivel, inicio: Estado): Solucion {
  if (ganado(nivel, inicio.jugadoras)) return { resoluble: true, acciones: [], final: inicio.jugadoras };

  const previo = new Map<string, { desde: string; accion: Accion; estado: Estado } | null>([[clave(inicio), null]]);
  const cola: Estado[] = [inicio];

  for (let i = 0; i < cola.length && previo.size < MAX_ESTADOS; i++) {
    const e = cola[i];
    for (const [accion, s] of siguientes(nivel, e)) {
      const k = clave(s);
      if (previo.has(k)) continue;
      previo.set(k, { desde: clave(e), accion, estado: s });
      if (ganado(nivel, s.jugadoras)) {
        const acciones: Accion[] = [];
        for (let paso = previo.get(k); paso; paso = previo.get(paso.desde)) acciones.unshift(paso.accion);
        return { resoluble: true, acciones, final: s.jugadoras };
      }
      cola.push(s);
    }
  }
  return { resoluble: false, acciones: [], final: [] };
}
