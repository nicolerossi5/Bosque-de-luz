// El bosque que revive.
// Dos ilustraciones de la misma escena (apagada y viva). Con cada nivel completado
// se enciende una zona distinta del bosque: el tronco, la copa, las flores, el lago...
// La ilustración apagada no tiene animales: cada uno aparece cuando se ilumina su zona.
// Con el lago llega el brillo del agua y, al final, sale la aurora. Con el bosque apagado titilan estrellas y cruza alguna fugaz.

const ANCHO = 1536; // tamaño de la ilustración
const ALTO = 1024;
const NUM_LUCIERNAGAS = 60;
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
  { x: 1230, y: 880, r: 380 }, // 6. el lago
  { x: 1250, y: 680, r: 340 }, // 7. venado y cascada
  { x: 110, y: 420, r: 420 }, // 8. bosque de la izquierda
  { x: 1250, y: 160, r: 460 }, // 9. cielo y luna
  { x: 768, y: 512, r: 1300 }, // 10. todo el bosque
];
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

// El lago y el arroyo de la cascada.
const LAGO: ReadonlyArray<[number, number]> = [
  [895, 850], [980, 835], [1100, 822], [1200, 810], [1260, 800], [1536, 800], [1536, 928],
  [1460, 925], [1380, 935], [1250, 935], [1120, 915], [1000, 895], [900, 880],
];
const ARROYO: ReadonlyArray<[number, number]> = [
  [1270, 792], [1300, 766], [1370, 756], [1400, 746], [1440, 750], [1490, 760], [1500, 786],
];
const CASCADA = { x1: 1392, x2: 1420, y1: 684, y2: 746 };
const REFLEJO_LUNA = { x: 1335, y: 882 };

// Zonas de cielo despejado (para estrellas y fugaces): [x, y, ancho, alto].
const CIELO: ReadonlyArray<[number, number, number, number]> = [
  [120, 0, 260, 120], [300, 0, 900, 45], [1080, 0, 456, 70], [1360, 70, 176, 230], [1050, 200, 200, 90],
];

let raiz: HTMLElement | null = null;
let luzActual = 0;
let zonasEncendidas = 0;

/** Números "aleatorios" repetibles: el bosque se ve igual cada vez. */
function aleatorio(semilla: number): () => number {
  let s = semilla;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function dentro([x, y]: [number, number], poligono: ReadonlyArray<[number, number]>): boolean {
  let adentro = false;
  for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
    const [xi, yi] = poligono[i];
    const [xj, yj] = poligono[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) adentro = !adentro;
  }
  return adentro;
}

const puntos = (p: ReadonlyArray<[number, number]>) => p.map(([x, y]) => `${x},${y}`).join(' ');

