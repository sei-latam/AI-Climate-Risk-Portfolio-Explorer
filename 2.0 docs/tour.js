// =========================================================================
// ACE · BIENVENIDA Y RECORRIDO GUIADO
// Bienvenida: qué hace cada pestaña + términos; al aceptar se ofrece el recorrido.
// Recorrido: el usuario hace el ejemplo completo (portafolio → Climate VaR → resultados → geovisor →
// IA → ayuda) con "Atrás" y "Siguiente". Es un manual interactivo: no reemplaza a los agentes de IA.
// =========================================================================

// --- Bienvenida ----------------------------------------------------------------
const BV_TXT = {
  en: {
    titulo: 'AI Climate Risk Portfolio Explorer', sub: 'Welcome · Terms and conditions of use',
    que: 'What you can do in each tab',
    tabs: [
      ['fa-briefcase', 'Portfolio', 'Choose the climate variable and upload or create your portfolio: the assets and, optionally, the loss history.'],
      ['fa-calculator', 'Climate VaR', 'Choose the scenarios, years and horizon, see the exposure metrics of the portfolio and calculate its Climate VaR.'],
      ['fa-chart-column', 'Results', 'Read the Climate VaR, the loss in a bad year, the calibration with your history and download the tables.'],
      ['fa-map-location-dot', 'Geovisor', 'One map in 3D or 2D with exactly what you selected: climate layers, flood, risk by asset, spatial analysis and comparison.'],
      ['fa-robot', 'AI Analysis', 'Ask the assistant about the platform, your portfolio and your results; it can also do actions for you.'],
      ['fa-circle-question', 'Help', 'How to use each tab, methodology, variables, typologies, climate states and data files.']
    ],
    terminos: 'Terms and conditions',
    aviso: 'SEI is not responsible for the results and/or decisions derived from the use of data or combinations of layers displayed on the platform. The platform does not provide investment, financial or legal advice: its results serve to prioritise and compare the physical climate risk of the assets.',
    rechazar: 'Decline', aceptar: 'Accept',
    tour_t: 'Would you like a guided tour?',
    tour_p: 'In a few steps you will build the example portfolio, calculate the Climate VaR, read the results, explore the Geovisor and learn how to ask the AI assistant. You can go back or leave at any moment.',
    tour_si: 'Start the tour', tour_no: 'Not now'
  },
  es: {
    titulo: 'AI Climate Risk Portfolio Explorer', sub: 'Bienvenida · Términos y condiciones de uso',
    que: 'Qué puede hacer en cada pestaña',
    tabs: [
      ['fa-briefcase', 'Portafolio', 'Elija la variable climática y suba o cree su portafolio: los activos y, si lo tiene, el historial de pérdidas.'],
      ['fa-calculator', 'Climate VaR', 'Elija los escenarios, los años y el horizonte, vea las métricas de exposición del portafolio y calcule su Climate VaR.'],
      ['fa-chart-column', 'Resultados', 'Lea el Climate VaR, la pérdida en un año malo, la calibración con su historial y descargue las tablas.'],
      ['fa-map-location-dot', 'Geovisor', 'Un mapa en 3D o 2D con exactamente lo que seleccionó: capas climáticas, inundación, riesgo por activo, análisis espacial y comparación.'],
      ['fa-robot', 'Análisis con IA', 'Pregúntele al asistente sobre la plataforma, su portafolio y sus resultados; también puede hacer acciones por usted.'],
      ['fa-circle-question', 'Ayuda', 'Cómo usar cada pestaña, metodología, variables, tipologías, estados climáticos y archivos de datos.']
    ],
    terminos: 'Términos y condiciones',
    aviso: 'SEI no se hace responsable de los resultados ni de las decisiones derivadas del uso de los datos o de las combinaciones de capas que se muestran en la plataforma. La plataforma no ofrece asesoría de inversión, financiera ni legal: sus resultados sirven para priorizar y comparar el riesgo físico del clima en los activos.',
    rechazar: 'Rechazar', aceptar: 'Aceptar',
    tour_t: '¿Quiere hacer el recorrido guiado?',
    tour_p: 'En unos pasos va a armar el portafolio de ejemplo, calcular el Climate VaR, leer los resultados, explorar el Geovisor y aprender a consultar al asistente de IA. Puede volver atrás o salir en cualquier momento.',
    tour_si: 'Empezar el recorrido', tour_no: 'Ahora no'
  },
  pt: {
    titulo: 'AI Climate Risk Portfolio Explorer', sub: 'Boas-vindas · Termos e condições de uso',
    que: 'O que você pode fazer em cada aba',
    tabs: [
      ['fa-briefcase', 'Portfólio', 'Escolha a variável climática e carregue ou crie seu portfólio: os ativos e, se tiver, o histórico de perdas.'],
      ['fa-calculator', 'Climate VaR', 'Escolha os cenários, os anos e o horizonte, veja as métricas de exposição do portfólio e calcule seu Climate VaR.'],
      ['fa-chart-column', 'Resultados', 'Leia o Climate VaR, a perda em um ano ruim, a calibração com seu histórico e baixe as tabelas.'],
      ['fa-map-location-dot', 'Geovisor', 'Um mapa em 3D ou 2D com exatamente o que você selecionou: camadas climáticas, inundação, risco por ativo, análise espacial e comparação.'],
      ['fa-robot', 'Análise com IA', 'Pergunte ao assistente sobre a plataforma, seu portfólio e seus resultados; ele também pode fazer ações por você.'],
      ['fa-circle-question', 'Ajuda', 'Como usar cada aba, metodologia, variáveis, tipologias, estados climáticos e arquivos de dados.']
    ],
    terminos: 'Termos e condições',
    aviso: 'O SEI não se responsabiliza pelos resultados nem pelas decisões derivadas do uso dos dados ou das combinações de camadas exibidas na plataforma. A plataforma não oferece assessoria de investimento, financeira nem jurídica: seus resultados servem para priorizar e comparar o risco físico do clima nos ativos.',
    rechazar: 'Recusar', aceptar: 'Aceitar',
    tour_t: 'Quer fazer o tour guiado?',
    tour_p: 'Em poucos passos você vai montar o portfólio de exemplo, calcular o Climate VaR, ler os resultados, explorar o Geovisor e aprender a consultar o assistente de IA. Você pode voltar ou sair a qualquer momento.',
    tour_si: 'Começar o tour', tour_no: 'Agora não'
  }
};
const bvT = k => (BV_TXT[currentLang] || BV_TXT.en)[k];
let bvFase = 'terminos';   // 'terminos' → 'tour'

