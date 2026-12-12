import { dibujar } from './dibujo';
import { ajustarTamano, medir, prepararLienzo } from './geometria';
import { anguloEspejo } from './piezas';
import { cristalActivo, tocadaPorLuz, type Partida } from './partida';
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
  const actual = cristalActivo(partida);
  const lugar = pose(vista.viaje, actual.x, actual.y, ahora);
  const giroVisual = anguloDe(vista.giro, actual.orientacion, ahora);
  const sacudida = temblorDe(vista.temblorInicio, ahora);
  dibujar(prepararLienzo(canvas), {
    geo: medir(canvas, partida.nivel.ancho, partida.nivel.alto),
    nivel: partida.nivel,
    resultado: partida.resultado,
    ahora,
    aperturaDe,
    despiertas: new Set(partida.despiertas.map((flor) => `${flor.x},${flor.y}`)),
    cristales: partida.jugadoras.map((jugadora, indice) => {
      const cara = indice === partida.activa;
      return {
        x: cara ? lugar.x : jugadora.x,
        y: cara ? lugar.y : jugadora.y,
        angulo: cara ? giroVisual.angulo : anguloEspejo(jugadora.orientacion),
        temblor: cara ? sacudida.valor : 0,
        tocada: tocadaPorLuz(partida, jugadora.x, jugadora.y),
        cara,
      };
    }),
  });
  return { viaje: lugar.viaje, giro: giroVisual.giro, temblorInicio: sacudida.inicio };
}
