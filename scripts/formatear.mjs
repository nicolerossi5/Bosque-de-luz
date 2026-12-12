// Formato compacto de los niveles: una pieza, flor o cristal por línea.
// Ejecutado directamente (`node scripts/formatear.mjs`) reescribe los diez claros.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const breve = (valor) => JSON.stringify(valor).replace(/":/g, '": ').replace(/,"/g, ', "').replace(/^\{/, '{ ').replace(/\}$/, ' }');

export function formatear(nivel) {
  const lineas = Object.entries(nivel).map(([clave, valor]) =>
    Array.isArray(valor) ? `  "${clave}": [\n${valor.map((v) => `    ${breve(v)}`).join(',\n')}\n  ]` : `  "${clave}": ${breve(valor)}`,
  );
  return `{\n${lineas.join(',\n')}\n}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (let id = 1; id <= 10; id += 1) {
    const ruta = `src/niveles/${id}.json`;
    writeFileSync(ruta, formatear(JSON.parse(readFileSync(ruta, 'utf8'))));
  }
}
