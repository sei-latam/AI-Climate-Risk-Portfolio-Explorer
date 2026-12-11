// =========================================================================
// ACE · TABLA DEL PORTAFOLIO (pestaña 1)
// Atributos de cada activo para el Climate VaR, igual que la pestaña "Portafolio" de la app de R:
// tipología, valor de reposición, ingresos anuales, año de inicio y datos descriptivos.
// Los activos siguen siendo los mismos del mapa (state.assets); aquí solo se completan y editan.
// =========================================================================

const CVAR_API = 'https://api.ai-climate-risk-portfolio-explorer.org/v1/cvar';

/** Tipologías del modelo (parámetros fijos de la app de R) */
const CVAR_TIPOLOGIAS = [
  { id: 'industrial_manufactura', en: 'Industrial / manufacturing', es: 'Industrial / manufactura', pt: 'Industrial / manufatura' },
  { id: 'planta_procesamiento', en: 'Production and processing plants', es: 'Plantas de producción y procesamiento', pt: 'Plantas de produção e processamento' },
  { id: 'energia_utilities', en: 'Energy and utilities', es: 'Energía y servicios públicos', pt: 'Energia e serviços públicos' },
  { id: 'comercial_oficinas', en: 'Commercial / offices / retail', es: 'Comercial / oficinas / retail', pt: 'Comercial / escritórios / varejo' },
  { id: 'residencial', en: 'Residential / buildings', es: 'Residencial / edificios', pt: 'Residencial / edifícios' },
  { id: 'transporte_logistica', en: 'Transport and logistics', es: 'Transporte y logística', pt: 'Transporte e logística' },
  { id: 'infraestructura_publica', en: 'Public infrastructure and services', es: 'Infraestructura pública y servicios', pt: 'Infraestrutura pública e serviços' },
  { id: 'agroindustria', en: 'Agriculture and agribusiness', es: 'Agricultura y agroindustria', pt: 'Agricultura e agroindústria' }
];
const tipNombre = id => { const x = CVAR_TIPOLOGIAS.find(t => t.id === id); return x ? (x[currentLang] || x.en) : (id || ''); };

