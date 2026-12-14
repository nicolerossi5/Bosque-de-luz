// Memoria del Espíritu: pistas ya generadas y el límite de pedidos por persona.
// - En AWS (variable TABLA_ESPIRITU definida) se guarda en Amazon DynamoDB, así todas las copias
//   de la Lambda comparten la misma memoria y no se pierde cuando una se apaga.
// - En local (sin TABLA_ESPIRITU) se guarda en la memoria del programa, como antes.
// La tabla tiene una sola llave "pk" (texto) y borra sola los registros viejos con TTL ("expira").
import { createHash } from 'node:crypto';
import { DynamoDBClient, GetItemCommand, PutItemCommand, QueryCommand, UpdateItemCommand, type AttributeValue } from '@aws-sdk/client-dynamodb';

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

// ---------- Ranking (tabla aparte: TABLA_RANKING, llaves pk = "claro#<id>" y sk = id de jugadora) ----------

const TABLA_RANKING = process.env.TABLA_RANKING;
const rankingLocal = new Map<string, Map<string, Marca>>();

export interface Marca {
  nivelId: string;
  jugador: string;
  nombre: string;
  movimientos: number;
  segundos: number;
  fecha: number;
}

/**
 * Guarda la marca solo si mejora la anterior de esa jugadora en ese claro (menos movimientos,
 * o los mismos en menos tiempo). Si solo cambió el nombre, lo actualiza. Devuelve si mejoró.
 */
export async function guardarMarca(marca: Marca): Promise<boolean> {
  if (!dynamo || !TABLA_RANKING) {
    const claro = rankingLocal.get(marca.nivelId) ?? new Map<string, Marca>();
    rankingLocal.set(marca.nivelId, claro);
    const previa = claro.get(marca.jugador);
    const mejora = !previa || marca.movimientos < previa.movimientos
      || (marca.movimientos === previa.movimientos && marca.segundos < previa.segundos);
    if (mejora) claro.set(marca.jugador, marca);
    else if (previa) previa.nombre = marca.nombre;
    return mejora;
  }
  try {
    await dynamo.send(new PutItemCommand({
      TableName: TABLA_RANKING,
      Item: {
        pk: { S: `claro#${marca.nivelId}` },
        sk: { S: marca.jugador },
        nombre: { S: marca.nombre },
        movimientos: { N: String(marca.movimientos) },
        segundos: { N: String(marca.segundos) },
        fecha: { N: String(marca.fecha) },
      },
      ConditionExpression: 'attribute_not_exists(sk) OR movimientos > :m OR (movimientos = :m AND segundos > :s)',
      ExpressionAttributeValues: { ':m': { N: String(marca.movimientos) }, ':s': { N: String(marca.segundos) } },
    }));
    return true;
  } catch (e) {
    if ((e as { name?: string }).name !== 'ConditionalCheckFailedException') throw e;
    // No mejoró: se mantiene la marca, pero se usa el nombre nuevo por si lo cambió.
    await dynamo.send(new UpdateItemCommand({
      TableName: TABLA_RANKING,
      Key: { pk: { S: `claro#${marca.nivelId}` }, sk: { S: marca.jugador } },
      UpdateExpression: 'SET nombre = :n',
      ExpressionAttributeValues: { ':n': { S: marca.nombre } },
    }));
    return false;
  }
}

/** Todas las marcas de un claro (una por jugadora). */
export async function marcasDelClaro(nivelId: string): Promise<Marca[]> {
  if (!dynamo || !TABLA_RANKING) return [...(rankingLocal.get(nivelId)?.values() ?? [])].map((m) => ({ ...m }));
  const marcas: Marca[] = [];
  let desde: Record<string, AttributeValue> | undefined;
  do {
    const r = await dynamo.send(new QueryCommand({
      TableName: TABLA_RANKING,
      KeyConditionExpression: 'pk = :pk',
      ExpressionAttributeValues: { ':pk': { S: `claro#${nivelId}` } },
      ExclusiveStartKey: desde,
    }));
    for (const item of r.Items ?? []) {
      marcas.push({
        nivelId,
        jugador: item.sk?.S ?? '',
        nombre: item.nombre?.S ?? '',
        movimientos: Number(item.movimientos?.N ?? 0),
        segundos: Number(item.segundos?.N ?? 0),
        fecha: Number(item.fecha?.N ?? 0),
      });
    }
    desde = r.LastEvaluatedKey;
  } while (desde);
  return marcas;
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

/** Cuenta un pedido de esta persona y dice si sigue dentro del límite por minuto (cada tipo cuenta aparte). */
export async function contarPedido(ip: string, limitePorMinuto: number, tipo = 'pista'): Promise<boolean> {
  if (!dynamo) {
    const ahora = Date.now();
    const llave = `${tipo}|${ip}`;
    const recientes = (pedidosLocales.get(llave) ?? []).filter((t) => ahora - t < 60_000);
    if (recientes.length >= limitePorMinuto) { pedidosLocales.set(llave, recientes); return false; }
    recientes.push(ahora);
    pedidosLocales.set(llave, recientes);
    if (pedidosLocales.size > 5000) pedidosLocales.clear();
    return true;
  }
  // Un contador por persona y por minuto; DynamoDB suma de forma atómica aunque haya varias Lambdas.
  const minuto = Math.floor(segundos() / 60);
  const r = await dynamo.send(new UpdateItemCommand({
    TableName: TABLA,
    Key: { pk: { S: `limite#${tipo}#${anonimizar(ip)}#${minuto}` } },
    UpdateExpression: 'ADD cuenta :uno SET expira = :expira',
    ExpressionAttributeValues: {
      ':uno': { N: '1' },
      ':expira': { N: String((minuto + 2) * 60) },
    },
    ReturnValues: 'UPDATED_NEW',
  }));
  return Number(r.Attributes?.cuenta?.N ?? 0) <= limitePorMinuto;
}
