// =========================================================================
// ACE · NOMBRES VISIBLES EN LOS TRES IDIOMAS
// El motor (igual que la app de R) usa nombres internos en español: columnas como "perdida_ano_malo",
// valores como "base histórica" o "planta_procesamiento" y mensajes. En pantalla se muestran en el
// idioma elegido; las descargas CSV conservan los nombres originales del motor.
// =========================================================================

const lbL = () => (['en', 'es', 'pt'].includes(currentLang) ? currentLang : 'en');
const lb3 = (en, es, pt) => ({ en, es, pt });

// --- Encabezados de las tablas ------------------------------------------------
const LB_COLS = {
  escenario: lb3('Scenario', 'Escenario', 'Cenário'),
  estado: lb3('Climate', 'Clima', 'Clima'),
  activo: lb3('Asset', 'Activo', 'Ativo'),
  tipologia: lb3('Typology', 'Tipología', 'Tipologia'),
  valor_reposicion: lb3('Replacement value', 'Valor de reposición', 'Valor de reposição'),
  ingresos_anuales: lb3('Annual revenue', 'Ingresos anuales', 'Receita anual'),
  horizonte_anos: lb3('Horizon (years)', 'Horizonte (años)', 'Horizonte (anos)'),
  hasta_anio: lb3('Up to year', 'Hasta el año', 'Até o ano'),
  tasa_descuento_pct: lb3('Discount rate (%)', 'Tasa de descuento (%)', 'Taxa de desconto (%)'),
  ClimateVaR_promedio: lb3('Climate VaR (average)', 'Climate VaR (promedio)', 'Climate VaR (média)'),
  perdida_de_hoy_mantenida: lb3('Today’s loss maintained', 'Pérdida de hoy mantenida', 'Perda de hoje mantida'),
  aporte_del_clima: lb3('Climate contribution', 'Aporte del clima', 'Contribuição do clima'),
  aporte_del_clima_pct: lb3('Climate contribution (%)', 'Aporte del clima (%)', 'Contribuição do clima (%)'),
  anio: lb3('Year', 'Año', 'Ano'),
  perdida_esperada_anual: lb3('Expected annual loss', 'Pérdida esperada anual', 'Perda anual esperada'),
  perdida_ano_malo: lb3('Loss in a bad year', 'Pérdida en un año malo', 'Perda em um ano ruim'),
  ano_malo_veces_promedio: lb3('Bad year / average (times)', 'Año malo / promedio (veces)', 'Ano ruim / média (vezes)'),
  ano_malo_pct_valor: lb3('Bad year (% of value)', 'Año malo (% del valor)', 'Ano ruim (% do valor)'),
  probabilidad_ano_malo: lb3('Probability of the bad year', 'Probabilidad del año malo', 'Probabilidade do ano ruim'),
  ClimateVaR: lb3('Climate VaR', 'Climate VaR', 'Climate VaR'),
  ClimateVaR_pct_valor: lb3('Climate VaR (% of value)', 'Climate VaR (% del valor)', 'Climate VaR (% do valor)'),
  ClimateVaR_cola_aporte: lb3('Contribution to bad years', 'Aporte a años malos', 'Contribuição para anos ruins'),
  ClimateVaR_inundacion: lb3('Climate VaR flood', 'Climate VaR inundación', 'Climate VaR inundação'),
  ClimateVaR_calor: lb3('Climate VaR heat', 'Climate VaR calor', 'Climate VaR calor'),
  ClimateVaR_sequia: lb3('Climate VaR drought and water', 'Climate VaR sequía y agua', 'Climate VaR seca e água'),
  EAL: lb3('Expected annual loss', 'Pérdida esperada anual', 'Perda anual esperada'),
  Cola_aporte: lb3('Contribution to bad years', 'Aporte a años malos', 'Contribuição para anos ruins'),
  Cola_aporte_pct_portafolio: lb3('Contribution to bad years (% of portfolio)', 'Aporte a años malos (% del portafolio)', 'Contribuição para anos ruins (% do portfólio)'),
  EAL_pct_valor: lb3('Expected loss (% of value)', 'Pérdida esperada (% del valor)', 'Perda esperada (% do valor)'),
  EAL_inundacion: lb3('Expected loss flood', 'Pérdida esperada inundación', 'Perda esperada inundação'),
  EAL_calor: lb3('Expected loss heat', 'Pérdida esperada calor', 'Perda esperada calor'),
  EAL_sequia: lb3('Expected loss drought and water', 'Pérdida esperada sequía y agua', 'Perda esperada seca e água'),
  canal: lb3('Channel', 'Canal', 'Canal'),
  anos_historia: lb3('Years of history', 'Años de historia', 'Anos de histórico'),
  anos_efectivos: lb3('Effective years', 'Años efectivos', 'Anos efetivos'),
  perdida_observada_anual: lb3('Observed annual loss', 'Pérdida anual observada', 'Perda anual observada'),
  EAL_modelo_sin_calibrar: lb3('Model expected loss (uncalibrated)', 'Pérdida esperada del modelo (sin calibrar)', 'Perda esperada do modelo (sem calibrar)'),
  razon_obs_modelo: lb3('Observed / model', 'Observado / modelo', 'Observado / modelo'),
  credibilidad: lb3('Credibility', 'Credibilidad', 'Credibilidade'),
  factor_aplicado: lb3('Factor applied', 'Factor aplicado', 'Fator aplicado'),
  modo_efectivo: lb3('Mode', 'Modo', 'Modo'),
  nivel: lb3('Level of the history', 'Nivel del historial', 'Nível do histórico'),
  incluido_en_total: lb3('In the total', 'En el total', 'No total'),
  nota: lb3('Note', 'Nota', 'Nota'),
  peor_ano_observado: lb3('Worst observed year', 'Peor año observado', 'Pior ano observado'),
  prob_modelada_de_superarla: lb3('Modelled probability of exceeding it', 'Probabilidad modelada de superarlo', 'Probabilidade modelada de superá-lo'),
  veces_esperadas_en_el_periodo: lb3('Expected times in the period', 'Veces esperadas en el periodo', 'Vezes esperadas no período'),
  lectura: lb3('Reading', 'Lectura', 'Leitura'),
  // Guía de usuario y ayuda
  variable: lb3('Variable', 'Variable', 'Variável'),
  rol: lb3('Role', 'Rol', 'Papel'),
  canal_o_motivo: lb3('Channel or reason', 'Canal o motivo', 'Canal ou motivo'),
  max_dias_interrupcion: lb3('Max. days of interruption', 'Máx. días de interrupción', 'Máx. dias de interrupção'),
  intensidad_laboral: lb3('Labour intensity', 'Intensidad laboral', 'Intensidade de trabalho'),
  dependencia_agua: lb3('Water dependence', 'Dependencia del agua', 'Dependência de água'),
  etiqueta: lb3('Climate', 'Clima', 'Clima'),
  tipo: lb3('Type', 'Tipo', 'Tipo'),
  rcp: lb3('Flood RCP', 'RCP de inundación', 'RCP de inundação'),
  nivel_calentamiento_API: lb3('Warming level reported by the API (°C)', 'Calentamiento que reporta la API (°C)', 'Aquecimento informado pela API (°C)'),
  fuente: lb3('Source', 'Fuente', 'Fonte'),
  ok: lb3('Downloaded', 'Descargado', 'Baixado'),
  error: lb3('Error', 'Error', 'Erro'),
  url: lb3('Address (URL)', 'Dirección (URL)', 'Endereço (URL)'),
  rp: lb3('Return period (years)', 'Período de retorno (años)', 'Período de retorno (anos)'),
  archivo: lb3('File', 'Archivo', 'Arquivo'),
  existe: lb3('Found', 'Encontrado', 'Encontrado')
};