/** Normaliza lo que escribe el usuario (id, nombre en cualquier idioma, sin tildes) a un id de tipología */
function normalizarTipologia(v) {
  if (v == null) return '';
  const s = String(v).trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (!s) return '';
  for (const x of CVAR_TIPOLOGIAS) {
    if ([x.id, x.en, x.es, x.pt].some(n => n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') === s)) return x.id;
  }
  return String(v).trim(); // se conserva para que el usuario la corrija (queda marcada en rojo)
}

/** Columnas, en el orden de la plantilla de R (plantilla_activos.csv) */
const PT_COLS = [
  { k: 'name', csv: 'activo', label: 'Asset', req: true, type: 'text', w: 150 },
  { k: 'lat', csv: 'lat', label: 'Lat', req: true, type: 'num', w: 84 },
  { k: 'lng', csv: 'lon', label: 'Lon', req: true, type: 'num', w: 88 },
  { k: 'tipologia', csv: 'tipologia', label: 'Typology', req: true, type: 'tip', w: 190 },
  { k: 'valor_reposicion', csv: 'valor_reposicion', label: 'Replacement value', req: true, type: 'num', w: 118 },
  { k: 'ingresos_anuales', csv: 'ingresos_anuales', label: 'Annual revenue', req: true, type: 'num', w: 112 },
  { k: 'anio_inicio', csv: 'anio_inicio', label: 'Start year', type: 'int', w: 76 },
  { k: 'pisos', csv: 'pisos', label: 'Floors', type: 'num', w: 60, desc: true },
  { k: 'sotano', csv: 'sotano', label: 'Basement', type: 'text', w: 76, desc: true },
  { k: 'altura_primer_piso_m', csv: 'altura_primer_piso_m', label: 'Ground floor height (m)', type: 'num', w: 104, desc: true },
  { k: 'medidas_proteccion', csv: 'medidas_proteccion', label: 'Protection measures', type: 'text', w: 140, desc: true },
  { k: 'dias_parada_estimados', csv: 'dias_parada_estimados', label: 'Est. downtime days', type: 'num', w: 96, desc: true }
];
const PT_ATTRS = PT_COLS.filter(c => !['name', 'lat', 'lng'].includes(c.k)).map(c => c.k);

const PT_MONEDAS_DEFECTO = ['millones COP', 'COP millions', 'milhões COP'];
function ptMonedaGuardada() { const m = storageGet('ace-currency'); return m && !PT_MONEDAS_DEFECTO.includes(m) ? m : null; }

const ptState = {
  selected: new Set(),
  focusId: null,
  currency: ptMonedaGuardada(),   // null = la unidad por defecto, en el idioma elegido (ptMoneda)
  historyFile: null,   // historial subido en Upload Data: { name, text, rows, unknownAssets }
  historyManual: [],   // pérdidas agregadas en Manual Data: [{ anio, canal, activo, perdida }]
  assetsFile: null,    // archivo de activos subido en Upload Data: { name, n }
  editing: null        // { id, k }
};

// -------------------------------------------------------------------------
// Atributos de un activo
// -------------------------------------------------------------------------
function attrsVacios() { return Object.fromEntries(PT_ATTRS.map(k => [k, null])); }

/** Lee los atributos del Climate VaR desde un objeto con claves de la plantilla (CSV o propiedades GeoJSON) */
function attrsDesdeRegistro(get) {
  const a = attrsVacios();
  const num = v => { if (v == null || String(v).trim() === '') return null; const n = Number(String(v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : String(v).trim(); };
  PT_COLS.filter(c => PT_ATTRS.includes(c.k)).forEach(c => {
    const v = get(c.csv);
    if (v == null || String(v).trim() === '') return;
    a[c.k] = c.type === 'tip' ? normalizarTipologia(v) : c.type === 'text' ? String(v).trim() : num(v);
  });
  return a;
}

function valorCelda(asset, k) {
  if (k === 'name' || k === 'lat' || k === 'lng') return asset[k];
  return asset.attrs ? asset.attrs[k] : null;
}

/** Mensaje de error de una celda ('' si está bien). Las reglas son las de validar_activos() del motor. */
function errorCelda(asset, col, nombresRepetidos) {
  const v = valorCelda(asset, col.k);
  const vacio = v == null || String(v).trim() === '';
  if (vacio) return col.req ? t('Required for Climate VaR') : '';
  if (col.k === 'name' && nombresRepetidos.has(String(v).trim())) return t('Asset names must be unique');
  if (col.type === 'tip' && !CVAR_TIPOLOGIAS.some(x => x.id === v)) return t('Unknown typology');
  if (col.type === 'num' || col.type === 'int') {
    if (typeof v !== 'number' || !Number.isFinite(v)) return t('Must be a number');
    if (col.k === 'lat' && Math.abs(v) > 90) return t('Out of range');
    if (col.k === 'lng' && Math.abs(v) > 180) return t('Out of range');
    if (['valor_reposicion', 'ingresos_anuales', 'pisos', 'altura_primer_piso_m', 'dias_parada_estimados'].includes(col.k) && v < 0) return t('Cannot be negative');
    if (col.k === 'dias_parada_estimados' && v > 365) return t('Up to 365 days');
    if (col.k === 'anio_inicio' && (v < 1900 || v > 2100 || !Number.isInteger(v))) return t('Year between 1900 and 2100');
  }
  return '';
}

function nombresRepetidos() {
  const vistos = new Set(), rep = new Set();
  state.assets.forEach(a => { const n = String(a.name).trim(); if (vistos.has(n)) rep.add(n); vistos.add(n); });
  return rep;
}

/** ¿El activo tiene todo lo que pide el Climate VaR? */
function activoListoCvar(asset, rep = nombresRepetidos()) {
  return PT_COLS.every(c => !errorCelda(asset, c, rep));
}

// -------------------------------------------------------------------------
// Tabla
// -------------------------------------------------------------------------
function fmtCelda(asset, col) {
  const v = valorCelda(asset, col.k);
  if (v == null || v === '') return '';
  if (col.type === 'tip') return escapeHtml(tipNombre(v));
  if (typeof v === 'number') {
    if (col.k === 'lat' || col.k === 'lng') return v.toFixed(5);
    if (col.k === 'anio_inicio') return String(v);
    return v.toLocaleString(currentLang === 'en' ? 'en-US' : currentLang === 'pt' ? 'pt-BR' : 'es-CO', { maximumFractionDigits: 2 });
  }
  return escapeHtml(String(v));
}

function renderPortfolioTable() {
  const tbody = document.getElementById('pt-tbody');
  const thead = document.getElementById('pt-thead');
  if (!tbody || !thead) return;
  const rep = nombresRepetidos();
  const ids = new Set(state.assets.map(a => a.id));
  [...ptState.selected].forEach(id => { if (!ids.has(id)) ptState.selected.delete(id); });

  const todos = state.assets.length > 0 && state.assets.every(a => ptState.selected.has(a.id));
  thead.innerHTML = `<tr>
      <th class="pt-th pt-sel"><input type="checkbox" ${todos ? 'checked' : ''} onchange="ptSeleccionarTodos(this.checked)" title="${t('Select all')}"></th>
      ${PT_COLS.map(c => `<th class="pt-th${c.desc ? ' pt-desc' : ''}" style="min-width:${c.w}px" title="${escapeHtml(t(c.req ? 'Required for Climate VaR' : c.desc ? 'Optional, descriptive (not used in the calculation yet)' : 'Optional'))}">${escapeHtml(t(c.label))}${c.req ? '<span class="pt-req">*</span>' : ''}</th>`).join('')}
    </tr>`;

  if (!state.assets.length) {
    tbody.innerHTML = `<tr><td colspan="${PT_COLS.length + 1}" class="pt-empty">${t('No assets yet. Add them on the map, with Manual data or Upload data, or load the example.')}</td></tr>`;
  } else {
    tbody.innerHTML = state.assets.map(a => {
      const sel = ptState.selected.has(a.id);
      const cells = PT_COLS.map(c => {
        const err = errorCelda(a, c, rep);
        return `<td class="pt-td${err ? ' pt-bad' : ''}${c.desc ? ' pt-desc' : ''}" data-id="${a.id}" data-k="${c.k}" ondblclick="ptEditar('${a.id}','${c.k}')"${err ? ` title="${escapeHtml(err)}"` : ''}>${fmtCelda(a, c)}</td>`;
      }).join('');
      return `<tr class="pt-tr${sel ? ' pt-selected' : ''}${ptState.focusId === a.id ? ' pt-focus' : ''}${a.enabled ? '' : ' pt-hidden'}" onclick="ptFoco(event,'${a.id}')">
        <td class="pt-td pt-sel"><input type="checkbox" ${sel ? 'checked' : ''} onclick="event.stopPropagation()" onchange="ptSeleccionar('${a.id}', this.checked)"></td>${cells}</tr>`;
    }).join('');
  }
  renderResumenTabla(rep);
}

function renderResumenTabla(rep = nombresRepetidos()) {
  const n = state.assets.length;
  const listos = state.assets.filter(a => activoListoCvar(a, rep)).length;
  const el = document.getElementById('pt-summary');
  if (el) {
    el.innerHTML = n
      ? `${t('{n} assets', { n })} · <span class="${listos === n ? 'text-emerald-400' : 'text-amber-400'}">${t('{k} ready for Climate VaR', { k: listos })}</span>`
      : t('No assets');
  }
  const del = document.getElementById('pt-del-btn');
  if (del) del.disabled = ptState.selected.size === 0;
  renderEstadoCargas();
}

// --- Selección y foco ---
function ptSeleccionar(id, on) { on ? ptState.selected.add(id) : ptState.selected.delete(id); renderPortfolioTable(); }
function ptSeleccionarTodos(on) { ptState.selected = new Set(on ? state.assets.map(a => a.id) : []); renderPortfolioTable(); }

/** Clic en una fila: los dos mapas van al activo */
function ptFoco(event, id) {
  if (ptState.editing || event.target.closest('input,select,button')) return;
  ptState.focusId = id;
  document.querySelectorAll('#pt-tbody tr').forEach(tr => tr.classList.toggle('pt-focus', tr.querySelector(`[data-id="${id}"]`) != null));
  zoomToLocation(id);
}

// --- Edición de celdas (doble clic, como en R) ---
function ptEditar(id, k) {
  const a = state.assets.find(x => x.id === id);
  const col = PT_COLS.find(c => c.k === k);
  const td = document.querySelector(`#pt-tbody td[data-id="${id}"][data-k="${k}"]`);
  if (!a || !col || !td) return;
  ptState.editing = { id, k };
  const v = valorCelda(a, k);
  let html;
  if (col.type === 'tip') {
    html = `<select class="pt-input">${['', ...CVAR_TIPOLOGIAS.map(x => x.id)].map(o =>
      `<option value="${o}" ${o === v ? 'selected' : ''}>${o ? escapeHtml(tipNombre(o)) : '—'}</option>`).join('')}
      ${v && !CVAR_TIPOLOGIAS.some(x => x.id === v) ? `<option value="${escapeHtml(v)}" selected>${escapeHtml(v)}</option>` : ''}</select>`;
  } else {
    html = `<input class="pt-input" type="text" inputmode="${col.type === 'text' ? 'text' : 'decimal'}" value="${v == null ? '' : escapeHtml(String(v))}">`;
  }
  td.innerHTML = html;
  td.classList.add('pt-editing');
  const input = td.firstElementChild;
  input.focus();
  if (input.select) input.select();
  let hecho = false;
  const terminar = guardar => {
    if (hecho) return;
    hecho = true;
    ptState.editing = null;
    if (guardar) ptGuardarCelda(a, col, input.value);
    renderPortfolioTable();
  };
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); terminar(true); }
    if (e.key === 'Escape') { e.preventDefault(); terminar(false); }
    e.stopPropagation(); // no cerrar el mapa maximizado con Esc
  });
  input.addEventListener('blur', () => terminar(true));
  if (col.type === 'tip') input.addEventListener('change', () => terminar(true));
}

