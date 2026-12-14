// El bosque que revive.
// Dos ilustraciones de la misma escena (apagada y viva). Con cada nivel completado
// se enciende una zona distinta del bosque: el tronco, la copa, las flores, el lago...
// La ilustración apagada no tiene animales: cada uno aparece cuando se ilumina su zona.
// Con el lago llega el brillo del agua y, al final, sale la aurora. Con el bosque apagado titilan estrellas y cruza alguna fugaz.

import { iniciarAgua, type Agua } from './agua';

const ANCHO = 1536; // tamaño de la ilustración
const ALTO = 1024;
const NUM_LUCIERNAGAS = 60;
/** Unas pocas luciérnagas tenues en lo que sigue apagado: el bosque dormido no está muerto. */
const NUM_NOCTURNAS = 9;
const BASE = import.meta.env.BASE_URL;
const IMG_VIVO = `${BASE}arte/bosque-vivo.webp`;
const IMG_APAGADO = `${BASE}arte/bosque-apagado.webp`;
const ESTILO_ID = 'estilo-bosque';

// Zonas que se encienden en orden (coordenadas de la ilustración). Con 10 niveles,
// una por nivel; con otra cantidad se reparten solas. La última cubre todo.
const ZONAS: ReadonlyArray<{ x: number; y: number; r: number }> = [
  { x: 768, y: 600, r: 300 }, // 1. tronco del árbol mágico
  { x: 740, y: 260, r: 420 }, // 2. copa del árbol
  { x: 650, y: 980, r: 300 }, // 3. flores del frente (lejos de los conejitos)
  { x: 420, y: 340, r: 300 }, // 4. ramas de la izquierda (búho)
  { x: 260, y: 790, r: 330 }, // 5. pradera (conejitos)
  { x: 1270, y: 860, r: 560 }, // 6. el lago (entero, para que el agua viva no tenga bordes)
  { x: 1250, y: 680, r: 340 }, // 7. venado y cascada
  { x: 110, y: 420, r: 420 }, // 8. bosque de la izquierda
  { x: 1250, y: 160, r: 460 }, // 9. cielo y luna
  { x: 768, y: 512, r: 1300 }, // 10. todo el bosque
];
/**
 * Encuadre (4:3) del pedazo del bosque que ilumina el claro número `indice` (0 = el primero), para
 * usarlo de fondo en CSS: la pintura viva si ya se resolvió, la apagada si no. Lo usa el ranking.
 */
export function pedazoDelBosque(indice: number, iluminado: boolean): { imagen: string; tamano: string; posicion: string } {
  const zona = ZONAS[Math.min(ZONAS.length - 1, Math.max(0, indice))];
  const ancho = Math.min(ANCHO, Math.max(380, zona.r * 1.6));
  const alto = Math.min(ALTO, ancho * 0.75);
  const izquierda = Math.min(ANCHO - ancho, Math.max(0, zona.x - ancho / 2));
  const arriba = Math.min(ALTO - alto, Math.max(0, zona.y - alto / 2));
  const porcentaje = (desde: number, libre: number) => (libre > 0 ? (desde / libre) * 100 : 50);
  return {
    imagen: `url('${iluminado ? IMG_VIVO : IMG_APAGADO}')`,
    tamano: `${((ANCHO / ancho) * 100).toFixed(1)}% auto`,
    posicion: `${porcentaje(izquierda, ANCHO - ancho).toFixed(1)}% ${porcentaje(arriba, ALTO - alto).toFixed(1)}%`,
  };
}
const SOLIDO = 0.5; // dentro de esta fracción del radio la zona ya está del todo iluminada

// A partir de cuántas zonas encendidas aparece cada cosa.
const ZONA_CHISPAS = 2;
const ZONA_AGUA = 6;

// Luces del árbol en la ilustración (coordenadas de la imagen), para hacerlas latir.
const LUCES_ARBOL: ReadonlyArray<[number, number]> = [
  [455, 300], [545, 215], [630, 150], [720, 205], [805, 140], [895, 190], [980, 250],
  [1030, 345], [940, 330], [860, 300], [600, 335], [700, 300], [530, 420], [1010, 420],
  [905, 430], [650, 445], [770, 380], [840, 470],
];