function renderBienvenida() {
  const modal = document.getElementById('welcome-modal');
  if (!modal || modal.classList.contains('hidden')) return;
  const caja = document.getElementById('welcome-box');
  if (!caja) return;
  const cab = `<div class="px-6 py-4 border-b border-slate-800 flex items-center gap-3 bg-slate-950/50">
      <img src="logo-inst1.png" alt="SEI" class="h-8 w-auto object-contain">
      <div class="h-6 w-[1px] bg-slate-700"></div>
      <div><h2 class="text-lg font-bold text-white tracking-wide leading-none">${bvT('titulo')}</h2>
        <p class="text-[11px] text-slate-400 font-medium mt-0.5">${bvT('sub')}</p></div>
    </div>`;
  if (bvFase === 'tour') {
    caja.innerHTML = `${cab}
      <div class="p-6 space-y-3 text-sm leading-relaxed text-slate-300">
        <p class="text-base font-bold text-white flex items-center gap-2"><i class="fa-solid fa-route text-blue-400"></i>${bvT('tour_t')}</p>
        <p>${bvT('tour_p')}</p>
      </div>
      <div class="px-6 py-4 border-t border-slate-800 bg-slate-950/50 flex justify-end gap-3">
        <button type="button" onclick="bvCerrar()" class="bv-btn-sec">${bvT('tour_no')}</button>
        <button type="button" onclick="bvCerrar(); tourIniciar()" class="bv-btn-pri"><i class="fa-solid fa-play text-xs"></i> ${bvT('tour_si')}</button>
      </div>`;
    return;
  }
  caja.innerHTML = `${cab}
    <div class="p-6 overflow-y-auto space-y-4 text-sm leading-relaxed text-slate-300">
      <p>${t('welcome.p1')}</p>
      <div>
        <p class="font-bold text-white mb-2">${bvT('que')}</p>
        <ul class="bv-tabs">${bvT('tabs').map(([ic, n, d]) => `<li><i class="fa-solid ${ic}"></i><div><b>${n}</b><span>${d}</span></div></li>`).join('')}</ul>
      </div>
      <div>
        <p class="font-bold text-white mb-1.5">${bvT('terminos')}</p>
        <div class="bg-slate-800/50 p-2 rounded-lg border-l-4 border-blue-500 text-slate-300 text-xs">${bvT('aviso')}</div>
      </div>
    </div>
    <div class="px-6 py-4 border-t border-slate-800 bg-slate-950/50 flex justify-end gap-3">
      <button type="button" onclick="bvCerrar()" class="bv-btn-sec">${bvT('rechazar')}</button>
      <button type="button" onclick="bvFase = 'tour'; renderBienvenida()" class="bv-btn-pri"><i class="fa-solid fa-check text-xs"></i> ${bvT('aceptar')}</button>
    </div>`;
}

function bvCerrar() { document.getElementById('welcome-modal')?.classList.add('hidden'); }

// --- Recorrido guiado ----------------------------------------------------------------
const $q = sel => () => document.querySelector(sel);
const $card = id => () => document.getElementById(id)?.parentElement;
const $nth = (sel, i) => () => document.querySelectorAll(sel)[i];
const abrir = (...ids) => () => ids.forEach(id => document.getElementById(id)?.classList.remove('hidden'));

