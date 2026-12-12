import './estilos.css';
import { DEMORA_COMPLETADO_MS, TITULO_JUEGO } from './config';
import type { Nivel } from './contrato';
import { escuchar } from './eventos';
import {
  alReiniciar,
  iniciarTablero,
  mostrarTablero,
  ocultarTablero,
  prepararJuego,
  soltarTablero,
} from './juego';
import { niveles } from './niveles';
import { iniciarBosque, setLuzDelBosque } from './mundo/bosque';
import { iniciarEspiritu } from './espiritu/espiritu';
import { ocultarPantallas } from './pantallas/comun';
import { mostrarNivelCompletado } from './pantallas/completado';
import { mostrarFinal } from './pantallas/final';
import { mostrarInicio } from './pantallas/inicio';
import { mostrarMapa } from './pantallas/mapa';

document.title = TITULO_JUEGO;

const bosque = document.getElementById('bosque');
if (!bosque) throw new Error('Falta #bosque');
iniciarBosque(bosque);

const completados = new Set<string>();
let vista = 0;
const demora = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 280 : DEMORA_COMPLETADO_MS;

function actualizarLuz(): void {
  setLuzDelBosque(completados.size / niveles.length);
}

function jugar(nivel: Nivel): void {
  vista += 1;
  ocultarPantallas();
  mostrarTablero();
  iniciarTablero(nivel);
}

function irAlMapa(): void {
  vista += 1;
  soltarTablero();
  mostrarMapa(niveles, completados, jugar);
}

function irAlInicio(): void {
  vista += 1;
  soltarTablero();
  mostrarInicio(irAlMapa);
}

function irAlFinal(): void {
  vista += 1;
  soltarTablero();
  mostrarFinal(irAlMapa, () => {
    completados.clear();
    actualizarLuz();
    irAlMapa();
  });
}

function arrancar(): void {
  prepararJuego();
  alReiniciar(() => {
    vista += 1;
  });
  document.getElementById('btn-mapa')?.addEventListener('click', irAlMapa);
  escuchar('nivel-completado', (datos) => {
    const marca = vista;
    completados.add(datos.nivelId);
    actualizarLuz();
    window.setTimeout(() => {
      if (marca !== vista) return;
      const indice = niveles.findIndex((nivel) => nivel.id === datos.nivelId);
      const actual = niveles[indice];
      const siguiente = indice >= 0 ? niveles[indice + 1] : undefined;
      const bosqueCompleto = completados.size === niveles.length;
      ocultarTablero();
      mostrarNivelCompletado({
        nombre: actual?.nombre ?? 'Claro',
        movimientos: datos.movimientos,
        segundos: datos.segundos,
        optimo: actual?.movimientosOptimos,
        bosqueCompleto,
        haySiguiente: Boolean(siguiente) && !bosqueCompleto,
        alSiguiente: () => {
          if (siguiente) jugar(siguiente);
        },
        alMapa: irAlMapa,
        alFinal: irAlFinal,
      });
    }, demora);
  });
  actualizarLuz();
  iniciarEspiritu();
  irAlInicio();
}

async function main(): Promise<void> {
  if (import.meta.env.DEV) {
    const { verificarNiveles } = await import('./juego/verificar');
    verificarNiveles();
  }
  arrancar();
}

main().catch((error: unknown) => {
  console.error(error);
  const aviso = document.createElement('p');
  aviso.className = 'error-fatal';
  aviso.textContent = error instanceof Error ? error.message : 'No se pudo abrir el bosque';
  document.body.append(aviso);
});
