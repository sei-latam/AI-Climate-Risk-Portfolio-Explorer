// =========================================================================
// ACE · PESTAÑA 3: RESULTADOS (primera versión: tablas principales y descargas)
// La versión completa, igual a la pestaña "Resultados" de la app de R (gráficas,
// lectura, calibración, mapa), se construye en el siguiente paso sobre estas mismas funciones.
// =========================================================================

/** Tabla del motor ({columns, data}) → lista de objetos */
function rsFilas(tab) {
  if (!tab || !tab.columns) return [];
  return tab.data.map(f => Object.fromEntries(tab.columns.map((c, i) => [c, f[i]])));
}

/** Nombre legible de un estado climático (wl1p5 → +1.5 °C, h_cpol_2050 → NGFS políticas actuales 2050) */
function rsEstado(id, r = cvState.result?.results) {
  const e = rsFilas(r?.estados).find(x => x.estado === id);
  if (!e) return id;
  return e.tipo === 'wl' ? `+${Number(e.wl).toFixed(1)} °C` : `${escNombre(e.escenario)} ${e.anio}`;
}

const RS_AMENAZAS = { 'Inundación': 'Flood', 'Calor (productividad laboral)': 'Heat (labour productivity)', 'Sequía y agua': 'Drought and water' };

/** Tabla HTML genérica. cols: [{k, label, fmt: 'money'|'pct'|'num'|'int'|'text'|fn}] */
function rsTabla(filas, cols) {
  if (!filas.length) return `<p class="cv-help">${t('No data')}</p>`;
  const f = (v, c) => {
    if (typeof c.fmt === 'function') return c.fmt(v);
    if (v == null) return '—';
    if (c.fmt === 'money') return cvNum(v, 0);
    if (c.fmt === 'pct') return `${cvNum(v, 2)}%`;
    if (c.fmt === 'num') return cvNum(v, 2);
    if (c.fmt === 'int') return String(v);
    return escapeHtml(String(v));
  };
  return `<div class="rs-tw"><table class="rs-table"><thead><tr>${cols.map(c => `<th class="${c.fmt && c.fmt !== 'text' ? 'text-right' : ''}">${t(c.label)}</th>`).join('')}</tr></thead>
    <tbody>${filas.map(r => `<tr>${cols.map(c => `<td class="${c.fmt && c.fmt !== 'text' ? 'text-right font-mono' : ''}">${f(r[c.k], c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function rsTarjeta(titulo, cuerpo, extra = '') {
  return `<section class="rs-card"><div class="rs-card-h"><span>${t(titulo)}</span>${extra}</div>${cuerpo}</section>`;
}

function renderResultados() {
  const body = document.getElementById('rs-body');
  if (!body) return;
  const res = cvState.result;
  if (!res) {
    body.innerHTML = `<div class="flex-1 flex flex-col items-center justify-center gap-3 text-slate-500 py-16">
        <i class="fa-solid fa-chart-column text-3xl"></i>
        <span class="text-sm font-semibold">${t('No results yet')}</span>
        <span class="text-[11px]">${t('Calculate the Climate VaR in the previous tab to see the results here.')}</span>
        <button type="button" class="cv-run !w-auto px-4" onclick="showPage('climate-var')"><i class="fa-solid fa-calculator text-[11px]"></i><span>${t('Go to Climate VaR')}</span></button>
      </div>`;
    return;
  }
  const r = res.results, cvr = r.climate_var || {}, m = res.meta;
  const esc = id => escapeHtml(escNombre(id));
  const cur = escapeHtml(m.currency);

  const cvp = rsFilas(cvr.portafolio);
  const cajas = cvp.map(f => `<div class="rs-box">
      <div class="rs-box-t">${esc(f.escenario)}</div>
      <div class="rs-box-v">${cvNum(f.ClimateVaR, 0)} <span class="rs-box-u">${cur}</span></div>
      <div class="rs-box-s">${t('{p}% of the portfolio value', { p: cvNum(f.ClimateVaR_pct, 2) })} · ${f.anio_base}–${f.anio_horizonte}</div>
      <div class="rs-box-s">${t('Tail (bad years)')}: ${cvNum(f.ClimateVaR_cola, 0)} (${cvNum(f.ClimateVaR_cola_pct, 2)}%)</div>
    </div>`).join('');

  const avisos = [...(r.avisos_historial || []), ...(r.estados_omitidos?.length ? [t('Climate states left out (no data): {e}', { e: r.estados_omitidos.join(', ') })] : [])];

  body.innerHTML = `
    <div class="rs-top">
      <div class="cv-txt">${t('Calculated {d} · {a} assets · {e} climate states · {s} s', { d: m.when.toLocaleString(), a: m.n_assets, e: m.n_states, s: cvNum(m.duration_ms / 1000, 1) })}
        <span class="text-slate-500"> · ${t('Engine')} ${escapeHtml(m.engine_version)} · ${t('Data')} ${escapeHtml(m.data_version)}</span></div>
      <span class="flex-1"></span>
      <button type="button" class="pt-btn" onclick="cvDescargarZip()"><i class="fa-solid fa-file-zipper text-[10px]"></i><span>${t('Download CSV (ZIP)')}</span></button>
    </div>
    <div class="cv-warn">${t('ILLUSTRATIVE values: the model parameters (typologies, damage curves) are defaults to be calibrated before using the results in real decisions.')}</div>
    ${avisos.length ? `<div class="cv-warn">${avisos.map(a => `<div>${escapeHtml(a)}</div>`).join('')}</div>` : ''}

    ${rsTarjeta('Climate VaR by scenario', `<div class="rs-boxes">${cajas}</div>`)}

    ${rsTarjeta('Climate VaR by horizon', rsTabla(rsFilas(cvr.horizontes).map(f => ({ ...f, escenario: escNombre(f.escenario) })), [
      { k: 'escenario', label: 'Scenario' }, { k: 'horizonte_anos', label: 'Years', fmt: 'int' }, { k: 'hasta_anio', label: 'Until', fmt: 'int' },
      { k: 'ClimateVaR_promedio', label: 'Climate VaR', fmt: 'money' }, { k: 'perdida_de_hoy_mantenida', label: 'Today’s loss maintained', fmt: 'money' },
      { k: 'aporte_del_clima', label: 'Climate contribution', fmt: 'money' }, { k: 'aporte_del_clima_pct', label: 'Climate contribution (%)', fmt: 'pct' }]))}

    ${rsTarjeta(t('Bad year (1 in {n})', { n: Math.round(1 / (1 - (r.alpha || 0.95))) }), rsTabla(rsFilas(cvr.ano_malo).map(f => ({ ...f, escenario: escNombre(f.escenario) })), [
      { k: 'escenario', label: 'Scenario' }, { k: 'anio', label: 'Year', fmt: 'int' }, { k: 'perdida_esperada_anual', label: 'Expected annual loss', fmt: 'money' },
      { k: 'perdida_ano_malo', label: 'Loss in a bad year', fmt: 'money' }, { k: 'ano_malo_veces_promedio', label: 'Times the average', fmt: 'num' },
      { k: 'ano_malo_pct_valor', label: '% of value', fmt: 'pct' }]))}

    ${rsTarjeta('Climate VaR by hazard', rsTabla(rsFilas(cvr.por_amenaza).map(f => ({ ...f, escenario: escNombre(f.escenario), amenaza: t(RS_AMENAZAS[f.amenaza] || f.amenaza) })), [
      { k: 'escenario', label: 'Scenario' }, { k: 'amenaza', label: 'Hazard' }, { k: 'ClimateVaR', label: 'Climate VaR', fmt: 'money' },
      { k: 'ClimateVaR_cola_aporte', label: 'Contribution to the tail', fmt: 'money' }]))}

    ${rsTarjeta('Climate VaR by asset', rsTabla(rsFilas(cvr.por_activo).map(f => ({ ...f, escenario: escNombre(f.escenario), tipologia: tipNombre(f.tipologia) })), [
      { k: 'escenario', label: 'Scenario' }, { k: 'activo', label: 'Asset' }, { k: 'tipologia', label: 'Typology' },
      { k: 'ClimateVaR', label: 'Climate VaR', fmt: 'money' }, { k: 'ClimateVaR_pct_valor', label: '% of value', fmt: 'pct' },
      { k: 'ClimateVaR_inundacion', label: 'Flood', fmt: 'money' }, { k: 'ClimateVaR_calor', label: 'Heat', fmt: 'money' }, { k: 'ClimateVaR_sequia', label: 'Drought', fmt: 'money' }]))}

    ${rsTarjeta('Loss in one year, by climate', rsTabla(rsFilas(r.portafolio).map(f => ({ ...f, estado: rsEstado(f.estado) })), [
      { k: 'estado', label: 'Climate' }, { k: 'EAL', label: 'Expected annual loss', fmt: 'money' }, { k: 'EAL_pct', label: '% of value', fmt: 'pct' },
      { k: 'VaR_anual', label: 'Loss in a bad year', fmt: 'money' }, { k: 'VaR_anual_pct', label: '% of value', fmt: 'pct' },
      { k: 'Cola_anual', label: 'Average of the bad years', fmt: 'money' }, { k: 'Cola_anual_pct', label: '% of value', fmt: 'pct' }]))}
  `;
}

document.addEventListener('DOMContentLoaded', () => { if (currentPage === 'results') renderResultados(); });
