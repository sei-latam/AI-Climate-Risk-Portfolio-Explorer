// =========================================================================
// ACE · INVITACIÓN A CREAR UNA CUENTA (tarjeta en Climate VaR + formulario de registro)
// La tarjeta invita, no restringe. El formulario envía la solicitud a la VM
// (POST /v1/access-requests, pendiente de instalar en la VM); si aún no responde,
// se le dice al usuario con amabilidad y no se pierde lo que escribió.
// =========================================================================

const RG_TXT = {
  en: {
    card_t: "An open platform for everyone",
    card_p: "At SEI we are committed to free and open platforms. That is why anyone can run queries and analyses here, with a daily quota that guarantees access for all our users.",
    card_p2: "If you need more use of the platform in terms of analyses and results, we invite you to register for free on our platform so you can receive benefits such as:",
    b1: "Your portfolio history stored in your user account",
    b2: "Greater capacity for climate risk calculations and analyses",
    b3: "Personalized reports and data to download, send and share",
    b4: "Updates and news from SEI",
    crear: 'Register', entrar: 'Sign in',
    quedan: 'You have {r} of {l} calculations left today in the open version.',
    m_t: 'Register for free', m_sub: 'AI Climate Risk Portfolio Explorer',
    m_p: 'Tell us a little about you. We will review your request and write to you as soon as your account is ready.',
    nombre: 'Full name', correo: 'Email', org: 'Organization', pais: 'Country', uso: 'How will you use the platform?',
    uso_opts: ['Research', 'Finance or investment', 'Public sector', 'Private company', 'Education', 'Other'],
    elegir: 'Choose an option',
    consent: 'I agree that SEI stores this information to manage my account and to contact me about the platform.',
    novedades: 'Keep me informed about new features (optional).',
    oblig: 'Required', enviar: 'Send request', cancelar: 'Not now', enviando: 'Sending…',
    err_nombre: 'Please write your name.', err_correo: 'Please write a valid email.', err_consent: 'Please accept so we can manage your account.',
    err_envio: 'We could not send your request right now. Your information is still here; please try again in a moment.',
    ok_t: 'Thank you, {n}!', ok_p: 'We received your request. We will write to {c} as soon as your account is ready. Meanwhile, you can keep using the open version.',
    cerrar: 'Continue exploring', ya: 'Already have an account?'
  },
  es: {
    card_t: "Una plataforma abierta para todos",
    card_p: "En SEI estamos comprometidos con las plataformas libres y abiertas. Por eso cualquier persona puede hacer consultas y análisis aquí, con una cuota diaria que garantiza el acceso de todos nuestros usuarios.",
    card_p2: "En caso de requerir un mayor uso de la plataforma en términos de análisis y resultados, lo invitamos a registrarse de forma gratuita en nuestra plataforma para que pueda recibir beneficios tales como:",
    b1: "Su historial de portafolios guardado en su cuenta",
    b2: "Mayor capacidad de cálculo y análisis de riesgos climáticos",
    b3: "Reportes y datos personalizados para descargar, enviar y compartir",
    b4: "Las actualizaciones y novedades de SEI",
    crear: 'Registrarse', entrar: 'Iniciar sesión',
    quedan: 'Le quedan {r} de {l} cálculos hoy en la versión abierta.',
    m_t: 'Regístrese gratis', m_sub: 'AI Climate Risk Portfolio Explorer',
    m_p: 'Cuéntenos un poco sobre usted. Revisaremos su solicitud y le escribiremos apenas su cuenta esté lista.',
    nombre: 'Nombre completo', correo: 'Correo electrónico', org: 'Organización', pais: 'País', uso: '¿Para qué usará la plataforma?',
    uso_opts: ['Investigación', 'Finanzas o inversión', 'Sector público', 'Empresa privada', 'Educación', 'Otro'],
    elegir: 'Elija una opción',
    consent: 'Acepto que SEI guarde esta información para gestionar mi cuenta y contactarme sobre la plataforma.',
    novedades: 'Quiero recibir novedades de la plataforma (opcional).',
    oblig: 'Obligatorio', enviar: 'Enviar solicitud', cancelar: 'Ahora no', enviando: 'Enviando…',
    err_nombre: 'Escriba su nombre, por favor.', err_correo: 'Escriba un correo válido, por favor.', err_consent: 'Acepte, por favor, para poder gestionar su cuenta.',
    err_envio: 'No pudimos enviar su solicitud en este momento. Sus datos siguen aquí; intente de nuevo en un momento.',
    ok_t: '¡Gracias, {n}!', ok_p: 'Recibimos su solicitud. Le escribiremos a {c} apenas su cuenta esté lista. Mientras tanto, puede seguir usando la versión abierta.',
    cerrar: 'Seguir explorando', ya: '¿Ya tiene una cuenta?'
  },
  pt: {
    card_t: "Uma plataforma aberta para todos",
    card_p: "No SEI, estamos comprometidos com plataformas livres e abertas. Por isso, qualquer pessoa pode fazer consultas e análises aqui, com uma cota diária que garante o acesso de todos os nossos usuários.",
    card_p2: "Caso precise de um uso maior da plataforma em termos de análises e resultados, convidamos você a se cadastrar gratuitamente em nossa plataforma para receber benefícios como:",
    b1: "Seu histórico de portfólios salvo na sua conta",
    b2: "Maior capacidade de cálculo e análise de riscos climáticos",
    b3: "Relatórios e dados personalizados para baixar, enviar e compartilhar",
    b4: "As atualizações e novidades do SEI",
    crear: 'Cadastrar-se', entrar: 'Entrar',
    quedan: 'Restam {r} de {l} cálculos hoje na versão aberta.',
    m_t: 'Cadastre-se grátis', m_sub: 'AI Climate Risk Portfolio Explorer',
    m_p: 'Conte-nos um pouco sobre você. Vamos revisar sua solicitação e escrever assim que sua conta estiver pronta.',
    nombre: 'Nome completo', correo: 'E-mail', org: 'Organização', pais: 'País', uso: 'Como você vai usar a plataforma?',
    uso_opts: ['Pesquisa', 'Finanças ou investimento', 'Setor público', 'Empresa privada', 'Educação', 'Outro'],
    elegir: 'Escolha uma opção',
    consent: 'Concordo que o SEI guarde estas informações para gerenciar minha conta e entrar em contato sobre a plataforma.',
    novedades: 'Quero receber novidades da plataforma (opcional).',
    oblig: 'Obrigatório', enviar: 'Enviar solicitação', cancelar: 'Agora não', enviando: 'Enviando…',
    err_nombre: 'Escreva seu nome, por favor.', err_correo: 'Escreva um e-mail válido, por favor.', err_consent: 'Aceite, por favor, para podermos gerenciar sua conta.',
    err_envio: 'Não conseguimos enviar sua solicitação agora. Seus dados continuam aqui; tente novamente em instantes.',
    ok_t: 'Obrigado, {n}!', ok_p: 'Recebemos sua solicitação. Vamos escrever para {c} assim que sua conta estiver pronta. Enquanto isso, você pode continuar usando a versão aberta.',
    cerrar: 'Continuar explorando', ya: 'Já tem uma conta?'
  }
};
const USOS = ['research', 'finance', 'public', 'private', 'education', 'other'];

