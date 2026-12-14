// =========================================================================
// ACE · PESTAÑA 5: GUÍA DE USUARIO Y AYUDA
// Réplica de la pestaña "Ayuda y datos" de la app de R de Juan Sebastián (mismos paneles, mismo orden,
// mismos textos y tablas). El texto en español es el de R; inglés y portugués son traducciones.
// =========================================================================

const GU = {
  opciones: null,      // help de /v1/cvar/options (tipologías y archivos GIRI del servidor)
  cargando: false,
  error: false,
  abiertos: new Set(['uso'])  // paneles abiertos: la guía de uso abierta; los de R cerrados al inicio (accordion(open = FALSE))
};

// --- Textos ------------------------------------------------------------------
const GU_TXT = {
  en: {
    p_uso: 'How to use the platform', tour: 'Start the guided tour', contacto: 'Contact the team',
    p_metodo: 'How it is calculated',
    p_roles: 'Which variables enter the loss',
    p_tip: 'Typologies (fixed parameters)',
    p_estados: 'Climate states and flood RCP',
    p_expo: 'Exposure by asset (tables)',
    p_archivos: 'Data files and downloads',
    tip_1: 'Parameters by typology, read only. They are maintained by the technical team in the file parametros_tipologias.csv (next to the app); if it does not exist, the internal values are used.',
    tip_fuente: 'Current source: ', tip_version: 'Version: ',
    tip_2: '“Damage at X m” is the damage ratio (0 to 1) at X metres of flood depth. Vulnerability is fixed by typology; each asset only provides descriptive data.',
    estados_nota: 'This column is only used in the GIRI file by climate mode (and as a fallback if the API does not report warming). The default values are an approximation (up to 2.0 °C or 1.5/2 °C scenarios: RCP 2.6; the rest: RCP 8.5). In the mix mode, the weight of each file comes from the warming of the state. Change the flood RCP with the selector.',
    tipo_wl: 'warming level', tipo_esc: 'scenario + year',
    h_wl: 'Warming level reported by the API for each state',
    h_expo: 'CIE hazards by asset',
    h_inund: 'GIRI flood depth (m)',
    h_log: 'CIE downloads (API or cache)',
    h_inv: 'GIRI files',
    sin_resultados: 'Calculate first in the Climate VaR tab to see these tables.',
    sin_servidor: 'Could not reach the server. Check your connection and try again.',
    cargando: 'Loading…',
    reintentar: 'Try again',
    rol: { 'Genera pérdida': 'Generates loss', 'Solo contexto': 'Context only', 'Mueve la inundación en el tiempo': 'Moves flood over time' },
    fuente_interna: 'internal defaults (illustrative)'
  },
  es: {
    p_uso: 'Cómo usar la plataforma', tour: 'Empezar el recorrido guiado', contacto: 'Contactar al equipo',
    p_metodo: 'Cómo se calcula',
    p_roles: 'Qué variables entran en la pérdida',
    p_tip: 'Tipologías (parámetros fijos)',
    p_estados: 'Estados climáticos y RCP de inundación',
    p_expo: 'Exposición por activo (tablas)',
    p_archivos: 'Archivos y descargas de datos',
    tip_1: 'Parámetros por tipología, solo lectura. Los mantiene el equipo técnico en el archivo parametros_tipologias.csv (junto a la app); si no existe se usan los valores internos.',
    tip_fuente: 'Fuente actual: ', tip_version: 'Versión: ',
    tip_2: '“Daño a X m” es la razón de daño (0 a 1) a X metros de profundidad de inundación. La vulnerabilidad es fija por tipología; por activo solo se aportan datos descriptivos.',
    estados_nota: 'Esta columna solo se usa en el modo de archivo GIRI según el clima (y como respaldo si la API no reporta calentamiento). Los valores por defecto son una aproximación (hasta 2.0 °C o escenarios 1.5/2 °C: RCP 2.6; el resto: RCP 8.5). En el modo de mezcla, el peso de cada archivo sale del calentamiento del estado. Cambie el RCP de inundación con el selector.',
    tipo_wl: 'nivel de calentamiento', tipo_esc: 'escenario + año',
    h_wl: 'Nivel de calentamiento que reporta la API para cada estado',
    h_expo: 'Amenazas CIE por activo',
    h_inund: 'Profundidad de inundación GIRI (m)',
    h_log: 'Descargas CIE (API o caché)',
    h_inv: 'Archivos GIRI',
    sin_resultados: 'Calcula primero en la pestaña Climate VaR para ver estas tablas.',
    sin_servidor: 'No se pudo conectar con el servidor. Revise su conexión e intente de nuevo.',
    cargando: 'Cargando…',
    reintentar: 'Intentar de nuevo',
    rol: {},
    fuente_interna: 'valores internos (ilustrativos)'
  },
  pt: {
    p_uso: 'Como usar a plataforma', tour: 'Começar o tour guiado', contacto: 'Falar com a equipe',
    p_metodo: 'Como é calculado',
    p_roles: 'Quais variáveis entram na perda',
    p_tip: 'Tipologias (parâmetros fixos)',
    p_estados: 'Estados climáticos e RCP de inundação',
    p_expo: 'Exposição por ativo (tabelas)',
    p_archivos: 'Arquivos e downloads de dados',
    tip_1: 'Parâmetros por tipologia, somente leitura. São mantidos pela equipe técnica no arquivo parametros_tipologias.csv (junto ao app); se ele não existir, são usados os valores internos.',
    tip_fuente: 'Fonte atual: ', tip_version: 'Versão: ',
    tip_2: '“Dano a X m” é a razão de dano (0 a 1) a X metros de profundidade de inundação. A vulnerabilidade é fixa por tipologia; cada ativo só fornece dados descritivos.',
    estados_nota: 'Esta coluna só é usada no modo de arquivo GIRI por clima (e como reserva se a API não informar o aquecimento). Os valores padrão são uma aproximação (até 2.0 °C ou cenários de 1.5/2 °C: RCP 2.6; o resto: RCP 8.5). No modo de mistura, o peso de cada arquivo vem do aquecimento do estado. Mude o RCP de inundação com o seletor.',
    tipo_wl: 'nível de aquecimento', tipo_esc: 'cenário + ano',
    h_wl: 'Nível de aquecimento informado pela API para cada estado',
    h_expo: 'Ameaças CIE por ativo',
    h_inund: 'Profundidade de inundação GIRI (m)',
    h_log: 'Downloads CIE (API ou cache)',
    h_inv: 'Arquivos GIRI',
    sin_resultados: 'Calcule primeiro na aba Climate VaR para ver estas tabelas.',
    sin_servidor: 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
    cargando: 'Carregando…',
    reintentar: 'Tentar novamente',
    rol: { 'Genera pérdida': 'Gera perda', 'Solo contexto': 'Somente contexto', 'Mueve la inundación en el tiempo': 'Move a inundação no tempo' },
    fuente_interna: 'valores internos (ilustrativos)'
  }
};
const guT = k => (GU_TXT[currentLang] || GU_TXT.en)[k] ?? GU_TXT.en[k];

