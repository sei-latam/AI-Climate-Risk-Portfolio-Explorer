// =========================================================================
// ACE · EXPOSURE METRICS BY PORTFOLIO (pestaña Climate VaR)
// Panel de solo lectura, sin ningún control: todo es automático.
//  - Activos y variable: vienen SOLO de la pestaña Portafolio.
//  - Climas (niveles de calentamiento, escenarios NGFS y años): vienen SOLO de lo que se
//    seleccione en "Calculate Climate VaR". Son los mismos estados climáticos del cálculo
//    (cvEstados), con los mismos datos de CIE y, para la inundación, el mismo RCP de GIRI.
// =========================================================================

const EM = { clave: '', token: 0, estados: [], valores: new Map(), listos: 0, fallidos: 0, error: null, cargando: false, timer: 0 };

/** Estados climáticos seleccionados en el Climate VaR, con lo necesario para pedir sus datos */
function emEstados() {
  const p = cvState.params;
  return cvEstados(p).map(e => {
    const i = e.id.lastIndexOf('_');
    const wl = e.tipo === 'wl' ? e.id.slice(2).replace('p', '.') : null;
    const esc = e.tipo === 'wl' ? null : e.id.slice(0, i);
    const anio = e.tipo === 'wl' ? null : e.id.slice(i + 1);
    // Mismo criterio del motor (rcp_defecto) para la inundación GIRI
    const rcp = (p.rcp_overrides || {})[e.id] || (e.tipo === 'wl' ? (parseFloat(wl) <= 2.0 ? 'rcp26' : 'rcp85') : (['o_1p5c', 'o_2c'].includes(esc) ? 'rcp26' : 'rcp85'));
    return { ...e, wl, esc, anio, rcp };
  });
}

function emActivos() {
  return activosActivos().filter(a => Number.isFinite(+a.lat) && Number.isFinite(+a.lng));
}

const emEsGiri = v => SOURCES.giri.variables.includes(v);

function emClave() {
  return JSON.stringify([state.variable, cvState.params.agg, emEstados().map(e => e.id + e.rcp),
    emActivos().map(a => [a.id, (+a.lat).toFixed(5), (+a.lng).toFixed(5)])]);
}

/** Misma consulta que hace el motor (cie_url): por nivel de calentamiento o por escenario + año */
function emUrlCie(variable, e) {
  const q = `iso=COL&var=${encodeURIComponent(variable)}&season=annual&format=csv&aggregation_spatial=${encodeURIComponent(cvState.params.agg || 'gdp')}`;
  return `${CIE_API_BASE}?${q}&` + (e.tipo === 'wl' ? `warming_levels=${e.wl}` : `scenarios=${encodeURIComponent(e.esc)}&years=${e.anio}`);
}

/** Se llama ante cualquier cambio (portafolio, variable, selección del Climate VaR, idioma) */
function emProgramar() {
  clearTimeout(EM.timer);
  EM.timer = setTimeout(() => { emClave() === EM.clave ? emRender() : emCargar(); }, 250);
}

