import './audio.css';

const CAPAS = [
  { archivo: 'piano', desde: 0, volumen: 0.30 },
  { archivo: 'arpa', desde: 0.4, volumen: 0.19 },
  { archivo: 'flauta', desde: 0.6, volumen: 0.16 },
  { archivo: 'celesta', desde: 0.8, volumen: 0.16 },
  { archivo: 'cuerdas', desde: 1, volumen: 0.20 },
] as const;

const EFECTOS = {
  boton_hover: 0.40,
  boton_click: 2,
  confirmacion: 0.32,
  accion_incorrecta: 0.25,
  cristal_seleccionar: 0.05,
  espejo_girar: 0.70,
  espejo_activar: 0.60,
  capullo_abrir: 0.40,
  haz_luz_conectar: 0.45,
  haz_luz_desconexion: 0.32,
  zona_restaurada: 0.25,
  nivel_completado: 0.25,
  nivel_desbloqueado: 0.25,
};

const CLAVE_VOLUMEN = 'lumara-volumen';
const GANANCIA_MUSICA_AMBIENTE = 0.8;
const GANANCIA_MUSICA_VICTORIA = 0.18;
const CLAVES_SILENCIO = {
  musica: 'lumara-musica-silenciada',
  efectos: 'lumara-efectos-silenciados',
};
type Canal = keyof typeof CLAVES_SILENCIO;
const CANALES = ['musica', 'efectos'] as const;
const silenciados = { musica: leerSilencio('musica'), efectos: leerSilencio('efectos') };
/** La película de presentación calla los efectos (solo música) sin cambiar lo que eligió la jugadora. */
let efectosEnPausa = false;
export function pausarEfectos(pausar: boolean): void {
  efectosEnPausa = pausar;
}
/** La película trae su propia banda sonora: la música por capas del juego no arranca. */
let sinMusicaDelJuego = false;
export function usarOtraMusica(): void {
  sinMusicaDelJuego = true;
}
const ganancias: Partial<Record<Canal, GainNode>> = {};
let contexto: AudioContext | undefined;
let salida: GainNode | undefined;
let atenuacionMusica: GainNode | undefined;
let volumen = leerVolumen();
let progresoBosque = 0;
let preparandoMusica = false;
const capasActivas = new Map<(typeof CAPAS)[number], GainNode>();
const sonidos = new Map<string, Promise<AudioBuffer>>();
const ultimoEfecto = new Map<keyof typeof EFECTOS, number>();
let ordenDestacado = 0;
let destacado: { fuente: AudioBufferSourceNode; ganancia: GainNode } | undefined;

function leerVolumen(): number {
  try {
    const guardado = localStorage.getItem(CLAVE_VOLUMEN);
    const valor = guardado === null ? NaN : Number(guardado);
    if (Number.isFinite(valor)) return Math.min(1, Math.max(0, valor));
  } catch {
    // El control sigue disponible si el navegador deshabilita el guardado.
  }
  return 0.65;
}

function leerSilencio(canal: Canal): boolean {
  try {
    return localStorage.getItem(CLAVES_SILENCIO[canal]) === 'true';
  } catch {
    return false;
  }
}

function cargarSonido(audio: AudioContext, nombre: string): Promise<AudioBuffer> {
  const cargado = sonidos.get(nombre);
  if (cargado) return cargado;
  const carga = fetch(`${import.meta.env.BASE_URL}audio/${nombre}.wav`)
    .then((respuesta) => {
      if (!respuesta.ok) throw new Error(`No se pudo cargar el sonido ${nombre}`);
      return respuesta.arrayBuffer();
    })
    .then((datos) => audio.decodeAudioData(datos))
    .catch((error: unknown) => {
      sonidos.delete(nombre);
      throw error;
    });
  sonidos.set(nombre, carga);
  return carga;
}

export function ajustarMusica(progreso: number): void {
  progresoBosque = progreso;
  if (!contexto) return;
  const ahora = contexto.currentTime;
  for (const [capa, ganancia] of capasActivas) {
    // La constante de tiempo deja la transición casi completa en tres segundos.
    ganancia.gain.setTargetAtTime(progreso >= capa.desde ? capa.volumen : 0, ahora, 0.75);
  }
}

