// =========================================================================
// ACE · REPORTE DE CLIMATE VAR POR CORREO (usuarios con sesión)
// En Resultados, encima de todo: "Enviar a mi correo". El servidor arma el reporte con la
// corrida GUARDADA y lo manda solo al correo de la cuenta (resumen + ZIP de CSV adjunto).
// El acceso general no lo ve: sigue con las descargas de siempre.
// =========================================================================

const RP_TXT = {
  en: {
    titulo: 'Receive this report by email', texto: 'Summary of the results and all the CSV files (ZIP) to {c}.',
    enviar: 'Send to my email', enviando: 'Sending…',
    ok: 'Sent to {c}. Check your inbox in a few minutes.', quedan: 'Reports left today: {n}.',
    limite: 'You reached the limit of {n} reports per day. Try again tomorrow.',
    ocupado: 'Too many reports in a short time. Wait a minute and try again.',
    sesion: 'Your session expired. Sign in again to send the report.',
    error: 'The report could not be sent right now. Try again in a few minutes.'
  },
  es: {
    titulo: 'Reciba este reporte por correo', texto: 'Resumen de los resultados y todos los archivos CSV (ZIP) a {c}.',
    enviar: 'Enviar a mi correo', enviando: 'Enviando…',
    ok: 'Enviado a {c}. Revise su bandeja de entrada en unos minutos.', quedan: 'Reportes disponibles hoy: {n}.',
    limite: 'Llegó al límite de {n} reportes por día. Intente de nuevo mañana.',
    ocupado: 'Demasiados reportes en poco tiempo. Espere un minuto e intente de nuevo.',
    sesion: 'Su sesión venció. Inicie sesión de nuevo para enviar el reporte.',
    error: 'No se pudo enviar el reporte en este momento. Intente de nuevo en unos minutos.'
  },
  pt: {
    titulo: 'Receba este relatório por e-mail', texto: 'Resumo dos resultados e todos os arquivos CSV (ZIP) para {c}.',
    enviar: 'Enviar para meu e-mail', enviando: 'Enviando…',
    ok: 'Enviado para {c}. Verifique sua caixa de entrada em alguns minutos.', quedan: 'Relatórios disponíveis hoje: {n}.',
    limite: 'Você atingiu o limite de {n} relatórios por dia. Tente novamente amanhã.',
    ocupado: 'Muitos relatórios em pouco tempo. Aguarde um minuto e tente novamente.',
    sesion: 'Sua sessão expirou. Entre novamente para enviar o relatório.',
    error: 'Não foi possível enviar o relatório agora. Tente novamente em alguns minutos.'
  }
};
const rpT = (k, v) => { let s = (RP_TXT[currentLang] || RP_TXT.en)[k] ?? RP_TXT.en[k]; if (v) s = s.replace(/\{(\w+)\}/g, (m, x) => escapeHtml(String(v[x] ?? m))); return s; };

// Estado del envío por corrida: { run_id, fase: 'listo'|'enviando'|'ok'|'error', clave, n }
const RP = { run_id: null, fase: 'listo', clave: '', n: null };

/** ¿Se puede ofrecer el envío? Solo con sesión y con un cálculo guardado en la cuenta */
function rpDisponible() {
  const m = cvState.result?.meta;
  return typeof cvSesion !== 'undefined' && !!cvSesion.user?.email && !!m?.saved && !!m?.run_id;
}

function rpBarra() {
  if (!rpDisponible()) return '';
  const runId = cvState.result.meta.run_id;
  if (RP.run_id !== runId) Object.assign(RP, { run_id: runId, fase: 'listo', clave: '', n: null });
  const correo = cvSesion.user.email;
  const estado = RP.fase === 'ok'
    ? `<span class="rp-ok"><i class="fa-solid fa-circle-check"></i> ${rpT('ok', { c: correo })}${RP.n != null ? ' ' + rpT('quedan', { n: RP.n }) : ''}</span>`
    : RP.fase === 'error' ? `<span class="rp-mal"><i class="fa-solid fa-circle-exclamation"></i> ${rpT(RP.clave, { n: RP.n })}</span>` : '';
  return `<div id="rp-barra" class="rp-barra">
      <div class="rp-ico"><i class="fa-solid fa-envelope-open-text"></i></div>
      <div class="rp-txt"><b>${rpT('titulo')}</b><span>${rpT('texto', { c: correo })}</span>${estado}</div>
      <button type="button" class="rp-btn" onclick="rpEnviar()" ${RP.fase === 'enviando' ? 'disabled' : ''}>
        ${RP.fase === 'enviando' ? `<i class="fa-solid fa-spinner fa-spin"></i> ${rpT('enviando')}` : `<i class="fa-solid fa-paper-plane"></i> ${rpT('enviar')}`}</button>
    </div>`;
}

/** Repinta solo la barra (sin volver a dibujar las gráficas de Resultados) */
function rpPintar() {
  const b = document.getElementById('rp-barra');
  if (!b) return;
  const html = rpBarra();
  if (html) b.outerHTML = html; else b.remove();
}

async function rpEnviar() {
  if (!rpDisponible() || RP.fase === 'enviando') return;
  const runId = cvState.result.meta.run_id;
  Object.assign(RP, { run_id: runId, fase: 'enviando', clave: '' });
  rpPintar();
  try {
    const r = await meFetch(`/runs/${runId}/email`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang: currentLang, currency: cvState.result.meta.currency || (typeof ptMoneda === 'function' ? ptMoneda() : '') })
    });
    let d = null;
    try { d = await r.json(); } catch (e) { /* sin JSON */ }
    if (r.ok && d?.ok) Object.assign(RP, { fase: 'ok', n: d.remaining ?? null });
    else if (r.status === 429) Object.assign(RP, { fase: 'error', clave: d?.reason === 'daily_limit' ? 'limite' : 'ocupado', n: d?.limit ?? 5 });
    else Object.assign(RP, { fase: 'error', clave: 'error' });
  } catch (e) {
    Object.assign(RP, { fase: 'error', clave: e instanceof SesionPerdida ? 'sesion' : 'error' });
  }
  if (RP.run_id === runId) rpPintar();
}

// La barra va arriba de Resultados; se agrega sin cambiar results.js
(function () {
  const original = window.renderResultados;
  if (typeof original !== 'function') return;
  window.renderResultados = function () {
    const r = original.apply(this, arguments);
    const body = document.getElementById('rs-body');
    const html = rpBarra();
    if (body && html && cvState.result) body.insertAdjacentHTML('afterbegin', html);
    return r;
  };
})();
