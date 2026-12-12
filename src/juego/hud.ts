import { formatearTiempo } from '../formato';

export function pintarHud(nombreNivel: string, movimientos: number, segundos: number): void {
  const nombre = document.getElementById('hud-nombre');
  const mov = document.getElementById('hud-movimientos');
  const tiempo = document.getElementById('hud-tiempo');
  if (nombre) nombre.textContent = nombreNivel;
  if (mov) mov.textContent = movimientos === 1 ? '1 movimiento' : `${movimientos} movimientos`;
  if (tiempo) tiempo.textContent = `Tiempo ${formatearTiempo(segundos)}`;
}
