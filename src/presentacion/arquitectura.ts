// La arquitectura en AWS contada como en el juego: un rayo de luz viaja de servicio en servicio.
// Va en láminas, una historia por lámina (pocos nodos y mucho espacio), con pasos numerados,
// y termina con un resumen de los seis servicios.
import { leer, pausa, subtitulo } from './comun';

const NS = 'http://www.w3.org/2000/svg';
const ANCHO = 1600;
const ALTO = 640;

type Icono = 'jugadora' | 'github' | 'amplify' | 'lambda' | 'dynamo' | 'bedrock' | 'cloudwatch' | 'budgets';
type Color = 'oro' | 'rosa' | 'azul';

interface Nodo {
  id: string;
  titulo: string;
  detalle: string;
  x: number;
  y: number;
  icono: Icono;
}

const ICONOS: Record<Icono, string> = {
  jugadora: '<path d="M-24,-8 Q-24,-18 -14,-18 L14,-18 Q24,-18 24,-8 L28,12 Q30,22 20,22 Q14,22 10,14 L-10,14 Q-14,22 -20,22 Q-30,22 -28,12 Z"/><path d="M-14,-6 V6 M-20,0 H-8"/><circle cx="12" cy="-4" r="2.6"/><circle cx="18" cy="3" r="2.6"/>',
  github: '<circle cx="-12" cy="-18" r="6"/><circle cx="-12" cy="20" r="6"/><circle cx="14" cy="-4" r="6"/><path d="M-12,-12 V14 M14,2 Q14,12 -6,16"/>',
  amplify: '<path d="M-26,18 L-6,-22 L4,-2 L-8,18 Z"/><path d="M-2,18 L10,-6 L26,18 Z"/>',
  lambda: '<path d="M-18,-26 Q-8,-26 -4,-16 L18,26 M-2,-6 L-20,26"/>',
  dynamo: '<ellipse cx="0" cy="-16" rx="22" ry="8"/><path d="M-22,-16 V16 Q-22,24 0,24 Q22,24 22,16 V-16 M-22,0 Q-22,8 0,8 Q22,8 22,0"/>',
  bedrock: '<path d="M0,-28 Q4,-4 28,0 Q4,4 0,28 Q-4,4 -28,0 Q-4,-4 0,-28 Z"/><circle cx="18" cy="-18" r="3"/><circle cx="-16" cy="18" r="2.4"/>',
  cloudwatch: '<path d="M-22,16 L-10,2 L0,10 L12,-8 L22,-2"/><path d="M-24,22 H24"/>',
  budgets: '<circle cx="0" cy="0" r="18"/><path d="M0,-10 V10 M6,-6 Q0,-10 -5,-6 Q-8,-1 0,0 Q8,1 5,6 Q0,10 -6,6"/>',
};

const R = 70;

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

const DEFS = `<defs>
  <radialGradient id="arq-nodo" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="#4a3b70"/><stop offset="1" stop-color="#191430"/></radialGradient>
  <radialGradient id="arq-luz-oro"><stop offset="0" stop-color="#fffbe6"/><stop offset=".35" stop-color="#ffe08a" stop-opacity=".95"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
  <radialGradient id="arq-luz-rosa"><stop offset="0" stop-color="#fff2f8"/><stop offset=".35" stop-color="#ff9ec4" stop-opacity=".95"/><stop offset="1" stop-color="#ff7fb0" stop-opacity="0"/></radialGradient>
  <radialGradient id="arq-luz-azul"><stop offset="0" stop-color="#f0f8ff"/><stop offset=".35" stop-color="#8fd0ff" stop-opacity=".95"/><stop offset="1" stop-color="#6fb8ff" stop-opacity="0"/></radialGradient>
</defs>`;

