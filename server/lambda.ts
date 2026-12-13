// Punto de entrada para AWS Lambda. La Lambda solo se enciende cuando alguien pide una pista.
// Recibe eventos con el formato 2.0 (URL de función de Lambda o API Gateway HTTP API).
import { atender } from './api';

interface EventoHttp {
  rawPath?: string;
  body?: string;
  isBase64Encoded?: boolean;
  requestContext?: { http?: { method?: string; sourceIp?: string } };
}

export async function handler(evento: EventoHttp) {
  const cuerpo = evento.body
    ? (evento.isBase64Encoded ? Buffer.from(evento.body, 'base64').toString('utf8') : evento.body)
    : '';
  const respuesta = await atender({
    metodo: evento.requestContext?.http?.method ?? 'GET',
    ruta: evento.rawPath ?? '/',
    ip: evento.requestContext?.http?.sourceIp ?? '?',
    cuerpo,
  });
  return {
    statusCode: respuesta.estado,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    body: JSON.stringify(respuesta.cuerpo),
  };
}