function lbCol(c) {
  if (LB_COLS[c]) return LB_COLS[c][lbL()];
  let m = /^dano_([\d.]+)$/.exec(c);
  if (m) return { en: `Damage at ${m[1]} m`, es: `Daño a ${m[1]} m`, pt: `Dano a ${m[1]} m` }[lbL()];
  m = /^RP(\d+)$/.exec(c);
  if (m) return { en: `${m[1]}-year return period`, es: `Período de retorno ${m[1]} años`, pt: `Período de retorno ${m[1]} anos` }[lbL()];
  if (typeof MP_VARS !== 'undefined' && MP_VARS[c]) return mpVar(c);   // variables CIE
  return c;
}

// --- Valores internos del motor ---------------------------------------------------
const LB_VALORES = {
  'base histórica': lb3('historical base', 'base histórica', 'base histórica'),
  'curvas calibradas': lb3('calibrated curves', 'curvas calibradas', 'curvas calibradas'),
  'curvas sin calibrar': lb3('uncalibrated curves', 'curvas sin calibrar', 'curvas sem calibrar'),
  'empresa': lb3('company', 'empresa', 'empresa'),
  'activo': lb3('asset', 'activo', 'ativo'),
  'activo + empresa': lb3('asset + company', 'activo + empresa', 'ativo + empresa'),
  'ok': lb3('ok', 'ok', 'ok'),
  'api': lb3('CIE API', 'API de CIE', 'API do CIE'),
  'cache': lb3('saved copy', 'copia guardada', 'cópia salva'),
  'Genera pérdida': lb3('Generates loss', 'Genera pérdida', 'Gera perda'),
  'Solo contexto': lb3('Context only', 'Solo contexto', 'Somente contexto'),
  'Mueve la inundación en el tiempo': lb3('Moves flood over time', 'Mueve la inundación en el tiempo', 'Move a inundação no tempo'),
  // notas de la calibración
  'historia corta (menos de 10 años)': lb3('short history (less than 10 years)', 'historia corta (menos de 10 años)', 'histórico curto (menos de 10 anos)'),
  'lo observado y las curvas ilustrativas difieren más de 4 veces: revisar': lb3('the observed losses and the illustrative curves differ more than 4 times: review', 'lo observado y las curvas ilustrativas difieren más de 4 veces: revisar', 'o observado e as curvas ilustrativas diferem mais de 4 vezes: revisar'),
  'factor en el límite': lb3('factor at the limit', 'factor en el límite', 'fator no limite'),
  'hay pérdidas en activos sin pérdida modelada: no se reflejan': lb3('there are losses in assets without modelled loss: they are not reflected', 'hay pérdidas en activos sin pérdida modelada: no se reflejan', 'há perdas em ativos sem perda modelada: não são refletidas'),
  'incluye pérdidas sin canal repartidas con el modelo (estimado)': lb3('includes losses without channel split by the model (estimated)', 'incluye pérdidas sin canal repartidas con el modelo (estimado)', 'inclui perdas sem canal repartidas pelo modelo (estimado)'),
  'sin registros en el historial: se usan las curvas ilustrativas sin calibrar': lb3('no records in the history: the illustrative curves are used without calibration', 'sin registros en el historial: se usan las curvas ilustrativas sin calibrar', 'sem registros no histórico: usam-se as curvas ilustrativas sem calibrar'),
  'el modelo no da pérdida en este canal: no se puede proyectar': lb3('the model gives no loss in this channel: it cannot be projected', 'el modelo no da pérdida en este canal: no se puede proyectar', 'o modelo não dá perda neste canal: não é possível projetar'),
  // lectura de la revisión de la cola
  'El modelo ve el peor año observado como muy raro: la cola podría estar subestimada.': lb3('The model sees the worst observed year as very rare: the tail could be underestimated.', 'El modelo ve el peor año observado como muy raro: la cola podría estar subestimada.', 'O modelo vê o pior ano observado como muito raro: a cauda pode estar subestimada.'),
  'El modelo ve el peor año observado como común: la cola podría estar sobreestimada.': lb3('The model sees the worst observed year as common: the tail could be overestimated.', 'El modelo ve el peor año observado como común: la cola podría estar sobreestimada.', 'O modelo vê o pior ano observado como comum: a cauda pode estar superestimada.'),
  'El peor año observado es compatible con el modelo.': lb3('The worst observed year is consistent with the model.', 'El peor año observado es compatible con el modelo.', 'O pior ano observado é compatível com o modelo.')
};