/** Carga el ejemplo de la app de R: las dos plantillas (activos e historial), como si el usuario las subiera */
async function tourCargarEjemplo() {
  try {
    const [a, h] = await Promise.all(['assets', 'history'].map(k => fetch(`${CVAR_API}/templates/${k}`).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })));
    parseCSVData(a, 'plantilla_activos.csv', { silent: true });
    const lines = h.replace(/\r/g, '').split('\n').filter(l => l.trim());
    ptState.historyFile = { name: 'plantilla_historial_perdidas.csv', text: h, rows: lines.length - 1, unknownAssets: [] };
    renderEstadoCargas();
  } catch (e) {
    ptCargarEjemplo();   // sin servidor: al menos los activos del ejemplo
  }
}

// Despliega un panel del Geovisor si el usuario lo dejó plegado
const desplegar = (...ids) => () => ids.forEach(id => document.getElementById(id)?.closest('.gv-panel')?.classList.remove('gv-plegado'));

const TOUR_PASOS = [
  { page: 'portfolio', el: null,
    en: ['Guided tour', 'We will do the complete example together: build the portfolio, calculate the Climate VaR, read the results, explore the Geovisor, ask the AI and find help. Use <b>Next</b> and <b>Back</b>; you can leave at any moment.'],
    es: ['Recorrido guiado', 'Vamos a hacer juntos el ejemplo completo: armar el portafolio, calcular el Climate VaR, leer los resultados, explorar el Geovisor, consultar a la IA y encontrar ayuda. Use <b>Siguiente</b> y <b>Atrás</b>; puede salir en cualquier momento.'],
    pt: ['Tour guiado', 'Vamos fazer juntos o exemplo completo: montar o portfólio, calcular o Climate VaR, ler os resultados, explorar o Geovisor, consultar a IA e encontrar ajuda. Use <b>Próximo</b> e <b>Voltar</b>; você pode sair a qualquer momento.'] },

  // ---- Portafolio ----
  { page: 'portfolio', el: $q('#navigation-panel'), antes: abrir('navigation-panel-body', 'body-panel-clima'),
    en: ['1 · Climate Data Panel', 'Choose the <b>climate variable</b> from the full list, grouped by theme: climate, hydrological data and natural hazards. River flood comes by <b>return period</b> (1 in 25, 50, 100 or 500 years). The scenarios are not chosen here: that is done in the Climate VaR tab.'],
    es: ['1 · Climate Data Panel', 'Elija la <b>variable climática</b> en la lista completa, agrupada por temática: datos climáticos, datos hidrológicos y riesgos naturales. La inundación fluvial viene por <b>período de retorno</b> (1 de cada 25, 50, 100 o 500 años). Los escenarios no se eligen aquí: eso se hace en la pestaña Climate VaR.'],
    pt: ['1 · Climate Data Panel', 'Escolha a <b>variável climática</b> na lista completa, agrupada por tema: dados climáticos, dados hidrológicos e riscos naturais. A inundação fluvial vem por <b>período de retorno</b> (1 a cada 25, 50, 100 ou 500 anos). Os cenários não são escolhidos aqui: isso é feito na aba Climate VaR.'] },
  { page: 'portfolio', el: $card('body-panel-uploads'), antes: abrir('creation-panel-body', 'body-panel-uploads'),
    accion: { fn: tourCargarEjemplo, en: 'Load the example', es: 'Cargar el ejemplo', pt: 'Carregar o exemplo' },
    listo: () => state.assets.some(a => activoListoCvar(a)),
    en: ['2 · Creation of Portfolio: upload data', 'Download the two <b>templates</b>, fill them in Excel and upload them: the <b>assets</b> (location, typology, replacement value, annual revenue…) and, optionally, the <b>loss history</b>, which calibrates the model. For this tour, load the example (7 plants and their history).'],
    es: ['2 · Creación del portafolio: subir datos', 'Descargue las dos <b>plantillas</b>, llénelas en Excel y súbalas: los <b>activos</b> (ubicación, tipología, valor de reposición, ingresos anuales…) y, si la tiene, el <b>historial de pérdidas</b>, que calibra el modelo. Para este recorrido, cargue el ejemplo (7 plantas y su historial).'],
    pt: ['2 · Criação do portfólio: carregar dados', 'Baixe os dois <b>modelos</b>, preencha no Excel e carregue: os <b>ativos</b> (localização, tipologia, valor de reposição, receita anual…) e, se tiver, o <b>histórico de perdas</b>, que calibra o modelo. Para este tour, carregue o exemplo (7 plantas e seu histórico).'] },
  { page: 'portfolio', el: $card('body-panel-manual'), antes: abrir('creation-panel-body', 'body-panel-manual'),
    en: ['3 · Or create it by hand', 'In <b>Manual Data</b> you add assets one by one, in decimal degrees or degrees-minutes-seconds, with the same fields of the template. Below, you can add the losses of the history.'],
    es: ['3 · O créelo a mano', 'En <b>Manual Data</b> agrega activos uno por uno, en grados decimales o en grados, minutos y segundos, con los mismos campos de la plantilla. Debajo puede agregar las pérdidas del historial.'],
    pt: ['3 · Ou crie à mão', 'Em <b>Manual Data</b> você adiciona ativos um a um, em graus decimais ou em graus, minutos e segundos, com os mesmos campos do modelo. Abaixo, pode adicionar as perdas do histórico.'] },
  { page: 'portfolio', el: $q('#portfolio-table-card'),
    en: ['4 · Portfolio table', 'Review your assets. Double-click a cell to edit it; cells in red are missing or wrong. When every asset is <b>ready for Climate VaR</b>, continue.'],
    es: ['4 · Tabla del portafolio', 'Revise sus activos. Doble clic en una celda para editarla; las celdas en rojo faltan o están mal. Cuando todos los activos estén <b>listos para el Climate VaR</b>, continúe.'],
    pt: ['4 · Tabela do portfólio', 'Revise seus ativos. Clique duas vezes numa célula para editá-la; as células em vermelho faltam ou estão erradas. Quando todos os ativos estiverem <b>prontos para o Climate VaR</b>, continue.'] },

  // ---- Climate VaR ----
  { page: 'climate-var', el: $nth('#cv-form .cv-sec', 0),
    en: ['5 · Climate VaR: your portfolio', 'The calculation uses the portfolio of the first tab. Here you see how many assets are ready and the currency.'],
    es: ['5 · Climate VaR: su portafolio', 'El cálculo usa el portafolio de la primera pestaña. Aquí ve cuántos activos están listos y la moneda.'],
    pt: ['5 · Climate VaR: seu portfólio', 'O cálculo usa o portfólio da primeira aba. Aqui você vê quantos ativos estão prontos e a moeda.'] },
  { page: 'climate-var', el: $nth('#cv-form .cv-sec', 1),
    en: ['6 · Loss history', 'If you uploaded a history, the model is calibrated with it. Choose whether the prices are current or constant and, by channel, the historical base or the calibrated curves.'],
    es: ['6 · Historial de pérdidas', 'Si subió un historial, el modelo se calibra con él. Elija si los precios son corrientes o constantes y, por canal, la base histórica o las curvas calibradas.'],
    pt: ['6 · Histórico de perdas', 'Se você carregou um histórico, o modelo é calibrado com ele. Escolha se os preços são correntes ou constantes e, por canal, a base histórica ou as curvas calibradas.'] },
  { page: 'climate-var', el: $nth('#cv-form .cv-sec', 2),
    en: ['7 · Scenarios and horizon', 'Choose the warming levels and the NGFS scenarios to compare, their reference years, the baseline, the horizon and the discount rate. Everything you select here is what the rest of the platform will show.'],
    es: ['7 · Escenarios y horizonte', 'Elija los niveles de calentamiento y los escenarios NGFS a comparar, sus años de referencia, la línea base, el horizonte y la tasa de descuento. Todo lo que seleccione aquí es lo que mostrará el resto de la plataforma.'],
    pt: ['7 · Cenários e horizonte', 'Escolha os níveis de aquecimento e os cenários NGFS a comparar, seus anos de referência, a linha de base, o horizonte e a taxa de desconto. Tudo o que você selecionar aqui é o que o resto da plataforma vai mostrar.'] },
  { page: 'climate-var', el: $q('#query-panel'), antes: abrir('consultas-panel-body'),
    en: ['8 · Exposure Metrics by Portfolio', 'A pre-analysis that updates by itself: the assets and the variable come from the Portfolio, and the climates from what you selected in Climate VaR. You see the average by climate, the most exposed and most resilient assets and the comparison between assets. Nothing is changed here.'],
    es: ['8 · Exposure Metrics by Portfolio', 'Un pre-análisis que se actualiza solo: los activos y la variable vienen del Portafolio, y los climas de lo que seleccionó en el Climate VaR. Verá el promedio por clima, los activos más expuestos y más resilientes y la comparación entre activos. Aquí no se cambia nada.'],
    pt: ['8 · Exposure Metrics by Portfolio', 'Uma pré-análise que se atualiza sozinha: os ativos e a variável vêm do Portfólio, e os climas do que você selecionou no Climate VaR. Você vê a média por clima, os ativos mais expostos e mais resilientes e a comparação entre ativos. Aqui não se altera nada.'] },
  { page: 'climate-var', el: $nth('#cv-form .cv-sec', 3),
    accion: { fn: () => { if (!cvState.running) cvCalcular(); }, en: 'Calculate now', es: 'Calcular ahora', pt: 'Calcular agora' },
    listo: () => !!cvState.result || !!cvState.error,
    en: ['9 · Calculate', 'Press <b>Calculate Climate VaR</b>. The server simulates thousands of years of flood, heat and drought; it usually takes a few seconds. When it finishes, continue.'],
    es: ['9 · Calcular', 'Presione <b>Calcular Climate VaR</b>. El servidor simula miles de años de inundación, calor y sequía; suele tardar unos segundos. Cuando termine, continúe.'],
    pt: ['9 · Calcular', 'Pressione <b>Calcular Climate VaR</b>. O servidor simula milhares de anos de inundação, calor e seca; costuma levar alguns segundos. Quando terminar, continue.'] },
  { page: 'climate-var', el: $q('#cv-status'),
    en: ['10 · Calculation', 'Here you see what will be calculated, the progress and any notice. Tip: drag the dividers between the three columns to give more space to the one you need; double-click a divider to reset.'],
    es: ['10 · Cálculo', 'Aquí ve qué se va a calcular, el avance y los avisos. Consejo: arrastre los divisores entre las tres columnas para dar más espacio a la que necesite; doble clic en un divisor para volver al inicio.'],
    pt: ['10 · Cálculo', 'Aqui você vê o que será calculado, o progresso e os avisos. Dica: arraste os divisores entre as três colunas para dar mais espaço à que precisar; clique duas vezes num divisor para voltar ao início.'] },
  { page: 'climate-var', el: () => document.querySelector('#cv-status .rg-card') || document.querySelector('#cv-status .cv-card:last-child'),
    en: ['11 · An open platform for everyone', 'The open version has a daily quota so that everyone has access. <b>Register for free</b> to keep your portfolios and results in your account, calculate larger portfolios, and download, send and share personalised reports.'],
    es: ['11 · Una plataforma abierta para todos', 'La versión abierta tiene una cuota diaria para que todos tengan acceso. <b>Regístrese gratis</b> para guardar sus portafolios y resultados en su cuenta, calcular portafolios más grandes, y descargar, enviar y compartir reportes personalizados.'],
    pt: ['11 · Uma plataforma aberta para todos', 'A versão aberta tem uma cota diária para que todos tenham acesso. <b>Cadastre-se grátis</b> para guardar seus portfólios e resultados na sua conta, calcular portfólios maiores, e baixar, enviar e compartilhar relatórios personalizados.'] },

  // ---- Resultados ----
  { page: 'results', el: $q('#rs-body .rs-alert'),
    en: ['12 · Results: notices', 'At the top, the notices: the parameters are illustrative, whether the model was calibrated with your history and what to review.'],
    es: ['12 · Resultados: avisos', 'Arriba, los avisos: los parámetros son ilustrativos, si el modelo se calibró con su historial y qué revisar.'],
    pt: ['12 · Resultados: avisos', 'No topo, os avisos: os parâmetros são ilustrativos, se o modelo foi calibrado com seu histórico e o que revisar.'] },
  { page: 'results', el: $q('#rs-body .rs-vbox'),
    en: ['13 · The Climate VaR', 'One box per scenario: the present value of the climate losses up to the horizon, in currency and as % of the portfolio. The bar separates <b>today’s loss maintained</b> from what the <b>climate adds</b>.'],
    es: ['13 · El Climate VaR', 'Una caja por escenario: el valor presente de las pérdidas por clima hasta el horizonte, en moneda y como % del portafolio. La barra separa la <b>pérdida de hoy mantenida</b> de lo que <b>agrega el clima</b>.'],
    pt: ['13 · O Climate VaR', 'Uma caixa por cenário: o valor presente das perdas climáticas até o horizonte, em moeda e como % do portfólio. A barra separa a <b>perda de hoje mantida</b> do que o <b>clima acrescenta</b>.'] },
  { page: 'results', el: $nth('#rs-body .rs-h4', 1),
    en: ['14 · Loss in one year', 'For each climate: the expected annual loss, the loss of a bad year (1 in 20) and the average of the bad years, with the exceedance curve and the split by hazard and asset.'],
    es: ['14 · Pérdida en un año', 'Para cada clima: la pérdida esperada anual, la pérdida de un año malo (1 de cada 20) y el promedio de los años malos, con la curva de excedencia y el reparto por amenaza y activo.'],
    pt: ['14 · Perda em um ano', 'Para cada clima: a perda anual esperada, a perda de um ano ruim (1 em 20) e a média dos anos ruins, com a curva de excedência e a divisão por ameaça e ativo.'] },
  { page: 'results', el: $q('#rs-body .rs-dl'),
    en: ['15 · Downloads', 'Download the tables (CSV), including the <b>assumptions sheet</b>, which allows reproducing every figure.'],
    es: ['15 · Descargas', 'Descargue las tablas (CSV), incluida la <b>hoja de supuestos</b>, que permite reproducir cualquier cifra.'],
    pt: ['15 · Downloads', 'Baixe as tabelas (CSV), incluindo a <b>planilha de premissas</b>, que permite reproduzir qualquer número.'] },

  // ---- Geovisor ----
  { page: 'maps', el: $q('#gv-base'), antes: desplegar('gv-base-body'),
    en: ['16 · Geovisor: display mode', 'The Geovisor is for query and analysis only: it shows exactly what you did in the Portfolio and in Climate VaR. Switch between <b>2D</b> and <b>3D</b> (3D by default) and choose the basemap of each mode and its opacity.'],
    es: ['16 · Geovisor: modo visualización', 'El Geovisor es solo de consulta y análisis: muestra exactamente lo que usted hizo en el Portafolio y en el Climate VaR. Cambie entre <b>2D</b> y <b>3D</b> (3D por defecto) y elija el mapa base de cada modo y su opacidad.'],
    pt: ['16 · Geovisor: modo de visualização', 'O Geovisor é apenas de consulta e análise: mostra exatamente o que você fez no Portfólio e no Climate VaR. Alterne entre <b>2D</b> e <b>3D</b> (3D por padrão) e escolha o mapa base de cada modo e sua opacidade.'] },
  { page: 'maps', el: $q('#gv-nav'),
    en: ['17 · Navigation and search', 'Move, rotate, point north, go home, zoom in and out, find your location and search for places by name.'],
    es: ['17 · Navegación y búsqueda', 'Mueva, rote, oriente al norte, vuelva al inicio, acerque y aleje, encuentre su ubicación y busque lugares por su nombre.'],
    pt: ['17 · Navegação e busca', 'Mova, gire, aponte para o norte, volte ao início, aproxime e afaste, encontre sua localização e procure lugares pelo nome.'] },
  { page: 'maps', el: $q('#gv-capas-panel'), antes: desplegar('maptab-body-assets'),
    en: ['18 · Layers and data', 'Turn on one or several layers: only the climates you selected in Climate VaR appear, with the variable of the Portfolio, and, after calculating, the risk by asset. Adjust the opacity and the <b>smoothing</b> (bilinear or bicubic) and show or hide each plant on the map.'],
    es: ['18 · Capas y datos', 'Encienda una o varias capas: solo aparecen los climas que seleccionó en el Climate VaR, con la variable del Portafolio, y, después de calcular, el riesgo por activo. Ajuste la opacidad y el <b>suavizado</b> (bilineal o bicúbico) y muestre u oculte cada planta en el mapa.'],
    pt: ['18 · Camadas e dados', 'Ative uma ou várias camadas: só aparecem os climas que você selecionou no Climate VaR, com a variável do Portfólio, e, depois de calcular, o risco por ativo. Ajuste a opacidade e a <b>suavização</b> (bilinear ou bicúbica) e mostre ou oculte cada planta no mapa.'] },
  { page: 'maps', el: $q('#gv-herr'), antes: desplegar('maptab-body-tools'),
    en: ['19 · Spatial analysis', 'Draw a <b>point</b>, a <b>rectangle</b> or a <b>lasso</b> to see the values of the active layers in that place, <b>measure</b> distances, and <b>compare</b> two climates with a dividing line you can drag, in 2D and 3D. The drawings never change your portfolio.'],
    es: ['19 · Análisis espacial', 'Dibuje un <b>punto</b>, un <b>rectángulo</b> o un <b>lazo</b> para ver los valores de las capas activas en ese lugar, <b>mida</b> distancias y <b>compare</b> dos climas con una línea divisoria que puede arrastrar, en 2D y 3D. Los dibujos nunca cambian su portafolio.'],
    pt: ['19 · Análise espacial', 'Desenhe um <b>ponto</b>, um <b>retângulo</b> ou um <b>laço</b> para ver os valores das camadas ativas nesse lugar, <b>meça</b> distâncias e <b>compare</b> dois climas com uma linha divisória que você pode arrastar, em 2D e 3D. Os desenhos nunca alteram seu portfólio.'] },
  { page: 'maps', el: () => { const p = document.getElementById('gv-ley-panel'); return p && !p.classList.contains('hidden') ? p : null; }, antes: desplegar('gv-leyendas'),
    en: ['20 · Legend', 'The legend explains the colours of the active layers; all the climates turned on share the same scale, so they can be compared. Every panel of the Geovisor folds to the side with its arrow.'],
    es: ['20 · Leyenda', 'La leyenda explica los colores de las capas activas; todos los climas encendidos comparten la misma escala, así que se pueden comparar. Cada panel del Geovisor se pliega hacia el lado con su flecha.'],
    pt: ['20 · Legenda', 'A legenda explica as cores das camadas ativas; todos os climas ativados compartilham a mesma escala, então podem ser comparados. Cada painel do Geovisor se recolhe para o lado com sua seta.'] },

  // ---- Análisis con IA ----
  { page: 'ai', el: $q('#ai-chat-panel'), antes: abrir('chat-content-collapsible'),
    en: ['21 · AI Analysis', 'The assistant knows the platform and sees your screen: your portfolio, your selections and your results. It answers with the platform’s own information and can do actions for you, such as loading the example or calculating, always asking for confirmation first.'],
    es: ['21 · Análisis con IA', 'El asistente conoce la plataforma y ve su pantalla: su portafolio, sus selecciones y sus resultados. Responde con la información de la propia plataforma y puede hacer acciones por usted, como cargar el ejemplo o calcular, siempre pidiendo confirmación primero.'],
    pt: ['21 · Análise com IA', 'O assistente conhece a plataforma e vê sua tela: seu portfólio, suas seleções e seus resultados. Responde com a informação da própria plataforma e pode fazer ações por você, como carregar o exemplo ou calcular, sempre pedindo confirmação antes.'] },
  { page: 'ai', el: $q('#user-chat-input'), antes: abrir('chat-content-collapsible'),
    en: ['22 · Ask a question', 'Write in plain words, for example: “Which plant is most exposed to heat in 2050?”, and press Send. Each answer shows its sources and you can mark it as useful or not.'],
    es: ['22 · Haga una pregunta', 'Escriba con sus palabras, por ejemplo: “¿Qué planta está más expuesta al calor en 2050?”, y presione Enviar. Cada respuesta muestra sus fuentes y puede marcarla como útil o no.'],
    pt: ['22 · Faça uma pergunta', 'Escreva com suas palavras, por exemplo: “Qual planta está mais exposta ao calor em 2050?”, e pressione Enviar. Cada resposta mostra suas fontes e você pode marcá-la como útil ou não.'] },

  // ---- Ayuda y cuenta ----
  { page: 'guide', el: $q('header [data-tab="guide"]'),
    en: ['23 · Help', 'Whenever you have a question, open <b>Help</b>: how to use each tab, how it is calculated, which variables enter the loss, the typologies, the climate states and the data files. You can also restart this tour from there.'],
    es: ['23 · Ayuda', 'Cuando tenga una duda, abra <b>Ayuda</b>: cómo usar cada pestaña, cómo se calcula, qué variables entran en la pérdida, las tipologías, los estados climáticos y los archivos de datos. Desde allí también puede volver a hacer este recorrido.'],
    pt: ['23 · Ajuda', 'Sempre que tiver uma dúvida, abra <b>Ajuda</b>: como usar cada aba, como é calculado, quais variáveis entram na perda, as tipologias, os estados climáticos e os arquivos de dados. Dali você também pode refazer este tour.'] },
  { page: 'guide', el: () => { const b = document.getElementById('hdr-crear-cuenta'); return b && !b.classList.contains('hidden') ? b : document.getElementById('admin-session'); },
    en: ['24 · Register and sign in', '<b>Register</b> for free with your name and email; you will receive a message when your account is ready. Then use <b>Sign in</b> to recover your portfolios and results from any device.'],
    es: ['24 · Registrarse e iniciar sesión', '<b>Regístrese</b> gratis con su nombre y su correo; recibirá un mensaje cuando su cuenta esté lista. Luego use <b>Iniciar sesión</b> para recuperar sus portafolios y resultados desde cualquier dispositivo.'],
    pt: ['24 · Cadastrar-se e entrar', '<b>Cadastre-se</b> grátis com seu nome e e-mail; você receberá uma mensagem quando sua conta estiver pronta. Depois use <b>Entrar</b> para recuperar seus portfólios e resultados de qualquer dispositivo.'] },
  { page: 'guide', el: null,
    en: ['Tour completed', 'You have done the complete example. Now try it with your own portfolio: start in the Portfolio tab.'],
    es: ['Recorrido terminado', 'Ya hizo el ejemplo completo. Ahora pruébelo con su propio portafolio: empiece en la pestaña Portafolio.'],
    pt: ['Tour concluído', 'Você fez o exemplo completo. Agora experimente com seu próprio portfólio: comece na aba Portfólio.'] }
];

