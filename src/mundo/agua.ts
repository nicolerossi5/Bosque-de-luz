// Agua viva: un shader WebGL pequeño que solo dibuja sobre el lago y la cascada.
// Toma la propia ilustración y la ondula (el reflejo de la luna y del venado se mecen),
// le suma destellos suaves y hace correr la cascada. Para no gastar de más:
// área chica, 30 cuadros por segundo y apagado mientras el lago no está iluminado,
// la pestaña está oculta o la persona prefiere menos movimiento.

const ANCHO_IMG = 1536;
const ALTO_IMG = 1024;

// Rectángulo de la ilustración donde trabaja el shader.
const CAJA = { x: 930, y: 640, w: 606, h: 300 };

// Lago y arroyo (coordenadas de la ilustración).
const LAGO: ReadonlyArray<[number, number]> = [
  [962, 868], [1000, 857], [1080, 850], [1150, 838], [1200, 824], [1260, 815], [1350, 807],
  [1536, 805], [1536, 904], [1480, 910], [1350, 917], [1250, 922], [1150, 922], [1080, 912],
  [1000, 897], [966, 884],
];
const ARROYO: ReadonlyArray<[number, number]> = [
  [1292, 789], [1305, 771], [1340, 761], [1390, 754], [1440, 754], [1468, 768], [1456, 784], [1340, 790],
];
// La caída de agua (con su espuma abajo), con la forma que tiene en la ilustración.
const CASCADA: ReadonlyArray<[number, number]> = [
  [1403, 686], [1428, 686], [1426, 736], [1430, 746], [1386, 746], [1391, 736],
];
const LUNA_REFLEJO = { x: 1335, y: 875 };

const VERTICES = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAGMENTOS = `
precision mediump float;
uniform sampler2D uImg;
uniform sampler2D uMascara;
uniform float uT;
uniform vec2 uCajaPos;
uniform vec2 uCajaTam;
uniform vec2 uImgTam;
uniform vec2 uLuna;
varying vec2 vUv;

void main() {
  vec4 m = texture2D(uMascara, vUv);
  float lago = m.r;
  float cascada = m.g;
  if (lago + cascada < 0.004) discard;

  vec2 p = uCajaPos + vUv * uCajaTam; // en píxeles de la ilustración

  // --- Cascada: solo luz que se suma (no mueve ni tapa la pintura) ---
  // Se aplica únicamente sobre los píxeles claros del agua, así sigue su forma exacta.
  if (lago < 0.01) {
    vec3 base = texture2D(uImg, p / uImgTam).rgb;
    float claro = smoothstep(0.55, 0.85, dot(base, vec3(0.3, 0.5, 0.2)));
    float hilo = sin(p.x * 1.6) * 2.0 + sin(p.x * 0.53) * 3.0;         // cada hilo de agua a su ritmo
    float baja = 0.5 + 0.5 * sin(p.y * 0.16 - uT * 2.6 + hilo);        // brillos que bajan despacio
    float luz = smoothstep(0.65, 1.0, baja) * claro * cascada * 0.16;
    gl_FragColor = vec4(vec3(0.95, 0.95, 1.0) * luz, 0.0);           // alfa 0 = luz sumada
    return;
  }

  // --- Lago: ondulación lenta y suave del reflejo ---
  // Perspectiva: las olas lejanas (arriba) son más finas que las cercanas.
  float cerca = clamp((p.y - 790.0) / 130.0, 0.0, 1.0);
  float escala = mix(0.6, 1.25, cerca);
  float ola1 = sin(p.y * 0.20 / escala + uT * 0.55 + sin(p.x * 0.012 + uT * 0.22) * 1.8);
  float ola2 = sin(p.y * 0.47 / escala - uT * 0.8 + p.x * 0.021);
  // lago² : las olas se apagan suave hacia la orilla, que queda quieta.
  float suave = lago * lago;
  vec2 desp = vec2((ola1 * 1.1 + ola2 * 0.35) * escala, ola2 * 0.3 * escala) * suave;
  vec3 col = texture2D(uImg, (p + desp) / uImgTam).rgb;

  // Destellos muy suaves que aparecen y se apagan lento (más cerca del reflejo de la luna).
  float g = sin(p.x * 0.07 / escala + uT * 0.35 + sin(p.y * 0.4 / escala + uT * 0.3) * 2.4)
          * sin(p.y * 0.42 / escala - uT * 0.6 + p.x * 0.01);
  g = smoothstep(0.9, 1.0, g);
  float luna = exp(-pow((p.x - uLuna.x) / 46.0, 2.0)) * exp(-pow((p.y - uLuna.y) / 42.0, 2.0));
  col += vec3(1.0, 0.93, 0.98) * g * (0.08 + 0.32 * luna) * suave;
  // La luna en el agua respira, muy lento.
  col += vec3(0.06, 0.05, 0.08) * luna * (0.5 + 0.5 * sin(uT * 0.5)) * suave;

  gl_FragColor = vec4(col * lago, lago);
}`;