async function empezarMusica(audio: AudioContext, destino: GainNode): Promise<void> {
  // El piano puede empezar mientras llegan las demás pistas.
  const piano = await cargarSonido(audio, 'piano');
  const inicio = audio.currentTime + 0.05;
  for (const capa of CAPAS) {
    void (capa.archivo === 'piano' ? Promise.resolve(piano) : cargarSonido(audio, capa.archivo))
      .then((pista) => {
        const bucle = audio.createBufferSource();
        const ganancia = audio.createGain();
        const cuando = Math.max(inicio, audio.currentTime + 0.02);
        bucle.buffer = pista;
        bucle.loop = true;
        bucle.connect(ganancia).connect(destino);
        ganancia.gain.value = 0;
        capasActivas.set(capa, ganancia);
        ganancia.gain.setTargetAtTime(progresoBosque >= capa.desde ? capa.volumen : 0, audio.currentTime, 0.75);
        bucle.start(cuando, (cuando - inicio) % pista.duration);
      })
      .catch(console.warn);
  }
}

function activarAudio(): void {
  try {
    if (!contexto) {
      contexto = new AudioContext();
      salida = contexto.createGain();
      salida.gain.value = volumen;
      const limitador = contexto.createDynamicsCompressor();
      salida.connect(limitador).connect(contexto.destination);
      for (const canal of CANALES) {
        const ganancia = contexto.createGain();
        ganancia.gain.value = silenciados[canal] ? 0 : 1;
        ganancia.connect(salida);
        ganancias[canal] = ganancia;
        if (canal === 'musica') {
          atenuacionMusica = contexto.createGain();
          atenuacionMusica.gain.value = GANANCIA_MUSICA_AMBIENTE;
          atenuacionMusica.connect(ganancia);
        }
      }
    }
    if (contexto.state !== 'running') void contexto.resume().catch(console.warn);
    if (preparandoMusica || !atenuacionMusica || sinMusicaDelJuego) return;
    preparandoMusica = true;
    void empezarMusica(contexto, atenuacionMusica).catch((error: unknown) => {
      preparandoMusica = false;
      console.warn(error);
    });
  } catch (error) {
    console.warn('No se pudo iniciar el audio del juego.', error);
  }
}

/** Reduce la música durante el efecto sin tocar el volumen elegido ni la posición del bucle. */
function atenuarDurante(ahora: number, duracion: number): void {
  const ganancia = atenuacionMusica?.gain;
  if (!ganancia) return;
  ganancia.cancelScheduledValues(ahora);
  ganancia.setTargetAtTime(GANANCIA_MUSICA_VICTORIA, ahora, 0.055);
  ganancia.setTargetAtTime(GANANCIA_MUSICA_AMBIENTE, ahora + duracion, 0.35);
}

function reproducir(nombre: keyof typeof EFECTOS, destacar: boolean): void {
  const audio = contexto;
  const destino = ganancias.efectos;
  if (!audio || !destino || volumen === 0 || silenciados.efectos || efectosEnPausa) return;
  const ahora = performance.now();
  if (ahora - (ultimoEfecto.get(nombre) ?? -Infinity) < 140) return;
  ultimoEfecto.set(nombre, ahora);
  const orden = destacar ? ++ordenDestacado : 0;
  void cargarSonido(audio, nombre).then((pista) => {
    if (volumen === 0 || silenciados.efectos || performance.now() - ahora > 650) return;
    if (destacar && orden !== ordenDestacado) return;
    const efecto = audio.createBufferSource();
    const ganancia = audio.createGain();
    ganancia.gain.value = EFECTOS[nombre];
    efecto.buffer = pista;
    efecto.connect(ganancia).connect(destino);
    if (destacar) {
      const anterior = destacado;
      if (anterior) {
        anterior.ganancia.gain.setTargetAtTime(0, audio.currentTime, 0.02);
        anterior.fuente.stop(audio.currentTime + 0.08);
      }
      destacado = { fuente: efecto, ganancia };
      efecto.onended = () => {
        if (destacado?.fuente === efecto) destacado = undefined;
      };
    }
    if (nombre === 'zona_restaurada' || nombre === 'nivel_completado' || nombre === 'nivel_desbloqueado') {
      atenuarDurante(audio.currentTime, pista.duration);
    }
    efecto.start();
  }).catch(console.warn);
}

export function sonar(nombre: keyof typeof EFECTOS): void {
  reproducir(nombre, false);
}

/** El tablero y la celebración comparten un único efecto destacado con un fundido corto. */
export function sonarTablero(nombre: keyof typeof EFECTOS): void {
  reproducir(nombre, true);
}

function cambiarVolumen(valor: number): void {
  volumen = valor;
  if (salida && contexto) salida.gain.setTargetAtTime(valor, contexto.currentTime, 0.025);
  guardarPreferencia(CLAVE_VOLUMEN, String(valor));
}