const TOUR_UI = {
  en: { atras: 'Back', sig: 'Next', fin: 'Finish', salir: 'Exit the tour', de: '{i} of {n}', espera: 'Do this step to continue.', calc: 'Calculating…', err: 'The calculation did not finish: {e}. You can continue the tour anyway.', falta: 'Calculate the Climate VaR to see this part with data.' },
  es: { atras: 'Atrás', sig: 'Siguiente', fin: 'Terminar', salir: 'Salir del recorrido', de: '{i} de {n}', espera: 'Haga este paso para continuar.', calc: 'Calculando…', err: 'El cálculo no terminó: {e}. Puede seguir el recorrido de todos modos.', falta: 'Calcule el Climate VaR para ver esta parte con datos.' },
  pt: { atras: 'Voltar', sig: 'Próximo', fin: 'Concluir', salir: 'Sair do tour', de: '{i} de {n}', espera: 'Faça este passo para continuar.', calc: 'Calculando…', err: 'O cálculo não terminou: {e}. Você pode continuar o tour mesmo assim.', falta: 'Calcule o Climate VaR para ver esta parte com dados.' }
};
const tuT = (k, v) => { let s = (TOUR_UI[currentLang] || TOUR_UI.en)[k]; if (v) s = s.replace(/\{(\w+)\}/g, (m, x) => v[x] ?? m); return s; };

