// =========================================================================
// ACE · PESTAÑA MAPAS
// Réplica de la pestaña "Mapas" de la app de R de Juan Sebastián: riesgo (aporte de cada activo a los
// años malos), exposición climática CIE (grilla 0.5°) y exposición a inundación GIRI (raster por activo).
// =========================================================================

const MP = {
  tipo: 'cvar', estado: null, variable: null, diff: false,
  rp: 100, raster: true, radioKm: 25,
  capas: null, ds: null, leyenda: null,
  cieCache: new Map(), giriCache: new Map(),
  seq: 0, aviso: '', resultado: null
};

const MP_TXT = {
  en: {
    calcula: 'Calculate in the Climate VaR tab to see these views on the maps.',
    que: 'What do you want to see', clima: 'Climate',
    t_cvar: "Risk: each asset's contribution to the loss in bad years",
    t_cie: 'Climate exposure (CIE)', t_giri: 'Flood exposure (GIRI)',
    variable: 'Variable', diff: 'Show change from {e}',
    rp: 'Return period (years)', raster: 'Show the flood map (raster) around each asset',
    radio: 'Radius of the map around each asset (km)',
    n_cvar: "Size and colour: each asset's contribution to the portfolio loss in the bad years of the chosen climate.",
    n_cie: 'Cells of the CIE grid (0.5°). The circles are the assets, with the value of the nearest cell.',
    n_giri: 'GIRI flood depth raster (m) in a window around each asset, for the chosen climate and return period; in the mix mode it combines rcp26 and rcp85 as the calculation does. The circles show the depth the model uses at each asset (maximum within the search radius). Dry cells are not painted. The resolution is reduced if the window is very large.',
    eal: 'Expected annual loss', cola: 'Contribution to bad years', inund: 'Flood', calor: 'Heat', sequia: 'Drought and water',
    leg_cola: 'Contribution to bad years', cambio: 'change vs {e}',
    sin_cie: 'No CIE data for this variable and state.', sin_cie_ref: 'No CIE data for the reference state.',
    sin_comunes: 'No common cells between the states.',
    sin_giri: 'I did not find the GIRI files for that window: only the assets are shown.',
    prof: 'Depth', leg_prof: 'Depth (m)', capa_giri: 'GIRI flood (raster)',
    cargando: 'Loading…', sin_servidor: 'Could not reach the server. Check your connection and try again.'
  },
  es: {
    calcula: 'Calcula primero en la pestaña Climate VaR para ver estas vistas en los mapas.',
    que: 'Qué quieres ver', clima: 'Clima',
    t_cvar: 'Riesgo: aporte de cada activo a la pérdida en años malos',
    t_cie: 'Exposición climática (CIE)', t_giri: 'Exposición a inundación (GIRI)',
    variable: 'Variable', diff: 'Mostrar cambio respecto a {e}',
    rp: 'Periodo de retorno (años)', raster: 'Mostrar el mapa de inundación (raster) alrededor de cada activo',
    radio: 'Radio del mapa alrededor de cada activo (km)',
    n_cvar: 'Tamaño y color: aporte de cada activo a la pérdida del portafolio en los años malos del clima elegido.',
    n_cie: 'Celdas de la grilla CIE (0.5°). Los círculos son los activos, con el valor de la celda más cercana.',
    n_giri: 'Raster de profundidad de inundación GIRI (m) en una ventana alrededor de cada activo, del clima y período de retorno elegidos; en el modo de mezcla combina rcp26 y rcp85 como el cálculo. Los círculos muestran la profundidad que usa el modelo en cada activo (máximo dentro del radio de búsqueda). Las celdas secas no se pintan. Se reduce la resolución si la ventana es muy grande.',
    eal: 'Pérdida esperada anual', cola: 'Aporte a años malos', inund: 'Inundación', calor: 'Calor', sequia: 'Sequía y agua',
    leg_cola: 'Aporte a años malos', cambio: 'cambio vs {e}',
    sin_cie: 'Sin datos CIE para esta variable y estado.', sin_cie_ref: 'Sin datos CIE del estado de referencia.',
    sin_comunes: 'Sin celdas comunes entre los estados.',
    sin_giri: 'No encontré los archivos GIRI de esa ventana: solo se muestran los activos.',
    prof: 'Profundidad', leg_prof: 'Profundidad (m)', capa_giri: 'Inundación GIRI (raster)',
    cargando: 'Cargando…', sin_servidor: 'No se pudo conectar con el servidor. Revise su conexión e intente de nuevo.'
  },
  pt: {
    calcula: 'Calcule primeiro na aba Climate VaR para ver estas vistas nos mapas.',
    que: 'O que você quer ver', clima: 'Clima',
    t_cvar: 'Risco: contribuição de cada ativo para a perda nos anos ruins',
    t_cie: 'Exposição climática (CIE)', t_giri: 'Exposição à inundação (GIRI)',
    variable: 'Variável', diff: 'Mostrar mudança em relação a {e}',
    rp: 'Período de retorno (anos)', raster: 'Mostrar o mapa de inundação (raster) ao redor de cada ativo',
    radio: 'Raio do mapa ao redor de cada ativo (km)',
    n_cvar: 'Tamanho e cor: contribuição de cada ativo para a perda do portfólio nos anos ruins do clima escolhido.',
    n_cie: 'Células da grade CIE (0.5°). Os círculos são os ativos, com o valor da célula mais próxima.',
    n_giri: 'Raster de profundidade de inundação GIRI (m) numa janela ao redor de cada ativo, do clima e período de retorno escolhidos; no modo de mistura combina rcp26 e rcp85 como o cálculo. Os círculos mostram a profundidade que o modelo usa em cada ativo (máximo dentro do raio de busca). As células secas não são pintadas. A resolução é reduzida se a janela for muito grande.',
    eal: 'Perda anual esperada', cola: 'Contribuição para anos ruins', inund: 'Inundação', calor: 'Calor', sequia: 'Seca e água',
    leg_cola: 'Contribuição para anos ruins', cambio: 'mudança vs {e}',
    sin_cie: 'Sem dados CIE para esta variável e estado.', sin_cie_ref: 'Sem dados CIE do estado de referência.',
    sin_comunes: 'Sem células comuns entre os estados.',
    sin_giri: 'Não encontrei os arquivos GIRI dessa janela: só os ativos são mostrados.',
    prof: 'Profundidade', leg_prof: 'Profundidade (m)', capa_giri: 'Inundação GIRI (raster)',
    cargando: 'Carregando…', sin_servidor: 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.'
  }
};
const mpT = (k, v) => {
  let s = (MP_TXT[currentLang] || MP_TXT.en)[k] ?? MP_TXT.en[k];
  if (v) s = s.replace(/\{(\w+)\}/g, (m, x) => v[x] ?? m);
  return s;
};

