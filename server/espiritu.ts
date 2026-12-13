// El Espíritu del Bosque: da pistas sin regalar la solución.
// 1) El código resuelve el nivel con las mismas reglas del juego (datos verdaderos).
// 2) La IA (Amazon Nova Lite en Bedrock) solo convierte esos datos en una pista poética.
// 3) Se comprueba que la IA haya incluido la frase clave; si no, se usa una pista de respaldo.
import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import type { Jugadora, Nivel, Pieza } from '../src/contrato';
import { trazarRayo } from '../src/juego/rayo';
import { contarUsoIA, guardarPista, leerPista } from './memoria';
import { resolver } from './solucionador';

const REGION = process.env.BEDROCK_REGION || 'us-east-2';
const MODELO = process.env.BEDROCK_MODEL_ID || process.env.AI_MODEL_ID || 'us.amazon.nova-lite-v1:0';
const cliente = new BedrockRuntimeClient({ region: REGION });

// Precio de Nova Lite (USD por millón de tokens), para registrar el costo de cada pista.
const PRECIO = { entrada: 0.06, salida: 0.24 };

const SISTEMA = `Eres el Espíritu del Bosque, un ser de luz antiguo, dulce y un poco misterioso.
La jugadora guía pequeños cristales de luz por un claro del bosque. La luz de una semilla rebota
en los cristales como en espejos, y hay que llevarla hasta flores dormidas para despertarlas.
Tu tarea: dar UNA pista a partir de los HECHOS que te paso.
Reglas:
- Responde en español con UNA sola frase corta: máximo 16 palabras. Tono cálido y un toque poético, pero claro y directo.
- Usa SOLO los hechos dados. No inventes rocas, árboles, agua, caminos ni lugares que no estén en los hechos.
- Te paso una FRASE CLAVE: debes incluirla TAL CUAL, palabra por palabra, dentro de tu pista.
- Nunca menciones coordenadas, números de fila o columna, ni las palabras "barra" o "slash".
- Respeta el NIVEL DE PISTA: 1 = vaga (solo hacia dónde ir); 2 = la zona y si hay que inclinarse;
  3 = el lugar exacto descrito con palabras y si hay que inclinarse.
- No uses comillas ni emojis. Devuelve solo la pista.

Ejemplos de estilo (no copies los lugares, usa los de los hechos):
- Nivel 1: La luz te llama, pequeña: camina hacia el este.
- Nivel 2: Busca tu lugar al noreste del claro e inclínate hacia el otro lado.
- Nivel 3: Detente al sur del claro, junto a una roca, e inclínate hacia el otro lado.`;

/** Una pista útil se lee de un vistazo: si la IA se alarga, se usa la de respaldo. */
const MAX_PALABRAS = 20;

/**
 * Tope de llamadas a Bedrock por día (para toda la app). Pasado el tope, el Espíritu sigue dando
 * pistas correctas con la frase de respaldo escrita por código, que no cuesta nada.
 * 1500 pistas al día con Nova Lite son unos 5 centavos de dólar como mucho.
 */
const TOPE_IA_DIARIO = Number(process.env.TOPE_IA_DIARIO) || 1500;

const ZONAS: Record<string, string> = {
  'norte|oeste': 'al noroeste', 'norte|': 'al norte', 'norte|este': 'al noreste',
  '|oeste': 'al oeste', '|': 'en el corazón', '|este': 'al este',
  'sur|oeste': 'al suroeste', 'sur|': 'al sur', 'sur|este': 'al sureste',
};
const NOMBRE_DIR = { N: 'el norte', S: 'el sur', E: 'el este', O: 'el oeste' } as const;
const NOMBRE_PIEZA: Record<Pieza['tipo'], string> = {
  roca: 'una roca', arbusto: 'un arbusto', agua: 'el agua', hueco: 'un hueco oscuro', espejo: 'un espejo del bosque',
  prisma: 'un prisma de cristal', filtro: 'un vitral de color',
};

function zonaDe(nivel: Nivel, x: number, y: number): string {
  const col = x < nivel.ancho / 3 ? 'oeste' : x >= (2 * nivel.ancho) / 3 ? 'este' : '';
  const fila = y < nivel.alto / 3 ? 'norte' : y >= (2 * nivel.alto) / 3 ? 'sur' : '';
  return `${ZONAS[`${fila}|${col}`]} del claro`;
}

/** "al noreste del claro, junto a una roca" */
function describirLugar(nivel: Nivel, x: number, y: number): string {
  const cerca = (a: { x: number; y: number }) => Math.abs(a.x - x) + Math.abs(a.y - y) === 1;
  const vecinos: string[] = [];
  if (nivel.flores.some(cerca)) vecinos.push('junto a una flor dormida');
  if (cerca(nivel.fuente)) vecinos.push('junto a la semilla de luz');
  for (const p of nivel.piezas) if (cerca(p)) vecinos.push(`junto a ${NOMBRE_PIEZA[p.tipo]}`);
  const zona = zonaDe(nivel, x, y);
  return vecinos.length ? `${zona}, ${vecinos[0]}` : zona;
}

