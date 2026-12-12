// El bosque que revive.
// Dos ilustraciones de la misma escena (apagada y viva). La luz nace del árbol mágico
// y se expande por el bosque a medida que la jugadora completa niveles.
// Encima: luces del árbol que laten, luciérnagas, chispas, una onda de luz al ganar
// y, al 100%, la aurora brilla más y pasan estrellas fugaces.

const ANCHO = 1536; // tamaño de la ilustración
const ALTO = 1024;
const CENTRO_LUZ = { x: 768, y: 600 }; // base del árbol mágico
const NUM_LUCIERNAGAS = 60;
const BASE = import.meta.env.BASE_URL;
const IMG_VIVO = `${BASE}arte/bosque-vivo.webp`;
const IMG_APAGADO = `${BASE}arte/bosque-apagado.webp`;
const ESTILO_ID = 'estilo-bosque';

// Luces del árbol en la ilustración (coordenadas de la imagen), para hacerlas latir.
const LUCES_ARBOL: ReadonlyArray<[number, number]> = [
  [455, 300], [545, 215], [630, 150], [720, 205], [805, 140], [895, 190], [980, 250],
  [1030, 345], [940, 330], [860, 300], [600, 335], [700, 300], [530, 420], [1010, 420],
  [905, 430], [650, 445], [770, 380], [840, 470],
];

let raiz: HTMLElement | null = null;
let luzActual = 0;

/** Números "aleatorios" repetibles: el bosque se ve igual cada vez. */
function aleatorio(semilla: number): () => number {
  let s = semilla;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function construir(): string {
  const r = aleatorio(11);

  const luces = LUCES_ARBOL.map(
    ([x, y], i) =>
      `<circle class="bq-luz-arbol" data-i="${i}" cx="${x}" cy="${y}" r="16" fill="url(#bq-glow)" style="animation-delay:-${(r() * 3).toFixed(1)}s"/>`,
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
      <g class="bq-luciernaga" data-i="${i}" transform="translate(${x.toFixed(0)},${y.toFixed(0)})">
        <circle r="${radio}" style="--dx:${dx}px;--dy:${dy}px;animation-duration:${dur}s,${parpadeo}s;animation-delay:-${retraso}s,-${retraso}s"/>
      </g>`;
  }

  let chispas = '';
  for (let i = 0; i < 26; i++) {
    const x = 250 + r() * 1050;
    const y = 650 + r() * 330;
    chispas += `<circle class="bq-chispa" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.5 + r() * 2).toFixed(1)}" style="animation-delay:-${(r() * 7).toFixed(1)}s;animation-duration:${(5 + r() * 4).toFixed(1)}s"/>`;
  }

  return `
    <div class="bq-capa bq-apagado" style="background-image:url('${IMG_APAGADO}')"></div>
    <div class="bq-capa bq-vivo" style="background-image:url('${IMG_VIVO}')"></div>
    <div class="bq-capa bq-niebla"></div>
    <div class="bq-capa bq-aurora"></div>
    <svg class="bq-capa bq-efectos" viewBox="0 0 ${ANCHO} ${ALTO}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="bq-glow">
          <stop offset="0" stop-color="#fff3b0" stop-opacity="1"/>
          <stop offset=".35" stop-color="#ffd36e" stop-opacity=".6"/>
          <stop offset="1" stop-color="#ffd36e" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="bq-onda">
          <stop offset=".7" stop-color="#ffe9f6" stop-opacity="0"/>
          <stop offset=".92" stop-color="#ffe9f6" stop-opacity=".75"/>
          <stop offset="1" stop-color="#ffe9f6" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <g>${luces}</g>
      <g>${chispas}</g>
      <g>${luciernagas}</g>
      <g>
        <line class="bq-fugaz" x1="120" y1="90" x2="300" y2="40"/>
        <line class="bq-fugaz" x1="560" y1="60" x2="740" y2="15" style="animation-delay:-2.6s"/>
        <line class="bq-fugaz" x1="1100" y1="70" x2="1280" y2="25" style="animation-delay:-4.4s"/>
      </g>
      <circle class="bq-onda" cx="${CENTRO_LUZ.x}" cy="${CENTRO_LUZ.y}" r="900" fill="url(#bq-onda)"/>
    </svg>
    <div class="bq-capa bq-destello"></div>`;
}