const TOUR = { activo: false, i: 0, get: null, timer: 0 };

/** El elemento del paso, buscado de nuevo cada vez (las pestañas se vuelven a dibujar) */
function tourElemento() {
  const el = TOUR.get ? TOUR.get() : null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 ? el : null;
}

function tourIniciar() {
  TOUR.activo = true; TOUR.i = 0;
  if (!document.getElementById('tour-hole')) {
    document.body.insertAdjacentHTML('beforeend', '<div id="tour-hole" class="tour-hole"></div><div id="tour-pop" class="tour-pop" role="dialog" aria-live="polite" data-no-i18n></div>');
    window.addEventListener('resize', tourColocar);
    document.addEventListener('scroll', tourColocar, true);
    document.addEventListener('keydown', e => { if (TOUR.activo && e.key === 'Escape') tourSalir(); });
  }
  tourIr(0);
}

function tourSalir() {
  TOUR.activo = false;
  clearInterval(TOUR.timer);
  document.getElementById('tour-hole')?.classList.add('hidden');
  document.getElementById('tour-pop')?.classList.add('hidden');
}

function tourIr(i) {
  TOUR.i = Math.max(0, Math.min(TOUR_PASOS.length - 1, i));
  const p = TOUR_PASOS[TOUR.i];
  if (currentPage !== p.page) showPage(p.page);
  if (p.antes) p.antes();
  TOUR.get = p.el || null;
  setTimeout(() => {
    tourElemento()?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    tourPintar();
  }, 120);
  // Pasos que esperan una acción (cargar el ejemplo, calcular): el estado se revisa solo
  clearInterval(TOUR.timer);
  if (p.listo) TOUR.timer = setInterval(() => { if (TOUR.activo) tourPintar(); }, 700);
}

