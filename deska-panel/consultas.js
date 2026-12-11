// QRODATA · consultas sobre las cifras públicas de datos.json. Sin red, sin IA: todo sale de los datos del paquete.
// Lo usan la vista del panel y las acciones que Deska entrega a otros agentes.
(function (g) {
  'use strict';
  const TEMAS = { pobreza: 'Pobreza', seguridad: 'Seguridad', vivienda: 'Vivienda', agua: 'Agua', educacion: 'Educación',
    salud: 'Salud', economia: 'Economía', gasto: 'Gasto público', participacion: 'Participación ciudadana',
    inversion: 'Inversión público-privada', demografia: 'Demografía' };
  const CRITERIO = { menor: 'menor es mejor', mayor: 'mayor es mejor', neutro: 'contexto (no se califica)' };
  const MAX = 100;

  const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const r2 = x => Math.round(Number(x) * 100) / 100;
  const corta = (s, n) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

  function crear(D) {
    const V = {}, PERS = {};
    for (const [t, c, a, v, f] of D.valores) ((V[t] ||= {})[c] ||= []).push([a, v, f]);
    for (const k in V) for (const c in V[k]) V[k][c].sort((x, y) => x[0] - y[0]);
    for (const [t, c, d, h, n] of D.persistentes) (PERS[t] ||= {})[c] = { desde: d, hasta: h, n };
    const nomTerr = c => c === '22' ? 'Estado de Querétaro' : D.municipios[c];

    function fuente(id) {
      const f = D.fuentes[String(id)];
      return f ? { fuente: corta(`${f.i} · ${f.n}${f.p ? ' (' + f.p + ')' : ''}`, 300), fuente_url: corta(f.u || '', 300) } : { fuente: 'Sin fuente registrada', fuente_url: '' };
    }

    // Municipio por clave (22004, 004, 4), por nombre o "estado".
    function municipio(txt) {
      const t = norm(txt);
      if (!t) return null;
      if (['22', 'estado', 'estatal', 'estado de queretaro', 'queretaro estado'].includes(t)) return '22';
      const d = t.replace(/\D/g, '');
      if (d && d === t) { const c = d.length === 5 ? d : '22' + d.padStart(3, '0'); return D.municipios[c] ? c : null; }
      const lista = Object.entries(D.municipios);
      const exacto = lista.find(([, n]) => norm(n) === t);
      if (exacto) return exacto[0];
      const parcial = lista.filter(([, n]) => norm(n).includes(t) || t.includes(norm(n)));
      return parcial.length ? parcial.sort((a, b) => a[1].length - b[1].length)[0][0] : null;
    }

    // Indicador por clave exacta o por palabras del nombre.
    function indicador(txt) {
      const t = norm(txt);
      if (!t) return null;
      if (D.indicadores[txt]) return txt;
      const k = Object.keys(D.indicadores).find(c => norm(c) === t);
      if (k) return k;
      const pal = t.split(' ').filter(p => p.length > 2);
      const cand = Object.entries(D.indicadores).filter(([c, i]) => { const n = norm(i.n + ' ' + c.replace(/_/g, ' ')); return pal.length && pal.every(p => n.includes(p)); });
      return cand.length ? cand.sort((a, b) => a[1].n.length - b[1].n.length)[0][0] : null;
    }

    function fila(terr, clave) {
      const s = V[terr]?.[clave];
      if (!s?.length) return null;
      const ind = D.indicadores[clave], [anio, valor, fid] = s[s.length - 1];
      const out = { clave, nombre: ind.n, tema: ind.t, unidad: ind.u, criterio: CRITERIO[ind.m] || ind.m, anio, valor: r2(valor), ...fuente(fid) };
      if (terr !== '22') {
        const e = V['22']?.[clave]?.find(x => x[0] === anio);
        if (e) {
          out.valor_estado = r2(e[1]);
          out.comparacion = ind.m === 'neutro' ? 'contexto' : valor === e[1] ? 'igual'
            : (ind.m === 'menor' ? valor > e[1] : valor < e[1]) ? 'peor' : 'mejor';
        } else out.comparacion = 'sin_dato_estatal';
        const p = PERS[terr]?.[clave];
        if (p) { out.persistente_desde = p.desde; out.persistente_hasta = p.hasta; out.persistente_periodos = p.n; }
      }
      return out;
    }

    const temasLista = () => Object.entries(TEMAS).map(([clave, nombre]) => ({ clave, nombre }));

    return {
      generado: D.generado, TEMAS, municipios: D.municipios, indicadores: D.indicadores, nomTerr, municipio, indicador, fila,

      listar_municipios() {
        return { generado: D.generado,
          municipios: [{ clave: '22', nombre: 'Estado de Querétaro' }, ...Object.entries(D.municipios).sort((a, b) => a[1].localeCompare(b[1], 'es')).map(([clave, nombre]) => ({ clave, nombre }))],
          temas: temasLista(),
          nota: 'Cifras oficiales públicas (INEGI, CONEVAL, SESNSP, IMCO, OCQ y otras), agregadas por municipio. Cada cifra trae fuente y año.' };
      },

      consultar_municipio({ municipio: m, tema } = {}) {
        const c = municipio(m);
        if (!c) return { error: `No encontré el municipio "${corta(m, 60)}". Usa listar_municipios para ver los 18 nombres.`, indicadores: [] };
        const filas = Object.keys(D.indicadores).filter(k => !tema || D.indicadores[k].t === tema).map(k => fila(c, k)).filter(Boolean)
          .sort((a, b) => (a.comparacion === 'peor' ? 0 : 1) - (b.comparacion === 'peor' ? 0 : 1) || (b.persistente_periodos || 0) - (a.persistente_periodos || 0));
        const peores = filas.filter(f => f.comparacion === 'peor').length;
        return { clave: c, municipio: nomTerr(c), tema: tema || 'todos', generado: D.generado, total: filas.length,
          indicadores: filas.slice(0, MAX),
          nota: c === '22' ? 'Valores estatales: no hay comparación contra el estado.'
            : `${peores} de ${filas.length} indicadores están peor que el estado en su último año. "Persistente" = peor que el estado 3 o más periodos seguidos.` };
      },

      necesidades_persistentes({ municipio: m, tema } = {}) {
        let c = null;
        if (m) { c = municipio(m); if (!c || c === '22') return { error: `No encontré el municipio "${corta(m, 60)}".`, total: 0, necesidades: [] }; }
        const lista = [];
        for (const [t, k, desde, hasta, n] of D.persistentes) {
          if ((c && t !== c) || !D.indicadores[k] || (tema && D.indicadores[k].t !== tema)) continue;
          const f = fila(t, k);
          lista.push({ clave_municipio: t, municipio: nomTerr(t), indicador: k, nombre: D.indicadores[k].n, tema: D.indicadores[k].t,
            unidad: D.indicadores[k].u, desde, hasta, periodos: n, anio: f?.anio ?? hasta, valor: f?.valor ?? 0,
            ...(f?.valor_estado !== undefined ? { valor_estado: f.valor_estado } : {}), fuente: f?.fuente || '' });
        }
        lista.sort((a, b) => b.periodos - a.periodos || a.municipio.localeCompare(b.municipio, 'es'));
        return { total: lista.length, necesidades: lista.slice(0, MAX),
          nota: 'Necesidad persistente: el municipio está peor que el estado 3 o más periodos seguidos.' + (lista.length > MAX ? ` Se muestran las primeras ${MAX}; filtra por municipio o tema.` : '') };
      },

      comparar_municipios({ indicador: txt, anio } = {}) {
        const k = indicador(txt);
        if (!k) return { error: `No encontré el indicador "${corta(txt, 80)}". Usa buscar_indicadores.`, ranking: [] };
        const ind = D.indicadores[k];
        const anios = [...new Set(Object.keys(D.municipios).flatMap(c => (V[c]?.[k] || []).map(x => x[0])))].sort();
        const a = anio || anios[anios.length - 1];
        const e = V['22']?.[k]?.find(x => x[0] === a);
        const filas = Object.keys(D.municipios).map(c => { const x = V[c]?.[k]?.find(y => y[0] === a); return x && { clave: c, municipio: D.municipios[c], valor: r2(x[1]), fid: x[2] }; }).filter(Boolean);
        if (!filas.length) return { error: `No hay datos de "${ind.n}" en ${a}. Años con dato: ${anios.join(', ')}.`, ranking: [] };
        filas.sort((x, y) => ind.m === 'mayor' ? x.valor - y.valor : y.valor - x.valor);
        const ranking = filas.map((f, i) => ({ posicion: i + 1, clave: f.clave, municipio: f.municipio, valor: f.valor,
          ...(e && ind.m !== 'neutro' ? { peor_que_estado: ind.m === 'menor' ? f.valor > r2(e[1]) : f.valor < r2(e[1]) } : {}) }));
        return { indicador: k, nombre: ind.n, unidad: ind.u, criterio: CRITERIO[ind.m] || ind.m, anio: a, anios_disponibles: anios,
          ...(e ? { valor_estado: r2(e[1]) } : {}), ranking, ...fuente(filas[0].fid),
          nota: ind.m === 'neutro' ? 'Indicador de contexto: ordenado de mayor a menor.' : 'Ordenado del peor al mejor resultado.' };
      },

      buscar_indicadores({ texto, tema } = {}) {
        const pal = norm(texto).split(' ').filter(p => p.length > 2);
        const res = Object.entries(D.indicadores).filter(([c, i]) => (!tema || i.t === tema) && (!pal.length || pal.some(p => norm(i.n + ' ' + c.replace(/_/g, ' ')).includes(p))))
          .map(([c, i]) => ({ clave: c, nombre: i.n, tema: i.t, unidad: i.u, criterio: CRITERIO[i.m] || i.m,
            anios: [...new Set((V['22']?.[c] || []).map(x => x[0]))].slice(-20), tiene_propuestas: !!D.propuestas[c] }));
        return { total: res.length, indicadores: res.slice(0, MAX) };
      },

      propuestas({ indicador: txt } = {}) {
        const k = indicador(txt);
        if (!k) return { error: `No encontré el indicador "${corta(txt, 80)}". Usa buscar_indicadores.`, propuestas: [] };
        const p = D.propuestas[k] || [];
        return { indicador: k, nombre: D.indicadores[k].n, propuestas: p.map(([titulo, descripcion, ambito]) => ({ titulo, descripcion, ambito })),
          nota: p.length ? 'Propuestas de política pública de QRODATA para atender este indicador; cada una indica quién la puede ejecutar.' : 'Este indicador aún no tiene propuestas.' };
      }
    };
  }

  g.QRODATA = { crear, TEMAS };
})(typeof window !== 'undefined' ? window : globalThis);
