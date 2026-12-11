// =========================================================================
// ACE · PESTAÑA 2: CALCULAR CLIMATE VaR
// Mismos controles que el panel izquierdo de la app de R (secciones 2 a 4 y "Avanzado").
// El cálculo corre en el servidor (motor idéntico a R) y los resultados se ven en la pestaña 3.
// =========================================================================

const CV_ESCENARIOS = [
  { id: 'h_cpol', en: 'NGFS current policies', es: 'NGFS políticas actuales', pt: 'NGFS políticas atuais' },
  { id: 'h_cpol_high_impact', en: 'NGFS current policies, high impact', es: 'NGFS políticas actuales, alta respuesta', pt: 'NGFS políticas atuais, alto impacto' },
  { id: 'o_1p5c', en: 'NGFS net zero 2050', es: 'NGFS cero neto 2050', pt: 'NGFS emissões líquidas zero 2050' },
  { id: 'o_2c', en: 'NGFS below 2 °C', es: 'NGFS bajo 2 °C', pt: 'NGFS abaixo de 2 °C' },
  { id: 'h_ndc', en: 'NGFS NDCs', es: 'NGFS NDC', pt: 'NGFS NDCs' },
  { id: 'd_delfrag', en: 'NGFS delayed transition', es: 'NGFS transición retrasada', pt: 'NGFS transição atrasada' },
  { id: 'd_strain', en: 'NGFS fragmented world', es: 'NGFS mundo fragmentado', pt: 'NGFS mundo fragmentado' },
  { id: 'o_lowdem', en: 'NGFS low demand', es: 'NGFS baja demanda', pt: 'NGFS baixa demanda' },
  { id: 'cat_current', en: 'CAT current policies', es: 'CAT políticas actuales', pt: 'CAT políticas atuais' }
];
const CV_WLS = ['1.5', '2.0', '2.5', '3.0'];
const CV_ANIOS = ['2030', '2050', '2080', '2100'];
const CV_MAX_ESTADOS = 24;
const escNombre = id => { const x = CV_ESCENARIOS.find(e => e.id === id); return x ? (x[currentLang] || x.en) : id; };

/** Valores recomendados (params_default() del modelo y valores iniciales de la interfaz de R) */
const CV_DEFAULTS = {
  wls: ['1.5', '3.0'], scenarios: ['h_cpol', 'o_1p5c'], years: ['2030', '2050'],
  horizon_year: 2050, discount_pct: 5, base_state: '', alpha: 0.95,
  apply_history: true, exclude_without_history: true, history_prices: 'corrientes', inflation_pct: 5,
  modes: { inundacion: 'historico', calor: 'historico', sequia: 'historico' },
  agg: 'gdp', only_needed_vars: false,
  adv: {
    rho: 0.5, inund_modo: 'mezcla', wl_rcp26: 2, wl_rcp85: 3, rcp_ref: 'rcp26', cv_caudal: 0.5, rp_cero: 5,
    unidad: 'auto', radio_m: 250, cv_calor: 0.3, sd_spei: 1, spei_inicio: -1, spei_max: -2.5,
    perdida_max_sequia: 0.15, wsi_ref: 0.4, wsi_min: 0.25, wsi_max: 2, anio_base: 2026,
    k_credibilidad: 10, factor_min: 0.25, factor_max: 4, rho_clima: 0.7, lambda_calor_sequia: 0.5, n_sim: 20000
  }
};

const cvState = {
  params: JSON.parse(JSON.stringify(CV_DEFAULTS)),
  running: false, t0: 0, timer: null,
  error: null,
  quota: null,
  result: null,   // { results, zipB64, meta }
  advOpen: false
};

// -------------------------------------------------------------------------
// Estados climáticos (igual que definir_estados() del modelo)
// -------------------------------------------------------------------------
function cvEstados(p = cvState.params) {
  const e = [];
  CV_WLS.filter(w => p.wls.includes(w)).forEach(w => e.push({ id: 'wl' + w.replace('.', 'p'), label: `+${w} °C`, tipo: 'wl' }));
  CV_ESCENARIOS.filter(s => p.scenarios.includes(s.id)).forEach(s =>
    CV_ANIOS.filter(a => p.years.includes(a)).forEach(a => e.push({ id: `${s.id}_${a}`, label: `${escNombre(s.id)} ${a}`, tipo: 'escenario' })));
  return e;
}