async function emCargar() {
  EM.clave = emClave();
  const token = ++EM.token;
  const estados = emEstados(), activos = emActivos(), variable = state.variable;
  Object.assign(EM, { estados, valores: new Map(), listos: 0, fallidos: 0, error: null, cargando: true });
  emRender();
  if (!estados.length || !activos.length) { EM.cargando = false; return emRender(); }

  try {
    if (emEsGiri(variable)) {
      // Una sola consulta a la VM: profundidad con rcp26 y rcp85; cada clima usa su RCP
      const pts = activos.slice(0, 200);
      const r = await fetch(`${CVAR_API}/public/giri_points`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ points: pts.map(a => [+(+a.lat).toFixed(5), +(+a.lng).toFixed(5)]), rp: VARIABLES[variable].rp || 100 })
      });
      if (!r.ok) throw new Error(r.status === 429 ? t('Too many requests. Please wait a minute.') : t('Flood data is not available right now.'));
      const d = await r.json();
      if (token !== EM.token) return;
      estados.forEach(e => EM.valores.set(e.id, new Map(pts.map((a, i) => [a.id, d[e.rcp]?.[i] ?? null]))));
      EM.listos = estados.length;
    } else {
      const tareas = estados.map(e => async () => {
        let puntos;
        try { puntos = await fetchPoints(emUrlCie(variable, e), parseCieWideCSV); }
        catch (err) {
          // Respaldo oculto: los archivos de GitHub solo tienen +1.5 °C y +3.0 °C
          const code = e.wl === '1.5' ? 'wl1p5' : e.wl === '3.0' ? 'wl3p0' : null;
          if (!code) throw err;
          puntos = await fetchPoints(SOURCES.github.url(variable, { code }), SOURCES.github.parse);
        }
        if (token !== EM.token) return;
        const grid = buildGrid(puntos);
        EM.valores.set(e.id, new Map(activos.map(a => {
          const m = extractValue(grid, +a.lat, +a.lng);
          return [a.id, m && !m.outside ? m.value : null];
        })));
      });
      // Hasta 4 consultas a la vez
      let sig = 0;
      const trabajador = async () => {
        while (sig < tareas.length) {
          const tarea = tareas[sig++];
          try { await tarea(); } catch (err) { console.error(err); EM.fallidos++; }
          if (token !== EM.token) return;
          EM.listos++;
          emRender();
        }
      };
      await Promise.all(Array.from({ length: Math.min(4, tareas.length) }, trabajador));
      if (token !== EM.token) return;
      if (EM.fallidos === estados.length) throw new Error('sin datos');
    }
  } catch (err) {
    if (token !== EM.token) return;
    console.error(err);
    const sinRed = /failed to fetch|networkerror|load failed|sin datos/i.test(err.message);
    EM.error = sinRed ? t('Climate data could not be loaded. Check your connection and try again.') : err.message;
    EM.clave = '';   // permite reintentar en el próximo cambio
  }
  if (token !== EM.token) return;
  EM.cargando = false;
  emRender();
}

// -------------------------------------------------------------------------
// Dibujo
// -------------------------------------------------------------------------
function emStats(vals) {
  const v = vals.filter(x => x != null && Number.isFinite(x));
  return v.length ? { avg: v.reduce((s, x) => s + x, 0) / v.length, min: Math.min(...v), max: Math.max(...v), n: v.length } : null;
}

/** Nombre corto del escenario para encabezados (sin el prefijo NGFS) */
const emEscCorto = id => escNombre(id).replace(/^NGFS\s+/, '');

/** Fondo de celda según severidad (0..1) */
function emFondo(f) {
  if (f == null || !Number.isFinite(f)) return '';
  return `background: rgba(230,57,70,${(0.05 + 0.25 * Math.max(0, Math.min(1, f))).toFixed(3)})`;
}

