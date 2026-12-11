// =========================================================================
// ACE · PESTAÑA 3: RESULTADOS
// Réplica de la pestaña "Resultados" de la app de R de Juan Sebastián (mismo orden, mismos textos,
// mismas tablas, gráficas y descargas). Los números salen tal cual del motor (validado contra R).
// =========================================================================

// --- Datos del motor -----------------------------------------------------
/** Tabla del motor ({columns, data}) → lista de objetos */
function rsFilas(tab) {
  if (!tab || !tab.columns) return [];
  return tab.data.map(f => Object.fromEntries(tab.columns.map((c, i) => [c, f[i]])));
}

/** Etiqueta de un estado climático (etq() de R) */
function rsEstado(id, r = cvState.result?.results) {
  const e = rsFilas(r?.estados).find(x => x.estado === id);
  if (!e) return id;
  return e.tipo === 'wl' ? `+${Number(e.wl).toFixed(1)} °C` : `${escNombre(e.escenario)} ${e.anio}`;
}

/** Amenazas del modelo (AMENAZAS de R): id → nombre del motor y traducción */
const RS_AMENAZAS = { inundacion: 'Inundación', calor: 'Calor (productividad laboral)', sequia: 'Sequía y agua' };
const RS_AMENAZA_EN = { 'Inundación': 'Flood', 'Calor (productividad laboral)': 'Heat (labour productivity)', 'Sequía y agua': 'Drought and water' };
const rsAmenaza = nombre => t(RS_AMENAZA_EN[nombre] || nombre);

/** Colores de la app de R */
const RS_PALETA = ['#2A9D8F', '#D1495B', '#E9A03B', '#3D7EA6', '#7B6D8D', '#6A994E', '#BC6C25', '#264653'];
const RS_PAL_AMENAZA = { 'Inundación': '#3D7EA6', 'Calor (productividad laboral)': '#E9A03B', 'Sequía y agua': '#7B6D8D' };
const RS_TEMA_CAJA = { primary: '#0d6efd', danger: '#dc3545', warning: '#ffc107', success: '#198754' };

/** Paleta por defecto de ggplot (hue_pal): hcl(h, c = 100, l = 65) con h de 15 a 375 */
function rsHuePal(n) {
  const hcl = (h, c, l) => {
    const hr = h * Math.PI / 180, U = c * Math.cos(hr), V = c * Math.sin(hr);
    const Y = l > 8 ? Math.pow((l + 16) / 116, 3) : l / 903.2963;
    const un = 0.1978398, vn = 0.4683363;
    const u = U / (13 * l) + un, v = V / (13 * l) + vn;
    const X = 9 * Y * u / (4 * v), Z = (12 - 3 * u - 20 * v) * Y / (4 * v);
    const lin = [3.240479 * X - 1.537150 * Y - 0.498535 * Z, -0.969256 * X + 1.875992 * Y + 0.041556 * Z, 0.055648 * X - 0.204043 * Y + 1.057311 * Z];
    return '#' + lin.map(x => {
      const g = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
      return Math.round(Math.min(Math.max(g, 0), 1) * 255).toString(16).padStart(2, '0');
    }).join('').toUpperCase();
  };
  const hs = Array.from({ length: n + 1 }, (_, i) => 15 + 360 * i / n).slice(0, n);
  return hs.map(h => hcl(h % 360, 100, 65));
}

// --- Formato (fmt() de R) ------------------------------------------------
const rsFmt = (x, d = 0) => cvNum(Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : x, d);
/** formatRound() de DT: siempre con d decimales */
const rsFmtFijo = (x, d) => (x == null || !Number.isFinite(+x)) ? '' :
  (Math.abs(+x) < 0.5 * Math.pow(10, -d) ? 0 : +x).toLocaleString(currentLang === 'en' ? 'en-US' : currentLang === 'pt' ? 'pt-BR' : 'es-CO', { minimumFractionDigits: d, maximumFractionDigits: d });
const rsMoneda = () => escapeHtml(cvState.result?.meta?.currency || ptMoneda());

