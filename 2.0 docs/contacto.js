// =========================================================================
// ACE · CONSULTAS AL EQUIPO (formulario "Contactar al equipo")
// Se abre desde Ayuda y desde el chat de Análisis con IA (cuando el asistente no
// pudo responder o la respuesta no fue útil). Lo usa cualquier persona, con o sin
// cuenta. Envía a la VM (POST /v1/contact): se guarda y el equipo recibe un correo
// que puede responder directamente a la persona.
// =========================================================================

const CT_TXT = {
  en: {
    boton: 'Contact the team', chat_link: 'Didn’t find what you needed? Write to the SEI team',
    m_t: 'Contact the SEI team', m_sub: 'AI Climate Risk Portfolio Explorer',
    m_p: 'Send your question or comment to the team behind the platform. We will reply to your email.',
    nombre: 'Full name', correo: 'Email', tema: 'Topic', mensaje: 'Your message',
    temas: { climate_var: 'Climate VaR', data: 'Data and sources', geovisor: 'Geovisor', ai: 'AI Analysis', account: 'Account and registration', other: 'Other' },
    desde_chat: 'My question in AI Analysis:',
    privacidad: 'We use your name and email only to answer this message.',
    oblig: 'Required', enviar: 'Send message', cancelar: 'Cancel', enviando: 'Sending…',
    err_nombre: 'Please write your name.', err_correo: 'Please write a valid email.', err_mensaje: 'Please write your message.',
    err_limite: 'You have sent several messages in a short time. Please try again later.',
    err_envio: 'We could not send your message right now. Your text is still here; please try again in a moment.',
    ok_t: 'Thank you, {n}!', ok_p: 'We received your message and will reply to {c} as soon as possible.',
    cerrar: 'Continue exploring'
  },
  es: {
    boton: 'Contactar al equipo', chat_link: '¿No encontró lo que buscaba? Escríbale al equipo de SEI',
    m_t: 'Contactar al equipo de SEI', m_sub: 'AI Climate Risk Portfolio Explorer',
    m_p: 'Envíe su pregunta o comentario al equipo de la plataforma. Le responderemos a su correo.',
    nombre: 'Nombre completo', correo: 'Correo electrónico', tema: 'Tema', mensaje: 'Su mensaje',
    temas: { climate_var: 'Climate VaR', data: 'Datos y fuentes', geovisor: 'Geovisor', ai: 'Análisis con IA', account: 'Cuenta y registro', other: 'Otro' },
    desde_chat: 'Mi pregunta en Análisis con IA:',
    privacidad: 'Usamos su nombre y su correo solo para responder este mensaje.',
    oblig: 'Obligatorio', enviar: 'Enviar mensaje', cancelar: 'Cancelar', enviando: 'Enviando…',
    err_nombre: 'Escriba su nombre, por favor.', err_correo: 'Escriba un correo válido, por favor.', err_mensaje: 'Escriba su mensaje, por favor.',
    err_limite: 'Envió varios mensajes en poco tiempo. Intente de nuevo más tarde.',
    err_envio: 'No pudimos enviar su mensaje en este momento. Su texto sigue aquí; intente de nuevo en un momento.',
    ok_t: '¡Gracias, {n}!', ok_p: 'Recibimos su mensaje y le responderemos a {c} lo antes posible.',
    cerrar: 'Seguir explorando'
  },
  pt: {
    boton: 'Falar com a equipe', chat_link: 'Não encontrou o que procurava? Escreva para a equipe do SEI',
    m_t: 'Falar com a equipe do SEI', m_sub: 'AI Climate Risk Portfolio Explorer',
    m_p: 'Envie sua pergunta ou comentário para a equipe da plataforma. Responderemos no seu e-mail.',
    nombre: 'Nome completo', correo: 'E-mail', tema: 'Assunto', mensaje: 'Sua mensagem',
    temas: { climate_var: 'Climate VaR', data: 'Dados e fontes', geovisor: 'Geovisor', ai: 'Análise com IA', account: 'Conta e cadastro', other: 'Outro' },
    desde_chat: 'Minha pergunta na Análise com IA:',
    privacidad: 'Usamos seu nome e seu e-mail apenas para responder esta mensagem.',
    oblig: 'Obrigatório', enviar: 'Enviar mensagem', cancelar: 'Cancelar', enviando: 'Enviando…',
    err_nombre: 'Escreva seu nome, por favor.', err_correo: 'Escreva um e-mail válido, por favor.', err_mensaje: 'Escreva sua mensagem, por favor.',
    err_limite: 'Você enviou várias mensagens em pouco tempo. Tente novamente mais tarde.',
    err_envio: 'Não conseguimos enviar sua mensagem agora. Seu texto continua aqui; tente novamente em instantes.',
    ok_t: 'Obrigado, {n}!', ok_p: 'Recebemos sua mensagem e responderemos para {c} o quanto antes.',
    cerrar: 'Continuar explorando'
  }
};
const CT_TEMAS = ['climate_var', 'data', 'geovisor', 'ai', 'account', 'other'];
const CT_MAX = 2000;