// Zonas de cielo despejado (para estrellas y fugaces): [x, y, ancho, alto].
const CIELO: ReadonlyArray<[number, number, number, number]> = [
  [120, 0, 260, 120], [300, 0, 900, 45], [1080, 0, 456, 70], [1360, 70, 176, 230], [1050, 200, 200, 90],
];

let raiz: HTMLElement | null = null;
let luzActual = 0;
let zonasEncendidas = 0;
let agua: Agua | null = null;
/** El mismo shader del lago, sobre la pintura apagada: el agua se mueve aunque esté oscuro. */
let aguaDormida: Agua | null = null;

// Dónde están los animales en la ilustración viva: [x, y, ancho, alto], con un margen.
// Las luciérnagas no vuelan por encima de ellos (no les tapan la cara).
const ANIMALES: ReadonlyArray<[number, number, number, number]> = [
  [440, 305, 75, 95], // búho
  [200, 700, 195, 140], // conejitos
  [1115, 620, 155, 190], // venado
];

function cruzaAnimal(x: number, y: number, dx: number, dy: number): boolean {
  const margen = 14;
  for (let k = 0; k <= 8; k++) {
    const px = x + (dx * k) / 8;
    const py = y + (dy * k) / 8;
    for (const [ax, ay, aw, ah] of ANIMALES) {
      if (px > ax - margen && px < ax + aw + margen && py > ay - margen && py < ay + ah + margen) return true;
    }
  }
  return false;
}

