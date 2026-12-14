# Bosque de Luz — instrucciones para agentes (Codex, Claude, Cursor…)

Juego de puzles de luz para el hackathon de Código Facilito (AWS, categoría Videojuegos).
La jugadora **es** un cristal de luz: camina por el claro, se inclina (`/` ↔ `\`) y refleja
el rayo de la semilla hasta despertar todas las flores. Cada claro resuelto ilumina una zona
del bosque de fondo. El Espíritu del Bosque da pistas con IA (Amazon Bedrock).

Responde y comenta el código **en español**. Los nombres en el código también van en español.

## Comandos

```bash
npm install          # una vez, al clonar o tras un pull que cambie package.json
npm run dev          # juego en http://localhost:5173
npm run build        # chequeo de tipos + build de producción (debe pasar antes de subir)
npm run verificar    # comprueba los 10 niveles (solución, cristales libres, dificultad)
npm run api          # API de pistas local en :8787 (necesita credenciales de AWS)
```

Antes de hacer commit: `npm run build` y, si tocaste niveles o reglas, `npm run verificar`.

## Estructura

| Carpeta | Qué hay | Quién la cuida |
|---|---|---|
| `src/juego/` | tablero, reglas, rayo, dibujo, solver | Nicole Jara |
| `src/pantallas/` | inicio, mapa, ayuda, nivel completado, final | Nicole Jara |
| `src/niveles/` | los 10 claros en JSON (`1.json` … `10.json`) | Nicole Jara + generador |
| `src/mundo/` | bosque pintado de fondo (`bosque.ts`) y shader del lago (`agua.ts`) | Nicole Rossi (con Claude) |
| `src/espiritu/` | botón "Pedir pista", zorrito y burbuja | Nicole Rossi (con Claude) |
| `server/` | API de pistas: solver + Bedrock (Nova Lite). Corre en AWS Lambda (`lambda.ts`) y guarda pistas y límite en DynamoDB (`memoria.ts`); en local usa memoria | Nicole Rossi (con Claude) |
| `scripts/` | generador y verificador de niveles | ambos |
| `public/arte/` | ilustraciones del bosque, piezas y Espíritu | — |

Si necesitas cambiar algo fuera de "tu" carpeta, hazlo con cuidado y explícalo en el commit.

## Reglas que NO se deben romper

1. **Las reglas del juego son compartidas.** `src/contrato.ts`, `src/juego/rayo.ts` y
   `src/juego/reglas.ts` los usa también el servidor del Espíritu (`server/`). Si cambias una
   mecánica (pieza nueva, cómo bloquea la luz, etc.), actualiza `server/espiritu.ts`
   (por ejemplo `NOMBRE_PIEZA`) y prueba que las pistas sigan funcionando.
2. **Niveles:**
   - Todos deben tener solución, necesitar los dos cristales (desde el claro 3) y ningún
     cristal puede nacer encerrado (mínimo 6 casillas para caminar). `npm run verificar` lo revisa.
   - `movimientosOptimos` debe ser el óptimo real (el verificador lo calcula y avisa).
   - La dificultad no baja de un claro al siguiente.
   - Los claros 1 y 2 son tutoriales (caminar / inclinar) y se ajustan a mano.
   - Para generar niveles (tarda varios minutos por claro) deja `scripts/candidato-5.json`
     para revisar, sin sobrescribir el nivel:
     - bash: `CANDIDATO=1 ESCALAR=2500 node scripts/disenar.mjs 5`
     - PowerShell: `$env:CANDIDATO='1'; $env:ESCALAR='2500'; node scripts/disenar.mjs 5`

     La búsqueda con `ESCALAR` ignora las reglas de tutorial: no la uses para los claros 1 y 2.
     Los `candidato-*.json` están en `.gitignore` y no se suben.
3. **El bosque tiene 10 zonas** (`ZONAS` en `src/mundo/bosque.ts`), una por claro. Si cambia la
   cantidad de niveles, revisa esa lista.
4. **Nada de secretos en el código.** Nunca escribas claves de AWS ni tokens en archivos del
   repo. El servidor usa las credenciales del entorno.
5. **No subas** `dist/`, `dist-server/`, `node_modules/` ni archivos `.env`.

## Estilo visual

Acogedor, mágico y nocturno: morados profundos, dorados cálidos, miel, lila y rosa suaves.
Evita colores fuertes o chillones y animaciones bruscas. Respeta `prefers-reduced-motion`.
Prueba en escritorio y en celular (375 px de ancho) que nada se encime.

## Git

- Rama principal: `main`. Siempre **`git pull` antes de empezar** y **`git push` cuando el usuario lo indique**:
  dos personas (y sus agentes) trabajan en el mismo repo.
- Commits pequeños, con mensaje en español que diga qué cambió y por qué.
- Si trabajas en una rama aparte (por ejemplo desde Codex en la nube), avisa antes de juntarla
  con `main` para revisarla.