function ptGuardarCelda(a, col, raw) {
  const s = String(raw).trim();
  let v;
  if (col.type === 'tip') v = s ? normalizarTipologia(s) : null;
  else if (col.type === 'text') v = s || null;
  else {
    if (!s) v = null;
    else { const n = Number(s.replace(/\s/g, '').replace(',', '.')); v = Number.isFinite(n) ? n : s; }
  }
  if (col.k === 'name') {
    if (!s) return; // un activo siempre tiene nombre
    a.name = s;
    if (a.marker2D) a.marker2D.setTooltipContent(escapeHtml(s));
    if (a.entity3D) { a.entity3D.name = s; a.entity3D.label.text = s; }
  } else if (col.k === 'lat' || col.k === 'lng') {
    if (typeof v !== 'number' || (col.k === 'lat' ? Math.abs(v) > 90 : Math.abs(v) > 180)) {
      alert(t('Coordinates are out of the valid range.'));
      return;
    }
    a[col.k] = v;
    if (a.marker2D) a.marker2D.setLatLng([a.lat, a.lng]);
    if (a.entity3D) a.entity3D.position = Cesium.Cartesian3.fromDegrees(a.lng, a.lat, 0);
    calcularValoresActivo(a);
  } else {
    a.attrs = a.attrs || attrsVacios();
    a.attrs[col.k] = v;
  }
  actualizarEstiloActivos();
  renderActiveLayers();
  renderPortfolio();
}