/** Números "aleatorios" repetibles: el bosque se ve igual cada vez. */
function aleatorio(semilla: number): () => number {
  let s = semilla;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function construirCielo(r: () => number): string {
  let estrellas = '';
  for (let i = 0; i < 46; i++) {
    const [zx, zy, zw, zh] = CIELO[Math.floor(r() * CIELO.length)];
    const x = zx + r() * zw;
    const y = zy + r() * zh;
    estrellas += `<circle class="bq-estrella" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(0.9 + r() * 1.6).toFixed(1)}"
      style="animation-duration:${(2.2 + r() * 3.5).toFixed(1)}s;animation-delay:-${(r() * 5).toFixed(1)}s"/>`;
  }
  const fugaces = [
    [60, 70, 240, 22, 0],
    [1080, 55, 1250, 10, 5.3],
    [1370, 230, 1520, 185, 10.1],
  ].map(([x1, y1, x2, y2, d]) => `<line class="bq-fugaz" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="--retraso:-${d}s"/>`).join('');
  return `<g>${estrellas}</g><g>${fugaces}</g>`;
}

function construir(): string {
  const r = aleatorio(11);

  const luces = LUCES_ARBOL.map(
    ([x, y]) =>
      `<circle class="bq-luz-arbol" data-x="${x}" data-y="${y}" cx="${x}" cy="${y}" r="16" fill="url(#bq-glow)" style="animation-delay:-${(r() * 3).toFixed(1)}s"/>`,
  ).join('');

  let luciernagas = '';
  for (let i = 0; i < NUM_LUCIERNAGAS; i++) {
    // Cada luciérnaga vuela de (x, y) a (x+dx, y+dy); se elige un vuelo que no cruce a ningún animal.
    let x = 0, y = 0, dx = 0, dy = 0;
    do {
      x = r() * ANCHO;
      y = 380 + r() * 600;
      dx = Math.round((r() - 0.5) * 130);
      dy = Math.round((r() - 0.5) * 90);
    } while (cruzaAnimal(x, y, dx, dy));
    const dur = (5 + r() * 6).toFixed(1);
    const parpadeo = (1.2 + r() * 2).toFixed(1);
    const retraso = (r() * 6).toFixed(1);
    const radio = ((2.5 + r() * 2.5) * 2.6).toFixed(1); // incluye el halo del degradado
    luciernagas += `
      <g class="bq-luciernaga" data-x="${x.toFixed(0)}" data-y="${y.toFixed(0)}" transform="translate(${x.toFixed(0)},${y.toFixed(0)})">
        <circle r="${radio}" style="--dx:${dx}px;--dy:${dy}px;animation-duration:${dur}s,${parpadeo}s;animation-delay:-${retraso}s,-${retraso}s"/>
      </g>`;
  }

  let nocturnas = '';
  for (let i = 0; i < NUM_NOCTURNAS; i++) {
    const x = 120 + r() * (ANCHO - 240);
    const y = 430 + r() * 520;
    const dx = Math.round((r() - 0.5) * 110);
    const dy = Math.round((r() - 0.5) * 70);
    const dur = (8 + r() * 6).toFixed(1);
    const parpadeo = (2.4 + r() * 2.4).toFixed(1);
    const retraso = (r() * 8).toFixed(1);
    nocturnas += `
      <g class="bq-nocturna" data-x="${x.toFixed(0)}" data-y="${y.toFixed(0)}" transform="translate(${x.toFixed(0)},${y.toFixed(0)})">
        <circle r="${((2.6 + r() * 1.6) * 2.6).toFixed(1)}" style="--dx:${dx}px;--dy:${dy}px;animation-duration:${dur}s,${parpadeo}s;animation-delay:-${retraso}s,-${retraso}s"/>
      </g>`;
  }

  let chispas = '';
  for (let i = 0; i < 26; i++) {
    const x = 250 + r() * 1050;
    const y = 650 + r() * 330;
    chispas += `<circle class="bq-chispa" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${((1.5 + r() * 2) * 2.4).toFixed(1)}" style="animation-delay:-${(r() * 7).toFixed(1)}s;animation-duration:${(5 + r() * 4).toFixed(1)}s"/>`;
  }

  const zonas = ZONAS.map(
    (z, i) => `<circle class="bq-zona" data-z="${i}" cx="${z.x}" cy="${z.y}" r="${z.r}" fill="url(#bq-zona-grad)"/>`,
  ).join('');
  const brillosZona = ZONAS.slice(0, -1).map(
    (z, i) => `<circle class="bq-brillo-zona" data-z="${i}" cx="${z.x}" cy="${z.y}" r="${(z.r * 0.7).toFixed(0)}" fill="url(#bq-glow)"/>`,
  ).join('');

  return `
    <div class="bq-capa bq-apagado" style="background-image:url('${IMG_APAGADO}')"></div>
    <svg class="bq-capa bq-vivo" viewBox="0 0 ${ANCHO} ${ALTO}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="bq-zona-grad">
          <stop offset="${SOLIDO}" stop-color="#fff" stop-opacity="1"/>
          <stop offset=".8" stop-color="#fff" stop-opacity=".45"/>
          <stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </radialGradient>
        <mask id="bq-mascara" maskUnits="userSpaceOnUse" x="0" y="0" width="${ANCHO}" height="${ALTO}">${zonas}</mask>
      </defs>
      <image href="${IMG_VIVO}" width="${ANCHO}" height="${ALTO}" preserveAspectRatio="none" mask="url(#bq-mascara)"/>
    </svg>
    <div class="bq-capa bq-niebla"></div>
    <div class="bq-capa bq-aurora"></div>
    <svg class="bq-capa bq-efectos" viewBox="0 0 ${ANCHO} ${ALTO}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="bq-glow">
          <stop offset="0" stop-color="#fff3b0" stop-opacity="1"/>
          <stop offset=".35" stop-color="#ffd36e" stop-opacity=".6"/>
          <stop offset="1" stop-color="#ffd36e" stop-opacity="0"/>
        </radialGradient>
        <!-- Brillo de luciérnagas y chispas pintado con degradado: mucho más barato que un filtro de sombra -->
        <radialGradient id="bq-luci">
          <stop offset="0" stop-color="#fffbe6" stop-opacity="1"/>
          <stop offset=".28" stop-color="#fff0a0" stop-opacity=".95"/>
          <stop offset=".5" stop-color="#ffe066" stop-opacity=".35"/>
          <stop offset="1" stop-color="#ffe066" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="bq-chispa-grad">
          <stop offset="0" stop-color="#fff2fa" stop-opacity="1"/>
          <stop offset=".35" stop-color="#ffc4e6" stop-opacity=".7"/>
          <stop offset="1" stop-color="#ff9ad5" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="bq-onda">
          <stop offset=".7" stop-color="#ffe9f6" stop-opacity="0"/>
          <stop offset=".92" stop-color="#ffe9f6" stop-opacity=".75"/>
          <stop offset="1" stop-color="#ffe9f6" stop-opacity="0"/>
        </radialGradient>
      </defs>
      ${construirCielo(r)}
      <g>${luces}</g>
      <g>${chispas}</g>
      <g>${luciernagas}</g>
      <g>${nocturnas}</g>
      <g>${brillosZona}</g>
      <circle class="bq-onda" cx="${ZONAS[0].x}" cy="${ZONAS[0].y}" r="500" fill="url(#bq-onda)"/>
    </svg>`;
}

const ESTILOS = `
  .bosque-pintado { position: fixed; inset: 0; z-index: 0; overflow: hidden; pointer-events: none;
    background: #120a2a; --luz: 0; }
  .bosque-pintado .bq-capa { position: absolute; inset: 0; width: 100%; height: 100%;
    background-size: cover; background-position: center; }

  /* El bosque vivo aparece por zonas: cada una crece desde su centro, con borde suave */
  .bosque-pintado .bq-zona { transform-box: fill-box; transform-origin: center; transform: scale(0);
    transition: transform 5s cubic-bezier(.3,.7,.3,1); }
  .bosque-pintado .bq-zona.encendida { transform: scale(1); }
  /* Apagarse (al volver al inicio) es más rápido que encenderse */
  .bosque-pintado.apagando .bq-zona { transition: transform 1.6s cubic-bezier(.5,0,.7,.4); }
  .bosque-pintado.apagando .bq-niebla { transition: opacity 1.4s ease; }
  .bosque-pintado.apagando .bq-agua-gl,
  .bosque-pintado.apagando .bq-aurora { transition: opacity 1.2s ease; }
  .bosque-pintado.apagando .bq-luz-arbol,
  .bosque-pintado.apagando .bq-luciernaga circle { transition: opacity .8s ease; }
  /* Al encenderse una zona, un resplandor dorado la marca */
  .bosque-pintado .bq-brillo-zona { opacity: 0; mix-blend-mode: screen; transform-box: fill-box; transform-origin: center; }
  .bosque-pintado .bq-brillo-zona.activo { animation: bq-brillo-zona 4.5s ease-out; }
  @keyframes bq-brillo-zona { 0% { opacity: 0; transform: scale(.2) } 30% { opacity: .55 } 100% { opacity: 0; transform: scale(1.1) } }

  /* Niebla lila del bosque dormido: más ancha que la pantalla (al moverse no deja bordes)
     y se disipa rápido a medida que vuelve la luz. */
  .bosque-pintado .bq-niebla { left: -4%; width: 108%;
    background: linear-gradient(to bottom, rgba(170,160,215,0) 45%, rgba(170,160,215,.42) 100%);
    opacity: max(0, calc(1 - var(--luz) * 1.6)); transition: opacity 5s ease; animation: bq-niebla 18s ease-in-out infinite; }
  @keyframes bq-niebla { 0%,100% { transform: translateX(0) } 50% { transform: translateX(-1.5%) } }

  /* Cielo: estrellas que titilan siempre y estrellas fugaces (más seguidas al despertar) */
  .bosque-pintado .bq-estrella { fill: #fffbe8; opacity: .2; animation: bq-titilar 3s ease-in-out infinite; }
  @keyframes bq-titilar { 0%,100% { opacity: .15 } 50% { opacity: .95 } }
  .bosque-pintado .bq-fugaz { stroke: #fff; stroke-width: 2.5; stroke-linecap: round; opacity: 0;
    stroke-dasharray: 190; stroke-dashoffset: 190; animation: bq-fugaz 15s linear infinite; animation-delay: var(--retraso); }
  .bosque-pintado.despierto .bq-fugaz { stroke-width: 3; animation-duration: 6.5s; }
  @keyframes bq-fugaz { 0% { stroke-dashoffset: 190; opacity: 0 } 2% { opacity: .9 } 7% { stroke-dashoffset: -190; opacity: 0 } 100% { stroke-dashoffset: -190; opacity: 0 } }

  .bosque-pintado .bq-luz-arbol { opacity: 0; mix-blend-mode: screen; transition: opacity 1.2s ease; transform-box: fill-box; transform-origin: center; }
  .bosque-pintado .bq-luz-arbol.encendida { opacity: .9; animation: bq-latir 2.6s ease-in-out infinite; }
  @keyframes bq-latir { 0%,100% { transform: scale(.75); opacity: .55 } 50% { transform: scale(1.25); opacity: 1 } }

  .bosque-pintado .bq-chispa { fill: url(#bq-chispa-grad); opacity: 0; }
  .bosque-pintado.con-chispas .bq-chispa { animation: bq-subir 6s linear infinite; }
  @keyframes bq-subir { 0% { transform: translateY(0); opacity: 0 } 15% { opacity: .9 } 100% { transform: translateY(-260px); opacity: 0 } }

  /* Las luciérnagas solo se animan donde hay luz: apagadas no gastan nada. */
  .bosque-pintado .bq-luciernaga circle { fill: url(#bq-luci); opacity: 0; animation-play-state: paused;
    animation-name: bq-volar, bq-parpadear; animation-iteration-count: infinite, infinite;
    animation-timing-function: ease-in-out, ease-in-out; transition: opacity 1.5s ease; }
  .bosque-pintado .bq-luciernaga.activa circle { opacity: 1; animation-play-state: running; }
  /* Luciérnagas del bosque dormido: pocas, más tenues y lentas, solo donde aún no llegó la luz */
  .bosque-pintado .bq-nocturna circle { fill: url(#bq-luci); opacity: 0; animation-play-state: paused;
    animation-name: bq-volar, bq-parpadear; animation-iteration-count: infinite, infinite;
    animation-timing-function: ease-in-out, ease-in-out; transition: opacity 2s ease; }
  .bosque-pintado .bq-nocturna.activa circle { opacity: .95; animation-play-state: running; }
  @keyframes bq-volar { 0%,100% { transform: translate(0,0) } 50% { transform: translate(var(--dx), var(--dy)) } }
  @keyframes bq-parpadear { 0%,100% { fill-opacity: .35 } 50% { fill-opacity: 1 } }

  /* Agua: shader WebGL sobre el lago (ver agua.ts), aparece suave cuando se ilumina */
  .bosque-pintado .bq-agua-gl { position: absolute; opacity: 0; transition: opacity 4s ease; }
  .bosque-pintado .bq-agua-gl.activa { opacity: 1; }

  .bosque-pintado .bq-aurora { background: radial-gradient(ellipse 60% 28% at 55% 12%, rgba(124,255,203,.35), rgba(255,154,213,.15) 55%, transparent 75%);
    mix-blend-mode: screen; opacity: 0; transition: opacity 4s ease; }
  .bosque-pintado.despierto .bq-aurora { opacity: 1; animation: bq-aurora 7s ease-in-out infinite; }
  @keyframes bq-aurora { 0%,100% { transform: translateX(0) scaleY(1); filter: hue-rotate(0deg) } 50% { transform: translateX(-3%) scaleY(1.15); filter: hue-rotate(25deg) } }

  .bosque-pintado .bq-onda { opacity: 0; transform-box: fill-box; transform-origin: center; transform: scale(.05); }
  .bosque-pintado .bq-onda.activa { animation: bq-onda 2.6s ease-out; }
  @keyframes bq-onda { 0% { transform: scale(.05); opacity: 1 } 100% { transform: scale(1); opacity: 0 } }

  /* Celular: pantalla chica y menos potencia; con la mitad de estrellas y luciérnagas se ve igual de vivo. */
  @media (max-width: 760px) {
    .bosque-pintado .bq-estrella:nth-child(2n),
    .bosque-pintado .bq-luciernaga:nth-child(2n) { display: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .bosque-pintado, .bosque-pintado * { animation: none !important; transition: none !important; }
  }
`;

function asegurarEstilo(): void {
  if (document.getElementById(ESTILO_ID)) return;
  const estilo = document.createElement('style');
  estilo.id = ESTILO_ID;
  estilo.textContent = ESTILOS;
  document.head.append(estilo);
}

export function iniciarBosque(contenedor: HTMLElement): void {
  asegurarEstilo();
  raiz = contenedor;
  contenedor.classList.add('bosque-pintado');
  contenedor.setAttribute('aria-hidden', 'true');
  contenedor.innerHTML = construir();
  // El agua va justo encima del bosque vivo y debajo de la niebla y los efectos.
  agua = iniciarAgua(contenedor, contenedor.querySelector('.bq-niebla'), IMG_VIVO);
  // Debajo del bosque vivo: cuando el lago se ilumina, la pintura viva (con su propia agua) la tapa.
  aguaDormida = iniciarAgua(contenedor, contenedor.querySelector('.bq-vivo'), IMG_APAGADO);
  luzActual = 0;
  zonasEncendidas = 0;
  aplicarLuz(0, false);
}

function reiniciarAnimacion(el: Element | null, clase: string): void {
  if (!el) return;
  el.classList.remove(clase);
  void (el as HTMLElement).getBoundingClientRect();
  el.classList.add(clase);
}

const esperas: number[] = [];

function aplicarLuz(p: number, celebrar: boolean): void {
  if (!raiz) return;
  const r = raiz;
  esperas.splice(0).forEach((t) => window.clearTimeout(t));

  r.style.setProperty('--luz', p.toFixed(3));

  // Cuántas zonas tocan con este progreso (todas justo al completar el último nivel).
  const encendidas = Math.min(ZONAS.length, Math.floor(p * ZONAS.length + 1e-6));
  const antes = zonasEncendidas;
  zonasEncendidas = encendidas;
  // Si se apagan zonas, todo usa transiciones más cortas; si se encienden, las lentas de siempre.
  if (encendidas < antes) r.classList.add('apagando');
  else if (encendidas > antes) r.classList.remove('apagando');
  r.querySelectorAll<SVGElement>('.bq-zona').forEach((el) => {
    el.classList.toggle('encendida', Number(el.dataset.z) < encendidas);
  });

  // Luces del árbol y luciérnagas solo donde ya llegó la luz.
  const iluminado = (el: SVGElement) => {
    const x = Number(el.dataset.x);
    const y = Number(el.dataset.y);
    return ZONAS.slice(0, encendidas).some((z) => Math.hypot(x - z.x, y - z.y) < z.r * 0.75);
  };
  r.querySelectorAll<SVGElement>('.bq-luz-arbol').forEach((el) => el.classList.toggle('encendida', iluminado(el)));
  r.querySelectorAll<SVGElement>('.bq-luciernaga').forEach((el) => el.classList.toggle('activa', iluminado(el)));
  r.querySelectorAll<SVGElement>('.bq-nocturna').forEach((el) => el.classList.toggle('activa', !iluminado(el)));
  r.classList.toggle('con-chispas', encendidas >= ZONA_CHISPAS);

  // Lo que llega con la luz espera a que su zona termine de crecer un poco.
  const retraso = celebrar ? 2200 : 0;
  const luego = (fn: () => void) => esperas.push(window.setTimeout(fn, retraso));

  // Resplandor y onda en la zona que se acaba de encender.
  if (celebrar && encendidas > antes) {
    const z = ZONAS[encendidas - 1];
    const onda = r.querySelector<SVGCircleElement>('.bq-onda');
    if (onda) {
      onda.setAttribute('cx', String(z.x));
      onda.setAttribute('cy', String(z.y));
      onda.setAttribute('r', String(Math.min(z.r * 1.3, 900)));
      reiniciarAnimacion(onda, 'activa');
    }
    for (let i = antes; i < encendidas; i++) {
      reiniciarAnimacion(r.querySelector(`.bq-brillo-zona[data-z="${i}"]`), 'activo');
    }
  }

  aguaDormida?.activar(encendidas < ZONA_AGUA);
  if (encendidas < ZONA_AGUA) agua?.activar(false);
  else luego(() => agua?.activar(true));

  const despierto = encendidas >= ZONAS.length;
  if (!despierto) r.classList.remove('despierto');
  else luego(() => r.classList.add('despierto'));
}

/** 0 = bosque apagado y gris. 1 = bosque despierto y lleno de vida. */
export function setLuzDelBosque(progreso: number): void {
  const p = Math.min(1, Math.max(0, Number(progreso) || 0));
  aplicarLuz(p, p > luzActual);
  luzActual = p;
}