function construirAgua(r: () => number): string {
  let brillos = '';
  let n = 0;
  while (n < 30) {
    const x = 900 + r() * 636;
    const y = 750 + r() * 185;
    if (!dentro([x, y], LAGO) && !dentro([x, y], ARROYO)) continue;
    const largo = 10 + r() * 26;
    brillos += `<line class="bq-brillo-agua" x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x + largo).toFixed(0)}" y2="${y.toFixed(0)}"
      style="animation-duration:${(3.5 + r() * 4).toFixed(1)}s;animation-delay:-${(r() * 7).toFixed(1)}s"/>`;
    n++;
  }

  const ondas = [
    [1010, 868], [1170, 850], [1440, 880], [1290, 915],
  ].map(([x, y], i) => `<ellipse class="bq-onda-agua" cx="${x}" cy="${y}" rx="34" ry="7" style="animation-delay:-${(i * 1.6).toFixed(1)}s"/>`).join('');

  let cascada = '';
  for (let i = 0; i < 6; i++) {
    const x = CASCADA.x1 + 3 + (i * (CASCADA.x2 - CASCADA.x1 - 6)) / 5;
    cascada += `<line class="bq-chorro" x1="${x.toFixed(0)}" y1="${CASCADA.y1}" x2="${x.toFixed(0)}" y2="${CASCADA.y2}"
      style="animation-duration:${(0.9 + r() * 0.6).toFixed(2)}s;animation-delay:-${r().toFixed(2)}s"/>`;
  }

  return `
    <g class="bq-agua">
      <g clip-path="url(#bq-clip-agua)">
        <ellipse class="bq-luna-agua" cx="${REFLEJO_LUNA.x}" cy="${REFLEJO_LUNA.y}" rx="52" ry="44" fill="url(#bq-glow-luna)"/>
        ${ondas}
        ${brillos}
      </g>
      ${cascada}
      <ellipse class="bq-espuma" cx="${(CASCADA.x1 + CASCADA.x2) / 2}" cy="${CASCADA.y2 + 2}" rx="30" ry="8" fill="url(#bq-glow-luna)"/>
    </g>`;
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
    const x = r() * ANCHO;
    const y = 380 + r() * 600;
    const dx = Math.round((r() - 0.5) * 130);
    const dy = Math.round((r() - 0.5) * 90);
    const dur = (5 + r() * 6).toFixed(1);
    const parpadeo = (1.2 + r() * 2).toFixed(1);
    const retraso = (r() * 6).toFixed(1);
    const radio = (2.5 + r() * 2.5).toFixed(1);
    luciernagas += `
      <g class="bq-luciernaga" data-x="${x.toFixed(0)}" data-y="${y.toFixed(0)}" transform="translate(${x.toFixed(0)},${y.toFixed(0)})">
        <circle r="${radio}" style="--dx:${dx}px;--dy:${dy}px;animation-duration:${dur}s,${parpadeo}s;animation-delay:-${retraso}s,-${retraso}s"/>
      </g>`;
  }

  let chispas = '';
  for (let i = 0; i < 26; i++) {
    const x = 250 + r() * 1050;
    const y = 650 + r() * 330;
    chispas += `<circle class="bq-chispa" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.5 + r() * 2).toFixed(1)}" style="animation-delay:-${(r() * 7).toFixed(1)}s;animation-duration:${(5 + r() * 4).toFixed(1)}s"/>`;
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
        <radialGradient id="bq-glow-luna">
          <stop offset="0" stop-color="#fff6ff" stop-opacity=".75"/>
          <stop offset="1" stop-color="#ffd9f2" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="bq-onda">
          <stop offset=".7" stop-color="#ffe9f6" stop-opacity="0"/>
          <stop offset=".92" stop-color="#ffe9f6" stop-opacity=".75"/>
          <stop offset="1" stop-color="#ffe9f6" stop-opacity="0"/>
        </radialGradient>
        <clipPath id="bq-clip-agua">
          <polygon points="${puntos(LAGO)}"/>
          <polygon points="${puntos(ARROYO)}"/>
        </clipPath>
      </defs>
      ${construirCielo(r)}
      ${construirAgua(r)}
      <g>${luces}</g>
      <g>${chispas}</g>
      <g>${luciernagas}</g>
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
  /* Al encenderse una zona, un resplandor dorado la marca */
  .bosque-pintado .bq-brillo-zona { opacity: 0; mix-blend-mode: screen; transform-box: fill-box; transform-origin: center; }
  .bosque-pintado .bq-brillo-zona.activo { animation: bq-brillo-zona 4.5s ease-out; }
  @keyframes bq-brillo-zona { 0% { opacity: 0; transform: scale(.2) } 30% { opacity: .55 } 100% { opacity: 0; transform: scale(1.1) } }

  .bosque-pintado .bq-niebla { background: linear-gradient(to bottom, rgba(200,200,220,0) 45%, rgba(200,200,220,.5) 100%);
    opacity: calc(1 - var(--luz)); transition: opacity 5s ease; animation: bq-niebla 18s ease-in-out infinite; }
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

  .bosque-pintado .bq-chispa { fill: #ffe6f6; opacity: 0; filter: drop-shadow(0 0 4px #ff9ad5); }
  .bosque-pintado.con-chispas .bq-chispa { animation: bq-subir 6s linear infinite; }
  @keyframes bq-subir { 0% { transform: translateY(0); opacity: 0 } 15% { opacity: .9 } 100% { transform: translateY(-260px); opacity: 0 } }

  .bosque-pintado .bq-luciernaga circle { fill: #fff6b0; opacity: 0; filter: drop-shadow(0 0 7px #ffe66d) drop-shadow(0 0 3px #fff);
    animation-name: bq-volar, bq-parpadear; animation-iteration-count: infinite, infinite;
    animation-timing-function: ease-in-out, ease-in-out; transition: opacity 1.5s ease; }
  .bosque-pintado .bq-luciernaga.activa circle { opacity: 1; }
  @keyframes bq-volar { 0%,100% { transform: translate(0,0) } 50% { transform: translate(var(--dx), var(--dy)) } }
  @keyframes bq-parpadear { 0%,100% { fill-opacity: .35 } 50% { fill-opacity: 1 } }

  /* Agua: destellos, ondas, la luna temblando y la cascada (solo con el bosque iluminado) */
  .bosque-pintado .bq-agua { opacity: 0; transition: opacity 4s ease; }
  .bosque-pintado.agua-viva .bq-agua { opacity: 1; }
  .bosque-pintado .bq-brillo-agua { stroke: #fff0fb; stroke-width: 2; stroke-linecap: round; opacity: 0;
    animation-name: bq-brillo-agua; animation-timing-function: ease-in-out; animation-iteration-count: infinite; }
  @keyframes bq-brillo-agua { 0%,100% { opacity: 0; transform: translateX(-8px) } 50% { opacity: .75; transform: translateX(8px) } }
  .bosque-pintado .bq-onda-agua { fill: none; stroke: #ffe6fa; stroke-width: 1.5; opacity: 0;
    transform-box: fill-box; transform-origin: center; animation: bq-onda-agua 6.4s ease-out infinite; }
  @keyframes bq-onda-agua { 0% { opacity: 0; transform: scale(.25) } 15% { opacity: .55 } 100% { opacity: 0; transform: scale(1.5) } }
  .bosque-pintado .bq-luna-agua { mix-blend-mode: screen; transform-box: fill-box; transform-origin: center;
    animation: bq-luna-agua 5s ease-in-out infinite; }
  @keyframes bq-luna-agua { 0%,100% { transform: scaleX(1); opacity: .45 } 50% { transform: scaleX(1.18); opacity: .7 } }
  .bosque-pintado .bq-chorro { stroke: #f4f2ff; stroke-width: 2; stroke-linecap: round; opacity: .55;
    stroke-dasharray: 9 16; animation: bq-chorro 1.2s linear infinite; }
  @keyframes bq-chorro { to { stroke-dashoffset: -25 } }
  .bosque-pintado .bq-espuma { mix-blend-mode: screen; transform-box: fill-box; transform-origin: center; animation: bq-espuma 2.4s ease-in-out infinite; }
  @keyframes bq-espuma { 0%,100% { transform: scale(1); opacity: .5 } 50% { transform: scale(1.2, 1.35); opacity: .85 } }

  .bosque-pintado .bq-aurora { background: radial-gradient(ellipse 60% 28% at 55% 12%, rgba(124,255,203,.35), rgba(255,154,213,.15) 55%, transparent 75%);
    mix-blend-mode: screen; opacity: 0; transition: opacity 4s ease; }
  .bosque-pintado.despierto .bq-aurora { opacity: 1; animation: bq-aurora 7s ease-in-out infinite; }
  @keyframes bq-aurora { 0%,100% { transform: translateX(0) scaleY(1); filter: hue-rotate(0deg) } 50% { transform: translateX(-3%) scaleY(1.15); filter: hue-rotate(25deg) } }

  .bosque-pintado .bq-onda { opacity: 0; transform-box: fill-box; transform-origin: center; transform: scale(.05); }
  .bosque-pintado .bq-onda.activa { animation: bq-onda 2.6s ease-out; }
  @keyframes bq-onda { 0% { transform: scale(.05); opacity: 1 } 100% { transform: scale(1); opacity: 0 } }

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

  const agua = encendidas >= ZONA_AGUA;
  if (!agua) r.classList.remove('agua-viva');
  else luego(() => r.classList.add('agua-viva'));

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
