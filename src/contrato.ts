export type Direccion = 'N' | 'E' | 'S' | 'O';

export type Orientacion = '/' | '\\';

export type ColorLuz = 'azul' | 'rosa' | 'dorado';

export type Pieza =
  | { tipo: 'espejo'; x: number; y: number; orientacion: Orientacion }
  | { tipo: 'roca'; x: number; y: number }
  | { tipo: 'arbusto'; x: number; y: number }
  | { tipo: 'agua'; x: number; y: number }
  | { tipo: 'hueco'; x: number; y: number }
  | { tipo: 'prisma'; x: number; y: number; fija?: boolean }
  | { tipo: 'filtro'; x: number; y: number; color: ColorLuz };

export interface Flor {
  x: number;
  y: number;
  /** Si tiene color, solo despierta con un rayo de ese color. */
  color?: ColorLuz;
}

export interface Jugadora {
  x: number;
  y: number;
  orientacion: Orientacion;
}

export interface Nivel {
  id: string;
  nombre: string;
  ancho: number;
  alto: number;
  fuente: { x: number; y: number; dir: Direccion };
  jugadoras: Jugadora[];
  piezas: Pieza[];
  flores: Flor[];
  movimientosOptimos?: number;
}

export interface EstadoTablero {
  nivelId: string;
  jugadoras: Jugadora[];
  activa: number;
  floresDespiertas: Flor[];
  floresTotales: number;
  movimientos: number;
  segundos: number;
  caminoRayo: { x: number; y: number }[];
}