// -------------------------------------------------------------------------
// Formulario
// -------------------------------------------------------------------------
const cvNum = (v, d = 2) => (v == null || !Number.isFinite(+v)) ? '—'
  : (+v).toLocaleString(currentLang === 'en' ? 'en-US' : currentLang === 'pt' ? 'pt-BR' : 'es-CO', { maximumFractionDigits: d });

function cvCampoNumero(path, label, { min, max, step = 'any', help } = {}) {
  const v = cvGet(path);
  return `<label class="cv-field"><span>${t(label)}</span>
    <input type="number" class="pt-ctl w-full" data-p="${path}" value="${v}" ${min != null ? `min="${min}"` : ''} ${max != null ? `max="${max}"` : ''} step="${step}"></label>
    ${help ? `<p class="cv-help">${t(help)}</p>` : ''}`;
}
function cvCampoSlider(path, label, min, max, step) {
  const v = cvGet(path);
  return `<label class="cv-field"><span class="flex justify-between gap-2">${t(label)}<b class="cv-val" data-val="${path}">${v}</b></span>
    <input type="range" class="cv-range" data-p="${path}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
}
function cvCampoSelect(path, label, opciones) {
  const v = String(cvGet(path));
  return `<label class="cv-field"><span>${t(label)}</span>
    <select class="pt-ctl w-full" data-p="${path}">${opciones.map(([val, txt]) => `<option value="${val}" ${String(val) === v ? 'selected' : ''}>${t(txt)}</option>`).join('')}</select></label>`;
}
function cvCampoCheck(path, label) {
  return `<label class="cv-check"><input type="checkbox" data-p="${path}" ${cvGet(path) ? 'checked' : ''}><span>${t(label)}</span></label>`;
}
function cvChips(path, valores, etiqueta) {
  const sel = cvGet(path);
  return `<div class="flex flex-wrap gap-1.5">${valores.map(v =>
    `<label class="cv-chip ${sel.includes(v) ? 'cv-chip-on' : ''}"><input type="checkbox" class="hidden" data-list="${path}" value="${v}" ${sel.includes(v) ? 'checked' : ''}>${etiqueta(v)}</label>`).join('')}</div>`;
}

function cvGet(path) { return path.split('.').reduce((o, k) => o?.[k], cvState.params); }
function cvSet(path, v) {
  const ks = path.split('.'); const last = ks.pop();
  ks.reduce((o, k) => o[k], cvState.params)[last] = v;
}

function cvResumenPortafolio() {
  const activos = state.assets.filter(a => a.enabled);
  const rep = nombresRepetidos();
  const incompletos = activos.filter(a => !activoListoCvar(a, rep));
  return { activos, incompletos, listos: activos.length - incompletos.length };
}

function renderCvForm() {
  const cont = document.getElementById('cv-form');
  if (!cont) return;
  const p = cvState.params;
  const { activos, incompletos } = cvResumenPortafolio();
  const estados = cvEstados();
  if (!estados.some(e => e.id === p.base_state)) p.base_state = estados[0]?.id || '';
  const hist = ptHistorial();

  cont.innerHTML = `
    <section class="cv-sec">
      <h3 class="cv-h">1. ${t('Your portfolio')}</h3>
      <p class="cv-txt">${t('{n} assets on the map', { n: activos.length })} ·
        <span class="${incompletos.length ? 'text-amber-400' : 'text-emerald-400'}">${t('{k} ready for Climate VaR', { k: activos.length - incompletos.length })}</span> ·
        ${t('Currency')}: <b>${escapeHtml(ptMoneda())}</b></p>
      ${incompletos.length ? `<p class="cv-warn"><i class="fa-solid fa-triangle-exclamation"></i> ${t('Complete these assets in the portfolio table: {a}', { a: escapeHtml(incompletos.slice(0, 6).map(a => a.name).join(', ')) + (incompletos.length > 6 ? '…' : '') })}</p>` : ''}
      <button type="button" class="pt-btn mt-1" onclick="showPage('portfolio')"><i class="fa-solid fa-table text-[10px]"></i><span>${t('Edit the portfolio')}</span></button>
    </section>

    <section class="cv-sec">
      <h3 class="cv-h">2. ${t('Loss history (optional)')}</h3>
      ${hist ? `
        <p class="cv-txt"><i class="fa-solid fa-clock-rotate-left text-blue-400"></i> ${escapeHtml(hist.name)} · ${t('{n} rows', { n: hist.rows })}</p>
        ${cvCampoCheck('apply_history', 'Calibrate with the history')}
        ${p.apply_history ? `
          ${cvCampoCheck('exclude_without_history', 'Leave channels without history out of the total (shown apart as exposure)')}
          ${cvCampoSelect('history_prices', 'Prices of the history', [['corrientes', 'Current prices of each year (brought to today’s prices)'], ['constantes', 'Already in today’s constant prices']])}
          ${p.history_prices === 'corrientes' ? cvCampoNumero('inflation_pct', 'Average annual inflation (%)', { min: 0, max: 30, step: 0.5 }) : ''}
          ${['inundacion', 'calor', 'sequia'].map(h => cvCampoSelect(`modes.${h}`, { inundacion: 'Flood', calor: 'Heat', sequia: 'Drought and water' }[h],
            [['historico', 'Historical base (recommended)'], ['curvas', 'Calibrated curves']])).join('')}
          <p class="cv-help">${t('Years without rows in the history count as years without loss. Record all the losses of the period, not only the bad years.')}</p>` : ''}`
      : `<p class="cv-txt text-slate-400">${t('No history: the model is not calibrated. Upload it (Upload Data) or add it (Manual Data) in the Portfolio tab.')}</p>`}
    </section>

    <section class="cv-sec">
      <h3 class="cv-h">3. ${t('Scenarios and horizon')}</h3>
      <span class="cv-lbl">${t('Compare warming levels (°C)')}</span>
      ${cvChips('wls', CV_WLS, w => `+${w} °C`)}
      <span class="cv-lbl mt-2">${t('Scenarios for the Climate VaR (NGFS)')}</span>
      <div class="cv-list">${CV_ESCENARIOS.map(s => `<label class="cv-check"><input type="checkbox" data-list="scenarios" value="${s.id}" ${p.scenarios.includes(s.id) ? 'checked' : ''}><span>${escapeHtml(escNombre(s.id))}</span></label>`).join('')}</div>
      <span class="cv-lbl mt-2">${t('Reference years of each scenario')}</span>
      ${cvChips('years', CV_ANIOS, a => a)}
      <div class="grid grid-cols-2 gap-2 mt-2">
        <div>${cvCampoNumero('horizon_year', 'Horizon (final year)', { min: 2027, max: 2100, step: 1 })}</div>
        <div>${cvCampoNumero('discount_pct', 'Real discount rate (%)', { min: 0, max: 20, step: 0.5 })}</div>
      </div>
      ${estados.length ? cvCampoSelect('base_state', 'Climate that represents the past (baseline)', estados.map(e => [e.id, e.label])) : ''}
      <p class="cv-help">${t('{n} climate states', { n: estados.length })}${estados.length > CV_MAX_ESTADOS ? ` · <span class="text-rose-400">${t('maximum {m}', { m: CV_MAX_ESTADOS })}</span>` : ''}</p>
    </section>

    <section class="cv-sec">
      <h3 class="cv-h">4. ${t('Calculate')}</h3>
      ${cvCampoSelect('alpha', 'Look at the worst years (confidence level)', [[0.9, '1 in 10 (90%)'], [0.95, '1 in 20 (95%)'], [0.99, '1 in 100 (99%)']])}
      <button type="button" id="cv-run-btn" onclick="cvCalcular()" class="cv-run" ${cvState.running ? 'disabled' : ''}>
        <i class="fa-solid ${cvState.running ? 'fa-spinner fa-spin' : 'fa-play'} text-[11px]"></i><span>${t(cvState.running ? 'Calculating…' : 'Calculate Climate VaR')}</span></button>
    </section>

    <section class="cv-sec">
      <button type="button" class="cv-adv-head" onclick="cvState.advOpen=!cvState.advOpen; renderCvForm()">
        <span>${t('Advanced (recommended values)')}</span><i class="fa-solid fa-chevron-down text-[10px] ${cvState.advOpen ? 'rotate-180' : ''}"></i></button>
      ${cvState.advOpen ? cvAvanzado() : ''}
    </section>`;
}

function cvAvanzado() {
  return `<div class="space-y-1.5 pt-2">
    <p class="cv-help">${t('Changing these parameters changes the results and is recorded in the assumptions sheet.')}</p>
    <h4 class="cv-h4">${t('Data')}</h4>
    ${cvCampoSelect('agg', 'CIE spatial weighting', [['gdp', 'GDP (gdp)'], ['pop', 'Population (pop)'], ['area', 'Area (area)']])}
    ${cvCampoCheck('only_needed_vars', 'Download only the 4 variables that feed the loss (faster)')}
    <h4 class="cv-h4">${t('Flood')}</h4>
    ${cvCampoSlider('adv.rho', 'Spatial correlation of floods', 0, 1, 0.05)}
    ${cvCampoSelect('adv.inund_modo', 'Flood over time', [['mezcla', 'Mix of GIRI rcp26 and rcp85 by warming (recommended)'], ['caudal', 'Reference file, and CIE river discharge moves the frequency'], ['archivo', 'GIRI file by climate (rcp26 or rcp85)']])}
    <div class="grid grid-cols-2 gap-2">
      <div>${cvCampoNumero('adv.wl_rcp26', 'Warming of rcp26 (°C)', { min: 1, max: 4, step: 0.1 })}</div>
      <div>${cvCampoNumero('adv.wl_rcp85', 'Warming of rcp85 (°C)', { min: 1.5, max: 5, step: 0.1 })}</div>
    </div>
    ${cvCampoSelect('adv.rcp_ref', 'Reference GIRI file (discharge mode)', [['rcp26', 'rcp26'], ['rcp85', 'rcp85']])}
    ${cvCampoSlider('adv.cv_caudal', 'Variability of peak discharges (discharge mode)', 0.2, 1.2, 0.05)}
    ${cvCampoSlider('adv.rp_cero', 'Return period below which there is no damage', 2, 25, 1)}
    ${cvCampoSelect('adv.unidad', 'GIRI depth unit', [['auto', 'Detect automatically'], ['m', 'meters'], ['mm', 'millimeters'], ['cm', 'centimeters']])}
    ${cvCampoNumero('adv.radio_m', 'Search radius (m)', { min: 0, max: 5000, step: 50 })}
    <h4 class="cv-h4">${t('Heat')}</h4>
    ${cvCampoSlider('adv.cv_calor', 'Annual variability of productivity (CV)', 0, 1.5, 0.05)}
    <h4 class="cv-h4">${t('Drought and water')}</h4>
    ${cvCampoSlider('adv.sd_spei', 'Annual deviation of SPEI', 0.3, 1.5, 0.05)}
    ${cvCampoNumero('adv.spei_inicio', 'SPEI where the loss starts (moderate drought)', { step: 0.1 })}
    ${cvCampoNumero('adv.spei_max', 'SPEI of maximum loss (very extreme drought)', { step: 0.1 })}
    ${cvCampoNumero('adv.perdida_max_sequia', 'Maximum loss (share of water-dependent revenue)', { min: 0, max: 1, step: 0.01 })}
    ${cvCampoNumero('adv.wsi_ref', 'WSI of high stress (multiplier reference)', { min: 0.05, step: 0.05 })}
    <div class="grid grid-cols-2 gap-2">
      <div>${cvCampoNumero('adv.wsi_min', 'Minimum WSI multiplier', { min: 0, step: 0.05 })}</div>
      <div>${cvCampoNumero('adv.wsi_max', 'Maximum WSI multiplier', { min: 0.5, step: 0.25 })}</div>
    </div>
    <h4 class="cv-h4">Climate VaR</h4>
    ${cvCampoNumero('adv.anio_base', 'Base year (today)', { min: 2000, max: 2100, step: 1 })}
    <h4 class="cv-h4">${t('Calibration with history')}</h4>
    ${cvCampoNumero('adv.k_credibilidad', 'Years of history that weigh 50% (k)', { min: 1, step: 1 })}
    <div class="grid grid-cols-2 gap-2">
      <div>${cvCampoNumero('adv.factor_min', 'Minimum factor per channel', { min: 0.01, step: 0.05 })}</div>
      <div>${cvCampoNumero('adv.factor_max', 'Maximum factor per channel', { min: 1, step: 0.5 })}</div>
    </div>
    <h4 class="cv-h4">${t('Dependence')}</h4>
    ${cvCampoSlider('adv.rho_clima', 'Spatial correlation of heat and drought between assets', 0, 1, 0.05)}
    ${cvCampoSlider('adv.lambda_calor_sequia', 'Heat and drought correlation (El Niño-type years)', 0, 1, 0.05)}
    ${cvCampoNumero('adv.n_sim', 'Number of simulations', { min: 1000, max: 50000, step: 5000 })}
    <button type="button" class="pt-btn mt-2" onclick="cvRestaurarAvanzado()"><i class="fa-solid fa-rotate-left text-[10px]"></i><span>${t('Restore recommended values')}</span></button>
  </div>`;
}

function cvRestaurarAvanzado() {
  cvState.params.adv = JSON.parse(JSON.stringify(CV_DEFAULTS.adv));
  cvState.params.agg = CV_DEFAULTS.agg;
  cvState.params.only_needed_vars = CV_DEFAULTS.only_needed_vars;
  renderCvForm();
}

/** Un solo manejador para todo el formulario */
function cvOnChange(e) {
  const el = e.target;
  if (el.dataset.list) {
    const path = el.dataset.list;
    const lista = [...document.querySelectorAll(`#cv-form [data-list="${path}"]:checked`)].map(x => x.value);
    cvSet(path, lista);
    renderCvForm();
    renderCvStatus();
    return;
  }
  const path = el.dataset.p;
  if (!path) return;
  let v;
  if (el.type === 'checkbox') v = el.checked;
  else if (el.type === 'number' || el.type === 'range') { v = parseFloat(el.value); if (!Number.isFinite(v)) return; }
  else v = el.value;
  if (path === 'alpha') v = parseFloat(v);
  cvSet(path, v);
  if (['apply_history', 'history_prices'].includes(path)) renderCvForm();
  renderCvStatus();
}
function cvOnInput(e) {
  const el = e.target;
  if (el.type !== 'range') return;
  const lbl = document.querySelector(`#cv-form [data-val="${el.dataset.p}"]`);
  if (lbl) lbl.textContent = el.value;
}