export interface Agua {
  activar(si: boolean): void;
}

function crearMascara(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = CAJA.w;
  c.height = CAJA.h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const poligono = (puntos: ReadonlyArray<[number, number]>) => {
    ctx.beginPath();
    puntos.forEach(([x, y], i) => (i ? ctx.lineTo(x - CAJA.x, y - CAJA.y) : ctx.moveTo(x - CAJA.x, y - CAJA.y)));
    ctx.closePath();
    ctx.fill();
  };
  ctx.filter = 'blur(5px)'; // borde suave: el agua se funde con la orilla
  ctx.fillStyle = '#f00';
  poligono(LAGO);
  poligono(ARROYO);
  ctx.globalCompositeOperation = 'lighter';
  ctx.filter = 'blur(2px)';
  ctx.fillStyle = '#0f0';
  poligono(CASCADA);
  return c;
}

function compilar(gl: WebGLRenderingContext, tipo: number, fuente: string): WebGLShader | null {
  const s = gl.createShader(tipo);
  if (!s) return null;
  gl.shaderSource(s, fuente);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

function textura(gl: WebGLRenderingContext, unidad: number, fuente: TexImageSource): void {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unidad);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente);
}

/** Crea el lienzo del agua dentro del bosque. Si el navegador no tiene WebGL, no hace nada. */
export function iniciarAgua(contenedor: HTMLElement, antesDe: Element | null, imagen: string): Agua {
  const nada: Agua = { activar() {} };
  const lienzo = document.createElement('canvas');
  lienzo.className = 'bq-agua-gl';
  const gl = lienzo.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return nada;

  const vs = compilar(gl, gl.VERTEX_SHADER, VERTICES);
  const fs = compilar(gl, gl.FRAGMENT_SHADER, FRAGMENTOS);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return nada;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return nada;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = (n: string) => gl.getUniformLocation(prog, n);
  gl.uniform1i(u('uImg'), 0);
  gl.uniform1i(u('uMascara'), 1);
  gl.uniform2f(u('uCajaPos'), CAJA.x, CAJA.y);
  gl.uniform2f(u('uCajaTam'), CAJA.w, CAJA.h);
  gl.uniform2f(u('uImgTam'), ANCHO_IMG, ALTO_IMG);
  gl.uniform2f(u('uLuna'), LUNA_REFLEJO.x, LUNA_REFLEJO.y);
  const uT = u('uT');
  textura(gl, 1, crearMascara());

  let listo = false;
  const img = new Image();
  img.onload = () => {
    textura(gl, 0, img);
    listo = true;
    if (activo) arrancar();
  };
  img.src = imagen;

  contenedor.insertBefore(lienzo, antesDe);

  // Ubicar el lienzo justo encima del lago, igual que "background-size: cover" centrado.
  function ubicar(): void {
    const W = contenedor.clientWidth;
    const H = contenedor.clientHeight;
    const s = Math.max(W / ANCHO_IMG, H / ALTO_IMG);
    const ox = (W - ANCHO_IMG * s) / 2;
    const oy = (H - ALTO_IMG * s) / 2;
    Object.assign(lienzo.style, {
      left: `${ox + CAJA.x * s}px`,
      top: `${oy + CAJA.y * s}px`,
      width: `${CAJA.w * s}px`,
      height: `${CAJA.h * s}px`,
    });
    const calidad = Math.min(window.devicePixelRatio || 1, 1.5);
    lienzo.width = Math.max(1, Math.round(CAJA.w * s * calidad));
    lienzo.height = Math.max(1, Math.round(CAJA.h * s * calidad));
    gl!.viewport(0, 0, lienzo.width, lienzo.height);
    if (listo) dibujar(ultimo);
  }
  new ResizeObserver(ubicar).observe(contenedor);

  const menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activo = false;
  let pedido = 0;
  let ultimo = 0;
  let previo = 0;

  function dibujar(t: number): void {
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.uniform1f(uT, t);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
  }

  function cuadro(ms: number): void {
    pedido = requestAnimationFrame(cuadro);
    if (ms - previo < 33) return; // ~30 cuadros por segundo alcanzan para el agua
    previo = ms;
    ultimo = ms / 1000;
    dibujar(ultimo);
  }

  function arrancar(): void {
    if (pedido || !listo || document.hidden) return;
    if (menosMovimiento.matches) {
      dibujar(0); // una imagen quieta, sin animación
      return;
    }
    pedido = requestAnimationFrame(cuadro);
  }

  function parar(): void {
    cancelAnimationFrame(pedido);
    pedido = 0;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) parar();
    else if (activo) arrancar();
  });

  ubicar();
  return {
    activar(si: boolean) {
      activo = si;
      lienzo.classList.toggle('activa', si);
      if (si) arrancar();
      else window.setTimeout(() => { if (!activo) parar(); }, 4000); // deja terminar el desvanecido
    },
  };
}