function emRender() {
  const resumen = document.getElementById('em-resumen');
  const riesgo = document.getElementById('em-riesgo');
  const tabla = document.getElementById('em-tabla');
  if (!resumen || !riesgo || !tabla) return;
  const meta = getVarMeta();
  const activos = emActivos();
  const estados = EM.estados.length || EM.cargando ? EM.estados : emEstados();
  const signo = meta.worse === 'high' ? 1 : -1;

  const cabecera = `<p class="text-[9px] text-blue-300 font-semibold px-0.5 truncate">${escapeHtml(meta.name)}${meta.unit ? ` (${escapeHtml(meta.unit)})` : ''} · ${t('{n} asset(s)', { n: activos.length })} · ${t('{n} climate(s)', { n: estados.length })}</p>`;
  const vacio = msg => {
    resumen.innerHTML = cabecera + `<p class="text-[10px] text-slate-400 px-0.5">${msg}</p>`;
    riesgo.innerHTML = `<p class="text-[10px] text-slate-400 px-0.5">${msg}</p>`;
    tabla.innerHTML = '';
    emGraficoDatos = null;
    const ch = document.getElementById('chart-asset-productivity');
    if (ch) ch.innerHTML = `<span class="text-[9px] text-slate-500 italic">${t('No data')}</span>`;
  };
  if (!activos.length) return vacio(t('No assets yet. Add them in the Portfolio tab.'));
  if (!estados.length) return vacio(t('No climate selected. Choose warming levels or scenarios in Calculate Climate VaR.'));
  if (EM.error && !EM.cargando) return vacio(`<span class="text-rose-400"><i class="fa-solid fa-triangle-exclamation"></i> ${escapeHtml(EM.error)}</span>`);

  // Estadísticas por clima
  const est = estados.map(e => {
    const m = EM.valores.get(e.id);
    return { ...e, m, s: m ? emStats(activos.map(a => m.get(a.id))) : null };
  });
  const conDatos = est.filter(e => e.s);
  const todos = conDatos.map(e => e.s.avg);
  const lo = Math.min(...todos), hi = Math.max(...todos);
  const sev = v => v == null || !(hi > lo) ? (v == null ? null : 0.5) : (signo > 0 ? (v - lo) / (hi - lo) : (hi - v) / (hi - lo));
  const severo = conDatos.length ? conDatos.reduce((b, e) => (e.s.avg * signo > b.s.avg * signo ? e : b)) : null;

  const progreso = EM.cargando
    ? `<p class="text-[9px] text-slate-400 px-0.5"><i class="fa-solid fa-spinner animate-spin"></i> ${t('Loading climates: {a} of {b}…', { a: EM.listos, b: estados.length })}</p>` : '';
  const aviso = !EM.cargando && EM.fallidos ? `<p class="text-[9px] text-amber-400 px-0.5">${t('{n} climate(s) without data right now.', { n: EM.fallidos })}</p>` : '';

  // 1. Resumen: niveles de calentamiento en tarjetas y escenarios en una tabla (filas) por año (columnas)
  const wls = est.filter(e => e.tipo === 'wl');
  const escs = [...new Set(est.filter(e => e.tipo !== 'wl').map(e => e.esc))];
  const anios = [...new Set(est.filter(e => e.tipo !== 'wl').map(e => e.anio))];
  const celda = e => e?.s
    ? `<td class="py-1 px-1.5 text-right font-mono" style="${emFondo(sev(e.s.avg))}" title="${t('Range')}: ${fmtNum(e.s.min)} – ${fmtNum(e.s.max)}">${fmtNum(e.s.avg)}</td>`
    : `<td class="py-1 px-1.5 text-right text-slate-500">${EM.cargando ? '…' : '—'}</td>`;
  let html = cabecera + progreso;
  if (wls.length) {
    html += `<div class="em-sub">${t('Warming levels')} · ${t('Avg.')}</div>
      <div class="grid gap-1.5" style="grid-template-columns: repeat(${Math.min(4, wls.length)}, minmax(0, 1fr))">
      ${wls.map(e => `<div class="bg-slate-900/60 border border-slate-800/80 p-2 rounded-lg flex flex-col" style="${emFondo(e.s ? sev(e.s.avg) : null)}">
          <span class="text-[9px] font-semibold text-slate-400 leading-tight">${escapeHtml(e.label)}</span>
          <span class="text-sm font-bold text-slate-100 my-0.5">${e.s ? fmtVal(e.s.avg, meta) : (EM.cargando ? '…' : '—')}</span>
          <span class="text-[8px] text-slate-400 font-mono">${e.s ? `${t('Range')}: ${fmtNum(e.s.min)} – ${fmtNum(e.s.max)}` : ''}</span></div>`).join('')}
      </div>`;
  }
  if (escs.length) {
    const primero = anios[0], ultimo = anios[anios.length - 1];
    html += `<div class="em-sub">${t('Scenarios')} · ${t('Avg.')}</div>
      <div class="overflow-x-auto custom-scrollbar"><table class="w-full text-[10px] text-slate-300 em-tabla">
        <thead><tr><th class="py-1 px-1.5 text-left">${t('Scenario')}</th>${anios.map(a => `<th class="py-1 px-1.5 text-right">${a}</th>`).join('')}
        ${anios.length > 1 ? `<th class="py-1 px-1.5 text-right">${t('Change {a} → {b}', { a: primero, b: ultimo })}</th>` : ''}</tr></thead>
        <tbody>${escs.map(id => {
          const fila = anios.map(a => est.find(e => e.esc === id && e.anio === a));
          const a0 = fila[0]?.s?.avg, a1 = fila[fila.length - 1]?.s?.avg;
          const d = a0 != null && a1 != null ? a1 - a0 : null;
          return `<tr><td class="py-1 px-1.5 text-left font-medium text-slate-200" title="${escapeHtml(escNombre(id))}">${escapeHtml(escNombre(id))}</td>${fila.map(celda).join('')}
            ${anios.length > 1 ? `<td class="py-1 px-1.5 text-right font-mono font-bold ${d == null ? 'text-slate-500' : isWorse(d, meta) ? 'text-rose-400' : 'text-emerald-400'}">${d == null ? '—' : fmtVal(d, meta, true)}</td>` : ''}</tr>`;
        }).join('')}</tbody></table></div>`;
  }
  resumen.innerHTML = html + aviso;

  // 2. Riesgo: en el clima más severo de los seleccionados
  if (severo) {
    const conValor = activos.map(a => ({ a, v: severo.m.get(a.id) })).filter(x => x.v != null).sort((x, y) => (y.v - x.v) * signo);
    const peor = conValor[0], mejor = conValor[conValor.length - 1];
    // Por escenario: del primer al último año con datos (solo pares con ambos valores)
    let empeoran = 0, pares = 0, aIni = null, aFin = null;
    escs.forEach(id => {
      const fila = anios.map(a => est.find(e => e.esc === id && e.anio === a)).filter(e => e?.m);
      if (fila.length < 2) return;
      const e0 = fila[0], e1 = fila[fila.length - 1];
      aIni = aIni ?? e0.anio; aFin = aFin ?? e1.anio;
      activos.forEach(a => {
        const v0 = e0.m.get(a.id), v1 = e1.m.get(a.id);
        if (v0 == null || v1 == null) return;
        pares++; if (isWorse(v1 - v0, meta)) empeoran++;
      });
    });
    riesgo.innerHTML = `
      <div class="space-y-1.5">
        <div class="p-2 bg-slate-900/60 border border-rose-500/20 rounded-lg flex items-center justify-between">
          <div class="flex flex-col"><span class="text-[9px] font-bold text-rose-400">${t('Highest exposure · {s}', { s: escapeHtml(severo.label) })}</span>
          <span class="text-xs font-bold text-white">${escapeHtml(peor.a.name)}</span></div>
          <span class="text-xs font-mono font-bold text-rose-400">${fmtVal(peor.v, meta)}</span></div>
        <div class="p-2 bg-slate-900/60 border border-emerald-500/20 rounded-lg flex items-center justify-between">
          <div class="flex flex-col"><span class="text-[9px] font-bold text-emerald-400">${t('Most resilient · {s}', { s: escapeHtml(severo.label) })}</span>
          <span class="text-xs font-bold text-white">${escapeHtml(mejor.a.name)}</span></div>
          <span class="text-xs font-mono font-bold text-emerald-400">${fmtVal(mejor.v, meta)}</span></div>
      </div>
      <p class="text-[9px] text-slate-400 leading-relaxed p-1 border-t border-slate-800/60">${escapeHtml(meta.desc)} ${t('Shown for the most severe of the selected climates: {s}.', { s: escapeHtml(severo.label) })}${
        pares ? ' ' + t('Across the selected scenarios, {w} of {n} asset-scenario pairs worsen from {a} to {b}.', { w: empeoran, n: pares, a: aIni, b: aFin }) : ''}</p>`;
  } else {
    riesgo.innerHTML = progreso || `<p class="text-[10px] text-slate-400 px-0.5">${t('No data')}</p>`;
  }

  // 3. Comparación: activos ordenados por el clima más severo; una columna por clima seleccionado
  const clave = a => { const v = severo?.m.get(a.id); return v == null ? -Infinity : v * signo; };
  const orden = [...activos].sort((x, y) => { const kx = clave(x), ky = clave(y); return kx === ky ? x.name.localeCompare(y.name) : ky > kx ? 1 : -1; });
  const colLabel = e => e.tipo === 'wl' ? escapeHtml(e.label) : `${escapeHtml(emEscCorto(e.esc))}<br><span class="text-slate-500">${e.anio}</span>`;
  tabla.innerHTML = `<div class="overflow-x-auto custom-scrollbar"><table class="w-full text-[10px] text-slate-300 em-tabla">
    <thead><tr><th class="py-1 px-1.5 text-left">${t('Asset')}</th>${est.map(e => `<th class="py-1 px-1.5 text-right align-bottom${e === severo ? ' text-rose-400' : ''}" title="${escapeHtml(e.label)}">${colLabel(e)}</th>`).join('')}</tr></thead>
    <tbody>${orden.map(a => `<tr><td class="py-1 px-1.5 text-left font-medium text-slate-200 whitespace-nowrap">${escapeHtml(a.name)}</td>${est.map(e => {
      const v = e.m?.get(a.id);
      return v == null ? `<td class="py-1 px-1.5 text-right text-slate-500">${EM.cargando && !e.m ? '…' : '—'}</td>`
        : `<td class="py-1 px-1.5 text-right font-mono${e === severo ? ' font-bold' : ''}">${fmtNum(v)}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table></div>`;

  emGrafico(orden, est, severo, signo);
}

// Gráfico: por activo, el rango entre todos los climas seleccionados y el valor en el más severo
let emGraficoDatos = null, emGraficoObs = null;
function emGrafico(orden, est, severo, signo) {
  const el = document.getElementById('chart-asset-productivity');
  if (!el) return;
  emGraficoDatos = { orden, est, severo, signo };
  if (!emGraficoObs && window.ResizeObserver) {
    let raf = 0;
    emGraficoObs = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => emGraficoDatos && emDibujar(emGraficoDatos)); });
    emGraficoObs.observe(el);
  }
  emDibujar(emGraficoDatos);
}

