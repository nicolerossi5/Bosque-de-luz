# ✨ Lumara

**Un juego de puzles de luz en un bosque que perdió su brillo.**
Eres un pequeño cristal: caminas por el claro, te inclinas y reflejas el rayo de una semilla de luz
hasta despertar todas las flores. Cada claro resuelto devuelve la luz a una parte del bosque, y si
te atoras, el **Espíritu del Bosque** —un zorrito de luz con IA de **Amazon Bedrock**— te da una pista
sin regalarte la solución. Tus mejores partidas quedan en el **Ranking del bosque**, y la música se
va llenando de instrumentos a medida que el bosque recupera su luz.

> Proyecto para el **Hackathon de Código Facilito · Fundamentos de AWS** (categoría Videojuegos).

## 🎮 Demo en línea

**https://lumara.amplify.app/**

Aplicación desplegada en **AWS Amplify**.

## 🎥 Video

[![Ver el video de Lumara en YouTube](https://img.youtube.com/vi/EHy-nA1v3V8/maxresdefault.jpg)](https://youtu.be/EHy-nA1v3V8)

**Ver video (3:21):** https://youtu.be/EHy-nA1v3V8

Una película hecha dentro del propio juego: el objetivo de Lumara, una partida jugada sola, una pista
del Espíritu en vivo, la arquitectura en AWS paso a paso y el Ranking del bosque.

## 👥 Equipo

- **Nicole Rossi Pérez**
- **Nicole Jara González** 

---

## ¿Qué problema resuelve?

Aprender a pensar paso a paso (planear, probar, corregir) es difícil de enseñar con ejercicios
sueltos. **Lumara convierte la lógica en algo que se ve y se siente**: la luz rebota, se divide y se
colorea, y la jugadora descubre las reglas jugando. Sirve para **educación** (lógica, pensamiento
computacional, reflexión de la luz) y como juego tranquilo para cualquier edad.

El problema de casi todos los juegos de puzles es el mismo: **te atoras y te vas**. Las guías en
internet te dan la solución entera y se pierde la gracia. El Espíritu del Bosque da **pistas
graduales** (primero vaga, luego la zona, luego el lugar exacto), siempre **correctas** para el
tablero que tienes en ese momento.

## Cómo se juega

- **Mover el cristal:** flechas o WASD. En el celular, desliza el dedo por el claro.
- **Inclinar** `/` ↔ `\`: barra espaciadora, botón *Inclinar* o, en el celular, un toque en el claro.
- **Cambiar de cristal** (hay dos en cada claro): Shift o botón *Cambiar*.
- **Deshacer:** Z · **Reiniciar:** R o el botón ↻.
- **Pedir pista:** toca al zorrito de la esquina.
- **Ranking:** la primera vez, el Espíritu te da la bienvenida y te pregunta tu nombre. Desde el mapa,
  el botón *Ranking* muestra los mejores de cada claro y los **Guardianes de Lumara** (quienes más
  claros iluminaron).

| Pieza | Qué hace con la luz |
|---|---|
| 🪨 Roca y arbusto | La bloquean (y no se pueden pisar) |
| 💧 Agua y hueco | La luz pasa por encima, pero el cristal no puede pisarlos |
| 🪞 Espejo del bosque | La refleja como tu cristal, pero no se mueve |
| 🔷 Prisma | Divide el rayo en dos |
| 🌈 Vitral | Tiñe la luz de color (algunas flores solo despiertan con su color) |

**10 claros** con dificultad creciente: los dos primeros enseñan a caminar y a inclinarse, y a partir
del tercero hace falta usar los dos cristales. Las estrellas premian resolverlo en pocos movimientos.

---

## Arquitectura en AWS

```mermaid
flowchart LR
    J["🎮 Jugadora<br/>(navegador o celular)"]

    subgraph AWS["☁️ AWS"]
        AMP["AWS Amplify Hosting<br/>juego estático (Vite + TypeScript)"]
        LAM["AWS Lambda<br/>API del juego<br/>(pistas + ranking)"]
        DDB[("Amazon DynamoDB<br/>lumara-espiritu<br/>pistas guardadas + límites")]
        RNK[("Amazon DynamoDB<br/>lumara-ranking<br/>mejores marcas por claro")]
        BR["Amazon Bedrock<br/>Amazon Nova Lite"]
        CW["Amazon CloudWatch<br/>registros y costo por pista"]
        BUD["AWS Budgets<br/>alerta de gasto"]
    end

    J -- "1. abre el juego" --> AMP
    J -- "2. Pedir pista (tablero actual)" --> LAM
    LAM -- "3. ¿ya existe esta pista?" --> DDB
    LAM -- "4. hechos verdaderos del solver" --> BR
    BR -- "5. frase con voz del Espíritu" --> LAM
    LAM -- "6. guarda la pista" --> DDB
    LAM -. registros .-> CW
    LAM -- "7. pista" --> J
    J -- "A. claro resuelto (lista de jugadas)" --> LAM
    LAM -- "B. jugadas comprobadas: guarda la mejor marca" --> RNK
    J -- "C. ver el ranking" --> LAM
    LAM -- "D. lee los puestos" --> RNK
```

| Servicio | Para qué lo usamos |
|---|---|
| **AWS Amplify Hosting** | Publica el juego (HTML, CSS, JS y arte) con HTTPS y CDN; se actualiza solo con cada `git push`. |
| **AWS Lambda** | La API del juego (Node.js 22): solo se enciende cuando alguien pide una pista o usa el ranking. Resuelve el tablero, prepara los hechos, valida la respuesta de la IA y **vuelve a jugar las partidas** del ranking para comprobarlas. Escala sola y cuesta prácticamente cero. |
| **Amazon DynamoDB** | Dos tablas con pago por uso. **`lumara-espiritu`**: memoria compartida entre todas las copias de la Lambda; guarda las pistas ya generadas (la misma pista no se le vuelve a pedir a la IA), cuenta los pedidos por persona y el tope diario de la IA. Se borra sola con TTL y la IP se guarda solo como hash. **`lumara-ranking`**: la mejor marca de cada persona en cada claro (llave = claro + identificador al azar), que se consulta con una sola lectura por claro. |
| **Amazon Bedrock (Nova Lite)** | Convierte los hechos del solver en una pista breve, cálida y poética, en español. |
| **Amazon CloudWatch** | Registros de cada pista (nivel, tipo de pista, si vino de la IA o de la caché, costo estimado) sin datos personales. |
| **AWS Budgets** | Alerta por correo si el gasto pasa del límite, para que nada crezca sin aviso. |

### Cómo funciona una pista (la parte que más nos gusta)

Pedirle a una IA "dame una pista para este puzle" suele salir mal: **inventa** caminos que no
existen. En Lumara la IA **no resuelve nada**:

1. **El código resuelve el tablero** con una búsqueda en anchura (BFS) que usa **las mismas reglas
   del juego** (`src/juego/rayo.ts` y `reglas.ts`, compartidos entre el juego y el servidor). Así sabe
   el siguiente paso correcto: qué cristal mover, a qué zona y si hay que inclinarlo.
2. Con eso arma **hechos verdaderos** y una **frase clave** obligatoria (por ejemplo, *"al noreste del claro"*).
3. **Nova Lite solo los dice bonito**, con la voz del Espíritu, en una frase de 16 palabras como máximo.
4. **El servidor comprueba** que la respuesta contenga la frase clave y no sea larga. Si no, usa una
   pista de respaldo escrita por código. **La pista nunca miente.**

### Un ranking justo

Si el juego solo mandara *"hice 12 movimientos"*, cualquiera podría escribir un número falso. Por eso:

1. Al resolver un claro, el juego manda **la lista de jugadas** (moverse, inclinarse, cambiar de cristal).
2. La Lambda **las vuelve a jugar** con las mismas reglas del juego (`src/juego/partida.ts`). Solo cuenta
   si de verdad despiertan todas las flores, y **los movimientos los calcula el servidor**.
3. Se guarda solo la mejor marca de cada persona por claro (menos movimientos; el tiempo desempata).
4. Los nombres públicos tienen de 2 a 16 letras y pasan un filtro de groserías. No hay cuentas ni
   correos: cada navegador tiene un identificador al azar.

### Eficiencia y costo

- **Modelo pequeño y respuestas cortas:** Nova Lite con un máximo de 70 tokens por pista, del orden de
  **una centésima de centavo de dólar** cada una.
- **Caché en DynamoDB:** el mismo tablero con el mismo nivel de pista cuesta 0 la segunda vez.
- **Límite de 20 pistas por minuto por persona** y un **tope de 1500 llamadas a la IA por día** para
  toda la app (unos 5 centavos como mucho); pasado el tope, el Espíritu sigue dando pistas correctas
  escritas por código. La URL de la Lambda solo acepta pedidos desde la demo (CORS).
- **Sin servidores encendidos:** Lambda solo cobra por los milisegundos que trabaja.
- **El juego corre en el navegador:** sin motor ni framework, unos 105 KB de JavaScript (35 KB
  comprimido). La Lambda pesa 180 KB. Los efectos de agua son shaders WebGL pequeños a 30 cuadros por segundo que se pausan
  si la pestaña no está visible. El brillo de las luciérnagas está pintado con degradados en vez de
  filtros, y en el celular se dibujan menos partículas.
- **Accesible:** respeta *reducir movimiento* del sistema y funciona con teclado, ratón y pantalla táctil.

---

## Tecnología

- **Frontend:** TypeScript + Vite, sin framework. El tablero se dibuja en `<canvas>`, el bosque es una
  ilustración que se ilumina por zonas (máscara SVG) y el agua usa shaders WebGL propios.
- **Música adaptativa:** con Web Audio, capas que se suman a medida que el bosque se ilumina (piano,
  luego arpa, flauta, celesta y cuerdas), más efectos para cada acción. Música y efectos se pueden
  silenciar por separado.
- **Backend:** Node.js 22 en AWS Lambda (`server/lambda.ts`), con AWS SDK v3 para Bedrock y DynamoDB.
- **Niveles:** generados y verificados por código. Un generador prueba miles de tableros y se queda con
  los que exigen más movimientos y usan los dos cristales; un verificador comprueba que cada claro
  tenga solución, que su número de movimientos óptimo sea el real, que ningún cristal nazca encerrado
  y que la dificultad nunca baje.

## Estructura

```
src/
  juego/       tablero, reglas, rayo de luz, solver y dibujo
  niveles/     los 10 claros en JSON
  pantallas/   inicio, mapa, guía "Cómo se juega", nivel completado y final
  mundo/       bosque que se ilumina por zonas y shaders del lago
  espiritu/    el zorrito "Pedir pista", su burbuja y la bienvenida
  ranking/     pantalla del ranking, nombre de la jugadora y conexión con la API
  audio.ts     música adaptativa y efectos de sonido
  contrato.ts  tipos compartidos entre el juego y el servidor
server/
  lambda.ts    entrada de AWS Lambda
  api.ts       rutas /api/salud, /api/pista y /api/ranking (validación de datos)
  espiritu.ts  hechos verdaderos + Bedrock + validación de la respuesta
  ranking.ts   vuelve a jugar las partidas y arma el ranking
  memoria.ts   pistas, límites y ranking en DynamoDB (o en memoria, en local)
  solucionador.ts  solver BFS
scripts/       generador y verificador de niveles
```

## Ejecutar en local

Requiere **Node.js 20** o más reciente.

```bash
npm install
npm run dev          # juego en http://localhost:5173
npm run verificar    # comprueba que los 10 claros tienen solución
npm run build        # chequeo de tipos + build de producción
```

Para que el Espíritu dé pistas en local hace falta la API con credenciales de AWS que tengan acceso a
Bedrock (nunca se guardan claves en el repositorio):

```bash
npm run api          # API de pistas en http://localhost:8787 (Vite le pasa las rutas /api)
```

Sin la API el juego funciona igual; el Espíritu solo avisa que no puede hablar en ese momento.

---

## Créditos

- **Ilustraciones** del bosque, las piezas y el Espíritu: creadas con IA generativa (ChatGPT) a partir de
  nuestros prompts y retocadas para el juego.
- **Letra de los títulos:** [Eagle Lake](https://fonts.google.com/specimen/Eagle+Lake) (SIL Open Font License).
- **Música y efectos de sonido** (la música adaptativa del juego y la banda sonora del video): creados
  con IA generativa (ChatGPT) a partir de nuestros prompts.
- Hecho con cariño para el Hackathon de Código Facilito · Fundamentos de AWS. 🌙