// -------------------------------------------------------------------------
// Estado y cálculo
// -------------------------------------------------------------------------
function cvValidar() {
  const errores = [];
  const { activos, incompletos } = cvResumenPortafolio();
  const estados = cvEstados();
  const p = cvState.params;
  if (!activos.length) errores.push(t('The portfolio has no assets.'));
  if (incompletos.length) errores.push(t('{n} assets are incomplete (see the portfolio table).', { n: incompletos.length }));
  const usuario = typeof cvSesion !== 'undefined' ? cvSesion.user : null;
  const max = usuario ? usuario.max_assets : (cvState.quota?.max_assets ?? 10);
  if (activos.length > max) errores.push(usuario
    ? t('The portfolio has {n} assets; the maximum is {m}.', { m: max, n: activos.length })
    : t('Without signing in you can calculate up to {m} assets; the portfolio has {n}.', { m: max, n: activos.length }));
  if (!estados.length) errores.push(t('Choose at least one warming level, or one scenario with a year.'));
  if (estados.length > CV_MAX_ESTADOS) errores.push(t('Too many climate states ({n}); the maximum is {m}.', { n: estados.length, m: CV_MAX_ESTADOS }));
  if (!(p.horizon_year > p.adv.anio_base)) errores.push(t('The horizon must be after the base year.'));
  return errores;
}