/** Una lámina: título, nodos bien separados y herramientas para mover la luz entre ellos. */
async function lamina(capa: HTMLElement, numero: number, titulo: string, nodos: Nodo[]) {
  const escena = document.createElement('section');
  escena.className = 'pres-arquitectura';
  const cabeza = document.createElement('header');
  cabeza.className = 'pres-arq-cabeza';
  cabeza.innerHTML = `<span class="pres-arq-numero">Arquitectura en AWS · ${numero} de 4</span>`;
  const h = document.createElement('h2');
  h.className = 'pres-arq-titulo';
  h.textContent = titulo;
  cabeza.append(h);
  const svg = el('svg', { viewBox: `0 0 ${ANCHO} ${ALTO}`, class: 'pres-arq-svg', 'aria-hidden': 'true' });
  svg.innerHTML = DEFS;
  const caminos = el('g');
  const capaNodos = el('g');
  const capaLuz = el('g');
  svg.append(caminos, capaNodos, capaLuz);
  escena.append(cabeza, svg);
  capa.append(escena);

  const grupos = new Map<string, SVGGElement>();
  for (const n of nodos) {
    const g = el('g', { class: 'arq-nodo', transform: `translate(${n.x} ${n.y})` });
    g.innerHTML = `
      <circle class="arq-halo" r="${R * 1.6}" fill="url(#arq-luz-oro)" />
      <circle class="arq-cuerpo" r="${R}" fill="url(#arq-nodo)" />
      <circle class="arq-anillo" r="${R - 7}" />
      <g class="arq-icono" transform="scale(1.15)">${ICONOS[n.icono]}</g>
      <text class="arq-nombre" y="${R + 40}">${n.titulo}</text>
      <text class="arq-detalle" y="${R + 70}">${n.detalle}</text>`;
    capaNodos.append(g);
    grupos.set(n.id, g);
  }
  const nodo = (id: string) => nodos.find((n) => n.id === id)!;

  await pausa(40);
  escena.classList.add('visible');
  await pausa(250);
  for (const n of nodos) {
    grupos.get(n.id)!.classList.add('aparece');
    await pausa(110);
  }
  await pausa(200);

  const encender = (id: string) => {
    const g = grupos.get(id)!;
    g.classList.remove('llega');
    void g.getBoundingClientRect();
    g.classList.add('encendido', 'llega');
  };

  /** El rayo de luz viaja de un servicio a otro, deja el camino encendido y su paso numerado. */
  async function rayo(desde: string, hasta: string, paso: number, etiqueta: string, color: Color = 'oro', curva = 0, ms = 800): Promise<void> {
    const a = nodo(desde);
    const b = nodo(hasta);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const largo = Math.hypot(dx, dy);
    const ux = dx / largo;
    const uy = dy / largo;
    const x1 = a.x + ux * (R + 10);
    const y1 = a.y + uy * (R + 10);
    const x2 = b.x - ux * (R + 10);
    const y2 = b.y - uy * (R + 10);
    const cx = (x1 + x2) / 2 - uy * largo * curva;
    const cy = (y1 + y2) / 2 + ux * largo * curva;
    const camino = el('path', { d: `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`, class: `arq-camino ${color}` });
    caminos.append(camino);
    const total = camino.getTotalLength();
    camino.style.strokeDasharray = `${total}`;
    camino.style.strokeDashoffset = `${total}`;
    const cabezaLuz = el('circle', { r: 24, fill: `url(#arq-luz-${color})` });
    const nucleo = el('circle', { r: 6, class: `arq-nucleo ${color}` });
    capaLuz.append(cabezaLuz, nucleo);
    await new Promise<void>((listo) => {
      const inicio = performance.now();
      const avanzar = (ahora: number) => {
        const t = Math.min(1, (ahora - inicio) / ms);
        const suave = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        const p = camino.getPointAtLength(total * suave);
        cabezaLuz.setAttribute('cx', String(p.x));
        cabezaLuz.setAttribute('cy', String(p.y));
        nucleo.setAttribute('cx', String(p.x));
        nucleo.setAttribute('cy', String(p.y));
        camino.style.strokeDashoffset = `${total * (1 - suave)}`;
        if (t < 1) requestAnimationFrame(avanzar);
        else listo();
      };
      requestAnimationFrame(avanzar);
    });
    cabezaLuz.remove();
    nucleo.remove();
    encender(hasta);

    // Paso numerado en medio del camino y su explicación del lado de afuera de la curva
    // (en los caminos rectos, por encima).
    const medio = camino.getPointAtLength(total / 2);
    let nx = -uy;
    let ny = ux;
    if (curva < 0 || (curva === 0 && ny > 0)) { nx = -nx; ny = -ny; }
    const insignia = el('g', { class: `arq-paso ${color}`, transform: `translate(${medio.x} ${medio.y})` });
    insignia.innerHTML = `<circle r="21"/><text y="8">${paso}</text>`;
    const texto = el('text', { class: `arq-etiqueta ${color}`, x: medio.x + nx * 50, y: medio.y + ny * 50 + 8 });
    texto.textContent = etiqueta;
    capaLuz.append(insignia, texto);
  }

  /** La Lambda "piensa": un anillo de luz gira a su alrededor con lo que está haciendo. */
  async function girar(id: string, etiqueta: string, ms = 2200): Promise<void> {
    const n = nodo(id);
    const anillo = el('circle', { cx: n.x, cy: n.y, r: R + 22, class: 'arq-giro' });
    const texto = el('text', { class: 'arq-etiqueta oro arq-pensando', x: n.x, y: n.y - R - 42 });
    texto.textContent = etiqueta;
    capaLuz.append(anillo, texto);
    await pausa(ms);
    anillo.classList.add('sale');
    texto.classList.add('sale');
    await pausa(450);
    anillo.remove();
    texto.remove();
  }

  async function cerrar(): Promise<void> {
    escena.classList.remove('visible');
    await pausa(450);
    escena.remove();
  }

  return { rayo, girar, encender, cerrar };
}

