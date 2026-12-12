import { boton, parrafo, tarjeta, titulo } from './comun';

export function mostrarFinal(alMapa: () => void, alEmpezar: () => void): void {
  const caja = tarjeta();
  caja.append(
    titulo('El bosque respira'),
    parrafo('Las flores devolvieron el color. La luz ya no se pierde entre los troncos.'),
    boton('Volver al mapa', alMapa, 'boton-principal'),
    boton('Recorrer otra vez', alEmpezar, 'boton-fantasma'),
  );
}