function ctT(k, vars) {
  let s = (CT_TXT[currentLang] || CT_TXT.en)[k] ?? CT_TXT.en[k] ?? k;
  if (vars && typeof s === 'string') s = s.replace(/\{(\w+)\}/g, (m, x) => escapeHtml(vars[x] ?? m));
  return s;
}

const CT = { datos: { nombre: '', correo: '', tema: 'other', mensaje: '' }, origen: 'help', fase: 'form', error: '', enviando: false };

/** Abre el formulario. origen: 'help' | 'chat'; pregunta: lo que la persona preguntó en el chat (opcional) */
function ctAbrir(origen = 'help', pregunta = '') {
  let m = document.getElementById('contacto-modal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'contacto-modal';
    m.className = 'fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4';
    m.setAttribute('data-no-i18n', '');
    m.addEventListener('mousedown', e => { if (e.target === m) { ctLeer(); ctCerrar(); } });
    document.body.appendChild(m);
  }
  if (CT.fase === 'ok') { CT.fase = 'form'; CT.datos.mensaje = ''; }
  CT.origen = origen === 'chat' ? 'chat' : 'help';
  if (CT.origen === 'help' && !CT.datos.mensaje.trim()) CT.datos.tema = 'other';
  if (CT.origen === 'chat') {
    CT.datos.tema = 'ai';
    if (pregunta && !CT.datos.mensaje) CT.datos.mensaje = `${ctT('desde_chat')}\n${String(pregunta).slice(0, 800)}\n\n`;
  }
  // con sesión, el correo ya se conoce
  const sesion = (typeof cvSesion !== 'undefined' && cvSesion.user?.email) || '';
  if (sesion && !CT.datos.correo) CT.datos.correo = sesion;
  CT.error = '';
  m.classList.remove('hidden');
  ctPintar();
  setTimeout(() => {
    const vacio = ['ct-nombre', 'ct-correo', 'ct-mensaje'].map(id => document.getElementById(id)).find(el => el && !el.value.trim());
    const el = vacio || document.getElementById('ct-mensaje');
    el?.focus();
    if (el?.id === 'ct-mensaje') el.setSelectionRange(el.value.length, el.value.length);
  }, 50);
}

function ctCerrar() { document.getElementById('contacto-modal')?.classList.add('hidden'); }

function ctLeer() {
  const v = id => document.getElementById(id);
  if (!v('ct-nombre')) return;
  Object.assign(CT.datos, { nombre: v('ct-nombre').value.trim(), correo: v('ct-correo').value.trim(), tema: v('ct-tema').value, mensaje: v('ct-mensaje').value });
}

function ctContador() {
  const t = document.getElementById('ct-mensaje'), c = document.getElementById('ct-cuenta');
  if (t && c) c.textContent = `${t.value.length} / ${CT_MAX}`;
}

