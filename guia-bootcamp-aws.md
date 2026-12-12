# Guía del Bootcamp Fundamentos de AWS + Hackathon

Resumen de todas las clases que me pasaste, organizado para el hackathon.

---

## 🚨 Hackathon: lo que no se puede olvidar

| Qué | Detalle |
|---|---|
| Fechas | 11 al 14 de diciembre. Es asíncrono: cada equipo trabaja cuando puede |
| **Entrega** | **Lunes 14 de diciembre, 11:59 pm hora del centro de México.** El formulario se abre ese mismo lunes |
| Registro | Cerró el 11 a las 6 pm. Era aparte del bootcamp |
| Equipo | En el formulario se pone quién participó. Solo cuentan quienes estén ahí (pon a las dos) |
| Dudas | En el chat del equipo en la plataforma de Código Facilito, escribiendo **@mentor**. Anuncios y reglas, en el Discord |
| Mentores | Rox Suárez, Camila Inojosa, Alex Parra (las tutoras y el tutor del bootcamp) |

### Qué hay que entregar
1. Título y descripción breve.
2. Qué reto o categoría eligieron.
3. **Repositorio público en GitHub con README.**
4. **Link de la demo funcionando en internet.**
5. **Video de máximo 5 minutos, uno solo por equipo.** Si dura más de 5 minutos o hay dos videos, **descalifican el proyecto.** No hace falta salir en cámara: puede ser solo voz y pantalla.

### Categorías (los premios son generales, no por categoría)
- **Copilotos inteligentes:** asistentes con los servicios de IA de AWS.
- **Inteligencia de datos:** analizar datos de distintas fuentes y mostrar hallazgos.
- **Impacto social:** algo que ayude a tu comunidad.
- **Videojuegos:** un juego original, jugable de principio a fin.
- **Productividad laboral:** una herramienta que resuelva un problema real de tu trabajo.

### Cómo evalúan
- **Impacto tecnológico:** ¿resuelve una necesidad real?
- **Innovación:** ¿qué lo hace mejor que lo que ya existe? La IA ayuda, pero la idea tiene que ser suya.
- **Uso de servicios de AWS:** que se note que la arquitectura usa AWS.
- **Software funcional y entregables completos.**

### Consejos de Rafa (el host)
1. Tomen agua y descansen. Son 3 días para construir, no para destruirse.
2. Guarden y suban cambios seguido (commits pequeños).
3. Si usan specs (Kiro u otro), manténganlas actualizadas.
4. **Producto mínimo viable (MVP):** algo pequeño que funcione vale más que una idea enorme a medias.
5. **Video:** problema en pocas palabras, y luego mostrar el producto funcionando. No expliquen el código línea por línea. No sean modestas.

---

## Las clases, una por una

### Clase 3: Agentes de IA + AWS
- Un **agente** (Claude Code, Codex, Kiro) no solo escribe código: ejecuta comandos en tu cuenta de AWS.
- **El agente tiene tus permisos.** Usa un usuario IAM con permisos limitados, nunca el root.
- `aws sts get-caller-identity` sirve para ver con qué cuenta estás conectada.
- **MCP** = Model Context Protocol: conecta al agente con herramientas como AWS.
- **Skills** = manuales de instrucciones para el agente.
- **AWS Agent Toolkit** = paquete de skills más el MCP de AWS.
- URLs prefirmadas de S3, y diagnosticar una Lambda leyendo los logs de CloudWatch.

### Clase 4: Cómputo (Rox)
- Analogía de la comida: **EC2** = cocinar en tu cocina (manejas todo y pagas mientras está encendido). **Contenedores (ECS/Fargate)** = llevar la comida en táper. **Lambda** = delivery (pagas por plato).
- **EC2:** `t3.micro` en capa gratuita, grupo de seguridad (puertos 80/443), *user data* (script que se ejecuta al arrancar). **Al terminar, detener o terminar la instancia.**
- **Lambda:** funciona por eventos y dura como máximo 15 minutos. Tiene "amnesia": lo que guarda en memoria se pierde, así que para guardar datos hace falta una base de datos.
- **API Gateway (HTTP API):** rutas `GET` y `POST`, y **CORS** para que la web pueda llamar a la API.
- Demo: el juego *Rocks Runner*, más un ranking con Lambda + API Gateway.