/** Mensajes del motor con números (avisos del historial y notas) */
const LB_PATRONES = [
  [/^El historial se llevó a pesos de (\d+) con una inflación anual de ([\d.,]+)% \(supuesto editable; conviene usar el IPC real\)\.$/,
    m => ({ en: `The history was brought to ${m[1]} prices with an annual inflation of ${m[2]}% (editable assumption; it is better to use the real CPI).`,
            es: m[0],
            pt: `O histórico foi levado a preços de ${m[1]} com uma inflação anual de ${m[2]}% (premissa editável; convém usar o IPCA real).` })],
  [/^Revisa las unidades: la pérdida anual del historial es ([\d.,e+-]+)% del valor del portafolio\. ¿Están en la misma moneda y unidad \(pesos o millones de pesos\)\?$/,
    m => ({ en: `Check the units: the annual loss of the history is ${m[1]}% of the portfolio value. Are they in the same currency and unit (pesos or millions of pesos)?`,
            es: m[0],
            pt: `Revise as unidades: a perda anual do histórico é ${m[1]}% do valor do portfólio. Estão na mesma moeda e unidade (pesos ou milhões de pesos)?` })],
  [/^el portafolio creció durante el historial: ([\d.]+) años efectivos de (\d+)$/,
    m => ({ en: `the portfolio grew during the history: ${m[1]} effective years out of ${m[2]}`, es: m[0],
            pt: `o portfólio cresceu durante o histórico: ${m[1]} anos efetivos de ${m[2]}` })]
];