// NOMBRES_VARS de R (mismo orden)
const MP_VARS = {
  'labour-productivity-loss': { es: 'Pérdida de productividad laboral por calor (%)', en: 'Labour productivity loss from heat (%)', pt: 'Perda de produtividade do trabalho por calor (%)' },
  'HI-danger': { es: 'Peligro por índice de calor', en: 'Heat index danger', pt: 'Perigo por índice de calor' },
  'TXx': { es: 'Temperatura máxima anual', en: 'Annual maximum temperature', pt: 'Temperatura máxima anual' },
  'tasAdjust': { es: 'Temperatura media', en: 'Mean temperature', pt: 'Temperatura média' },
  'rx1day': { es: 'Precipitación máxima en 1 día (cambio %)', en: 'Maximum 1-day precipitation (% change)', pt: 'Precipitação máxima em 1 dia (mudança %)' },
  'rx5day': { es: 'Precipitación máxima en 5 días (cambio %)', en: 'Maximum 5-day precipitation (% change)', pt: 'Precipitação máxima em 5 dias (mudança %)' },
  'wet_bulb_temperature': { es: 'Temperatura de bulbo húmedo máxima (°C)', en: 'Maximum wet-bulb temperature (°C)', pt: 'Temperatura de bulbo úmido máxima (°C)' },
  'spei_gamma_12_min': { es: 'SPEI mínimo anual', en: 'Annual minimum SPEI', pt: 'SPEI mínimo anual' },
  'prAdjust': { es: 'Precipitación media', en: 'Mean precipitation', pt: 'Precipitação média' },
  'consecutive_dry_days': { es: 'Días secos consecutivos', en: 'Consecutive dry days', pt: 'Dias secos consecutivos' },
  'spei_gamma_12': { es: 'SPEI 12 meses (sequía)', en: '12-month SPEI (drought)', pt: 'SPEI 12 meses (seca)' },
  'wsi': { es: 'Estrés hídrico (WSI)', en: 'Water stress (WSI)', pt: 'Estresse hídrico (WSI)' },
  'dis': { es: 'Caudal de ríos (cambio %)', en: 'River discharge (% change)', pt: 'Vazão dos rios (mudança %)' },
  'fwixd': { es: 'Clima propenso a incendios (fwixd)', en: 'Fire-prone weather (fwixd)', pt: 'Clima propenso a incêndios (fwixd)' }
};
const mpVar = v => (MP_VARS[v] && (MP_VARS[v][currentLang] || MP_VARS[v].en)) || v;
const MP_RP = [25, 50, 100, 500];