function renderCvStatus() {
  const box = document.getElementById('cv-status');
  if (!box) return;
  const q = cvState.quota;
  const errores = cvValidar();
  const { activos } = cvResumenPortafolio();
  const estados = cvEstados();
  const r = cvState.result;
  const seg = cvState.running ? Math.round((Date.now() - cvState.t0) / 1000) : 0;

  // Con sesión: tarjeta de la cuenta (session.js). Sin sesión: invitación a crear una cuenta (registro.js)
  const acceso = (typeof sesionTarjeta === 'function' && sesionTarjeta()) || (typeof rgTarjeta === 'function' ? rgTarjeta(q) : '');

  const resumen = `<div class="cv-card">
      <div class="cv-card-h"><i class="fa-solid fa-list-check text-blue-400"></i>${t('What will be calculated')}</div>
      <ul class="cv-ul">
        <li>${t('{n} assets', { n: activos.length })} · ${escapeHtml(ptMoneda())}</li>
        <li>${t('{n} climate states', { n: estados.length })}: ${escapeHtml(estados.map(e => e.label).join(', ') || '—')}</li>
        <li>${t('Baseline')}: ${escapeHtml(estados.find(e => e.id === cvState.params.base_state)?.label || '—')} · ${t('Horizon')} ${cvState.params.horizon_year} · ${t('Discount')} ${cvState.params.discount_pct}%</li>
        <li>${t('Loss history')}: ${ptHistorial() && cvState.params.apply_history ? escapeHtml(ptHistorial().name) : t('not used')}</li>
      </ul>
      ${errores.length ? `<div class="cv-warn mt-2">${errores.map(e => `<div><i class="fa-solid fa-triangle-exclamation"></i> ${escapeHtml(e)}</div>`).join('')}</div>` : ''}
    </div>`;

  let estado = cvState.aviso && !cvState.running ? `<div class="cv-card"><p class="cv-txt"><i class="fa-solid fa-circle-info text-blue-400"></i> ${escapeHtml(cvState.aviso)}</p></div>` : '';
  if (cvState.running) {
    estado += `<div class="cv-card cv-card-run"><div class="cv-card-h"><i class="fa-solid fa-spinner fa-spin text-blue-400"></i>${t('Calculating on the server…')}</div>
      <p class="cv-txt">${t('{s} s', { s: seg })} · ${t('Monte Carlo simulation of flood, heat and drought. Usually a few seconds; the first time a new scenario is used it can take longer.')}</p></div>`;
  } else if (cvState.error) {
    estado += `<div class="cv-card cv-card-err"><div class="cv-card-h"><i class="fa-solid fa-circle-exclamation text-rose-400"></i>${t('The calculation could not be completed')}</div>
      <p class="cv-txt">${escapeHtml(cvState.error)}</p></div>`;
  } else if (r) {
    const cvp = r.results?.climate_var?.portafolio;
    const filas = cvp ? cvp.data.map(f => Object.fromEntries(cvp.columns.map((c, i) => [c, f[i]]))) : [];
    estado += `<div class="cv-card cv-card-ok"><div class="cv-card-h"><i class="fa-solid fa-circle-check text-emerald-400"></i>${t('Calculation finished')}</div>
      <p class="cv-txt">${t('{a} assets · {e} climate states · {s} s', { a: r.meta.n_assets, e: r.meta.n_states, s: cvNum(r.meta.duration_ms / 1000, 1) })}</p>
      ${filas.length ? `<table class="cv-mini"><tr><th>${t('Scenario')}</th><th>Climate VaR</th><th>%</th></tr>${filas.map(f =>
        `<tr><td>${escapeHtml(escNombre(f.escenario))}</td><td>${cvNum(f.ClimateVaR, 0)}</td><td>${cvNum(f.ClimateVaR_pct, 2)}%</td></tr>`).join('')}</table>` : ''}
      <div class="flex flex-wrap gap-2 mt-2">
        <button type="button" class="cv-run !w-auto px-4" onclick="showPage('results')"><i class="fa-solid fa-chart-column text-[11px]"></i><span>${t('View results')}</span></button>
        <button type="button" class="pt-btn" onclick="cvDescargarZip()"><i class="fa-solid fa-file-zipper text-[10px]"></i><span>${t('Download CSV (ZIP)')}</span></button>
      </div>
      <p class="cv-help mt-2">${t('The values are illustrative: the model parameters are not yet calibrated for real decisions.')}</p></div>`;
  }
  box.innerHTML = estado + resumen + acceso;
}

