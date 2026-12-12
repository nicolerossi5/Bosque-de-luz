// El bosque que revive.
// API (la misma que usará el juego):
//   Bosque.iniciarBosque(contenedor)   -> dibuja el bosque dentro del elemento
//   Bosque.setLuzDelBosque(progreso)   -> 0 = gris y apagado, 1 = lleno de vida
// Versión de prueba (script clásico). Al pasarlo al proyecto se convierte en src/mundo/bosque.ts.
(function () {
  const ANCHO = 1600;
  const ALTO = 900;
  const NUM_FLORES = 10;
  const NUM_LUCIERNAGAS = 75;
  const NUM_LUCES_ARBOL = 16;
  const COLORES_FLOR = ['#ff7eb6', '#c08bff', '#ffd166', '#7ad7ff', '#ff9f7a'];

  // Zonas donde no van árboles grandes: el árbol mágico y el lago.
  const ZONA_ARBOL = [560, 1040];
  const ZONA_LAGO = [940, 1440];

  // A partir de qué nivel de luz aparece cada cosa.
  const UMBRAL = { hongos: 0.4, buho: 0.3, conejos: 0.5, ciervo: 0.7, despierto: 0.999 };

  let raiz = null;
  let luzActual = 0;

  // Números "aleatorios" repetibles: el bosque se ve igual cada vez que se abre.
  function aleatorio(semilla) {
    let s = semilla;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function dentro(x, zona) {
    return x > zona[0] && x < zona[1];
  }

  // Cada árbol tiene un <g> de posición y otro interior que se mece con el viento.
  function pino(x, y, escala, color, retraso) {
    return `
      <g transform="translate(${x},${y}) scale(${escala})">
        <g class="mecer" style="animation-delay:-${retraso}s">
          <rect x="-6" y="-30" width="12" height="40" fill="#3b2a22"/>
          <polygon points="0,-190 -55,-90 55,-90" fill="${color}"/>
          <polygon points="0,-150 -70,-50 70,-50" fill="${color}"/>
          <polygon points="0,-110 -85,-20 85,-20" fill="${color}"/>
        </g>
      </g>`;
  }

  function arbolRedondo(x, y, escala, color, retraso) {
    return `
      <g transform="translate(${x},${y}) scale(${escala})">
        <g class="mecer" style="animation-delay:-${retraso}s">
          <rect x="-8" y="-70" width="16" height="80" rx="4" fill="#3b2a22"/>
          <circle cx="-38" cy="-95" r="48" fill="${color}"/>
          <circle cx="38" cy="-95" r="48" fill="${color}"/>
          <circle cx="0" cy="-140" r="58" fill="${color}"/>
        </g>
      </g>`;
  }

  function capaDeArboles(r, cantidad, yBase, escalaMin, escalaMax, color, zonasLibres) {
    let svg = '';
    for (let i = 0; i < cantidad; i++) {
      const x = (i + r() * 0.8) * (ANCHO / cantidad);
      const y = yBase + r() * 25;
      const escala = escalaMin + r() * (escalaMax - escalaMin);
      const esPino = r() < 0.55;
      const retraso = (r() * 6).toFixed(1);
      if (zonasLibres.some((z) => dentro(x, z))) continue;
      svg += esPino ? pino(x, y, escala, color, retraso) : arbolRedondo(x, y, escala, color, retraso);
    }
    return svg;
  }

  function flor(i, x, y, color, retraso) {
    let petalos = '';
    for (let p = 0; p < 6; p++) {
      petalos += `<ellipse cx="0" cy="-14" rx="7" ry="14" fill="${color}" transform="rotate(${p * 60})"/>`;
    }
    return `
      <g class="flor" data-i="${i}" transform="translate(${x},${y})">
        <g class="mecer mecer-flor" style="animation-delay:-${retraso}s">
          <path d="M0,0 C-4,-20 4,-35 0,-50" stroke="#3f7d4a" stroke-width="4" fill="none"/>
          <ellipse cx="-10" cy="-22" rx="9" ry="4" fill="#4c9a58" transform="rotate(-30,-10,-22)"/>
          <g class="flor-cabeza" transform="translate(0,-55)">
            <circle class="flor-halo" r="34" fill="${color}"/>
            <g class="flor-petalos">${petalos}</g>
            <circle r="7" fill="#fff6c7"/>
          </g>
        </g>
      </g>`;
  }

  function hongo(x, y, escala) {
    return `
      <g class="hongo" transform="translate(${x},${y}) scale(${escala})">
        <circle class="hongo-halo" cx="0" cy="-16" r="26" fill="#7af2ff"/>
        <rect x="-4" y="-16" width="8" height="16" rx="3" fill="#e8f7ff"/>
        <path d="M-16,-14 Q0,-38 16,-14 Z" fill="#5ee0f0"/>
      </g>`;
  }

  // ---------- Árbol mágico central ----------
  function arbolMagico(r) {
    let luces = '';
    for (let i = 0; i < NUM_LUCES_ARBOL; i++) {
      const ang = r() * Math.PI * 2;
      const dist = 40 + r() * 150;
      const x = 800 + Math.cos(ang) * dist * 1.25;
      const y = 300 + Math.sin(ang) * dist * 0.7;
      const retraso = (r() * 3).toFixed(1);
      luces += `<circle class="luz-arbol" data-i="${i}" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(4 + r() * 4).toFixed(1)}" style="animation-delay:-${retraso}s"/>`;
    }
    return `
      <g class="arbol-magico">
        <ellipse class="arbol-halo" cx="800" cy="320" rx="330" ry="250" fill="#ffd6f5"/>
        <!-- Tronco grueso con raíces -->
        <path d="M735,845 C755,820 765,780 765,720 C765,620 758,540 752,470 C748,430 740,400 730,380
                 L760,372 C775,400 785,430 790,460 C800,420 820,395 845,375
                 L862,392 C840,415 828,445 830,480 C835,560 835,650 835,720 C835,780 845,820 865,845 Z" fill="#4a3048"/>
        <path d="M748,842 C722,846 692,852 656,864 L664,872 C700,862 730,856 762,852 Z" fill="#4a3048"/>
        <path d="M852,842 C878,846 908,852 944,864 L936,872 C900,862 870,856 838,852 Z" fill="#4a3048"/>
        <path d="M790,845 C788,855 786,862 782,874 L796,876 C800,864 804,856 806,846 Z" fill="#4a3048"/>
        <!-- Rama donde se sienta el búho -->
        <path d="M766,575 C720,560 660,548 590,540 L588,552 C650,560 715,570 765,592 Z" fill="#4a3048"/>
        <path class="raiz-luz" d="M748,846 C722,850 692,856 660,867 M852,846 C878,850 908,856 940,867 M795,848 L790,872"
              stroke="#ffc6f0" stroke-width="4" fill="none" stroke-linecap="round"/>
        <g class="mecer mecer-lento">
          <circle cx="800" cy="300" r="150" fill="#3e8a7a"/>
          <circle cx="660" cy="340" r="110" fill="#3a7d70"/>
          <circle cx="940" cy="340" r="110" fill="#3a7d70"/>
          <circle cx="720" cy="220" r="100" fill="#46988a"/>
          <circle cx="890" cy="220" r="100" fill="#46988a"/>
          <circle cx="800" cy="170" r="90" fill="#52a898"/>
          ${luces}
        </g>
        ${buho()}
      </g>`;
  }

  // ---------- Animalitos ----------
  function buho() {
    // Sentado en la rama izquierda del árbol mágico, debajo de la copa.
    return `
      <g class="animal buho" transform="translate(628,548)">
        <ellipse cx="0" cy="-26" rx="20" ry="26" fill="#8a6a55"/>
        <ellipse cx="0" cy="-20" rx="12" ry="16" fill="#c9a98a"/>
        <polygon points="-16,-46 -10,-60 -5,-46" fill="#8a6a55"/>
        <polygon points="16,-46 10,-60 5,-46" fill="#8a6a55"/>
        <circle cx="-8" cy="-38" r="7" fill="#fff"/><circle cx="8" cy="-38" r="7" fill="#fff"/>
        <circle class="ojo" cx="-8" cy="-38" r="3.5" fill="#ffb703"/><circle class="ojo" cx="8" cy="-38" r="3.5" fill="#ffb703"/>
        <polygon points="-3,-31 3,-31 0,-26" fill="#f4a261"/>
      </g>`;
  }

  function conejo(x, y, escala, mirarIzquierda, retraso) {
    const voltear = mirarIzquierda ? -1 : 1;
    return `
      <g transform="translate(${x},${y}) scale(${escala * voltear},${escala})">
        <g class="saltar" style="animation-delay:-${retraso}s">
          <ellipse cx="0" cy="-14" rx="20" ry="14" fill="#efe6f2"/>
          <circle cx="16" cy="-26" r="10" fill="#efe6f2"/>
          <ellipse cx="14" cy="-46" rx="4" ry="13" fill="#efe6f2" transform="rotate(-10,14,-46)"/>
          <ellipse cx="21" cy="-45" rx="4" ry="13" fill="#efe6f2" transform="rotate(12,21,-45)"/>
          <ellipse cx="14" cy="-46" rx="2" ry="9" fill="#ffc6dc" transform="rotate(-10,14,-46)"/>
          <circle cx="20" cy="-28" r="2" fill="#2a1d3a"/>
          <circle cx="-19" cy="-16" r="5" fill="#fff"/>
        </g>
      </g>`;
  }

  function ciervo() {
    return `
      <g class="animal ciervo" transform="translate(1000,842)">
        <g class="mecer mecer-lento">
          <rect x="-34" y="-40" width="7" height="40" rx="3" fill="#b88a64"/>
          <rect x="-20" y="-40" width="7" height="40" rx="3" fill="#a67a56"/>
          <rect x="16" y="-40" width="7" height="40" rx="3" fill="#b88a64"/>
          <rect x="28" y="-40" width="7" height="40" rx="3" fill="#a67a56"/>
          <ellipse cx="0" cy="-52" rx="44" ry="22" fill="#c8996f"/>
          <circle cx="-14" cy="-56" r="3" fill="#f4e3cf"/><circle cx="2" cy="-62" r="3" fill="#f4e3cf"/><circle cx="-26" cy="-48" r="3" fill="#f4e3cf"/>
          <path d="M30,-62 L46,-100 L60,-96 L48,-58 Z" fill="#c8996f"/>
          <ellipse cx="58" cy="-104" rx="17" ry="11" fill="#c8996f"/>
          <ellipse cx="46" cy="-116" rx="5" ry="9" fill="#b88a64" transform="rotate(-30,46,-116)"/>
          <circle cx="62" cy="-106" r="2.5" fill="#2a1d3a"/>
          <path class="cuernos" d="M52,-114 C46,-140 40,-150 30,-158 M46,-136 C38,-138 34,-144 32,-150
                                   M60,-114 C66,-140 74,-150 84,-156 M68,-134 C76,-136 80,-142 82,-148"
                stroke="#e7d3b8" stroke-width="4" fill="none" stroke-linecap="round"/>
        </g>
      </g>`;
  }

  // ---------- Lago ----------
  function lago() {
    return `
      <g class="lago">
        <ellipse cx="1190" cy="822" rx="250" ry="40" fill="url(#bq-agua)"/>
        <ellipse cx="1190" cy="822" rx="250" ry="40" fill="none" stroke="#b9a6e8" stroke-opacity=".35" stroke-width="3"/>
        <g class="reflejo-luna">
          <ellipse cx="1270" cy="806" rx="34" ry="4" fill="#fff4c2"/>
          <ellipse cx="1270" cy="818" rx="26" ry="3" fill="#fff4c2" style="animation-delay:-.7s"/>
          <ellipse cx="1270" cy="829" rx="18" ry="2.5" fill="#fff4c2" style="animation-delay:-1.4s"/>
          <ellipse cx="1270" cy="839" rx="11" ry="2" fill="#fff4c2" style="animation-delay:-2.1s"/>
        </g>
        <g class="ondas">
          <ellipse cx="1110" cy="828" rx="40" ry="3" fill="none" stroke="#d8c8ff" stroke-opacity=".4"/>
          <ellipse cx="1350" cy="815" rx="30" ry="2.5" fill="none" stroke="#d8c8ff" stroke-opacity=".4" style="animation-delay:-1.5s"/>
        </g>
      </g>`;
  }

  // ---------- Final especial: aurora y estrellas fugaces ----------
  function aurora() {
    return `
      <g class="aurora">
        <path class="aurora-banda" d="M-50,250 C200,120 420,300 700,170 C950,60 1150,240 1650,110 L1650,200 C1150,330 950,150 700,260 C420,390 200,210 -50,340 Z" fill="url(#bq-aurora1)"/>
        <path class="aurora-banda aurora-banda-2" d="M-50,170 C260,60 500,210 800,110 C1060,30 1300,170 1650,60 L1650,120 C1300,230 1060,90 800,170 C500,270 260,120 -50,230 Z" fill="url(#bq-aurora2)"/>
      </g>
      <g class="fugaces">
        <line class="fugaz" x1="200" y1="80" x2="330" y2="40" style="animation-delay:0s"/>
        <line class="fugaz" x1="700" y1="60" x2="830" y2="20" style="animation-delay:-2.3s"/>
        <line class="fugaz" x1="1050" y1="110" x2="1180" y2="70" style="animation-delay:-4.1s"/>
      </g>`;
  }

  function construirSVG() {
    const r = aleatorio(7);

    let estrellas = '';
    for (let i = 0; i < 110; i++) {
      const x = r() * ANCHO;
      const y = r() * 430;
      const radio = 0.6 + r() * 1.8;
      const retraso = (r() * 4).toFixed(2);
      estrellas += `<circle class="estrella" cx="${x}" cy="${y}" r="${radio}" style="animation-delay:-${retraso}s"/>`;
    }

    let flores = '';
    for (let i = 0; i < NUM_FLORES; i++) {
      const x = 90 + i * ((ANCHO - 180) / (NUM_FLORES - 1)) + (r() - 0.5) * 60;
      const y = 845 + r() * 30;
      flores += flor(i, x, y, COLORES_FLOR[i % COLORES_FLOR.length], (r() * 4).toFixed(1));
    }

    let hongos = '';
    for (let i = 0; i < 7; i++) {
      let x = 120 + r() * (ANCHO - 240);
      if (dentro(x, ZONA_LAGO)) x -= 520; // que no queden sobre el agua
      hongos += hongo(x, 805 + r() * 40, 0.8 + r() * 0.7);
    }

    let luciernagas = '';
    for (let i = 0; i < NUM_LUCIERNAGAS; i++) {
      const x = r() * ANCHO;
      const y = 300 + r() * 520;
      const dx = Math.round((r() - 0.5) * 140);
      const dy = Math.round((r() - 0.5) * 100);
      const dur = (5 + r() * 6).toFixed(1);
      const parpadeo = (1.2 + r() * 2).toFixed(1);
      const retraso = (r() * 6).toFixed(1);
      const radio = (2.6 + r() * 2.2).toFixed(1);
      luciernagas += `
        <g class="luciernaga" data-i="${i}" transform="translate(${x.toFixed(0)},${y.toFixed(0)})">
          <circle r="${radio}" style="--dx:${dx}px;--dy:${dy}px;animation-duration:${dur}s,${parpadeo}s;animation-delay:-${retraso}s,-${retraso}s"/>
        </g>`;
    }

    const conejos = `
      <g class="animal conejos">
        ${conejo(360, 838, 1, false, '0')}
        ${conejo(430, 850, 0.8, true, '1.3')}
      </g>`;

    return `
    <svg class="bosque-svg" viewBox="0 0 ${ANCHO} ${ALTO}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="bq-cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#1e0f45"/>
          <stop offset="0.45" stop-color="#5a2a86"/>
          <stop offset="0.8" stop-color="#b65a9e"/>
          <stop offset="1" stop-color="#f2a3c4"/>
        </linearGradient>
        <radialGradient id="bq-halo-luna">
          <stop offset="0" stop-color="#fff0f6" stop-opacity="0.9"/>
          <stop offset="1" stop-color="#ffd6ec" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="bq-agua" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#3d2a7a"/>
          <stop offset="1" stop-color="#20184a"/>
        </linearGradient>
        <linearGradient id="bq-niebla" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#c9c9d6" stop-opacity="0"/>
          <stop offset="1" stop-color="#c9c9d6" stop-opacity="0.85"/>
        </linearGradient>
        <linearGradient id="bq-aurora1" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#7cffcb" stop-opacity="0"/>
          <stop offset=".3" stop-color="#7cffcb" stop-opacity=".55"/>
          <stop offset=".65" stop-color="#ff9ad5" stop-opacity=".5"/>
          <stop offset="1" stop-color="#b48bff" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="bq-aurora2" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#b48bff" stop-opacity="0"/>
          <stop offset=".4" stop-color="#b48bff" stop-opacity=".45"/>
          <stop offset=".75" stop-color="#7cffcb" stop-opacity=".4"/>
          <stop offset="1" stop-color="#7cffcb" stop-opacity="0"/>
        </linearGradient>
        <filter id="bq-brillo" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="6"/>
        </filter>
        <filter id="bq-brillo-grande" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="40"/>
        </filter>
      </defs>

      <g class="escena">
        <rect width="${ANCHO}" height="${ALTO}" fill="url(#bq-cielo)"/>
        <g class="estrellas">${estrellas}</g>
        ${aurora()}
        <circle class="luna-halo" cx="1270" cy="170" r="190" fill="url(#bq-halo-luna)"/>
        <circle cx="1270" cy="170" r="62" fill="#fff0f6"/>
        <path d="M0,560 L180,430 L330,520 L520,380 L720,510 L900,400 L1080,520 L1260,410 L1440,500 L1600,440 L1600,900 L0,900 Z" fill="#5b3d82"/>
        <g>${capaDeArboles(r, 16, 640, 0.75, 1.0, '#2f4f6a', [])}</g>
        <g>${capaDeArboles(r, 12, 730, 1.0, 1.35, '#2f6a63', [ZONA_ARBOL])}</g>
        ${arbolMagico(r)}
        <path d="M0,790 Q400,750 800,785 T1600,775 L1600,900 L0,900 Z" fill="#2f5e4c"/>
        ${lago()}
        <g>${capaDeArboles(r, 6, 880, 1.6, 2.0, '#3c8a5e', [ZONA_ARBOL, ZONA_LAGO])}</g>
        ${ciervo()}
        ${conejos}
        <g class="hongos">${hongos}</g>
        <g class="flores">${flores}</g>
      </g>

      <g class="luciernagas">${luciernagas}</g>
      <rect class="niebla" y="520" width="${ANCHO}" height="380" fill="url(#bq-niebla)"/>
    </svg>
    <div class="bosque-destello"></div>`;
  }

  const ESTILOS = `
    .bosque { position: relative; overflow: hidden; --luz: 0; background: #1e0f45; }
    .bosque-svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }

    /* El color vuelve poco a poco */
    .bosque .escena {
      filter: grayscale(calc(1 - var(--luz))) brightness(calc(0.45 + 0.55 * var(--luz))) saturate(calc(0.5 + 0.8 * var(--luz)));
      transition: filter 2.2s ease;
    }
    .bosque .luna-halo { opacity: calc(0.15 + 0.85 * var(--luz)); transition: opacity 2.2s ease; }
    .bosque .niebla { opacity: calc(0.75 * (1 - var(--luz))); transition: opacity 2.5s ease; }

    .bosque .estrella { fill: #fff; animation: bq-titilar 4s ease-in-out infinite; }
    @keyframes bq-titilar { 0%,100% { opacity: .25 } 50% { opacity: 1 } }

    /* Viento: los árboles y flores se mecen */
    .bosque .mecer { transform-box: fill-box; transform-origin: 50% 100%; animation: bq-mecer 6s ease-in-out infinite; }
    .bosque .mecer-flor { animation-duration: 3.5s; }
    .bosque .mecer-lento { animation-duration: 9s; }
    @keyframes bq-mecer { 0%,100% { transform: rotate(-1.2deg) } 50% { transform: rotate(1.2deg) } }

    /* Flores: cerradas y grises -> abiertas y brillantes */
    .bosque .flor-cabeza { transform-box: fill-box; transform-origin: center; }
    .bosque .flor-petalos { transform-box: fill-box; transform-origin: center; transform: scale(.25); transition: transform 1.2s cubic-bezier(.2,1.6,.4,1); }
    .bosque .flor-halo { opacity: 0; filter: url(#bq-brillo); transition: opacity 1.5s ease; }
    .bosque .flor.abierta .flor-petalos { transform: scale(1); }
    .bosque .flor.abierta .flor-halo { opacity: .55; animation: bq-respirar 3s ease-in-out infinite; }
    @keyframes bq-respirar { 0%,100% { opacity: .35 } 50% { opacity: .7 } }

    /* Hongos que brillan */
    .bosque .hongo-halo { opacity: 0; filter: url(#bq-brillo); transition: opacity 2s ease; }
    .bosque.con-hongos .hongo-halo { opacity: .6; animation: bq-respirar 4s ease-in-out infinite; }

    /* Árbol mágico: se enciende luz por luz */
    .bosque .arbol-halo { opacity: calc(var(--luz) * var(--luz) * .55); filter: url(#bq-brillo-grande); transition: opacity 2.5s ease; }
    .bosque .luz-arbol { fill: #fff1a8; opacity: 0; filter: drop-shadow(0 0 6px #ffe36d); transition: opacity 1.2s ease; }
    .bosque .luz-arbol.encendida { opacity: 1; animation: bq-respirar 2.5s ease-in-out infinite; }
    .bosque .raiz-luz { opacity: 0; filter: drop-shadow(0 0 6px #ff9ad5); transition: opacity 2s ease; }
    .bosque.despierto .raiz-luz { opacity: 1; animation: bq-respirar 2s ease-in-out infinite; }
    .bosque.despierto .arbol-halo { animation: bq-latido 3s ease-in-out infinite; }
    @keyframes bq-latido { 0%,100% { opacity: .45 } 50% { opacity: .8 } }

    /* Animalitos: aparecen con la luz */
    .bosque .animal { opacity: 0; transition: opacity 1.8s ease; }
    .bosque .animal.visible { opacity: 1; }
    .bosque .buho .ojo { animation: bq-parpadeo-buho 5s infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes bq-parpadeo-buho { 0%,92%,100% { transform: scaleY(1) } 95% { transform: scaleY(.1) } }
    .bosque .saltar { transform-box: fill-box; transform-origin: 50% 100%; animation: bq-saltar 3.2s ease-in-out infinite; }
    @keyframes bq-saltar { 0%,70%,100% { transform: translateY(0) } 80% { transform: translateY(-14px) } 90% { transform: translateY(0) } }

    /* Lago */
    .bosque .reflejo-luna ellipse { opacity: calc(.15 + .7 * var(--luz)); animation: bq-brillo-agua 2.8s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes bq-brillo-agua { 0%,100% { transform: scaleX(1) } 50% { transform: scaleX(1.35) } }
    .bosque .ondas ellipse { transform-box: fill-box; transform-origin: center; animation: bq-onda 4s ease-out infinite; }
    @keyframes bq-onda { 0% { transform: scale(.6); opacity: 0 } 30% { opacity: 1 } 100% { transform: scale(1.6); opacity: 0 } }

    /* Final especial: aurora y estrellas fugaces */
    .bosque .aurora { opacity: 0; transition: opacity 3s ease; }
    .bosque.despierto .aurora { opacity: 1; }
    .bosque .aurora-banda { animation: bq-aurora 9s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    .bosque .aurora-banda-2 { animation-duration: 12s; animation-direction: reverse; }
    @keyframes bq-aurora { 0%,100% { transform: translateX(0) scaleY(1) } 50% { transform: translateX(-60px) scaleY(1.25) } }
    .bosque .fugaz { stroke: #fff; stroke-width: 2.5; stroke-linecap: round; opacity: 0; stroke-dasharray: 140; stroke-dashoffset: 140; }
    .bosque.despierto .fugaz { animation: bq-fugaz 6s linear infinite; }
    @keyframes bq-fugaz { 0% { stroke-dashoffset: 140; opacity: 0 } 3% { opacity: 1 } 12% { stroke-dashoffset: -140; opacity: 0 } 100% { stroke-dashoffset: -140; opacity: 0 } }

    /* Luciérnagas */
    .bosque .luciernaga circle {
      fill: #fff6b0; opacity: 0; filter: drop-shadow(0 0 7px #ffe66d) drop-shadow(0 0 3px #fff);
      animation-name: bq-volar, bq-parpadear; animation-iteration-count: infinite, infinite;
      animation-timing-function: ease-in-out, ease-in-out; transition: opacity 1.5s ease;
    }
    .bosque .luciernaga.activa circle { opacity: 1; }
    @keyframes bq-volar { 0%,100% { transform: translate(0,0) } 50% { transform: translate(var(--dx), var(--dy)) } }
    @keyframes bq-parpadear { 0%,100% { fill-opacity: .35 } 50% { fill-opacity: 1 } }

    /* Destello cuando el bosque gana luz */
    .bosque-destello {
      position: absolute; inset: 0; pointer-events: none; opacity: 0;
      background: radial-gradient(circle at 50% 45%, rgba(255,220,240,.6), rgba(255,220,240,0) 60%);
    }
    .bosque-destello.activo { animation: bq-destello 1.6s ease-out; }
    @keyframes bq-destello { 0% { opacity: 0 } 25% { opacity: 1 } 100% { opacity: 0 } }

    @media (prefers-reduced-motion: reduce) {
      .bosque * { animation: none !important; transition: none !important; }
    }
  `;

  function inyectarEstilos() {
    if (document.getElementById('bosque-estilos')) return;
    const style = document.createElement('style');
    style.id = 'bosque-estilos';
    style.textContent = ESTILOS;
    document.head.appendChild(style);
  }

  function iniciarBosque(contenedor) {
    inyectarEstilos();
    raiz = document.createElement('div');
    raiz.className = 'bosque';
    raiz.style.position = 'absolute';
    raiz.style.inset = '0';
    raiz.innerHTML = construirSVG();
    contenedor.prepend(raiz);
    luzActual = 0;
    aplicarLuz(0, false);
  }

  function aplicarLuz(progreso, conDestello) {
    raiz.style.setProperty('--luz', progreso.toFixed(3));

    raiz.querySelectorAll('.flor').forEach((el) => {
      const i = Number(el.dataset.i);
      el.classList.toggle('abierta', progreso >= (i + 1) / NUM_FLORES - 0.001);
    });

    const luciernagas = Math.round(progreso * NUM_LUCIERNAGAS);
    raiz.querySelectorAll('.luciernaga').forEach((el) => {
      el.classList.toggle('activa', Number(el.dataset.i) < luciernagas);
    });

    const luces = Math.round(progreso * NUM_LUCES_ARBOL);
    raiz.querySelectorAll('.luz-arbol').forEach((el) => {
      el.classList.toggle('encendida', Number(el.dataset.i) < luces);
    });

    raiz.querySelector('.buho').classList.toggle('visible', progreso >= UMBRAL.buho);
    raiz.querySelector('.conejos').classList.toggle('visible', progreso >= UMBRAL.conejos);
    raiz.querySelector('.ciervo').classList.toggle('visible', progreso >= UMBRAL.ciervo);
    raiz.classList.toggle('con-hongos', progreso >= UMBRAL.hongos);
    raiz.classList.toggle('despierto', progreso >= UMBRAL.despierto);

    if (conDestello) {
      const destello = raiz.querySelector('.bosque-destello');
      destello.classList.remove('activo');
      void destello.offsetWidth; // reinicia la animación
      destello.classList.add('activo');
    }
  }

  function setLuzDelBosque(progreso) {
    if (!raiz) return;
    const p = Math.max(0, Math.min(1, Number(progreso) || 0));
    aplicarLuz(p, p > luzActual);
    luzActual = p;
  }

  window.Bosque = { iniciarBosque, setLuzDelBosque };
})();