// --- colorNumeric() de leaflet: rampa lineal interpolada en CIELAB ----------------------------
function mpHexALab(h) {
  const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const X = (c[0] * 0.4124564 + c[1] * 0.3575761 + c[2] * 0.1804375) / 0.95047;
  const Y = c[0] * 0.2126729 + c[1] * 0.7151522 + c[2] * 0.0721750;
  const Z = (c[0] * 0.0193339 + c[1] * 0.1191920 + c[2] * 0.9503041) / 1.08883;
  const f = t => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
function mpLabARgb([L, a, b]) {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
  const g = t => t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27);
  const X = g(fx) * 0.95047, Y = g(fy), Z = g(fz) * 1.08883;
  return [X * 3.2404542 - Y * 1.5371385 - Z * 0.4985314, -X * 0.9692660 + Y * 1.8760108 + Z * 0.0415560, X * 0.0556434 - Y * 0.2040259 + Z * 1.0572252]
    .map(v => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055))));
}
function mpPaleta(colores, min, max) {
  const lab = colores.map(mpHexALab);
  const rgb = v => {
    if (v == null || !Number.isFinite(v)) return null;
    let x = max > min ? (v - min) / (max - min) : 0;
    x = Math.min(1, Math.max(0, x)) * (lab.length - 1);
    const i = Math.min(Math.floor(x), lab.length - 2), f = x - i;
    return mpLabARgb(lab[i].map((c, k) => c + f * (lab[i + 1][k] - c)));
  };
  const pal = v => { const c = rgb(v); return c ? `rgb(${c.join(',')})` : 'transparent'; };
  pal.rgb = rgb; pal.min = min; pal.max = max; pal.colores = colores;
  return pal;
}

/** addLegend() de leaflet para una paleta numérica: barra de color con valores redondos */
function mpLeyenda(pal, titulo) {
  const ticks = rsEje(pal.min, pal.max).filter(v => v >= pal.min - 1e-12 && v <= pal.max + 1e-12);
  const alto = 120;
  const pasos = Array.from({ length: 11 }, (_, i) => `${pal(pal.min + (pal.max - pal.min) * i / 10)} ${i * 10}%`).join(',');
  const pos = v => pal.max > pal.min ? (v - pal.min) / (pal.max - pal.min) * alto : 0;
  const dec = Math.max(0, ...ticks.map(v => (String(v).split('.')[1] || '').length));
  return `<div class="mp-leg"><div class="mp-leg-t">${titulo}</div>
    <div class="mp-leg-b"><div class="mp-leg-bar" style="height:${alto}px;background:linear-gradient(to bottom,${pasos})"></div>
      <div class="mp-leg-l" style="height:${alto}px">${ticks.map(v => `<span style="top:${pos(v)}px">${cvNum(v, Math.min(dec, 4))}</span>`).join('')}</div></div></div>`;
}