function emDibujar({ orden, est, severo }) {
  const el = document.getElementById('chart-asset-productivity');
  if (!el) return;
  const filas = orden.map(a => ({ a, vals: est.map(e => e.m?.get(a.id)).filter(v => v != null), sv: severo?.m.get(a.id) })).filter(f => f.vals.length);
  if (!filas.length) { el.innerHTML = `<span class="text-[9px] text-slate-500 italic">${EM.cargando ? t('Loading…') : t('No data')}</span>`; return; }
  const cs = getComputedStyle(el);
  const W = Math.max(160, Math.floor(el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)));
  const H = Math.max(80, Math.floor(el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)));
  const light = isLightTheme();
  const cText = light ? '#475569' : '#94a3b8', cGrid = light ? '#e2e8f0' : '#1e293b', cAxis = light ? '#cbd5e1' : '#334155', cRango = light ? '#94a3b8' : '#64748b';
  const FS = 10, n = filas.length;
  const tilt = (W - 40) / n < 44;
  const padT = 20, padB = tilt ? 38 : 16, padL = 34, padR = 6;
  const todos = filas.flatMap(f => f.vals);
  const vmax = Math.max(0, ...todos), vmin = Math.min(0, ...todos), span = vmax - vmin || 1;
  const plotH = H - padT - padB, plotW = W - padL - padR;
  const y = v => padT + (vmax - v) / span * plotH;
  const slot = plotW / n;
  const maxChars = tilt ? 6 : Math.max(3, Math.floor(slot / (FS * 0.58)));
  const label = s => s.length <= maxChars ? s : s.substring(0, Math.max(3, maxChars - 1)) + '…';
  const ticks = [vmin, vmin + span / 2, vmax].filter((v, i, arr) => arr.indexOf(v) === i);
  const grid = ticks.map(v => `<line x1="${padL}" x2="${W - padR}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="${v === 0 ? cAxis : cGrid}" ${v === 0 ? '' : 'stroke-dasharray="3 3"'}/>
    <text x="${padL - 4}" y="${(y(v) + 3.5).toFixed(1)}" font-size="${FS - 1}" fill="${cText}" text-anchor="end" font-family="ui-monospace, monospace">${escapeHtml(fmtNum(v))}</text>`).join('');
  const marcas = filas.map((f, i) => {
    const cx = padL + slot * i + slot / 2, mn = Math.min(...f.vals), mx = Math.max(...f.vals);
    return `<line x1="${cx.toFixed(1)}" x2="${cx.toFixed(1)}" y1="${y(mx).toFixed(1)}" y2="${y(mn).toFixed(1)}" stroke="${cRango}" stroke-width="4" stroke-linecap="round" opacity=".55"><title>${escapeHtml(f.a.name)} · ${t('Range')}: ${fmtNum(mn)} – ${fmtNum(mx)}</title></line>
      ${f.sv != null ? `<circle cx="${cx.toFixed(1)}" cy="${y(f.sv).toFixed(1)}" r="4" fill="#E63946"><title>${escapeHtml(f.a.name)} · ${escapeHtml(severo.label)}: ${fmtNum(f.sv)}</title></circle>` : ''}
      <text x="${cx.toFixed(1)}" y="${tilt ? y(vmin) + 11 : H - 3}" font-size="${FS}" fill="${cText}" text-anchor="${tilt ? 'end' : 'middle'}"${tilt ? ` transform="rotate(-35 ${cx.toFixed(1)} ${(y(vmin) + 11).toFixed(1)})"` : ''}><title>${escapeHtml(f.a.name)}</title>${escapeHtml(label(f.a.name))}</text>`;
  }).join('');
  const leyRango = t('Range across the {n} selected climates', { n: est.length });
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block">${grid}${marcas}
    <g font-size="${FS}" fill="${light ? '#334155' : '#cbd5e1'}">
      <rect x="${padL}" y="5" width="12" height="5" rx="2.5" fill="${cRango}" opacity=".55"/><text x="${padL + 16}" y="12">${escapeHtml(leyRango)}</text>
      ${severo ? `<circle cx="${padL + 26 + leyRango.length * 5.4}" cy="8" r="4" fill="#E63946"/><text x="${padL + 34 + leyRango.length * 5.4}" y="12">${escapeHtml(severo.label)}</text>` : ''}
    </g></svg>`;
}

// -------------------------------------------------------------------------
// Conexión con el resto de la plataforma
// -------------------------------------------------------------------------
// renderPortfolio se llama cada vez que cambian los activos, la variable o el idioma
window.renderPortfolio = function () { emProgramar(); };
// renderCvStatus se llama cada vez que cambia algo del formulario del Climate VaR
(function () {
  const original = window.renderCvStatus;
  if (typeof original === 'function') window.renderCvStatus = function () { const r = original.apply(this, arguments); emProgramar(); return r; };
})();
document.addEventListener('DOMContentLoaded', () => setTimeout(emProgramar, 500));