const ESTILOS = `
  @property --bq-radio { syntax: '<percentage>'; inherits: true; initial-value: 0%; }
  .bosque-pintado { position: fixed; inset: 0; z-index: 0; overflow: hidden; pointer-events: none;
    background: #120a2a; --luz: 0; --bq-radio: 0%; transition: --bq-radio 2.6s cubic-bezier(.3,.7,.3,1); }
  .bosque-pintado .bq-capa { position: absolute; inset: 0; width: 100%; height: 100%;
    background-size: cover; background-position: center; }

  /* El bosque vivo se revela desde el árbol hacia afuera, con borde suave */
  .bosque-pintado .bq-vivo {
    opacity: clamp(0, calc(var(--luz) * 40), 1);
    transition: opacity 1.2s ease;
    -webkit-mask-image: radial-gradient(ellipse var(--bq-radio) calc(var(--bq-radio) * 1.05) at 50% 58%, #000 55%, transparent 100%);
            mask-image: radial-gradient(ellipse var(--bq-radio) calc(var(--bq-radio) * 1.05) at 50% 58%, #000 55%, transparent 100%);
  }
  .bosque-pintado .bq-niebla { background: linear-gradient(to bottom, rgba(200,200,220,0) 45%, rgba(200,200,220,.5) 100%);
    opacity: calc(1 - var(--luz)); transition: opacity 2.6s ease; }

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

  .bosque-pintado .bq-aurora { background: radial-gradient(ellipse 60% 28% at 55% 12%, rgba(124,255,203,.35), rgba(255,154,213,.15) 55%, transparent 75%);
    mix-blend-mode: screen; opacity: 0; transition: opacity 3s ease; }
  .bosque-pintado.despierto .bq-aurora { opacity: 1; animation: bq-aurora 7s ease-in-out infinite; }
  @keyframes bq-aurora { 0%,100% { transform: translateX(0) scaleY(1); filter: hue-rotate(0deg) } 50% { transform: translateX(-3%) scaleY(1.15); filter: hue-rotate(25deg) } }
  .bosque-pintado .bq-fugaz { stroke: #fff; stroke-width: 3; stroke-linecap: round; opacity: 0; stroke-dasharray: 190; stroke-dashoffset: 190; }
  .bosque-pintado.despierto .bq-fugaz { animation: bq-fugaz 6.5s linear infinite; }
  @keyframes bq-fugaz { 0% { stroke-dashoffset: 190; opacity: 0 } 3% { opacity: 1 } 13% { stroke-dashoffset: -190; opacity: 0 } 100% { stroke-dashoffset: -190; opacity: 0 } }

  .bosque-pintado .bq-onda { opacity: 0; transform-box: fill-box; transform-origin: center; transform: scale(.05); }
  .bosque-pintado .bq-onda.activa { animation: bq-onda 1.8s ease-out; }
  @keyframes bq-onda { 0% { transform: scale(.05); opacity: 1 } 100% { transform: scale(1); opacity: 0 } }
  .bosque-pintado .bq-destello { background: radial-gradient(circle at 50% 58%, rgba(255,236,200,.55), transparent 55%); opacity: 0; }
  .bosque-pintado .bq-destello.activo { animation: bq-destello 1.6s ease-out; }
  @keyframes bq-destello { 0% { opacity: 0 } 25% { opacity: 1 } 100% { opacity: 0 } }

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
  aplicarLuz(0, false);
}

function reiniciarAnimacion(el: Element | null, clase: string): void {
  if (!el) return;
  el.classList.remove(clase);
  void (el as HTMLElement).getBoundingClientRect();
  el.classList.add(clase);
}

function aplicarLuz(p: number, celebrar: boolean): void {
  if (!raiz) return;
  raiz.style.setProperty('--luz', p.toFixed(3));
  // Sin progreso el árbol queda apagado. La luz nace ahí y crece hasta cubrir el bosque.
  raiz.style.setProperty('--bq-radio', `${(p * 162).toFixed(1)}%`);

  const luces = Math.round(p * LUCES_ARBOL.length);
  raiz.querySelectorAll<SVGElement>('.bq-luz-arbol').forEach((el) => {
    el.classList.toggle('encendida', Number(el.dataset.i) < luces);
  });
  const bichos = Math.round(p * NUM_LUCIERNAGAS);
  raiz.querySelectorAll<SVGElement>('.bq-luciernaga').forEach((el) => {
    el.classList.toggle('activa', Number(el.dataset.i) < bichos);
  });
  raiz.classList.toggle('con-chispas', p >= 0.3);
  raiz.classList.toggle('despierto', p >= 0.999);

  if (celebrar) {
    reiniciarAnimacion(raiz.querySelector('.bq-onda'), 'activa');
    reiniciarAnimacion(raiz.querySelector('.bq-destello'), 'activo');
  }
}

/** 0 = bosque apagado y gris. 1 = bosque despierto y lleno de vida. */
export function setLuzDelBosque(progreso: number): void {
  const p = Math.min(1, Math.max(0, Number(progreso) || 0));
  aplicarLuz(p, p > luzActual);
  luzActual = p;
}