### Clase 5: Almacenamiento y bases de datos (Alex)
- Antes de elegir, pregúntate: **¿qué dato es? ¿cómo lo voy a consultar? ¿cuánto tráfico tendrá?**
- **S3** para archivos (PDF, imágenes, video). **Nunca guardes archivos dentro de la base de datos.** S3 tiene ciclos de vida (pasar a almacenamiento más barato) y **URLs prefirmadas** (compartir un archivo privado por un tiempo).
- **DynamoDB** (no relacional): búsquedas por llave, escala sola, **pagas por petición y almacenamiento**, sin tráfico casi no cuesta (25 GB gratis). Ideal para APIs serverless, carritos y sesiones.
- **RDS / Aurora** (relacional, SQL): joins y reportes, pero la instancia está **siempre encendida y cobrando**. Aurora Serverless está en el medio (revisa el costo mínimo).
- **Procesadores ARM/Graviton:** más baratos y rápidos.
- **Cómo trabajar con el agente (muy útil para el hackathon):**
  1. "Tengo esta app… compara opciones **costo-efectivas** y dime los *trade-offs*."
  2. "Diseña la tabla para estos patrones de acceso y explica cada consulta."
  3. "Agrega esto a la infraestructura. **Muéstrame el diff, no despliegues.**"
  4. "Implementa las rutas, valida la entrada y responde 400 si hay error."
  5. "Despliega." Y luego: "Prueba el flujo completo."
  6. Crear un **AGENTS.md** con el contexto del proyecto, para que cualquier agente lo entienda.
- Documentar con un **diagrama de arquitectura** y uno **de flujo**.
- Seguridad: su demo no tenía login, y lo marcó como pendiente. **Seguramente evalúen seguridad.**
- Compartió un **repo base "agéntico"** para usar en el hackathon (está en Telegram).

### Clase 6: Frontend, autenticación y redes (solo notas)
- **Cognito:** registro e inicio de sesión de usuarios, con código de verificación por correo.
- **CloudFront (CDN):** sirve la web rápido y de forma segura, con S3 privado detrás.
- Balanceadores de carga: reparten el tráfico (no hace falta para el hackathon).

### Clase bonus: Amplify (Ana Cunha, de AWS) ⭐ la más útil para el hackathon
- **Nueva cuenta de AWS:** con correo, Google o GitHub. **100 USD en créditos más hasta 100 USD extra** por completar actividades:
  - **Crear una app con Amplify: +20 USD.**
  - **Crear un presupuesto (budget): +20 USD.**
- En Latinoamérica, la región por defecto de las cuentas nuevas es **us-east-2 (Ohio)**.
- La consola trae un **prompt listo para pegar en tu agente**: instala la AWS CLI, inicia sesión y descarga las reglas.
- Iniciar sesión: `aws login` (abre el navegador). Si tienes la CLI vieja: `aws update` o reinstalarla.
- **Amplify (nueva versión):** frontend + **backend incluido**: login, base de datos SQL con *migrations* y una API. Soporta React, Next.js y otros.
  - Instalar la **skill de Amplify** con el Agent Toolkit, y luego pedirle al agente que haga todo.
  - Desarrollo local con Docker (opcional): incluye una consola local, sin cuenta y sin costo.
  - Despliegue: primero a **preview**, luego a **producción** (cada uno con su URL y su base de datos).
  - **Seguridad por fila:** cada usuario ve solo sus datos.
  - Plan gratis: **25 frontends y 2 apps con backend.**
  - **Desplegar temprano** para quedarse con una URL bonita (`nombre.amplify…`).
  - Tiene logs y *rollback* en 2 segundos.
  - Se integra con S3 (subir archivos) y **Bedrock (IA)**.
- ⚠️ Los comandos exactos de Amplify salían mal en la transcripción. Revisa las slides o deja que el agente con la skill los ejecute.

### Clase 7: IA generativa en tus aplicaciones (Camila)
- Dos servicios incluidos en el plan gratuito:
  - **Amazon Bedrock:** una sola API (*Converse API*) para muchos modelos.
  - **Amazon Rekognition:** etiqueta imágenes. Es determinista y cobra por imagen.
- Textract, Transcribe y Translate **requieren plan de pago.**
- **Usa modelos de Amazon, por ejemplo Nova Lite:** son baratos y se cobran directo de los créditos.
- **Tokens:** pagas los de entrada y los de salida, y **los de salida cuestan más.**
- **Para ahorrar:** modelo pequeño, `maxTokens` (límite de respuesta), prompts cortos, **caché** (no repetir llamadas) y procesar en lote.
- **Temperatura:** 0 = respuestas precisas, 1 = creativas.
- **Construir con IA ≠ IA dentro de tu app.** Hay tres niveles: un servicio especializado (Rekognition), llamar a un modelo (Bedrock) o un agente que decide qué herramientas usar (**Strands Agents**, open source).
- **Si Bedrock no responde:** primero prueba en el *playground* con "hola". Si da error, abre un caso de soporte: *Account activation → Bedrock allow listing*.
- **Bases de conocimiento (vectores) cuestan:** bórralas al terminar.
- Usa **fotos propias**, no de internet (pueden traer metadatos maliciosos). *Guardrails* = filtros antes de que el dato llegue al modelo.
- Repo con ejemplos en Python (boto3): llamar a Bedrock, a Rekognition, Bedrock con foto y un agente con Strands.

