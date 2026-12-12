const ESTILO_ID = 'estilo-bosque-provisional';

let raiz: HTMLElement | null = null;

export function iniciarBosque(contenedor: HTMLElement): void {
  raiz = contenedor;
  contenedor.classList.add('bosque');
  asegurarEstilo();
  contenedor.innerHTML = `
    <div class="bosque-cielo"></div>
    <div class="bosque-estrellas"></div>
    <div class="bosque-luna"></div>
    <div class="bosque-lejos"></div>
    <div class="bosque-cerca"></div>
    <div class="bosque-suelo"></div>
    <div class="bosque-bruma"></div>
    <div class="bosque-luces"></div>
  `;
  setLuzDelBosque(0);
}

/** 0 apaga el bosque (gris). 1 lo deja verde y a color. */
export function setLuzDelBosque(progreso: number): void {
  if (!raiz) return;
  const luz = Math.min(1, Math.max(0, progreso));
  raiz.style.setProperty('--luz', luz.toFixed(3));
}

function asegurarEstilo(): void {
  if (document.getElementById(ESTILO_ID)) return;
  const estilo = document.createElement('style');
  estilo.id = ESTILO_ID;
  estilo.textContent = `
    .bosque {
      --luz: 0;
      position: fixed;
      inset: 0;
      z-index: 0;
      overflow: hidden;
      pointer-events: none;
      filter: grayscale(calc(1 - var(--luz))) saturate(calc(0.2 + var(--luz) * 1.55));
      transition: filter 1.3s ease;
    }
    .bosque-cielo, .bosque-estrellas, .bosque-luna, .bosque-lejos, .bosque-cerca, .bosque-suelo, .bosque-bruma, .bosque-luces {
      position: absolute;
    }
    .bosque-cielo {
      inset: 0;
      background:
        radial-gradient(ellipse at 78% 14%, rgba(255, 196, 120, 0.45), transparent 28%),
        linear-gradient(#141a2e 0%, #1c3140 36%, #1a3d2c 68%, #102216 100%);
    }
    .bosque-estrellas {
      inset: 0 0 40% 0;
      background-image:
        radial-gradient(1.5px 1.5px at 12% 22%, #fff 50%, transparent 52%),
        radial-gradient(1px 1px at 28% 40%, #fff 50%, transparent 52%),
        radial-gradient(1.5px 1.5px at 46% 18%, #fff 50%, transparent 52%),
        radial-gradient(1px 1px at 63% 34%, #fff 50%, transparent 52%),
        radial-gradient(1.5px 1.5px at 80% 24%, #fff 50%, transparent 52%),
        radial-gradient(1px 1px at 90% 48%, #fff 50%, transparent 52%);
    }
    .bosque-luna {
      top: 9%;
      right: 14%;
      width: min(84px, 16vw);
      height: min(84px, 16vw);
      border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, #fff7df, #f0c27a 62%, #c9843a);
      box-shadow: 0 0 40px 10px rgba(255, 210, 140, 0.35);
    }
    .bosque-lejos, .bosque-cerca { left: -10%; right: -10%; background-repeat: repeat-x; }
    .bosque-lejos {
      bottom: 8%;
      height: 52%;
      opacity: 0.75;
      background-image: radial-gradient(ellipse at 50% 100%, #1d4d34 0 38%, transparent 40%);
      background-size: 150px 100%;
    }
    .bosque-cerca {
      bottom: 0;
      height: 40%;
      background-image: radial-gradient(ellipse at 50% 100%, #0c2818 0 42%, transparent 44%);
      background-size: 210px 100%;
    }
    .bosque-suelo {
      left: 0; right: 0; bottom: 0;
      height: 16%;
      background: linear-gradient(#163524, #0c1c12);
    }
    .bosque-bruma {
      left: 0; right: 0; bottom: 8%;
      height: 18%;
      background: linear-gradient(transparent, rgba(210, 230, 210, 0.16));
    }
    .bosque-luces {
      inset: 0;
      opacity: var(--luz);
      background-image:
        radial-gradient(circle at 22% 62%, rgba(255, 214, 120, 0.55) 0 2px, transparent 3px),
        radial-gradient(circle at 48% 70%, rgba(190, 255, 170, 0.5) 0 2px, transparent 3px),
        radial-gradient(circle at 74% 58%, rgba(255, 214, 120, 0.5) 0 2px, transparent 3px);
    }
    @media (prefers-reduced-motion: reduce) {
      .bosque { transition: none; }
    }
  `;
  document.head.append(estilo);
}