// --- Cómo usar la plataforma (guía de uso de la interfaz actual) ----------------------
const GU_USO = {
  es: `
<p class="gu-uso-intro">La plataforma sigue un orden: en el <b>Portafolio</b> define qué activos y qué variable; en el <b>Climate VaR</b> define bajo qué climas y calcula; en <b>Resultados</b>, el <b>Geovisor</b> y el <b>Análisis con IA</b> ve exactamente lo que hizo. Cada cosa se cambia en su lugar.</p>
<h4>1. Portafolio</h4>
<ul>
<li><b>Climate Data Panel.</b> Elija la variable climática en la lista completa, agrupada en datos climáticos, datos hidrológicos y riesgos naturales. La inundación fluvial (GIRI) viene por período de retorno: 1 de cada 25, 50, 100 o 500 años. Aquí no se eligen escenarios.</li>
<li><b>Creation of Portfolio · Upload Data.</b> Descargue las plantillas de activos y de historial de pérdidas, llénelas en Excel y súbalas. El archivo de activos reemplaza el portafolio; el historial es opcional y calibra el modelo.</li>
<li><b>Creation of Portfolio · Manual Data.</b> Agregue activos uno por uno, en grados decimales o en grados, minutos y segundos, y agregue pérdidas del historial.</li>
<li><b>Tabla del portafolio.</b> Doble clic en una celda para editarla; las celdas en rojo faltan o están mal. Arrastre el borde superior de la tabla para darle más espacio.</li>
</ul>
<h4>2. Climate VaR</h4>
<ul>
<li><b>Calculate Climate VaR.</b> Revise su portafolio y su historial, elija los niveles de calentamiento, los escenarios NGFS y sus años, la línea base, el horizonte y la tasa de descuento. En opciones avanzadas están los parámetros del modelo.</li>
<li><b>Exposure Metrics by Portfolio.</b> Pre-análisis automático y de solo lectura: usa los activos y la variable del Portafolio y los climas que seleccionó. Muestra el promedio por clima, los activos más expuestos y más resilientes, y la comparación entre activos.</li>
<li><b>Calculation.</b> Qué se va a calcular, el avance y los avisos. Presione <b>Calcular Climate VaR</b>.</li>
<li>Arrastre los divisores entre las tres columnas para ajustar su ancho; doble clic en un divisor para volver al inicio.</li>
</ul>
<h4>3. Resultados</h4>
<ul>
<li>Los avisos, el Climate VaR por escenario, la pérdida en un año (esperada, año malo y promedio de los años malos), la calibración con su historial y las descargas en CSV, con la hoja de supuestos para reproducir cada cifra.</li>
</ul>
<h4>4. Geovisor</h4>
<ul>
<li>Es solo de consulta y análisis: muestra exactamente lo que hizo en el Portafolio y en el Climate VaR, y nunca cambia su portafolio.</li>
<li><b>Modo visualización.</b> Cambie entre 3D (por defecto) y 2D, elija el mapa base y su opacidad.</li>
<li><b>Navegación.</b> Mover, rotar, norte, inicio, acercar, alejar, su ubicación y búsqueda de lugares.</li>
<li><b>Capas y datos.</b> Encienda uno o varios de los climas seleccionados, con la variable del Portafolio; después de calcular, también el riesgo por activo. Ajuste la opacidad, active el suavizado (bilineal o bicúbico) y muestre u oculte cada planta.</li>
<li><b>Análisis espacial.</b> Punto, rectángulo y lazo para ver los valores de las capas activas en un lugar; medir distancias; y <b>comparar</b> dos climas con una línea divisoria que se arrastra, en 2D y 3D.</li>
<li><b>Leyenda.</b> Los colores de las capas activas, con una misma escala para todos los climas encendidos. Cada panel se pliega hacia el lado con su flecha.</li>
</ul>
<h4>5. Análisis con IA</h4>
<ul>
<li>Pregunte con sus palabras sobre la plataforma, su portafolio y sus resultados. El asistente responde con la información de la plataforma, muestra sus fuentes y puede hacer acciones por usted (por ejemplo, cargar el ejemplo o calcular), siempre con su confirmación. No da asesoría de inversión.</li>
</ul>
<h4>6. Su cuenta</h4>
<ul>
<li>La versión abierta tiene una cuota diaria y no guarda nada: sus resultados viven en la página mientras está abierta.</li>
<li><b>Registrarse</b> es gratis: con su cuenta guarda el historial de portafolios, calcula portafolios más grandes y descarga, envía y comparte reportes personalizados. Use <b>Iniciar sesión</b> para recuperar su trabajo desde cualquier dispositivo.</li>
</ul>`,
  en: `
<p class="gu-uso-intro">The platform follows an order: in the <b>Portfolio</b> you define which assets and which variable; in <b>Climate VaR</b> you define under which climates and calculate; in <b>Results</b>, the <b>Geovisor</b> and <b>AI Analysis</b> you see exactly what you did. Each thing is changed in its own place.</p>
<h4>1. Portfolio</h4>
<ul>
<li><b>Climate Data Panel.</b> Choose the climate variable from the full list, grouped into climate data, hydrological data and natural hazards. River flood (GIRI) comes by return period: 1 in 25, 50, 100 or 500 years. Scenarios are not chosen here.</li>
<li><b>Creation of Portfolio · Upload Data.</b> Download the assets and loss history templates, fill them in Excel and upload them. The assets file replaces the portfolio; the history is optional and calibrates the model.</li>
<li><b>Creation of Portfolio · Manual Data.</b> Add assets one by one, in decimal degrees or degrees-minutes-seconds, and add losses of the history.</li>
<li><b>Portfolio table.</b> Double-click a cell to edit it; cells in red are missing or wrong. Drag the top edge of the table to give it more space.</li>
</ul>
<h4>2. Climate VaR</h4>
<ul>
<li><b>Calculate Climate VaR.</b> Review your portfolio and your history, choose the warming levels, the NGFS scenarios and their years, the baseline, the horizon and the discount rate. The model parameters are in the advanced options.</li>
<li><b>Exposure Metrics by Portfolio.</b> An automatic, read-only pre-analysis: it uses the assets and the variable of the Portfolio and the climates you selected. It shows the average by climate, the most exposed and most resilient assets, and the comparison between assets.</li>
<li><b>Calculation.</b> What will be calculated, the progress and the notices. Press <b>Calculate Climate VaR</b>.</li>
<li>Drag the dividers between the three columns to adjust their width; double-click a divider to reset.</li>
</ul>
<h4>3. Results</h4>
<ul>
<li>The notices, the Climate VaR by scenario, the loss in one year (expected, bad year and average of the bad years), the calibration with your history and the CSV downloads, with the assumptions sheet to reproduce every figure.</li>
</ul>
<h4>4. Geovisor</h4>
<ul>
<li>It is for query and analysis only: it shows exactly what you did in the Portfolio and in Climate VaR, and it never changes your portfolio.</li>
<li><b>Display mode.</b> Switch between 3D (default) and 2D, choose the basemap and its opacity.</li>
<li><b>Navigation.</b> Move, rotate, north, home, zoom in, zoom out, your location and place search.</li>
<li><b>Layers and data.</b> Turn on one or several of the selected climates, with the variable of the Portfolio; after calculating, also the risk by asset. Adjust the opacity, turn on smoothing (bilinear or bicubic) and show or hide each plant.</li>
<li><b>Spatial analysis.</b> Point, rectangle and lasso to see the values of the active layers in a place; measure distances; and <b>compare</b> two climates with a dividing line you can drag, in 2D and 3D.</li>
<li><b>Legend.</b> The colours of the active layers, with the same scale for all the climates turned on. Each panel folds to the side with its arrow.</li>
</ul>
<h4>5. AI Analysis</h4>
<ul>
<li>Ask in plain words about the platform, your portfolio and your results. The assistant answers with the platform’s information, shows its sources and can do actions for you (for example, loading the example or calculating), always with your confirmation. It does not give investment advice.</li>
</ul>
<h4>6. Your account</h4>
<ul>
<li>The open version has a daily quota and saves nothing: your results live on the page while it is open.</li>
<li><b>Registering</b> is free: with your account you keep your portfolio history, calculate larger portfolios and download, send and share personalised reports. Use <b>Sign in</b> to recover your work from any device.</li>
</ul>`,
  pt: `
<p class="gu-uso-intro">A plataforma segue uma ordem: no <b>Portfólio</b> você define quais ativos e qual variável; no <b>Climate VaR</b> define sob quais climas e calcula; em <b>Resultados</b>, no <b>Geovisor</b> e na <b>Análise com IA</b> vê exatamente o que fez. Cada coisa se altera no seu lugar.</p>
<h4>1. Portfólio</h4>
<ul>
<li><b>Climate Data Panel.</b> Escolha a variável climática na lista completa, agrupada em dados climáticos, dados hidrológicos e riscos naturais. A inundação fluvial (GIRI) vem por período de retorno: 1 a cada 25, 50, 100 ou 500 anos. Aqui não se escolhem cenários.</li>
<li><b>Creation of Portfolio · Upload Data.</b> Baixe os modelos de ativos e de histórico de perdas, preencha no Excel e carregue. O arquivo de ativos substitui o portfólio; o histórico é opcional e calibra o modelo.</li>
<li><b>Creation of Portfolio · Manual Data.</b> Adicione ativos um a um, em graus decimais ou em graus, minutos e segundos, e adicione perdas do histórico.</li>
<li><b>Tabela do portfólio.</b> Clique duas vezes numa célula para editá-la; as células em vermelho faltam ou estão erradas. Arraste a borda superior da tabela para dar mais espaço a ela.</li>
</ul>
<h4>2. Climate VaR</h4>
<ul>
<li><b>Calcular o Climate VaR.</b> Revise seu portfólio e seu histórico, escolha os níveis de aquecimento, os cenários NGFS e seus anos, a linha de base, o horizonte e a taxa de desconto. Nas opções avançadas estão os parâmetros do modelo.</li>
<li><b>Exposure Metrics by Portfolio.</b> Pré-análise automática e somente de leitura: usa os ativos e a variável do Portfólio e os climas que você selecionou. Mostra a média por clima, os ativos mais expostos e mais resilientes, e a comparação entre ativos.</li>
<li><b>Cálculo.</b> O que será calculado, o progresso e os avisos. Pressione <b>Calcular Climate VaR</b>.</li>
<li>Arraste os divisores entre as três colunas para ajustar a largura; clique duas vezes num divisor para voltar ao início.</li>
</ul>
<h4>3. Resultados</h4>
<ul>
<li>Os avisos, o Climate VaR por cenário, a perda em um ano (esperada, ano ruim e média dos anos ruins), a calibração com seu histórico e os downloads em CSV, com a planilha de premissas para reproduzir cada número.</li>
</ul>
<h4>4. Geovisor</h4>
<ul>
<li>É apenas de consulta e análise: mostra exatamente o que você fez no Portfólio e no Climate VaR, e nunca altera seu portfólio.</li>
<li><b>Modo de visualização.</b> Alterne entre 3D (padrão) e 2D, escolha o mapa base e sua opacidade.</li>
<li><b>Navegação.</b> Mover, girar, norte, início, aproximar, afastar, sua localização e busca de lugares.</li>
<li><b>Camadas e dados.</b> Ative um ou vários dos climas selecionados, com a variável do Portfólio; depois de calcular, também o risco por ativo. Ajuste a opacidade, ative a suavização (bilinear ou bicúbica) e mostre ou oculte cada planta.</li>
<li><b>Análise espacial.</b> Ponto, retângulo e laço para ver os valores das camadas ativas num lugar; medir distâncias; e <b>comparar</b> dois climas com uma linha divisória que se arrasta, em 2D e 3D.</li>
<li><b>Legenda.</b> As cores das camadas ativas, com a mesma escala para todos os climas ativados. Cada painel se recolhe para o lado com sua seta.</li>
</ul>
<h4>5. Análise com IA</h4>
<ul>
<li>Pergunte com suas palavras sobre a plataforma, seu portfólio e seus resultados. O assistente responde com a informação da plataforma, mostra suas fontes e pode fazer ações por você (por exemplo, carregar o exemplo ou calcular), sempre com sua confirmação. Não oferece assessoria de investimento.</li>
</ul>
<h4>6. Sua conta</h4>
<ul>
<li>A versão aberta tem uma cota diária e não guarda nada: seus resultados ficam na página enquanto ela estiver aberta.</li>
<li><b>Cadastrar-se</b> é grátis: com sua conta você guarda o histórico de portfólios, calcula portfólios maiores e baixa, envia e compartilha relatórios personalizados. Use <b>Entrar</b> para recuperar seu trabalho de qualquer dispositivo.</li>
</ul>`
};

