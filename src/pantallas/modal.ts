import { esquinas } from './adornos';
import './modal.css';

export interface Confirmacion {
  titulo: string;
  texto: string[];
  aceptar: string;
  cancelar: string;
}

/** Pregunta con un modal; resuelve true solo si se pulsa el botón de aceptar. */
export function confirmar(opciones: Confirmacion): Promise<boolean> {
  return new Promise((resolver) => {
    const modal = document.createElement('dialog');
    modal.className = 'modal';
    modal.setAttribute('aria-labelledby', 'modal-titulo');
    const caja = document.createElement('div');
    caja.className = 'modal-caja';
    const icono = document.createElement('div');
    icono.className = 'modal-icono';
    icono.setAttribute('aria-hidden', 'true');
    icono.textContent = '☾';
    const titulo = document.createElement('h2');
    titulo.id = 'modal-titulo';
    titulo.textContent = opciones.titulo;
    caja.append(icono, titulo);
    for (const linea of opciones.texto) {
      const parrafo = document.createElement('p');
      parrafo.textContent = linea;
      caja.append(parrafo);
    }
    const botones = document.createElement('div');
    botones.className = 'modal-botones';
    const cancelar = document.createElement('button');
    cancelar.type = 'button';
    cancelar.className = 'boton-fantasma';
    cancelar.textContent = opciones.cancelar;
    const aceptar = document.createElement('button');
    aceptar.type = 'button';
    aceptar.className = 'boton-alerta';
    aceptar.textContent = opciones.aceptar;
    botones.append(cancelar, aceptar);
    caja.append(botones);
    esquinas(caja);
    modal.append(caja);

    let respuesta = false;
    cancelar.addEventListener('click', () => modal.close());
    aceptar.addEventListener('click', () => {
      respuesta = true;
      modal.close();
    });
    modal.addEventListener('click', (evento) => {
      if (evento.target === modal) modal.close();
    });
    modal.addEventListener('close', () => {
      modal.remove();
      resolver(respuesta);
    });
    document.body.append(modal);
    modal.showModal();
    cancelar.focus();
  });
}