function alternarSilencio(canal: Canal): void {
  const silenciado = !silenciados[canal];
  silenciados[canal] = silenciado;
  if (contexto) ganancias[canal]?.gain.setTargetAtTime(silenciado ? 0 : 1, contexto.currentTime, 0.025);
  guardarPreferencia(CLAVES_SILENCIO[canal], String(silenciado));
}

function guardarPreferencia(clave: string, valor: string): void {
  try {
    localStorage.setItem(clave, valor);
  } catch {
    // El ajuste sigue activo durante esta partida.
  }
}

export function iniciarAudio(): void {
  const control = document.createElement('div');
  control.id = 'control-sonido';
  control.innerHTML = `
    <button class="abrir-sonido" type="button" aria-label="Volumen" aria-expanded="false" aria-controls="panel-sonido">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z M16 9a4 4 0 0 1 0 6 M19 6a8 8 0 0 1 0 12"/></svg>
    </button>
    <div id="panel-sonido" hidden>
      <label for="volumen-juego">Volumen general</label>
      <output for="volumen-juego"></output>
      <input id="volumen-juego" type="range" min="0" max="100" step="1">
      <button class="silenciar" type="button" data-canal="musica" aria-pressed="true">
        Música ambiente <span aria-hidden="true"></span>
      </button>
      <button class="silenciar" type="button" data-canal="efectos" aria-pressed="true">
        Efectos de sonido <span aria-hidden="true"></span>
      </button>
    </div>`;
  document.body.append(control);

  const abrir = control.querySelector<HTMLButtonElement>('.abrir-sonido')!;
  const panel = control.querySelector<HTMLElement>('#panel-sonido')!;
  const rango = control.querySelector<HTMLInputElement>('input')!;
  const cifra = control.querySelector<HTMLOutputElement>('output')!;
  const interruptores = CANALES.map((canal) => ({
    canal,
    boton: control.querySelector<HTMLButtonElement>(`[data-canal="${canal}"]`)!,
  }));

  function reflejarVolumen(): void {
    rango.value = String(Math.round(volumen * 100));
    cifra.value = `${rango.value}%`;
    for (const { canal, boton } of interruptores) {
      boton.setAttribute('aria-pressed', String(!silenciados[canal]));
      boton.querySelector('span')!.textContent = silenciados[canal] ? 'No' : 'Sí';
    }
    abrir.classList.toggle('sin-sonido', volumen === 0 || (silenciados.musica && silenciados.efectos));
  }

  function mostrarPanel(mostrar: boolean): void {
    panel.hidden = !mostrar;
    abrir.setAttribute('aria-expanded', String(mostrar));
  }

  abrir.addEventListener('click', () => mostrarPanel(panel.hasAttribute('hidden')));
  rango.addEventListener('input', () => {
    cambiarVolumen(rango.valueAsNumber / 100);
    reflejarVolumen();
  });
  for (const { canal, boton } of interruptores) {
    boton.addEventListener('click', () => {
      alternarSilencio(canal);
      reflejarVolumen();
    });
  }
  control.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Escape' || panel.hidden) return;
    evento.stopPropagation();
    mostrarPanel(false);
    abrir.focus();
  });
  document.addEventListener('pointerdown', (evento) => {
    if (evento.pointerType === 'mouse') activarAudio();
    if (evento.target instanceof Node && !control.contains(evento.target)) mostrarPanel(false);
  }, { capture: true });
  document.addEventListener('pointerup', (evento) => {
    if (evento.pointerType !== 'mouse') activarAudio();
  }, { capture: true });
  document.addEventListener('keydown', (evento) => {
    if (!evento.repeat) activarAudio();
  }, { capture: true });
  document.addEventListener('click', (evento) => {
    activarAudio();
    if (botonSonoro(evento.target)) sonar('boton_click');
  }, { capture: true });
  document.addEventListener('pointerover', (evento) => {
    if (evento.pointerType !== 'mouse') return;
    const boton = botonSonoro(evento.target);
    if (boton && !(evento.relatedTarget instanceof Node && boton.contains(evento.relatedTarget))) sonar('boton_hover');
  });
  reflejarVolumen();
}

function botonSonoro(objetivo: EventTarget | null): HTMLButtonElement | null {
  const boton = objetivo instanceof Element ? objetivo.closest('button:not(:disabled)') : null;
  return boton instanceof HTMLButtonElement ? boton : null;
}