// --- output$metodologia ------------------------------------------------------------
const GU_METODOLOGIA = {
  es: `
<p><b>Idea general.</b> Para cada activo y cada clima elegido se estima la pérdida de un año en tres canales (inundación, calor y sequía y agua), se simulan miles de años, se suman las pérdidas del portafolio y se calcula la pérdida de un año malo. Con eso se arma el <b>Climate VaR</b>: el valor presente de las pérdidas por clima entre hoy y un horizonte, en cada escenario.</p>
<p><b>Lectura de corto plazo.</b> La app muestra primero la pérdida anual de hoy (línea base) y una tabla del Climate VaR promedio a 5, 10 y 25 años con tasas de 2%, 5% y 10%, separando lo que la empresa ya pierde (la pérdida de hoy mantenida) de lo que agrega el clima. Así se puede conversar con la empresa desde lo cercano y ver cuánto pesa la tasa de descuento.</p>
<p><b>Climate VaR.</b> Parte del año base con el clima de la línea base y llega a cada escenario NGFS en sus años de referencia (2030, 2050, etc.); entre años se interpola y después del último se mantiene. Cada año se sortea de las simulaciones, así que los años son independientes entre sí y los activos y canales de un mismo año se mueven juntos. Las pérdidas de cada año se descuentan con una tasa real editable (5% por defecto, pesos constantes) y se suman. El <b>promedio</b> es el Climate VaR central. No se presenta un escenario adverso de varios años: al sumar años independientes la dispersión se diluye y el clima solo aparece como un cambio de nivel. Para ver el riesgo de cola se muestra el <b>año malo</b> (pérdida de un solo año superada con probabilidad 1 menos el percentil), en el año base y en cada año de referencia de los escenarios. La variabilidad entre años es la misma en todos los escenarios porque los datos de clima no informan cambios en ella. Se muestra en pesos y como % del valor del portafolio, por escenario, canal y activo. No se ponderan escenarios entre sí.</p>
<p><b>Qué aporta el usuario y qué es fijo.</b> Obligatorio: ubicación, tipología, costo de reposición e ingresos anuales de cada activo. Opcional: el historial de pérdidas de la empresa por canal y año, que calibra el modelo, y campos descriptivos (pisos, sótano, altura del primer piso, medidas de protección, días de parada) que todavía no entran al cálculo. Las curvas de daño y los parámetros por tipología son fijos y versionados, para que los resultados sean comparables y auditables. La hoja de supuestos con cada descarga permite reproducir cualquier cifra.</p>
<p><b>Para qué sirve.</b> Muestra la exposición y la pérdida indicativa de cada activo y canal para priorizar dónde mirar primero y qué medidas estudiar. <b>No es un retorno de la adaptación</b>: eso exige modelar la vulnerabilidad de cada activo y cuánto reduce la pérdida cada medida, algo que esta versión no hace.</p>
<p><b>Modelo mixto.</b> Con historial de pérdidas, el pasado es la línea base por defecto: la pérdida anual promedio observada de cada canal se proyecta con el cambio del peligro entre el clima del pasado y el clima futuro. Las curvas por activo solo aportan la forma de la distribución y el reparto entre activos. El usuario puede elegir por canal usar las curvas calibradas en lugar de la base histórica. El historial puede ser de la empresa (sin columna activo) o por activo, y las filas sin canal se reparten entre canales con el modelo y se marcan como estimado. Sin historial, solo hay curvas ilustrativas.</p>
<p><b>Calidad del historial.</b> (1) Los canales sin registros en el historial no se suman al total por defecto: se muestran aparte como exposición con las curvas ilustrativas. (2) Las pérdidas de años pasados se llevan a pesos de hoy con una inflación anual editable, o se declaran ya en pesos constantes. (3) El campo anio_inicio de cada activo corrige el historial por el tamaño que tenía el portafolio: el periodo cuenta en años efectivos, ponderados por el valor de los activos que ya existían. (4) La app avisa si la escala del historial parece de otra unidad.</p>
<p><b>Detalle de la calibración.</b> Se compara la pérdida anual promedio observada de cada canal (contando los años sin pérdida) con la que da el modelo en el clima que representa el pasado. El factor resultante pesa por años de historia: con N años y k = 10, el peso es N/(N+k), así que con 5 años se confía poco en lo observado y con 30 se confía bastante. El factor se aplica a todos los climas, queda limitado entre un mínimo y un máximo y se muestra con una revisión de la cola (el peor año observado frente al modelo). Asume que la relación entre modelo y realidad de ese canal se mantiene hacia adelante.</p>
<p><b>Climas.</b> Las amenazas CIE v2 se descargan en vivo por <b>nivel de calentamiento</b> o por <b>escenario NGFS + año</b>. Los climas no son probabilidades ni se ponderan entre sí. El nivel de 3.0 °C subestima la severidad real del RCP8.5. La inundación GIRI solo existe para rcp26 y rcp85, así que cada clima se asigna a uno de los dos (aproximación editable).</p>
<p><b>Inundación en el tiempo.</b> GIRI solo trae dos futuros (rcp26 y rcp85), cada uno con mapas de profundidad para períodos de retorno de 25, 50, 100 y 500 años, sin año y sin mapa del clima presente. Por defecto, para cada clima se interpolan las profundidades de los dos archivos según el calentamiento que reporta la API de CIE (por defecto, rcp26 equivale a 2.0 °C y rcp85 a 3.0 °C, editable). Como cada mapa ya es el evento de ese período de retorno en su propio clima, cambian a la vez la profundidad y el área inundada, y no se desplaza además el período de retorno. Por física, la profundidad con más calentamiento no puede ser menor: si rcp85 sale más bajo que rcp26 en un sitio (ruido entre modelos), se usa el de rcp26. Antes de rcp26 y después de rcp85 no se extrapola, así que en los años cercanos la inundación casi no cambia. Los archivos solo guardan celdas inundadas: una celda vacía es seca. Modos alternativos: un archivo de referencia con el caudal de ríos de CIE moviendo la frecuencia, o un archivo fijo por clima.</p>
<p><b>Inundación.</b> Profundidad en el activo para RP 25, 50, 100 y 500 años; curva profundidad-daño de la tipología más días de interrupción. Bajo el periodo de retorno "sin daño" la pérdida es cero y sobre RP500 se mantiene la de RP500 (cola subestimada).</p>
<p><b>Calor.</b> Pérdida base = ingresos x intensidad laboral x pérdida de productividad (%) de CIE, que ya integra temperatura y humedad. Cada año simulado multiplica la base por una severidad aleatoria con media 1.</p>
<p><b>Sequía y agua.</b> El SPEI de CIE define el nivel de sequía del clima elegido; cada año simulado se sortea alrededor de ese nivel. La pérdida empieza en sequía moderada (SPEI -1) y crece hasta la sequía muy extrema (SPEI -2.5). El índice de estrés hídrico (WSI, demanda sobre oferta) amplifica o reduce la pérdida según qué tan escaso es el agua en el sitio; CIE y Aqueduct consideran estrés alto sobre 0.4. La base son los ingresos dependientes de agua.</p>
<p><b>Dependencia entre canales.</b> Calor y sequía comparten un factor común (años tipo El Niño: calientes y secos) y los activos cercanos se mueven juntos. Esto hace que estos canales sí pesen en los años extremos.</p>
<p><b>Sin doble conteo.</b> Cada variable CIE alimenta como máximo un canal y cada canal tiene un solo mecanismo de pérdida. Las variables de lluvia extrema de CIE (rx5day, rx1day) vienen como cambio relativo en %, no en mm, y se solapan con la inundación, por eso no suman pérdida. Las demás variables de calor y de déficit de agua son insumos de los canales ya incluidos y se muestran solo como contexto.</p>
<p><b>Métricas.</b> Climate VaR: promedio del valor presente de las pérdidas en el horizonte. Para un solo año: pérdida esperada, VaR anual (pérdida superada 1 de cada N años) y pérdida en años malos (promedio de los años iguales o peores que el VaR anual). Los aportes por activo y canal suman exactamente el total.</p>
<p><b>Límites.</b> Es un Climate VaR proxy: no incluye riesgo de transición ni efectos en el valor por cambios de demanda o precios, y supone años independientes (sin persistencia entre años secos o cálidos). Los umbrales, curvas, coeficientes y variabilidades son valores ilustrativos que hay que calibrar. Las tres variables de pérdida de CIE vienen como valores absolutos (no como cambio), según el catálogo de la API. La variabilidad anual del calor y del SPEI, los coeficientes de pérdida y las correlaciones son supuestos. No incluye inundación costera ni marejada (CIE no los cubre), incendios, viento, deslizamientos ni efectos en cadena. Úsalo para priorizar y comparar, no como cifra regulatoria sin validación. Con historial corto o con pocas pérdidas registradas, la calibración casi no mueve el modelo, y eso es lo correcto.</p>`,
  en: `
<p><b>General idea.</b> For each asset and each chosen climate, the loss of one year is estimated in three channels (flood, heat, and drought and water); thousands of years are simulated, the portfolio losses are added up and the loss of a bad year is calculated. With this the <b>Climate VaR</b> is built: the present value of the losses by climate between today and a horizon, in each scenario.</p>
<p><b>Short-term reading.</b> The app first shows today's annual loss (baseline) and a table of the average Climate VaR at 5, 10 and 25 years with rates of 2%, 5% and 10%, separating what the company already loses (today's loss maintained) from what the climate adds. This way the conversation with the company can start from the near term and show how much the discount rate weighs.</p>
<p><b>Climate VaR.</b> It starts from the base year with the baseline climate and reaches each NGFS scenario in its reference years (2030, 2050, etc.); between years it is interpolated and after the last one it is held constant. Each year is drawn from the simulations, so years are independent of each other, and the assets and channels of the same year move together. The losses of each year are discounted with an editable real rate (5% by default, constant currency) and added up. The <b>average</b> is the central Climate VaR. A multi-year adverse scenario is not presented: when independent years are added, the dispersion is diluted and the climate only appears as a change in level. To see tail risk, the <b>bad year</b> is shown (the loss of a single year exceeded with probability 1 minus the percentile), in the base year and in each reference year of the scenarios. Year-to-year variability is the same in all scenarios because the climate data do not report changes in it. It is shown in currency and as % of the portfolio value, by scenario, channel and asset. Scenarios are not weighted against each other.</p>
<p><b>What the user provides and what is fixed.</b> Required: location, typology, replacement cost and annual revenue of each asset. Optional: the company's loss history by channel and year, which calibrates the model, and descriptive fields (floors, basement, ground-floor height, protection measures, downtime days) that do not yet enter the calculation. The damage curves and the parameters by typology are fixed and versioned, so that results are comparable and auditable. The assumptions sheet included with each download makes it possible to reproduce any figure.</p>
<p><b>What it is for.</b> It shows the exposure and the indicative loss of each asset and channel to prioritise where to look first and which measures to study. <b>It is not a return on adaptation</b>: that requires modelling the vulnerability of each asset and how much each measure reduces the loss, something this version does not do.</p>
<p><b>Mixed model.</b> With a loss history, the past is the default baseline: the average annual loss observed in each channel is projected with the change in hazard between the climate of the past and the future climate. The asset curves only provide the shape of the distribution and the split between assets. The user can choose, by channel, to use the calibrated curves instead of the historical baseline. The history can be for the company (without an activo column) or by asset, and rows without a channel are split between channels with the model and marked as estimated. Without a history, there are only illustrative curves.</p>
<p><b>History quality.</b> (1) Channels without records in the history are not added to the total by default: they are shown separately as exposure with the illustrative curves. (2) Losses from past years are brought to today's currency with an editable annual inflation, or declared as already in constant currency. (3) The anio_inicio field of each asset corrects the history for the size the portfolio had: the period counts in effective years, weighted by the value of the assets that already existed. (4) The app warns if the scale of the history looks like a different unit.</p>
<p><b>Calibration detail.</b> The average annual loss observed in each channel (counting years without loss) is compared with what the model gives in the climate that represents the past. The resulting factor is weighted by years of history: with N years and k = 10, the weight is N/(N+k), so with 5 years there is little confidence in what was observed and with 30 there is considerable confidence. The factor is applied to all climates, is bounded between a minimum and a maximum, and is shown with a tail review (the worst observed year against the model). It assumes that the relationship between model and reality for that channel holds going forward.</p>
<p><b>Climates.</b> The CIE v2 hazards are downloaded live by <b>warming level</b> or by <b>NGFS scenario + year</b>. Climates are not probabilities and are not weighted against each other. The 3.0 °C level underestimates the real severity of RCP8.5. GIRI flooding only exists for rcp26 and rcp85, so each climate is assigned to one of the two (editable approximation).</p>
<p><b>Flood over time.</b> GIRI only provides two futures (rcp26 and rcp85), each with depth maps for return periods of 25, 50, 100 and 500 years, with no year and no map of the present climate. By default, for each climate the depths of the two files are interpolated according to the warming reported by the CIE API (by default, rcp26 equals 2.0 °C and rcp85 equals 3.0 °C, editable). Since each map is already the event of that return period in its own climate, the depth and the flooded area change together, and the return period is not shifted in addition. Physically, the depth with more warming cannot be lower: if rcp85 comes out lower than rcp26 at a site (noise between models), the rcp26 value is used. There is no extrapolation before rcp26 or after rcp85, so in the near years the flooding hardly changes. The files only store flooded cells: an empty cell is dry. Alternative modes: a reference file with CIE river discharge moving the frequency, or a fixed file by climate.</p>
<p><b>Flood.</b> Depth at the asset for RP 25, 50, 100 and 500 years; depth-damage curve of the typology plus days of interruption. Below the "no damage" return period the loss is zero, and above RP500 the RP500 loss is kept (underestimated tail).</p>
<p><b>Heat.</b> Base loss = revenue x labour intensity x CIE productivity loss (%), which already integrates temperature and humidity. Each simulated year multiplies the base by a random severity with mean 1.</p>
<p><b>Drought and water.</b> The CIE SPEI defines the drought level of the chosen climate; each simulated year is drawn around that level. The loss starts at moderate drought (SPEI -1) and grows up to very extreme drought (SPEI -2.5). The water stress index (WSI, demand over supply) amplifies or reduces the loss depending on how scarce water is at the site; CIE and Aqueduct consider stress high above 0.4. The base is the water-dependent revenue.</p>
<p><b>Dependence between channels.</b> Heat and drought share a common factor (El Niño-type years: hot and dry) and nearby assets move together. This makes these channels matter in extreme years.</p>
<p><b>No double counting.</b> Each CIE variable feeds at most one channel and each channel has a single loss mechanism. The CIE extreme rainfall variables (rx5day, rx1day) come as relative change in %, not in mm, and overlap with flooding, so they do not add loss. The other heat and water-deficit variables are inputs to the channels already included and are shown only as context.</p>
<p><b>Metrics.</b> Climate VaR: average of the present value of the losses over the horizon. For a single year: expected loss, annual VaR (loss exceeded 1 in every N years) and loss in bad years (average of the years equal to or worse than the annual VaR). The contributions by asset and channel add up exactly to the total.</p>
<p><b>Limits.</b> It is a proxy Climate VaR: it does not include transition risk or effects on value from changes in demand or prices, and it assumes independent years (no persistence between dry or hot years). The thresholds, curves, coefficients and variabilities are illustrative values that need to be calibrated. The three CIE loss variables come as absolute values (not as change), according to the API catalogue. The annual variability of heat and SPEI, the loss coefficients and the correlations are assumptions. It does not include coastal flooding or storm surge (CIE does not cover them), wildfires, wind, landslides or cascading effects. Use it to prioritise and compare, not as a regulatory figure without validation. With a short history or few recorded losses, calibration barely moves the model, and that is correct.</p>`,
  pt: `
<p><b>Ideia geral.</b> Para cada ativo e cada clima escolhido, estima-se a perda de um ano em três canais (inundação, calor e seca e água); simulam-se milhares de anos, somam-se as perdas do portfólio e calcula-se a perda de um ano ruim. Com isso se monta o <b>Climate VaR</b>: o valor presente das perdas por clima entre hoje e um horizonte, em cada cenário.</p>
<p><b>Leitura de curto prazo.</b> O app mostra primeiro a perda anual de hoje (linha de base) e uma tabela do Climate VaR médio a 5, 10 e 25 anos com taxas de 2%, 5% e 10%, separando o que a empresa já perde (a perda de hoje mantida) do que o clima acrescenta. Assim é possível conversar com a empresa a partir do mais próximo e ver quanto pesa a taxa de desconto.</p>
<p><b>Climate VaR.</b> Parte do ano base com o clima da linha de base e chega a cada cenário NGFS nos seus anos de referência (2030, 2050 etc.); entre anos interpola-se e depois do último mantém-se. Cada ano é sorteado das simulações, de modo que os anos são independentes entre si e os ativos e canais de um mesmo ano se movem juntos. As perdas de cada ano são descontadas com uma taxa real editável (5% por padrão, moeda constante) e somadas. A <b>média</b> é o Climate VaR central. Não se apresenta um cenário adverso de vários anos: ao somar anos independentes a dispersão se dilui e o clima só aparece como uma mudança de nível. Para ver o risco de cauda mostra-se o <b>ano ruim</b> (perda de um único ano superada com probabilidade 1 menos o percentil), no ano base e em cada ano de referência dos cenários. A variabilidade entre anos é a mesma em todos os cenários porque os dados de clima não informam mudanças nela. Mostra-se em moeda e como % do valor do portfólio, por cenário, canal e ativo. Os cenários não são ponderados entre si.</p>
<p><b>O que o usuário fornece e o que é fixo.</b> Obrigatório: localização, tipologia, custo de reposição e receita anual de cada ativo. Opcional: o histórico de perdas da empresa por canal e ano, que calibra o modelo, e campos descritivos (andares, subsolo, altura do primeiro andar, medidas de proteção, dias de parada) que ainda não entram no cálculo. As curvas de dano e os parâmetros por tipologia são fixos e versionados, para que os resultados sejam comparáveis e auditáveis. A planilha de premissas que acompanha cada download permite reproduzir qualquer número.</p>
<p><b>Para que serve.</b> Mostra a exposição e a perda indicativa de cada ativo e canal para priorizar onde olhar primeiro e quais medidas estudar. <b>Não é um retorno da adaptação</b>: isso exige modelar a vulnerabilidade de cada ativo e quanto cada medida reduz a perda, algo que esta versão não faz.</p>
<p><b>Modelo misto.</b> Com histórico de perdas, o passado é a linha de base padrão: a perda anual média observada de cada canal é projetada com a mudança do perigo entre o clima do passado e o clima futuro. As curvas por ativo só fornecem a forma da distribuição e a repartição entre ativos. O usuário pode escolher, por canal, usar as curvas calibradas em vez da base histórica. O histórico pode ser da empresa (sem coluna activo) ou por ativo, e as linhas sem canal são repartidas entre canais com o modelo e marcadas como estimado. Sem histórico, só há curvas ilustrativas.</p>
<p><b>Qualidade do histórico.</b> (1) Os canais sem registros no histórico não são somados ao total por padrão: são mostrados à parte como exposição com as curvas ilustrativas. (2) As perdas de anos passados são levadas à moeda de hoje com uma inflação anual editável, ou declaradas já em moeda constante. (3) O campo anio_inicio de cada ativo corrige o histórico pelo tamanho que o portfólio tinha: o período conta em anos efetivos, ponderados pelo valor dos ativos que já existiam. (4) O app avisa se a escala do histórico parece de outra unidade.</p>
<p><b>Detalhe da calibração.</b> Compara-se a perda anual média observada de cada canal (contando os anos sem perda) com a que o modelo dá no clima que representa o passado. O fator resultante pondera por anos de histórico: com N anos e k = 10, o peso é N/(N+k), de modo que com 5 anos se confia pouco no observado e com 30 se confia bastante. O fator é aplicado a todos os climas, fica limitado entre um mínimo e um máximo e é mostrado com uma revisão da cauda (o pior ano observado frente ao modelo). Supõe que a relação entre modelo e realidade desse canal se mantém daqui para frente.</p>
<p><b>Climas.</b> As ameaças CIE v2 são baixadas ao vivo por <b>nível de aquecimento</b> ou por <b>cenário NGFS + ano</b>. Os climas não são probabilidades nem são ponderados entre si. O nível de 3.0 °C subestima a severidade real do RCP8.5. A inundação GIRI só existe para rcp26 e rcp85, então cada clima é atribuído a um dos dois (aproximação editável).</p>
<p><b>Inundação no tempo.</b> O GIRI só traz dois futuros (rcp26 e rcp85), cada um com mapas de profundidade para períodos de retorno de 25, 50, 100 e 500 anos, sem ano e sem mapa do clima presente. Por padrão, para cada clima interpolam-se as profundidades dos dois arquivos segundo o aquecimento informado pela API do CIE (por padrão, rcp26 equivale a 2.0 °C e rcp85 a 3.0 °C, editável). Como cada mapa já é o evento desse período de retorno no seu próprio clima, mudam ao mesmo tempo a profundidade e a área inundada, e o período de retorno não é deslocado além disso. Pela física, a profundidade com mais aquecimento não pode ser menor: se o rcp85 sair mais baixo que o rcp26 num local (ruído entre modelos), usa-se o do rcp26. Antes do rcp26 e depois do rcp85 não se extrapola, de modo que nos anos próximos a inundação quase não muda. Os arquivos só guardam células inundadas: uma célula vazia é seca. Modos alternativos: um arquivo de referência com a vazão dos rios do CIE movendo a frequência, ou um arquivo fixo por clima.</p>
<p><b>Inundação.</b> Profundidade no ativo para RP 25, 50, 100 e 500 anos; curva profundidade-dano da tipologia mais dias de interrupção. Abaixo do período de retorno "sem dano" a perda é zero e acima do RP500 mantém-se a do RP500 (cauda subestimada).</p>
<p><b>Calor.</b> Perda base = receita x intensidade de trabalho x perda de produtividade (%) do CIE, que já integra temperatura e umidade. Cada ano simulado multiplica a base por uma severidade aleatória com média 1.</p>
<p><b>Seca e água.</b> O SPEI do CIE define o nível de seca do clima escolhido; cada ano simulado é sorteado em torno desse nível. A perda começa na seca moderada (SPEI -1) e cresce até a seca muito extrema (SPEI -2.5). O índice de estresse hídrico (WSI, demanda sobre oferta) amplifica ou reduz a perda conforme a escassez de água no local; CIE e Aqueduct consideram estresse alto acima de 0.4. A base é a receita dependente de água.</p>
<p><b>Dependência entre canais.</b> Calor e seca compartilham um fator comum (anos tipo El Niño: quentes e secos) e os ativos próximos se movem juntos. Isso faz com que esses canais pesem nos anos extremos.</p>
<p><b>Sem dupla contagem.</b> Cada variável CIE alimenta no máximo um canal e cada canal tem um único mecanismo de perda. As variáveis de chuva extrema do CIE (rx5day, rx1day) vêm como mudança relativa em %, não em mm, e se sobrepõem à inundação, por isso não somam perda. As demais variáveis de calor e de déficit de água são insumos dos canais já incluídos e são mostradas apenas como contexto.</p>
<p><b>Métricas.</b> Climate VaR: média do valor presente das perdas no horizonte. Para um único ano: perda esperada, VaR anual (perda superada 1 a cada N anos) e perda em anos ruins (média dos anos iguais ou piores que o VaR anual). As contribuições por ativo e canal somam exatamente o total.</p>
<p><b>Limites.</b> É um Climate VaR proxy: não inclui risco de transição nem efeitos no valor por mudanças de demanda ou preços, e supõe anos independentes (sem persistência entre anos secos ou quentes). Os limiares, curvas, coeficientes e variabilidades são valores ilustrativos que precisam ser calibrados. As três variáveis de perda do CIE vêm como valores absolutos (não como mudança), segundo o catálogo da API. A variabilidade anual do calor e do SPEI, os coeficientes de perda e as correlações são premissas. Não inclui inundação costeira nem maré de tempestade (o CIE não os cobre), incêndios, vento, deslizamentos nem efeitos em cadeia. Use-o para priorizar e comparar, não como número regulatório sem validação. Com histórico curto ou com poucas perdas registradas, a calibração quase não move o modelo, e isso é o correto.</p>`
};