// --- Botones de la barra ---
/** Agrega un activo con la tipología elegida en el centro del mapa 2D; el usuario completa la fila */
function ptAgregarActivo() {
  const tip = document.getElementById('pt-new-tip')?.value || '';
  const c = leafletMap ? leafletMap.getCenter() : { lat: 4.6, lng: -74.1 };
  let i = state.assets.length + 1;
  const nombres = new Set(state.assets.map(a => a.name));
  while (nombres.has(`${t('Asset')} ${i}`)) i++;
  const a = agregarPuntoAlSistema(`${t('Asset')} ${i}`, c.lat, c.lng, 'Manual', { attrs: { ...attrsVacios(), tipologia: tip || null } });
  if (a) { ptState.focusId = a.id; renderPortfolioTable(); }
}

function ptBorrarSeleccionados() {
  const ids = [...ptState.selected];
  if (!ids.length) return;
  if (!confirm(t('Delete {n} selected assets?', { n: ids.length }))) return;
  ids.forEach(id => deleteLocation(null, id));
  ptState.selected.clear();
  renderPortfolioTable();
}

/** Ejemplo ILUSTRATIVO de la app de R (DEFAULT_ASSETS): agrega las plantas que falten y completa
 *  los datos vacíos de las que ya están (se reconocen por sus coordenadas) */