### Clase 8: De prototipo a producción (Rox) + arranque del hackathon
- **Persistencia:** guardar los datos en DynamoDB.
- **Observabilidad con CloudWatch:**
  - **Logs:** con niveles (info, warning, error). **Nunca passwords ni tokens.**
  - **Métricas:** invocaciones, errores 5xx y tiempo de respuesta.
  - **Alarmas:** que avisen por correo con **SNS**, antes de que se quejen los usuarios.
- **Presupuesto:** alerta al 80%.
- **Infraestructura como código (IaC):** SAM (el más fácil), CloudFormation, CDK y Terraform.
  - `sam validate`, `sam deploy --guided` y `sam delete` (borra todo de una vez).
  - Revisar los *change sets* antes de aplicar, y vigilar el *drift* (cambios manuales).
- **Nunca uses el usuario root.** Crea un usuario administrador en IAM.
- Para diagramas: los **iconos oficiales de arquitectura de AWS**. El repo, en la carpeta de la clase 8, trae una arquitectura de ejemplo para presentar.
- Su recomendación para el hackathon: **Amplify si pueden**, o algo combinado.

---

## La arquitectura que más les conviene

```
Web (Amplify Hosting)
   ├── Login ................ Amplify Auth (Cognito)
   ├── Datos ................ Base de datos de Amplify (o DynamoDB)
   ├── Archivos/fotos ....... S3 (privado, con URLs prefirmadas)
   └── IA ................... Bedrock (Nova Lite) / Rekognition
Logs y alertas: CloudWatch · Presupuesto: AWS Budgets
```

Por qué: es lo que mostraron Ana y Rox, se despliega en minutos, entra en el plan gratis, da **+20 USD** de créditos y el agente lo hace casi todo con la skill.

---

## Ideas de proyecto (pequeñas, para que dé tiempo)

| Idea | Categoría | Servicios | Por qué funciona |
|---|---|---|---|
| **"Me perdí la clase"**: pegas la transcripción de una clase o un video y te devuelve un resumen, conceptos clave, un glosario y preguntas de repaso | Copilotos inteligentes | Amplify + Bedrock (Nova Lite) + base de datos | Es un problema real (¡te pasó a ti esta semana!), es fácil de demostrar y la historia del video se cuenta sola |
| **Foto → ayuda**: subes una foto (un plato, una etiqueta, una planta) y la IA te dice algo útil (alérgenos, cómo cuidarla…) | Impacto social / Copilotos | Amplify + S3 + Rekognition + Bedrock | Usa los dos servicios de la clase 7 y se ve muy bien en video |
| **Organizador de gastos de pareja o grupo** con login y un resumen mensual hecho por IA | Productividad / Datos | Amplify (auth + base de datos) + Bedrock | Es casi la demo de Ana más la IA de Camila |

Regla: **una sola funcionalidad principal que funcione de punta a punta**, y después, si sobra tiempo, extras.

---

## Plan hasta la entrega (lunes 14, 11:59 pm CDMX)

### Sábado 12: base lista y en internet
- [ ] Confirmar que **están inscritas** en el hackathon y entrar al chat de la plataforma y al Discord.
- [ ] Elegir la idea y la categoría (en el chat del equipo de la plataforma).
- [ ] Cuenta de AWS: **alerta de presupuesto** (+20 USD), usuario IAM (no root), `aws login` y `aws sts get-caller-identity`.
- [ ] Probar Bedrock en el *playground* con "hola" (si falla, abrir el caso de soporte "Bedrock allow listing" **ya mismo**, porque tarda).
- [ ] Crear el repositorio en GitHub (público) e instalar la skill de Amplify.
- [ ] **Primer despliegue de un "hola mundo" con Amplify**, aunque esté vacío, para tener la URL y evitar sorpresas el lunes.

### Domingo 13: la funcionalidad principal
- [ ] Login, la pantalla principal, guardar en la base de datos.
- [ ] Conectar Bedrock (Nova Lite, `maxTokens` bajo).
- [ ] Desplegar a producción y probar desde el celular.
- [ ] Commits frecuentes.

### Lunes 14: pulir y entregar (temprano, no a las 11 pm)
- [ ] Arreglar bugs. Nada de funciones nuevas.
- [ ] README: qué problema resuelve, cómo se usa, **diagrama de arquitectura**, servicios de AWS usados, link de la demo.
- [ ] **Video de menos de 5 minutos** (apunten a 3:30–4:00): problema en 30 s → demo 2–3 min → arquitectura AWS 30 s → cierre.
- [ ] Llenar el formulario con **las dos** como integrantes.
- [ ] Después de que evalúen (o cuando decidan), **borrar los recursos** para no gastar créditos.

### Reparto sugerido
- **Una:** frontend, diseño, README y guion del video.
- **Otra:** AWS (Amplify, base de datos, Bedrock) con el agente, aprobando cada paso.
- **Juntas:** elegir la idea, probar y grabar el video.
