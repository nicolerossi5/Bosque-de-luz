import { dibujar } from './dibujo';
import { ajustarTamano, medir, prepararLienzo } from './geometria';
import { tocadaPorLuz, type Partida } from './partida';
import { anguloDe, pose, temblorDe, type GiroVisual, type Viaje } from './presencia';

export interface Vista {
  viaje: Viaje | null;
  giro: GiroVisual | null;
  temblorInicio: number;
}

export function pintarVista(
  canvas: HTMLCanvasElement,
  partida: Partida,
  ahora: number,
  vista: Vista,
  aperturaDe: (x: number, y: number) => number,
): Vista {
  ajustarTamano(canvas, partida.nivel.ancho, partida.nivel.alto);
  if (canvas.clientWidth < 2 || canvas.clientHeight < 2) return vista;
  const lugar = pose(vista.viaje, partida.jugadora.x, partida.jugadora.y, ahora);
  const giroVisual = anguloDe(vista.giro, partida.jugadora.orientacion, ahora);
  const sacudida = temblorDe(vista.temblorInicio, ahora);
  dibujar(prepararLienzo(canvas), {
    geo: medir(canvas, partida.nivel.ancho, partida.nivel.alto),
    nivel: partida.nivel,
    resultado: partida.resultado,
    ahora,
    aperturaDe,
    despiertas: new Set(partida.despiertas.map((flor) => `${flor.x},${flor.y}`)),
    jugadora: {
      x: lugar.x,
      y: lugar.y,
      angulo: giroVisual.angulo,
      temblor: sacudida.valor,
      tocada: tocadaPorLuz(partida),
    },
  });
  return { viaje: lugar.viaje, giro: giroVisual.giro, temblorInicio: sacudida.inicio };
}
