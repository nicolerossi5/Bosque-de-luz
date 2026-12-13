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
    if (evento.target instanceof Element && evento.target.closest('#control-sonido')) return;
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

  // Táctil: deslizar en cualquier parte del claro mueve el cristal; un toque corto (sin deslizar)
  // lo inclina. Con ratón se sigue pudiendo arrastrar para moverse, pero un clic no inclina.
  const zona = canvas.parentElement ?? canvas;
  let origen: { x: number; y: number; ms: number; tactil: boolean } | null = null;
  zona.addEventListener('pointerdown', (evento) => {
    if (evento.pointerType === 'mouse' && evento.button !== 0) return;
    if ((evento.target as Element).closest('button')) return;
    origen = { x: evento.clientX, y: evento.clientY, ms: performance.now(), tactil: evento.pointerType !== 'mouse' };
  });
  window.addEventListener('pointerup', (evento) => {
    if (!origen) return;
    const dx = evento.clientX - origen.x;
    const dy = evento.clientY - origen.y;
    const { ms, tactil } = origen;
    origen = null;
    if (!acciones.activo()) return;
    const distancia = Math.hypot(dx, dy);
    if (distancia < 12) {
      if (tactil && performance.now() - ms < 400) acciones.inclinar();
      return;
    }
    if (distancia < 28) return;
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
