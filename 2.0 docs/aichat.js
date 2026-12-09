// =========================================================================
// AI & REPORTS · CONVERSACIÓN CON EL ASISTENTE DE LA PLATAFORMA
// -------------------------------------------------------------------------
// El usuario conversa; por dentro, cada mensaje pasa por los 4 agentes del servidor
// (entender, reunir, responder, entregar). La IA solo usa la base de conocimiento
// (carpeta "6.0 Knowledge base") y el resumen de lo que el usuario tiene en pantalla.
// Sin sesión, la conversación vive solo en esta página: al recargar se pierde.
// Reemplaza el flujo anterior de 4 pasos (executeCurrentStep / renderAgentIntro).
// =========================================================================

const CHAT = {
  conv: 'c-' + Math.random().toString(36).slice(2, 12),
  mensajes: [],          // { role: 'user'|'assistant', text, msg_id?, sources?, kind? }
  ocupado: false,
  vivo: null             // mensaje en curso, para la traza en vivo de la gobernanza
};

const CH_TXT = {
  en: {
    hola: 'Hello! I am the assistant of the platform.',
    intro: 'Ask me about your portfolio, the Climate VaR, the results and charts, the Geovisor, the data sources or how to do something on the platform. I answer only with the platform’s information and tell you where it comes from.',
    online: 'Answers are written by an open-source model on SEI’s server, using the platform’s documentation and the data you have on screen. SEI specialists review them.',
    offline: 'The assistant is not available right now. Try again in a few minutes.',
    sinSesion: 'Without signing in, this conversation is lost when you reload the page.',
    ejemplos: ['What is the Climate VaR?', 'How do I upload my portfolio?', 'Explain my results in simple words.'],
    pensando: 'Looking in the platform…', fuentes: 'Sources', util: 'Useful', noUtil: 'Not useful',
    gracias: 'Thank you. Your opinion goes to the SEI review.',
    error: 'The assistant could not answer (the server is not available). Try again in a moment.',
    limite: 'Too many questions in a short time. Please wait a minute and try again.',
    placeholder: 'Ask about your portfolio, your results or how to use the platform…',
    conversacion: 'Conversation'
  },
  es: {
    hola: '¡Hola! Soy el asistente de la plataforma.',
    intro: 'Pregúnteme por su portafolio, el Climate VaR, los resultados y gráficos, el Geovisor, las fuentes de datos o cómo hacer algo en la plataforma. Respondo solo con la información de la plataforma y le digo de dónde sale.',
    online: 'Las respuestas las escribe un modelo abierto en el servidor de SEI, con la documentación de la plataforma y los datos que tiene en pantalla. Los especialistas de SEI las revisan.',
    offline: 'El asistente no está disponible en este momento. Intente de nuevo en unos minutos.',
    sinSesion: 'Sin iniciar sesión, esta conversación se pierde al recargar la página.',
    ejemplos: ['¿Qué es el Climate VaR?', '¿Cómo subo mi portafolio?', 'Explíqueme mis resultados en palabras sencillas.'],
    pensando: 'Buscando en la plataforma…', fuentes: 'Fuentes', util: 'Útil', noUtil: 'No fue útil',
    gracias: 'Gracias. Su opinión llega a la revisión de SEI.',
    error: 'El asistente no pudo responder (el servidor no está disponible). Intente de nuevo en un momento.',
    limite: 'Demasiadas preguntas en poco tiempo. Espere un minuto e intente de nuevo.',
    placeholder: 'Pregunte por su portafolio, sus resultados o cómo usar la plataforma…',
    conversacion: 'Conversación'
  },
  pt: {
    hola: 'Olá! Sou o assistente da plataforma.',
    intro: 'Pergunte sobre seu portfólio, o Climate VaR, os resultados e gráficos, o Geovisor, as fontes de dados ou como fazer algo na plataforma. Respondo apenas com as informações da plataforma e digo de onde elas vêm.',
    online: 'As respostas são escritas por um modelo aberto no servidor do SEI, com a documentação da plataforma e os dados que você tem na tela. Os especialistas do SEI as revisam.',
    offline: 'O assistente não está disponível no momento. Tente novamente em alguns minutos.',
    sinSesion: 'Sem entrar, esta conversa se perde ao recarregar a página.',
    ejemplos: ['O que é o Climate VaR?', 'Como carrego meu portfólio?', 'Explique meus resultados em palavras simples.'],
    pensando: 'Procurando na plataforma…', fuentes: 'Fontes', util: 'Útil', noUtil: 'Não foi útil',
    gracias: 'Obrigado. Sua opinião vai para a revisão do SEI.',
    error: 'O assistente não conseguiu responder (o servidor não está disponível). Tente novamente em um momento.',
    limite: 'Perguntas demais em pouco tempo. Espere um minuto e tente novamente.',
    placeholder: 'Pergunte sobre seu portfólio, seus resultados ou como usar a plataforma…',
    conversacion: 'Conversa'
  }
};
const chT = k => (CH_TXT[currentLang] || CH_TXT.en)[k] ?? CH_TXT.en[k];