function tourPintar() {
  if (!TOUR.activo) return;
  const p = TOUR_PASOS[TOUR.i];
  const L = currentLang in p ? currentLang : 'en';
  const [tituloN, texto] = p[L];
  const titulo = tituloN.replace(/^\d+ · /, '');
  const n = TOUR_PASOS.length, ultimo = TOUR.i === n - 1;
  const listo = !p.listo || p.listo();
  let extra = '';
  if (p.accion) {
    const corriendo = p.page === 'climate-var' && cvState.running;
    extra += `<button type="button" class="tour-accion" onclick="tourAccion()" ${corriendo || listo ? 'disabled' : ''}>
      <i class="fa-solid ${corriendo ? 'fa-spinner fa-spin' : listo ? 'fa-circle-check' : 'fa-wand-magic-sparkles'}"></i> ${corriendo ? tuT('calc') : escapeHtml(p.accion[L] || p.accion.en)}</button>`;
  }
  if (p.page === 'climate-var' && p.accion && cvState.error && !cvState.result) extra += `<p class="tour-nota tour-err">${escapeHtml(tuT('err', { e: cvState.error }))}</p>`;
  else if (!listo) extra += `<p class="tour-nota">${tuT('espera')}</p>`;
  if (['results', 'maps'].includes(p.page) && !cvState.result) extra += `<p class="tour-nota">${tuT('falta')}</p>`;
  const pop = document.getElementById('tour-pop');
  pop.innerHTML = `<div class="tour-head"><span class="tour-paso">${tuT('de', { i: TOUR.i + 1, n })}</span>
      <button type="button" class="tour-x" onclick="tourSalir()" title="${escapeHtml(tuT('salir'))}"><i class="fa-solid fa-xmark"></i></button></div>
    <h3 class="tour-t">${titulo}</h3><p class="tour-p">${texto}</p>${extra}
    <div class="tour-foot">
      <button type="button" class="tour-btn" onclick="tourIr(TOUR.i - 1)" ${TOUR.i === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-left"></i> ${tuT('atras')}</button>
      <div class="tour-dots">${TOUR_PASOS.map((_, k) => `<span class="${k === TOUR.i ? 'on' : ''}"></span>`).join('')}</div>
      <button type="button" class="tour-btn tour-btn-pri" onclick="${ultimo ? 'tourSalir()' : 'tourIr(TOUR.i + 1)'}" ${listo ? '' : 'disabled'}>${ultimo ? tuT('fin') : tuT('sig')} ${ultimo ? '' : '<i class="fa-solid fa-arrow-right"></i>'}</button>
    </div>`;
  pop.classList.remove('hidden');
  tourColocar();
}

