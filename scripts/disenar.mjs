// Genera los claros: `node scripts/disenar.mjs [id...]` (sin ids, los diez).
// Por defecto prueba tableros al azar (INTENTOS); con ESCALAR=pasos usa búsqueda local,
// mucho mejor para claros con prisma, vitrales y varias flores.
// Escribe en src/niveles; con CANDIDATO=1 deja el resultado en scripts/ para comparar.
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { formatear } from './formatear.mjs';
import { PLANES } from './planes.mjs';

const pedidos = process.argv.slice(2);
const intentos = Number(process.env.INTENTOS ?? 6000);
const pasos = Number(process.env.ESCALAR ?? 0);
const reinicios = Number(process.env.REINICIOS ?? 4);
const servidor = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });

try {
  const { disenar: alAzar, rechazos } = await servidor.ssrLoadModule('/scripts/disenador.ts');
  const { escalar } = await servidor.ssrLoadModule('/scripts/escalador.ts');
  for (const plan of PLANES) {
    if (pedidos.length > 0 && !pedidos.includes(plan.id)) continue;
    const inicio = Date.now();
    const completo = { ...plan, intentos, semilla: Number(process.env.SEMILLA ?? 7) * 1000 + Number(plan.id) };
    const hallado = pasos > 0 ? escalar(completo, pasos, reinicios) : alAzar(completo);
    const segundos = ((Date.now() - inicio) / 1000).toFixed(1);
    const motivos = Object.entries(rechazos).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([m, n]) => `${m}: ${n}`).join(', ');
    for (const motivo of Object.keys(rechazos)) delete rechazos[motivo];
    if (!hallado) {
      console.log(`Nivel ${plan.id}: sin candidato (${segundos}s) ${motivos}`);
      continue;
    }
    const destino = process.env.CANDIDATO ? `scripts/candidato-${plan.id}.json` : `src/niveles/${plan.id}.json`;
    writeFileSync(destino, formatear(hallado.nivel));
    console.log(`Nivel ${plan.id}: ${hallado.detalle} (${segundos}s) → ${destino}`);
  }
} finally {
  await servidor.close();
}
