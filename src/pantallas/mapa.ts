import type { Nivel } from '../contrato';
import { parrafo, tarjeta, titulo } from './comun';

export function mostrarMapa(
  lista: Nivel[],
  completados: ReadonlySet<string>,
  alElegir: (nivel: Nivel) => void,
): void {
  const caja = tarjeta();
  const niveles = document.createElement('div');
  niveles.className = 'lista-niveles';

  for (const nivel of lista) {
    const accion = document.createElement('button');
    accion.type = 'button';
    accion.className = 'nivel';
    const nombre = document.createElement('span');
    nombre.textContent = `${nivel.id}. ${nivel.nombre}`;
    accion.append(nombre);
    if (completados.has(nivel.id)) {
      const marca = document.createElement('span');
      marca.className = 'marca-resuelto';
      marca.textContent = 'Iluminado';
      accion.append(marca);
    }
    accion.addEventListener('click', () => alElegir(nivel));
    niveles.append(accion);
  }

  caja.append(titulo('Claros del bosque'), parrafo('Elige un nivel. Los resueltos conservan su luz.'), niveles);
}