async function cvActualizarCupo() {
  try {
    const res = await fetch(`${CVAR_API}/public/quota`);
    if (res.ok) cvState.quota = await res.json();
  } catch (e) { /* sin conexión: se intenta al calcular */ }
  renderCvStatus();
}

function cvCuerpo() {
  const p = cvState.params;
  const h = ptHistorial();
  const hist = h && p.apply_history ? h.text : null;
  return {
    assets_csv: portfolioCsv(),
    history_csv: hist,
    apply_history: !!hist,
    warming_levels: p.wls, scenarios: p.scenarios, years: p.years,
    base_state: p.base_state || null,
    horizon_year: Math.round(p.horizon_year), discount_pct: p.discount_pct, alpha: p.alpha,
    agg: p.agg, only_needed_vars: p.only_needed_vars,
    exclude_without_history: p.exclude_without_history,
    history_prices: p.history_prices, inflation_pct: p.inflation_pct,
    modes: hist ? p.modes : {},
    rcp_overrides: p.rcp_overrides || {},
    advanced: { ...p.adv, anio_base: Math.round(p.adv.anio_base), rp_cero: Math.round(p.adv.rp_cero), n_sim: Math.round(p.adv.n_sim), k_credibilidad: p.adv.k_credibilidad }
  };
}

