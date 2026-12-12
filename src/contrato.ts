export type Direccion = 'N' | 'E' | 'S' | 'O';

export type Pieza =
  | { tipo: 'espejo'; x: number; y: number; orientacion: '/' | '\\'; fija?: boolean }
  | { tipo: 'roca'; x: number; y: number };

export interface Flor {
  x: number;
  y: number;
}

export interface Nivel {
  id: string;
  nombre: string;
  ancho: number;
  alto: number;
  fuente: { x: number; y: number; dir: Direccion };
  piezas: Pieza[];
  flores: Flor[];
  movimientosOptimos?: number;
}

export interface EstadoTablero {
  nivelId: string;
  piezas: Pieza[];
  caminoRayo: { x: number; y: number }[];
  floresIluminadas: number;
  floresTotales: number;
  movimientos: number;
  segundos: number;
}
