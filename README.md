# Bosque de Luz

Puzzle de luz: dejas cristales en el claro y cambias de uno a otro con Shift para guiar el rayo hasta una flor. La flor solo cuenta mientras el rayo la toca. Las rocas y los arbustos tapan la luz; el agua y los huecos no se pueden pisar, pero la luz pasa por encima.

## Ejecutar

```bash
npm install
npm run dev
```

Abre la dirección que muestra Vite (normalmente http://localhost:5173). En el celular, usa la URL de red que aparece en la terminal.

```bash
npm run verificar
npm run build
```

El título vive en `TITULO_JUEGO`, dentro de `src/config.ts`.

Los claros se generan con `node scripts/disenar.mjs [id]`: prueba miles de tableros y se queda con el que pide más movimientos, obliga a usar los dos cristales y en el que los obstáculos importan. Los planes (tamaño, piezas, rango de movimientos) están al inicio de ese archivo.

## Carpetas

- `src/juego`, `src/pantallas` y `src/niveles`: tablero, rayo y pantallas
- `src/mundo`: bosque de fondo (provisional)
- `src/espiritu` y `src/nube`: reservadas
