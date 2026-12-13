// Punto de entrada para AWS Lambda. La Lambda solo se enciende cuando alguien pide una pista.
// Recibe eventos con el formato 2.0 (URL de función de Lambda o API Gateway HTTP API).
import { atender } from './api';

interface EventoHttp {
  rawPath?: string;
  body?: string;
  isBase64Encoded?: boolean;
  headers?: Record<string, string | undefined>;
  requestContext?: { http?: { method?: string; sourceIp?: string } };
}

/**
 * IP de la jugadora, para el límite de pistas por persona. El juego publicado en Amplify le pasa
 * los pedidos a la Lambda: la conexión llega desde Amplify y la IP real viene en X-Forwarded-For
 * (la primera de la lista). Si no está, se usa la de la conexión.
 */
function ipDe(evento: EventoHttp): string {
  const reenviada = evento.headers?.['x-forwarded-for']?.split(',')[0]?.trim();
  return reenviada || evento.requestContext?.http?.sourceIp || '?';
}

export async function handler(evento: EventoHttp) {
  const cuerpo = evento.body
    ? (evento.isBase64Encoded ? Buffer.from(evento.body, 'base64').toString('utf8') : evento.body)
    : '';
  const respuesta = await atender({
    metodo: evento.requestContext?.http?.method ?? 'GET',
    ruta: evento.rawPath ?? '/',
    ip: ipDe(evento),
    cuerpo,
  });
  return {
    statusCode: respuesta.estado,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    body: JSON.stringify(respuesta.cuerpo),
  };
}
