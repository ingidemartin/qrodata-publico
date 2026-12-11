// QRODATA Querétaro · panel de Deska. La vista y las acciones para agentes usan las mismas consultas (consultas.js).
'use strict';
const ACCIONES = ['listar_municipios', 'consultar_municipio', 'necesidades_persistentes', 'comparar_municipios', 'buscar_indicadores', 'propuestas'];
const datosListos = fetch('datos.json').then(r => { if (!r.ok) throw new Error('datos.json ' + r.status); return r.json(); }).then(D => QRODATA.crear(D));
const hayDeska = typeof deska !== 'undefined';
const vista = { mun: '22014', tema: '', pestana: 'cifras' };
let Q = null;

// Las llamadas de agentes se escuchan ANTES de deska.ready(): la que despertó al panel ya está esperando.
if (hayDeska) {
  deska.on('agent.action', async ({ callId, action, input }) => {
    let out;
    try {
      const q = await datosListos;
      out = ACCIONES.includes(action) ? q[action](input || {}) : { error: 'Acción desconocida: ' + String(action).slice(0, 40) };
    } catch (e) {
      out = { error: 'No se pudieron leer los datos del panel.' };
    }
    try { await deska.agent.respond(callId, out); } catch (e) { /* Deska ya avisó al agente (formato o tiempo) */ }
    if (deska.place !== 'connector') mostrarLlamada(action, input || {});
  });
}

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = x => Number(x).toLocaleString('es-MX', { maximumFractionDigits: 2 });
const uni = u => u === '%' ? '%' : ' ' + u;

function tarjetaCifra(f) {
  const cls = f.comparacion === 'peor' ? 'peor' : f.comparacion === 'mejor' ? 'mejor' : '';
  const etq = f.comparacion === 'peor' ? '<span class="etq peor">Peor que el estado</span>'
    : f.comparacion === 'mejor' ? '<span class="etq mejor">Mejor que el estado</span>'
    : f.comparacion === 'igual' ? '<span class="etq">Igual al estado</span>' : '';
  const pers = f.persistente_periodos ? `<span class="etq pers">Persistente · ${f.persistente_periodos} periodos (${f.persistente_desde}–${f.persistente_hasta})</span>` : '';
  return `<article class="ind ${cls}"><h2>${esc(f.nombre)}</h2>
    <div class="cifras"><span class="valor">${nf(f.valor)}${esc(uni(f.unidad))}</span><span class="vs">${f.anio}${f.valor_estado !== undefined ? ` · estado ${nf(f.valor_estado)}${esc(uni(f.unidad))}` : ''}</span>${etq}${pers}</div>
    <p class="fuente">${esc(f.fuente)}${f.fuente_url ? ' · ' + esc(f.fuente_url) : ''}</p></article>`;
}

function tarjetaPers(n) {
  return `<article class="ind peor"><h2>${esc(n.nombre)}</h2>
    <div class="cifras"><span class="valor">${nf(n.valor)}${esc(uni(n.unidad))}</span><span class="vs">${n.anio}${n.valor_estado !== undefined ? ` · estado ${nf(n.valor_estado)}${esc(uni(n.unidad))}` : ''}</span>
    <span class="etq pers">${n.periodos} periodos seguidos (${n.desde}–${n.hasta})</span></div>
    <p class="fuente">${vista.mun === '22' ? esc(n.municipio) + ' · ' : ''}${esc(n.fuente)}</p></article>`;
}

function pintar() {
  if (!Q) return;
  const tema = vista.tema || undefined;
  $('tabCifras').setAttribute('aria-selected', vista.pestana === 'cifras');
  $('tabPers').setAttribute('aria-selected', vista.pestana === 'pers');
  if (vista.pestana === 'cifras') {
    const r = Q.consultar_municipio({ municipio: vista.mun, tema });
    $('resumen').textContent = `${r.municipio} · ${r.nota}`;
    $('lista').innerHTML = r.indicadores.length ? r.indicadores.map(tarjetaCifra).join('') : '<p class="vacio">No hay cifras de este tema.</p>';
  } else {
    const r = Q.necesidades_persistentes({ municipio: vista.mun === '22' ? undefined : vista.mun, tema });
    $('resumen').textContent = `${Q.nomTerr(vista.mun)} · ${r.total} necesidades persistentes. ${r.nota}`;
    $('lista').innerHTML = r.necesidades.length ? r.necesidades.map(tarjetaPers).join('') : '<p class="vacio">Sin necesidades persistentes en este tema.</p>';
  }
  $('lista').scrollTop = 0;
}

// Cuando un agente consulta un municipio, la vista lo sigue para que la persona vea lo mismo.
function mostrarLlamada(action, input) {
  const hora = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  const det = input.municipio || input.indicador || input.texto || input.tema || '';
  $('agente').hidden = false;
  $('agente').textContent = `Un agente usó «${action}»${det ? ' · ' + String(det).slice(0, 60) : ''} a las ${hora}.`;
  if (!Q) return;
  const c = input.municipio ? Q.municipio(input.municipio) : null;
  if (c && (action === 'consultar_municipio' || action === 'necesidades_persistentes')) {
    vista.mun = c; vista.tema = input.tema || ''; vista.pestana = action === 'consultar_municipio' ? 'cifras' : 'pers';
    $('selMun').value = c; $('selTema').value = vista.tema; pintar();
  }
}

async function iniciar() {
  if (hayDeska) await deska.ready();
  if (hayDeska && deska.place === 'connector') { await datosListos; return; } // oculto: solo responde a agentes
  try { Q = await datosListos; } catch (e) { $('resumen').textContent = 'No se pudieron cargar los datos del panel.'; return; }
  const guardada = hayDeska ? await deska.storage.get('vista').catch(() => null) : null;
  if (guardada && typeof guardada === 'object') Object.assign(vista, guardada);
  const L = Q.listar_municipios();
  $('selMun').innerHTML = L.municipios.map(m => `<option value="${m.clave}">${esc(m.nombre)}</option>`).join('');
  $('selTema').innerHTML = '<option value="">Todos</option>' + L.temas.map(t => `<option value="${t.clave}">${esc(t.nombre)}</option>`).join('');
  $('selMun').value = vista.mun; $('selTema').value = vista.tema;
  const guardar = () => { if (hayDeska) deska.storage.set('vista', vista).catch(() => {}); };
  $('selMun').addEventListener('change', e => { vista.mun = e.target.value; pintar(); guardar(); });
  $('selTema').addEventListener('change', e => { vista.tema = e.target.value; pintar(); guardar(); });
  $('tabCifras').addEventListener('click', () => { vista.pestana = 'cifras'; pintar(); guardar(); });
  $('tabPers').addEventListener('click', () => { vista.pestana = 'pers'; pintar(); guardar(); });
  pintar();
}
iniciar();
