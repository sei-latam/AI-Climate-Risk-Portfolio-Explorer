// =========================================================================
// ACE · USUARIOS CON SESIÓN (Cloudflare Access, aplicación "ACE usuarios": SEI y usuarios aprobados)
// Con sesión: el cálculo corre en el servidor y queda guardado a nombre del usuario (aunque cierre la página),
// se reusan los cálculos con las mismas entradas, al entrar se carga el último (portafolio, historial,
// opciones y resultados) y se pueden abrir, renombrar y borrar los guardados.
// Sin sesión: todo sigue igual (ruta pública, 10 activos, 10 cálculos al día, nada se guarda).
// Las consultas van por el mismo dominio de la página (/api/… → Worker → API), así la sesión viaja sola.
// =========================================================================
const CVAR_ME = '/api/cvar/me';

const cvSesion = { user: null, runs: [], verificando: false, poll: null };

const SS_TXT = {
  en: {
    con: 'Signed in', con_p: 'Your calculations are saved in your account (up to {m} assets) and keep running on the server even if you close the page.',
    guardados: 'Your saved calculations', ninguno: 'You have no saved calculations yet.', abrir: 'Open', renombrar: 'Rename', borrar: 'Delete',
    abierto: 'open', corriendo: 'running', error: 'error', viejo: 'previous version of the model',
    nombre: 'Name of this calculation:', confirmar: 'Delete the calculation “{n}”? This cannot be undone.',
    reusado: 'Same inputs as a saved calculation: its results were reused (nothing was recalculated).',
    guardado: 'Saved in your account.', cargado: 'Your last saved calculation was loaded: portfolio, history, options and results.',
    sesion_perdida: 'Your session expired. Sign in again to keep saving your calculations.',
    sin_nombre: 'Calculation of {f}', activos: '{n} assets', en_cola: 'Waiting for a free slot on the server…',
    err_corrida: 'The calculation could not be completed: {e}', interrumpida: 'it was interrupted (the server restarted)', ocupado: 'the server was busy for too long'
  },
  es: {
    con: 'Sesión iniciada', con_p: 'Sus cálculos se guardan en su cuenta (hasta {m} activos) y siguen en el servidor aunque cierre la página.',
    guardados: 'Sus cálculos guardados', ninguno: 'Todavía no tiene cálculos guardados.', abrir: 'Abrir', renombrar: 'Renombrar', borrar: 'Borrar',
    abierto: 'abierto', corriendo: 'calculando', error: 'error', viejo: 'versión anterior del modelo',
    nombre: 'Nombre de este cálculo:', confirmar: '¿Borrar el cálculo «{n}»? No se puede deshacer.',
    reusado: 'Mismas entradas que un cálculo guardado: se reusaron sus resultados (no se recalculó nada).',
    guardado: 'Guardado en su cuenta.', cargado: 'Se cargó su último cálculo guardado: portafolio, historial, opciones y resultados.',
    sesion_perdida: 'Su sesión venció. Inicie sesión de nuevo para seguir guardando sus cálculos.',
    sin_nombre: 'Cálculo del {f}', activos: '{n} activos', en_cola: 'Esperando un cupo libre en el servidor…',
    err_corrida: 'El cálculo no se pudo completar: {e}', interrumpida: 'se interrumpió (el servidor se reinició)', ocupado: 'el servidor estuvo ocupado demasiado tiempo'
  },
  pt: {
    con: 'Sessão iniciada', con_p: 'Seus cálculos ficam salvos na sua conta (até {m} ativos) e continuam no servidor mesmo se você fechar a página.',
    guardados: 'Seus cálculos salvos', ninguno: 'Você ainda não tem cálculos salvos.', abrir: 'Abrir', renombrar: 'Renomear', borrar: 'Apagar',
    abierto: 'aberto', corriendo: 'calculando', error: 'erro', viejo: 'versão anterior do modelo',
    nombre: 'Nome deste cálculo:', confirmar: 'Apagar o cálculo “{n}”? Não é possível desfazer.',
    reusado: 'Mesmas entradas de um cálculo salvo: seus resultados foram reutilizados (nada foi recalculado).',
    guardado: 'Salvo na sua conta.', cargado: 'Seu último cálculo salvo foi carregado: portfólio, histórico, opções e resultados.',
    sesion_perdida: 'Sua sessão expirou. Entre novamente para continuar salvando seus cálculos.',
    sin_nombre: 'Cálculo de {f}', activos: '{n} ativos', en_cola: 'Aguardando uma vaga livre no servidor…',
    err_corrida: 'O cálculo não pôde ser concluído: {e}', interrumpida: 'foi interrompido (o servidor reiniciou)', ocupado: 'o servidor ficou ocupado por tempo demais'
  }
};
const ssT = (k, v) => { let s = (SS_TXT[currentLang] || SS_TXT.en)[k] ?? SS_TXT.en[k]; if (v) s = s.replace(/\{(\w+)\}/g, (m, x) => v[x] ?? m); return s; };