async function cvCalcular() {
  if (cvState.running) return;
  const errores = cvValidar();
  if (errores.length) { cvState.error = errores.join(' '); renderCvStatus(); return; }
  // Con sesión: se calcula y se guarda en la cuenta del usuario (session.js)
  if (typeof cvSesion !== 'undefined' && cvSesion.user) return cvCalcularUsuario();
  return cvCalcularPublico();
}

/** Sin sesión: ruta pública (no se guarda nada) */
async function cvCalcularPublico() {
  cvState.aviso = null;
  cvState.running = true; cvState.error = null; cvState.t0 = Date.now();
  renderCvForm(); renderCvStatus();
  cvState.timer = setInterval(renderCvStatus, 1000);
  try {
    const res = await fetch(`${CVAR_API}/public/run`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cvCuerpo())
    });
    let data = null;
    try { data = await res.json(); } catch (e) { /* respuesta sin JSON */ }
    if (!res.ok) {
      const d = data?.detail;
      if (res.status === 429 && d?.code === 'daily_limit') throw new Error(t('You reached the {l} calculations of today. Sign in to keep calculating, or come back tomorrow.', { l: d.limit }));
      if (res.status === 429) throw new Error(t('Too many calculations in a minute. Wait a moment and try again.'));
      if (res.status === 503) throw new Error(t('The server is busy with other calculations. Try again in a minute.'));
      if (res.status === 422) throw new Error(d?.message || (Array.isArray(d) ? d.map(x => x.msg).join('; ') : t('Some input is not valid.')));
      throw new Error(t('Server error ({s}). Try again in a few minutes.', { s: res.status }));
    }
    cvState.result = {
      results: data.results, zipB64: data.csv_zip_b64,
      meta: { duration_ms: data.duration_ms, engine_version: data.engine_version, data_version: data.data_version,
              n_assets: state.assets.filter(a => a.enabled).length, n_states: cvEstados().length,
              params: JSON.parse(JSON.stringify(cvState.params)), currency: ptState.currency, when: new Date(), saved: data.saved,
              coords: state.assets.filter(a => a.enabled).map(a => ({ activo: String(a.name).trim(), lat: +a.lat, lon: +a.lng })) }
    };
    if (cvState.quota) { cvState.quota.remaining = data.remaining_today; cvState.quota.used = cvState.quota.limit - data.remaining_today; }
    if (typeof renderResultados === 'function') renderResultados();
    if (typeof renderGuia === 'function') renderGuia();
  } catch (e) {
    cvState.error = e.message === 'Failed to fetch' ? t('Could not reach the server. Check your connection and try again.') : e.message;
  } finally {
    clearInterval(cvState.timer);
    cvState.running = false;
    renderCvForm(); renderCvStatus();
  }
}