// --- Datos -------------------------------------------------------------------------------
/** Activos con coordenadas (los del cálculo; si no, los del portafolio) */
function mpActivos() {
  const c = cvState.result?.meta?.coords;
  if (c?.length) return c;
  return state.assets.filter(a => a.enabled).map(a => ({ activo: String(a.name).trim(), lat: +a.lat, lon: +a.lng }));
}

async function mpGrilla(estado, variable) {
  const agg = cvState.result?.meta?.params?.agg || 'gdp';
  const k = `${estado}|${variable}|${agg}`;
  if (MP.cieCache.has(k)) return MP.cieCache.get(k);
  const res = await fetch(`${CVAR_API}/public/cie_grid?state=${encodeURIComponent(estado)}&var=${encodeURIComponent(variable)}&agg=${agg}`);
  if (res.status === 404) { MP.cieCache.set(k, null); return null; }
  if (!res.ok) throw new Error(res.status);
  const d = await res.json();
  const g = d.lat.map((lat, i) => ({ lat, lon: d.lon[i], valor: d.valor[i] })).filter(x => x.valor != null);
  MP.cieCache.set(k, g);
  return g;
}

async function mpCapasGiri(est, rp, radio, unidad, puntos) {
  const w85 = Number.isFinite(est.w85) ? est.w85 : null;
  const k = JSON.stringify([est.rcp, w85, rp, radio, unidad, puntos]);
  if (MP.giriCache.has(k)) return MP.giriCache.get(k);
  const res = await fetch(`${CVAR_API}/public/giri_layers`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rcp: est.rcp, w85, rp, unidad, radio_km: radio, points: puntos.map(p => [p.lat, p.lon]) })
  });
  if (!res.ok) throw new Error(res.status);
  const d = await res.json();
  const capas = await Promise.all(d.layers.map(async c => {
    if (!c) return null;
    const bin = Uint8Array.from(atob(c.cm_zlib_b64), ch => ch.charCodeAt(0));
    const buf = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
    return { ...c, cm: new Uint16Array(buf) };
  }));
  MP.giriCache.set(k, capas);
  return capas;
}

/** addRasterImage(method = "ngb", opacity = 0.75): la ventana se pinta en un canvas, celda por celda */
function mpCanvasRaster(c, pal) {
  const cv_ = document.createElement('canvas');
  cv_.width = c.ncol; cv_.height = c.nrow;
  const ctx = cv_.getContext('2d');
  const img = ctx.createImageData(c.ncol, c.nrow);
  for (let i = 0; i < c.cm.length; i++) {
    if (!c.cm[i]) continue;
    const rgb = pal.rgb(c.cm[i] / 100);
    img.data.set([rgb[0], rgb[1], rgb[2], 191], i * 4);
  }
  ctx.putImageData(img, 0, 0);
  return cv_;
}

/** La grilla CIE (celdas de 0.5°) en un canvas, para el globo 3D */
function mpCanvasGrilla(g, pal) {
  const lats = g.map(x => x.lat), lons = g.map(x => x.lon);
  const s = Math.min(...lats) - 0.25, n = Math.max(...lats) + 0.25, w = Math.min(...lons) - 0.25, e = Math.max(...lons) + 0.25;
  const nc = Math.round((e - w) / 0.5), nr = Math.round((n - s) / 0.5), k = 8;
  const cv_ = document.createElement('canvas');
  cv_.width = nc * k; cv_.height = nr * k;
  const ctx = cv_.getContext('2d');
  g.forEach(x => {
    const rgb = pal.rgb(x.valor);
    if (!rgb) return;
    ctx.fillStyle = `rgba(${rgb.join(',')},0.7)`;
    ctx.fillRect(Math.round((x.lon - 0.25 - w) / 0.5) * k, Math.round((n - x.lat - 0.25) / 0.5) * k, k, k);
  });
  return { canvas: cv_, s, n, w, e };
}