async function tourAccion() {
  const p = TOUR_PASOS[TOUR.i];
  if (!p.accion) return;
  await p.accion.fn();
  tourPintar();
}

/** Resalta el elemento (lo demás se oscurece) y pone la ventanita al lado, dentro de la pantalla */
function tourColocar() {
  if (!TOUR.activo) return;
  const hole = document.getElementById('tour-hole'), pop = document.getElementById('tour-pop');
  if (!hole || !pop) return;
  const vw = window.innerWidth, vh = window.innerHeight, m = 12;
  const pw = pop.offsetWidth, ph = pop.offsetHeight;
  const el = tourElemento();
  if (!el) {
    hole.classList.remove('hidden');
    Object.assign(hole.style, { left: `${vw / 2}px`, top: `${vh / 2}px`, width: '0px', height: '0px' });
    Object.assign(pop.style, { left: `${(vw - pw) / 2}px`, top: `${(vh - ph) / 2}px` });
    return;
  }
  const r = el.getBoundingClientRect();
  const pad = 6;
  const x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad);
  const w = Math.min(vw - 8, r.right + pad) - x, h = Math.min(vh - 8, r.bottom + pad) - y;
  hole.classList.remove('hidden');
  Object.assign(hole.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  // derecha, izquierda, abajo, arriba; si no cabe, dentro del elemento abajo a la derecha
  const lugares = [
    [x + w + m, y], [x - pw - m, y], [x, y + h + m], [x, y - ph - m],
    [x + w - pw - m, y + h - ph - m]
  ];
  let [px, py] = lugares.find(([a, b]) => a >= 8 && b >= 8 && a + pw <= vw - 8 && b + ph <= vh - 8) || lugares[lugares.length - 1];
  px = Math.min(Math.max(8, px), vw - pw - 8); py = Math.min(Math.max(8, py), vh - ph - 8);
  Object.assign(pop.style, { left: `${px}px`, top: `${py}px` });
}