function rgT(k, vars) {
  let s = (RG_TXT[currentLang] || RG_TXT.en)[k] ?? RG_TXT.en[k] ?? k;
  if (vars && typeof s === 'string') s = s.replace(/\{(\w+)\}/g, (m, x) => escapeHtml(vars[x] ?? m));
  return s;
}

const RG_LOGIN = '/account/?login=1';
const RG = { datos: { nombre: '', correo: '', org: '', pais: '', uso: '', consent: false, novedades: false }, fase: 'form', error: '', enviando: false };

/** Tarjeta de Climate VaR para quien no ha iniciado sesión */
function rgTarjeta(q) {
  const quedan = q && q.limit != null ? `<p class="cv-help mt-2"><i class="fa-regular fa-clock"></i> ${rgT('quedan', { r: q.remaining, l: q.limit })}</p>` : '';
  return `<div class="cv-card rg-card">
      <div class="cv-card-h"><span class="rg-ico"><i class="fa-solid fa-seedling"></i></span>${rgT('card_t')}</div>
      <p class="cv-txt">${rgT('card_p')}</p>
      <p class="cv-txt mt-2">${rgT('card_p2')}</p>
      <ol class="rg-lista">
        ${[['b1', 'fa-floppy-disk'], ['b2', 'fa-chart-line'], ['b3', 'fa-file-export'], ['b4', 'fa-bell']].map(([k, ic], i) =>
          `<li><b class="rg-num">${i + 1}</b><i class="fa-solid ${ic}"></i><span>${rgT(k)}</span></li>`).join('')}
      </ol>
      <div class="flex flex-wrap items-center gap-2 mt-3">
        <button type="button" class="cv-run !w-auto !mt-0 px-4" onclick="rgAbrir()"><i class="fa-solid fa-user-plus text-[11px]"></i><span>${rgT('crear')}</span></button>
        <a href="${RG_LOGIN}" class="pt-btn rg-sec no-underline"><i class="fa-solid fa-right-to-bracket text-[10px]"></i><span>${rgT('entrar')}</span></a>
      </div>
      ${quedan}
    </div>`;
}

