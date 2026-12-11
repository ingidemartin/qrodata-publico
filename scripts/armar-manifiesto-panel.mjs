// Escribe deska-panel/panel.json (manifiesto del panel de Deska con sus acciones para agentes).
import { writeFile } from 'node:fs/promises';
const S = n => ({ type: 'string', maxLength: n });
const I = (min, max) => ({ type: 'integer', minimum: min, maximum: max });
const N = { type: 'number' };
const obj = (properties, required = []) => ({ type: 'object', properties, ...(required.length ? { required } : {}), additionalProperties: false });
const arr = (items, maxItems) => ({ type: 'array', items, maxItems });
const TEMA = { type: 'string', maxLength: 20, enum: ['pobreza', 'seguridad', 'vivienda', 'agua', 'educacion', 'salud', 'economia', 'gasto', 'participacion', 'inversion', 'demografia'] };
const ERR = S(300), NOTA = S(400), FUENTE = S(300), URL = S(300);

const filaInd = obj({ clave: S(40), nombre: S(200), tema: S(20), unidad: S(60), criterio: S(40), anio: I(1990, 2100), valor: N,
  valor_estado: N, comparacion: S(20), persistente_desde: I(1990, 2100), persistente_hasta: I(1990, 2100), persistente_periodos: I(0, 50),
  fuente: FUENTE, fuente_url: URL }, ['clave', 'nombre', 'tema', 'unidad', 'anio', 'valor', 'fuente']);

const actions = [
  { name: 'listar_municipios', kind: 'read',
    description: 'Lista los 18 municipios de Querétaro (más el estado) con su clave INEGI y los temas disponibles: pobreza, seguridad, agua, educación, salud, economía y más.',
    input: obj({}),
    output: obj({ generado: S(20), municipios: arr(obj({ clave: S(5), nombre: S(60) }, ['clave', 'nombre']), 19),
      temas: arr(obj({ clave: S(20), nombre: S(40) }, ['clave', 'nombre']), 20), nota: NOTA }, ['municipios', 'temas']) },
  { name: 'consultar_municipio', kind: 'read',
    description: 'Cifras oficiales de un municipio de Querétaro (nombre o clave INEGI), opcionalmente de un tema. Cada indicador trae valor, año, valor estatal, si está peor que el estado, si es necesidad persistente y su fuente con enlace.',
    input: obj({ municipio: S(60), tema: TEMA }, ['municipio']),
    output: obj({ clave: S(5), municipio: S(60), tema: S(20), generado: S(20), total: I(0, 1000), indicadores: arr(filaInd, 100), nota: NOTA, error: ERR }, ['indicadores']) },
  { name: 'necesidades_persistentes', kind: 'read',
    description: 'Necesidades persistentes: indicadores en que un municipio está peor que el promedio estatal 3 o más periodos seguidos. Filtra por municipio y/o tema; sin filtros devuelve las de todo el estado.',
    input: obj({ municipio: S(60), tema: TEMA }),
    output: obj({ total: I(0, 10000), necesidades: arr(obj({ clave_municipio: S(5), municipio: S(60), indicador: S(40), nombre: S(200), tema: S(20), unidad: S(60),
      desde: I(1990, 2100), hasta: I(1990, 2100), periodos: I(0, 50), anio: I(1990, 2100), valor: N, valor_estado: N, fuente: FUENTE },
      ['clave_municipio', 'municipio', 'indicador', 'nombre', 'desde', 'hasta', 'periodos']), 100), nota: NOTA, error: ERR }, ['total', 'necesidades']) },
  { name: 'comparar_municipios', kind: 'read',
    description: 'Ranking de los 18 municipios de Querétaro en un indicador (clave o palabras del nombre, p. ej. "agua entubada" o "pobreza extrema"), del peor al mejor, con el valor estatal y la fuente.',
    input: obj({ indicador: S(80), anio: I(1990, 2100) }, ['indicador']),
    output: obj({ indicador: S(40), nombre: S(200), unidad: S(60), criterio: S(40), anio: I(1990, 2100), anios_disponibles: arr(I(1990, 2100), 40), valor_estado: N,
      ranking: arr(obj({ posicion: I(1, 18), clave: S(5), municipio: S(60), valor: N, peor_que_estado: { type: 'boolean' } }, ['posicion', 'clave', 'municipio', 'valor']), 18),
      fuente: FUENTE, fuente_url: URL, nota: NOTA, error: ERR }, ['ranking']) },
  { name: 'buscar_indicadores', kind: 'read',
    description: 'Busca entre los 88 indicadores públicos por palabras (p. ej. "homicidio", "escolaridad") y/o tema. Devuelve clave, nombre, unidad, criterio, años con dato y si tiene propuestas.',
    input: obj({ texto: S(80), tema: TEMA }),
    output: obj({ total: I(0, 1000), indicadores: arr(obj({ clave: S(40), nombre: S(200), tema: S(20), unidad: S(60), criterio: S(40), anios: arr(I(1990, 2100), 20), tiene_propuestas: { type: 'boolean' } },
      ['clave', 'nombre', 'tema', 'unidad']), 100) }, ['total', 'indicadores']) },
  { name: 'propuestas', kind: 'read',
    description: 'Propuestas de política pública de QRODATA para atender un indicador (clave o palabras del nombre), con título, descripción y quién la ejecuta (municipal, estatal o legislativo local).',
    input: obj({ indicador: S(80) }, ['indicador']),
    output: obj({ indicador: S(40), nombre: S(200), propuestas: arr(obj({ titulo: S(200), descripcion: S(800), ambito: S(40) }, ['titulo', 'descripcion', 'ambito']), 20), nota: NOTA, error: ERR }, ['propuestas']) }
];

const manifiesto = {
  schema: 1, id: 'qrodata-queretaro', name: 'QRODATA Querétaro', version: '0.1.0',
  description: 'Cifras oficiales de los 18 municipios de Querétaro con fuente y año, necesidades persistentes y propuestas.',
  author: 'QRODATA', icon: 'icon.svg', color: '#7A1C37', category: 'productivity', sdk: 8, permissions: ['agent'],
  contributes: { panel: { entry: 'index.html', scope: 'global', size: { width: 420, height: 640 } } },
  agent: { summary: 'Datos públicos de Querétaro por municipio: cifras con fuente, necesidades persistentes, rankings y propuestas.', actions }
};
await writeFile('deska-panel/panel.json', JSON.stringify(manifiesto, null, 2) + '\n');
for (const a of actions) if (a.description.length > 300) throw new Error(a.name + ' descripción > 300');
if (manifiesto.description.length > 140 || manifiesto.agent.summary.length > 200) throw new Error('descripción larga');
console.log('panel.json listo:', actions.length, 'acciones');
