# 🎨 Prompts para ChatGPT: el arte del bosque

**Cómo funciona:** ChatGPT pinta la misma escena del bosque en dos versiones (viva y apagada). Después, el código mezcla una con la otra según la luz que gana la jugadora, y encima agrega luciérnagas, destellos y brillos animados.

## Reglas importantes
- Hazlo **todo en el mismo chat** de ChatGPT, en orden. Así mantiene el mismo bosque.
- **Primero la versión viva**, después le pides que **edite esa misma imagen** para apagarla. Si generas una imagen nueva desde cero, el bosque cambia y la mezcla no funciona.
- Pide formato **horizontal** (apaisado).
- Descarga cada imagen en **PNG** con estos nombres exactos:
  - `bosque-vivo.png`
  - `bosque-apagado.png`
  - `bosque-medio.png` (opcional)
  - `espiritu.png`
- Si no te gusta un resultado, pide cambios concretos: "más rosado", "el árbol más grande", "menos detalles en el centro".

---

## 1️⃣ El bosque vivo (el más importante)

```
Crea una ilustración horizontal (formato apaisado, 3:2) para el fondo de un videojuego
de puzzles llamado "Bosque de Luz".

Escena: un bosque mágico de noche, completamente despierto y lleno de vida.
- En el centro, un árbol mágico enorme y antiguo, con raíces gruesas y copa grande,
  lleno de pequeñas luces doradas y un brillo rosado suave a su alrededor.
- Cielo nocturno de violeta profundo arriba a rosa y lila en el horizonte, con estrellas
  y una aurora boreal suave en verde agua y rosa. Una luna grande y brillante arriba
  a la derecha.
- Abajo a la derecha, un pequeño lago que refleja la luna.
- Flores mágicas que brillan (rosas, lilas, doradas, celestes) y hongos turquesa
  luminosos en el suelo. Luciérnagas.
- Animalitos tiernos: un búho en una rama del árbol, un ciervo junto al lago y
  dos conejos entre las flores.
- Árboles más pequeños a los lados, con profundidad (capas lejanas más azuladas).

Estilo: ilustración pintada a mano, de cuento infantil, mágica y acogedora, colores
suaves y luminosos, iluminación cálida, mucha atmósfera y profundidad. Nada de formas
geométricas ni estilo 3D.

IMPORTANTE para el juego: deja el CENTRO de la imagen (alrededor del tronco del árbol)
relativamente despejado y sin demasiados detalles pequeños, porque encima va a ir un
tablero de puzzle semitransparente. Sin texto, sin letras, sin marcos.
```

## 2️⃣ El bosque apagado (editando la imagen anterior)

```
Edita EXACTAMENTE esta misma imagen, manteniendo la misma composición, el mismo encuadre
y la posición de cada árbol, del lago, de las rocas y del terreno, pero muestra el bosque
cuando perdió su luz:
- Todo apagado, triste, en tonos grises y azul oscuro desaturados, con niebla baja.
- El árbol mágico sin luces ni brillo, con aspecto dormido (sin hojas secas exageradas).
- Las flores cerradas y caídas, sin brillo. Los hongos apagados.
- Sin aurora, sin luciérnagas, sin animales. Luna tapada por nubes.
- El lago oscuro, sin reflejo.
Debe poder superponerse perfectamente con la imagen anterior. Sin texto.
```

## 3️⃣ (Opcional) El bosque a medias

```
Ahora edita la imagen del bosque VIVO manteniendo exactamente la misma composición, pero
como si el bosque estuviera recuperando la luz a la mitad: colores todavía algo apagados,
algunas flores abiertas y otras cerradas, pocas luces en el árbol, la luna asomando,
sin aurora, solo el búho visible, un poco de niebla. Sin texto.
```

## 4️⃣ El Espíritu del Bosque (el personaje que da pistas)

```
Crea un personaje para el mismo videojuego, con el mismo estilo pintado a mano de cuento:
el "Espíritu del Bosque", un pequeño ser mágico y tierno hecho de luz suave, con forma de
[ELIGE: zorrito de luz / pequeño ciervo de cristal / hadita de hojas / luciérnaga con carita],
ojos grandes y amables, brillo rosado y dorado a su alrededor.
Vista de frente, cuerpo completo, centrado.
FONDO TRANSPARENTE (PNG sin fondo). Sin texto.
```

(Si ChatGPT no deja el fondo transparente, pídele: "pon el fondo completamente transparente"; si sigue sin poder, usa un fondo verde liso y yo lo quito.)

## 5️⃣ (Opcional) El logo del juego

```
Crea el logo del juego "Bosque de Luz" con el mismo estilo: letras mágicas y elegantes,
con brillo dorado y pequeñas hojas y destellos, legible. Fondo transparente.
```

---

## Cuando las tengas
Guárdalas en una carpeta y pásamelas (arrástralas al chat o dime en qué carpeta están). Yo:
- armo el bosque que **pasa del apagado al vivo** con la luz de cada nivel,
- agrego encima **luciérnagas, destellos, pétalos y brillos animados**,
- y lo dejo listo con las mismas funciones que usa el juego (`iniciarBosque` y `setLuzDelBosque`).

**Para el README y la entrega:** pondremos que las ilustraciones se generaron con IA. Es transparente y está permitido.
