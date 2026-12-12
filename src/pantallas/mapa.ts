import type { Nivel } from '../contrato';
import type { Progreso } from '../juego/progreso';
import { filaEstrellas, parrafo, presentar, titulo } from './comun';

type EstadoClaro = 'hecho' | 'listo' | 'apagado';

function estadoDe(lista: Nivel[], progreso: Progreso, indice: number): EstadoClaro {
  const nivel = lista[indice];
  if (!nivel) return 'apagado';
  if (progreso.completados.includes(nivel.id)) return 'hecho';
  const anterior = lista[indice - 1];
  if (!anterior || progreso.completados.includes(anterior.id)) return 'listo';
  return 'apagado';
}

function posiciones(total: number): { x: number; y: number }[] {
  return Array.from({ length: total }, (_, indice) => {
    const t = total <= 1 ? 0.5 : indice / (total - 1);
    return { x: 50 + Math.sin(t * Math.PI * 2.15) * 24, y: 8 + t * 84 };
  });
}

export function mostrarMapa(
  lista: Nivel[],
  progreso: Progreso,
  alElegir: (nivel: Nivel) => void,
  alEmpezarDeCero: () => void,
): void {
  presentar((caja) => {
    const senda = document.createElement('div');
    senda.className = 'senda';
    senda.style.height = `${Math.max(560, lista.length * 108)}px`;
    const puntos = posiciones(lista.length);
    const trazo = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    trazo.setAttribute('class', 'senda-linea');
    trazo.setAttribute('viewBox', '0 0 100 100');
    trazo.setAttribute('preserveAspectRatio', 'none');
    trazo.setAttribute('aria-hidden', 'true');
    const camino = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    camino.setAttribute('d', puntos.map((punto, i) => `${i === 0 ? 'M' : 'L'} ${punto.x} ${punto.y}`).join(' '));
    trazo.append(camino);
    senda.append(trazo);

    lista.forEach((nivel, indice) => {
      const estado = estadoDe(lista, progreso, indice);
      const punto = puntos[indice];
      if (!punto) return;
      const claro = document.createElement('button');
      claro.type = 'button';
      claro.className = `claro claro-${estado}`;
      claro.style.left = `${punto.x}%`;
      claro.style.top = `${punto.y}%`;
      claro.disabled = estado === 'apagado';
      const numero = document.createElement('span');
      numero.className = 'claro-numero';
      numero.textContent = nivel.id;
      const nombre = document.createElement('span');
      nombre.className = 'claro-nombre';
      nombre.textContent = nivel.nombre;
      claro.append(numero, nombre);
      if (estado === 'hecho') {
        const ganadas = progreso.estrellas[nivel.id] ?? 3;
        claro.append(filaEstrellas(ganadas));
      }
      if (estado !== 'apagado') claro.addEventListener('click', () => alElegir(nivel));
      senda.append(claro);
    });

    const aviso = parrafo('');
    aviso.hidden = true;
    const reinicio = document.createElement('button');
    reinicio.type = 'button';
    reinicio.className = 'boton-fantasma';
    reinicio.textContent = 'Empezar de cero';
    let confirmando = false;
    reinicio.addEventListener('click', () => {
      if (confirmando) {
        alEmpezarDeCero();
        return;
      }
      confirmando = true;
      aviso.hidden = false;
      aviso.textContent = 'Se apagará el bosque y se perderán las estrellas.';
      reinicio.textContent = 'Sí, empezar de cero';
    });

    caja.append(titulo('Mapa del bosque'), parrafo('El siguiente claro late. Los demás esperan su luz.'), aviso, reinicio, senda);
  }, 'mapa');
}