class SesionPerdida extends Error {}

/** Consulta a la API con la sesión de Access (mismo dominio). Sin sesión, Access responde con una redirección. */
async function meFetch(path, opts = {}) {
  const r = await fetch(CVAR_ME + path, { credentials: 'same-origin', redirect: 'manual', cache: 'no-store', ...opts });
  if (r.type === 'opaqueredirect' || r.status === 401 || r.status === 403 || r.status === 0) {
    if (cvSesion.user) { cvSesion.user = null; cvState.aviso = ssT('sesion_perdida'); renderCvStatus(); }
    throw new SesionPerdida();
  }
  return r;
}

async function meJson(path, opts) {
  const r = await meFetch(path, opts);
  let d = null;
  try { d = await r.json(); } catch (e) { /* sin JSON */ }
  if (!r.ok) {
    const det = d?.detail;
    const err = new Error(det?.message || (typeof det === 'string' ? det : t('Server error ({s}). Try again in a few minutes.', { s: r.status })));
    err.status = r.status; err.code = det?.code;
    throw err;
  }
  return d;
}

/** Al cargar la página: ¿hay sesión? Si la hay, se cargan los cálculos guardados y el último */
async function sesionIniciar() {
  if (cvSesion.verificando) return;
  cvSesion.verificando = true;
  try {
    cvSesion.user = await meJson('');
  } catch (e) {
    cvSesion.user = null;
  } finally {
    cvSesion.verificando = false;
  }
  if (typeof govAcceso === 'function') govAcceso();   // panel de gobernanza de la IA (solo personal de SEI: staff)
  document.getElementById('admin-welcome-gov')?.classList.toggle('hidden', !cvSesion.user?.staff);
  if (!cvSesion.user) { renderCvStatus(); return; }
  // esperar a que el geovisor ponga el ejemplo inicial; así lo restaurado lo reemplaza y no se mezcla
  if (typeof geovisorListo !== 'undefined') await geovisorListo;
  // el encabezado muestra el correo aunque la identidad de /cdn-cgi no haya llegado
  if (typeof adminSession !== 'undefined' && !adminSession && typeof renderAdminSession === 'function') {
    adminSession = { email: cvSesion.user.email, ts: Date.now() };
    renderAdminSession();
  }
  await sesionListar();
  try {
    const { run } = await meJson('/runs/latest');
    if (run && !cvState.result && !cvState.running) {
      await sesionAplicar(run, true);
      if (run.status === 'done') cvState.aviso = ssT('cargado');
    }
  } catch (e) { /* sin último cálculo */ }
  renderCvStatus();
}

async function sesionListar() {
  try { cvSesion.runs = (await meJson('/runs?limit=20')).runs || []; } catch (e) { cvSesion.runs = []; }
  renderCvStatus();
}

