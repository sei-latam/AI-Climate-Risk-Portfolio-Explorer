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
    conversacion: 'Conversation',
    propuesta: 'Proposed action', confirmar: 'Confirm', cancelar: 'Cancel', hecho: 'Done', cancelado: 'Cancelled', noSePudo: 'It could not be done',
    a_go_to: 'Open the {x} tab', a_open_guide: 'Open “{x}” in User guide & help', a_load_example: 'Load the example portfolio (assets and loss history)',
    a_add_asset: 'Add the asset “{x}”', a_edit_asset: 'Change {f} of “{x}” to {v}', a_delete_asset: 'Delete the asset “{x}”',
    a_set_params: 'Change the Climate VaR settings: {x}', a_calculate: 'Calculate the Climate VaR', a_download: 'Download {x}', a_set_currency: 'Change the currency to {x}',
    p_scen: 'scenarios', p_hor: 'horizon', p_disc: 'discount', p_conf: 'confidence level',
    e_asset: 'there is no asset with that name', e_dup: 'there is already an asset with that name', e_scen: 'I did not recognise the scenario “{x}”',
    e_res: 'there are no results yet: calculate the Climate VaR first', e_file: 'that file is not in the results', e_coords: 'the coordinates are not valid',
    calculando: 'The calculation started in the Climate VaR tab.',
    g_metodo: 'How it is calculated', g_roles: 'Which variables enter the loss', g_tip: 'Typologies', g_estados: 'Climate states', g_expo: 'Exposure by asset', g_archivos: 'Data files',
    d_zip: 'all the results (ZIP)', d_portfolio: 'the portfolio results (CSV)', d_by_asset: 'the results by asset (CSV)', d_assumptions: 'the assumptions sheet (CSV)', d_horizons: 'the horizons table (CSV)', d_bad_year: 'the bad-year table (CSV)'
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
    conversacion: 'Conversación',
    propuesta: 'Acción propuesta', confirmar: 'Confirmar', cancelar: 'Cancelar', hecho: 'Hecho', cancelado: 'Cancelada', noSePudo: 'No se pudo hacer',
    a_go_to: 'Abrir la pestaña {x}', a_open_guide: 'Abrir «{x}» en Guía de usuario y ayuda', a_load_example: 'Cargar el portafolio de ejemplo (activos e historial de pérdidas)',
    a_add_asset: 'Agregar el activo «{x}»', a_edit_asset: 'Cambiar {f} de «{x}» a {v}', a_delete_asset: 'Borrar el activo «{x}»',
    a_set_params: 'Cambiar los parámetros del Climate VaR: {x}', a_calculate: 'Calcular el Climate VaR', a_download: 'Descargar {x}', a_set_currency: 'Cambiar la moneda a {x}',
    p_scen: 'escenarios', p_hor: 'horizonte', p_disc: 'descuento', p_conf: 'nivel de confianza',
    e_asset: 'no hay ningún activo con ese nombre', e_dup: 'ya existe un activo con ese nombre', e_scen: 'no reconocí el escenario «{x}»',
    e_res: 'todavía no hay resultados: calcule primero el Climate VaR', e_file: 'ese archivo no está en los resultados', e_coords: 'las coordenadas no son válidas',
    calculando: 'El cálculo empezó en la pestaña Climate VaR.',
    g_metodo: 'Cómo se calcula', g_roles: 'Qué variables entran en la pérdida', g_tip: 'Tipologías', g_estados: 'Estados climáticos', g_expo: 'Exposición por activo', g_archivos: 'Archivos de datos',
    d_zip: 'todos los resultados (ZIP)', d_portfolio: 'los resultados del portafolio (CSV)', d_by_asset: 'los resultados por activo (CSV)', d_assumptions: 'la hoja de supuestos (CSV)', d_horizons: 'la tabla de horizontes (CSV)', d_bad_year: 'la tabla del año malo (CSV)'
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
    conversacion: 'Conversa',
    propuesta: 'Ação proposta', confirmar: 'Confirmar', cancelar: 'Cancelar', hecho: 'Feito', cancelado: 'Cancelada', noSePudo: 'Não foi possível fazer',
    a_go_to: 'Abrir a aba {x}', a_open_guide: 'Abrir “{x}” em Guia do usuário e ajuda', a_load_example: 'Carregar o portfólio de exemplo (ativos e histórico de perdas)',
    a_add_asset: 'Adicionar o ativo “{x}”', a_edit_asset: 'Mudar {f} de “{x}” para {v}', a_delete_asset: 'Apagar o ativo “{x}”',
    a_set_params: 'Mudar os parâmetros do Climate VaR: {x}', a_calculate: 'Calcular o Climate VaR', a_download: 'Baixar {x}', a_set_currency: 'Mudar a moeda para {x}',
    p_scen: 'cenários', p_hor: 'horizonte', p_disc: 'desconto', p_conf: 'nível de confiança',
    e_asset: 'não há nenhum ativo com esse nome', e_dup: 'já existe um ativo com esse nome', e_scen: 'não reconheci o cenário “{x}”',
    e_res: 'ainda não há resultados: calcule primeiro o Climate VaR', e_file: 'esse arquivo não está nos resultados', e_coords: 'as coordenadas não são válidas',
    calculando: 'O cálculo começou na aba Climate VaR.',
    g_metodo: 'Como é calculado', g_roles: 'Quais variáveis entram na perda', g_tip: 'Tipologias', g_estados: 'Estados climáticos', g_expo: 'Exposição por ativo', g_archivos: 'Arquivos de dados',
    d_zip: 'todos os resultados (ZIP)', d_portfolio: 'os resultados do portfólio (CSV)', d_by_asset: 'os resultados por ativo (CSV)', d_assumptions: 'a planilha de premissas (CSV)', d_horizons: 'a tabela de horizontes (CSV)', d_bad_year: 'a tabela do ano ruim (CSV)'
  }
};
const chT = (k, v) => { let s = (CH_TXT[currentLang] || CH_TXT.en)[k] ?? CH_TXT.en[k]; if (v && typeof s === 'string') s = s.replace(/\{(\w+)\}/g, (m, x) => v[x] ?? m); return s; };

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

