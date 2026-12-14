// Pantalla del ranking: a la izquierda, tarjetas para elegir (Guardianes de Lumara y cada claro
// con el pedazo del bosque que ilumina); a la derecha, el tablero de puestos con podio.
import './ranking.css';
import type { Nivel } from '../contrato';
import { formatearTiempo } from '../formato';
import { boton, filaEstrellas, parrafo, presentar } from '../pantallas/comun';
import { encabezado } from '../pantallas/adornos';
import { leerRanking, type Puesto, type Tabla } from './api';
import { campoNombre } from './campo-nombre';
import { nombreJugador } from './jugador';
import { pedazoDelBosque } from '../mundo/bosque';

const CORONA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 3.5L12 5l4.5 6.5L21 8l-2 10H5z" /><path d="M5 21h14" /></svg>';

function fila(p: Puesto, general: boolean): HTMLLIElement {
  const li = document.createElement('li');
  li.className = `ranking-fila${p.tuyo ? ' tuya' : ''}${p.puesto <= 3 ? ` podio podio-${p.puesto}` : ''}`;
  const puesto = document.createElement('span');
  puesto.className = 'ranking-puesto';
  puesto.textContent = String(p.puesto);
  const nombre = document.createElement('span');
  nombre.className = 'ranking-nombre';
  nombre.textContent = p.nombre;
  if (p.tuyo) {
    const tu = document.createElement('small');
    tu.textContent = 'tú';
    nombre.append(tu);
  }
  const datos = document.createElement('span');
  datos.className = 'ranking-datos';
  const movs = document.createElement('b');
  movs.textContent = `${p.movimientos}`;
  datos.append(movs, ` mov. · ${formatearTiempo(p.segundos)}`);
  if (general) {
    const claros = document.createElement('span');
    claros.className = 'ranking-claros';
    claros.textContent = `${p.claros}/10 claros`;
    datos.prepend(claros);
  }
  li.append(puesto, nombre, datos);
  return li;
}

function pintarTabla(lugar: HTMLElement, tabla: Tabla, general: boolean): void {
  lugar.replaceChildren();
  if (tabla.mejores.length === 0) {
    const vacio = document.createElement('div');
    vacio.className = 'ranking-vacio';
    vacio.innerHTML = '<span class="luces-dormidas" aria-hidden="true"><i></i><i></i><i></i></span>';
    vacio.append(parrafo(general
      ? 'Aún nadie ha devuelto la luz al bosque. ¡Puedes ser la primera!'
      : 'Este claro todavía no recuerda ningún nombre. ¡Sé la primera luz!'));
    lugar.append(vacio);
    return;
  }
  const lista = document.createElement('ol');
  lista.className = 'ranking-lista';
  lista.append(...tabla.mejores.map((p) => fila(p, general)));
  if (tabla.tuPuesto) {
    const separador = document.createElement('li');
    separador.className = 'ranking-separador';
    separador.setAttribute('aria-hidden', 'true');
    separador.textContent = '· · ·';
    lista.append(separador, fila(tabla.tuPuesto, general));
  }
  lugar.append(lista);
}