function ptCargarEjemplo() {
  let nuevos = 0, completados = 0;
  DEFAULT_ASSETS.forEach(e => {
    const attrs = { ...attrsVacios(), tipologia: 'planta_procesamiento', valor_reposicion: e.valor, ingresos_anuales: e.ingresos };
    const ya = state.assets.find(a => Math.abs(a.lat - e.lat) < 1e-4 && Math.abs(a.lng - e.lng) < 1e-4);
    if (ya) {
      ya.attrs = ya.attrs || attrsVacios();
      let cambio = false;
      PT_ATTRS.forEach(k => { if ((ya.attrs[k] == null || ya.attrs[k] === '') && attrs[k] != null) { ya.attrs[k] = attrs[k]; cambio = true; } });
      if (cambio) completados++;
      return;
    }
    if (agregarPuntoAlSistema(e.name, e.lat, e.lng, 'Example', { silent: true, attrs })) nuevos++;
  });
  finalizarCargaMasiva();
  zoomToAllAssets();
  if (!nuevos && !completados) alert(t('The example assets are already in the portfolio.'));
}

/** Unidad de los valores: la que escribió el usuario o, por defecto, millones de COP en el idioma elegido */
function ptMoneda() {
  return ptState.currency || ({ en: 'COP millions', es: 'millones COP', pt: 'milhões COP' }[currentLang] || 'COP millions');
}

function ptCambiarMoneda(v) {
  const v2 = String(v || '').trim();
  ptState.currency = v2 && !PT_MONEDAS_DEFECTO.includes(v2) ? v2 : null;
  storageSet('ace-currency', ptState.currency || '');
}

// --- Lo que el usuario sube (Upload Data) o crea (Manual Data) se muestra en esos mismos paneles ---
const PT_CANALES = [['inundacion', 'Flood'], ['calor', 'Heat'], ['sequia', 'Drought and water'], ['', 'No channel (split by the model)']];

function renderEstadoCargas() {
  const chip = (icono, texto, titulo, quitar, alerta = false) => `<span class="pt-chip up-chip" title="${escapeHtml(titulo)}">
      <i class="fa-solid ${icono} text-[9px]"></i><span class="truncate">${texto}</span>${alerta ? ' <i class="fa-solid fa-triangle-exclamation text-amber-400 text-[9px]"></i>' : ''}
      <button type="button" onclick="${quitar}" title="${t('Remove')}" class="pt-chip-x"><i class="fa-solid fa-xmark text-[9px]"></i></button></span>`;
  // Activos subidos
  const ua = document.getElementById('up-assets-status');
  if (ua) {
    const f = ptState.assetsFile;
    const n = f ? state.assets.filter(a => a.source === f.name).length : 0;
    if (f && !n) ptState.assetsFile = null;
    ua.innerHTML = f && n
      ? chip('fa-file-csv', `${escapeHtml(f.name)} · ${t('{n} assets', { n })}`, f.name, 'ptQuitarArchivoActivos()')
      : `<span class="text-slate-500">${t('No assets file loaded')}</span>`;
  }
  // Historial subido
  const h = document.getElementById('pt-history-status');
  if (h) {
    const f = ptState.historyFile;
    h.innerHTML = f
      ? chip('fa-clock-rotate-left', `${escapeHtml(f.name)} · ${t('{n} rows', { n: f.rows })}`,
          f.unknownAssets.length ? t('Assets in the history that are not in the portfolio: {a}', { a: f.unknownAssets.join(', ') }) : f.name,
          'ptQuitarHistorial()', f.unknownAssets.length > 0)
      : `<span class="text-slate-500">${t('No loss history (optional)')}</span>`;
  }
  // Pérdidas agregadas a mano
  const ml = document.getElementById('manual-h-list');
  if (ml) {
    const canal = c => t((PT_CANALES.find(x => x[0] === c) || PT_CANALES[3])[1]);
    ml.innerHTML = ptState.historyManual.length
      ? `<table class="man-tab"><thead><tr><th>${t('Year')}</th><th>${t('Channel')}</th><th>${t('Asset')}</th><th class="text-right">${t('Loss')}</th><th></th></tr></thead><tbody>
          ${ptState.historyManual.map((r, i) => `<tr><td>${r.anio}</td><td>${escapeHtml(canal(r.canal))}</td><td>${escapeHtml(r.activo || t('Company'))}</td>
            <td class="text-right font-mono">${cvNum(r.perdida, 0)}</td>
            <td><button type="button" onclick="ptQuitarPerdidaManual(${i})" title="${t('Remove')}" class="pt-chip-x"><i class="fa-solid fa-xmark text-[9px]"></i></button></td></tr>`).join('')}
        </tbody></table>`
      : '';
  }
  // Opciones del formulario de pérdidas (los activos cambian)
  const sc = document.getElementById('manual-h-canal');
  if (sc) { const v = sc.value; sc.innerHTML = PT_CANALES.map(([k, l]) => `<option value="${k}">${escapeHtml(t(l))}</option>`).join(''); sc.value = v || 'inundacion'; }
  const sa = document.getElementById('manual-h-activo');
  if (sa) {
    const v = sa.value;
    const nombres = [...new Set(state.assets.map(a => String(a.name).trim()))];
    sa.innerHTML = `<option value="">${escapeHtml(t('Company (all assets)'))}</option>` + nombres.map(n => `<option>${escapeHtml(n)}</option>`).join('');
    sa.value = nombres.includes(v) ? v : '';
  }
}