// -------------------------------------------------------------------------
// Resumen de lo que el usuario tiene en pantalla (lo único de sus datos que ve la IA)
// -------------------------------------------------------------------------
function chatResumen() {
  const L = [];
  const pag = { portfolio: 'Portfolio', 'climate-var': 'Climate VaR', results: 'Results', maps: 'Geovisor', ai: 'AI & Reports', guide: 'User guide & help' };
  L.push(`CURRENT TAB: ${t(pag[currentPage] || 'AI & Reports')}`);
  L.push(`SIGNED IN: ${typeof cvSesion !== 'undefined' && cvSesion.user ? 'yes' : 'no (nothing is saved when the page is reloaded)'}`);

  // Portafolio
  const rep = nombresRepetidos();
  const activos = state.assets.filter(a => a.enabled);
  const listos = activos.filter(a => activoListoCvar(a, rep));
  L.push(`PORTFOLIO: ${activos.length} assets, ${listos.length} ready for the Climate VaR, currency: ${ptMoneda()}`);
  if (activos.length) {
    L.push('ASSETS (name | typology | replacement value | annual revenue | status):');
    activos.slice(0, 25).forEach(a => {
      const errores = PT_COLS.map(c => [c, errorCelda(a, c, rep)]).filter(([, e]) => e);
      const at = a.attrs || {};
      L.push(`- ${a.name} | ${at.tipologia ? tipNombre(at.tipologia) : '—'} | ${at.valor_reposicion != null ? rsFmt(at.valor_reposicion) : '—'} | ${at.ingresos_anuales != null ? rsFmt(at.ingresos_anuales) : '—'} | ` +
        (errores.length ? 'incomplete: ' + errores.map(([c, e]) => `${t(c.label)} (${e})`).join(', ') : 'ready'));
    });
    if (activos.length > 25) L.push(`- … and ${activos.length - 25} more`);
  }
  const hf = ptState.historyFile, hm = ptState.historyManual || [];
  L.push(`LOSS HISTORY: ${hf ? `file "${hf.name}" with ${hf.rows} rows` : 'no file'}${hm.length ? `, ${hm.length} rows added by hand` : ''}`);

  // Parámetros del Climate VaR
  const p = cvState.params;
  const alphaTxt = { 0.9: '1 in 10 (90%)', 0.95: '1 in 20 (95%)', 0.99: '1 in 100 (99%)' }[p.alpha] || String(p.alpha);
  L.push(`CLIMATE VAR SETTINGS: warming levels ${p.wls.map(w => `+${w} °C`).join(', ') || '—'}; scenarios ${p.scenarios.map(escNombre).join('; ') || '—'}; ` +
    `reference years ${p.years.join(', ') || '—'}; horizon ${p.horizon_year}; real discount rate ${rsFmt(p.discount_pct, 1)}%; worst years ${t(alphaTxt)}`);

  // Resultados
  const r = cvState.result?.results;
  if (!r) {
    L.push(cvState.running ? 'RESULTS: the Climate VaR is being calculated now.' : 'RESULTS: no Climate VaR has been calculated yet.');
    return L.join('\n');
  }
  const mon = cvState.result?.meta?.currency || ptMoneda();
  L.push(`RESULTS (currency ${mon}):`);
  const cv = r.climate_var;
  if (cv) {
    const pf = rsFilas(cv.portafolio);
    pf.forEach(f => L.push(`- Climate VaR ${escNombre(f.escenario)} (${f.anio_base}–${f.anio_horizonte}, discount ${rsFmt(f.tasa_descuento * 100, 1)}%): ${rsFmt(f.ClimateVaR)} = ${rsFmt(f.ClimateVaR_pct, 2)}% of the portfolio value ${rsFmt(f.valor_total)}`));
    const am = rsFilas(cv.por_amenaza);
    pf.forEach(f => {
      const filas = am.filter(x => x.escenario === f.escenario);
      if (filas.length) L.push(`- Climate VaR by hazard, ${escNombre(f.escenario)}: ` + filas.map(x => `${rsAmenaza(x.amenaza)} ${rsFmt(x.ClimateVaR)}`).join('; '));
    });
    const pa = rsFilas(cv.por_activo);
    pf.forEach(f => {
      const top = pa.filter(x => x.escenario === f.escenario).sort((a, b) => b.ClimateVaR - a.ClimateVaR).slice(0, 5);
      if (top.length) L.push(`- Assets with the highest Climate VaR, ${escNombre(f.escenario)}: ` + top.map(x => `${x.activo} ${rsFmt(x.ClimateVaR)} (${rsFmt(x.ClimateVaR_pct_valor, 2)}% of its value)`).join('; '));
    });
    const am2 = rsFilas(cv.ano_malo);
    pf.forEach(f => {
      const filas = am2.filter(x => x.escenario === f.escenario);
      if (filas.length) L.push(`- Bad year (${t(alphaTxt)}), ${escNombre(f.escenario)}: ` + filas.map(x => `${x.anio}: ${rsFmt(x.perdida_ano_malo)} (${rsFmt(x.ano_malo_pct_valor, 2)}% of value; expected annual loss ${rsFmt(x.perdida_esperada_anual)})`).join('; '));
    });
    const hz = rsFilas(cv.horizontes).filter(x => Math.abs(x.tasa_descuento_pct - 5) < 1e-9);
    if (hz.length) L.push('- Short-term reading at 5%: ' + hz.map(x => `${escNombre(x.escenario)} ${x.horizonte_anos} years: average ${rsFmt(x.ClimateVaR_promedio)} (today’s loss maintained ${rsFmt(x.perdida_de_hoy_mantenida)}, climate contribution ${rsFmt(x.aporte_del_clima)})`).join('; '));
  } else {
    L.push('- Climate VaR: not available (choose NGFS scenarios with reference years and a horizon after the base year).');
  }
  const pt = rsFilas(r.portafolio);
  if (pt.length) L.push('- Loss in one year by climate (expected / bad year / average of bad years): ' + pt.map(x => `${rsEstado(x.estado, r)}: ${rsFmt(x.EAL)} / ${rsFmt(x.VaR_anual)} / ${rsFmt(x.Cola_anual)}`).join('; '));
  const cal = rsFilas(r.calibracion);
  if (cal.length) L.push('- Calibration with the history: ' + cal.map(x => `${rsAmenaza(x.canal)}: ${x.anos_historia} years, factor ${rsFmt(x.factor_aplicado, 2)}, ${lbValor('modo_efectivo', x.modo_efectivo, r)}${x.incluido_en_total ? '' : ', left out of the total'}`).join('; '));
  else L.push('- Calibration: no loss history, the figures come only from the illustrative curves by typology.');
  (r.avisos_historial || []).forEach(a => L.push(`- Notice: ${lbMotor(a)}`));
  const txt = L.join('\n');
  return txt.length > 11500 ? txt.slice(0, 11500) : txt;
}

