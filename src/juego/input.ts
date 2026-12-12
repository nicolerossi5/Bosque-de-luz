export function enlazarInput(
  canvas: HTMLCanvasElement,
  alCelda: (x: number, y: number) => void,
  celdaDesde: (px: number, py: number) => { x: number; y: number } | null,
  puedeGirar: (x: number, y: number) => boolean,
): void {
  const local = (evento: PointerEvent): { px: number; py: number } => {
    const rect = canvas.getBoundingClientRect();
    return { px: evento.clientX - rect.left, py: evento.clientY - rect.top };
  };

  canvas.addEventListener('pointerdown', (evento) => {
    if (evento.pointerType === 'mouse' && evento.button !== 0) return;
    evento.preventDefault();
    const { px, py } = local(evento);
    const celda = celdaDesde(px, py);
    if (celda) alCelda(celda.x, celda.y);
  }, { passive: false });

  canvas.addEventListener('pointermove', (evento) => {
    const { px, py } = local(evento);
    const celda = celdaDesde(px, py);
    canvas.style.cursor = celda && puedeGirar(celda.x, celda.y) ? 'pointer' : 'default';
  });

  canvas.addEventListener('contextmenu', (evento) => evento.preventDefault());
}