function ptQuitarArchivoActivos() {
  const f = ptState.assetsFile;
  if (!f) return;
  state.assets.filter(a => a.source === f.name).map(a => a.id).forEach(id => deleteLocation(null, id));
  ptState.assetsFile = null;
  renderPortfolioTable();
}

function ptAgregarPerdidaManual() {
  const v = id => document.getElementById(id)?.value ?? '';
  const anio = parseInt(v('manual-h-anio'), 10), perdida = Number(v('manual-h-perdida'));
  if (!Number.isInteger(anio) || anio < 1900 || anio > 2100) { alert(t('Enter a valid year.')); return; }
  if (!Number.isFinite(perdida) || perdida < 0) { alert(t('Enter a valid loss (0 or more).')); return; }
  ptState.historyManual.push({ anio, canal: v('manual-h-canal'), activo: v('manual-h-activo'), perdida });
  ['manual-h-anio', 'manual-h-perdida'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  renderEstadoCargas();
}

function ptQuitarPerdidaManual(i) { ptState.historyManual.splice(i, 1); renderEstadoCargas(); }

/** Historial completo para el cálculo: el archivo subido más las pérdidas agregadas a mano (columnas de la plantilla) */
function ptHistorial() {
  const f = ptState.historyFile, m = ptState.historyManual;
  if (!f && !m.length) return null;
  const q = x => `"${String(x ?? '').replace(/"/g, '""')}"`;
  const filas = [];
  if (f) {
    const lines = f.text.replace(/\r/g, '').split('\n').filter(l => l.trim());
    const sep = lines[0].includes(';') ? ';' : ',';
    const hdr = splitCSVLine(lines[0], sep).map(h => h.toLowerCase().replace(/"/g, '').trim());
    const ix = k => hdr.indexOf(k);
    lines.slice(1).forEach(l => {
      const c = splitCSVLine(l, sep).map(x => x.replace(/^"|"$/g, '').trim());
      filas.push([c[ix('anio')], q(c[ix('canal')]), q(ix('activo') >= 0 ? c[ix('activo')] : ''), c[ix('perdida')]].join(','));
    });
  }
  m.forEach(r => filas.push([r.anio, q(r.canal), q(r.activo), r.perdida].join(',')));
  const nombre = [f?.name, m.length ? t('{n} manual losses', { n: m.length }) : null].filter(Boolean).join(' + ');
  return { name: nombre, rows: filas.length, text: ['"anio","canal","activo","perdida"', ...filas].join('\n') };
}

// --- Historial de pérdidas (opcional) ---
function ptCargarHistorial(event) {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const text = String(e.target.result).replace(/^﻿/, '');
    const lines = text.replace(/\r/g, '').split('\n').filter(l => l.trim());
    const sep = lines[0]?.includes(';') ? ';' : ',';
    const headers = lines.length ? splitCSVLine(lines[0], sep).map(h => h.toLowerCase().replace(/"/g, '').trim()) : [];
    const faltan = ['anio', 'canal', 'perdida'].filter(c => !headers.includes(c));
    if (faltan.length) { alert(t('The loss history needs the columns anio, canal, activo and perdida (see the template). Missing: {c}', { c: faltan.join(', ') })); return; }
    const iAct = headers.indexOf('activo');
    const nombres = new Set(state.assets.map(a => String(a.name).trim()));
    const desconocidos = new Set();
    if (iAct >= 0) lines.slice(1).forEach(l => { const v = (splitCSVLine(l, sep)[iAct] || '').replace(/"/g, '').trim(); if (v && !nombres.has(v)) desconocidos.add(v); });
    ptState.historyFile = { name: file.name, text, rows: lines.length - 1, unknownAssets: [...desconocidos] };
    renderEstadoCargas();
  };
  reader.readAsText(file);
}

function ptQuitarHistorial() { ptState.historyFile = null; renderEstadoCargas(); }

function ptPoblarTipologias() {
  const opciones = (vacio) => `${vacio ? `<option value="">${t('Typology (optional)')}</option>` : ''}${CVAR_TIPOLOGIAS.map(x => `<option value="${x.id}">${escapeHtml(tipNombre(x.id))}</option>`).join('')}`;
  ['pt-new-tip', 'manual-tip'].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const v = sel.value;
    sel.innerHTML = opciones(id === 'manual-tip');
    if (v) sel.value = v;
  });
  const cur = document.getElementById('pt-currency');
  if (cur && document.activeElement !== cur) cur.value = ptMoneda();
}

// -------------------------------------------------------------------------
// Portafolio en el formato de la plantilla de R (lo que se envía al Climate VaR)
// -------------------------------------------------------------------------
function portfolioCsv(assets = state.assets.filter(a => a.enabled)) {
  const q = v => {
    if (v == null || v === '') return '';
    if (typeof v === 'number') return String(v);
    return `"${String(v).replace(/"/g, '""')}"`;
  };
  const head = PT_COLS.map(c => `"${c.csv}"`).join(',');
  const rows = assets.map(a => PT_COLS.map(c => q(valorCelda(a, c.k))).join(','));
  return [head, ...rows].join('\n') + '\n';
}

// -------------------------------------------------------------------------
// Card plegable y alto ajustable (divisor horizontal)
// -------------------------------------------------------------------------
const TABLE_H_KEY = 'ace-table-h-frac'; // se guarda como fracción del alto, para que se adapte a cada pantalla
const TABLE_H_DEFAULT = 0.38;              // 38 % del área de trabajo
const TABLE_H_MIN = 120, TOP_MIN = 460;    // px: la tabla y lo de arriba (los mapas necesitan espacio)

function altoArea() {
  const layout = document.getElementById('app-layout');
  return (layout && layout.getBoundingClientRect().height) || window.innerHeight * 0.8;
}

function aplicarAltoTabla(px, guardar = false) {
  const layout = document.getElementById('app-layout');
  if (!layout) return;
  const H = altoArea();
  px = Math.min(Math.max(px, TABLE_H_MIN), Math.max(TABLE_H_MIN, H - TOP_MIN));
  layout.style.setProperty('--table-h', `${Math.round(px)}px`);
  layout.dataset.tableFrac = (px / H).toFixed(4);
  if (guardar) storageSet(TABLE_H_KEY, layout.dataset.tableFrac);
}
// Los paneles de arriba (Climate Data Panel y Creation of Portfolio) nunca deben necesitar scroll:
// si su contenido no cabe, la tabla cede justo el alto que falta (sin guardarlo como preferencia).
function ajustarSinScroll() {
  const layout = document.getElementById('app-layout');
  if (!layout || layout.classList.contains('table-collapsed') || layout.classList.contains('is-resizing-v')) return;
  const cuerpos = ['navigation-panel-body', 'creation-panel-body'].map(id => document.getElementById(id)).filter(e => e && e.offsetParent);
  const falta = Math.max(0, ...cuerpos.map(e => e.scrollHeight - e.clientHeight));
  if (falta > 0) aplicarAltoTabla(altoTablaActual() - falta - 2);
}
let ajusteSinScroll = 0;
const pedirAjusteSinScroll = () => { cancelAnimationFrame(ajusteSinScroll); ajusteSinScroll = requestAnimationFrame(ajustarSinScroll); };

const altoTablaActual = () => parseFloat(getComputedStyle(document.getElementById('app-layout')).getPropertyValue('--table-h'));

function togglePortfolioTable() {
  const layout = document.getElementById('app-layout');
  const card = document.getElementById('portfolio-table-card');
  if (!layout || !card) return;
  const plegar = !card.classList.contains('card-collapsed');
  card.classList.toggle('card-collapsed', plegar);
  layout.classList.toggle('table-collapsed', plegar);
  storageSet('ace-table-collapsed', plegar ? '1' : '0');
  const btn = document.getElementById('pt-toggle-btn');
  if (btn) {
    btn.title = t(plegar ? 'Expand' : 'Collapse');
    btn.innerHTML = `<i class="fa-solid ${plegar ? 'fa-angles-up' : 'fa-angles-down'} text-[11px]"></i>`;
  }
  refrescarTamanoMapas();
  setTimeout(refrescarTamanoMapas, 300);
}

function initTablaPortafolio() {
  const layout = document.getElementById('app-layout');
  const splitter = document.getElementById('table-splitter');
  if (!layout || !splitter) return;
  const frac = () => { const f = parseFloat(storageGet(TABLE_H_KEY)); return Number.isFinite(f) && f > 0 && f < 1 ? f : TABLE_H_DEFAULT; };
  aplicarAltoTabla(altoArea() * frac());
  if (storageGet('ace-table-collapsed') === '1') togglePortfolioTable();

  let frame = 0;
  const mover = e => {
    const r = layout.getBoundingClientRect();
    aplicarAltoTabla(r.bottom - e.clientY);
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; if (cesiumViewer) cesiumViewer.resize(); if (leafletMap) leafletMap.invalidateSize(); });
  };
  splitter.addEventListener('pointerdown', e => {
    e.preventDefault();
    splitter.setPointerCapture(e.pointerId);
    layout.classList.add('is-resizing-v');
    ocultarHoverChip();
    splitter.addEventListener('pointermove', mover);
  });
  const soltar = () => {
    if (!layout.classList.contains('is-resizing-v')) return;
    layout.classList.remove('is-resizing-v');
    splitter.removeEventListener('pointermove', mover);
    aplicarAltoTabla(altoTablaActual(), true);
    pedirAjusteSinScroll();
    refrescarTamanoMapas();
  };
  splitter.addEventListener('pointerup', soltar);
  splitter.addEventListener('pointercancel', soltar);
  splitter.addEventListener('dblclick', () => { aplicarAltoTabla(altoArea() * TABLE_H_DEFAULT, true); pedirAjusteSinScroll(); refrescarTamanoMapas(); });
  splitter.addEventListener('keydown', e => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    aplicarAltoTabla(altoTablaActual() + (e.key === 'ArrowUp' ? 24 : -24), true);
    pedirAjusteSinScroll();
    refrescarTamanoMapas();
  });
  // Al cambiar el tamaño de la ventana se conserva la proporción (y los mínimos)
  window.addEventListener('resize', () => { aplicarAltoTabla(altoArea() * (parseFloat(layout.dataset.tableFrac) || frac())); pedirAjusteSinScroll(); });

  // Vigila los paneles de arriba: al cambiar su contenido (GMS, pérdidas, mensajes, idioma) se reajusta el alto
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(pedirAjusteSinScroll);
    ['navigation-panel-body', 'creation-panel-body'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { ro.observe(el); [...el.querySelectorAll(':scope > *, :scope > * > *')].forEach(c => ro.observe(c)); }
    });
  }
  setTimeout(pedirAjusteSinScroll, 300);

  ptPoblarTipologias();
  renderPortfolioTable();
}
document.addEventListener('DOMContentLoaded', initTablaPortafolio);