// -------------------------------------------------------------------------
// Formulario
// -------------------------------------------------------------------------
function rgAbrir() {
  let m = document.getElementById('registro-modal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'registro-modal';
    m.className = 'fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4';
    m.setAttribute('data-no-i18n', '');
    m.addEventListener('mousedown', e => { if (e.target === m) rgCerrar(); });
    document.body.appendChild(m);
  }
  if (RG.fase === 'ok') { RG.fase = 'form'; RG.datos = { nombre: '', correo: '', org: '', pais: '', uso: '', consent: false, novedades: false }; }
  RG.error = '';
  m.classList.remove('hidden');
  rgPintar();
  setTimeout(() => document.getElementById('rg-nombre')?.focus(), 50);
}

function rgCerrar() { document.getElementById('registro-modal')?.classList.add('hidden'); }

function rgLeer() {
  const v = id => document.getElementById(id);
  if (!v('rg-nombre')) return;
  Object.assign(RG.datos, {
    nombre: v('rg-nombre').value.trim(), correo: v('rg-correo').value.trim(), org: v('rg-org').value.trim(),
    pais: v('rg-pais').value.trim(), uso: v('rg-uso').value, consent: v('rg-consent').checked, novedades: v('rg-novedades').checked
  });
}

function rgPintar() {
  const m = document.getElementById('registro-modal');
  if (!m) return;
  const d = RG.datos;
  const cab = `<div class="px-6 py-4 border-b border-slate-800 flex items-center gap-3 bg-slate-950/50">
      <img src="logo-inst1.png" alt="SEI" class="h-8 w-auto object-contain">
      <div class="h-6 w-[1px] bg-slate-700"></div>
      <div><h2 class="text-lg font-bold text-white tracking-wide leading-none">${rgT('m_t')}</h2>
        <p class="text-[11px] text-slate-400 font-medium mt-0.5">${rgT('m_sub')}</p></div>
    </div>`;
  if (RG.fase === 'ok') {
    m.innerHTML = `<div class="rg-caja bg-slate-900 text-slate-200 border border-slate-700 rounded-xl shadow-2xl max-w-lg w-full flex flex-col overflow-hidden">${cab}
      <div class="p-6 space-y-3 text-sm leading-relaxed text-slate-300 text-center">
        <div class="rg-ok"><i class="fa-solid fa-circle-check"></i></div>
        <p class="text-base font-bold text-white">${rgT('ok_t', { n: d.nombre.split(/\s+/)[0] })}</p>
        <p>${rgT('ok_p', { c: d.correo })}</p>
      </div>
      <div class="px-6 py-4 border-t border-slate-800 bg-slate-950/50 flex justify-end">
        <button type="button" onclick="rgCerrar()" class="bv-btn-pri">${rgT('cerrar')}</button>
      </div></div>`;
    return;
  }
  const campo = (id, lab, val, tipo = 'text', oblig = false, extra = '') => `<label class="rg-campo"><span>${lab}${oblig ? ' <b class="text-rose-400" title="' + rgT('oblig') + '">*</b>' : ''}</span>
      <input id="${id}" type="${tipo}" value="${escapeHtml(val)}" ${extra} class="rg-in"></label>`;
  const opts = rgT('uso_opts');
  m.innerHTML = `<div class="rg-caja bg-slate-900 text-slate-200 border border-slate-700 rounded-xl shadow-2xl max-w-lg w-full flex flex-col max-h-[90vh] overflow-hidden">${cab}
    <form id="rg-form" class="p-6 space-y-3 overflow-y-auto text-sm text-slate-300" novalidate onsubmit="event.preventDefault(); rgEnviar()">
      <p class="leading-relaxed">${rgT('m_p')}</p>
      <div class="grid grid-cols-2 gap-3">
        ${campo('rg-nombre', rgT('nombre'), d.nombre, 'text', true, 'autocomplete="name" maxlength="120"')}
        ${campo('rg-correo', rgT('correo'), d.correo, 'email', true, 'autocomplete="email" maxlength="200"')}
        ${campo('rg-org', rgT('org'), d.org, 'text', false, 'autocomplete="organization" maxlength="160"')}
        ${campo('rg-pais', rgT('pais'), d.pais, 'text', false, 'autocomplete="country-name" maxlength="80"')}
      </div>
      <label class="rg-campo"><span>${rgT('uso')}</span>
        <select id="rg-uso" class="rg-in"><option value="">${rgT('elegir')}</option>${USOS.map((u, i) => `<option value="${u}" ${d.uso === u ? 'selected' : ''}>${escapeHtml(opts[i])}</option>`).join('')}</select></label>
      <label class="rg-check"><input id="rg-consent" type="checkbox" ${d.consent ? 'checked' : ''}><span>${rgT('consent')} <b class="text-rose-400">*</b></span></label>
      <label class="rg-check"><input id="rg-novedades" type="checkbox" ${d.novedades ? 'checked' : ''}><span>${rgT('novedades')}</span></label>
      ${RG.error ? `<p class="rg-err"><i class="fa-solid fa-circle-exclamation"></i> ${rgT(RG.error)}</p>` : ''}
    </form>
    <div class="px-6 py-4 border-t border-slate-800 bg-slate-950/50 flex items-center justify-between gap-3">
      <span class="text-[11px] text-slate-400">${rgT('ya')} <a href="${RG_LOGIN}" class="text-blue-400 hover:text-blue-300 font-semibold">${rgT('entrar')}</a></span>
      <div class="flex gap-3">
        <button type="button" onclick="rgLeer(); rgCerrar()" class="bv-btn-sec whitespace-nowrap">${rgT('cancelar')}</button>
        <button type="submit" form="rg-form" class="bv-btn-pri whitespace-nowrap" ${RG.enviando ? 'disabled' : ''}>${RG.enviando ? `<i class="fa-solid fa-spinner fa-spin text-xs"></i> ${rgT('enviando')}` : `<i class="fa-solid fa-paper-plane text-xs"></i> ${rgT('enviar')}`}</button>
      </div>
    </div></div>`;
}

