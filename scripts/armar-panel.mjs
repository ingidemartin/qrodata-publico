// Arma deska-panel/datos.json con las cifras públicas que ya trae la página (bloque <script id="datos">).
// Uso: node scripts/armar-panel.mjs [index.html de origen]   (por omisión sitio/index.html)
import { readFile, writeFile } from 'node:fs/promises';
const origen = process.argv[2] || 'sitio/index.html';
const html = await readFile(origen, 'utf8');
const m = html.match(/<script type="application\/json" id="datos">([\s\S]*?)<\/script>/);
if (!m) throw new Error('No encontré el bloque de datos en ' + origen);
const D = JSON.parse(m[1]);
// Solo lo agregado por municipio: sin AGEB, localidades ni nada por persona.
const datos = { generado: D.generado, municipios: D.municipios, indicadores: D.indicadores, fuentes: D.fuentes,
  valores: D.valores, persistentes: D.persistentes, propuestas: D.propuestas };
await writeFile('deska-panel/datos.json', JSON.stringify(datos));
console.log(`datos.json: ${Object.keys(datos.municipios).length} municipios, ${Object.keys(datos.indicadores).length} indicadores, ${datos.valores.length} valores, ${datos.persistentes.length} necesidades persistentes`);