function cvDescargarZip() {
  const r = cvState.result;
  if (!r?.zipB64) return;
  const bin = atob(r.zipB64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
  const a = document.createElement('a');
  a.href = url; a.download = `climate_var_${new Date().toISOString().slice(0, 10)}.zip`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Se llama al abrir la pestaña: el portafolio o el historial pueden haber cambiado */
function cvAlMostrar() {
  renderCvForm();
  renderCvStatus();
  if (!cvState.quota) cvActualizarCupo();
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('cv-form');
  if (form) { form.addEventListener('change', cvOnChange); form.addEventListener('input', cvOnInput); }
  if (currentPage === 'climate-var') cvAlMostrar();
});

// -------------------------------------------------------------------------
// Ancho ajustable de las tres columnas (Calculate Climate VaR | Exposure Metrics | Calculation)
// Se arrastran los divisores; doble clic vuelve a los anchos iniciales. Se guarda como fracción del ancho.
// -------------------------------------------------------------------------
const CV_W_KEY = 'ace-cv-cols';
const CV_MIN = { form: 300, metr: 360, calc: 280 };

function cvColsDefecto(W) {
  const form = Math.min(440, W * 0.3);
  return { form, calc: (W - form - 24) / 2 };
}

function cvColsAplicar(form, calc, guardar = false) {
  const row = document.getElementById('cv-row'), cf = document.getElementById('cv-col-form'), cc = document.getElementById('cv-col-calc');
  if (!row || !cf || !cc) return;
  const W = row.clientWidth;
  if (!W) return;
  const libre = W - 24;   // dos divisores de 12 px
  form = Math.max(CV_MIN.form, Math.min(form, libre - CV_MIN.metr - CV_MIN.calc));
  calc = Math.max(CV_MIN.calc, Math.min(calc, libre - CV_MIN.metr - form));
  cf.style.width = `${Math.round(form)}px`;
  cc.style.flex = `0 0 ${Math.round(calc)}px`;
  row.dataset.f = (form / W).toFixed(4);
  row.dataset.c = (calc / W).toFixed(4);
  if (guardar) storageSet(CV_W_KEY, JSON.stringify({ f: +row.dataset.f, c: +row.dataset.c }));
}

function cvColsRestaurar() {
  const row = document.getElementById('cv-row');
  if (!row || !row.clientWidth) return;
  const W = row.clientWidth;
  let g = null;
  try { g = JSON.parse(storageGet(CV_W_KEY) || 'null'); } catch (e) { g = null; }
  if (g && g.f > 0 && g.c > 0) cvColsAplicar(g.f * W, g.c * W);
  else { const d = cvColsDefecto(W); cvColsAplicar(d.form, d.calc); }
}

function initCvColumnas() {
  const row = document.getElementById('cv-row');
  if (!row) return;
  const cf = () => document.getElementById('cv-col-form').getBoundingClientRect();
  const cc = () => document.getElementById('cv-col-calc').getBoundingClientRect();
  [['cv-split-1', 'form'], ['cv-split-2', 'calc']].forEach(([id, lado]) => {
    const sp = document.getElementById(id);
    if (!sp) return;
    sp.title = t('Drag to resize · double-click to reset');
    sp.addEventListener('pointerenter', () => { sp.title = t('Drag to resize · double-click to reset'); });
    const mover = e => {
      const r = row.getBoundingClientRect();
      if (lado === 'form') cvColsAplicar(e.clientX - r.left - 6, cc().width);
      else cvColsAplicar(cf().width, r.right - e.clientX - 6);
    };
    sp.addEventListener('pointerdown', e => {
      e.preventDefault();
      sp.setPointerCapture(e.pointerId);
      sp.classList.add('cv-drag'); row.classList.add('cv-resizing');
      sp.addEventListener('pointermove', mover);
    });
    const soltar = () => {
      if (!sp.classList.contains('cv-drag')) return;
      sp.classList.remove('cv-drag'); row.classList.remove('cv-resizing');
      sp.removeEventListener('pointermove', mover);
      cvColsAplicar(cf().width, cc().width, true);
    };
    sp.addEventListener('pointerup', soltar);
    sp.addEventListener('pointercancel', soltar);
    sp.addEventListener('dblclick', () => { storageSet(CV_W_KEY, ''); const d = cvColsDefecto(row.clientWidth); cvColsAplicar(d.form, d.calc); });
    sp.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const paso = e.key === 'ArrowRight' ? 24 : -24;
      if (lado === 'form') cvColsAplicar(cf().width + paso, cc().width, true);
      else cvColsAplicar(cf().width, cc().width - paso, true);
    });
  });
  // Al abrir la pestaña (antes estaba oculta, sin ancho) y al cambiar el tamaño de la ventana
  if (window.ResizeObserver) {
    let ultimo = 0;
    new ResizeObserver(() => { const W = row.clientWidth; if (W && W !== ultimo) { ultimo = W; cvColsRestaurar(); } }).observe(row);
  } else window.addEventListener('resize', cvColsRestaurar);
}
document.addEventListener('DOMContentLoaded', initCvColumnas);