/** Pone en la página una corrida guardada: portafolio, historial, opciones y (si terminó) resultados */
async function sesionAplicar(run, restaurar) {
  const req = run.request || {};
  if (restaurar && req.assets_csv) {
    parseCSVData(req.assets_csv, run.name || ssT('sin_nombre', { f: sesionFecha(run.created_at) }), { silent: true });
    ptState.historyManual = [];
    if (req.history_csv) {
      const filas = req.history_csv.replace(/\r/g, '').split('\n').filter(l => l.trim()).length - 1;
      ptState.historyFile = { name: t('Loss history') + ' · ' + (run.name || sesionFecha(run.created_at)), text: req.history_csv, rows: filas, unknownAssets: [] };
    } else {
      ptState.historyFile = null;
    }
    renderEstadoCargas();
    const p = cvState.params, d = CV_DEFAULTS;
    Object.assign(p, {
      wls: req.warming_levels || d.wls, scenarios: req.scenarios || d.scenarios, years: req.years || d.years,
      base_state: req.base_state || '', horizon_year: req.horizon_year ?? d.horizon_year, discount_pct: req.discount_pct ?? d.discount_pct,
      alpha: req.alpha ?? d.alpha, agg: req.agg || d.agg, only_needed_vars: !!req.only_needed_vars,
      apply_history: req.apply_history ?? true, exclude_without_history: req.exclude_without_history ?? true,
      history_prices: req.history_prices || d.history_prices, inflation_pct: req.inflation_pct ?? d.inflation_pct,
      modes: { ...d.modes, ...(req.modes || {}) }, rcp_overrides: { ...(req.rcp_overrides || {}) },
      adv: { ...d.adv, ...Object.fromEntries(Object.entries(req.advanced || {}).filter(([, v]) => v != null)) }
    });
  }
  cvState.runId = run.run_id;
  if (run.status === 'running') { sesionEsperar(run.run_id); return; }
  if (run.status === 'error') { cvState.error = ssT('err_corrida', { e: sesionError(run.error) }); cvState.result = null; sesionRefrescar(); return; }
  // terminado: resultados y ZIP de los CSV
  let zipB64 = null;
  try {
    const z = await meFetch(`/runs/${run.run_id}/csv`);
    if (z.ok) {
      const u8 = new Uint8Array(await z.arrayBuffer());
      let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
      zipB64 = btoa(s);
    }
  } catch (e) { /* sin ZIP: los resultados igual se muestran */ }
  cvState.error = null;
  cvState.result = {
    results: run.results, zipB64,
    meta: { duration_ms: run.duration_ms || 0, engine_version: run.engine_version, data_version: run.data_version,
            n_assets: run.n_assets, n_states: run.n_states, params: JSON.parse(JSON.stringify(cvState.params)),
            currency: ptState.currency, when: new Date(run.finished_at || run.created_at), saved: true,
            run_id: run.run_id, name: run.name, reused: !!run.reused,
            coords: state.assets.filter(a => a.enabled).map(a => ({ activo: String(a.name).trim(), lat: +a.lat, lon: +a.lng })) }
  };
  sesionRefrescar();
}

function sesionRefrescar() {
  renderCvForm(); renderCvStatus();
  if (typeof renderResultados === 'function') renderResultados();
  if (typeof renderGuia === 'function') renderGuia();
  if (currentPage === 'maps' && typeof renderMapas === 'function') renderMapas();
}

const sesionFecha = d => { try { return new Date(d).toLocaleString(currentLang === 'en' ? 'en-GB' : currentLang, { dateStyle: 'short', timeStyle: 'short' }); } catch (e) { return String(d || ''); } };
const sesionError = e => e === 'interrupted' ? ssT('interrumpida') : e === 'busy' ? ssT('ocupado') : e === 'internal_error' ? t('Server error ({s}). Try again in a few minutes.', { s: 500 }) : (e || '');

/** Cálculo con sesión: el servidor lo guarda; la página consulta cada 2 s hasta que termine */
async function cvCalcularUsuario() {
  cvState.running = true; cvState.error = null; cvState.aviso = null; cvState.t0 = Date.now();
  renderCvForm(); renderCvStatus();
  clearInterval(cvState.timer);
  cvState.timer = setInterval(renderCvStatus, 1000);
  try {
    const nombre = ptState.assetsFile?.name?.replace(/\.(csv|txt|geojson|json)$/i, '') || ssT('sin_nombre', { f: sesionFecha(new Date()) });
    const d = await meJson('/run', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...cvCuerpo(), name: nombre }) });
    if (d.reused) cvState.aviso = ssT('reusado');
    await sesionEsperar(d.run_id, d.reused);
  } catch (e) {
    clearInterval(cvState.timer); cvState.running = false;
    if (e instanceof SesionPerdida) return cvCalcularPublico();   // la sesión venció: se calcula sin guardar
    cvState.error = e.code === 'daily_limit' || e.status === 429 ? (e.message || t('Too many calculations in a minute. Wait a moment and try again.')) : e.message;
    renderCvForm(); renderCvStatus();
  }
}

/** Espera a que una corrida guardada termine (también si se abrió la página con una corrida en curso) */
async function sesionEsperar(runId, reusada = false) {
  cvState.running = true; cvState.runId = runId;
  if (!cvState.t0) cvState.t0 = Date.now();
  clearInterval(cvState.timer);
  cvState.timer = setInterval(renderCvStatus, 1000);
  renderCvForm(); renderCvStatus();
  try {
    for (;;) {
      const { run } = await meJson(`/runs/${runId}`);
      if (run.status !== 'running') {
        clearInterval(cvState.timer); cvState.running = false; cvState.t0 = 0;
        run.reused = reusada;
        await sesionAplicar(run, false);
        if (run.status === 'done' && !reusada) cvState.aviso = ssT('guardado');
        await sesionListar();
        return;
      }
      if (cvState.runId !== runId) return;   // se abrió otra
      await new Promise(res => setTimeout(res, 2000));
    }
  } catch (e) {
    clearInterval(cvState.timer); cvState.running = false; cvState.t0 = 0;
    if (!(e instanceof SesionPerdida)) cvState.error = e.message;
    renderCvForm(); renderCvStatus();
  }
}