async function rgEnviar() {
  if (RG.enviando) return;
  rgLeer();
  const d = RG.datos;
  RG.error = !d.nombre ? 'err_nombre' : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.correo) ? 'err_correo' : !d.consent ? 'err_consent' : '';
  if (RG.error) return rgPintar();
  RG.enviando = true; rgPintar();
  try {
    const r = await fetch(`${ACE_API}/v1/access-requests`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: d.nombre, email: d.correo, organization: d.org || null, country: d.pais || null, use: d.uso || null,
        consent: d.consent, updates: d.novedades, lang: currentLang })
    });
    if (!r.ok) throw new Error(String(r.status));
    RG.fase = 'ok';
  } catch (e) {
    console.error(e);
    RG.error = 'err_envio';
  }
  RG.enviando = false;
  rgPintar();
}

const rgAbierto = () => { const m = document.getElementById('registro-modal'); return !!m && !m.classList.contains('hidden'); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && rgAbierto()) { rgLeer(); rgCerrar(); } });
// Cambio de idioma con el formulario abierto: se vuelve a pintar sin perder lo escrito
(function () {
  const original = window.setLanguage;
  if (typeof original !== 'function') return;
  window.setLanguage = function () {
    if (rgAbierto()) rgLeer();
    const r = original.apply(this, arguments);
    if (rgAbierto()) rgPintar();
    return r;
  };
})();