// --- ROLES_VARIABLES del modelo (output$tbl_roles) ---------------------------------
const GU_ROLES = [
  { variable: 'Inundación GIRI (RP 25 a 500)', rol: 'Genera pérdida',
    es: 'Inundación: daño directo (curva profundidad-daño por tipología) e interrupción. CIE no trae daño por inundación; GIRI es la única fuente.',
    en: 'Flood: direct damage (depth-damage curve by typology) and interruption. CIE does not provide flood damage; GIRI is the only source.',
    pt: 'Inundação: dano direto (curva profundidade-dano por tipologia) e interrupção. O CIE não traz dano por inundação; o GIRI é a única fonte.',
    v_en: 'GIRI flood (RP 25 to 500)', v_pt: 'Inundação GIRI (RP 25 a 500)' },
  { variable: 'labour-productivity-loss', codes: ['labour-productivity-loss'], rol: 'Genera pérdida',
    es: 'Calor: ingresos x intensidad laboral x pérdida de productividad (%). Ya integra temperatura y humedad (Foster et al. 2021).',
    en: 'Heat: revenue x labour intensity x productivity loss (%). It already integrates temperature and humidity (Foster et al. 2021).',
    pt: 'Calor: receita x intensidade de trabalho x perda de produtividade (%). Já integra temperatura e umidade (Foster et al. 2021).' },
  { variable: 'SPEI 12 meses (nivel) y estrés hídrico WSI (vulnerabilidad)', rol: 'Genera pérdida',
    es: 'Sequía y agua: SPEI define qué tan seco es el año; WSI (demanda/oferta de agua) modula cuánto duele. Ingresos x dependencia de agua x WSI x severidad por SPEI.',
    en: 'Drought and water: SPEI defines how dry the year is; WSI (water demand/supply) modulates how much it hurts. Revenue x water dependence x WSI x severity by SPEI.',
    pt: 'Seca e água: o SPEI define quão seco é o ano; o WSI (demanda/oferta de água) modula quanto dói. Receita x dependência de água x WSI x severidade pelo SPEI.',
    v_en: '12-month SPEI (level) and water stress WSI (vulnerability)', v_pt: 'SPEI 12 meses (nível) e estresse hídrico WSI (vulnerabilidade)' },
  { variable: 'TXx, HI-danger, wet_bulb_temperature', codes: ['TXx', 'HI-danger', 'wet_bulb_temperature'], rol: 'Solo contexto',
    es: 'Son los insumos de la productividad laboral. Sumarlos duplicaría el calor.',
    en: 'They are the inputs of labour productivity. Adding them would double count heat.',
    pt: 'São os insumos da produtividade do trabalho. Somá-los duplicaria o calor.' },
  { variable: 'consecutive_dry_days, spei_gamma_12_min', codes: ['consecutive_dry_days', 'spei_gamma_12_min'], rol: 'Solo contexto',
    es: 'Miden el mismo déficit de agua que el SPEI. Sumarlos duplicaría la sequía.',
    en: 'They measure the same water deficit as SPEI. Adding them would double count drought.',
    pt: 'Medem o mesmo déficit de água que o SPEI. Somá-los duplicaria a seca.' },
  { variable: 'rx5day, rx1day', codes: ['rx5day', 'rx1day'], rol: 'Solo contexto',
    es: 'CIE los entrega como cambio relativo (%), no en mm, así que no sirven para un umbral absoluto. Además se solapan con la inundación.',
    en: 'CIE delivers them as relative change (%), not in mm, so they cannot be used for an absolute threshold. They also overlap with flooding.',
    pt: 'O CIE os entrega como mudança relativa (%), não em mm, então não servem para um limiar absoluto. Além disso, se sobrepõem à inundação.' },
  { variable: 'fwixd', codes: ['fwixd'], rol: 'Solo contexto',
    es: 'Incendio: no hay función de daño estándar por tipología todavía. Módulo candidato.',
    en: 'Wildfire: there is no standard damage function by typology yet. Candidate module.',
    pt: 'Incêndio: ainda não há função de dano padrão por tipologia. Módulo candidato.' },
  { variable: 'tasAdjust, prAdjust', codes: ['tasAdjust', 'prAdjust'], rol: 'Solo contexto',
    es: 'Promedios climáticos sin función de daño.',
    en: 'Climate averages without a damage function.',
    pt: 'Médias climáticas sem função de dano.' },
  { variable: 'Caudal de ríos (cambio %)', rol: 'Mueve la inundación en el tiempo',
    es: 'Inundación en el tiempo: solo se usa en el modo caudal, donde el cambio relativo del caudal (frente a la línea base) mueve el período de retorno de las profundidades de GIRI. No genera daño por sí solo.',
    en: 'Flood over time: only used in the discharge mode, where the relative change in discharge (against the baseline) shifts the return period of the GIRI depths. It does not generate damage on its own.',
    pt: 'Inundação no tempo: só é usado no modo vazão, onde a mudança relativa da vazão (frente à linha de base) desloca o período de retorno das profundidades do GIRI. Não gera dano por si só.',
    v_en: 'River discharge (% change)', v_pt: 'Vazão dos rios (mudança %)' }
];

