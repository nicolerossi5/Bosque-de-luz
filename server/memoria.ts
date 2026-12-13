// Memoria del Espíritu: pistas ya generadas y el límite de pedidos por persona.
// - En AWS (variable TABLA_ESPIRITU definida) se guarda en Amazon DynamoDB, así todas las copias
//   de la Lambda comparten la misma memoria y no se pierde cuando una se apaga.
// - En local (sin TABLA_ESPIRITU) se guarda en la memoria del programa, como antes.
// La tabla tiene una sola llave "pk" (texto) y borra sola los registros viejos con TTL ("expira").
import { createHash } from 'node:crypto';
import { DynamoDBClient, GetItemCommand, PutItemCommand, UpdateItemCommand } from '@aws-sdk/client-dynamodb';

const TABLA = process.env.TABLA_ESPIRITU;
const REGION = process.env.DYNAMODB_REGION || process.env.AWS_REGION || 'us-east-2';
const dynamo = TABLA ? new DynamoDBClient({ region: REGION }) : null;

/** Las pistas guardadas duran 30 días; el conteo de pedidos, solo un par de minutos. */
const DIAS_PISTA = 30;

const segundos = () => Math.floor(Date.now() / 1000);

/** Nunca se guarda la IP tal cual: solo un resumen (hash) que no se puede revertir. */
function anonimizar(ip: string): string {
  return createHash('sha256').update(`bosque-de-luz|${ip}`).digest('hex').slice(0, 24);
}

// ---------- Pistas ya generadas ----------

const pistasLocales = new Map<string, string>();

export async function leerPista<T>(clave: string): Promise<T | null> {
  if (!dynamo) {
    const guardada = pistasLocales.get(clave);
    return guardada ? (JSON.parse(guardada) as T) : null;
  }
  const r = await dynamo.send(new GetItemCommand({
    TableName: TABLA,
    Key: { pk: { S: `pista#${clave}` } },
    ProjectionExpression: 'dato, expira',
  }));
  const dato = r.Item?.dato?.S;
  const expira = Number(r.Item?.expira?.N ?? 0);
  // El TTL de DynamoDB puede tardar en borrar: se ignora lo vencido.
  return dato && expira > segundos() ? (JSON.parse(dato) as T) : null;
}

export async function guardarPista(clave: string, pista: unknown): Promise<void> {
  const dato = JSON.stringify(pista);
  if (!dynamo) {
    if (pistasLocales.size > 2000) pistasLocales.clear();
    pistasLocales.set(clave, dato);
    return;
  }
  await dynamo.send(new PutItemCommand({
    TableName: TABLA,
    Item: {
      pk: { S: `pista#${clave}` },
      dato: { S: dato },
      expira: { N: String(segundos() + DIAS_PISTA * 86_400) },
    },
  }));
}

// ---------- Tope diario de llamadas a la IA (protege los créditos de la cuenta) ----------

const usoLocal = new Map<string, number>();

/** Cuenta una llamada a Bedrock del día (UTC) y dice si sigue dentro del tope diario. */
export async function contarUsoIA(topeDiario: number): Promise<boolean> {
  const dia = new Date().toISOString().slice(0, 10);
  if (!dynamo) {
    const n = (usoLocal.get(dia) ?? 0) + 1;
    usoLocal.set(dia, n);
    return n <= topeDiario;
  }
  const r = await dynamo.send(new UpdateItemCommand({
    TableName: TABLA,
    Key: { pk: { S: `uso-ia#${dia}` } },
    UpdateExpression: 'ADD cuenta :uno SET expira = :expira',
    ExpressionAttributeValues: {
      ':uno': { N: '1' },
      ':expira': { N: String(segundos() + 3 * 86_400) },
    },
    ReturnValues: 'UPDATED_NEW',
  }));
  return Number(r.Attributes?.cuenta?.N ?? 0) <= topeDiario;
}

// ---------- Límite de pedidos por persona ----------

const pedidosLocales = new Map<string, number[]>();

/** Cuenta un pedido de esta persona y dice si sigue dentro del límite por minuto. */
export async function contarPedido(ip: string, limitePorMinuto: number): Promise<boolean> {
  if (!dynamo) {
    const ahora = Date.now();
    const recientes = (pedidosLocales.get(ip) ?? []).filter((t) => ahora - t < 60_000);
    if (recientes.length >= limitePorMinuto) { pedidosLocales.set(ip, recientes); return false; }
    recientes.push(ahora);
    pedidosLocales.set(ip, recientes);
    if (pedidosLocales.size > 5000) pedidosLocales.clear();
    return true;
  }
  // Un contador por persona y por minuto; DynamoDB suma de forma atómica aunque haya varias Lambdas.
  const minuto = Math.floor(segundos() / 60);
  const r = await dynamo.send(new UpdateItemCommand({
    TableName: TABLA,
    Key: { pk: { S: `limite#${anonimizar(ip)}#${minuto}` } },
    UpdateExpression: 'ADD cuenta :uno SET expira = :expira',
    ExpressionAttributeValues: {
      ':uno': { N: '1' },
      ':expira': { N: String((minuto + 2) * 60) },
    },
    ReturnValues: 'UPDATED_NEW',
  }));
  return Number(r.Attributes?.cuenta?.N ?? 0) <= limitePorMinuto;
}
