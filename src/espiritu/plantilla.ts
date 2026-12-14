// Generado del prototipo aprobado (prueba-bosque/ver-espiritu.html).
export const plantilla = (IMG: string): string => `
<div class="foco"></div>

  <div class="espiritu">
    <div class="esp-flotar">
      <div class="esp-halo"></div>
      <div class="esp-portal"></div>
      <img src="${IMG}" alt="Espíritu del Bosque">
      <i class="chispa" style="--r:120px;--t:7s;--d:0s"></i>
      <i class="chispa" style="--r:95px;--t:5.5s;--d:-2s"></i>
      <i class="chispa" style="--r:140px;--t:9s;--d:-4s"></i>
      <i class="chispa" style="--r:80px;--t:6.5s;--d:-1s"></i>
    </div>
  </div>

  <div class="burbuja" role="dialog" aria-live="polite">
    <div class="nombre">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 3.2a8.8 8.8 0 1 0 5.3 13.6A7.2 7.2 0 0 1 15.5 3.2z" fill="#ffe7a3"/><circle cx="19" cy="5" r="1.3" fill="#fff6d6"/></svg>
      Espíritu del Bosque
    </div>
    <!-- Colita curva: el relleno tapa el borde de la burbuja para que parezca una sola pieza -->
    <svg class="colita" viewBox="0 0 46 42" aria-hidden="true">
      <path d="M2,0 C10,12 10,26 4,40 C18,32 30,18 40,0 Z" fill="#f7e4c6"/>
      <path d="M2,0 C10,12 10,26 4,40 C18,32 30,18 40,0" fill="none" stroke="#e2b462" stroke-width="1.5" stroke-linejoin="round"/>
      <rect x="0" y="-3" width="44" height="4.5" fill="#f7e4c6"/>
    </svg>
    <!-- Piezas reutilizables de la enredadera: hoja con nervadura, flor de 5 pétalos, capullo, estrellita -->
    <svg width="0" height="0" style="position:absolute" aria-hidden="true">
      <defs>
        <linearGradient id="g-hoja" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c3e09a"/><stop offset="1" stop-color="#7fa656"/></linearGradient>
        <radialGradient id="g-petalo" cx=".5" cy=".85" r=".9"><stop offset="0" stop-color="#fff4f8"/><stop offset=".55" stop-color="#f9c2d6"/><stop offset="1" stop-color="#ee8fb2"/></radialGradient>
        <radialGradient id="g-centro"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#f2b84b"/></radialGradient>
        <symbol id="s-hoja" viewBox="-2 -14 32 20" overflow="visible">
          <path d="M0,0 C5,-11 17,-13 27,-7 C21,2 10,5 0,0 Z" fill="url(#g-hoja)"/>
          <path d="M1,-1 C9,-5 17,-7 25,-7.5 M9,-4 L12,-9 M15,-6 L19,-10 M9,-4 L13,0 M16,-6 L20,-2" stroke="#678a43" stroke-width=".8" fill="none" stroke-linecap="round"/>
        </symbol>
        <symbol id="s-flor" viewBox="-12 -12 24 24" overflow="visible">
          <g>
            <ellipse cx="0" cy="-6" rx="4.6" ry="6.4" fill="url(#g-petalo)"/>
            <ellipse cx="0" cy="-6" rx="4.6" ry="6.4" fill="url(#g-petalo)" transform="rotate(72)"/>
            <ellipse cx="0" cy="-6" rx="4.6" ry="6.4" fill="url(#g-petalo)" transform="rotate(144)"/>
            <ellipse cx="0" cy="-6" rx="4.6" ry="6.4" fill="url(#g-petalo)" transform="rotate(216)"/>
            <ellipse cx="0" cy="-6" rx="4.6" ry="6.4" fill="url(#g-petalo)" transform="rotate(288)"/>
          </g>
          <circle r="3" fill="url(#g-centro)"/>
          <circle cx="-1" cy="-1" r=".7" fill="#c98a2a"/><circle cx="1.2" cy=".4" r=".6" fill="#c98a2a"/><circle cx="-.2" cy="1.3" r=".6" fill="#c98a2a"/>
        </symbol>
        <symbol id="s-capullo" viewBox="-5 -12 10 14" overflow="visible">
          <path d="M0,0 C-4,-4 -3,-10 0,-12 C3,-10 4,-4 0,0 Z" fill="#f6a9c4"/>
          <path d="M0,0 C-3,-2 -4,-5 -3,-7 M0,0 C3,-2 4,-5 3,-7" stroke="#86ab5e" stroke-width="1.4" fill="none" stroke-linecap="round"/>
        </symbol>
        <symbol id="s-brillo" viewBox="-5 -5 10 10" overflow="visible">
          <path d="M0,-5 Q.8,-.8 5,0 Q.8,.8 0,5 Q-.8,.8 -5,0 Q-.8,-.8 0,-5 Z" fill="#fff6c9"/>
        </symbol>
        <radialGradient id="g-petalo-lila" cx=".5" cy=".85" r=".9"><stop offset="0" stop-color="#fbf4ff"/><stop offset=".55" stop-color="#d9c2fb"/><stop offset="1" stop-color="#ab86ea"/></radialGradient>
        <radialGradient id="g-petalo-blanco" cx=".5" cy=".85" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#fff6ea"/><stop offset="1" stop-color="#f3dcc2"/></radialGradient>
        <radialGradient id="g-resplandor"><stop offset="0" stop-color="#fff3c9" stop-opacity=".95"/><stop offset=".5" stop-color="#ffd6ec" stop-opacity=".45"/><stop offset="1" stop-color="#ffd6ec" stop-opacity="0"/></radialGradient>
        <linearGradient id="g-oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".5" stop-color="#f5c84f"/><stop offset="1" stop-color="#d79a2c"/></linearGradient>
        <symbol id="s-flor-lila" viewBox="-12 -12 24 24" overflow="visible">
          <g fill="url(#g-petalo-lila)">
            <ellipse cx="0" cy="-6" rx="4.6" ry="6.4"/><ellipse cx="0" cy="-6" rx="4.6" ry="6.4" transform="rotate(72)"/>
            <ellipse cx="0" cy="-6" rx="4.6" ry="6.4" transform="rotate(144)"/><ellipse cx="0" cy="-6" rx="4.6" ry="6.4" transform="rotate(216)"/>
            <ellipse cx="0" cy="-6" rx="4.6" ry="6.4" transform="rotate(288)"/>
          </g>
          <circle r="3" fill="url(#g-centro)"/>
        </symbol>
        <symbol id="s-flor-blanca" viewBox="-12 -12 24 24" overflow="visible">
          <g fill="url(#g-petalo-blanco)">
            <ellipse cx="0" cy="-6" rx="4.6" ry="6.4"/><ellipse cx="0" cy="-6" rx="4.6" ry="6.4" transform="rotate(72)"/>
            <ellipse cx="0" cy="-6" rx="4.6" ry="6.4" transform="rotate(144)"/><ellipse cx="0" cy="-6" rx="4.6" ry="6.4" transform="rotate(216)"/>
            <ellipse cx="0" cy="-6" rx="4.6" ry="6.4" transform="rotate(288)"/>
          </g>
          <circle r="3" fill="url(#g-centro)"/>
        </symbol>
      </defs>
    </svg>

    <!-- Ramillete de tres flores de luz, con resplandor -->
    <svg class="flores-luz" viewBox="0 0 112 78" aria-hidden="true">
      <circle class="latir" cx="62" cy="36" r="34" fill="url(#g-resplandor)"/>
      <!-- hojitas asomando por detrás -->
      <use href="#s-hoja" width="32" height="20" transform="translate(48,40) rotate(160) scale(.75)"/>
      <use href="#s-hoja" width="32" height="20" transform="translate(70,30) rotate(-35) scale(.7)"/>
      <use href="#s-hoja" width="32" height="20" transform="translate(84,48) rotate(40) scale(.65)"/>
      <!-- capullos -->
      <use href="#s-capullo" width="10" height="14" transform="translate(28,30) rotate(-55) scale(.75)"/>
      <use href="#s-capullo" width="10" height="14" transform="translate(100,30) rotate(40) scale(.7)"/>
      <!-- flores de distintos tamaños -->
      <use href="#s-flor-blanca" width="24" height="24" transform="translate(40,26) scale(.75) rotate(-12)"/>
      <use href="#s-flor-lila" width="24" height="24" transform="translate(84,40) scale(.85) rotate(18)"/>
      <use href="#s-flor-lila" width="24" height="24" transform="translate(48,48) scale(.55) rotate(40)"/>
      <use href="#s-flor-blanca" width="24" height="24" transform="translate(92,20) scale(.5) rotate(10)"/>
      <use href="#s-flor" width="24" height="24" transform="translate(66,32) scale(1.2)"/>
      <!-- estrellitas -->
      <use href="#s-brillo" class="brillito" width="10" height="10" transform="translate(30,14) scale(.8)"/>
      <use href="#s-brillo" class="brillito" width="10" height="10" transform="translate(104,10) scale(.6)" style="animation-delay:-1.3s"/>
      <use href="#s-brillo" class="brillito" width="10" height="10" transform="translate(66,8) scale(.5)" style="animation-delay:-2s"/>
    </svg>

    <!-- Dije de estrella dorada que cuelga y se mece -->
    <svg class="dije" viewBox="0 0 26 56" aria-hidden="true">
      <line x1="13" y1="0" x2="13" y2="30" stroke="#d9a94b" stroke-width="1"/>
      <circle cx="13" cy="30" r="1.6" fill="#e9bd5c"/>
      <circle class="latir-dije" cx="13" cy="43" r="11" fill="url(#g-resplandor)"/>
      <path d="M13,32 L15.9,39.4 23.6,40.1 17.7,45 19.6,52.6 13,48.4 6.4,52.6 8.3,45 2.4,40.1 10.1,39.4 Z" fill="url(#g-oro)" stroke="#c88a22" stroke-width=".6" stroke-linejoin="round"/>
      <path d="M13,36 L14.2,40.4" stroke="#fff8d8" stroke-width="1.2" stroke-linecap="round"/>
    </svg>

    <!-- Reflejo de cristal -->
    <div class="reflejo"></div>
    <!-- Luciérnagas alrededor -->
    <i class="luci" style="top:-14px; left:46%; --t:7s; --d:-1s"></i>
    <i class="luci" style="top:34%; right:-16px; --t:6s; --d:-3s"></i>
    <i class="luci" style="bottom:-12px; right:28%; --t:8s; --d:-2s"></i>
    <i class="luci" style="top:46%; left:-14px; --t:6.5s; --d:-4s; width:5px; height:5px"></i>

    <div class="texto" data-esp="texto"></div>
    <!-- Bienvenida: el Espíritu pregunta el nombre para el ranking (solo se muestra la primera vez) -->
    <form class="saludo" data-esp="saludo" hidden novalidate>
      <input data-esp="saludo-nombre" type="text" maxlength="16" autocomplete="nickname" placeholder="Tu nombre" aria-label="Tu nombre para el ranking">
      <button type="submit" class="otra">Así me llamo ✦</button>
      <small class="saludo-aviso" data-esp="saludo-aviso" role="alert"></small>
      <button type="button" class="saludo-omitir" data-esp="saludo-omitir">Ahora no</button>
    </form>
    <div class="pie">
      <small data-esp="info"></small>
      <div class="botones">
        <button class="otra" data-esp="otra">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.6 7.1 7.4.3-5.8 4.6 2 7.2L12 16.6l-6.2 4.1 2-7.2L2 8.9l7.4-.3z" fill="#ffe08a"/></svg>
          Otra pista
        </button>
        <button class="gracias" data-esp="gracias">Gracias</button>
      </div>
    </div>
  </div>

  <button class="llamar" data-esp="llamar" aria-label="Pedir una pista al Espíritu del Bosque">
    <img src="${IMG}" alt="">
    <span>Pedir pista</span>
  </button>
`;