function direccionHacia(x1: number, y1: number, x2: number, y2: number): string {
  const ns = y2 < y1 ? 'norte' : y2 > y1 ? 'sur' : '';
  const eo = x2 > x1 ? 'este' : x2 < x1 ? 'oeste' : '';
  const combinado: Record<string, string> = { 'norte|este': 'noreste', 'norte|oeste': 'noroeste', 'sur|este': 'sureste', 'sur|oeste': 'suroeste' };
  return `hacia el ${combinado[`${ns}|${eo}`] || ns || eo}`;
}

function normalizar(t: string): string {
  return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zñ ]/g, ' ').replace(/\s+/g, ' ').trim();
}

export interface EstadoJuego {
  jugadoras: Jugadora[];
  activa: number;
}

interface Analisis {
  resuelto: boolean;
  hechos: string[];
  clave?: string;
  respaldo?: string;
}

export function calcularHechos(nivel: Nivel, estado: EstadoJuego, nivelDePista: number): Analisis {
  const solucion = resolver(nivel, estado);
  if (solucion.resoluble && solucion.acciones.length === 0) return { resuelto: true, hechos: [] };

  const hechos: string[] = [];
  const rayo = trazarRayo(nivel, nivel.piezas, estado.jugadoras);
  const ultimo = rayo.camino[rayo.camino.length - 1] ?? nivel.fuente;
  if (rayo.motivoFin === 'borde') hechos.push(`Ahora mismo la luz se escapa del claro hacia ${NOMBRE_DIR[rayo.direccionFinal]}.`);
  else if (rayo.motivoFin === 'obstaculo') hechos.push(`Ahora mismo la luz se apaga contra un obstáculo ${zonaDe(nivel, ultimo.x, ultimo.y)}.`);
  else hechos.push('Ahora mismo la luz da vueltas en círculo.');
  const faltan = nivel.flores.length - rayo.floresIluminadas.length;
  hechos.push(`Faltan ${faltan === 1 ? 'una flor' : `${faltan} flores`} por despertar.`);

  if (!solucion.resoluble) {
    hechos.push('Desde aquí no hay forma de lograrlo: conviene reiniciar el nivel.');
    return { resuelto: false, hechos };
  }

  // ¿Qué cristal hay que mover primero, y dónde debe terminar?
  let activa = estado.activa;
  let indice = activa;
  for (const accion of solucion.acciones) {
    if (accion === 'cambiar') { activa = (activa + 1) % estado.jugadoras.length; continue; }
    indice = activa;
    break;
  }
  const actual = estado.jugadoras[indice];
  const meta = solucion.final[indice];
  const varios = estado.jugadoras.length > 1;
  const cambiar = varios && indice !== estado.activa;
  const quien = !varios ? 'tu cristal' : cambiar ? 'tu otro cristal' : 'el cristal que llevas';
  const yaEsta = actual.x === meta.x && actual.y === meta.y;
  const debeGirar = actual.orientacion !== meta.orientacion;
  if (cambiar) hechos.push('Primero hay que cambiar de cristal (con Shift o el botón Cambiar).');

  let clave: string;
  let respaldo: string;
  const inclinate = debeGirar ? ' e inclínate hacia el otro lado' : '';
  if (nivelDePista === 1) {
    clave = yaEsta ? 'inclínate hacia el otro lado' : direccionHacia(actual.x, actual.y, meta.x, meta.y);
    hechos.push(yaEsta ? `${quien} ya está en su lugar; solo falta cambiar su inclinación.` : `${quien} debe ir ${clave}.`);
    respaldo = yaEsta ? 'Ya estás en el lugar justo, pequeña luz… inclínate hacia el otro lado.'
      : `La luz te llama, pequeña viajera: lleva ${quien} ${clave}.`;
  } else if (nivelDePista === 2) {
    clave = yaEsta ? 'inclínate hacia el otro lado' : zonaDe(nivel, meta.x, meta.y);
    hechos.push(yaEsta ? `${quien} ya está en su lugar.` : `El lugar donde ${quien} debe detenerse está ${clave}.`);
    hechos.push(debeGirar ? 'Al llegar, tendrá que inclinarse hacia el otro lado.' : 'Al llegar, no tendrá que cambiar su inclinación.');
    respaldo = yaEsta ? 'Ya llegaste… ahora inclínate hacia el otro lado.' : `Lleva ${quien} ${clave}${inclinate}.`;
  } else {
    clave = yaEsta ? 'inclínate hacia el otro lado' : describirLugar(nivel, meta.x, meta.y);
    hechos.push(yaEsta ? `${quien} ya está en el lugar exacto.` : `El lugar exacto para ${quien} está ${clave}.`);
    hechos.push(debeGirar ? 'Allí tendrá que inclinarse hacia el otro lado.' : 'Allí no tendrá que cambiar su inclinación.');
    if (solucion.final.some((j, i) => i !== indice && (j.x !== estado.jugadoras[i].x || j.y !== estado.jugadoras[i].y || j.orientacion !== estado.jugadoras[i].orientacion))) {
      hechos.push('Después habrá que acomodar también otro cristal.');
    }
    respaldo = yaEsta ? 'Este es el lugar… inclínate hacia el otro lado.'
      : `Detente ${clave}${inclinate}.`;
  }
  if (cambiar) respaldo = `Primero cambia de cristal. ${respaldo}`;
  return { resuelto: false, hechos, clave, respaldo };
}