// Consultas al equipo: se ofrecen cuando el asistente no pudo responder o la respuesta no fue útil
function chatOfrecerContacto(m) {
  return typeof ctAbrir === 'function' && !m.pensando && (['out_of_scope', 'advice', 'failed', 'error'].includes(m.kind) || m.util === false);
}
function chatContactar(i) {
  const pregunta = CHAT.mensajes.slice(0, i).reverse().find(x => x.role === 'user')?.text || '';
  ctAbrir('chat', pregunta);
}

function chatEjemplo(i) { chatEnviar(chT('ejemplos')[i]); }
function executeCurrentStep() { chatEnviar(); }   // el campo de texto y el botón Enviar llaman a esta función

function chatPintar() {
  const body = chatBody();
  if (!body) return;
  if (!CHAT.mensajes.length) { renderAgentIntro(); return; }
  body.innerHTML = CHAT.mensajes.map((m, i) => m.role === 'user'
    ? `<div class="flex justify-end"><div class="ch-usuario">${escapeHtml(m.text)}</div></div>`
    : `<div class="flex gap-2.5">
        <div class="w-7 h-7 rounded-lg border border-sky-500/40 bg-sky-950/60 flex items-center justify-center shrink-0"><i class="fa-solid fa-robot text-sky-400 text-xs"></i></div>
        <div class="ch-burbuja">
          ${m.pensando ? `<p class="ch-nota"><i class="fa-solid fa-spinner fa-spin"></i> ${chT('pensando')}</p>` : `<p>${chatHtmlRespuesta(m.text)}</p>`}
          ${m.action ? chatTarjetaAccion(m) : ''}
          ${m.sources?.length ? `<div class="ch-fuentes"><span>${chT('fuentes')}:</span>${m.sources.map(s => `<span class="ch-fuente" title="${escapeHtml(s.origin || '')}">${escapeHtml(s.origin || s.title)}</span>`).join('')}</div>` : ''}
          ${m.msg_id ? `<div class="ch-opinion">${m.util == null
            ? `<button type="button" onclick="chatOpinion('${m.msg_id}', true)"><i class="fa-regular fa-thumbs-up"></i> ${chT('util')}</button><button type="button" onclick="chatOpinion('${m.msg_id}', false)"><i class="fa-regular fa-thumbs-down"></i> ${chT('noUtil')}</button>`
            : `<span class="ch-nota"><i class="fa-solid fa-check"></i> ${chT('gracias')}</span>`}</div>` : ''}
          ${chatOfrecerContacto(m) ? `<button type="button" class="ch-contacto" onclick="chatContactar(${i})"><i class="fa-solid fa-envelope"></i> ${ctT('chat_link')}</button>` : ''}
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
  if (res?.action) { espera.action = res.action; espera.estadoAccion = res.action.confirm ? 'pendiente' : 'ejecutando'; }
  chatPintar();
  if (res) chatGobernanza(res, msg, res.action ? { action: res.action, actionStatus: espera.estadoAccion } : null);
  if (typeof govVivo === 'function') govVivo();
  if (res?.action && !res.action.confirm) chatEjecutar(res.msg_id);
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

// -------------------------------------------------------------------------
// Acciones propuestas por la IA (las ejecuta esta página con los botones de la plataforma)
// -------------------------------------------------------------------------
const chNorm = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

const CH_GENERICAS = new Set(['planta', 'plant', 'activo', 'asset', 'ativo', 'the', 'el', 'la', 'de', 'del', 'do', 'da', 'o', 'a', 'of']);
const chPalabras = v => chNorm(v).split(/[^a-z0-9]+/).filter(w => w && !CH_GENERICAS.has(w));

/** Busca el activo por nombre: exacto, o por las palabras que lo distinguen ("Tolu plant" → "Planta Tolu") */
function chActivo(nombre) {
  const n = chNorm(nombre);
  const exacto = state.assets.find(a => chNorm(a.name) === n);
  if (exacto) return exacto;
  const pal = chPalabras(nombre);
  if (!pal.length) return null;
  const parecidos = state.assets.filter(a => { const pa = chPalabras(a.name); return pal.every(w => pa.some(x => x === w || x.startsWith(w) || w.startsWith(x))); });
  return parecidos.length === 1 ? parecidos[0] : null;
}

function chNombreNuevo() {
  const nombres = new Set(state.assets.map(a => chNorm(a.name)));
  let i = state.assets.length + 1;
  while (nombres.has(chNorm(`${t('Asset')} ${i}`))) i++;
  return `${t('Asset')} ${i}`;
}

function chEscenario(nombre) {
  const n = chNorm(nombre).replace(/^ngfs /, '');
  return CV_ESCENARIOS.find(e => [e.id, e.en, e.es, e.pt].some(x => chNorm(x).replace(/^ngfs /, '') === n))
    || CV_ESCENARIOS.find(e => [e.en, e.es, e.pt].some(x => { const y = chNorm(x).replace(/^ngfs /, ''); return n.length > 3 && (y.includes(n) || n.includes(y)); }));
}

function chatDescribir(a) {
  const x = a.args || {};
  const pag = { portfolio: 'Portfolio', 'climate-var': 'Climate VaR', results: 'Results', maps: 'Geovisor', ai: 'AI & Reports', guide: 'User guide & help' };
  switch (a.name) {
    case 'go_to': return chT('a_go_to', { x: t(pag[x.tab] || x.tab) });
    case 'open_guide': return chT('a_open_guide', { x: chT('g_' + x.panel) });
    case 'add_asset': if (!x.asset) x.asset = chNombreNuevo(); return chT('a_add_asset', { x: x.asset }) + ` (${[x.lat, x.lon].join(', ')}` +
      (x.typology ? ` · ${tipNombre(x.typology)}` : '') + (x.replacement_value != null ? ` · ${t('Replacement value')} ${rsFmt(x.replacement_value)}` : '') +
      (x.annual_revenue != null ? ` · ${t('Annual revenue')} ${rsFmt(x.annual_revenue)}` : '') + ')';
    case 'edit_asset': {
      const col = PT_COLS.find(c => c.k === x.field);
      return chT('a_edit_asset', { f: col ? t(col.label) : x.field, x: x.asset, v: x.field === 'tipologia' ? tipNombre(normalizarTipologia(x.value)) || x.value : x.value });
    }
    case 'delete_asset': return chT('a_delete_asset', { x: x.asset });
    case 'set_params': return chT('a_set_params', { x: [
      x.scenarios?.length ? `${chT('p_scen')} ${x.scenarios.map(n => { const e = chEscenario(n); return e ? e[currentLang] || e.en : n; }).join('; ')}` : '',
      x.horizon ? `${chT('p_hor')} ${x.horizon}` : '', x.discount != null ? `${chT('p_disc')} ${x.discount}%` : '',
      x.confidence ? `${chT('p_conf')} ${x.confidence}%` : ''].filter(Boolean).join(' · ') });
    case 'download': return chT('a_download', { x: chT('d_' + x.download) });
    case 'set_currency': return chT('a_set_currency', { x: x.currency });
    default: return chT('a_' + a.name);
  }
}

function chatTarjetaAccion(m) {
  const desc = escapeHtml(chatDescribir(m.action));
  const estado = m.estadoAccion;
  return `<div class="ch-accion">
    <div class="ch-accion-t"><i class="fa-solid fa-wand-magic-sparkles"></i> ${chT('propuesta')}</div>
    <div>${desc}</div>
    ${estado === 'pendiente' ? `<div class="ch-accion-b"><button type="button" class="ch-si" onclick="chatEjecutar('${m.msg_id}')"><i class="fa-solid fa-check"></i> ${chT('confirmar')}</button>
      <button type="button" onclick="chatCancelar('${m.msg_id}')">${chT('cancelar')}</button></div>`
    : estado === 'ejecutando' ? `<div class="ch-nota"><i class="fa-solid fa-spinner fa-spin"></i></div>`
    : estado === 'hecho' ? `<div class="ch-nota ch-ok"><i class="fa-solid fa-circle-check"></i> ${chT('hecho')}${m.detalleAccion ? ' · ' + escapeHtml(m.detalleAccion) : ''}</div>`
    : estado === 'cancelado' ? `<div class="ch-nota"><i class="fa-solid fa-ban"></i> ${chT('cancelado')}</div>`
    : `<div class="ch-nota ch-mal"><i class="fa-solid fa-triangle-exclamation"></i> ${chT('noSePudo')}: ${escapeHtml(m.detalleAccion || '')}</div>`}
  </div>`;
}

function chatEstadoAccion(m, estado, detalle) {
  m.estadoAccion = estado; m.detalleAccion = detalle || '';
  chatPintar();
  const st = { hecho: 'done', cancelado: 'cancelled', fallo: 'failed' }[estado];
  chatGobernanza({ msg_id: m.msg_id }, '', { actionStatus: estado, actionDetail: detalle || '' });
  if (CHAT.vivo?.msg_id === m.msg_id && typeof govVivo === 'function') govVivo();
  if (st) fetch(`${ACE_API}/v1/chat/${encodeURIComponent(m.msg_id)}/action`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: st, detail: (detalle || '').slice(0, 300) })
  }).catch(() => {});
}

function chatCancelar(msgId) {
  const m = CHAT.mensajes.find(x => x.msg_id === msgId);
  if (m && m.estadoAccion === 'pendiente') chatEstadoAccion(m, 'cancelado');
}

async function chatEjecutar(msgId) {
  const m = CHAT.mensajes.find(x => x.msg_id === msgId);
  if (!m?.action || !['pendiente', 'ejecutando'].includes(m.estadoAccion)) return;
  m.estadoAccion = 'ejecutando'; chatPintar();
  try {
    const detalle = await chatHacer(m.action);
    chatEstadoAccion(m, 'hecho', detalle);
  } catch (e) {
    chatEstadoAccion(m, 'fallo', e.message);
  }
}

/** Ejecuta la acción con las mismas funciones que usan los botones de la plataforma */
async function chatHacer(a) {
  const x = a.args || {};
  const err = k => new Error(chT(k, { x: x.asset || '' }));
  switch (a.name) {
    case 'go_to': showPage(x.tab); return '';
    case 'open_guide': GU.abiertos.add(x.panel); showPage('guide'); renderGuia(); return '';
    case 'load_example': await tourCargarEjemplo(); return '';
    case 'add_asset': {
      if (!x.asset) x.asset = chNombreNuevo();
      if (state.assets.some(z => chNorm(z.name) === chNorm(x.asset))) throw err('e_dup');
      if (!Number.isFinite(+x.lat) || !Number.isFinite(+x.lon) || Math.abs(x.lat) > 90 || Math.abs(x.lon) > 180) throw err('e_coords');
      const attrs = { ...attrsVacios(), tipologia: x.typology || null, valor_reposicion: x.replacement_value ?? null, ingresos_anuales: x.annual_revenue ?? null };
      if (!agregarPuntoAlSistema(x.asset, +x.lat, +x.lon, 'Manual', { silent: true, attrs })) throw err('e_coords');
      finalizarCargaMasiva(); renderPortfolioTable();
      return '';
    }
    case 'edit_asset': {
      const act = chActivo(x.asset); if (!act) throw err('e_asset');
      const col = PT_COLS.find(c => c.k === x.field); if (!col) throw err('e_asset');
      ptGuardarCelda(act, col, x.value); renderPortfolioTable();
      return '';
    }
    case 'delete_asset': {
      const act = chActivo(x.asset); if (!act) throw err('e_asset');
      deleteLocation(null, act.id); renderPortfolioTable();
      return '';
    }
    case 'set_params': {
      const p = cvState.params;
      if (x.scenarios?.length) {
        const ids = x.scenarios.map(n => { const e = chEscenario(n); if (!e) throw new Error(chT('e_scen', { x: n })); return e.id; });
        p.scenarios = [...new Set(ids)];
      }
      if (x.horizon) p.horizon_year = x.horizon;
      if (x.discount != null) p.discount_pct = x.discount;
      if (x.confidence) p.alpha = { 90: 0.9, 95: 0.95, 99: 0.99 }[x.confidence];
      renderCvForm(); renderCvStatus();
      return '';
    }
    case 'calculate': showPage('climate-var'); cvCalcular(); return chT('calculando');
    case 'download': {
      if (!cvState.result) throw new Error(chT('e_res'));
      if (x.download === 'zip') { cvDescargarZip(); return ''; }
      const files = await rsArchivosZip();
      const opciones = { portfolio: ['climate_var_portafolio.csv', 'cvar_portafolio.csv'], by_asset: ['climate_var_por_activo.csv', 'cvar_por_activo.csv'],
        assumptions: ['cvar_hoja_de_supuestos.csv'], horizons: ['climate_var_horizontes.csv'], bad_year: ['climate_var_ano_malo.csv'] }[x.download] || [];
      const f = opciones.find(n => files.has(n));
      if (!f) throw new Error(chT('e_file'));
      await rsDescargar(f);
      return f;
    }
    case 'set_currency': ptCambiarMoneda(x.currency); renderEstadoCargas(); renderCvForm(); renderPortfolio(); return '';
    default: throw new Error(a.name);
  }
}
