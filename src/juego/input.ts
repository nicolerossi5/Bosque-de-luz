import type { Direccion } from '../contrato';

const FLECHAS: Record<string, Direccion> = {
  ArrowUp: 'N',
  KeyW: 'N',
  w: 'N',
  W: 'N',
  ArrowDown: 'S',
  KeyS: 'S',
  s: 'S',
  S: 'S',
  ArrowLeft: 'O',
  KeyA: 'O',
  a: 'O',
  A: 'O',
  ArrowRight: 'E',
  KeyD: 'E',
  d: 'E',
  D: 'E',
};

function tecla(evento: KeyboardEvent): string {
  return FLECHAS[evento.code] ? evento.code : evento.key;
}

export interface Acciones {
  mover: (dir: Direccion) => void;
  inclinar: () => void;
  cambiar: () => void;
  deshacer: () => void;
  reiniciar: () => void;
  activo: () => boolean;
}

export function enlazarInput(canvas: HTMLCanvasElement, acciones: Acciones): void {
  window.addEventListener('keydown', (evento) => {
    if (!acciones.activo()) return;
    const dir = FLECHAS[tecla(evento)];
    if (dir) {
      evento.preventDefault();
      acciones.mover(dir);
      return;
    }
    if (evento.repeat) return;
    const pulsada = evento.code || evento.key;
    if (pulsada === 'Space' || pulsada === ' ') {
      evento.preventDefault();
      acciones.inclinar();
    } else if (pulsada === 'ShiftLeft' || pulsada === 'ShiftRight' || pulsada === 'Shift') {
      evento.preventDefault();
      acciones.cambiar();
    } else if (pulsada === 'KeyZ' || pulsada === 'z' || pulsada === 'Z') {
      evento.preventDefault();
      acciones.deshacer();
    } else if (pulsada === 'KeyR' || pulsada === 'r' || pulsada === 'R') {
      evento.preventDefault();
      acciones.reiniciar();
    }
  });

  let origen: { x: number; y: number } | null = null;
  canvas.addEventListener('pointerdown', (evento) => {
    if (evento.pointerType === 'mouse' && evento.button !== 0) return;
    origen = { x: evento.clientX, y: evento.clientY };
  });
  window.addEventListener('pointerup', (evento) => {
    if (!origen) return;
    const dx = evento.clientX - origen.x;
    const dy = evento.clientY - origen.y;
    origen = null;
    if (!acciones.activo() || Math.hypot(dx, dy) < 28) return;
    const horizontal = Math.abs(dx) > Math.abs(dy);
    acciones.mover(horizontal ? (dx > 0 ? 'E' : 'O') : dy > 0 ? 'S' : 'N');
  });
  window.addEventListener('pointercancel', () => {
    origen = null;
  });
  canvas.addEventListener('contextmenu', (evento) => evento.preventDefault());

  document.querySelectorAll<HTMLButtonElement>('#cruceta .flecha').forEach((boton) => {
    boton.addEventListener('pointerdown', (evento) => {
      evento.preventDefault();
      const dir = boton.dataset.dir;
      if (dir === 'N' || dir === 'E' || dir === 'S' || dir === 'O') acciones.mover(dir);
    });
  });
  document.getElementById('btn-inclinar')?.addEventListener('pointerdown', (evento) => {
    evento.preventDefault();
    acciones.inclinar();
  });
}