// -------------------------------------------------------------------------
// Pantalla del chat
// -------------------------------------------------------------------------
function chatHtmlRespuesta(s) {
  return escapeHtml(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
}

function renderAgentIntro() {   // reemplaza la bienvenida del flujo anterior
  const body = chatBody();
  if (!body) return;
  if (CHAT.mensajes.length) { chatPintar(); return; }
  body.innerHTML = `
    <div class="flex gap-2.5">
      <div class="w-7 h-7 rounded-lg border border-sky-500/40 bg-sky-950/60 flex items-center justify-center shrink-0"><i class="fa-solid fa-robot text-sky-400 text-xs"></i></div>
      <div class="ch-burbuja">
        <p class="font-bold ch-fuerte">${chT('hola')}</p>
        <p>${chT('intro')}</p>
        <p class="ch-nota ${aceApi.online ? 'ch-ok' : ''}">${aceApi.online ? '<i class="fa-solid fa-circle-check"></i> ' + chT('online') : chT('offline')}</p>
        ${typeof cvSesion !== 'undefined' && cvSesion.user ? '' : `<p class="ch-nota"><i class="fa-solid fa-circle-info"></i> ${chT('sinSesion')}</p>`}
        <div class="flex flex-col gap-1.5 pt-1">
          ${chT('ejemplos').map((q, i) => `<button type="button" onclick="chatEjemplo(${i})" class="ch-ejemplo"><i class="fa-regular fa-lightbulb text-amber-400 mr-1"></i>${escapeHtml(q)}</button>`).join('')}
        </div>
      </div>
    </div>`;
  const input = document.getElementById('user-chat-input');
  if (input) input.placeholder = chT('placeholder');
}

function chatEjemplo(i) { chatEnviar(chT('ejemplos')[i]); }
function executeCurrentStep() { chatEnviar(); }   // el campo de texto y el botón Enviar llaman a esta función

function chatPintar() {
  const body = chatBody();
  if (!body) return;
  if (!CHAT.mensajes.length) { renderAgentIntro(); return; }
  body.innerHTML = CHAT.mensajes.map(m => m.role === 'user'
    ? `<div class="flex justify-end"><div class="ch-usuario">${escapeHtml(m.text)}</div></div>`
    : `<div class="flex gap-2.5">
        <div class="w-7 h-7 rounded-lg border border-sky-500/40 bg-sky-950/60 flex items-center justify-center shrink-0"><i class="fa-solid fa-robot text-sky-400 text-xs"></i></div>
        <div class="ch-burbuja">
          ${m.pensando ? `<p class="ch-nota"><i class="fa-solid fa-spinner fa-spin"></i> ${chT('pensando')}</p>` : `<p>${chatHtmlRespuesta(m.text)}</p>`}
          ${m.sources?.length ? `<div class="ch-fuentes"><span>${chT('fuentes')}:</span>${m.sources.map(s => `<span class="ch-fuente" title="${escapeHtml(s.origin || '')}">${escapeHtml(s.origin || s.title)}</span>`).join('')}</div>` : ''}
          ${m.msg_id ? `<div class="ch-opinion">${m.util == null
            ? `<button type="button" onclick="chatOpinion('${m.msg_id}', true)"><i class="fa-regular fa-thumbs-up"></i> ${chT('util')}</button><button type="button" onclick="chatOpinion('${m.msg_id}', false)"><i class="fa-regular fa-thumbs-down"></i> ${chT('noUtil')}</button>`
            : `<span class="ch-nota"><i class="fa-solid fa-check"></i> ${chT('gracias')}</span>`}</div>` : ''}
        </div>
      </div>`).join('');
  scrollChat();
}

// -------------------------------------------------------------------------
// Envío de un mensaje
// -------------------------------------------------------------------------
async function chatEnviar(texto) {
  if (CHAT.ocupado) return;
  const input = document.getElementById('user-chat-input');
  const msg = (texto || input?.value || '').trim().slice(0, 800);
  if (!msg) return;
  if (input) input.value = '';
  const historia = CHAT.mensajes.filter(m => !m.pensando && m.text).slice(-8).map(m => ({ role: m.role, text: m.text.slice(0, 1500) }));
  CHAT.mensajes.push({ role: 'user', text: msg });
  const espera = { role: 'assistant', pensando: true };
  CHAT.mensajes.push(espera);
  CHAT.ocupado = true;
  CHAT.vivo = { query: msg, inicio: new Date(), trace: null };
  chatPintar();
  if (typeof govVivo === 'function') govVivo();

  let res = null, error = null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 120000);
    const r = await fetch(`${ACE_API}/v1/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
      body: JSON.stringify({ conv_id: CHAT.conv, lang: currentLang, message: msg, history: historia, page: currentPage, data: chatResumen() })
    });
    clearTimeout(timer);
    if (r.status === 429) error = chT('limite');
    else if (!r.ok) error = chT('error');
    else res = await r.json();
  } catch (e) {
    error = chT('error');
  }

  CHAT.ocupado = false;
  Object.assign(espera, { pensando: false, text: res ? res.answer : error, msg_id: res?.msg_id, sources: res?.sources || [], kind: res?.kind || 'error' });
  CHAT.vivo = { ...CHAT.vivo, trace: res?.trace || null, msg_id: res?.msg_id || null, kind: espera.kind, error: !res };
  chatPintar();
  if (res) chatGobernanza(res, msg);
  if (typeof govVivo === 'function') govVivo();
}

/** Registro para la gobernanza de este navegador (el mismo que lee /admin/ y el panel de AI & Reports) */
function chatGobernanza(res, pregunta, patch) {
  try {
    const all = JSON.parse(storageGet(HITL_KEY) || '[]').filter(x => x && x.id);
    let rec = all.find(x => x.id === res.msg_id);
    if (!rec) {
      rec = {
        id: res.msg_id, ts: new Date().toISOString(), lang: res.lang, origin: 'live', status: 'pending', tipo: 'chat',
        query: pregunta, answerHTML: chatHtmlRespuesta(res.answer).replace(/<br>/g, ' '), varName: CH_TXT[res.lang]?.conversacion || 'Conversation',
        variable: 'chat', unit: '', scenario: '—', horizons: ['—', '—'], ranking: [],
        kind: res.kind, flagsChat: res.flags || [], sources: res.sources || [], trace: res.trace || [], model: res.model,
        latency_ms: res.latency_ms, delivery: null, survey: null
      };
      all.unshift(rec);
    }
    if (patch) Object.assign(rec, patch);
    storageSet(HITL_KEY, JSON.stringify(all.slice(0, 50)));
    if (typeof govRefrescar === 'function') govRefrescar();
  } catch (e) { /* la conversación sigue aunque no se pueda guardar el registro */ }
}

async function chatOpinion(msgId, util) {
  const m = CHAT.mensajes.find(x => x.msg_id === msgId);
  if (!m || m.util != null) return;
  m.util = util;
  chatPintar();
  chatGobernanza({ msg_id: msgId }, '', { survey: { rating: null, useful: util } });
  try {
    await fetch(`${ACE_API}/v1/chat/${encodeURIComponent(msgId)}/feedback`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ useful: util })
    });
  } catch (e) { /* sin conexión: la opinión queda en la gobernanza de este navegador */ }
}

// Al cambiar de idioma, los textos fijos del chat cambian; los mensajes quedan como se escribieron
document.addEventListener('DOMContentLoaded', () => setTimeout(chatPintar, 0));