async function resumen(capa: HTMLElement): Promise<void> {
  const servicios: [Icono, string, string][] = [
    ['amplify', 'AWS Amplify', 'publica el juego'],
    ['lambda', 'AWS Lambda', 'pistas y ranking'],
    ['dynamo', 'DynamoDB', 'memoria y marcas'],
    ['bedrock', 'Amazon Bedrock', 'la voz del Espíritu'],
    ['cloudwatch', 'CloudWatch', 'registros y costo'],
    ['budgets', 'AWS Budgets', 'alerta de gasto'],
  ];
  const escena = document.createElement('section');
  escena.className = 'pres-arquitectura pres-resumen';
  const h = document.createElement('h2');
  h.className = 'pres-arq-titulo';
  h.textContent = 'Seis servicios, una sola luz';
  const rejilla = document.createElement('div');
  rejilla.className = 'pres-resumen-rejilla';
  servicios.forEach(([icono, nombre, papel], i) => {
    const carta = document.createElement('div');
    carta.className = 'pres-resumen-carta';
    carta.style.animationDelay = `${500 + i * 260}ms`;
    carta.innerHTML = `<svg viewBox="-40 -40 80 80" aria-hidden="true"><g class="arq-icono">${ICONOS[icono]}</g></svg><b>${nombre}</b><small>${papel}</small>`;
    rejilla.append(carta);
  });
  escena.append(h, rejilla);
  capa.append(escena);
  await pausa(40);
  escena.classList.add('visible');
  await subtitulo('Sin servidores encendidos todo el día: cada servicio trabaja solo cuando alguien juega.', 'Lumara en AWS');
  await leer(800);
  escena.classList.remove('visible');
  await pausa(600);
  escena.remove();
}