export function mostrarRanking(
  niveles: Nivel[],
  estrellas: Record<string, number>,
  alVolver: () => void,
  claroInicial?: string,
): void {
  presentar((caja) => {
    let elegido = claroInicial ?? '';

    // ----- Tarjetas para elegir -----
    const guardianes = document.createElement('button');
    guardianes.type = 'button';
    guardianes.className = 'ranking-carta carta-guardianes';
    guardianes.innerHTML = `<span class="carta-corona">${CORONA}</span><span class="carta-texto"><b>Guardianes de Lumara</b><small>Quienes más claros iluminaron</small></span>`;
    guardianes.addEventListener('click', () => elegir(''));

    const rejilla = document.createElement('div');
    rejilla.className = 'ranking-rejilla';
    const cartas = niveles.map((nivel, i) => {
      const carta = document.createElement('button');
      carta.type = 'button';
      carta.className = 'ranking-carta carta-claro';
      carta.setAttribute('aria-label', `Claro ${i + 1}: ${nivel.nombre}`);
      // El pedazo del bosque que ilumina este claro: a color si ya se resolvió, apagado si no.
      const ganadas = estrellas[nivel.id] ?? 0;
      const pedazo = pedazoDelBosque(i, ganadas > 0);
      const marco = document.createElement('span');
      marco.className = `carta-marco${ganadas > 0 ? ' iluminada' : ''}`;
      Object.assign(marco.style, { backgroundImage: pedazo.imagen, backgroundSize: pedazo.tamano, backgroundPosition: pedazo.posicion });
      const numero = document.createElement('span');
      numero.className = 'carta-numero';
      numero.textContent = String(i + 1);
      marco.append(numero);
      const nombre = document.createElement('span');
      nombre.className = 'carta-nombre';
      nombre.textContent = nivel.nombre;
      carta.append(marco, nombre);
      carta.append(ganadas > 0 ? filaEstrellas(ganadas) : parrafo('Por iluminar', 'carta-pendiente'));
      carta.addEventListener('click', () => elegir(nivel.id));
      return carta;
    });
    rejilla.append(...cartas);

    const elegir_ = document.createElement('div');
    elegir_.className = 'ranking-eleccion';
    elegir_.append(guardianes, rejilla);

    // ----- Tablero de puestos -----
    const titulo = document.createElement('h2');
    titulo.className = 'ranking-titulo';
    const subtitulo = parrafo('', 'ranking-sub');
    const lugar = document.createElement('div');
    lugar.className = 'ranking-tabla';
    lugar.setAttribute('aria-live', 'polite');
    const pie = document.createElement('div');
    pie.className = 'ranking-pie';
    const pintarPie = () => {
      pie.replaceChildren();
      const nombre = nombreJugador();
      if (nombre) {
        const tu = parrafo('', 'ranking-tu');
        tu.append('Juegas como ', Object.assign(document.createElement('b'), { textContent: nombre }));
        const cambiar = boton('Cambiar', () => {
          pie.replaceChildren(campoNombre(() => { pintarPie(); void cargar(); }));
          pie.querySelector('input')?.focus();
        }, 'boton-fantasma boton-chico');
        pie.append(tu, cambiar);
      } else {
        pie.append(parrafo('Escribe tu nombre para aparecer en el ranking:', 'ranking-tu'), campoNombre(() => { pintarPie(); void cargar(); }));
      }
    };
    const tablero = document.createElement('section');
    tablero.className = 'ranking-tablero';
    tablero.append(titulo, subtitulo, lugar, pie);

    const cuerpo = document.createElement('div');
    cuerpo.className = 'ranking-cuerpo';
    cuerpo.append(elegir_, tablero);

    let pedido = 0;
    async function cargar(): Promise<void> {
      const mio = ++pedido;
      guardianes.classList.toggle('elegida', elegido === '');
      cartas.forEach((c, i) => c.classList.toggle('elegida', niveles[i].id === elegido));
      const indice = niveles.findIndex((n) => n.id === elegido);
      if (indice >= 0) {
        titulo.textContent = `Claro ${indice + 1} · ${niveles[indice].nombre}`;
        subtitulo.textContent = 'Menos movimientos; si hay empate, gana quien fue más rápido.';
      } else {
        titulo.textContent = 'Guardianes de Lumara';
        subtitulo.textContent = 'Más claros iluminados y, después, menos movimientos en total.';
      }
      lugar.replaceChildren(parrafo('Las luciérnagas están contando las marcas…', 'ranking-cargando'));
      try {
        const datos = await leerRanking(elegido || undefined);
        if (mio !== pedido) return;
        if (elegido && datos.claro) pintarTabla(lugar, datos.claro, false);
        else pintarTabla(lugar, datos.general, true);
      } catch {
        if (mio !== pedido) return;
        lugar.replaceChildren(parrafo('El viento no deja leer el ranking ahora. Inténtalo en un momento.', 'ranking-vacio'));
      }
    }
    function elegir(id: string): void {
      elegido = id;
      void cargar();
    }

    pintarPie();
    caja.append(
      encabezado('Ranking del bosque'),
      parrafo('Cada claro recuerda a quienes le devolvieron la luz.', 'lema ranking-lema'),
      cuerpo, boton('Volver al mapa', alVolver, 'boton-principal ranking-volver'));
    void cargar();
  }, 'ranking');
}
