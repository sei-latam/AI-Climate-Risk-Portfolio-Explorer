// =========================================================================
// ACE · BASE DE CONOCIMIENTO · GENERADOR DE FICHAS
// -------------------------------------------------------------------------
// Lee los textos de la plataforma (carpeta "2.0 docs") y produce las fichas
// que la IA puede consultar. Nada se escribe a mano: si cambia la Guía o un
// texto de la plataforma, se vuelve a correr y las fichas quedan al día.
//
//   node generar_fichas.js "../2.0 docs"
//
// Salidas (en esta carpeta): fichas.json (para cargar en la tabla knowledge)
// y revision_fichas.md (versión legible para la revisión de SEI).
// Lote 1: Metodología de la Guía + parámetros del Climate VaR.
// =========================================================================
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const DOCS = path.resolve(process.argv[2] || '../2.0 docs');
const OUT = __dirname;
const LANGS = ['en', 'es', 'pt'];

// ---------- Lectura de los textos de la plataforma ----------
function leer(f) { return fs.readFileSync(path.join(DOCS, f), 'utf8'); }

/** Diccionario de traducciones de la plataforma (i18n.js), igual que t() */
const I18N = (() => {
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(leer('i18n.js').replace(/^const (\w+) =/gm, 'var $1 =').replace(/^let (\w+) =/gm, 'var $1 ='), ctx);
  return ctx.I18N;
})();
function tr(key, lang, vars) {
  let s = (I18N[lang] && I18N[lang][key]) ?? I18N.en[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  return s;
}
function objeto(src, nombre) {
  const m = src.match(new RegExp(`const ${nombre} = (\\{[\\s\\S]*?\\n\\});`));
  if (!m) throw new Error(`No se encontró ${nombre}`);
  return vm.runInNewContext('(' + m[1] + ')');
}
const GU_METODOLOGIA = objeto(leer('guide.js'), 'GU_METODOLOGIA');
const CV_DEFAULTS = objeto(leer('climatevar.js'), 'CV_DEFAULTS');
function arreglo(src, nombre) {
  const m = src.match(new RegExp(`const ${nombre} = (\\[[\\s\\S]*?\\]);`));
  if (!m) throw new Error(`No se encontró ${nombre}`);
  return vm.runInNewContext('(' + m[1] + ')');
}
const CV_ESCENARIOS = arreglo(leer('climatevar.js'), 'CV_ESCENARIOS');
const CV_WLS = arreglo(leer('climatevar.js'), 'CV_WLS');
const CV_ANIOS = arreglo(leer('climatevar.js'), 'CV_ANIOS');
const textoPlano = h => h.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- Textos fijos de las fichas (los únicos escritos aquí) ----------
const TX = {
  guia: { en: 'User guide & help', es: 'Guía de usuario y ayuda', pt: 'Guia do usuário e ajuda' },
  metodo: { en: 'Methodology', es: 'Metodología', pt: 'Metodologia' },
  cvar: { en: 'Climate VaR tab', es: 'Pestaña Climate VaR', pt: 'Aba Climate VaR' },
  param: {
    en: (l, s) => `"${l}" is a Climate VaR parameter, in Climate VaR › ${s}.`,
    es: (l, s) => `«${l}» es un parámetro del Climate VaR, en Climate VaR › ${s}.`,
    pt: (l, s) => `"${l}" é um parâmetro do Climate VaR, em Climate VaR › ${s}.`
  },
  def: { en: 'Default value', es: 'Valor por defecto', pt: 'Valor padrão' },
  rango: { en: (a, b) => `Allowed range: ${a} to ${b}.`, es: (a, b) => `Rango permitido: de ${a} a ${b}.`, pt: (a, b) => `Faixa permitida: de ${a} a ${b}.` },
  min: { en: a => `Minimum: ${a}.`, es: a => `Mínimo: ${a}.`, pt: a => `Mínimo: ${a}.` },
  opciones: { en: 'Options', es: 'Opciones', pt: 'Opções' },
  explica: { en: 'Explained in', es: 'Se explica en', pt: 'Explicado em' },
  si: { en: 'enabled', es: 'activado', pt: 'ativado' },
  no: { en: 'disabled', es: 'desactivado', pt: 'desativado' },
  soloHist: {
    en: 'It only appears when a loss history has been loaded in the Portfolio tab.',
    es: 'Solo aparece cuando se cargó un historial de pérdidas en la pestaña Portafolio.',
    pt: 'Só aparece quando um histórico de perdas foi carregado na aba Portfólio.'
  }
};

// ---------- Fichas de la Metodología (un párrafo = una ficha) ----------
const PARRAFOS = {};
for (const l of LANGS) {
  PARRAFOS[l] = GU_METODOLOGIA[l].split(/<\/p>/).map(p => p.trim()).filter(Boolean).map(p => {
    const titulo = textoPlano((p.match(/<b>([^<]*)<\/b>/) || [, ''])[1]).replace(/\.$/, '');
    return { titulo, texto: textoPlano(p) };
  });
}
const nPar = PARRAFOS.en.length;
for (const l of LANGS) if (PARRAFOS[l].length !== nPar) throw new Error(`La Metodología en ${l} tiene ${PARRAFOS[l].length} párrafos y en en ${nPar}`);
const MET_ID = PARRAFOS.en.map(p => 'met.' + slug(p.titulo));

const fichas = [];
PARRAFOS.en.forEach((_, i) => {
  fichas.push({
    id: MET_ID[i], lote: 1, pestana: 'guide', tipo: 'concepto',
    titulo: Object.fromEntries(LANGS.map(l => [l, PARRAFOS[l][i].titulo])),
    texto: Object.fromEntries(LANGS.map(l => [l, PARRAFOS[l][i].texto])),
    origen: Object.fromEntries(LANGS.map(l => [l, `${TX.guia[l]} › ${TX.metodo[l]} › ${PARRAFOS[l][i].titulo}`])),
    relacionadas: [], estado: 'generada'
  });
});
const met = nombre => { const i = PARRAFOS.en.findIndex(p => p.titulo === nombre); if (i < 0) throw new Error('Párrafo inexistente: ' + nombre); return MET_ID[i]; };

// ---------- Fichas de los parámetros del Climate VaR ----------
// Etiquetas y opciones son las mismas de climatevar.js (en inglés, se traducen con i18n.js).
const S = {
  hist: '2. Loss history (optional)', esc: '3. Scenarios and horizon', calc: '4. Calculate',
  datos: ['Advanced (recommended values)', 'Data'], inund: ['Advanced (recommended values)', 'Flood'],
  calor: ['Advanced (recommended values)', 'Heat'], seq: ['Advanced (recommended values)', 'Drought and water'],
  cv: ['Advanced (recommended values)', 'Climate VaR'], cal: ['Advanced (recommended values)', 'Calibration with history'],
  dep: ['Advanced (recommended values)', 'Dependence']
};
const P = [
  // clave, etiqueta, sección, {min,max} | opciones, párrafos de la Metodología
  ['wls', 'Compare warming levels (°C)', S.esc, { lista: CV_WLS.map(w => [w, `+${w} °C`]) }, ['Climates']],
  ['scenarios', 'Scenarios for the Climate VaR (NGFS)', S.esc, {}, ['Climate VaR', 'Climates']],
  ['years', 'Reference years of each scenario', S.esc, { lista: CV_ANIOS.map(a => [a, a]) }, ['Climate VaR']],
  ['horizon_year', 'Horizon (final year)', S.esc, { min: 2027, max: 2100 }, ['Climate VaR', 'Metrics']],
  ['discount_pct', 'Real discount rate (%)', S.esc, { min: 0, max: 20 }, ['Climate VaR', 'Short-term reading']],
  ['base_state', 'Climate that represents the past (baseline)', S.esc, {}, ['Climate VaR', 'Mixed model', 'Calibration detail']],
  ['alpha', 'Look at the worst years (confidence level)', S.calc, { op: [[0.9, '1 in 10 (90%)'], [0.95, '1 in 20 (95%)'], [0.99, '1 in 100 (99%)']] }, ['Climate VaR', 'Metrics']],
  ['apply_history', 'Calibrate with the history', S.hist, { bool: true, hist: true }, ['Mixed model', 'Calibration detail']],
  ['exclude_without_history', 'Leave channels without history out of the total (shown apart as exposure)', S.hist, { bool: true, hist: true }, ['History quality']],
  ['history_prices', 'Prices of the history', S.hist, { op: [['corrientes', 'Current prices of each year (brought to today’s prices)'], ['constantes', 'Already in today’s constant prices']], hist: true }, ['History quality']],
  ['inflation_pct', 'Average annual inflation (%)', S.hist, { min: 0, max: 30, hist: true }, ['History quality']],
  ['modes.inundacion', 'Flood', S.hist, { op: [['historico', 'Historical base (recommended)'], ['curvas', 'Calibrated curves']], hist: true }, ['Mixed model']],
  ['modes.calor', 'Heat', S.hist, { op: [['historico', 'Historical base (recommended)'], ['curvas', 'Calibrated curves']], hist: true }, ['Mixed model']],
  ['modes.sequia', 'Drought and water', S.hist, { op: [['historico', 'Historical base (recommended)'], ['curvas', 'Calibrated curves']], hist: true }, ['Mixed model']],
  ['agg', 'CIE spatial weighting', S.datos, { op: [['gdp', 'GDP (gdp)'], ['pop', 'Population (pop)'], ['area', 'Area (area)']] }, ['Climates']],
  ['only_needed_vars', 'Download only the 4 variables that feed the loss (faster)', S.datos, { bool: true }, ['No double counting']],
  ['adv.rho', 'Spatial correlation of floods', S.inund, { min: 0, max: 1 }, ['Flood', 'Dependence between channels']],
  ['adv.inund_modo', 'Flood over time', S.inund, { op: [['mezcla', 'Mix of GIRI rcp26 and rcp85 by warming (recommended)'], ['caudal', 'Reference file, and CIE river discharge moves the frequency'], ['archivo', null]] }, ['Flood over time']],
  ['adv.wl_rcp26', 'Warming of rcp26 (°C)', S.inund, { min: 1, max: 4 }, ['Flood over time', 'Climates']],
  ['adv.wl_rcp85', 'Warming of rcp85 (°C)', S.inund, { min: 1.5, max: 5 }, ['Flood over time', 'Climates']],
  ['adv.rcp_ref', 'Reference GIRI file (discharge mode)', S.inund, { op: [['rcp26', 'rcp26'], ['rcp85', 'rcp85']] }, ['Flood over time']],
  ['adv.cv_caudal', 'Variability of peak discharges (discharge mode)', S.inund, { min: 0.2, max: 1.2 }, ['Flood over time']],
  ['adv.rp_cero', 'Return period below which there is no damage', S.inund, { min: 2, max: 25 }, ['Flood']],
  ['adv.unidad', 'GIRI depth unit', S.inund, { op: [['auto', 'Detect automatically'], ['m', 'meters'], ['mm', 'millimeters'], ['cm', 'centimeters']] }, ['Flood']],
  ['adv.radio_m', 'Search radius (m)', S.inund, { min: 0, max: 5000 }, ['Flood']],
  ['adv.cv_calor', 'Annual variability of productivity (CV)', S.calor, { min: 0, max: 1.5 }, ['Heat', 'Limits']],
  ['adv.sd_spei', 'Annual deviation of SPEI', S.seq, { min: 0.3, max: 1.5 }, ['Drought and water', 'Limits']],
  ['adv.spei_inicio', 'SPEI where the loss starts (moderate drought)', S.seq, {}, ['Drought and water']],
  ['adv.spei_max', 'SPEI of maximum loss (very extreme drought)', S.seq, {}, ['Drought and water']],
  ['adv.perdida_max_sequia', 'Maximum loss (share of water-dependent revenue)', S.seq, { min: 0, max: 1 }, ['Drought and water']],
  ['adv.wsi_ref', 'WSI of high stress (multiplier reference)', S.seq, { min: 0.05 }, ['Drought and water']],
  ['adv.wsi_min', 'Minimum WSI multiplier', S.seq, { min: 0 }, ['Drought and water']],
  ['adv.wsi_max', 'Maximum WSI multiplier', S.seq, { min: 0.5 }, ['Drought and water']],
  ['adv.anio_base', 'Base year (today)', S.cv, { min: 2000, max: 2100 }, ['Climate VaR']],
  ['adv.k_credibilidad', 'Years of history that weigh 50% (k)', S.cal, { min: 1 }, ['Calibration detail']],
  ['adv.factor_min', 'Minimum factor per channel', S.cal, { min: 0.01 }, ['Calibration detail']],
  ['adv.factor_max', 'Maximum factor per channel', S.cal, { min: 1 }, ['Calibration detail']],
  ['adv.rho_clima', 'Spatial correlation of heat and drought between assets', S.dep, { min: 0, max: 1 }, ['Dependence between channels']],
  ['adv.lambda_calor_sequia', 'Heat and drought correlation (El Niño-type years)', S.dep, { min: 0, max: 1 }, ['Dependence between channels']],
  ['adv.n_sim', 'Number of simulations', S.dep, { min: 1000, max: 50000 }, ['General idea']]
];

// La opción 'archivo' de "Flood over time" tiene una etiqueta larga en climatevar.js: se toma de ahí
{
  const m = leer('climatevar.js').match(/\['archivo', '([^']+)'\]/);
  P.find(p => p[0] === 'adv.inund_modo')[3].op[2][1] = m ? m[1] : 'archivo';
}

const valorDe = clave => clave.split('.').reduce((o, k) => o?.[k], CV_DEFAULTS);
const numero = (v, l) => typeof v === 'number' ? v.toLocaleString({ en: 'en-GB', es: 'es-CO', pt: 'pt-BR' }[l], { maximumFractionDigits: 3, useGrouping: v >= 1000 && !(v >= 1900 && v <= 2200 && Number.isInteger(v)) }) : String(v);

for (const [clave, etiqueta, seccion, info, parrafos] of P) {
  const v = valorDe(clave);
  const titulo = {}, texto = {}, origen = {};
  for (const l of LANGS) {
    const sec = Array.isArray(seccion) ? seccion.map(s => tr(s, l)).join(' › ')
      : seccion.replace(/^(\d+\. )(.*)$/, (m, n, s) => n + tr(s, l));
    const lbl = tr(etiqueta, l);
    const partes = [TX.param[l](lbl, sec)];
    if (info.hist) partes.push(TX.soloHist[l]);
    if (info.op) {
      partes.push(`${TX.opciones[l]}: ${info.op.map(([k, e]) => tr(e, l)).join('; ')}.`);
      const elegido = info.op.find(([k]) => String(k) === String(v));
      if (elegido) partes.push(`${TX.def[l]}: ${tr(elegido[1], l)}.`);
    } else if (info.lista) {
      partes.push(`${TX.opciones[l]}: ${info.lista.map(x => x[1]).join(', ')}.`);
      if (Array.isArray(v)) partes.push(`${TX.def[l]}: ${v.map(x => (info.lista.find(y => y[0] === x) || [, x])[1]).join(', ')}.`);
    } else if (info.bool) {
      partes.push(`${TX.def[l]}: ${v ? TX.si[l] : TX.no[l]}.`);
    } else if (clave === 'scenarios') {
      const nombre = id => { const x = CV_ESCENARIOS.find(e => e.id === id); return x ? x[l] : id; };
      partes.push(`${TX.opciones[l]}: ${CV_ESCENARIOS.map(e => e[l]).join('; ')}.`);
      partes.push(`${TX.def[l]}: ${v.map(nombre).join('; ')}.`);
    } else if (clave === 'base_state') {
      // sin valor fijo: depende de los climas elegidos
    } else if (v !== undefined) {
      partes.push(`${TX.def[l]}: ${numero(v, l)}.`);
    }
    if (info.min !== undefined && info.max !== undefined) partes.push(TX.rango[l](numero(info.min, l), numero(info.max, l)));
    else if (info.min !== undefined) partes.push(TX.min[l](numero(info.min, l)));
    if (Array.isArray(seccion)) partes.push(tr('Changing these parameters changes the results and is recorded in the assumptions sheet.', l));
    partes.push(`${TX.explica[l]}: ${parrafos.map(n => `${TX.metodo[l]} › ${PARRAFOS[l][PARRAFOS.en.findIndex(p => p.titulo === n)].titulo}`).join('; ')}.`);
    titulo[l] = lbl;
    texto[l] = partes.join(' ');
    origen[l] = `${TX.cvar[l]} › ${sec}`;
  }
  fichas.push({
    id: 'param.' + clave.replace(/^adv\./, '').replace(/\./g, '-'), lote: 1, pestana: 'climate-var', tipo: 'parametro', clave,
    titulo, texto, origen, relacionadas: parrafos.map(met), estado: 'generada'
  });
}

// =========================================================================
// LOTE 2 · Variables, tipologías, fuentes, Results, Geovisor, pestañas y cómo hacer
// =========================================================================
const OPCIONES = JSON.parse(fs.readFileSync(path.join(OUT, 'opciones.json'), 'utf8'));
const L3 = f => Object.fromEntries(LANGS.map(l => [l, f(l)]));
function agregar(f) { fichas.push({ lote: 2, relacionadas: [], estado: 'generada', ...f }); }

// Contexto con los textos de la plataforma para leer objetos con funciones
const CTX = (() => {
  const ctx = { console, currentLang: 'en', document: { querySelector: () => null, getElementById: () => null, querySelectorAll: () => [] },
    state: {}, cvState: {}, activoListoCvar: () => true, tourCargarEjemplo: () => 0, cvCalcular: () => 0, showPage: () => 0 };
  vm.createContext(ctx);
  const sinConst = src => src.replace(/^const (\w+) =/gm, 'var $1 =').replace(/^let (\w+) =/gm, 'var $1 =');
  vm.runInContext(sinConst(leer('labels.js')), ctx);
  const tour = leer('tour.js');
  const ini = tour.indexOf('const $q'), fin = tour.indexOf('\n];', tour.indexOf('const TOUR_PASOS')) + 3;
  vm.runInContext(sinConst(tour.slice(tour.indexOf('const BV_TXT'), tour.indexOf('const bvT'))), ctx);
  vm.runInContext(sinConst(tour.slice(ini, fin)), ctx);
  return ctx;
})();
const lbCol = (c, l) => { CTX.currentLang = l; return CTX.lbCol(c); };
const GU_TXT = objeto(leer('guide.js'), 'GU_TXT');
const GU_ROLES = arreglo(leer('guide.js'), 'GU_ROLES');
const VARIABLES = objeto(leer('geovisor.js'), 'VARIABLES');
const CVAR_TIPOLOGIAS = arreglo(leer('portfolio.js'), 'CVAR_TIPOLOGIAS');
const MP_TXT = objeto(leer('maps.js'), 'MP_TXT');
const SS_TXT = objeto(leer('session.js'), 'SS_TXT');
const BV_TXT = CTX.BV_TXT, TOUR_PASOS = CTX.TOUR_PASOS;
const T2 = {
  peor: { high: { en: 'Higher values mean more risk.', es: 'Valores más altos indican más riesgo.', pt: 'Valores mais altos indicam mais risco.' },
          low: { en: 'Lower values mean more risk.', es: 'Valores más bajos indican más riesgo.', pt: 'Valores mais baixos indicam mais risco.' } },
  unidad: { en: 'Unit', es: 'Unidad', pt: 'Unidade' },
  tipo: { en: 'Type', es: 'Tipo', pt: 'Tipo' },
  rolEnModelo: { en: 'Role in the Climate VaR', es: 'Papel en el Climate VaR', pt: 'Papel no Climate VaR' },
  variable: { en: 'Climate variable', es: 'Variable climática', pt: 'Variável climática' },
  tipologia: { en: 'Typology', es: 'Tipología', pt: 'Tipologia' },
  parametros: { en: 'Fixed parameters', es: 'Parámetros fijos', pt: 'Parâmetros fixos' },
  fuenteDatos: { en: 'Data source', es: 'Fuente de datos', pt: 'Fonte de dados' },
  giriT: { en: 'GIRI flood data', es: 'Datos de inundación GIRI', pt: 'Dados de inundação GIRI' },
  giriP: { en: 'The flood depths come from GIRI files stored on the platform server, for Colombia.',
           es: 'Las profundidades de inundación vienen de archivos GIRI guardados en el servidor de la plataforma, para Colombia.',
           pt: 'As profundidades de inundação vêm de arquivos GIRI guardados no servidor da plataforma, para a Colômbia.' },
  giriArch: { en: 'Available files', es: 'Archivos disponibles', pt: 'Arquivos disponíveis' },
  cieT: { en: 'Climate Impact Explorer (CIE v2) data', es: 'Datos del Climate Impact Explorer (CIE v2)', pt: 'Dados do Climate Impact Explorer (CIE v2)' },
  cieP: { en: 'Heat, drought, water stress and the context variables come from the Climate Impact Explorer API (CIE v2, Climate Analytics), downloaded live for Colombia.',
          es: 'El calor, la sequía, el estrés hídrico y las variables de contexto vienen de la API del Climate Impact Explorer (CIE v2, Climate Analytics), descargadas en vivo para Colombia.',
          pt: 'Calor, seca, estresse hídrico e as variáveis de contexto vêm da API do Climate Impact Explorer (CIE v2, Climate Analytics), baixadas ao vivo para a Colômbia.' },
  vers: { en: 'Versions', es: 'Versiones', pt: 'Versões' },
  motor: { en: 'engine', es: 'motor', pt: 'motor' }, datos: { en: 'data', es: 'datos', pt: 'dados' },
  pestana: { en: 'Tab', es: 'Pestaña', pt: 'Aba' },
  descargas: { en: 'Downloads in Results', es: 'Descargas en Results', pt: 'Downloads em Results' },
  descargasP: { en: 'In Results the tables can be downloaded as CSV files', es: 'En Results las tablas se pueden descargar como archivos CSV', pt: 'Em Results as tabelas podem ser baixadas como arquivos CSV' },
  sinSesionT: { en: 'Saving your work', es: 'Guardar su trabajo', pt: 'Salvar seu trabalho' },
  sinSesionP: { en: 'Without signing in nothing is saved: the portfolio, the calculation, the results and the conversation with the AI are lost when the page is reloaded or closed. When signed in (currently SEI staff only), the calculations are saved in the account.',
                es: 'Sin iniciar sesión no se guarda nada: el portafolio, el cálculo, los resultados y la conversación con la IA se pierden al recargar o cerrar la página. Con sesión iniciada (por ahora, solo personal de SEI) los cálculos se guardan en la cuenta.',
                pt: 'Sem entrar não se salva nada: o portfólio, o cálculo, os resultados e a conversa com a IA se perdem ao recarregar ou fechar a página. Com a sessão iniciada (por enquanto, apenas equipe do SEI) os cálculos ficam salvos na conta.' }
};
const PAGINA = { portfolio: 'Portfolio', 'climate-var': 'Climate VaR', results: 'Results', maps: 'Geovisor', ai: 'AI & Reports', guide: 'User guide & help' };
const nomPag = (p, l) => tr(PAGINA[p], l);

// ---- Variables climáticas (nombre, descripción y papel en el Climate VaR) ----
const rolDe = code => GU_ROLES.find(r => (r.codes || []).includes(code))
  || (code === 'flood_giri' ? GU_ROLES[0] : code === 'dis' ? GU_ROLES[8] : ['spei_gamma_12', 'wsi'].includes(code) ? GU_ROLES[2] : null);
for (const [code, v] of Object.entries(VARIABLES)) {
  const r = rolDe(code);
  agregar({ id: 'var.' + slug(code), pestana: 'guide', tipo: 'variable', clave: code,
    titulo: L3(l => tr(v.name, l)),
    texto: L3(l => [`${T2.variable[l]}: ${tr(v.name, l)} (${code}).`, tr(v.desc, l),
      `${T2.tipo[l]}: ${tr(v.type, l)}.` + (v.unit ? ` ${T2.unidad[l]}: ${tr(v.unit, l)}.` : ''), T2.peor[v.worse][l],
      r ? `${T2.rolEnModelo[l]}: ${l === 'es' ? r.rol : (GU_TXT[l].rol[r.rol] || r.rol)}. ${r[l]}` : ''].filter(Boolean).join(' ')),
    origen: L3(l => `${TX.guia[l]} › ${GU_TXT[l].p_roles}`),
    relacionadas: ['met.no-double-counting'] });
}

// ---- Tipologías (parámetros fijos) ----
{
  const tb = OPCIONES.help.typologies, cols = tb.columns;
  for (const fila of tb.data) {
    const o = Object.fromEntries(cols.map((c, i) => [c, fila[i]]));
    const nom = l => (CVAR_TIPOLOGIAS.find(t => t.id === o.tipologia) || {})[l] || o.descripcion;
    agregar({ id: 'tip.' + slug(o.tipologia), pestana: 'portfolio', tipo: 'tipologia', clave: o.tipologia,
      titulo: L3(l => `${T2.tipologia[l]}: ${nom(l)}`),
      texto: L3(l => `${T2.tipologia[l]} «${nom(l)}». ${T2.parametros[l]}: ` +
        cols.filter(c => !['tipologia', 'descripcion'].includes(c)).map(c => `${lbCol(c, l)} ${numero(o[c], l)}`).join('; ') + '. ' +
        GU_TXT[l].tip_2 + ' ' + GU_TXT[l].tip_1 + ` ${GU_TXT[l].tip_version}${OPCIONES.help.params_version}.`),
      origen: L3(l => `${TX.guia[l]} › ${GU_TXT[l].p_tip}`),
      relacionadas: ['met.what-the-user-provides-and-what-is-fixed', 'met.flood', 'met.heat', 'met.drought-and-water'] });
  }
}

// ---- Estados climáticos y RCP de inundación ----
agregar({ id: 'guia.estados', pestana: 'guide', tipo: 'concepto',
  titulo: L3(l => GU_TXT[l].p_estados),
  texto: L3(l => `${GU_TXT[l].p_estados}. ${GU_TXT[l].h_wl}: ${GU_TXT[l].tipo_wl} / ${GU_TXT[l].tipo_esc}. ${GU_TXT[l].estados_nota}`),
  origen: L3(l => `${TX.guia[l]} › ${GU_TXT[l].p_estados}`), relacionadas: ['met.climates', 'met.flood-over-time'] });

// ---- Fuentes de datos ----
{
  const inv = OPCIONES.help.giri_inventory;
  const filas = inv.data.map(r => Object.fromEntries(inv.columns.map((c, i) => [c, r[i]]))).filter(r => r.existe);
  const rcps = [...new Set(filas.map(r => r.rcp))], rps = [...new Set(filas.map(r => r.rp))].sort((a, b) => a - b);
  agregar({ id: 'fuente.giri', pestana: 'guide', tipo: 'fuente',
    titulo: L3(l => T2.giriT[l]),
    texto: L3(l => `${T2.giriP[l]} ${GU_ROLES[0][l]} ${T2.giriArch[l]}: ${rcps.join(', ')} × RP ${rps.join(', ')} (${filas.length}). ` +
      `${T2.vers[l]}: ${T2.datos[l]} ${OPCIONES.data_version}.`),
    origen: L3(l => `${TX.guia[l]} › ${GU_TXT[l].p_archivos} › ${GU_TXT[l].h_inv}`),
    relacionadas: ['met.flood-over-time', 'met.flood', 'met.climates'] });
  const modelo = ['labour-productivity-loss', 'spei_gamma_12', 'wsi'];
  const contexto = Object.keys(VARIABLES).filter(k => !modelo.includes(k) && k !== 'flood_giri');
  agregar({ id: 'fuente.cie', pestana: 'guide', tipo: 'fuente',
    titulo: L3(l => T2.cieT[l]),
    texto: L3(l => `${T2.cieP[l]} ${GU_ROLES[1][l]} ${GU_ROLES[2][l]} ` +
      `${l === 'es' ? 'Solo contexto' : GU_TXT[l].rol['Solo contexto']}: ${contexto.map(k => tr(VARIABLES[k].name, l)).join(', ')}. ` +
      PARRAFOS[l][PARRAFOS.en.findIndex(p => p.titulo === 'Climates')].texto + ` ${T2.vers[l]}: ${T2.motor[l]} ${OPCIONES.engine_version}.`),
    origen: L3(l => `${TX.guia[l]} › ${GU_TXT[l].p_archivos} › ${GU_TXT[l].h_log}`),
    relacionadas: ['met.climates', 'met.heat', 'met.drought-and-water', 'met.no-double-counting'] });
}

// ---- Results: qué muestra cada bloque (textos de results.js) ----
// Los textos con {x} se muestran con una palabra genérica en lugar del valor de cada cálculo
const HUECOS = {
  en: { a: 'the base year', b: 'the horizon', d: 'X', e: 'of each scenario', n: 'N', p: 'P', v: 'V', m: 'the currency', q: 'Q', c: 'C', s: 'the main channel' },
  es: { a: 'el año base', b: 'el horizonte', d: 'X', e: 'de cada escenario', n: 'N', p: 'P', v: 'V', m: 'la moneda', q: 'Q', c: 'C', s: 'el canal principal' },
  pt: { a: 'o ano base', b: 'o horizonte', d: 'X', e: 'de cada cenário', n: 'N', p: 'P', v: 'V', m: 'a moeda', q: 'Q', c: 'C', s: 'o canal principal' }
};
// Porcentajes que dependen de cada cálculo: se explican con palabras, sin letras sueltas que la IA pueda copiar
const HUECOS_PCT = {
  en: { d: 'the rate chosen in the Climate VaR tab', p: 'one minus the chosen confidence level' },
  es: { d: 'la tasa elegida en la pestaña Climate VaR', p: 'uno menos el nivel de confianza elegido' },
  pt: { d: 'a taxa escolhida na aba Climate VaR', p: 'um menos o nível de confiança escolhido' }
};
const trH = (k, l) => {
  let s = (I18N[l] && I18N[l][k]) ?? I18N.en[k] ?? k;
  s = s.replace(/\s?\(\{v\}\)/g, '').replace(/\{([dp])\}\s?%/g, (m, x) => HUECOS_PCT[l][x]);
  return s.replace(/\{(\w+)\}/g, (m, x) => HUECOS[l][x] ?? m).replace(/<[^>]+>/g, '');
};
// Oraciones de la Metodología (mismo orden en los tres idiomas)
const oraciones = (titulo, l) => PARRAFOS[l][PARRAFOS.en.findIndex(p => p.titulo === titulo)].texto.split(/(?<=\.)\s+(?=[A-ZÁÉÍÓÚ(])/);
const APORTES = l => oraciones('Metrics', l).slice(-1)[0];
const UNIDADES = l => oraciones('Climate VaR', l).slice(-2)[0];
const punto = s => /[.?!:]$/.test(s) ? s : s + '.';
const RES = [
  ['climate-var', 'Climate VaR', ['Present value of the climate losses between {a} and {b}, with a real discount rate of {d}% and constant prices. It is the average, the central Climate VaR, split into today’s loss maintained (the same in all scenarios) and the climate contribution (what changes between scenarios); the bad years are shown below, year by year.',
  ], ['met.climate-var', 'met.metrics']],
  ['horizontes', 'Climate VaR by horizon and discount rate: what the company already loses and what the climate adds', ['Averages. Today’s loss maintained is the baseline loss without climate change. The climate contribution is the difference. Part of the contribution in the first years is the jump between the baseline and the first reference year of the scenario, not a trend.'], ['met.short-term-reading']],
  ['ano-malo', 'A bad year (1 in {n}): how much the company loses in a single year', ['It is the loss of a single year that is exceeded with probability {p}%. It is calculated with the simulation of each reference year, so it does respond to the climate: it compares today with 2030, 2050 and the following years. It is not a sum of years and it is not discounted.',
    'Reading the variability: the spread between years (how frequent and strong the events are) stays the same in all scenarios, because the available climate data give mean levels and not changes in variability. That is why the climate raises the level of the loss, and the bad year grows together with the average. A multi-year adverse scenario is not shown: adding up many independent years dilutes the spread and would not reflect the effect of the climate.'], ['met.climate-var', 'met.metrics', 'param.alpha']],
  ['perdida-tiempo', 'Expected annual loss over time', ['Between reference years it is interpolated; after the last one it is held.'], ['met.climate-var']],
  ['cvar-amenaza', 'Which hazard does the Climate VaR come from?', [UNIDADES, APORTES], ['met.flood', 'met.heat', 'met.drought-and-water']],
  ['cvar-activo', 'Climate VaR by asset', [UNIDADES, APORTES], ['met.metrics']],
  ['perdida-un-ano', 'How large can the loss be in one year?', ['Loss in one year, by climate', 'Probability that the loss of one year is at least this (log scale)', 'Dotted line: from there the loss in bad years is averaged. Simulation, not a forecast.'], ['met.metrics', 'param.alpha']],
  ['amenaza-estado', 'Which hazard does the expected loss come from?', [APORTES], ['met.flood', 'met.heat', 'met.drought-and-water']],
  ['activos-extremos', 'Which assets weigh the most in the extreme years?', ['Average loss of the asset in the extreme years (contribution to the bad years), {m}', APORTES], ['met.metrics', 'met.dependence-between-channels']],
  ['calibracion', 'Calibration with the company’s history', ['Historical base: the past loss is the starting point and the climate only projects it (full factor). Calibrated curves: the curves rule and the history adjusts them with a weight that grows with the years of history. If the history includes assets, each asset moves towards its own and the company total is kept. The factor is applied equally to all climates.',
    'Tail review: the worst observed year compared with the model'], ['met.calibration-detail', 'met.mixed-model', 'param.apply_history']],
  ['avisos', null, ['The parameters by typology are ILLUSTRATIVE ({v}). Do not use these results as an official figure until they are calibrated.',
    'No history: the figures come only from the illustrative curves by typology, so they serve to see exposure and prioritise, not as expected loss. Upload the company’s loss history so that the past becomes the baseline.',
    'To see the Climate VaR choose at least one NGFS scenario with reference years and a horizon after the base year. Below you see the loss in one year by climate.'], ['met.limits', 'met.mixed-model']]
];
const AVISOS_T = { en: 'Notices in Results', es: 'Avisos en Results', pt: 'Avisos em Results' };
for (const [id, titulo, textos, rel] of RES) {
  agregar({ id: 'res.' + id, pestana: 'results', tipo: 'resultado',
    titulo: L3(l => titulo ? trH(titulo, l) : AVISOS_T[l]),
    texto: L3(l => [titulo ? punto(trH(titulo, l)) : '', ...textos.map(k => punto(typeof k === 'function' ? k(l) : trH(k, l)))].filter(Boolean).join(' ')),
    origen: L3(l => `${nomPag('results', l)} › ${titulo ? trH(titulo, l) : AVISOS_T[l]}`), relacionadas: rel });
}
{
  const CSV = [['cvar_portafolio.csv', 'Portfolio (CSV)'], ['cvar_por_activo.csv', 'By asset (CSV)'], ['climate_var_horizontes.csv', 'Horizons (CSV)'],
    ['climate_var_ano_malo.csv', 'Bad year (CSV)'], ['climate_var_portafolio.csv', 'Portfolio (CSV)'], ['climate_var_por_activo.csv', 'By asset (CSV)'],
    ['cvar_hoja_de_supuestos.csv', 'Assumptions sheet (CSV)']];
  agregar({ id: 'res.descargas', pestana: 'results', tipo: 'como',
    titulo: L3(l => T2.descargas[l]),
    texto: L3(l => `${T2.descargasP[l]}: ${CSV.map(([f, e]) => `${tr(e, l)} (${f})`).join('; ')}. ` +
      PARRAFOS[l][PARRAFOS.en.findIndex(p => p.titulo === 'What the user provides and what is fixed')].texto.split('. ').slice(-1)[0]),
    origen: L3(l => `${nomPag('results', l)} › ${trH('Detail by asset', l)}`), relacionadas: ['met.what-the-user-provides-and-what-is-fixed'] });
}

// ---- Índices: qué gráficos, tablas y mapas tiene la plataforma (para no negar lo que existe) ----
const T3 = {
  resT: { en: 'Charts and tables in Results', es: 'Gráficos y tablas en Results', pt: 'Gráficos e tabelas em Results' },
  resP: { en: 'After calculating the Climate VaR, the Results tab shows these charts and tables', es: 'Después de calcular el Climate VaR, la pestaña Results muestra estos gráficos y tablas',
          pt: 'Depois de calcular o Climate VaR, a aba Results mostra estes gráficos e tabelas' },
  resD: { en: 'All the tables can be downloaded as CSV files and as a ZIP with all the results.', es: 'Todas las tablas se pueden descargar como archivos CSV y en un ZIP con todos los resultados.',
          pt: 'Todas as tabelas podem ser baixadas como arquivos CSV e em um ZIP com todos os resultados.' },
  geoT: { en: 'Maps in the Geovisor', es: 'Mapas en el Geovisor', pt: 'Mapas no Geovisor' },
  geoP: { en: 'The Geovisor tab has a 2D map and a 3D globe, side by side, with the assets of the portfolio. After calculating the Climate VaR it shows these map views',
          es: 'La pestaña Geovisor tiene un mapa 2D y un globo 3D, uno al lado del otro, con los activos del portafolio. Después de calcular el Climate VaR muestra estas vistas en los mapas',
          pt: 'A aba Geovisor tem um mapa 2D e um globo 3D, lado a lado, com os ativos do portfólio. Depois de calcular o Climate VaR mostra estas vistas nos mapas' }
};
agregar({ id: 'res.indice', pestana: 'results', tipo: 'resultado',
  titulo: L3(l => T3.resT[l]),
  texto: L3(l => `${T3.resP[l]}: ` + RES.filter(r => r[1]).map(r => trH(r[1], l).replace(/[.?]$/, '')).join('; ') + `. ${T3.resD[l]}`),
  origen: L3(l => `${nomPag('results', l)}`), relacionadas: RES.filter(r => r[1]).map(r => 'res.' + r[0]) });
agregar({ id: 'geo.indice', pestana: 'maps', tipo: 'resultado',
  titulo: L3(l => T3.geoT[l]),
  texto: L3(l => `${T3.geoP[l]}: ${['t_cvar', 't_cie', 't_giri'].map(k => MP_TXT[l][k]).join('; ')}. ` +
    TOUR_PASOS.filter(p => p.page === 'maps').slice(1).map(p => `${p[l][0].replace(/^\d+\s*·\s*/, '')}: ${textoPlano(p[l][1])}`).join(' ')),
  origen: L3(l => `${nomPag('maps', l)}`), relacionadas: ['geo.cvar', 'geo.cie', 'geo.giri'] });

// ---- Geovisor: vistas del Climate VaR (MP_TXT) ----
for (const [k, n, extra] of [['cvar', 'n_cvar', ['eal', 'cola']], ['cie', 'n_cie', ['variable', 'diff']], ['giri', 'n_giri', ['rp', 'raster', 'radio']]]) {
  agregar({ id: 'geo.' + k, pestana: 'maps', tipo: 'resultado',
    titulo: L3(l => MP_TXT[l]['t_' + k]),
    texto: L3(l => `${nomPag('maps', l)} › ${MP_TXT[l].que}: ${MP_TXT[l]['t_' + k]}. ${MP_TXT[l][n]} ` +
      extra.map(x => MP_TXT[l][x].replace('{e}', HUECOS[l].a)).join('; ') + '. ' + MP_TXT[l].calcula),
    origen: L3(l => `${nomPag('maps', l)} › ${MP_TXT[l]['t_' + k]}`),
    relacionadas: k === 'giri' ? ['fuente.giri', 'met.flood'] : k === 'cie' ? ['fuente.cie', 'met.climates'] : ['res.activos-extremos'] });
}

// ---- Qué hace cada pestaña (ventana de bienvenida) y términos de uso ----
const ID_PAG = ['portfolio', 'climate-var', 'results', 'maps', 'ai', 'guide'];
BV_TXT.en.tabs.forEach((_, i) => {
  agregar({ id: 'pestana.' + ID_PAG[i], pestana: ID_PAG[i], tipo: 'como',
    titulo: L3(l => `${T2.pestana[l]} ${BV_TXT[l].tabs[i][1]}`),
    texto: L3(l => `${T2.pestana[l]} ${BV_TXT[l].tabs[i][1]}: ${BV_TXT[l].tabs[i][2]}`),
    origen: L3(l => `${BV_TXT[l].sub} › ${BV_TXT[l].que}`) });
});
agregar({ id: 'general.terminos', pestana: 'general', tipo: 'limite',
  titulo: L3(l => BV_TXT[l].terminos), texto: L3(l => `${BV_TXT[l].terminos}: ${BV_TXT[l].aviso}`),
  origen: L3(l => `${BV_TXT[l].sub}`), relacionadas: ['met.limits'] });

// ---- Cómo hacer: los pasos del recorrido guiado ----
TOUR_PASOS.forEach((p, i) => {
  const tit = l => p[l][0].replace(/^\d+\s*·\s*/, '');
  agregar({ id: `como.${String(i).padStart(2, '0')}-${slug(p.en[0].replace(/^\d+\s*·\s*/, ''))}`, pestana: p.page, tipo: 'como',
    titulo: L3(tit),
    texto: L3(l => `${nomPag(p.page, l)} › ${tit(l)}: ${textoPlano(p[l][1])}`),
    origen: L3(l => `${tr('Guided tour', l)} › ${p[l][0]}`) });
});

// ---- Sesión: guardar el trabajo ----
agregar({ id: 'como.sesion', pestana: 'general', tipo: 'como',
  titulo: L3(l => T2.sinSesionT[l]),
  texto: L3(l => `${T2.sinSesionP[l]} ${SS_TXT[l].con}: ${SS_TXT[l].con_p.replace(/\s*\([^)]*\{m\}[^)]*\)/, '')} ${SS_TXT[l].guardados}: ${SS_TXT[l].abrir}, ${SS_TXT[l].renombrar}, ${SS_TXT[l].borrar}. ${SS_TXT[l].reusado}`),
  origen: L3(l => `${nomPag('climate-var', l)} › ${SS_TXT[l].con}`) });

// ---------- Controles ----------
const ids = new Set();
for (const f of fichas) {
  if (ids.has(f.id)) throw new Error('Id repetido: ' + f.id);
  ids.add(f.id);
  for (const l of LANGS) if (!f.texto[l] || !f.titulo[l]) throw new Error(`Ficha ${f.id} sin texto en ${l}`);
}
// Etiquetas sin traducción: se avisa (la ficha saldría en inglés)
const sinTraducir = [];
for (const [, etiqueta] of P) for (const l of ['es', 'pt']) if (tr(etiqueta, l) === etiqueta) sinTraducir.push(`${l}: ${etiqueta}`);

// ---------- Salidas ----------
const palabras = s => s.split(/\s+/).filter(Boolean).length;
fs.writeFileSync(path.join(OUT, 'fichas.json'), JSON.stringify({
  generado: new Date().toISOString().slice(0, 10), fuente: '2.0 docs (guide.js, climatevar.js, i18n.js)', fichas
}, null, 2) + '\n');

const md = [];
md.push('# Base de conocimiento · Revisión de fichas (lotes 1 y 2)', '');
md.push(`Generado el ${new Date().toISOString().slice(0, 10)} desde los textos de la plataforma. ${fichas.length} fichas, cada una en EN/ES/PT.`, '');
md.push('Cómo revisar: lea cada ficha en español. Si el contenido es correcto, marque **revisada**. Si algo está mal o falta, anote la corrección debajo de la ficha. Las versiones en inglés y portugués salen de la misma fuente (la Guía y las traducciones de la plataforma).', '');
const grupos = [['concepto', 'Metodología y conceptos (Guía de usuario y ayuda)'], ['parametro', 'Parámetros del Climate VaR'], ['variable', 'Variables climáticas'], ['tipologia', 'Tipologías'], ['fuente', 'Fuentes de datos'], ['resultado', 'Results y Geovisor: qué muestra cada bloque'], ['como', 'Cómo hacer'], ['limite', 'Términos y límites']];
for (const [tipo, nombre] of grupos) {
  md.push(`## ${nombre}`, '');
  for (const f of fichas.filter(x => x.tipo === tipo)) {
    md.push(`### ${f.titulo.es}`, '');
    md.push(`\`${f.id}\` · ${f.origen.es} · ${palabras(f.texto.es)} palabras`, '');
    md.push(f.texto.es, '');
    if (f.relacionadas.length) md.push(`Relacionadas: ${f.relacionadas.map(r => '`' + r + '`').join(', ')}`, '');
    md.push('<details><summary>EN / PT</summary>', '', `**EN** · ${f.texto.en}`, '', `**PT** · ${f.texto.pt}`, '', '</details>', '');
    md.push('- [ ] revisada', '');
  }
}
fs.writeFileSync(path.join(OUT, 'revision_fichas.md'), md.join('\n'));

console.log(`${fichas.length} fichas: ` + Object.entries(fichas.reduce((o, f) => (o[f.tipo] = (o[f.tipo] || 0) + 1, o), {})).map(([k, v]) => `${k} ${v}`).join(', '));
const lp = fichas.map(f => palabras(f.texto.es));
console.log(`palabras por ficha (es): min ${Math.min(...lp)}, max ${Math.max(...lp)}`);
if (sinTraducir.length) console.log('Etiquetas sin traducción:\n  ' + sinTraducir.join('\n  '));