export interface Pista {
  texto: string;
  nivelDePista: number;
  origen: 'ia' | 'respaldo' | 'codigo' | 'cache';
  uso: { tokensEntrada: number; tokensSalida: number; costoUSD: number } | null;
}

// Caché: el mismo tablero y nivel de pista no vuelven a llamar a la IA (ahorra costos).
// En AWS vive en DynamoDB (ver memoria.ts), compartida entre todas las copias de la Lambda.
export async function pedirPista(nivel: Nivel, estado: EstadoJuego, nivelDePista: number): Promise<Pista> {
  const n = Math.min(3, Math.max(1, Math.round(nivelDePista) || 1));
  const k = `${nivel.id}|${n}|${estado.activa}|${estado.jugadoras.map((j) => `${j.x},${j.y},${j.orientacion}`).join(';')}`;
  const guardada = await leerPista<Pista>(k).catch(() => null);
  if (guardada) return { ...guardada, origen: 'cache', uso: null };

  const analisis = calcularHechos(nivel, estado, n);
  let pista: Pista;
  if (analisis.resuelto) {
    pista = { texto: '¡Todas las flores despertaron! Sigue tu camino de luz.', nivelDePista: n, origen: 'codigo', uso: null };
  } else if (!analisis.clave) {
    pista = { texto: 'Por aquí no hay camino… reinicia el claro y prueba otro.', nivelDePista: n, origen: 'codigo', uso: null };
  } else if (!(await contarUsoIA(TOPE_IA_DIARIO).catch(() => false))) {
    // Tope diario alcanzado (o DynamoDB no respondió): pista de respaldo, sin llamar a la IA.
    pista = { texto: analisis.respaldo!, nivelDePista: n, origen: 'respaldo', uso: null };
  } else {
    const mensaje = `NIVEL DE PISTA: ${n}\nNombre del nivel: ${nivel.nombre}\nHECHOS:\n- ${analisis.hechos.join('\n- ')}\nFRASE CLAVE (inclúyela tal cual): ${analisis.clave}`;
    const uso = { tokensEntrada: 0, tokensSalida: 0, costoUSD: 0 };
    let texto: string | null = null;
    for (const temperatura of [0.7, 0.3]) {
      const respuesta = await cliente.send(new ConverseCommand({
        modelId: MODELO,
        system: [{ text: SISTEMA }],
        messages: [{ role: 'user', content: [{ text: mensaje }] }],
        inferenceConfig: { maxTokens: 70, temperature: temperatura },
      }));
      uso.tokensEntrada += respuesta.usage?.inputTokens ?? 0;
      uso.tokensSalida += respuesta.usage?.outputTokens ?? 0;
      // A veces la IA copia la etiqueta de las instrucciones ("Frase clave:", "Pista:"): se quita.
      const candidato = (respuesta.output?.message?.content ?? []).map((c) => c.text ?? '').join('').trim()
        .replace(/^["«“]?\s*(frase clave|pista|nivel de pista[^:]*|hechos)\s*:\s*/i, '').replace(/^["«“]|["»”]$/g, '').trim();
      const corta = candidato.split(/\s+/).filter(Boolean).length <= MAX_PALABRAS;
      const limpia = !/frase clave|hechos|nivel de pista/i.test(candidato);
      if (corta && limpia && normalizar(candidato).includes(normalizar(analisis.clave))) {
        // A veces la IA empieza por la frase clave en minúscula: la pista siempre abre con mayúscula.
        texto = candidato.charAt(0).toLocaleUpperCase('es') + candidato.slice(1);
        break;
      }
    }
    uso.costoUSD = Number(((uso.tokensEntrada * PRECIO.entrada + uso.tokensSalida * PRECIO.salida) / 1e6).toFixed(6));
    pista = { texto: texto ?? analisis.respaldo!, nivelDePista: n, origen: texto ? 'ia' : 'respaldo', uso };
  }
  // Si guardar falla, la pista igual llega a la jugadora.
  await guardarPista(k, pista).catch((e) => console.error(JSON.stringify({ nivel: 'error', evento: 'guardar-pista', mensaje: String(e) })));
  return pista;
}
