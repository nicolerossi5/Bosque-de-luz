// Plan de cada claro: tamaño, piezas, flores y rango de movimientos óptimos.
// La dificultad sube poco a poco; cada claro presenta algo nuevo.
export const PLANES = [
  { id: '1', nombre: 'El primer paso', ancho: 5, alto: 4, piezas: { hueco: 1, roca: 1 }, flores: [null], optimo: [3, 4], tutorial: 'caminar' },
  { id: '2', nombre: 'La inclinación', ancho: 5, alto: 5, piezas: { hueco: 1, roca: 2 }, flores: [null], optimo: [4, 6], tutorial: 'inclinar' },
  { id: '3', nombre: 'El claro cerrado', ancho: 6, alto: 5, piezas: { agua: 3, hueco: 2, roca: 1 }, flores: [null], optimo: [7, 8] },
  { id: '4', nombre: 'El arroyo', ancho: 6, alto: 6, piezas: { agua: 4, roca: 2, arbusto: 1 }, flores: [null], optimo: [9, 10] },
  { id: '5', nombre: 'El claro de los dos caminos', ancho: 6, alto: 6, piezas: { prisma: 1, roca: 2, agua: 2, hueco: 1 }, flores: [null, null], optimo: [10, 11] },
  { id: '6', nombre: 'El velo rosa', ancho: 6, alto: 6, piezas: { roca: 2, arbusto: 1, agua: 2, hueco: 1 }, filtros: ['rosa'], flores: ['rosa'], optimo: [12, 13] },
  { id: '7', nombre: 'El segundo reflejo', ancho: 7, alto: 6, piezas: { roca: 2, arbusto: 2, agua: 3, hueco: 1 }, flores: [null, null], optimo: [13, 15] },
  { id: '8', nombre: 'El desvío azul', ancho: 7, alto: 6, piezas: { roca: 2, arbusto: 1, agua: 3, hueco: 2 }, filtros: ['azul'], flores: ['azul', null], optimo: [15, 17] },
  { id: '9', nombre: 'El prisma rosado', ancho: 7, alto: 6, piezas: { prisma: 1, roca: 2, arbusto: 1, agua: 2, hueco: 2 }, filtros: ['rosa'], flores: ['rosa', null], optimo: [17, 19] },
  { id: '10', nombre: 'Donde el bosque recuerda', ancho: 7, alto: 7, piezas: { prisma: 1, roca: 3, arbusto: 1, agua: 3, hueco: 2 }, filtros: ['azul'], flores: ['azul', 'azul', null], optimo: [20, 22] },
];