// --- Datos del servidor (tipologías y archivos GIRI) ------------------------------------
async function guCargarOpciones() {
  if (GU.opciones || GU.cargando) return;
  GU.cargando = true; GU.error = false;
  try {
    const res = await fetch(`${CVAR_API}/options`);
    if (!res.ok) throw new Error(res.status);
    const d = await res.json();
    GU.opciones = d.help || { sinAyuda: true };
  } catch (e) {
    GU.error = true;
  } finally {
    GU.cargando = false;
    renderGuia();
  }
}

// --- Piezas ---------------------------------------------------------------------
const guFondo = { verde: 'gu-ok', rojo: 'gu-bad', gris: 'gu-ctx' };

/** Tabla como datatable(): mismas columnas; colores por celda (formatStyle) */
function guTabla(filas, columnas, { redondeo = {}, estilo = {} } = {}) {
  if (!filas.length) return `<p class="cv-help">${t('No data')}</p>`;
  const r = cvState.result?.results;
  const celda = (v, c) => {
    if (v == null) return '';
    if (typeof v === 'number') return c in redondeo ? rsFmtFijo(v, redondeo[c]) : String(v);
    return escapeHtml(String(lbValor(c, v, r)));   // nombres internos → idioma elegido
  };
  const num = c => c in redondeo || filas.some(f => typeof f[c] === 'number');
  return `<div class="rs-tw"><table class="rs-table gu-table"><thead><tr>${columnas.map(c => `<th class="${num(c) ? 'text-right' : ''}">${escapeHtml(lbCol(c))}</th>`).join('')}</tr></thead>
    <tbody>${filas.map(f => `<tr>${columnas.map(c => {
      const cls = [num(c) ? 'text-right font-mono' : '', estilo[c] ? guFondo[estilo[c](f[c])] || '' : ''].join(' ');
      return `<td class="${cls}">${celda(f[c], c)}</td>`;
    }).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function guPanel(id, titulo, cuerpo) {
  return `<details class="gu-panel" data-gu="${id}" ${GU.abiertos.has(id) ? 'open' : ''}>
    <summary><span>${titulo}</span><i class="fa-solid fa-chevron-down"></i></summary>
    <div class="gu-body">${cuerpo}</div></details>`;
}

const guServidor = () => GU.error
  ? `<div class="rs-alert rs-alert-warning">${guT('sin_servidor')} <button type="button" class="gu-link" onclick="guReintentar()">${guT('reintentar')}</button></div>`
  : `<p class="cv-help">${guT('cargando')}</p>`;
function guReintentar() { GU.error = false; guCargarOpciones(); renderGuia(); }

// =========================================================================
// Pestaña (mismo orden que "Ayuda y datos" en la app de R)
// =========================================================================
function renderGuia() {
  const body = document.getElementById('gu-body');
  if (!body) return;
  if (!GU.opciones && !GU.cargando && !GU.error) guCargarOpciones();
  const r = cvState.result?.results;
  body.innerHTML = [
    guPanel('uso', guT('p_uso'), `<div class="gu-texto gu-uso">${GU_USO[currentLang] || GU_USO.en}
      <div class="gu-acciones"><button type="button" class="gu-tour" onclick="if (typeof tourIniciar === 'function') tourIniciar()"><i class="fa-solid fa-route"></i> ${guT('tour')}</button>
      <button type="button" class="gu-tour gu-contacto" onclick="if (typeof ctAbrir === 'function') ctAbrir('help')"><i class="fa-solid fa-envelope"></i> ${guT('contacto')}</button></div></div>`),
    guPanel('metodo', guT('p_metodo'), `<div class="gu-texto">${GU_METODOLOGIA[currentLang] || GU_METODOLOGIA.en}</div>`),
    guPanel('roles', guT('p_roles'), guRoles()),
    guPanel('tip', guT('p_tip'), guTipologias()),
    guPanel('estados', guT('p_estados'), `<p class="gu-p">${guT('estados_nota')}</p>${guEstados()}`),
    guPanel('expo', guT('p_expo'), guExposicion(r)),
    guPanel('archivos', guT('p_archivos'), guArchivos(r))
  ].join('');
  body.querySelectorAll('details.gu-panel').forEach(d => d.addEventListener('toggle', () => {
    d.open ? GU.abiertos.add(d.dataset.gu) : GU.abiertos.delete(d.dataset.gu);
  }));
}

// output$tbl_roles (formatStyle("rol"): verde si genera pérdida, gris si es contexto)
function guRoles() {
  const L = currentLang;
  const filas = GU_ROLES.map(x => ({
    variable: x.codes ? x.codes.map(mpVar).join(', ') : (L === 'en' && x.v_en) || (L === 'pt' && x.v_pt) || x.variable,
    rol: (GU_TXT[L] || GU_TXT.en).rol[x.rol] || x.rol,
    _rol: x.rol,
    canal_o_motivo: x[L] || x.en
  }));
  const tonos = Object.fromEntries(filas.map(f => [f.rol, f._rol === 'Genera pérdida' ? 'verde' : f._rol === 'Solo contexto' ? 'gris' : '']));
  return guTabla(filas, ['variable', 'rol', 'canal_o_motivo'], { estilo: { rol: v => tonos[v] } });
}

// output$nota_tip + output$tbl_tip
function guTipologias() {
  const h = GU.opciones;
  if (!h || h.sinAyuda) return guServidor();
  const fuente = h.typologies_source === 'defaults internos (ilustrativos)' && guT('fuente_interna') ? guT('fuente_interna') : h.typologies_source;
  return [
    h.typologies_notice ? `<div class="rs-alert rs-alert-warning">${escapeHtml(h.typologies_notice)}</div>` : '',
    `<p class="gu-p">${guT('tip_1')}</p>`,
    `<p class="gu-p"><b>${guT('tip_fuente')}</b>${escapeHtml(fuente || '')} | <b>${guT('tip_version')}</b>${escapeHtml(lbVersion(h.params_version || ''))}</p>`,
    `<p class="gu-p gu-muted">${guT('tip_2')}</p>`,
    guTabla(rsFilas(h.typologies), h.typologies.columns.filter(c => c !== 'descripcion'))
  ].join('');
}

// output$tbl_estados (columna rcp editable; se usa en el próximo cálculo)
function guRcpDefecto(e) {
  if (e.tipo === 'wl') return parseFloat(e.id.slice(2).replace('p', '.')) <= 2.0 ? 'rcp26' : 'rcp85';
  return /^(o_1p5c|o_2c)_/.test(e.id) ? 'rcp26' : 'rcp85';
}
function guEstados() {
  const est = cvEstados();
  if (!est.length) return `<p class="cv-help">${t('No data')}</p>`;
  const ov = cvState.params.rcp_overrides || {};
  return `<div class="rs-tw"><table class="rs-table gu-table"><thead><tr><th>${lbCol('etiqueta')}</th><th>${lbCol('tipo')}</th><th>${lbCol('rcp')}</th></tr></thead><tbody>
    ${est.map(e => {
      const v = ov[e.id] || guRcpDefecto(e);
      return `<tr><td>${escapeHtml(e.label)}</td><td>${guT(e.tipo === 'wl' ? 'tipo_wl' : 'tipo_esc')}</td>
        <td><select class="pt-ctl gu-rcp" onchange="guCambiarRcp('${e.id}', this.value)">${['rcp26', 'rcp85'].map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${lbValor('rcp', x)}</option>`).join('')}</select></td></tr>`;
    }).join('')}</tbody></table></div>`;
}
function guCambiarRcp(id, valor) {
  const e = cvEstados().find(x => x.id === id);
  if (!e || !['rcp26', 'rcp85'].includes(valor)) return;
  const ov = cvState.params.rcp_overrides = cvState.params.rcp_overrides || {};
  if (valor === guRcpDefecto(e)) delete ov[id]; else ov[id] = valor;
}

/** pivot_wider(): columnas nuevas en el orden en que aparecen */
function guPivot(filas, idCols, nombre, valor) {
  const nombres = [], grupos = new Map();
  filas.forEach(f => {
    if (!nombres.includes(f[nombre])) nombres.push(f[nombre]);
    const k = idCols.map(c => f[c]).join('\u0001');
    if (!grupos.has(k)) grupos.set(k, Object.fromEntries(idCols.map(c => [c, f[c]])));
    grupos.get(k)[f[nombre]] = f[valor];
  });
  return { filas: [...grupos.values()], nombres };
}

// output$tbl_wl, output$tbl_expo, output$tbl_inund
function guExposicion(r) {
  if (!r) return `<p class="cv-help">${guT('sin_resultados')}</p>`;
  const estados = rsFilas(r.estados).map(e => e.estado);
  const wl = new Map();
  rsFilas(r.wl_api).filter(f => estados.includes(f.estado)).forEach(f => {
    if (!wl.has(f.estado)) wl.set(f.estado, new Set());
    if (f.wl_api != null) wl.get(f.estado).add(f.wl_api);
  });
  const tWl = [...wl.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1)
    .map(([e, s]) => ({ estado: rsEstado(e, r), nivel_calentamiento_API: [...s].sort((a, b) => a - b).join(', ') }));
  const ex = guPivot(rsFilas(r.expo).filter(f => estados.includes(f.estado)).map(f => ({ ...f, estado: rsEstado(f.estado, r) })), ['activo', 'estado'], 'variable', 'valor');
  const inu = guPivot(rsFilas(r.inund).map(f => ({ ...f, estado: rsEstado(f.estado, r), rp: 'RP' + f.rp })), ['activo', 'estado'], 'rp', 'profundidad_m');
  const r2 = cols => Object.fromEntries(cols.map(c => [c, 2]));
  return [
    `<h6 class="gu-h6">${guT('h_wl')}</h6>`, guTabla(tWl, ['estado', 'nivel_calentamiento_API']),
    `<h6 class="gu-h6 gu-tm">${guT('h_expo')}</h6>`, guTabla(ex.filas, ['activo', 'estado', ...ex.nombres], { redondeo: r2(ex.nombres) }),
    `<h6 class="gu-h6 gu-tm">${guT('h_inund')}</h6>`, guTabla(inu.filas, ['activo', 'estado', ...inu.nombres], { redondeo: r2(inu.nombres) })
  ].join('');
}

// output$tbl_log + output$tbl_inv
function guArchivos(r) {
  const ok = { ok: v => v === true ? 'verde' : v === false ? 'rojo' : '' };
  const log = r ? guTabla(rsFilas(r.cie_log).map(f => ({ ...f, estado: rsEstado(f.estado, r) })), r.cie_log.columns, { estilo: ok })
    : `<p class="cv-help">${guT('sin_resultados')}</p>`;
  const h = GU.opciones;
  const inv = (!h || h.sinAyuda) ? guServidor()
    : guTabla(rsFilas(h.giri_inventory), h.giri_inventory.columns, { estilo: { existe: ok.ok } });
  return [`<h6 class="gu-h6">${guT('h_log')}</h6>`, log, `<h6 class="gu-h6 gu-tm">${guT('h_inv')}</h6>`, inv].join('');
}
