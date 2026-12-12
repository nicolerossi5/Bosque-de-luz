# Plan del hackathon: "Bosque de Luz" 🌳✨ (nombre provisional)

**Categoría:** Videojuegos
**Entrega:** lunes 14 de diciembre, 11:59 pm hora del centro de México. Objetivo: entregar el lunes por la tarde.

## La idea
Un bosque mágico perdió su luz. En cada nivel hay una cuadrícula con espejos que se pueden girar: hay que guiar un rayo de luz hasta una flor mágica. Cada nivel resuelto devuelve vida y color al bosque.

**Lo que lo hace especial (IA + AWS):**
- 🧚 **El Espíritu del Bosque:** si te trabas, la IA (Bedrock, Nova Lite) mira tu tablero y te da una pista poética y gradual, sin decirte la solución.
- 🌅 **El Claro del Día:** un nivel nuevo cada día, generado en la nube y **verificado por código** (tiene solución), con nombre puesto por la IA y un ranking de menos movimientos.
- ☁️ Login y progreso guardado en la nube.
- 🎓 Ángulo educativo: enseña lógica y cómo se comporta la luz (reflexión, prismas, colores).

## Quién hace qué
| Quién | Qué | Carpeta |
|---|---|---|
| **Tu novia (Cursor)** | Tablero, rayo, piezas, niveles, **pantallas** (inicio, mapa, nivel completado, final) | `src/juego/`, `src/pantallas/`, `src/niveles/` |
| **Tú (con Claude)** | **El bosque que revive** (fondo animado que pasa de gris a lleno de color), **el Espíritu del Bosque** (personaje y diseño) | `src/mundo/`, `src/espiritu/` |
| **Claude (tú apruebas)** | AWS: IA del Espíritu, login, progreso en la nube, ranking, Claro del Día, publicar | `src/nube/`, `amplify/` |

**Reglas para no pisarse:** cada una en sus carpetas · `git pull` antes de empezar · commit + push seguido y pequeño · el "contrato" (`src/contrato.ts`) no se cambia sin avisar.

## Hoy, sábado
1. **Tu novia:** clona el repo y hace el **Prompt 1** (base + tablero + rayo) → push.
2. **Tú y Claude:** prueba de Bedrock (2 min) → en cuanto ella suba la base, **pull** y empezamos **el bosque**.
3. **Tu novia:** **Prompt 2** (pantallas).
4. **Noche:** juntar, jugar los 3 primeros niveles con el bosque reaccionando y **publicar en internet** (Amplify).

## Domingo
- Tu novia: **Prompt 3** (prismas + 10 niveles) y **Prompt 4** (pulir).
- Tú + Claude: el Espíritu del Bosque con IA, login y progreso en la nube.
- Si sobra tiempo: el Claro del Día + ranking.

## Lunes
- Solo arreglos. README con el diagrama de arquitectura. **Video de 3:30–4:00 min.** Entregar por la tarde con **las dos** en el formulario.

## Guion del video
1. **(0:00–0:20)** El bosque gris y apagado: "El bosque perdió su luz…".
2. **(0:20–2:30)** Jugar: girar espejos → la flor se abre → el bosque recupera color. Trabarse a propósito y pedirle ayuda al Espíritu.
3. **(2:30–3:20)** Cómo está hecho: diagrama (Amplify, Cognito, Lambda, DynamoDB, Bedrock, EventBridge) y el costo por pista (centavos).
4. **(3:20–3:50)** Cierre: aprender lógica y física jugando. Qué sigue.
