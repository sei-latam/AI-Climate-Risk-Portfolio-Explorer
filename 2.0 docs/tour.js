// =========================================================================
// ACE · BIENVENIDA Y RECORRIDO GUIADO
// Bienvenida: qué hace cada pestaña + términos; al aceptar se ofrece el recorrido.
// Recorrido: el usuario hace el ejemplo completo (portafolio → Climate VaR → resultados → geovisor →
// IA → guía) con "Atrás" y "Siguiente". Es un manual interactivo: no reemplaza a los agentes de IA.
// =========================================================================

// --- Bienvenida ----------------------------------------------------------------
const BV_TXT = {
  en: {
    titulo: 'AI Climate Risk Portfolio Explorer', sub: 'Welcome · Terms and conditions of use',
    que: 'What you can do in each tab',
    tabs: [
      ['fa-briefcase', 'Portfolio', 'Choose the climate data, upload or create your portfolio (assets and loss history) and see the first statistics.'],
      ['fa-calculator', 'Climate VaR', 'Choose scenarios, horizon and advanced options, and calculate the Climate VaR of the portfolio.'],
      ['fa-chart-column', 'Results', 'Read the Climate VaR, the loss in a bad year, the calibration with your history and download the tables.'],
      ['fa-map-location-dot', 'Geovisor', '2D and 3D maps: risk by asset, CIE climate exposure and GIRI flood exposure.'],
      ['fa-robot', 'AI & Reports', 'Ask the AI agents about the climate risk of your portfolio and get a report.'],
      ['fa-book-open', 'User guide & help', 'Methodology, variables, typologies, climate states and data files.']
    ],
    terminos: 'Terms and conditions',
    aviso: 'SEI is not responsible for the results and/or decisions derived from the use of data or combinations of layers displayed on the platform. The platform does not provide investment, financial or legal advice: its results serve to prioritise and compare the physical climate risk of the assets.',
    rechazar: 'Decline', aceptar: 'Accept',
    tour_t: 'Would you like a guided tour?',
    tour_p: 'In a few steps you will build the example portfolio, calculate the Climate VaR, read the results, look at the maps and learn how to ask the AI agents. You can go back or leave at any moment.',
    tour_si: 'Start the tour', tour_no: 'Not now'
  },
  es: {
    titulo: 'AI Climate Risk Portfolio Explorer', sub: 'Bienvenida · Términos y condiciones de uso',
    que: 'Qué puede hacer en cada pestaña',
    tabs: [
      ['fa-briefcase', 'Portafolio', 'Elija los datos climáticos, suba o cree su portafolio (activos e historial de pérdidas) y vea las primeras estadísticas.'],
      ['fa-calculator', 'Climate VaR', 'Elija escenarios, horizonte y opciones avanzadas, y calcule el Climate VaR del portafolio.'],
      ['fa-chart-column', 'Resultados', 'Lea el Climate VaR, la pérdida en un año malo, la calibración con su historial y descargue las tablas.'],
      ['fa-map-location-dot', 'Geovisor', 'Mapas 2D y 3D: riesgo por activo, exposición climática CIE y exposición a inundación GIRI.'],
      ['fa-robot', 'IA y reportes', 'Consulte a los agentes de IA sobre el riesgo climático de su portafolio y obtenga un reporte.'],
      ['fa-book-open', 'Guía de usuario y ayuda', 'Metodología, variables, tipologías, estados climáticos y archivos de datos.']
    ],
    terminos: 'Términos y condiciones',
    aviso: 'SEI no se hace responsable de los resultados ni de las decisiones derivadas del uso de los datos o de las combinaciones de capas que se muestran en la plataforma. La plataforma no ofrece asesoría de inversión, financiera ni legal: sus resultados sirven para priorizar y comparar el riesgo físico del clima en los activos.',
    rechazar: 'Rechazar', aceptar: 'Aceptar',
    tour_t: '¿Quiere hacer el recorrido guiado?',
    tour_p: 'En unos pasos va a armar el portafolio de ejemplo, calcular el Climate VaR, leer los resultados, ver los mapas y aprender a consultar a los agentes de IA. Puede volver atrás o salir en cualquier momento.',
    tour_si: 'Empezar el recorrido', tour_no: 'Ahora no'
  },
  pt: {
    titulo: 'AI Climate Risk Portfolio Explorer', sub: 'Boas-vindas · Termos e condições de uso',
    que: 'O que você pode fazer em cada aba',
    tabs: [
      ['fa-briefcase', 'Portfólio', 'Escolha os dados climáticos, carregue ou crie seu portfólio (ativos e histórico de perdas) e veja as primeiras estatísticas.'],
      ['fa-calculator', 'Climate VaR', 'Escolha cenários, horizonte e opções avançadas, e calcule o Climate VaR do portfólio.'],
      ['fa-chart-column', 'Resultados', 'Leia o Climate VaR, a perda em um ano ruim, a calibração com seu histórico e baixe as tabelas.'],
      ['fa-map-location-dot', 'Geovisor', 'Mapas 2D e 3D: risco por ativo, exposição climática CIE e exposição à inundação GIRI.'],
      ['fa-robot', 'IA e relatórios', 'Consulte os agentes de IA sobre o risco climático do seu portfólio e obtenha um relatório.'],
      ['fa-book-open', 'Guia do usuário e ajuda', 'Metodologia, variáveis, tipologias, estados climáticos e arquivos de dados.']
    ],
    terminos: 'Termos e condições',
    aviso: 'O SEI não se responsabiliza pelos resultados nem pelas decisões derivadas do uso dos dados ou das combinações de camadas exibidas na plataforma. A plataforma não oferece assessoria de investimento, financeira nem jurídica: seus resultados servem para priorizar e comparar o risco físico do clima nos ativos.',
    rechazar: 'Recusar', aceptar: 'Aceitar',
    tour_t: 'Quer fazer o tour guiado?',
    tour_p: 'Em poucos passos você vai montar o portfólio de exemplo, calcular o Climate VaR, ler os resultados, ver os mapas e aprender a consultar os agentes de IA. Você pode voltar ou sair a qualquer momento.',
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

const TOUR_PASOS = [
  { page: 'portfolio', el: null,
    en: ['Guided tour', 'We will do the complete example together: build the portfolio, calculate the Climate VaR, read the results, look at the maps, ask the AI and find help. Use <b>Next</b> and <b>Back</b>; you can leave at any moment.'],
    es: ['Recorrido guiado', 'Vamos a hacer juntos el ejemplo completo: armar el portafolio, calcular el Climate VaR, leer los resultados, ver los mapas, consultar a la IA y encontrar ayuda. Use <b>Siguiente</b> y <b>Atrás</b>; puede salir en cualquier momento.'],
    pt: ['Tour guiado', 'Vamos fazer juntos o exemplo completo: montar o portfólio, calcular o Climate VaR, ler os resultados, ver os mapas, consultar a IA e encontrar ajuda. Use <b>Próximo</b> e <b>Voltar</b>; você pode sair a qualquer momento.'] },
  { page: 'portfolio', el: $card('body-panel-clima'), antes: abrir('navigation-panel-body', 'body-panel-clima'),
    en: ['1 · Climate data', 'Choose the <b>data source</b> and the <b>climate variable</b>. They feed the first statistics of the portfolio. The scenarios are chosen later, in the Climate VaR tab.'],
    es: ['1 · Datos climáticos', 'Elija la <b>fuente de datos</b> y la <b>variable climática</b>. Alimentan las primeras estadísticas del portafolio. Los escenarios se eligen después, en la pestaña Climate VaR.'],
    pt: ['1 · Dados climáticos', 'Escolha a <b>fonte de dados</b> e a <b>variável climática</b>. Elas alimentam as primeiras estatísticas do portfólio. Os cenários são escolhidos depois, na aba Climate VaR.'] },
  { page: 'portfolio', el: $card('body-panel-uploads'), antes: abrir('navigation-panel-body', 'body-panel-uploads'),
    accion: { fn: tourCargarEjemplo, en: 'Load the example', es: 'Cargar el ejemplo', pt: 'Carregar o exemplo' },
    listo: () => state.assets.some(a => activoListoCvar(a)),
    en: ['2 · Upload your portfolio', 'Download the two <b>templates</b>, fill them in Excel and upload them: the <b>assets</b> (location, typology, replacement value, annual revenue…) and, optionally, the <b>loss history</b>, which calibrates the model. For this tour, load the example (7 plants and their history).'],
    es: ['2 · Suba su portafolio', 'Descargue las dos <b>plantillas</b>, llénelas en Excel y súbalas: los <b>activos</b> (ubicación, tipología, valor de reposición, ingresos anuales…) y, si la tiene, el <b>historial de pérdidas</b>, que calibra el modelo. Para este recorrido, cargue el ejemplo (7 plantas y su historial).'],
    pt: ['2 · Carregue seu portfólio', 'Baixe os dois <b>modelos</b>, preencha no Excel e carregue: os <b>ativos</b> (localização, tipologia, valor de reposição, receita anual…) e, se tiver, o <b>histórico de perdas</b>, que calibra o modelo. Para este tour, carregue o exemplo (7 plantas e seu histórico).'] },
  { page: 'portfolio', el: $card('body-panel-manual'), antes: abrir('navigation-panel-body', 'body-panel-manual'),
    en: ['3 · Or create it by hand', 'In <b>Manual data</b> you can add assets one by one, with the same fields of the template, and add losses of the history. Everything you upload or create is shown in these panels.'],
    es: ['3 · O créelo a mano', 'En <b>Datos manuales</b> puede agregar activos uno por uno, con los mismos campos de la plantilla, y agregar pérdidas del historial. Todo lo que sube o crea se muestra en estos paneles.'],
    pt: ['3 · Ou crie à mão', 'Em <b>Dados manuais</b> você pode adicionar ativos um a um, com os mesmos campos do modelo, e adicionar perdas do histórico. Tudo o que você carrega ou cria aparece nestes painéis.'] },
  { page: 'portfolio', el: $q('#query-panel'), antes: abrir('consultas-panel-body'),
    en: ['4 · Portfolio metrics', 'A first look at your assets with the chosen climate variable: averages, the most exposed and most resilient assets, and a comparison between assets.'],
    es: ['4 · Métricas del portafolio', 'Una primera mirada a sus activos con la variable climática elegida: promedios, los activos más expuestos y más resilientes, y una comparación entre activos.'],
    pt: ['4 · Métricas do portfólio', 'Um primeiro olhar sobre seus ativos com a variável climática escolhida: médias, os ativos mais expostos e mais resilientes, e uma comparação entre ativos.'] },
  { page: 'portfolio', el: $q('#portfolio-table-card'),
    en: ['5 · Portfolio table', 'Review your assets. Double-click a cell to edit it; cells in red are missing or wrong. When every asset is <b>ready for Climate VaR</b>, continue.'],
    es: ['5 · Tabla del portafolio', 'Revise sus activos. Doble clic en una celda para editarla; las celdas en rojo faltan o están mal. Cuando todos los activos estén <b>listos para el Climate VaR</b>, continúe.'],
    pt: ['5 · Tabela do portfólio', 'Revise seus ativos. Clique duas vezes numa célula para editá-la; as células em vermelho faltam ou estão erradas. Quando todos os ativos estiverem <b>prontos para o Climate VaR</b>, continue.'] },
  { page: 'climate-var', el: $nth('#cv-form .cv-sec', 0),
    en: ['6 · Climate VaR: your portfolio', 'The calculation uses the portfolio of the first tab. Here you see how many assets are ready and the currency.'],
    es: ['6 · Climate VaR: su portafolio', 'El cálculo usa el portafolio de la primera pestaña. Aquí ve cuántos activos están listos y la moneda.'],
    pt: ['6 · Climate VaR: seu portfólio', 'O cálculo usa o portfólio da primeira aba. Aqui você vê quantos ativos estão prontos e a moeda.'] },
  { page: 'climate-var', el: $nth('#cv-form .cv-sec', 1),
    en: ['7 · Loss history', 'If you uploaded a history, the model is calibrated with it. Choose whether the prices are current or constant and, by channel, the historical base or the calibrated curves.'],
    es: ['7 · Historial de pérdidas', 'Si subió un historial, el modelo se calibra con él. Elija si los precios son corrientes o constantes y, por canal, la base histórica o las curvas calibradas.'],
    pt: ['7 · Histórico de perdas', 'Se você carregou um histórico, o modelo é calibrado com ele. Escolha se os preços são correntes ou constantes e, por canal, a base histórica ou as curvas calibradas.'] },
  { page: 'climate-var', el: $nth('#cv-form .cv-sec', 2),
    en: ['8 · Scenarios and horizon', 'Choose the warming levels and the NGFS scenarios to compare, the baseline, the horizon and the discount rate. The example values are a good start.'],
    es: ['8 · Escenarios y horizonte', 'Elija los niveles de calentamiento y los escenarios NGFS a comparar, la línea base, el horizonte y la tasa de descuento. Los valores del ejemplo son un buen comienzo.'],
    pt: ['8 · Cenários e horizonte', 'Escolha os níveis de aquecimento e os cenários NGFS a comparar, a linha de base, o horizonte e a taxa de desconto. Os valores do exemplo são um bom começo.'] },
  { page: 'climate-var', el: $nth('#cv-form .cv-sec', 3),
    accion: { fn: () => { if (!cvState.running) cvCalcular(); }, en: 'Calculate now', es: 'Calcular ahora', pt: 'Calcular agora' },
    listo: () => !!cvState.result || !!cvState.error,
    en: ['9 · Calculate', 'Press <b>Calculate Climate VaR</b>. The server simulates thousands of years of flood, heat and drought; it usually takes a few seconds. When it finishes, continue.'],
    es: ['9 · Calcular', 'Presione <b>Calcular Climate VaR</b>. El servidor simula miles de años de inundación, calor y sequía; suele tardar unos segundos. Cuando termine, continúe.'],
    pt: ['9 · Calcular', 'Pressione <b>Calcular Climate VaR</b>. O servidor simula milhares de anos de inundação, calor e seca; costuma levar alguns segundos. Quando terminar, continue.'] },
  { page: 'climate-var', el: $q('#cv-status'),
    en: ['10 · Status of the calculation', 'Here you see the progress, any error and, without signing in, how many calculations you have left today.'],
    es: ['10 · Estado del cálculo', 'Aquí ve el avance, los errores si los hay y, sin iniciar sesión, cuántos cálculos le quedan hoy.'],
    pt: ['10 · Estado do cálculo', 'Aqui você vê o progresso, os erros, se houver, e, sem entrar, quantos cálculos ainda tem hoje.'] },
  { page: 'results', el: $q('#rs-body .rs-alert'),
    en: ['11 · Results: notices', 'At the top, the notices: the parameters are illustrative, whether the model was calibrated with your history and what to review.'],
    es: ['11 · Resultados: avisos', 'Arriba, los avisos: los parámetros son ilustrativos, si el modelo se calibró con su historial y qué revisar.'],
    pt: ['11 · Resultados: avisos', 'No topo, os avisos: os parâmetros são ilustrativos, se o modelo foi calibrado com seu histórico e o que revisar.'] },
  { page: 'results', el: $q('#rs-body .rs-vbox'),
    en: ['12 · The Climate VaR', 'One box per scenario: the present value of the climate losses up to the horizon, in currency and as % of the portfolio. The bar separates <b>today’s loss maintained</b> from what the <b>climate adds</b>.'],
    es: ['12 · El Climate VaR', 'Una caja por escenario: el valor presente de las pérdidas por clima hasta el horizonte, en moneda y como % del portafolio. La barra separa la <b>pérdida de hoy mantenida</b> de lo que <b>agrega el clima</b>.'],
    pt: ['12 · O Climate VaR', 'Uma caixa por cenário: o valor presente das perdas climáticas até o horizonte, em moeda e como % do portfólio. A barra separa a <b>perda de hoje mantida</b> do que o <b>clima acrescenta</b>.'] },
  { page: 'results', el: $nth('#rs-body .rs-h4', 1),
    en: ['13 · Loss in one year', 'For each climate: the expected annual loss, the loss of a bad year (1 in 20) and the average of the bad years, with the exceedance curve and the split by hazard and asset.'],
    es: ['13 · Pérdida en un año', 'Para cada clima: la pérdida esperada anual, la pérdida de un año malo (1 de cada 20) y el promedio de los años malos, con la curva de excedencia y el reparto por amenaza y activo.'],
    pt: ['13 · Perda em um ano', 'Para cada clima: a perda anual esperada, a perda de um ano ruim (1 em 20) e a média dos anos ruins, com a curva de excedência e a divisão por ameaça e ativo.'] },
  { page: 'results', el: $q('#rs-body .rs-dl'),
    en: ['14 · Downloads', 'Download the tables (CSV), including the <b>assumptions sheet</b>, which allows reproducing every figure.'],
    es: ['14 · Descargas', 'Descargue las tablas (CSV), incluida la <b>hoja de supuestos</b>, que permite reproducir cualquier cifra.'],
    pt: ['14 · Downloads', 'Baixe as tabelas (CSV), incluindo a <b>planilha de premissas</b>, que permite reproduzir qualquer número.'] },
  { page: 'maps', el: $q('#mp-body .mp-controles'),
    en: ['15 · Geovisor: what to see', 'Choose the view — <b>risk</b> by asset, <b>CIE</b> climate exposure or <b>GIRI</b> flood exposure — and the climate. Both maps change together.'],
    es: ['15 · Geovisor: qué ver', 'Elija la vista — <b>riesgo</b> por activo, exposición climática <b>CIE</b> o exposición a inundación <b>GIRI</b> — y el clima. Los dos mapas cambian a la vez.'],
    pt: ['15 · Geovisor: o que ver', 'Escolha a vista — <b>risco</b> por ativo, exposição climática <b>CIE</b> ou exposição à inundação <b>GIRI</b> — e o clima. Os dois mapas mudam juntos.'] },
  { page: 'maps', el: $q('#pane-2d'),
    en: ['16 · 2D map', 'Size and colour show each asset’s weight. Click a circle or a cell to see its detail; the legend explains the colours.'],
    es: ['16 · Mapa 2D', 'El tamaño y el color muestran el peso de cada activo. Haga clic en un círculo o una celda para ver su detalle; la leyenda explica los colores.'],
    pt: ['16 · Mapa 2D', 'O tamanho e a cor mostram o peso de cada ativo. Clique num círculo ou numa célula para ver o detalhe; a legenda explica as cores.'] },
  { page: 'maps', el: $q('#pane-3d'),
    en: ['17 · 3D map', 'The same view on a globe with terrain. With GIRI, zoom in on an asset to see the flood map around it.'],
    es: ['17 · Mapa 3D', 'La misma vista sobre un globo con relieve. Con GIRI, acérquese a un activo para ver el mapa de inundación a su alrededor.'],
    pt: ['17 · Mapa 3D', 'A mesma vista sobre um globo com relevo. Com GIRI, aproxime-se de um ativo para ver o mapa de inundação ao seu redor.'] },
  { page: 'maps', el: $q('#map-controls'),
    en: ['18 · Map tools', 'Search places, move between the assets, change the basemap and use the analysis tools: point, rectangle, lasso and measure.'],
    es: ['18 · Herramientas del mapa', 'Busque lugares, muévase entre los activos, cambie el mapa base y use las herramientas de análisis: punto, rectángulo, lazo y medir.'],
    pt: ['18 · Ferramentas do mapa', 'Pesquise lugares, mova-se entre os ativos, troque o mapa base e use as ferramentas de análise: ponto, retângulo, laço e medir.'] },
  { page: 'ai', el: $q('#ai-chat-panel'), antes: abrir('chat-content-collapsible'),
    en: ['19 · AI & Reports', 'Four AI agents work in order: <b>selection</b> of the data, <b>risk assessment</b>, <b>response and report</b>, and <b>delivery and feedback</b>. They answer with your portfolio and climate data.'],
    es: ['19 · IA y reportes', 'Cuatro agentes de IA trabajan en orden: <b>selección</b> de los datos, <b>evaluación del riesgo</b>, <b>respuesta y reporte</b>, y <b>entrega y retroalimentación</b>. Responden con su portafolio y los datos climáticos.'],
    pt: ['19 · IA e relatórios', 'Quatro agentes de IA trabalham em ordem: <b>seleção</b> dos dados, <b>avaliação do risco</b>, <b>resposta e relatório</b>, e <b>entrega e feedback</b>. Respondem com seu portfólio e os dados climáticos.'] },
  { page: 'ai', el: $q('#user-chat-input'), antes: abrir('chat-content-collapsible'),
    en: ['20 · Ask a question', 'Write your question in plain words, for example: “Which plant is most exposed to heat in 2050?”, and press Send.'],
    es: ['20 · Haga una pregunta', 'Escriba su pregunta con sus palabras, por ejemplo: “¿Qué planta está más expuesta al calor en 2050?”, y presione Enviar.'],
    pt: ['20 · Faça uma pergunta', 'Escreva sua pergunta com suas palavras, por exemplo: “Qual planta está mais exposta ao calor em 2050?”, e pressione Enviar.'] },
  { page: 'guide', el: $q('#gu-body'),
    en: ['21 · User guide & help', 'If you still have questions: how it is calculated, which variables enter the loss, the typologies, the climate states and the data files.'],
    es: ['21 · Guía de usuario y ayuda', 'Si todavía le quedan dudas: cómo se calcula, qué variables entran en la pérdida, las tipologías, los estados climáticos y los archivos de datos.'],
    pt: ['21 · Guia do usuário e ajuda', 'Se ainda tiver dúvidas: como é calculado, quais variáveis entram na perda, as tipologias, os estados climáticos e os arquivos de dados.'] },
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