// =========================================================================
// Capas de las vistas del Climate VaR en los dos mapas del geovisor (2D Leaflet y 3D Cesium)
// =========================================================================
function mpLimpiar() {
  if (MP.capas) MP.capas.clearLayers();
  if (MP.ds) MP.ds.entities.removeAll();
  if (MP.leyenda) { MP.leyenda.remove(); MP.leyenda = null; }
  document.getElementById('mp-leg-3d')?.remove();
}

function mpCapas() {
  if (!MP.capas && typeof leafletMap !== 'undefined' && leafletMap) MP.capas = L.layerGroup().addTo(leafletMap);
  if (!MP.ds && typeof cesiumViewer !== 'undefined' && cesiumViewer) {
    MP.ds = new Cesium.CustomDataSource('climate-var');
    cesiumViewer.dataSources.add(MP.ds);
  }
}

const mpColor3D = (rgb, a = 1) => Cesium.Color.fromBytes(rgb[0], rgb[1], rgb[2], Math.round(a * 255));

/** circleMarker en 2D y punto equivalente en 3D */
function mpPunto(lat, lon, { radio, borde, ancho, relleno, opacidad, tooltip, popup }) {
  if (MP.capas) {
    L.circleMarker([lat, lon], { radius: radio, color: borde, weight: ancho, fillColor: relleno ? `rgb(${relleno.join(',')})` : 'transparent', fillOpacity: opacidad })
      .bindTooltip(tooltip).bindPopup(popup).addTo(MP.capas);
  }
  if (MP.ds) {
    MP.ds.entities.add({
      position: Cesium.Cartesian3.fromDegrees(lon, lat),
      point: {
        pixelSize: radio * 2, color: mpColor3D(relleno || [255, 255, 255], opacidad),
        outlineColor: borde === 'black' ? Cesium.Color.BLACK : Cesium.Color.WHITE, outlineWidth: ancho,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance: Number.POSITIVE_INFINITY
      },
      mpHtml: popup
    });
  }
}

/** Imagen (canvas) sobre el terreno en 3D */
function mpImagen3D(canvas, s, w, n, e) {
  if (!MP.ds) return;
  MP.ds.entities.add({
    rectangle: { coordinates: Cesium.Rectangle.fromDegrees(w, s, e, n), material: new Cesium.ImageMaterialProperty({ image: canvas, transparent: true }) }
  });
}

function mpPonerLeyenda(html) {
  if (!html) return;
  if (typeof leafletMap !== 'undefined' && leafletMap) {
    MP.leyenda = L.control({ position: 'bottomright' });
    MP.leyenda.onAdd = () => { const div = L.DomUtil.create('div', 'mp-leg-box'); div.innerHTML = html; return div; };
    MP.leyenda.addTo(leafletMap);
  }
  const p3 = document.getElementById('pane-3d');
  if (p3) {
    const div = document.createElement('div');
    div.id = 'mp-leg-3d'; div.className = 'mp-leg-box mp-leg-3d'; div.innerHTML = html;
    p3.appendChild(div);
  }
}

function mpMensaje(txt) {
  const m = document.getElementById('mp-msg');
  if (!m) return;
  m.textContent = txt || '';
  m.classList.toggle('hidden', !txt);
}