export async function escenaArquitectura(capa: HTMLElement): Promise<void> {
  // 1 · Publicar
  {
    const l = await lamina(capa, 1, 'Así llega el juego a todos', [
      { id: 'github', titulo: 'GitHub', detalle: 'el código del juego', x: 300, y: 300, icono: 'github' },
      { id: 'amplify', titulo: 'AWS Amplify', detalle: 'hosting con HTTPS y CDN', x: 800, y: 300, icono: 'amplify' },
      { id: 'jugadora', titulo: 'Jugadora', detalle: 'navegador o celular', x: 1300, y: 300, icono: 'jugadora' },
    ]);
    l.encender('github');
    await subtitulo('Cada vez que subimos un cambio a GitHub, AWS Amplify vuelve a publicar el juego solo.', 'AWS Amplify');
    await l.rayo('github', 'amplify', 1, 'git push');
    await leer(-800);
    await l.rayo('amplify', 'jugadora', 2, 'abre lumara.amplify.app');
    await subtitulo('Se juega desde el navegador, en computadora o celular, sin instalar nada.', 'AWS Amplify');
    await leer(-800);
    await l.cerrar();
  }

  // 2 · Pistas
  {
    const l = await lamina(capa, 2, 'Cuando pides una pista', [
      { id: 'jugadora', titulo: 'Jugadora', detalle: 'toca al zorrito', x: 220, y: 380, icono: 'jugadora' },
      { id: 'lambda', titulo: 'AWS Lambda', detalle: 'la API del Espíritu', x: 700, y: 380, icono: 'lambda' },
      { id: 'dynamo', titulo: 'DynamoDB', detalle: 'pistas ya dichas y límites', x: 1060, y: 105, icono: 'dynamo' },
      { id: 'bedrock', titulo: 'Amazon Bedrock', detalle: 'modelo Nova Lite', x: 1380, y: 380, icono: 'bedrock' },
    ]);
    l.encender('jugadora');
    await subtitulo('La pista viaja a una función Lambda, que solo se enciende cuando alguien la necesita.', 'AWS Lambda');
    await l.rayo('jugadora', 'lambda', 1, 'pide ayuda', 'rosa', -0.26);
    await leer(-1100);
    await subtitulo('Primero el código resuelve el claro con las mismas reglas del juego: así sabe el paso correcto.', 'Sin inventar nada');
    await l.girar('lambda', 'resolviendo el claro…', 1600);
    await leer(-1900);
    await subtitulo('DynamoDB recuerda las pistas ya dichas: si se repite, sale gratis y al instante.', 'Amazon DynamoDB');
    await l.rayo('lambda', 'dynamo', 2, '¿ya la dije antes?', 'oro', -0.1);
    await leer(-1100);
    await subtitulo('Amazon Bedrock solo pone esos hechos en palabras bonitas, con la voz del Espíritu.', 'Amazon Bedrock');
    await l.rayo('lambda', 'bedrock', 3, 'hechos verdaderos', 'oro', 0.14);
    await leer(-1700);
    await l.rayo('bedrock', 'lambda', 4, 'frase del Espíritu', 'rosa', 0.14);
    await subtitulo('La Lambda revisa que la frase diga la verdad y la entrega en un segundo.', 'La pista nunca miente');
    await l.rayo('lambda', 'jugadora', 5, 'pista ✦', 'rosa', -0.26);
    await leer(-800);
    await l.cerrar();
  }

  // 3 · Ranking
  {
    const l = await lamina(capa, 3, 'Un ranking que no se puede engañar', [
      { id: 'jugadora', titulo: 'Jugadora', detalle: 'resuelve un claro', x: 260, y: 330, icono: 'jugadora' },
      { id: 'lambda', titulo: 'AWS Lambda', detalle: 'la misma API', x: 800, y: 330, icono: 'lambda' },
      { id: 'ranking', titulo: 'DynamoDB', detalle: 'tabla del ranking', x: 1340, y: 330, icono: 'dynamo' },
    ]);
    l.encender('jugadora');
    await subtitulo('Al terminar un claro no se manda un puntaje: se mandan las jugadas, paso por paso.', 'Ranking del bosque');
    await l.rayo('jugadora', 'lambda', 1, 'sus jugadas', 'azul', 0.24);
    await leer(-1100);
    await subtitulo('El servidor vuelve a jugar la partida completa. Si las flores no despiertan, no cuenta.', 'Ranking justo');
    await l.girar('lambda', 'volviendo a jugar la partida…', 1700);
    await leer(-2000);
    await l.rayo('lambda', 'ranking', 2, 'guarda la mejor marca', 'azul', -0.12);
    await l.rayo('lambda', 'jugadora', 3, 'puesto en el ranking', 'azul', 0.24);
    await subtitulo('Así nadie puede inventar un puntaje: solo cuentan las partidas de verdad.', 'Ranking justo');
    await leer(-800);
    await l.cerrar();
  }

  // 4 · Costos
  {
    const l = await lamina(capa, 4, 'Todo bajo control', [
      { id: 'lambda', titulo: 'AWS Lambda', detalle: 'pistas y ranking', x: 800, y: 170, icono: 'lambda' },
      { id: 'cloudwatch', titulo: 'CloudWatch', detalle: 'registros de cada pista', x: 430, y: 420, icono: 'cloudwatch' },
      { id: 'budgets', titulo: 'AWS Budgets', detalle: 'alerta de presupuesto', x: 1170, y: 420, icono: 'budgets' },
    ]);
    l.encender('lambda');
    await subtitulo('CloudWatch guarda los registros de cada pista y cuánto costó: unas 3 milésimas de centavo.', 'Amazon CloudWatch');
    await l.rayo('lambda', 'cloudwatch', 1, 'registros y costo', 'oro', 0.1);
    await leer(-1100);
    await subtitulo('Y AWS Budgets vigila la cuenta y nos avisa si el gasto sube. Además, la Lambda tiene un tope diario de pistas con IA.', 'AWS Budgets');
    l.encender('budgets');
    await l.girar('budgets', 'vigilando el gasto…', 1700);
    await leer(-1900);
    await l.cerrar();
  }

  await resumen(capa);
}
