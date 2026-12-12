// El bosque que revive (versión con ilustraciones).
// API: Bosque.iniciarBosque(contenedor) y Bosque.setLuzDelBosque(progreso 0..1)
// La luz nace del árbol mágico y se expande por el bosque a medida que sube el progreso.
(function () {
  const ANCHO = 1536;          // tamaño de la ilustración
  const ALTO = 1024;
  const CENTRO_LUZ = { x: 768, y: 600 };   // base del árbol mágico (de ahí nace la luz)
  const NUM_LUCIERNAGAS = 60;

  // Si existe bosque-apagado, se usa; si no, se simula con filtros.
  const IMG_VIVO = window.BOSQUE_IMG_VIVO || 'arte/bosque-vivo.webp';
  const IMG_APAGADO = window.BOSQUE_IMG_APAGADO === undefined ? 'arte/bosque-apagado.webp' : window.BOSQUE_IMG_APAGADO;

  // Luces aproximadas del árbol en la ilustración (para hacerlas latir).
  const LUCES_ARBOL = [
    [455, 300], [545, 215], [630, 150], [720, 205], [805, 140], [895, 190], [980, 250],
    [1030, 345], [940, 330], [860, 300], [600, 335], [700, 300], [530, 420], [1010, 420],
    [905, 430], [650, 445], [770, 380], [840, 470],
  ];

  let raiz = null;
  let luzActual = 0;

  function aleatorio(semilla) {
    let s = semilla;
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  function construir() {
    const r = aleatorio(11);

    let luces = '';
    LUCES_ARBOL.forEach(([x, y], i) => {
      luces += `<circle class="ba-luz-arbol" data-i="${i}" cx="${x}" cy="${y}" r="16" style="animation-delay:-${(r() * 3).toFixed(1)}s"/>`;
    });

    let luciernagas = '';
    for (let i = 0; i < NUM_LUCIERNAGAS; i++) {
      // Más luciérnagas cerca del suelo y alrededor del árbol.
      const x = r() * ANCHO;
      const y = 380 + r() * 600;
      const dx = Math.round((r() - 0.5) * 130);
      const dy = Math.round((r() - 0.5) * 90);
      const dur = (5 + r() * 6).toFixed(1);
      const parpadeo = (1.2 + r() * 2).toFixed(1);
      const retraso = (r() * 6).toFixed(1);
      luciernagas += `
        <g class="ba-luciernaga" data-i="${i}" transform="translate(${x.toFixed(0)},${y.toFixed(0)})">
          <circle r="${(2.5 + r() * 2.5).toFixed(1)}" style="--dx:${dx}px;--dy:${dy}px;animation-duration:${dur}s,${parpadeo}s;animation-delay:-${retraso}s,-${retraso}s"/>
        </g>`;
    }

    let chispas = '';
    for (let i = 0; i < 26; i++) {
      const x = 250 + r() * 1050;
      const y = 650 + r() * 330;
      chispas += `<circle class="ba-chispa" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.5 + r() * 2).toFixed(1)}" style="animation-delay:-${(r() * 7).toFixed(1)}s;animation-duration:${(5 + r() * 4).toFixed(1)}s"/>`;
    }

    const fondoApagado = IMG_APAGADO
      ? `<div class="ba-capa ba-apagado-img" style="background-image:url('${IMG_APAGADO}')"></div>`
      : `<div class="ba-capa ba-apagado-simulado" style="background-image:url('${IMG_VIVO}')"></div>`;

    return `
      ${fondoApagado}
      <div class="ba-capa ba-vivo" style="background-image:url('${IMG_VIVO}')"></div>
      <div class="ba-capa ba-niebla"></div>
      <div class="ba-capa ba-aurora-brillo"></div>
      <svg class="ba-capa ba-efectos" viewBox="0 0 ${ANCHO} ${ALTO}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id="ba-glow">
            <stop offset="0" stop-color="#fff3b0" stop-opacity="1"/>
            <stop offset=".35" stop-color="#ffd36e" stop-opacity=".6"/>
            <stop offset="1" stop-color="#ffd36e" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="ba-onda">
            <stop offset=".7" stop-color="#ffe9f6" stop-opacity="0"/>
            <stop offset=".92" stop-color="#ffe9f6" stop-opacity=".75"/>
            <stop offset="1" stop-color="#ffe9f6" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <g class="ba-luces-arbol">${luces.replace(/r="16"/g, 'r="16" fill="url(#ba-glow)"')}</g>
        <g class="ba-chispas">${chispas}</g>
        <g class="ba-luciernagas">${luciernagas}</g>
        <g class="ba-fugaces">
          <line class="ba-fugaz" x1="120" y1="90" x2="300" y2="40"/>
          <line class="ba-fugaz" x1="560" y1="60" x2="740" y2="15" style="animation-delay:-2.6s"/>
          <line class="ba-fugaz" x1="1100" y1="70" x2="1280" y2="25" style="animation-delay:-4.4s"/>
        </g>
        <circle class="ba-onda" cx="${CENTRO_LUZ.x}" cy="${CENTRO_LUZ.y}" r="900" fill="url(#ba-onda)"/>
      </svg>
      <div class="ba-capa ba-destello"></div>`;
  }

  const ESTILOS = `
    @property --ba-radio { syntax: '<percentage>'; inherits: true; initial-value: 0%; }
    .bosque-arte { position: absolute; inset: 0; overflow: hidden; background: #120a2a; --luz: 0; --ba-radio: 0%;
                   transition: --ba-radio 2.6s cubic-bezier(.3,.7,.3,1); }
    .bosque-arte .ba-capa { position: absolute; inset: 0; width: 100%; height: 100%;
                            background-size: cover; background-position: center; pointer-events: none; }

    /* Bosque apagado: si no hay imagen propia, se simula a partir de la viva */
    .bosque-arte .ba-apagado-simulado { filter: grayscale(.92) brightness(.38) contrast(.95) hue-rotate(-10deg); }
    .bosque-arte .ba-apagado-simulado::after { content: ''; position: absolute; inset: 0; background: rgba(40,48,80,.35); mix-blend-mode: multiply; }

    /* Bosque vivo: se revela desde el árbol hacia afuera, con borde suave */
    .bosque-arte .ba-vivo {
      -webkit-mask-image: radial-gradient(ellipse var(--ba-radio) calc(var(--ba-radio) * 1.05) at 50% 58%, #000 55%, transparent 100%);
              mask-image: radial-gradient(ellipse var(--ba-radio) calc(var(--ba-radio) * 1.05) at 50% 58%, #000 55%, transparent 100%);
    }

    .bosque-arte .ba-niebla {
      background: linear-gradient(to bottom, rgba(200,200,220,0) 45%, rgba(200,200,220,.55) 100%);
      opacity: calc(1 - var(--luz)); transition: opacity 2.6s ease;
    }

    /* Luces del árbol: se encienden una a una y laten */
    .bosque-arte .ba-luz-arbol { opacity: 0; mix-blend-mode: screen; transition: opacity 1.2s ease; transform-box: fill-box; transform-origin: center; }
    .bosque-arte .ba-luz-arbol.encendida { opacity: .9; animation: ba-latir 2.6s ease-in-out infinite; }
    @keyframes ba-latir { 0%,100% { transform: scale(.75); opacity: .55 } 50% { transform: scale(1.25); opacity: 1 } }

    /* Chispas que suben desde el prado */
    .bosque-arte .ba-chispa { fill: #ffe6f6; opacity: 0; filter: drop-shadow(0 0 4px #ff9ad5); }
    .bosque-arte.con-chispas .ba-chispa { animation: ba-subir 6s linear infinite; }
    @keyframes ba-subir { 0% { transform: translateY(0); opacity: 0 } 15% { opacity: .9 } 100% { transform: translateY(-260px); opacity: 0 } }

    /* Luciérnagas */
    .bosque-arte .ba-luciernaga circle {
      fill: #fff6b0; opacity: 0; filter: drop-shadow(0 0 7px #ffe66d) drop-shadow(0 0 3px #fff);
      animation-name: ba-volar, ba-parpadear; animation-iteration-count: infinite, infinite;
      animation-timing-function: ease-in-out, ease-in-out; transition: opacity 1.5s ease;
    }
    .bosque-arte .ba-luciernaga.activa circle { opacity: 1; }
    @keyframes ba-volar { 0%,100% { transform: translate(0,0) } 50% { transform: translate(var(--dx), var(--dy)) } }
    @keyframes ba-parpadear { 0%,100% { fill-opacity: .35 } 50% { fill-opacity: 1 } }

    /* Final: la aurora brilla más y pasan estrellas fugaces */
    .bosque-arte .ba-aurora-brillo {
      background: radial-gradient(ellipse 60% 28% at 55% 12%, rgba(124,255,203,.35), rgba(255,154,213,.15) 55%, transparent 75%);
      mix-blend-mode: screen; opacity: 0; transition: opacity 3s ease;
    }
    .bosque-arte.despierto .ba-aurora-brillo { opacity: 1; animation: ba-aurora 7s ease-in-out infinite; }
    @keyframes ba-aurora { 0%,100% { transform: translateX(0) scaleY(1); filter: hue-rotate(0deg) } 50% { transform: translateX(-3%) scaleY(1.15); filter: hue-rotate(25deg) } }
    .bosque-arte .ba-fugaz { stroke: #fff; stroke-width: 3; stroke-linecap: round; opacity: 0; stroke-dasharray: 190; stroke-dashoffset: 190; }
    .bosque-arte.despierto .ba-fugaz { animation: ba-fugaz 6.5s linear infinite; }
    @keyframes ba-fugaz { 0% { stroke-dashoffset: 190; opacity: 0 } 3% { opacity: 1 } 13% { stroke-dashoffset: -190; opacity: 0 } 100% { stroke-dashoffset: -190; opacity: 0 } }

    /* Onda de luz que sale del árbol al ganar un nivel */
    .bosque-arte .ba-onda { opacity: 0; transform-box: fill-box; transform-origin: center; transform: scale(.05); }
    .bosque-arte .ba-onda.activa { animation: ba-onda 1.8s ease-out; }
    @keyframes ba-onda { 0% { transform: scale(.05); opacity: 1 } 100% { transform: scale(1); opacity: 0 } }
    .bosque-arte .ba-destello { background: radial-gradient(circle at 50% 58%, rgba(255,236,200,.55), transparent 55%); opacity: 0; }
    .bosque-arte .ba-destello.activo { animation: ba-destello 1.6s ease-out; }
    @keyframes ba-destello { 0% { opacity: 0 } 25% { opacity: 1 } 100% { opacity: 0 } }

    @media (prefers-reduced-motion: reduce) { .bosque-arte * { animation: none !important; } }
  `;

  function iniciarBosque(contenedor) {
    if (!document.getElementById('bosque-arte-estilos')) {
      const s = document.createElement('style');
      s.id = 'bosque-arte-estilos';
      s.textContent = ESTILOS;
      document.head.appendChild(s);
    }
    raiz = document.createElement('div');
    raiz.className = 'bosque-arte';
    raiz.innerHTML = construir();
    contenedor.prepend(raiz);
    luzActual = 0;
    aplicarLuz(0, false);
  }

  function reiniciarAnimacion(el, clase) {
    el.classList.remove(clase);
    void el.getBoundingClientRect();
    el.classList.add(clase);
  }

  function aplicarLuz(p, celebrar) {
    raiz.style.setProperty('--luz', p.toFixed(3));
    // Un poquito de luz siempre en el corazón del árbol; al 100% cubre todo.
    raiz.style.setProperty('--ba-radio', (p === 0 ? 0 : 12 + p * 150).toFixed(1) + '%');

    const luces = Math.round(p * LUCES_ARBOL.length);
    raiz.querySelectorAll('.ba-luz-arbol').forEach((el) => el.classList.toggle('encendida', Number(el.dataset.i) < luces));
    const bichos = Math.round(p * NUM_LUCIERNAGAS);
    raiz.querySelectorAll('.ba-luciernaga').forEach((el) => el.classList.toggle('activa', Number(el.dataset.i) < bichos));
    raiz.classList.toggle('con-chispas', p >= 0.3);
    raiz.classList.toggle('despierto', p >= 0.999);

    if (celebrar) {
      reiniciarAnimacion(raiz.querySelector('.ba-onda'), 'activa');
      reiniciarAnimacion(raiz.querySelector('.ba-destello'), 'activo');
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