// --- Controles (pestaña "Mapas" de R) ---------------------------------------------------------
function renderMapas() {
  const body = document.getElementById('mp-body');
  if (!body) return;
  const nota = document.getElementById('mp-nota');
  const res = cvState.result;
  if (!res) {
    mpLimpiar();
    MP.resultado = null;
    body.innerHTML = `<p class="cv-help px-1">${mpT('calcula')}</p>`;
    if (nota) nota.textContent = '';
    return;
  }
  const r = res.results;
  const nuevo = MP.resultado !== res;
  if (nuevo) {   // cálculo nuevo: valores iniciales como en R
    MP.resultado = res;
    MP.estado = rsFilas(r.estados)[0]?.estado;
    MP.variable = null;
  }
  const estados = rsFilas(r.estados);
  if (!estados.some(e => e.estado === MP.estado)) MP.estado = estados[0]?.estado;
  const radio = (name, opciones, valor) => opciones.map(([v, txt]) =>
    `<label class="mp-radio"><input type="radio" name="${name}" value="${escapeHtml(String(v))}" ${String(v) === String(valor) ? 'checked' : ''}><span>${escapeHtml(txt)}</span></label>`).join('');
  body.innerHTML = `<div class="mp-controles">
      <div class="mp-fila"><span class="mp-h">${mpT('que')}</span>${radio('mp-tipo', [['cvar', mpT('t_cvar')], ['cie', mpT('t_cie')], ['giri', mpT('t_giri')]], MP.tipo)}</div>
      <div class="mp-fila"><span class="mp-h">${mpT('clima')}</span>${radio('mp-estado', estados.map(e => [e.estado, rsEstado(e.estado, r)]), MP.estado)}</div>
      <div class="mp-fila" id="mp-extra"></div>
      <div id="mp-aviso"></div>
      <div id="mp-msg" class="mp-msg hidden"></div>
    </div>`;
  mpExtra(r);
  if (nota) nota.textContent = mpT('n_' + MP.tipo);
  body.querySelectorAll('input[name="mp-tipo"]').forEach(x => x.onchange = () => { MP.tipo = x.value; renderMapas(); });
  body.querySelectorAll('input[name="mp-estado"]').forEach(x => x.onchange = () => { MP.estado = x.value; mpDibujar(); });
  mpDibujar();
}