// --- Descargas: los mismos CSV que descarga la app de R (vienen en el ZIP del servidor) ---
let rsZipCache = null;
async function rsArchivosZip() {
  const b64 = cvState.result?.zipB64;
  if (!b64) return new Map();
  if (rsZipCache?.b64 === b64) return rsZipCache.files;
  const bin = atob(b64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const dv = new DataView(u8.buffer);
  let eocd = u8.length - 22;
  while (eocd >= 0 && dv.getUint32(eocd, true) !== 0x06054b50) eocd--;
  const n = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const files = new Map();
  for (let i = 0; i < n; i++) {
    const metodo = dv.getUint16(p + 10, true), tam = dv.getUint32(p + 20, true);
    const ln = dv.getUint16(p + 28, true), le = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true);
    const off = dv.getUint32(p + 42, true);
    const nombre = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + ln));
    const ini = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
    const datos = u8.subarray(ini, ini + tam);
    files.set(nombre, metodo === 0 ? datos : new Uint8Array(await new Response(
      new Blob([datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()));
    p += 46 + ln + le + lc;
  }
  rsZipCache = { b64, files };
  return files;
}

async function rsDescargar(nombre) {
  const f = (await rsArchivosZip()).get(nombre);
  if (!f) return;
  const url = URL.createObjectURL(new Blob([f], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const rsBotonCsv = (nombre, etiqueta) =>
  `<button type="button" class="pt-btn" onclick="rsDescargar('${nombre}')"><i class="fa-solid fa-download text-[10px]"></i><span>${t(etiqueta)}</span></button>`;

// --- Tablas (datatable() de R: mismas columnas y redondeos) --------------
function rsTablaR(filas, columnas, redondeo = {}) {
  if (!filas.length) return `<p class="cv-help">${t('No data')}</p>`;
  const r = cvState.result?.results;
  const celda = (v, c) => {
    if (v == null) return '';
    if (typeof v === 'number') return c in redondeo ? rsFmtFijo(v, redondeo[c]) : String(v);
    return escapeHtml(String(lbValor(c, v, r)));   // nombres internos del motor → idioma elegido
  };
  const num = c => typeof filas[0][c] === 'number' || c in redondeo;
  return `<div class="rs-tw"><table class="rs-table"><thead><tr>${columnas.map(c => `<th class="${num(c) ? 'text-right' : ''}">${escapeHtml(lbCol(c))}</th>`).join('')}</tr></thead>
    <tbody>${filas.map(f => `<tr>${columnas.map(c => `<td class="${num(c) ? 'text-right font-mono' : ''}">${celda(f[c], c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// --- Gráficas (mismas que ggplot en la app de R) ---------------------------
function rsEje(min, max, n = 5) {
  if (!(max > min)) max = min + 1;
  const paso0 = (max - min) / n, mag = Math.pow(10, Math.floor(Math.log10(paso0)));
  const paso = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= paso0);
  const ticks = [];
  const fin = Math.ceil(max / paso - 1e-9) * paso;
  for (let v = Math.floor(min / paso + 1e-9) * paso; v <= fin + paso * 1e-9; v += paso) ticks.push(+v.toFixed(10));
  return ticks;
}
function rsLeyenda(items, x, y, titulo) {
  let s = titulo ? `<text x="${x}" y="${y}" class="rs-ax-t" font-weight="600">${escapeHtml(titulo)}</text>` : '';
  items.forEach((it, i) => {
    const yy = y + (titulo ? 18 : 4) + i * 18;
    s += it.linea
      ? `<line x1="${x}" x2="${x + 16}" y1="${yy}" y2="${yy}" stroke="${it.color}" stroke-width="3"/>`
      : `<rect x="${x}" y="${yy - 6}" width="14" height="12" fill="${it.color}"/>`;
    s += `<text x="${x + 22}" y="${yy + 4}" class="rs-ax">${escapeHtml(it.nombre)}</text>`;
  });
  return s;
}
const rsAnchoLeyenda = (items, titulo) => Math.min(220, 30 + Math.max(...items.map(i => i.nombre.length), (titulo || '').length) * 6.2);

/** Líneas: series [{nombre, color, puntos:[[x,y]]}] */
function rsGraficaLineas({ ancho: RS_W = 640, series, alto = 320, xLog = false, xFmt, yFmt = v => rsFmt(v), xLab = '', yLab = '', vline = null, nota = '', tituloLeyenda = '' }) {
  const ley = series.map(s => ({ nombre: s.nombre, color: s.color, linea: true }));
  const wl = rsAnchoLeyenda(ley, tituloLeyenda);
  const m = { l: 74, r: wl + 14, t: 12, b: nota ? 58 : 44 }, W = RS_W - m.l - m.r, H = alto - m.t - m.b;
  const xs = series.flatMap(s => s.puntos.map(p => p[0])).filter(v => !xLog || v > 0);
  const ys = series.flatMap(s => s.puntos.map(p => p[1]));
  const tx = v => xLog ? Math.log10(v) : v;
  let x0 = Math.min(...xs.map(tx)), x1 = Math.max(...xs.map(tx));
  const yTicks = rsEje(Math.min(0, ...ys), Math.max(...ys));
  const y0 = yTicks[0], y1 = yTicks[yTicks.length - 1];
  const sx = v => m.l + (tx(v) - x0) / ((x1 - x0) || 1) * W, sy = v => m.t + H - (v - y0) / ((y1 - y0) || 1) * H;
  const xTicks = xLog ? Array.from({ length: Math.floor(x1) - Math.ceil(x0) + 1 }, (_, i) => Math.pow(10, Math.ceil(x0) + i)) : rsEje(x0, x1, 6);
  let s = `<svg width="${RS_W}" height="${alto}" viewBox="0 0 ${RS_W} ${alto}" class="rs-svg" role="img">`;
  yTicks.forEach(v => { s += `<line x1="${m.l}" x2="${m.l + W}" y1="${sy(v)}" y2="${sy(v)}" class="rs-grid"/><text x="${m.l - 6}" y="${sy(v) + 4}" text-anchor="end" class="rs-ax">${yFmt(v)}</text>`; });
  xTicks.forEach(v => { s += `<line x1="${sx(v)}" x2="${sx(v)}" y1="${m.t}" y2="${m.t + H}" class="rs-grid"/><text x="${sx(v)}" y="${m.t + H + 16}" text-anchor="middle" class="rs-ax">${(xFmt || (z => rsFmt(z)))(v)}</text>`; });
  if (vline != null) s += `<line x1="${sx(vline)}" x2="${sx(vline)}" y1="${m.t}" y2="${m.t + H}" stroke="#666" stroke-dasharray="5 4" stroke-width="1.2"/>`;
  series.forEach(se => {
    const pts = se.puntos.filter(p => !xLog || p[0] > 0).sort((a, b) => a[0] - b[0]);
    s += `<polyline fill="none" stroke="${se.color}" stroke-width="2.4" points="${pts.map(p => `${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(' ')}"/>`;
  });
  s += `<text x="${m.l + W / 2}" y="${m.t + H + 34}" text-anchor="middle" class="rs-ax-t">${escapeHtml(xLab)}</text>`;
  s += `<text transform="translate(14 ${m.t + H / 2}) rotate(-90)" text-anchor="middle" class="rs-ax-t">${escapeHtml(yLab)}</text>`;
  if (nota) s += `<text x="${RS_W - 6}" y="${alto - 6}" text-anchor="end" class="rs-ax rs-nota">${escapeHtml(nota)}</text>`;
  s += rsLeyenda(ley, m.l + W + 14, m.t + H / 2 - ley.length * 9 - 8, tituloLeyenda);
  return s + '</svg>';
}

/** Barras apiladas verticales: categorías × pilas [{nombre, color, valores[]}] */
function rsGraficaApiladas({ ancho: RS_W = 640, categorias, pilas, alto = 320, yLab = '', rotar = false }) {
  const ley = pilas.map(p => ({ nombre: p.nombre, color: p.color }));
  const wl = rsAnchoLeyenda(ley);
  const m = { l: 74, r: wl + 14, t: 12, b: rotar ? 96 : 40 }, W = RS_W - m.l - m.r, H = alto - m.t - m.b;
  const tot = categorias.map((_, i) => pilas.reduce((a, p) => a + Math.max(p.valores[i] || 0, 0), 0));
  const yTicks = rsEje(0, Math.max(...tot, 0));
  const y1 = yTicks[yTicks.length - 1];
  const sy = v => m.t + H - v / (y1 || 1) * H;
  const bw = W / categorias.length, anchoBarra = bw * 0.6;
  let s = `<svg width="${RS_W}" height="${alto}" viewBox="0 0 ${RS_W} ${alto}" class="rs-svg" role="img">`;
  yTicks.forEach(v => { s += `<line x1="${m.l}" x2="${m.l + W}" y1="${sy(v)}" y2="${sy(v)}" class="rs-grid"/><text x="${m.l - 6}" y="${sy(v) + 4}" text-anchor="end" class="rs-ax">${rsFmt(v)}</text>`; });
  categorias.forEach((c, i) => {
    const cx = m.l + bw * i + bw / 2;
    let acum = 0;
    pilas.slice().reverse().forEach(p => {
      const v = Math.max(p.valores[i] || 0, 0);
      if (v > 0) s += `<rect x="${cx - anchoBarra / 2}" y="${sy(acum + v)}" width="${anchoBarra}" height="${sy(acum) - sy(acum + v)}" fill="${p.color}"><title>${escapeHtml(p.nombre)}: ${rsFmt(v)}</title></rect>`;
      acum += v;
    });
    s += rotar
      ? `<text transform="translate(${cx + 4} ${m.t + H + 12}) rotate(-25)" text-anchor="end" class="rs-ax">${escapeHtml(c)}</text>`
      : `<text x="${cx}" y="${m.t + H + 16}" text-anchor="middle" class="rs-ax">${escapeHtml(c)}</text>`;
  });
  s += `<text transform="translate(14 ${m.t + H / 2}) rotate(-90)" text-anchor="middle" class="rs-ax-t">${escapeHtml(yLab)}</text>`;
  s += rsLeyenda(ley, m.l + W + 14, m.t + H / 2 - ley.length * 9);
  return s + '</svg>';
}

/** Barras horizontales agrupadas (coord_flip + position_dodge): categorías × grupos [{nombre, color, valores[]}] */
function rsGraficaHorizontal({ ancho: RS_W = 640, categorias, grupos, alto = 340, xLab = '', tituloLeyenda = '' }) {
  const ley = grupos.map(g => ({ nombre: g.nombre, color: g.color }));
  const wl = rsAnchoLeyenda(ley, tituloLeyenda);
  const lc = Math.min(150, 12 + Math.max(...categorias.map(c => c.length)) * 6.2);
  const m = { l: lc, r: wl + 14, t: 8, b: 44 }, W = RS_W - m.l - m.r, H = alto - m.t - m.b;
  const xs = grupos.flatMap(g => g.valores);
  const xTicks = rsEje(Math.min(0, ...xs), Math.max(...xs, 0));
  const x0 = xTicks[0], x1 = xTicks[xTicks.length - 1];
  const sx = v => m.l + (v - x0) / ((x1 - x0) || 1) * W;
  const bh = H / categorias.length, grupo = bh * 0.7, grosor = Math.min(grupo, bh * 0.6);
  let s = `<svg width="${RS_W}" height="${alto}" viewBox="0 0 ${RS_W} ${alto}" class="rs-svg" role="img">`;
  xTicks.forEach(v => { s += `<line x1="${sx(v)}" x2="${sx(v)}" y1="${m.t}" y2="${m.t + H}" class="rs-grid"/><text x="${sx(v)}" y="${m.t + H + 16}" text-anchor="middle" class="rs-ax">${rsFmt(v)}</text>`; });
  categorias.forEach((c, i) => {
    // coord_flip: la primera categoría queda abajo
    const cy = m.t + H - bh * i - bh / 2, n = grupos.length;
    grupos.forEach((g, j) => {
      const v = g.valores[i] || 0, h = grosor / n;
      const y = cy + grupo / 2 - (j + 1) * (grupo / n) + (grupo / n - h) / 2;
      s += `<rect x="${Math.min(sx(0), sx(v))}" y="${y}" width="${Math.abs(sx(v) - sx(0))}" height="${h}" fill="${g.color}"><title>${escapeHtml(g.nombre)}: ${rsFmt(v)}</title></rect>`;
    });
    s += `<text x="${m.l - 6}" y="${cy + 4}" text-anchor="end" class="rs-ax">${escapeHtml(c)}</text>`;
  });
  s += `<text x="${m.l + W / 2}" y="${m.t + H + 34}" text-anchor="middle" class="rs-ax-t">${escapeHtml(xLab)}</text>`;
  s += rsLeyenda(ley, m.l + W + 14, m.t + H / 2 - ley.length * 9 - 8, tituloLeyenda);
  return s + '</svg>';
}

// Las gráficas se dibujan al ancho real de su tarjeta (y se redibujan si cambia), como plotOutput de Shiny
const rsGraficas = new Map();
let rsGraficaN = 0;
function rsGrafica(fn) {
  const id = `rsg${++rsGraficaN}`;
  rsGraficas.set(id, fn);
  return `<div class="rs-chart" data-chart="${id}"></div>`;
}
function rsPintarGraficas() {
  document.querySelectorAll('#rs-body .rs-chart').forEach(div => {
    const fn = rsGraficas.get(div.dataset.chart), w = Math.floor(div.clientWidth);
    if (!fn || !w || div.dataset.w === String(w)) return;
    div.dataset.w = String(w);
    div.innerHTML = fn(w);
  });
}
let rsObs = null;

const rsCard = (titulo, cuerpo) => `<section class="rs-card"><div class="rs-card-h"><span>${titulo}</span></div>${cuerpo}</section>`;
const rsAlerta = (tipo, html) => `<div class="rs-alert rs-alert-${tipo}">${html}</div>`;

/** value_box() de bslib */
function rsCaja(tema, titulo, valor, cuerpo) {
  return `<div class="rs-vbox rs-vbox-${tema}"><div class="rs-vbox-t">${titulo}</div><div class="rs-vbox-v">${valor}</div>${cuerpo}</div>`;
}
const rsColumnas = n => `rs-cols ${n <= 2 ? 'rs-cols-2' : 'rs-cols-3'}`;

// =========================================================================
// Pestaña Resultados (mismo orden que la app de R)
// =========================================================================
function renderResultados() {
  const body = document.getElementById('rs-body');
  if (!body) return;
  const res = cvState.result;
  // output$vacio
  if (!res) {
    body.innerHTML = rsAlerta('info', t('Review your portfolio in the Portfolio tab, choose the scenarios and press <b>Calculate Climate VaR</b>.'));
    return;
  }
  const r = res.results;
  rsGraficas.clear();
  body.innerHTML = [rsAvisoParams(r), rsAvisoCal(r), rsAvisoHist(r), rsClimateVaR(r),
    `<h4 class="rs-h4">${t('Loss in one year, by climate')}</h4>`, rsLectura(r), rsCajas(r),
    `<div class="rs-cols rs-cols-2">
       ${rsCard(t('How large can the loss be in one year?'), rsCurva(r))}
       ${rsCard(t('Which hazard does the expected loss come from?'), rsAmenazaEstado(r))}
     </div>`,
    rsCard(t('Which assets weigh the most in the extreme years?'), rsActivos(r)),
    rsCalibracion(r),
    rsCard(t('Detail by asset'), `<div class="rs-dl">${rsBotonCsv('cvar_por_activo.csv', 'By asset (CSV)')}${rsBotonCsv('cvar_portafolio.csv', 'Portfolio (CSV)')}${rsBotonCsv('cvar_hoja_de_supuestos.csv', 'Assumptions sheet (CSV)')}</div>
      ${rsTablaR(rsFilas(r.por_activo).map(f => ({ ...f, estado: rsEstado(f.estado) })),
        ['activo', 'tipologia', 'valor_reposicion', 'ingresos_anuales', 'estado', 'EAL', 'Cola_aporte', 'Cola_aporte_pct_portafolio', 'EAL_pct_valor', 'EAL_inundacion', 'EAL_calor', 'EAL_sequia'],
        { EAL: 2, EAL_inundacion: 2, EAL_calor: 2, EAL_sequia: 2, Cola_aporte: 2, Cola_aporte_pct_portafolio: 2, EAL_pct_valor: 2 })}`)
  ].join('');
  rsPintarGraficas();
  if (!rsObs && window.ResizeObserver) {
    let frame = 0;
    rsObs = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(rsPintarGraficas); });
    rsObs.observe(body);
  }
}

// output$aviso_params
function rsAvisoParams(r) {
  const sup = rsFilas(r.supuestos);
  const ver = sup.find(f => f.parametro === 'version_parametros')?.valor || '';
  const fuente = sup.find(f => f.parametro === 'fuente_tipologias')?.valor || '';
  if (!/ilustrativos/.test(ver) && !/ilustrativos/.test(fuente)) return '';
  return rsAlerta('warning', t('The parameters by typology are illustrative ({v}). Do not use these results as an official figure until they are calibrated.', { v: escapeHtml(lbVersion(ver)) }));
}

// output$aviso_cal
function rsAvisoCal(r) {
  const cal = rsFilas(r.calibracion);
  if (!cal.length) return rsAlerta('light', t('No history: the figures come only from the illustrative curves by typology, so they serve to see exposure and prioritise, not as expected loss. Upload the company’s loss history so that the past becomes the baseline.'));
  return rsAlerta('success', t('Calibrated with the company’s history ({n} years; baseline {b}). See below how much each channel moved.', { n: cal[0].anos_historia, b: escapeHtml(rsEstado(cal[0].estado_base, r)) }));
}

// output$aviso_hist
function rsAvisoHist(r) {
  let s = (r.avisos_historial || []).map(x => rsAlerta('warning', escapeHtml(lbMotor(x)))).join('');
  if ((r.canales_excluidos || []).length) {
    const eb = rsFilas(r.calibracion)[0]?.estado_base;
    const a = rsFilas(r.por_amenaza).filter(f => f.estado === eb && !f.incluido_en_total);
    s += rsAlerta('warning', t('<b>Left out of the total because there is no history:</b> {a}. With the illustrative curves, their expected loss at the baseline would be {v} {m} per year. It is shown only as exposure and is not added to the Climate VaR.',
      { a: escapeHtml(a.map(f => rsAmenaza(f.amenaza)).join(', ')), v: rsFmt(a.reduce((x, f) => x + (f.EAL_sin_calibrar || 0), 0)), m: rsMoneda() }));
  }
  return s;
}

// output$ui_cvar
function rsClimateVaR(r) {
  const cv = r.climate_var;
  if (!cv) return rsAlerta('warning', t('To see the Climate VaR choose at least one NGFS scenario with reference years and a horizon after the base year. Below you see the loss in one year by climate.'));
  const pf = rsFilas(cv.portafolio), mon = rsMoneda();
  const cvAm = rsFilas(cv.por_amenaza);
  const signo = x => `${x >= 0 ? '+' : '-'}${rsFmt(Math.abs(x))}`;
  const temas = ['primary', 'danger', 'warning', 'success'];
  const cajas = pf.map((f, i) => {
    // Descomposición: pérdida de hoy mantenida (línea base plana, descontada) + aporte del clima (el resto)
    const H = f.anio_horizonte - f.anio_base;
    let fd = 0;
    for (let k = 1; k <= H; k++) fd += Math.pow(1 + f.tasa_descuento, -k);
    const basePv = cv.base_eal * fd, tot = f.ClimateVaR, aporte = tot - basePv, V = f.valor_total;
    const am = cvAm.filter(a => a.escenario === f.escenario && a.ClimateVaR > 0);
    const ids = am.map(a => Object.keys(RS_AMENAZAS).find(k => RS_AMENAZAS[k] === a.amenaza));
    const apH = am.map((a, j) => a.ClimateVaR - (cv.base_eal_canal?.[ids[j]] || 0) * fd);
    const pb = Math.max(Math.min(basePv / tot * 100, 100), 0);
    const detalle = am.map((a, j) => `${rsAmenaza(a.amenaza).toLowerCase()} ${signo(apH[j])}`).join(' | ');
    return rsCaja(temas[i % 4],
      t('Climate VaR, {e} ({a} to {b})', { e: escapeHtml(escNombre(f.escenario)), a: f.anio_base, b: f.anio_horizonte }),
      `${rsFmt(tot)} ${mon}`,
      `<p>${t('{p}% of the portfolio value (average)', { p: rsFmt(f.ClimateVaR_pct, 2) })}</p>
       <div class="rs-bar"><div style="width:${pb.toFixed(1)}%" class="rs-bar-a"></div><div style="width:${(100 - pb).toFixed(1)}%" class="rs-bar-b"></div></div>
       <p class="rs-small">${t('<b>Today’s loss maintained:</b> {v} ({p}% of the value, {q}% of the total)', { v: rsFmt(basePv), p: rsFmt(basePv / V * 100, 2), q: rsFmt(pb, 0) })}</p>
       <p class="rs-small">${t('<b>Climate contribution:</b> {v} ({p} points of the value, {q}% of the total)', { v: signo(aporte), p: rsFmt(aporte / V * 100, 2), q: rsFmt(100 - pb, 0) })}</p>
       ${detalle ? `<p class="rs-small mb-0">${t('Contribution by channel: {d}', { d: escapeHtml(detalle) })}</p>` : ''}`);
  });
  const malo = Math.round(1 / (1 - r.alpha));
  const escenarios = [...new Set(rsFilas(cv.trayectoria).map(f => f.escenario))];
  const colEsc = rsHuePal(escenarios.length);
  const amenazas = Object.values(RS_AMENAZAS).filter(a => cvAm.some(f => f.amenaza === a));
  const escCv = [...new Set(cvAm.map(f => f.escenario))];
  return `
    <h4 class="rs-h4">Climate VaR</h4>
    <p class="rs-muted">${t('Present value of the climate losses between {a} and {b}, with a real discount rate of {d}% and constant prices. It is the average, the central Climate VaR, split into today’s loss maintained (the same in all scenarios) and the climate contribution (what changes between scenarios); the bad years are shown below, year by year.', { a: pf[0].anio_base, b: pf[0].anio_horizonte, d: rsFmt(pf[0].tasa_descuento * 100, 1) })}</p>
    ${rsAlerta('secondary', t('<b>Starting point: what the company loses today.</b> With the baseline climate, the expected annual loss is <b>{v} {m}</b> ({p}% of the value). The Climate VaR below adds up that level over the horizon and what the climate adds.', { v: rsFmt(cv.base_eal), m: mon, p: rsFmt(cv.base_eal / cv.valor_total * 100, 2) }))}
    <div class="${rsColumnas(pf.length)}">${cajas.join('')}</div>
    ${rsCard(t('Climate VaR by horizon and discount rate: what the company already loses and what the climate adds'),
      `<p class="rs-muted">${t('Averages. Today’s loss maintained is the baseline loss without climate change. The climate contribution is the difference. Part of the contribution in the first years is the jump between the baseline and the first reference year of the scenario, not a trend.')}</p>
       <div class="rs-dl">${rsBotonCsv('climate_var_horizontes.csv', 'Horizons (CSV)')}</div>
       ${rsTablaR(rsFilas(cv.horizontes), cv.horizontes.columns, { ClimateVaR_promedio: 0, perdida_de_hoy_mantenida: 0, aporte_del_clima: 0, aporte_del_clima_pct: 1, tasa_descuento_pct: 1 })}`)}
    ${rsCard(t('A bad year (1 in {n}): how much the company loses in a single year', { n: malo }),
      `<p class="rs-muted">${t('It is the loss of a single year that is exceeded with probability {p}%. It is calculated with the simulation of each reference year, so it does respond to the climate: it compares today with 2030, 2050 and the following years. It is not a sum of years and it is not discounted.', { p: rsFmt((1 - r.alpha) * 100) })}</p>
       <div class="rs-dl">${rsBotonCsv('climate_var_ano_malo.csv', 'Bad year (CSV)')}</div>
       ${rsTablaR(rsFilas(cv.ano_malo), cv.ano_malo.columns, { perdida_esperada_anual: 0, perdida_ano_malo: 0, ano_malo_veces_promedio: 2, ano_malo_pct_valor: 2, probabilidad_ano_malo: 3 })}`)}
    ${rsAlerta('secondary rs-small', t('Reading the variability: the spread between years (how frequent and strong the events are) stays the same in all scenarios, because the available climate data give mean levels and not changes in variability. That is why the climate raises the level of the loss, and the bad year grows together with the average. A multi-year adverse scenario is not shown: adding up many independent years dilutes the spread and would not reflect the effect of the climate.'))}
    <div class="rs-cols rs-cols-2">
      ${rsCard(t('Expected annual loss over time'), rsGrafica(w => rsGraficaLineas({ ancho: w,
        series: escenarios.map((e, i) => ({ nombre: escNombre(e), color: colEsc[i], puntos: rsFilas(cv.trayectoria).filter(f => f.escenario === e).map(f => [f.anio, f.perdida_anual_esperada]) })),
        alto: 300, xFmt: v => String(Math.round(v)), yLab: t('Expected annual loss, {m}', { m: cvState.result?.meta?.currency || ptMoneda() }),
        tituloLeyenda: t('Scenario'), nota: t('Between reference years it is interpolated; after the last one it is held.') })))}
      ${rsCard(t('Which hazard does the Climate VaR come from?'), rsGrafica(w => rsGraficaApiladas({ ancho: w,
        categorias: escCv.map(escNombre), alto: 300, yLab: t('Average Climate VaR, {m}', { m: cvState.result?.meta?.currency || ptMoneda() }),
        pilas: amenazas.map(a => ({ nombre: rsAmenaza(a), color: RS_PAL_AMENAZA[a], valores: escCv.map(e => cvAm.find(f => f.escenario === e && f.amenaza === a)?.ClimateVaR || 0) })) })))}
    </div>
    ${rsCard(t('Climate VaR by asset'),
      `<div class="rs-dl">${rsBotonCsv('climate_var_por_activo.csv', 'By asset (CSV)')}${rsBotonCsv('climate_var_portafolio.csv', 'Portfolio (CSV)')}</div>
       ${rsTablaR(rsFilas(cv.por_activo), cv.por_activo.columns, Object.fromEntries(cv.por_activo.columns.filter(c => !['escenario', 'activo', 'tipologia'].includes(c)).map(c => [c, 2])))}`)}`;
}

// output$lectura
function rsLectura(r) {
  const p = rsFilas(r.portafolio), n = p.length, cada = Math.round(1 / (1 - r.alpha)), am = rsFilas(r.por_amenaza), mon = rsMoneda();
  const fuente = est => {
    const a = am.filter(f => f.estado === est);
    const top = a.slice().sort((x, y) => y.Cola_aporte - x.Cola_aporte)[0];
    const tot = a.reduce((s, f) => s + f.Cola_aporte, 0);
    return t('{a} ({p}% of the loss in extreme years)', { a: escapeHtml(rsAmenaza(top.amenaza)), p: rsFmt(top.Cola_aporte / tot * 100) });
  };
  const items = p.map(f => `<li>${t('<b>Climate {e}</b>: in a bad year (1 in {n}) the portfolio loses on average <b>{v} {m}</b> ({p}% of its value). Main source: {s}.',
    { e: escapeHtml(rsEstado(f.estado, r)), n: cada, v: rsFmt(f.Cola_anual), m: mon, p: rsFmt(f.Cola_anual_pct, 1), s: fuente(f.estado) })}</li>`).join('');
  let cmp = '';
  if (n > 1 && p[0].Cola_anual > 0) {
    const cambio = (p[n - 1].Cola_anual / p[0].Cola_anual - 1) * 100;
    cmp = `<p class="mb-0">${t('Going from {a} to {b} changes the loss in extreme years by <b>{c}%</b>.', { a: escapeHtml(rsEstado(p[0].estado, r)), b: escapeHtml(rsEstado(p[n - 1].estado, r)), c: `${cambio >= 0 ? '+' : ''}${rsFmt(cambio, 0)}` })}</p>`;
  }
  return rsAlerta('secondary', `<ul class="rs-ul">${items}</ul>${cmp}`);
}

// output$cajas
function rsCajas(r) {
  const p = rsFilas(r.portafolio), n = p.length, a = `${Math.round(r.alpha * 100)}%`, mon = rsMoneda();
  return `<div class="${rsColumnas(n)}">${p.map((f, i) => rsCaja(n === 1 ? 'primary' : i === 0 ? 'success' : i === n - 1 ? 'danger' : 'warning',
    t('Climate {e}: loss in bad years (average, level {a})', { e: escapeHtml(rsEstado(f.estado, r)), a }),
    `${rsFmt(f.Cola_anual)} ${mon}`,
    `<p>${t('{p}% of the portfolio value', { p: rsFmt(f.Cola_anual_pct, 2) })}</p>
     <p class="rs-small">${t('Expected loss in a typical year: {v} ({p}%)', { v: rsFmt(f.EAL), p: rsFmt(f.EAL_pct, 2) })}</p>`)).join('')}</div>`;
}

const rsEstadosOrden = r => rsFilas(r.estados).map(e => e.estado);
const rsColorEstado = (r, est) => RS_PALETA[rsEstadosOrden(r).indexOf(est) % RS_PALETA.length];

// output$p_curva
function rsCurva(r) {
  const est = rsEstadosOrden(r), cur = rsFilas(r.curvas);
  return rsGrafica(w => rsGraficaLineas({
    ancho: w, series: est.map(e => ({ nombre: rsEstado(e, r), color: rsColorEstado(r, e), puntos: cur.filter(f => f.estado === e).map(f => [f.prob_excedencia, f.perdida]) })),
    xLog: true, xFmt: v => `${cvNum(v * 100, 1)}%`, vline: 1 - r.alpha, tituloLeyenda: t('Climate'),
    xLab: t('Probability that the loss of one year is at least this (log scale)'),
    yLab: t('Annual loss, {m}', { m: cvState.result?.meta?.currency || ptMoneda() }),
    nota: t('Dotted line: from there the loss in bad years is averaged. Simulation, not a forecast.')
  }));
}

// output$p_amenaza
function rsAmenazaEstado(r) {
  const est = rsEstadosOrden(r), am = rsFilas(r.por_amenaza);
  const amenazas = Object.values(RS_AMENAZAS).filter(a => am.some(f => f.amenaza === a));
  return rsGrafica(w => rsGraficaApiladas({
    ancho: w, categorias: est.map(e => rsEstado(e, r)), rotar: true,
    yLab: t('Expected annual loss, {m}', { m: cvState.result?.meta?.currency || ptMoneda() }),
    pilas: amenazas.map(a => ({ nombre: rsAmenaza(a), color: RS_PAL_AMENAZA[a], valores: est.map(e => am.find(f => f.estado === e && f.amenaza === a)?.EAL || 0) }))
  }));
}

// output$p_activo (reorder(activo, Cola_aporte): orden por el promedio de Cola_aporte entre climas)
function rsActivos(r) {
  const est = rsEstadosOrden(r), pa = rsFilas(r.por_activo);
  const activos = [...new Set(pa.map(f => f.activo))];
  const media = a => { const v = pa.filter(f => f.activo === a).map(f => f.Cola_aporte); return v.reduce((s, x) => s + x, 0) / v.length; };
  activos.sort((a, b) => media(a) - media(b));
  return rsGrafica(w => rsGraficaHorizontal({
    ancho: w, categorias: activos, alto: Math.max(340, 40 + activos.length * est.length * 9), tituloLeyenda: t('Climate'),
    xLab: t('Average loss of the asset in the extreme years (contribution to the bad years), {m}', { m: cvState.result?.meta?.currency || ptMoneda() }),
    grupos: est.map(e => ({ nombre: rsEstado(e, r), color: rsColorEstado(r, e), valores: activos.map(a => pa.find(f => f.activo === a && f.estado === e)?.Cola_aporte || 0) }))
  }));
}

// output$ui_cal
function rsCalibracion(r) {
  const cal = rsFilas(r.calibracion);
  if (!cal.length) return '';
  return rsCard(t('Calibration with the company’s history'),
    `<p class="rs-muted">${t('Historical base: the past loss is the starting point and the climate only projects it (full factor). Calibrated curves: the curves rule and the history adjusts them with a weight that grows with the years of history. If the history includes assets, each asset moves towards its own and the company total is kept. The factor is applied equally to all climates.')}</p>
     ${rsTablaR(cal, ['canal', 'anos_historia', 'anos_efectivos', 'perdida_observada_anual', 'EAL_modelo_sin_calibrar', 'razon_obs_modelo', 'credibilidad', 'factor_aplicado', 'modo_efectivo', 'nivel', 'incluido_en_total', 'nota'],
       { perdida_observada_anual: 1, EAL_modelo_sin_calibrar: 1, anos_efectivos: 2, razon_obs_modelo: 2, credibilidad: 2, factor_aplicado: 2 })}
     <h6 class="rs-h6">${t('Tail review: the worst observed year compared with the model')}</h6>
     ${rsTablaR(rsFilas(r.revision_cola), ['peor_ano_observado', 'prob_modelada_de_superarla', 'veces_esperadas_en_el_periodo', 'lectura'],
       { peor_ano_observado: 1, prob_modelada_de_superarla: 3, veces_esperadas_en_el_periodo: 3 })}`);
}

document.addEventListener('DOMContentLoaded', () => { if (currentPage === 'results') renderResultados(); });