async function sesionAbrir(runId) {
  if (cvState.running) return;
  try {
    const { run } = await meJson(`/runs/${runId}`);
    cvState.aviso = null;
    await sesionAplicar(run, true);
  } catch (e) { if (!(e instanceof SesionPerdida)) { cvState.error = e.message; renderCvStatus(); } }
}

async function sesionRenombrar(runId) {
  const r = cvSesion.runs.find(x => x.run_id === runId);
  const nuevo = prompt(ssT('nombre'), r?.name || '');
  if (nuevo == null) return;
  try {
    const d = await meJson(`/runs/${runId}/rename`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nuevo.slice(0, 120) }) });
    if (cvState.result?.meta?.run_id === runId) cvState.result.meta.name = d.name;
    await sesionListar();
  } catch (e) { if (!(e instanceof SesionPerdida)) { cvState.error = e.message; renderCvStatus(); } }
}

async function sesionBorrar(runId) {
  const r = cvSesion.runs.find(x => x.run_id === runId);
  if (!confirm(ssT('confirmar', { n: r?.name || runId.slice(0, 8) }))) return;
  try {
    await meJson(`/runs/${runId}`, { method: 'DELETE' });
    if (cvState.result?.meta?.run_id === runId) cvState.result.meta.saved = false;
    await sesionListar();
  } catch (e) { if (!(e instanceof SesionPerdida)) { cvState.error = e.message; renderCvStatus(); } }
}

/** Tarjeta de la sesión en la pestaña Climate VaR (reemplaza la de "Sin iniciar sesión") */
function sesionTarjeta() {
  const u = cvSesion.user;
  if (!u) return null;
  const abierto = cvState.result?.meta?.run_id;
  const filas = cvSesion.runs.map(r => {
    const est = r.status === 'running' ? `<span class="text-blue-400">${ssT('corriendo')}</span>`
      : r.status === 'error' ? `<span class="text-rose-400">${ssT('error')}</span>`
      : r.run_id === abierto ? `<span class="text-emerald-400">${ssT('abierto')}</span>` : '';
    return `<tr>
      <td class="ss-nom" title="${escapeHtml(r.name || '')}">${escapeHtml(r.name || ssT('sin_nombre', { f: sesionFecha(r.created_at) }))}
        <div class="cv-help">${escapeHtml(sesionFecha(r.created_at))} · ${ssT('activos', { n: r.n_assets })}${r.current_version ? '' : ` · ${ssT('viejo')}`} ${est}</div></td>
      <td class="ss-acc">
        <button type="button" class="pt-btn" onclick="sesionAbrir('${r.run_id}')" ${r.status === 'running' || cvState.running ? 'disabled' : ''}><i class="fa-solid fa-folder-open text-[10px]"></i>${ssT('abrir')}</button>
        <button type="button" class="pt-btn" onclick="sesionRenombrar('${r.run_id}')" title="${ssT('renombrar')}"><i class="fa-solid fa-pen text-[10px]"></i></button>
        <button type="button" class="pt-btn" onclick="sesionBorrar('${r.run_id}')" title="${ssT('borrar')}" ${r.status === 'running' ? 'disabled' : ''}><i class="fa-solid fa-trash-can text-[10px]"></i></button>
      </td></tr>`;
  }).join('');
  return `<div class="cv-card">
      <div class="cv-card-h"><i class="fa-solid fa-user-check text-emerald-400"></i>${ssT('con')} · <span class="font-mono text-[11px]">${escapeHtml(u.email)}</span></div>
      <p class="cv-txt">${ssT('con_p', { m: u.max_assets })}</p>
      <div class="cv-lbl mt-2">${ssT('guardados')}</div>
      ${filas ? `<table class="ss-tab">${filas}</table>` : `<p class="cv-help">${ssT('ninguno')}</p>`}
    </div>`;
}

document.addEventListener('DOMContentLoaded', () => { setTimeout(sesionIniciar, 300); });