// output$ui_mapa_extra
function mpExtra(r) {
  const el = document.getElementById('mp-extra');
  if (MP.tipo === 'cie') {
    const presentes = new Set(rsFilas(r.expo).map(f => f.variable));
    const vars = Object.keys(MP_VARS).filter(v => presentes.has(v));
    if (!vars.includes(MP.variable)) MP.variable = vars[0];
    el.innerHTML = `<span class="mp-h">${mpT('variable')}</span>
      <select id="mp-var" class="pt-ctl mp-sel">${vars.map(v => `<option value="${v}" ${v === MP.variable ? 'selected' : ''}>${escapeHtml(mpVar(v))}</option>`).join('')}</select>
      <label class="mp-radio"><input type="checkbox" id="mp-diff" ${MP.diff ? 'checked' : ''}><span>${escapeHtml(mpT('diff', { e: rsEstado(rsFilas(r.estados)[0]?.estado, r) }))}</span></label>`;
    el.querySelector('#mp-var').onchange = e => { MP.variable = e.target.value; mpDibujar(); };
    el.querySelector('#mp-diff').onchange = e => { MP.diff = e.target.checked; mpDibujar(); };
  } else if (MP.tipo === 'giri') {
    el.innerHTML = `<span class="mp-h">${mpT('rp')}</span>
      <select id="mp-rp" class="pt-ctl">${MP_RP.map(v => `<option ${v === MP.rp ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <label class="mp-radio"><input type="checkbox" id="mp-raster" ${MP.raster ? 'checked' : ''}><span>${mpT('raster')}</span></label>
      <span class="mp-h">${mpT('radio')}</span>
      <input type="number" id="mp-radio" class="pt-ctl w-20" value="${MP.radioKm}" min="2" max="100" step="5">`;
    el.querySelector('#mp-rp').onchange = e => { MP.rp = +e.target.value; mpDibujar(); };
    el.querySelector('#mp-raster').onchange = e => { MP.raster = e.target.checked; mpDibujar(); };
    el.querySelector('#mp-radio').onchange = e => {
      const v = +e.target.value;
      if (Number.isFinite(v) && v >= 2 && v <= 100) { MP.radioKm = v; mpDibujar(); } else e.target.value = MP.radioKm;
    };
  } else {
    el.innerHTML = '';
    el.classList.add('hidden');
    return;
  }
  el.classList.remove('hidden');
}

/** output$mapa: se vuelve a dibujar con cada cambio y encuadra los activos, como renderLeaflet en R */
async function mpDibujar() {
  const res = cvState.result;
  if (!res) return;
  mpCapas();
  const r = res.results, est = MP.estado, seq = ++MP.seq;
  const a = mpActivos();
  mpLimpiar();
  const aviso = document.getElementById('mp-aviso');
  if (aviso) aviso.innerHTML = '';
  mpMensaje('');
  if (a.length && typeof volarARectangulo === 'function') {
    const lats = a.map(x => x.lat), lons = a.map(x => x.lon);
    volarARectangulo(Math.min(...lats) - 1.5, Math.min(...lons) - 1.5, Math.max(...lats) + 1.5, Math.max(...lons) + 1.5);
  }
  const coords = new Map(a.map(x => [x.activo, x]));
  let leyenda = '';
  try {
    if (MP.tipo === 'cvar') {
      const d = rsFilas(r.por_activo).filter(f => f.estado === est && coords.has(f.activo));
      const vals = d.map(f => f.Cola_aporte);
      const pal = mpPaleta(['#2A9D8F', '#E9C46A', '#D1495B'], Math.min(...vals), Math.max(...vals));
      const mx = Math.max(...vals);
      d.forEach(f => {
        const c = coords.get(f.activo);
        mpPunto(c.lat, c.lon, {
          radio: 8 + 22 * f.Cola_aporte / mx, borde: 'white', ancho: 1.5, relleno: pal.rgb(f.Cola_aporte), opacidad: 0.9,
          tooltip: escapeHtml(f.activo),
          popup: `<b>${escapeHtml(f.activo)}</b><br>${escapeHtml(lbValor('tipologia', f.tipologia))}<br>${mpT('eal')}: ${rsFmt(f.EAL)}<br>${mpT('cola')}: ${rsFmt(f.Cola_aporte)}<br>${mpT('inund')}: ${rsFmt(f.EAL_inundacion)} | ${mpT('calor')}: ${rsFmt(f.EAL_calor)}<br>${mpT('sequia')}: ${rsFmt(f.EAL_sequia)}`
        });
      });
      if (d.length) leyenda = mpLeyenda(pal, mpT('leg_cola'));

    } else if (MP.tipo === 'cie') {
      const v = MP.variable;
      mpMensaje(mpT('cargando'));
      let g = await mpGrilla(est, v);
      if (seq !== MP.seq) return;
      if (!g || !g.length) { mpMensaje(mpT('sin_cie')); return; }
      const ref = rsFilas(r.estados)[0].estado;
      const dif = MP.diff && est !== ref;
      const valorActivo = e => new Map(rsFilas(r.expo).filter(f => f.estado === e && f.variable === v).map(f => [f.activo, f.valor]));
      let av = valorActivo(est);
      if (dif) {
        const g0 = await mpGrilla(ref, v);
        if (seq !== MP.seq) return;
        if (!g0 || !g0.length) { mpMensaje(mpT('sin_cie_ref')); return; }
        const m0 = new Map(g0.map(x => [`${x.lat}|${x.lon}`, x.valor]));
        g = g.filter(x => m0.has(`${x.lat}|${x.lon}`)).map(x => ({ ...x, valor: x.valor - m0.get(`${x.lat}|${x.lon}`) }));
        const av0 = valorActivo(ref);
        av = new Map([...av].map(([k, val]) => [k, val == null || av0.get(k) == null ? null : val - av0.get(k)]));
      }
      if (!g.length) { mpMensaje(mpT('sin_comunes')); return; }
      mpMensaje('');
      let pal;
      if (dif) {
        const lim = Math.max(...g.map(x => Math.abs(x.valor)), 1e-9);
        pal = mpPaleta(['#2c7bb6', '#ffffbf', '#d7191c'], -lim, lim);
      } else {
        let mn = Math.min(...g.map(x => x.valor)), mx = Math.max(...g.map(x => x.valor));
        if (mx === mn) { mn -= 1e-9; mx += 1e-9; }
        pal = mpPaleta(['#FFF7BC', '#FEC44F', '#D95F0E', '#7F0000'], mn, mx);
      }
      if (MP.capas) g.forEach(x => L.rectangle([[x.lat - 0.25, x.lon - 0.25], [x.lat + 0.25, x.lon + 0.25]], { stroke: false, fillColor: pal(x.valor), fillOpacity: 0.7 })
        .bindTooltip(String(Math.round(x.valor * 100) / 100)).addTo(MP.capas));
      if (MP.ds) { const im = mpCanvasGrilla(g, pal); mpImagen3D(im.canvas, im.s, im.w, im.n, im.e); }
      a.forEach(c => {
        const val = av.get(c.activo);
        mpPunto(c.lat, c.lon, {
          radio: 7, borde: 'black', ancho: 1.5, relleno: [255, 255, 255], opacidad: 1,
          tooltip: escapeHtml(c.activo),
          popup: `<b>${escapeHtml(c.activo)}</b><br>${escapeHtml(mpVar(v))}: ${val == null ? 'NA' : Math.round(val * 100) / 100}`
        });
      });
      leyenda = mpLeyenda(pal, escapeHtml(mpVar(v)) + (dif ? `<br>(${escapeHtml(mpT('cambio', { e: rsEstado(ref, r) }))})` : ''));

    } else {
      const rp = MP.rp;
      const d = rsFilas(r.inund).filter(f => f.estado === est && f.rp === rp && coords.has(f.activo));
      const mxPts = Math.max(...d.map(f => f.profundidad_m).filter(Number.isFinite), 0.01);
      let capas = [];
      if (MP.raster) {
        const fila = rsFilas(r.estados).find(e => e.estado === est);
        mpMensaje(mpT('cargando'));
        try {
          capas = (await mpCapasGiri(fila, rp, MP.radioKm, r.unidad_profundidad, a)).filter(Boolean);
        } catch (e) {
          capas = [];
        }
        if (seq !== MP.seq) return;
        mpMensaje('');
      }
      const mxR = capas.length ? Math.max(...capas.map(c => c.max_m)) : 0;
      const mx = Math.max(mxPts, Number.isFinite(mxR) ? mxR : 0);
      const pal = mpPaleta(['#E0F3FF', '#6BAED6', '#08306B'], 0, mx);
      capas.forEach(c => {
        const canvas = mpCanvasRaster(c, pal);
        if (MP.capas) L.imageOverlay(canvas.toDataURL(), [[c.south, c.west], [c.north, c.east]], { className: 'mp-raster', interactive: false }).addTo(MP.capas);
        mpImagen3D(canvas, c.south, c.west, c.north, c.east);
      });
      d.forEach(f => {
        const c = coords.get(f.activo);
        mpPunto(c.lat, c.lon, {
          radio: 11, borde: 'black', ancho: 1.5, relleno: pal.rgb(f.profundidad_m == null ? 0 : f.profundidad_m), opacidad: 0.95,
          tooltip: escapeHtml(f.activo),
          popup: `<b>${escapeHtml(f.activo)}</b><br>${mpT('prof')} RP${f.rp}: ${f.profundidad_m == null ? 'NA' : Math.round(f.profundidad_m * 100) / 100} m`
        });
      });
      leyenda = mpLeyenda(pal, `${mpT('leg_prof')}<br>RP${rp}`);
      if (!capas.length && MP.raster && aviso) aviso.innerHTML = `<div class="rs-alert rs-alert-warning mt-1">${mpT('sin_giri')}</div>`;
    }
  } catch (e) {
    if (seq === MP.seq) mpMensaje(mpT('sin_servidor'));
    return;
  }
  mpPonerLeyenda(leyenda);
}

/** Al mostrar la pestaña: solo se vuelve a dibujar si hay un cálculo nuevo */
function mpAlMostrar() {
  if (MP.resultado !== cvState.result || !document.querySelector('#mp-body > *')) renderMapas();
}
