# Bosque de Luz

Puzzle de luz: dejas cristales en el claro y cambias de uno a otro con Shift para guiar el rayo hasta una flor. La flor solo cuenta mientras el rayo la toca. Los cuadros oscuros, el agua, los arbustos y las rocas detienen la luz.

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

## Carpetas

- `src/juego`, `src/pantallas` y `src/niveles`: tablero, rayo y pantallas
- `src/mundo`: bosque de fondo (provisional)
- `src/espiritu` y `src/nube`: reservadas