function ctPintar() {
  const m = document.getElementById('contacto-modal');
  if (!m) return;
  const d = CT.datos;
  const cab = `<div class="px-6 py-4 border-b border-slate-800 flex items-center gap-3 bg-slate-950/50">
      <img src="logo-inst1.png" alt="SEI" class="h-8 w-auto object-contain">
      <div class="h-6 w-[1px] bg-slate-700"></div>
      <div><h2 class="text-lg font-bold text-white tracking-wide leading-none">${ctT('m_t')}</h2>
        <p class="text-[11px] text-slate-400 font-medium mt-0.5">${ctT('m_sub')}</p></div>
    </div>`;
  if (CT.fase === 'ok') {
    m.innerHTML = `<div class="rg-caja bg-slate-900 text-slate-200 border border-slate-700 rounded-xl shadow-2xl max-w-lg w-full flex flex-col overflow-hidden">${cab}
      <div class="p-6 space-y-3 text-sm leading-relaxed text-slate-300 text-center">
        <div class="rg-ok"><i class="fa-solid fa-circle-check"></i></div>
        <p class="text-base font-bold text-white">${ctT('ok_t', { n: d.nombre.split(/\s+/)[0] })}</p>
        <p>${ctT('ok_p', { c: d.correo })}</p>
      </div>
      <div class="px-6 py-4 border-t border-slate-800 bg-slate-950/50 flex justify-end">
        <button type="button" onclick="ctCerrar()" class="bv-btn-pri">${ctT('cerrar')}</button>
      </div></div>`;
    return;
  }
  const ob = ` <b class="text-rose-400" title="${ctT('oblig')}">*</b>`;
  const temas = ctT('temas');
  m.innerHTML = `<div class="rg-caja bg-slate-900 text-slate-200 border border-slate-700 rounded-xl shadow-2xl max-w-lg w-full flex flex-col max-h-[90vh] overflow-hidden">${cab}
    <form id="ct-form" class="p-6 space-y-3 overflow-y-auto text-sm text-slate-300" novalidate onsubmit="event.preventDefault(); ctEnviar()">
      <p class="leading-relaxed">${ctT('m_p')}</p>
      <div class="grid grid-cols-2 gap-3">
        <label class="rg-campo"><span>${ctT('nombre')}${ob}</span><input id="ct-nombre" type="text" value="${escapeHtml(d.nombre)}" autocomplete="name" maxlength="120" class="rg-in"></label>
        <label class="rg-campo"><span>${ctT('correo')}${ob}</span><input id="ct-correo" type="email" value="${escapeHtml(d.correo)}" autocomplete="email" maxlength="200" class="rg-in"></label>
      </div>
      <label class="rg-campo"><span>${ctT('tema')}</span>
        <select id="ct-tema" class="rg-in">${CT_TEMAS.map(k => `<option value="${k}" ${d.tema === k ? 'selected' : ''}>${escapeHtml(temas[k])}</option>`).join('')}</select></label>
      <label class="rg-campo"><span class="flex justify-between"><span>${ctT('mensaje')}${ob}</span><span id="ct-cuenta" class="ct-cuenta">${d.mensaje.length} / ${CT_MAX}</span></span>
        <textarea id="ct-mensaje" rows="6" maxlength="${CT_MAX}" class="rg-in ct-texto" oninput="ctContador()">${escapeHtml(d.mensaje)}</textarea></label>
      <p class="ct-priv"><i class="fa-solid fa-lock"></i> ${ctT('privacidad')}</p>
      ${CT.error ? `<p class="rg-err"><i class="fa-solid fa-circle-exclamation"></i> ${ctT(CT.error)}</p>` : ''}
    </form>
    <div class="px-6 py-4 border-t border-slate-800 bg-slate-950/50 flex justify-end gap-3">
      <button type="button" onclick="ctLeer(); ctCerrar()" class="bv-btn-sec whitespace-nowrap">${ctT('cancelar')}</button>
      <button type="submit" form="ct-form" class="bv-btn-pri whitespace-nowrap" ${CT.enviando ? 'disabled' : ''}>${CT.enviando ? `<i class="fa-solid fa-spinner fa-spin text-xs"></i> ${ctT('enviando')}` : `<i class="fa-solid fa-paper-plane text-xs"></i> ${ctT('enviar')}`}</button>
    </div></div>`;
}

async function ctEnviar() {
  if (CT.enviando) return;
  ctLeer();
  const d = CT.datos;
  CT.error = !d.nombre ? 'err_nombre' : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.correo) ? 'err_correo' : !d.mensaje.trim() ? 'err_mensaje' : '';
  if (CT.error) return ctPintar();
  CT.enviando = true; ctPintar();
  try {
    const r = await fetch(`${ACE_API}/v1/contact`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: d.nombre, email: d.correo, topic: d.tema, message: d.mensaje.trim(), source: CT.origen, lang: currentLang })
    });
    if (r.status === 429) { CT.error = 'err_limite'; }
    else if (!r.ok) throw new Error(String(r.status));
    else CT.fase = 'ok';
  } catch (e) {
    console.error(e);
    CT.error = 'err_envio';
  }
  CT.enviando = false;
  ctPintar();
}

const ctAbierto = () => { const m = document.getElementById('contacto-modal'); return !!m && !m.classList.contains('hidden'); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ctAbierto()) { ctLeer(); ctCerrar(); } });
// Cambio de idioma con el formulario abierto: se vuelve a pintar sin perder lo escrito
(function () {
  const original = window.setLanguage;
  if (typeof original !== 'function') return;
  window.setLanguage = function () {
    if (ctAbierto()) ctLeer();
    const r = original.apply(this, arguments);
    if (ctAbierto()) ctPintar();
    return r;
  };
})();
