# 🌳 El juego en Cursor: tu parte

Tú te encargas de **cómo se juega** (el tablero, la luz, los niveles) y de **las pantallas** (inicio, mapa de niveles, nivel completado y final).
Tu compañera se encarga del **bosque que revive** y del **Espíritu del Bosque** (con Claude), y de AWS.

---

## Antes de empezar (10 minutos)
1. Acepta la invitación al repositorio de GitHub (te llega por correo).
2. Abre una terminal y escribe `node --version`. Si da error, instala Node.js desde nodejs.org (versión LTS).
3. En Cursor: **Clone repository** → pega el link del repo → elige una carpeta.
4. Abre el chat del agente en **modo Agent** (Ctrl + I o el panel derecho). Si puedes elegir modelo, usa uno de los más potentes (por ejemplo Claude Sonnet u Opus).

## Cómo trabajar con Cursor (importante)
- Pega **un prompt por vez** (abajo están por partes). No pegues todo junto.
- Cuando Cursor quiera crear archivos o ejecutar comandos, **mira qué va a hacer antes de aceptar.**
- Para ver el juego: en la terminal, `npm run dev`, y abre el link (normalmente http://localhost:5173).
- **Prueba en el navegador después de cada parte.** Si algo no anda, dile a Cursor exactamente qué ves: "el rayo atraviesa el espejo en vez de rebotar".
- Cuando algo funcione: **commit + push** (panel de Git → mensaje → Commit → Sync/Push). Antes de empezar cada vez: **Pull**.
- ⚠️ **No modifiques** `src/mundo/` (el bosque), `src/espiritu/` ni `src/nube/`, salvo lo que te pide el Prompt 1. Esas carpetas son de la otra parte del equipo. Si necesitas algo ahí, avísale.

---

## 📋 Prompt 1: la base del proyecto + el tablero con la luz

```
Vamos a crear un juego de puzzles web para un hackathon de AWS.
Nombre provisional: "Bosque de Luz" (ponlo en una sola constante TITULO_JUEGO en src/config.ts
para poder cambiarlo fácil).

HISTORIA: un bosque mágico perdió su luz. En cada nivel hay una cuadrícula con espejos que
se pueden girar; hay que dirigir un rayo de luz desde una fuente hasta una flor mágica.
Cada nivel resuelto devuelve vida y color al bosque.

STACK: Vite + TypeScript, SIN framework (sin React). El tablero se dibuja en un <canvas>.
Las pantallas y menús con HTML + CSS. Todo el texto en español. Tiene que funcionar con
mouse en la compu y con toques en el celular, y adaptarse al tamaño de la pantalla.
El proyecto se crea en la carpeta raíz del repositorio (ya existe, solo tiene un README).

ESTRUCTURA DE CARPETAS (respétala, trabajamos dos personas en paralelo):
  src/main.ts          -> arranca todo
  src/config.ts        -> TITULO_JUEGO y constantes
  src/contrato.ts      -> tipos compartidos (ver abajo). NO cambiar nombres sin avisar.
  src/eventos.ts       -> mini bus de eventos: emitir(nombre, datos) y escuchar(nombre, fn)
  src/juego/           -> tablero, lógica del rayo, piezas, input (MÍO)
  src/pantallas/       -> inicio, mapa de niveles, nivel completado, final (MÍO)
  src/niveles/         -> un archivo .json por nivel + un index.ts que los lista (MÍO)
  src/mundo/           -> el bosque de fondo (de mi compañera). Crea SOLO un archivo
                          src/mundo/bosque.ts provisional con:
                            export function iniciarBosque(contenedor: HTMLElement): void
                            export function setLuzDelBosque(progreso: number): void  // 0 a 1
                          Provisional: un fondo de bosque simple en CSS que va de gris (0)
                          a verde y colorido (1) con filter: grayscale/saturate.
  src/espiritu/        -> crea solo un README.md vacío (de mi compañera)
  src/nube/            -> crea solo un README.md vacío (de mi compañera)

CONTRATO (src/contrato.ts), exactamente así:
  export type Direccion = 'N' | 'E' | 'S' | 'O';
  export type Pieza =
    | { tipo: 'espejo'; x: number; y: number; orientacion: '/' | '\\'; fija?: boolean }
    | { tipo: 'roca'; x: number; y: number };
  export interface Flor { x: number; y: number }
  export interface Nivel {
    id: string;            // ej. "1"
    nombre: string;        // ej. "El primer rayo"
    ancho: number; alto: number;
    fuente: { x: number; y: number; dir: Direccion };
    piezas: Pieza[];
    flores: Flor[];
    movimientosOptimos?: number;
  }
  export interface EstadoTablero {
    nivelId: string;
    piezas: Pieza[];               // estado ACTUAL (con las rotaciones hechas)
    caminoRayo: { x: number; y: number }[];
    floresIluminadas: number;
    floresTotales: number;
    movimientos: number;
    segundos: number;
  }
  Eventos (en src/eventos.ts):
    'nivel-completado' con { nivelId, movimientos, segundos }
    'tablero-cambio' con EstadoTablero (cada vez que se gira una pieza)
  Y exporta desde src/juego una función obtenerEstadoTablero(): EstadoTablero | null.

LÓGICA DEL RAYO (src/juego/rayo.ts, función pura y con comentarios):
  - El rayo sale de la fuente en su dirección y avanza casilla por casilla.
  - Espejo '/': si va al E gira al N, N->E, O->S, S->O.
  - Espejo '\': E->S, S->E, O->N, N->O.
  - Roca: el rayo se detiene. Borde del tablero: se detiene.
  - Si pasa por una flor, esa flor queda iluminada (el rayo sigue).
  - Protección contra bucles infinitos (máximo de pasos).
  - Devuelve el camino y qué flores ilumina.

JUGABILIDAD:
  - Click o toque en un espejo no fijo: alterna entre '/' y '\' con una animación suave
    de giro, suma 1 movimiento, y el rayo se recalcula al instante.
  - Si TODAS las flores quedan iluminadas: la flor se abre con una animación, se emite
    'nivel-completado' y se pasa a la pantalla de nivel completado (por ahora un simple
    mensaje; las pantallas lindas vienen después).
  - Muestra arriba: nombre del nivel, movimientos y tiempo. Botón "Reiniciar nivel".

ESTILO DEL TABLERO: mágico y nocturno. Casillas con bordes suaves, la fuente como una
piedra brillante, el rayo como luz dorada que brilla (glow) y se anima, espejos de cristal,
rocas oscuras, la flor apagada (gris) y luego abierta y brillante. El tablero va encima del
bosque de fondo (src/mundo), semitransparente.

NIVELES: crea 3 niveles de ejemplo en src/niveles/ (1.json, 2.json, 3.json), de muy fácil
a fácil, que tengan solución (verifícalo con la lógica del rayo).

Al terminar dime cómo ejecutarlo y haz commit con el mensaje "Base del juego: tablero y rayo".
```

Prueba bien antes de seguir: que el rayo rebote bien, que se pueda ganar, que se vea en el celular (en Chrome: F12 → icono del celular).

---

## 📋 Prompt 2: las pantallas

```
Ahora las pantallas, en src/pantallas/, con HTML + CSS, estilo mágico/bosque, animaciones
suaves de entrada y salida. Usa TITULO_JUEGO de src/config.ts.

1. INICIO: el título grande con brillo, una frase corta ("El bosque perdió su luz.
   ¿Puedes devolvérsela?"), botón "Jugar" y botón "Cómo se juega" (explica en 3 pasos
   con dibujos simples: gira los espejos, guía la luz, despierta las flores).
2. MAPA DEL BOSQUE: los niveles como claros del bosque unidos por un camino.
   Completados = brillan con sus estrellas; el siguiente = disponible y latiendo;
   los demás = bloqueados (apagados). Al hacer click en uno, empieza ese nivel.
3. NIVEL COMPLETADO: "¡La luz vuelve al bosque!", movimientos y tiempo, de 1 a 3 estrellas
   según movimientos vs movimientosOptimos (si no hay, 3 estrellas), botones "Siguiente
   nivel" y "Volver al mapa". Animación de partículas de luz.
4. FINAL (al completar el último nivel): pantalla emotiva "El bosque ha despertado",
   estrellas totales y botón "Volver a jugar".

PROGRESO: guarda niveles completados y estrellas en localStorage, en un solo módulo
src/juego/progreso.ts con funciones cargarProgreso() y guardarProgreso() (luego lo
cambiaremos por la nube, así que mantenlo separado).

BOSQUE: cada vez que cambia el progreso, llama a setLuzDelBosque(nivelesCompletados /
nivelesTotales) de src/mundo/bosque.ts. No modifiques ese archivo.

Commit: "Pantallas: inicio, mapa, nivel completado y final".
```

---

## 📋 Prompt 3: más piezas y más niveles

```
Agreguemos variedad. Actualiza src/contrato.ts (solo AGREGANDO, sin cambiar lo existente):
  - Pieza { tipo: 'prisma'; x; y; fija?: boolean }: el rayo que entra se divide en DOS
    rayos que salen hacia los lados (perpendiculares a la dirección de entrada).
  - Más de una flor por nivel (ya está soportado: todas deben iluminarse).
  - Opcional si da tiempo: Pieza { tipo: 'filtro'; x; y; color: 'azul'|'rosa'|'dorado' }
    que cambia el color del rayo, y Flor con color opcional que solo despierta con luz de
    ese color.
Actualiza la lógica del rayo para varios rayos a la vez.

Crea niveles hasta tener 10 en total, con dificultad que sube suavemente, cada uno con un
nombre poético (ej. "El claro de los dos caminos") y movimientosOptimos. Presenta cada
pieza nueva con un nivel fácil que la enseñe. Verifica que todos tengan solución.

Commit: "Prismas y 10 niveles".
```

---

## 📋 Prompt 4: pulir (el domingo)
```
Pulamos el juego para que se sienta mágico: sonido suave al girar un espejo y al despertar
una flor (con Web Audio API, sin archivos externos, y un botón para silenciar), pequeñas
partículas que siguen al rayo, vibración leve en celular al ganar, y revisa que todo se vea
perfecto en celular y en compu. Arregla cualquier bug que encuentres.
```

## Si algo se rompe
- Copia el error completo (de la terminal o de F12 → Consola) y pégaselo a Cursor: "Tengo este error: …".
- Si Cursor da vueltas sin arreglarlo, vuelve al último commit que funcionaba.
- Lo de AWS y el Espíritu lo vemos con Claude.