/** Un texto del motor en el idioma elegido (las notas vienen unidas con " | ") */
function lbMotor(s) {
  if (s == null || typeof s !== 'string') return s;
  return s.split(' | ').map(p => {
    if (LB_VALORES[p]) return LB_VALORES[p][lbL()];
    for (const [re, f] of LB_PATRONES) { const m = re.exec(p); if (m) return f(m)[lbL()]; }
    return p;
  }).join(' | ');
}

/** Versión de los parámetros ("defaults-ilustrativos-0.2") */
function lbVersion(v) {
  const m = /^defaults-ilustrativos-(.+)$/.exec(String(v || ''));
  return m ? { en: `illustrative defaults ${m[1]}`, es: `valores ilustrativos ${m[1]}`, pt: `valores ilustrativos ${m[1]}` }[lbL()] : v;
}

const lbSiNo = v => (v ? { en: 'Yes', es: 'Sí', pt: 'Sim' } : { en: 'No', es: 'No', pt: 'Não' })[lbL()];

/** Valor de una celda en el idioma elegido, según su columna */
function lbValor(c, v, r) {
  if (v == null) return v;
  if (typeof v === 'boolean') return lbSiNo(v);
  if (typeof v !== 'string') return v;
  if (c === 'tipologia' && typeof tipNombre === 'function') return tipNombre(v);
  if (c === 'escenario' && typeof escNombre === 'function') return escNombre(v);
  if (c === 'estado' && typeof rsEstado === 'function' && r) return rsEstado(v, r);
  if (c === 'canal' && typeof rsAmenaza === 'function') return rsAmenaza(v);
  if (c === 'variable' && typeof MP_VARS !== 'undefined' && MP_VARS[v]) return mpVar(v);
  if (c === 'rcp' && /^rcp(\d)(\d)$/.test(v)) return v.replace(/^rcp(\d)(\d)$/, 'RCP $1.$2');
  return lbMotor(v);
}
