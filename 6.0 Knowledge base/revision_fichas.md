# Base de conocimiento · Revisión de fichas (lotes 1 y 2)

Generado el 2026-12-09 desde los textos de la plataforma. 129 fichas, cada una en EN/ES/PT.

Cómo revisar: lea cada ficha en español. Si el contenido es correcto, marque **revisada**. Si algo está mal o falta, anote la corrección debajo de la ficha. Las versiones en inglés y portugués salen de la misma fuente (la Guía y las traducciones de la plataforma).

## Metodología y conceptos (Guía de usuario y ayuda)

### Idea general

`met.general-idea` · Guía de usuario y ayuda › Metodología › Idea general · 68 palabras

Idea general. Para cada activo y cada clima elegido se estima la pérdida de un año en tres canales (inundación, calor y sequía y agua), se simulan miles de años, se suman las pérdidas del portafolio y se calcula la pérdida de un año malo. Con eso se arma el Climate VaR: el valor presente de las pérdidas por clima entre hoy y un horizonte, en cada escenario.

<details><summary>EN / PT</summary>

**EN** · General idea. For each asset and each chosen climate, the loss of one year is estimated in three channels (flood, heat, and drought and water); thousands of years are simulated, the portfolio losses are added up and the loss of a bad year is calculated. With this the Climate VaR is built: the present value of the losses by climate between today and a horizon, in each scenario.

**PT** · Ideia geral. Para cada ativo e cada clima escolhido, estima-se a perda de um ano em três canais (inundação, calor e seca e água); simulam-se milhares de anos, somam-se as perdas do portfólio e calcula-se a perda de um ano ruim. Com isso se monta o Climate VaR: o valor presente das perdas por clima entre hoje e um horizonte, em cada cenário.

</details>

- [ ] revisada

### Lectura de corto plazo

`met.short-term-reading` · Guía de usuario y ayuda › Metodología › Lectura de corto plazo · 71 palabras

Lectura de corto plazo. La app muestra primero la pérdida anual de hoy (línea base) y una tabla del Climate VaR promedio a 5, 10 y 25 años con tasas de 2%, 5% y 10%, separando lo que la empresa ya pierde (la pérdida de hoy mantenida) de lo que agrega el clima. Así se puede conversar con la empresa desde lo cercano y ver cuánto pesa la tasa de descuento.

<details><summary>EN / PT</summary>

**EN** · Short-term reading. The app first shows today's annual loss (baseline) and a table of the average Climate VaR at 5, 10 and 25 years with rates of 2%, 5% and 10%, separating what the company already loses (today's loss maintained) from what the climate adds. This way the conversation with the company can start from the near term and show how much the discount rate weighs.

**PT** · Leitura de curto prazo. O app mostra primeiro a perda anual de hoje (linha de base) e uma tabela do Climate VaR médio a 5, 10 e 25 anos com taxas de 2%, 5% e 10%, separando o que a empresa já perde (a perda de hoje mantida) do que o clima acrescenta. Assim é possível conversar com a empresa a partir do mais próximo e ver quanto pesa a taxa de desconto.

</details>

- [ ] revisada

### Climate VaR

`met.climate-var` · Guía de usuario y ayuda › Metodología › Climate VaR · 197 palabras

Climate VaR. Parte del año base con el clima de la línea base y llega a cada escenario NGFS en sus años de referencia (2030, 2050, etc.); entre años se interpola y después del último se mantiene. Cada año se sortea de las simulaciones, así que los años son independientes entre sí y los activos y canales de un mismo año se mueven juntos. Las pérdidas de cada año se descuentan con una tasa real editable (5% por defecto, pesos constantes) y se suman. El promedio es el Climate VaR central. No se presenta un escenario adverso de varios años: al sumar años independientes la dispersión se diluye y el clima solo aparece como un cambio de nivel. Para ver el riesgo de cola se muestra el año malo (pérdida de un solo año superada con probabilidad 1 menos el percentil), en el año base y en cada año de referencia de los escenarios. La variabilidad entre años es la misma en todos los escenarios porque los datos de clima no informan cambios en ella. Se muestra en pesos y como % del valor del portafolio, por escenario, canal y activo. No se ponderan escenarios entre sí.

<details><summary>EN / PT</summary>

**EN** · Climate VaR. It starts from the base year with the baseline climate and reaches each NGFS scenario in its reference years (2030, 2050, etc.); between years it is interpolated and after the last one it is held constant. Each year is drawn from the simulations, so years are independent of each other, and the assets and channels of the same year move together. The losses of each year are discounted with an editable real rate (5% by default, constant currency) and added up. The average is the central Climate VaR. A multi-year adverse scenario is not presented: when independent years are added, the dispersion is diluted and the climate only appears as a change in level. To see tail risk, the bad year is shown (the loss of a single year exceeded with probability 1 minus the percentile), in the base year and in each reference year of the scenarios. Year-to-year variability is the same in all scenarios because the climate data do not report changes in it. It is shown in currency and as % of the portfolio value, by scenario, channel and asset. Scenarios are not weighted against each other.

**PT** · Climate VaR. Parte do ano base com o clima da linha de base e chega a cada cenário NGFS nos seus anos de referência (2030, 2050 etc.); entre anos interpola-se e depois do último mantém-se. Cada ano é sorteado das simulações, de modo que os anos são independentes entre si e os ativos e canais de um mesmo ano se movem juntos. As perdas de cada ano são descontadas com uma taxa real editável (5% por padrão, moeda constante) e somadas. A média é o Climate VaR central. Não se apresenta um cenário adverso de vários anos: ao somar anos independentes a dispersão se dilui e o clima só aparece como uma mudança de nível. Para ver o risco de cauda mostra-se o ano ruim (perda de um único ano superada com probabilidade 1 menos o percentil), no ano base e em cada ano de referência dos cenários. A variabilidade entre anos é a mesma em todos os cenários porque os dados de clima não informam mudanças nela. Mostra-se em moeda e como % do valor do portfólio, por cenário, canal e ativo. Os cenários não são ponderados entre si.

</details>

- [ ] revisada

### Qué aporta el usuario y qué es fijo

`met.what-the-user-provides-and-what-is-fixed` · Guía de usuario y ayuda › Metodología › Qué aporta el usuario y qué es fijo · 89 palabras

Qué aporta el usuario y qué es fijo. Obligatorio: ubicación, tipología, costo de reposición e ingresos anuales de cada activo. Opcional: el historial de pérdidas de la empresa por canal y año, que calibra el modelo, y campos descriptivos (pisos, sótano, altura del primer piso, medidas de protección, días de parada) que todavía no entran al cálculo. Las curvas de daño y los parámetros por tipología son fijos y versionados, para que los resultados sean comparables y auditables. La hoja de supuestos con cada descarga permite reproducir cualquier cifra.

<details><summary>EN / PT</summary>

**EN** · What the user provides and what is fixed. Required: location, typology, replacement cost and annual revenue of each asset. Optional: the company's loss history by channel and year, which calibrates the model, and descriptive fields (floors, basement, ground-floor height, protection measures, downtime days) that do not yet enter the calculation. The damage curves and the parameters by typology are fixed and versioned, so that results are comparable and auditable. The assumptions sheet included with each download makes it possible to reproduce any figure.

**PT** · O que o usuário fornece e o que é fixo. Obrigatório: localização, tipologia, custo de reposição e receita anual de cada ativo. Opcional: o histórico de perdas da empresa por canal e ano, que calibra o modelo, e campos descritivos (andares, subsolo, altura do primeiro andar, medidas de proteção, dias de parada) que ainda não entram no cálculo. As curvas de dano e os parâmetros por tipologia são fixos e versionados, para que os resultados sejam comparáveis e auditáveis. A planilha de premissas que acompanha cada download permite reproduzir qualquer número.

</details>

- [ ] revisada

### Para qué sirve

`met.what-it-is-for` · Guía de usuario y ayuda › Metodología › Para qué sirve · 52 palabras

Para qué sirve. Muestra la exposición y la pérdida indicativa de cada activo y canal para priorizar dónde mirar primero y qué medidas estudiar. No es un retorno de la adaptación: eso exige modelar la vulnerabilidad de cada activo y cuánto reduce la pérdida cada medida, algo que esta versión no hace.

<details><summary>EN / PT</summary>

**EN** · What it is for. It shows the exposure and the indicative loss of each asset and channel to prioritise where to look first and which measures to study. It is not a return on adaptation: that requires modelling the vulnerability of each asset and how much each measure reduces the loss, something this version does not do.

**PT** · Para que serve. Mostra a exposição e a perda indicativa de cada ativo e canal para priorizar onde olhar primeiro e quais medidas estudar. Não é um retorno da adaptação: isso exige modelar a vulnerabilidade de cada ativo e quanto cada medida reduz a perda, algo que esta versão não faz.

</details>

- [ ] revisada

### Modelo mixto

`met.mixed-model` · Guía de usuario y ayuda › Metodología › Modelo mixto · 106 palabras

Modelo mixto. Con historial de pérdidas, el pasado es la línea base por defecto: la pérdida anual promedio observada de cada canal se proyecta con el cambio del peligro entre el clima del pasado y el clima futuro. Las curvas por activo solo aportan la forma de la distribución y el reparto entre activos. El usuario puede elegir por canal usar las curvas calibradas en lugar de la base histórica. El historial puede ser de la empresa (sin columna activo) o por activo, y las filas sin canal se reparten entre canales con el modelo y se marcan como estimado. Sin historial, solo hay curvas ilustrativas.

<details><summary>EN / PT</summary>

**EN** · Mixed model. With a loss history, the past is the default baseline: the average annual loss observed in each channel is projected with the change in hazard between the climate of the past and the future climate. The asset curves only provide the shape of the distribution and the split between assets. The user can choose, by channel, to use the calibrated curves instead of the historical baseline. The history can be for the company (without an activo column) or by asset, and rows without a channel are split between channels with the model and marked as estimated. Without a history, there are only illustrative curves.

**PT** · Modelo misto. Com histórico de perdas, o passado é a linha de base padrão: a perda anual média observada de cada canal é projetada com a mudança do perigo entre o clima do passado e o clima futuro. As curvas por ativo só fornecem a forma da distribuição e a repartição entre ativos. O usuário pode escolher, por canal, usar as curvas calibradas em vez da base histórica. O histórico pode ser da empresa (sem coluna activo) ou por ativo, e as linhas sem canal são repartidas entre canais com o modelo e marcadas como estimado. Sem histórico, só há curvas ilustrativas.

</details>

- [ ] revisada

### Calidad del historial

`met.history-quality` · Guía de usuario y ayuda › Metodología › Calidad del historial · 97 palabras

Calidad del historial. (1) Los canales sin registros en el historial no se suman al total por defecto: se muestran aparte como exposición con las curvas ilustrativas. (2) Las pérdidas de años pasados se llevan a pesos de hoy con una inflación anual editable, o se declaran ya en pesos constantes. (3) El campo anio_inicio de cada activo corrige el historial por el tamaño que tenía el portafolio: el periodo cuenta en años efectivos, ponderados por el valor de los activos que ya existían. (4) La app avisa si la escala del historial parece de otra unidad.

<details><summary>EN / PT</summary>

**EN** · History quality. (1) Channels without records in the history are not added to the total by default: they are shown separately as exposure with the illustrative curves. (2) Losses from past years are brought to today's currency with an editable annual inflation, or declared as already in constant currency. (3) The anio_inicio field of each asset corrects the history for the size the portfolio had: the period counts in effective years, weighted by the value of the assets that already existed. (4) The app warns if the scale of the history looks like a different unit.

**PT** · Qualidade do histórico. (1) Os canais sem registros no histórico não são somados ao total por padrão: são mostrados à parte como exposição com as curvas ilustrativas. (2) As perdas de anos passados são levadas à moeda de hoje com uma inflação anual editável, ou declaradas já em moeda constante. (3) O campo anio_inicio de cada ativo corrige o histórico pelo tamanho que o portfólio tinha: o período conta em anos efetivos, ponderados pelo valor dos ativos que já existiam. (4) O app avisa se a escala do histórico parece de outra unidade.

</details>

- [ ] revisada

### Detalle de la calibración

`met.calibration-detail` · Guía de usuario y ayuda › Metodología › Detalle de la calibración · 115 palabras

Detalle de la calibración. Se compara la pérdida anual promedio observada de cada canal (contando los años sin pérdida) con la que da el modelo en el clima que representa el pasado. El factor resultante pesa por años de historia: con N años y k = 10, el peso es N/(N+k), así que con 5 años se confía poco en lo observado y con 30 se confía bastante. El factor se aplica a todos los climas, queda limitado entre un mínimo y un máximo y se muestra con una revisión de la cola (el peor año observado frente al modelo). Asume que la relación entre modelo y realidad de ese canal se mantiene hacia adelante.

<details><summary>EN / PT</summary>

**EN** · Calibration detail. The average annual loss observed in each channel (counting years without loss) is compared with what the model gives in the climate that represents the past. The resulting factor is weighted by years of history: with N years and k = 10, the weight is N/(N+k), so with 5 years there is little confidence in what was observed and with 30 there is considerable confidence. The factor is applied to all climates, is bounded between a minimum and a maximum, and is shown with a tail review (the worst observed year against the model). It assumes that the relationship between model and reality for that channel holds going forward.

**PT** · Detalhe da calibração. Compara-se a perda anual média observada de cada canal (contando os anos sem perda) com a que o modelo dá no clima que representa o passado. O fator resultante pondera por anos de histórico: com N anos e k = 10, o peso é N/(N+k), de modo que com 5 anos se confia pouco no observado e com 30 se confia bastante. O fator é aplicado a todos os climas, fica limitado entre um mínimo e um máximo e é mostrado com uma revisão da cauda (o pior ano observado frente ao modelo). Supõe que a relação entre modelo e realidade desse canal se mantém daqui para frente.

</details>

- [ ] revisada

### Climas

`met.climates` · Guía de usuario y ayuda › Metodología › Climas · 62 palabras

Climas. Las amenazas CIE v2 se descargan en vivo por nivel de calentamiento o por escenario NGFS + año. Los climas no son probabilidades ni se ponderan entre sí. El nivel de 3.0 °C subestima la severidad real del RCP8.5. La inundación GIRI solo existe para rcp26 y rcp85, así que cada clima se asigna a uno de los dos (aproximación editable).

<details><summary>EN / PT</summary>

**EN** · Climates. The CIE v2 hazards are downloaded live by warming level or by NGFS scenario + year. Climates are not probabilities and are not weighted against each other. The 3.0 °C level underestimates the real severity of RCP8.5. GIRI flooding only exists for rcp26 and rcp85, so each climate is assigned to one of the two (editable approximation).

**PT** · Climas. As ameaças CIE v2 são baixadas ao vivo por nível de aquecimento ou por cenário NGFS + ano. Os climas não são probabilidades nem são ponderados entre si. O nível de 3.0 °C subestima a severidade real do RCP8.5. A inundação GIRI só existe para rcp26 e rcp85, então cada clima é atribuído a um dos dois (aproximação editável).

</details>

- [ ] revisada

### Inundación en el tiempo

`met.flood-over-time` · Guía de usuario y ayuda › Metodología › Inundación en el tiempo · 190 palabras

Inundación en el tiempo. GIRI solo trae dos futuros (rcp26 y rcp85), cada uno con mapas de profundidad para períodos de retorno de 25, 50, 100 y 500 años, sin año y sin mapa del clima presente. Por defecto, para cada clima se interpolan las profundidades de los dos archivos según el calentamiento que reporta la API de CIE (por defecto, rcp26 equivale a 2.0 °C y rcp85 a 3.0 °C, editable). Como cada mapa ya es el evento de ese período de retorno en su propio clima, cambian a la vez la profundidad y el área inundada, y no se desplaza además el período de retorno. Por física, la profundidad con más calentamiento no puede ser menor: si rcp85 sale más bajo que rcp26 en un sitio (ruido entre modelos), se usa el de rcp26. Antes de rcp26 y después de rcp85 no se extrapola, así que en los años cercanos la inundación casi no cambia. Los archivos solo guardan celdas inundadas: una celda vacía es seca. Modos alternativos: un archivo de referencia con el caudal de ríos de CIE moviendo la frecuencia, o un archivo fijo por clima.

<details><summary>EN / PT</summary>

**EN** · Flood over time. GIRI only provides two futures (rcp26 and rcp85), each with depth maps for return periods of 25, 50, 100 and 500 years, with no year and no map of the present climate. By default, for each climate the depths of the two files are interpolated according to the warming reported by the CIE API (by default, rcp26 equals 2.0 °C and rcp85 equals 3.0 °C, editable). Since each map is already the event of that return period in its own climate, the depth and the flooded area change together, and the return period is not shifted in addition. Physically, the depth with more warming cannot be lower: if rcp85 comes out lower than rcp26 at a site (noise between models), the rcp26 value is used. There is no extrapolation before rcp26 or after rcp85, so in the near years the flooding hardly changes. The files only store flooded cells: an empty cell is dry. Alternative modes: a reference file with CIE river discharge moving the frequency, or a fixed file by climate.

**PT** · Inundação no tempo. O GIRI só traz dois futuros (rcp26 e rcp85), cada um com mapas de profundidade para períodos de retorno de 25, 50, 100 e 500 anos, sem ano e sem mapa do clima presente. Por padrão, para cada clima interpolam-se as profundidades dos dois arquivos segundo o aquecimento informado pela API do CIE (por padrão, rcp26 equivale a 2.0 °C e rcp85 a 3.0 °C, editável). Como cada mapa já é o evento desse período de retorno no seu próprio clima, mudam ao mesmo tempo a profundidade e a área inundada, e o período de retorno não é deslocado além disso. Pela física, a profundidade com mais aquecimento não pode ser menor: se o rcp85 sair mais baixo que o rcp26 num local (ruído entre modelos), usa-se o do rcp26. Antes do rcp26 e depois do rcp85 não se extrapola, de modo que nos anos próximos a inundação quase não muda. Os arquivos só guardam células inundadas: uma célula vazia é seca. Modos alternativos: um arquivo de referência com a vazão dos rios do CIE movendo a frequência, ou um arquivo fixo por clima.

</details>

- [ ] revisada

### Inundación

`met.flood` · Guía de usuario y ayuda › Metodología › Inundación · 43 palabras

Inundación. Profundidad en el activo para RP 25, 50, 100 y 500 años; curva profundidad-daño de la tipología más días de interrupción. Bajo el periodo de retorno "sin daño" la pérdida es cero y sobre RP500 se mantiene la de RP500 (cola subestimada).

<details><summary>EN / PT</summary>

**EN** · Flood. Depth at the asset for RP 25, 50, 100 and 500 years; depth-damage curve of the typology plus days of interruption. Below the "no damage" return period the loss is zero, and above RP500 the RP500 loss is kept (underestimated tail).

**PT** · Inundação. Profundidade no ativo para RP 25, 50, 100 e 500 anos; curva profundidade-dano da tipologia mais dias de interrupção. Abaixo do período de retorno "sem dano" a perda é zero e acima do RP500 mantém-se a do RP500 (cauda subestimada).

</details>

- [ ] revisada

### Calor

`met.heat` · Guía de usuario y ayuda › Metodología › Calor · 34 palabras

Calor. Pérdida base = ingresos x intensidad laboral x pérdida de productividad (%) de CIE, que ya integra temperatura y humedad. Cada año simulado multiplica la base por una severidad aleatoria con media 1.

<details><summary>EN / PT</summary>

**EN** · Heat. Base loss = revenue x labour intensity x CIE productivity loss (%), which already integrates temperature and humidity. Each simulated year multiplies the base by a random severity with mean 1.

**PT** · Calor. Perda base = receita x intensidade de trabalho x perda de produtividade (%) do CIE, que já integra temperatura e umidade. Cada ano simulado multiplica a base por uma severidade aleatória com média 1.

</details>

- [ ] revisada

### Sequía y agua

`met.drought-and-water` · Guía de usuario y ayuda › Metodología › Sequía y agua · 81 palabras

Sequía y agua. El SPEI de CIE define el nivel de sequía del clima elegido; cada año simulado se sortea alrededor de ese nivel. La pérdida empieza en sequía moderada (SPEI -1) y crece hasta la sequía muy extrema (SPEI -2.5). El índice de estrés hídrico (WSI, demanda sobre oferta) amplifica o reduce la pérdida según qué tan escaso es el agua en el sitio; CIE y Aqueduct consideran estrés alto sobre 0.4. La base son los ingresos dependientes de agua.

<details><summary>EN / PT</summary>

**EN** · Drought and water. The CIE SPEI defines the drought level of the chosen climate; each simulated year is drawn around that level. The loss starts at moderate drought (SPEI -1) and grows up to very extreme drought (SPEI -2.5). The water stress index (WSI, demand over supply) amplifies or reduces the loss depending on how scarce water is at the site; CIE and Aqueduct consider stress high above 0.4. The base is the water-dependent revenue.

**PT** · Seca e água. O SPEI do CIE define o nível de seca do clima escolhido; cada ano simulado é sorteado em torno desse nível. A perda começa na seca moderada (SPEI -1) e cresce até a seca muito extrema (SPEI -2.5). O índice de estresse hídrico (WSI, demanda sobre oferta) amplifica ou reduz a perda conforme a escassez de água no local; CIE e Aqueduct consideram estresse alto acima de 0.4. A base é a receita dependente de água.

</details>

- [ ] revisada

### Dependencia entre canales

`met.dependence-between-channels` · Guía de usuario y ayuda › Metodología › Dependencia entre canales · 35 palabras

Dependencia entre canales. Calor y sequía comparten un factor común (años tipo El Niño: calientes y secos) y los activos cercanos se mueven juntos. Esto hace que estos canales sí pesen en los años extremos.

<details><summary>EN / PT</summary>

**EN** · Dependence between channels. Heat and drought share a common factor (El Niño-type years: hot and dry) and nearby assets move together. This makes these channels matter in extreme years.

**PT** · Dependência entre canais. Calor e seca compartilham um fator comum (anos tipo El Niño: quentes e secos) e os ativos próximos se movem juntos. Isso faz com que esses canais pesem nos anos extremos.

</details>

- [ ] revisada

### Sin doble conteo

`met.no-double-counting` · Guía de usuario y ayuda › Metodología › Sin doble conteo · 72 palabras

Sin doble conteo. Cada variable CIE alimenta como máximo un canal y cada canal tiene un solo mecanismo de pérdida. Las variables de lluvia extrema de CIE (rx5day, rx1day) vienen como cambio relativo en %, no en mm, y se solapan con la inundación, por eso no suman pérdida. Las demás variables de calor y de déficit de agua son insumos de los canales ya incluidos y se muestran solo como contexto.

<details><summary>EN / PT</summary>

**EN** · No double counting. Each CIE variable feeds at most one channel and each channel has a single loss mechanism. The CIE extreme rainfall variables (rx5day, rx1day) come as relative change in %, not in mm, and overlap with flooding, so they do not add loss. The other heat and water-deficit variables are inputs to the channels already included and are shown only as context.

**PT** · Sem dupla contagem. Cada variável CIE alimenta no máximo um canal e cada canal tem um único mecanismo de perda. As variáveis de chuva extrema do CIE (rx5day, rx1day) vêm como mudança relativa em %, não em mm, e se sobrepõem à inundação, por isso não somam perda. As demais variáveis de calor e de déficit de água são insumos dos canais já incluídos e são mostradas apenas como contexto.

</details>

- [ ] revisada

### Métricas

`met.metrics` · Guía de usuario y ayuda › Metodología › Métricas · 54 palabras

Métricas. Climate VaR: promedio del valor presente de las pérdidas en el horizonte. Para un solo año: pérdida esperada, VaR anual (pérdida superada 1 de cada N años) y pérdida en años malos (promedio de los años iguales o peores que el VaR anual). Los aportes por activo y canal suman exactamente el total.

<details><summary>EN / PT</summary>

**EN** · Metrics. Climate VaR: average of the present value of the losses over the horizon. For a single year: expected loss, annual VaR (loss exceeded 1 in every N years) and loss in bad years (average of the years equal to or worse than the annual VaR). The contributions by asset and channel add up exactly to the total.

**PT** · Métricas. Climate VaR: média do valor presente das perdas no horizonte. Para um único ano: perda esperada, VaR anual (perda superada 1 a cada N anos) e perda em anos ruins (média dos anos iguais ou piores que o VaR anual). As contribuições por ativo e canal somam exatamente o total.

</details>

- [ ] revisada

### Límites

`met.limits` · Guía de usuario y ayuda › Metodología › Límites · 131 palabras

Límites. Es un Climate VaR proxy: no incluye riesgo de transición ni efectos en el valor por cambios de demanda o precios, y supone años independientes (sin persistencia entre años secos o cálidos). Los umbrales, curvas, coeficientes y variabilidades son valores ilustrativos que hay que calibrar. Las tres variables de pérdida de CIE vienen como valores absolutos (no como cambio), según el catálogo de la API. La variabilidad anual del calor y del SPEI, los coeficientes de pérdida y las correlaciones son supuestos. No incluye inundación costera ni marejada (CIE no los cubre), incendios, viento, deslizamientos ni efectos en cadena. Úsalo para priorizar y comparar, no como cifra regulatoria sin validación. Con historial corto o con pocas pérdidas registradas, la calibración casi no mueve el modelo, y eso es lo correcto.

<details><summary>EN / PT</summary>

**EN** · Limits. It is a proxy Climate VaR: it does not include transition risk or effects on value from changes in demand or prices, and it assumes independent years (no persistence between dry or hot years). The thresholds, curves, coefficients and variabilities are illustrative values that need to be calibrated. The three CIE loss variables come as absolute values (not as change), according to the API catalogue. The annual variability of heat and SPEI, the loss coefficients and the correlations are assumptions. It does not include coastal flooding or storm surge (CIE does not cover them), wildfires, wind, landslides or cascading effects. Use it to prioritise and compare, not as a regulatory figure without validation. With a short history or few recorded losses, calibration barely moves the model, and that is correct.

**PT** · Limites. É um Climate VaR proxy: não inclui risco de transição nem efeitos no valor por mudanças de demanda ou preços, e supõe anos independentes (sem persistência entre anos secos ou quentes). Os limiares, curvas, coeficientes e variabilidades são valores ilustrativos que precisam ser calibrados. As três variáveis de perda do CIE vêm como valores absolutos (não como mudança), segundo o catálogo da API. A variabilidade anual do calor e do SPEI, os coeficientes de perda e as correlações são premissas. Não inclui inundação costeira nem maré de tempestade (o CIE não os cobre), incêndios, vento, deslizamentos nem efeitos em cadeia. Use-o para priorizar e comparar, não como número regulatório sem validação. Com histórico curto ou com poucas perdas registradas, a calibração quase não move o modelo, e isso é o correto.

</details>

- [ ] revisada

### Estados climáticos y RCP de inundación

`guia.estados` · Guía de usuario y ayuda › Estados climáticos y RCP de inundación · 89 palabras

Estados climáticos y RCP de inundación. Nivel de calentamiento que reporta la API para cada estado: nivel de calentamiento / escenario + año. Esta columna solo se usa en el modo de archivo GIRI según el clima (y como respaldo si la API no reporta calentamiento). Los valores por defecto son una aproximación (hasta 2.0 °C o escenarios 1.5/2 °C: RCP 2.6; el resto: RCP 8.5). En el modo de mezcla, el peso de cada archivo sale del calentamiento del estado. Cambie el RCP de inundación con el selector.

Relacionadas: `met.climates`, `met.flood-over-time`

<details><summary>EN / PT</summary>

**EN** · Climate states and flood RCP. Warming level reported by the API for each state: warming level / scenario + year. This column is only used in the GIRI file by climate mode (and as a fallback if the API does not report warming). The default values are an approximation (up to 2.0 °C or 1.5/2 °C scenarios: RCP 2.6; the rest: RCP 8.5). In the mix mode, the weight of each file comes from the warming of the state. Change the flood RCP with the selector.

**PT** · Estados climáticos e RCP de inundação. Nível de aquecimento informado pela API para cada estado: nível de aquecimento / cenário + ano. Esta coluna só é usada no modo de arquivo GIRI por clima (e como reserva se a API não informar o aquecimento). Os valores padrão são uma aproximação (até 2.0 °C ou cenários de 1.5/2 °C: RCP 2.6; o resto: RCP 8.5). No modo de mistura, o peso de cada arquivo vem do aquecimento do estado. Mude o RCP de inundação com o seletor.

</details>

- [ ] revisada

## Parámetros del Climate VaR

### Compara niveles de calentamiento (°C)

`param.wls` · Pestaña Climate VaR › 3. Escenarios y horizonte · 41 palabras

«Compara niveles de calentamiento (°C)» es un parámetro del Climate VaR, en Climate VaR › 3. Escenarios y horizonte. Opciones: +1.5 °C, +2.0 °C, +2.5 °C, +3.0 °C. Valor por defecto: +1.5 °C, +3.0 °C. Se explica en: Metodología › Climas.

Relacionadas: `met.climates`

<details><summary>EN / PT</summary>

**EN** · "Compare warming levels (°C)" is a Climate VaR parameter, in Climate VaR › 3. Scenarios and horizon. Options: +1.5 °C, +2.0 °C, +2.5 °C, +3.0 °C. Default value: +1.5 °C, +3.0 °C. Explained in: Methodology › Climates.

**PT** · "Compare níveis de aquecimento (°C)" é um parâmetro do Climate VaR, em Climate VaR › 3. Cenários e horizonte. Opções: +1.5 °C, +2.0 °C, +2.5 °C, +3.0 °C. Valor padrão: +1.5 °C, +3.0 °C. Explicado em: Metodologia › Climas.

</details>

- [ ] revisada

### Escenarios para el Climate VaR (NGFS)

`param.scenarios` · Pestaña Climate VaR › 3. Escenarios y horizonte · 71 palabras

«Escenarios para el Climate VaR (NGFS)» es un parámetro del Climate VaR, en Climate VaR › 3. Escenarios y horizonte. Opciones: NGFS políticas actuales; NGFS políticas actuales, alta respuesta; NGFS cero neto 2050; NGFS bajo 2 °C; NGFS NDC; NGFS transición retrasada; NGFS mundo fragmentado; NGFS baja demanda; CAT políticas actuales. Valor por defecto: NGFS políticas actuales; NGFS cero neto 2050. Se explica en: Metodología › Climate VaR; Metodología › Climas.

Relacionadas: `met.climate-var`, `met.climates`

<details><summary>EN / PT</summary>

**EN** · "Scenarios for the Climate VaR (NGFS)" is a Climate VaR parameter, in Climate VaR › 3. Scenarios and horizon. Options: NGFS current policies; NGFS current policies, high impact; NGFS net zero 2050; NGFS below 2 °C; NGFS NDCs; NGFS delayed transition; NGFS fragmented world; NGFS low demand; CAT current policies. Default value: NGFS current policies; NGFS net zero 2050. Explained in: Methodology › Climate VaR; Methodology › Climates.

**PT** · "Cenários para o Climate VaR (NGFS)" é um parâmetro do Climate VaR, em Climate VaR › 3. Cenários e horizonte. Opções: NGFS políticas atuais; NGFS políticas atuais, alto impacto; NGFS emissões líquidas zero 2050; NGFS abaixo de 2 °C; NGFS NDCs; NGFS transição atrasada; NGFS mundo fragmentado; NGFS baixa demanda; CAT políticas atuais. Valor padrão: NGFS políticas atuais; NGFS emissões líquidas zero 2050. Explicado em: Metodologia › Climate VaR; Metodologia › Climas.

</details>

- [ ] revisada

### Años de referencia de cada escenario

`param.years` · Pestaña Climate VaR › 3. Escenarios y horizonte · 37 palabras

«Años de referencia de cada escenario» es un parámetro del Climate VaR, en Climate VaR › 3. Escenarios y horizonte. Opciones: 2030, 2050, 2080, 2100. Valor por defecto: 2030, 2050. Se explica en: Metodología › Climate VaR.

Relacionadas: `met.climate-var`

<details><summary>EN / PT</summary>

**EN** · "Reference years of each scenario" is a Climate VaR parameter, in Climate VaR › 3. Scenarios and horizon. Options: 2030, 2050, 2080, 2100. Default value: 2030, 2050. Explained in: Methodology › Climate VaR.

**PT** · "Anos de referência de cada cenário" é um parâmetro do Climate VaR, em Climate VaR › 3. Cenários e horizonte. Opções: 2030, 2050, 2080, 2100. Valor padrão: 2030, 2050. Explicado em: Metodologia › Climate VaR.

</details>

- [ ] revisada

### Horizonte (año final)

`param.horizon_year` · Pestaña Climate VaR › 3. Escenarios y horizonte · 37 palabras

«Horizonte (año final)» es un parámetro del Climate VaR, en Climate VaR › 3. Escenarios y horizonte. Valor por defecto: 2050. Rango permitido: de 2027 a 2100. Se explica en: Metodología › Climate VaR; Metodología › Métricas.

Relacionadas: `met.climate-var`, `met.metrics`

<details><summary>EN / PT</summary>

**EN** · "Horizon (final year)" is a Climate VaR parameter, in Climate VaR › 3. Scenarios and horizon. Default value: 2050. Allowed range: 2027 to 2100. Explained in: Methodology › Climate VaR; Methodology › Metrics.

**PT** · "Horizonte (ano final)" é um parâmetro do Climate VaR, em Climate VaR › 3. Cenários e horizonte. Valor padrão: 2050. Faixa permitida: de 2027 a 2100. Explicado em: Metodologia › Climate VaR; Metodologia › Métricas.

</details>

- [ ] revisada

### Descuento real (%)

`param.discount_pct` · Pestaña Climate VaR › 3. Escenarios y horizonte · 40 palabras

«Descuento real (%)» es un parámetro del Climate VaR, en Climate VaR › 3. Escenarios y horizonte. Valor por defecto: 5. Rango permitido: de 0 a 20. Se explica en: Metodología › Climate VaR; Metodología › Lectura de corto plazo.

Relacionadas: `met.climate-var`, `met.short-term-reading`

<details><summary>EN / PT</summary>

**EN** · "Real discount rate (%)" is a Climate VaR parameter, in Climate VaR › 3. Scenarios and horizon. Default value: 5. Allowed range: 0 to 20. Explained in: Methodology › Climate VaR; Methodology › Short-term reading.

**PT** · "Desconto real (%)" é um parâmetro do Climate VaR, em Climate VaR › 3. Cenários e horizonte. Valor padrão: 5. Faixa permitida: de 0 a 20. Explicado em: Metodologia › Climate VaR; Metodologia › Leitura de curto prazo.

</details>

- [ ] revisada

### Clima que representa el pasado (línea base)

`param.base_state` · Pestaña Climate VaR › 3. Escenarios y horizonte · 38 palabras

«Clima que representa el pasado (línea base)» es un parámetro del Climate VaR, en Climate VaR › 3. Escenarios y horizonte. Se explica en: Metodología › Climate VaR; Metodología › Modelo mixto; Metodología › Detalle de la calibración.

Relacionadas: `met.climate-var`, `met.mixed-model`, `met.calibration-detail`

<details><summary>EN / PT</summary>

**EN** · "Climate that represents the past (baseline)" is a Climate VaR parameter, in Climate VaR › 3. Scenarios and horizon. Explained in: Methodology › Climate VaR; Methodology › Mixed model; Methodology › Calibration detail.

**PT** · "Clima que representa o passado (linha de base)" é um parâmetro do Climate VaR, em Climate VaR › 3. Cenários e horizonte. Explicado em: Metodologia › Climate VaR; Metodologia › Modelo misto; Metodologia › Detalhe da calibração.

</details>

- [ ] revisada

### Mirar los peores años (nivel de confianza)

`param.alpha` · Pestaña Climate VaR › 4. Calcular · 53 palabras

«Mirar los peores años (nivel de confianza)» es un parámetro del Climate VaR, en Climate VaR › 4. Calcular. Opciones: 1 de cada 10 (90%); 1 de cada 20 (95%); 1 de cada 100 (99%). Valor por defecto: 1 de cada 20 (95%). Se explica en: Metodología › Climate VaR; Metodología › Métricas.

Relacionadas: `met.climate-var`, `met.metrics`

<details><summary>EN / PT</summary>

**EN** · "Look at the worst years (confidence level)" is a Climate VaR parameter, in Climate VaR › 4. Calculate. Options: 1 in 10 (90%); 1 in 20 (95%); 1 in 100 (99%). Default value: 1 in 20 (95%). Explained in: Methodology › Climate VaR; Methodology › Metrics.

**PT** · "Olhar os piores anos (nível de confiança)" é um parâmetro do Climate VaR, em Climate VaR › 4. Calcular. Opções: 1 em cada 10 (90%); 1 em cada 20 (95%); 1 em cada 100 (99%). Valor padrão: 1 em cada 20 (95%). Explicado em: Metodologia › Climate VaR; Metodologia › Métricas.

</details>

- [ ] revisada

### Calibrar con el historial

`param.apply_history` · Pestaña Climate VaR › 2. Historial de pérdidas (opcional) · 49 palabras

«Calibrar con el historial» es un parámetro del Climate VaR, en Climate VaR › 2. Historial de pérdidas (opcional). Solo aparece cuando se cargó un historial de pérdidas en la pestaña Portafolio. Valor por defecto: activado. Se explica en: Metodología › Modelo mixto; Metodología › Detalle de la calibración.

Relacionadas: `met.mixed-model`, `met.calibration-detail`

<details><summary>EN / PT</summary>

**EN** · "Calibrate with the history" is a Climate VaR parameter, in Climate VaR › 2. Loss history (optional). It only appears when a loss history has been loaded in the Portfolio tab. Default value: enabled. Explained in: Methodology › Mixed model; Methodology › Calibration detail.

**PT** · "Calibrar com o histórico" é um parâmetro do Climate VaR, em Climate VaR › 2. Histórico de perdas (opcional). Só aparece quando um histórico de perdas foi carregado na aba Portfólio. Valor padrão: ativado. Explicado em: Metodologia › Modelo misto; Metodologia › Detalhe da calibração.

</details>

- [ ] revisada

### Dejar fuera del total los canales sin historial (se muestran aparte como exposición)

`param.exclude_without_history` · Pestaña Climate VaR › 2. Historial de pérdidas (opcional) · 53 palabras

«Dejar fuera del total los canales sin historial (se muestran aparte como exposición)» es un parámetro del Climate VaR, en Climate VaR › 2. Historial de pérdidas (opcional). Solo aparece cuando se cargó un historial de pérdidas en la pestaña Portafolio. Valor por defecto: activado. Se explica en: Metodología › Calidad del historial.

Relacionadas: `met.history-quality`

<details><summary>EN / PT</summary>

**EN** · "Leave channels without history out of the total (shown apart as exposure)" is a Climate VaR parameter, in Climate VaR › 2. Loss history (optional). It only appears when a loss history has been loaded in the Portfolio tab. Default value: enabled. Explained in: Methodology › History quality.

**PT** · "Deixar fora do total os canais sem histórico (mostrados à parte como exposição)" é um parâmetro do Climate VaR, em Climate VaR › 2. Histórico de perdas (opcional). Só aparece quando um histórico de perdas foi carregado na aba Portfólio. Valor padrão: ativado. Explicado em: Metodologia › Qualidade do histórico.

</details>

- [ ] revisada

### Precios del historial

`param.history_prices` · Pestaña Climate VaR › 2. Historial de pérdidas (opcional) · 72 palabras

«Precios del historial» es un parámetro del Climate VaR, en Climate VaR › 2. Historial de pérdidas (opcional). Solo aparece cuando se cargó un historial de pérdidas en la pestaña Portafolio. Opciones: Pesos corrientes de cada año (se llevan a pesos de hoy); Ya está en pesos constantes de hoy. Valor por defecto: Pesos corrientes de cada año (se llevan a pesos de hoy). Se explica en: Metodología › Calidad del historial.

Relacionadas: `met.history-quality`

<details><summary>EN / PT</summary>

**EN** · "Prices of the history" is a Climate VaR parameter, in Climate VaR › 2. Loss history (optional). It only appears when a loss history has been loaded in the Portfolio tab. Options: Current prices of each year (brought to today’s prices); Already in today’s constant prices. Default value: Current prices of each year (brought to today’s prices). Explained in: Methodology › History quality.

**PT** · "Preços do histórico" é um parâmetro do Climate VaR, em Climate VaR › 2. Histórico de perdas (opcional). Só aparece quando um histórico de perdas foi carregado na aba Portfólio. Opções: Preços correntes de cada ano (levados a preços de hoje); Já está em preços constantes de hoje. Valor padrão: Preços correntes de cada ano (levados a preços de hoje). Explicado em: Metodologia › Qualidade do histórico.

</details>

- [ ] revisada

### Inflación anual promedio (%)

`param.inflation_pct` · Pestaña Climate VaR › 2. Historial de pérdidas (opcional) · 50 palabras

«Inflación anual promedio (%)» es un parámetro del Climate VaR, en Climate VaR › 2. Historial de pérdidas (opcional). Solo aparece cuando se cargó un historial de pérdidas en la pestaña Portafolio. Valor por defecto: 5. Rango permitido: de 0 a 30. Se explica en: Metodología › Calidad del historial.

Relacionadas: `met.history-quality`

<details><summary>EN / PT</summary>

**EN** · "Average annual inflation (%)" is a Climate VaR parameter, in Climate VaR › 2. Loss history (optional). It only appears when a loss history has been loaded in the Portfolio tab. Default value: 5. Allowed range: 0 to 30. Explained in: Methodology › History quality.

**PT** · "Inflação anual média (%)" é um parâmetro do Climate VaR, em Climate VaR › 2. Histórico de perdas (opcional). Só aparece quando um histórico de perdas foi carregado na aba Portfólio. Valor padrão: 5. Faixa permitida: de 0 a 30. Explicado em: Metodologia › Qualidade do histórico.

</details>

- [ ] revisada

### Inundación

`param.modes-inundacion` · Pestaña Climate VaR › 2. Historial de pérdidas (opcional) · 48 palabras

«Inundación» es un parámetro del Climate VaR, en Climate VaR › 2. Historial de pérdidas (opcional). Solo aparece cuando se cargó un historial de pérdidas en la pestaña Portafolio. Opciones: Base histórica (recomendado); Curvas calibradas. Valor por defecto: Base histórica (recomendado). Se explica en: Metodología › Modelo mixto.

Relacionadas: `met.mixed-model`

<details><summary>EN / PT</summary>

**EN** · "Flood" is a Climate VaR parameter, in Climate VaR › 2. Loss history (optional). It only appears when a loss history has been loaded in the Portfolio tab. Options: Historical base (recommended); Calibrated curves. Default value: Historical base (recommended). Explained in: Methodology › Mixed model.

**PT** · "Inundação" é um parâmetro do Climate VaR, em Climate VaR › 2. Histórico de perdas (opcional). Só aparece quando um histórico de perdas foi carregado na aba Portfólio. Opções: Base histórica (recomendado); Curvas calibradas. Valor padrão: Base histórica (recomendado). Explicado em: Metodologia › Modelo misto.

</details>

- [ ] revisada

### Calor

`param.modes-calor` · Pestaña Climate VaR › 2. Historial de pérdidas (opcional) · 48 palabras

«Calor» es un parámetro del Climate VaR, en Climate VaR › 2. Historial de pérdidas (opcional). Solo aparece cuando se cargó un historial de pérdidas en la pestaña Portafolio. Opciones: Base histórica (recomendado); Curvas calibradas. Valor por defecto: Base histórica (recomendado). Se explica en: Metodología › Modelo mixto.

Relacionadas: `met.mixed-model`

<details><summary>EN / PT</summary>

**EN** · "Heat" is a Climate VaR parameter, in Climate VaR › 2. Loss history (optional). It only appears when a loss history has been loaded in the Portfolio tab. Options: Historical base (recommended); Calibrated curves. Default value: Historical base (recommended). Explained in: Methodology › Mixed model.

**PT** · "Calor" é um parâmetro do Climate VaR, em Climate VaR › 2. Histórico de perdas (opcional). Só aparece quando um histórico de perdas foi carregado na aba Portfólio. Opções: Base histórica (recomendado); Curvas calibradas. Valor padrão: Base histórica (recomendado). Explicado em: Metodologia › Modelo misto.

</details>

- [ ] revisada

### Sequía y agua

`param.modes-sequia` · Pestaña Climate VaR › 2. Historial de pérdidas (opcional) · 50 palabras

«Sequía y agua» es un parámetro del Climate VaR, en Climate VaR › 2. Historial de pérdidas (opcional). Solo aparece cuando se cargó un historial de pérdidas en la pestaña Portafolio. Opciones: Base histórica (recomendado); Curvas calibradas. Valor por defecto: Base histórica (recomendado). Se explica en: Metodología › Modelo mixto.

Relacionadas: `met.mixed-model`

<details><summary>EN / PT</summary>

**EN** · "Drought and water" is a Climate VaR parameter, in Climate VaR › 2. Loss history (optional). It only appears when a loss history has been loaded in the Portfolio tab. Options: Historical base (recommended); Calibrated curves. Default value: Historical base (recommended). Explained in: Methodology › Mixed model.

**PT** · "Seca e água" é um parâmetro do Climate VaR, em Climate VaR › 2. Histórico de perdas (opcional). Só aparece quando um histórico de perdas foi carregado na aba Portfólio. Opções: Base histórica (recomendado); Curvas calibradas. Valor padrão: Base histórica (recomendado). Explicado em: Metodologia › Modelo misto.

</details>

- [ ] revisada

### Ponderación espacial CIE

`param.agg` · Pestaña Climate VaR › Avanzado (valores recomendados) › Datos · 50 palabras

«Ponderación espacial CIE» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Datos. Opciones: PIB (gdp); Población (pop); Área (area). Valor por defecto: PIB (gdp). Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Climas.

Relacionadas: `met.climates`

<details><summary>EN / PT</summary>

**EN** · "CIE spatial weighting" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Data. Options: GDP (gdp); Population (pop); Area (area). Default value: GDP (gdp). Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Climates.

**PT** · "Ponderação espacial CIE" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Dados. Opções: PIB (gdp); População (pop); Área (area). Valor padrão: PIB (gdp). Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Climas.

</details>

- [ ] revisada

### Descargar solo las 4 variables que alimentan la pérdida (más rápido)

`param.only_needed_vars` · Pestaña Climate VaR › Avanzado (valores recomendados) › Datos · 52 palabras

«Descargar solo las 4 variables que alimentan la pérdida (más rápido)» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Datos. Valor por defecto: desactivado. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Sin doble conteo.

Relacionadas: `met.no-double-counting`

<details><summary>EN / PT</summary>

**EN** · "Download only the 4 variables that feed the loss (faster)" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Data. Default value: disabled. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › No double counting.

**PT** · "Baixar só as 4 variáveis que alimentam a perda (mais rápido)" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Dados. Valor padrão: desativado. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Sem dupla contagem.

</details>

- [ ] revisada

### Correlación espacial de inundaciones

`param.rho` · Pestaña Climate VaR › Avanzado (valores recomendados) › Inundación · 54 palabras

«Correlación espacial de inundaciones» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Inundación. Valor por defecto: 0,5. Rango permitido: de 0 a 1. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Inundación; Metodología › Dependencia entre canales.

Relacionadas: `met.flood`, `met.dependence-between-channels`

<details><summary>EN / PT</summary>

**EN** · "Spatial correlation of floods" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Flood. Default value: 0.5. Allowed range: 0 to 1. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Flood; Methodology › Dependence between channels.

**PT** · "Correlação espacial de inundações" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Inundação. Valor padrão: 0,5. Faixa permitida: de 0 a 1. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Inundação; Metodologia › Dependência entre canais.

</details>

- [ ] revisada

### Inundación en el tiempo

`param.inund_modo` · Pestaña Climate VaR › Avanzado (valores recomendados) › Inundación · 86 palabras

«Inundación en el tiempo» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Inundación. Opciones: Mezcla de GIRI rcp26 y rcp85 según el calentamiento (recomendado); Archivo de referencia y caudal de ríos de CIE mueve la frecuencia; Archivo GIRI según el clima (rcp26 o rcp85). Valor por defecto: Mezcla de GIRI rcp26 y rcp85 según el calentamiento (recomendado). Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Inundación en el tiempo.

Relacionadas: `met.flood-over-time`

<details><summary>EN / PT</summary>

**EN** · "Flood over time" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Flood. Options: Mix of GIRI rcp26 and rcp85 by warming (recommended); Reference file, and CIE river discharge moves the frequency; GIRI file by climate (rcp26 or rcp85). Default value: Mix of GIRI rcp26 and rcp85 by warming (recommended). Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Flood over time.

**PT** · "Inundação no tempo" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Inundação. Opções: Mistura de GIRI rcp26 e rcp85 segundo o aquecimento (recomendado); Arquivo de referência, e a vazão dos rios do CIE move a frequência; Arquivo GIRI segundo o clima (rcp26 ou rcp85). Valor padrão: Mistura de GIRI rcp26 e rcp85 segundo o aquecimento (recomendado). Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Inundação no tempo.

</details>

- [ ] revisada

### Calentamiento de rcp26 (°C)

`param.wl_rcp26` · Pestaña Climate VaR › Avanzado (valores recomendados) › Inundación · 55 palabras

«Calentamiento de rcp26 (°C)» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Inundación. Valor por defecto: 2. Rango permitido: de 1 a 4. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Inundación en el tiempo; Metodología › Climas.

Relacionadas: `met.flood-over-time`, `met.climates`

<details><summary>EN / PT</summary>

**EN** · "Warming of rcp26 (°C)" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Flood. Default value: 2. Allowed range: 1 to 4. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Flood over time; Methodology › Climates.

**PT** · "Aquecimento de rcp26 (°C)" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Inundação. Valor padrão: 2. Faixa permitida: de 1 a 4. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Inundação no tempo; Metodologia › Climas.

</details>

- [ ] revisada

### Calentamiento de rcp85 (°C)

`param.wl_rcp85` · Pestaña Climate VaR › Avanzado (valores recomendados) › Inundación · 55 palabras

«Calentamiento de rcp85 (°C)» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Inundación. Valor por defecto: 3. Rango permitido: de 1,5 a 5. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Inundación en el tiempo; Metodología › Climas.

Relacionadas: `met.flood-over-time`, `met.climates`

<details><summary>EN / PT</summary>

**EN** · "Warming of rcp85 (°C)" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Flood. Default value: 3. Allowed range: 1.5 to 5. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Flood over time; Methodology › Climates.

**PT** · "Aquecimento de rcp85 (°C)" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Inundação. Valor padrão: 3. Faixa permitida: de 1,5 a 5. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Inundação no tempo; Metodologia › Climas.

</details>

- [ ] revisada

### Archivo GIRI de referencia (modo caudal)

`param.rcp_ref` · Pestaña Climate VaR › Avanzado (valores recomendados) › Inundación · 51 palabras

«Archivo GIRI de referencia (modo caudal)» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Inundación. Opciones: rcp26; rcp85. Valor por defecto: rcp26. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Inundación en el tiempo.

Relacionadas: `met.flood-over-time`

<details><summary>EN / PT</summary>

**EN** · "Reference GIRI file (discharge mode)" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Flood. Options: rcp26; rcp85. Default value: rcp26. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Flood over time.

**PT** · "Arquivo GIRI de referência (modo vazão)" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Inundação. Opções: rcp26; rcp85. Valor padrão: rcp26. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Inundação no tempo.

</details>

- [ ] revisada

### Variabilidad de los caudales máximos (modo caudal)

`param.cv_caudal` · Pestaña Climate VaR › Avanzado (valores recomendados) › Inundación · 55 palabras

«Variabilidad de los caudales máximos (modo caudal)» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Inundación. Valor por defecto: 0,5. Rango permitido: de 0,2 a 1,2. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Inundación en el tiempo.

Relacionadas: `met.flood-over-time`

<details><summary>EN / PT</summary>

**EN** · "Variability of peak discharges (discharge mode)" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Flood. Default value: 0.5. Allowed range: 0.2 to 1.2. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Flood over time.

**PT** · "Variabilidade das vazões máximas (modo vazão)" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Inundação. Valor padrão: 0,5. Faixa permitida: de 0,2 a 1,2. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Inundação no tempo.

</details>

- [ ] revisada

### Periodo de retorno bajo el cual no hay daño

`param.rp_cero` · Pestaña Climate VaR › Avanzado (valores recomendados) › Inundación · 54 palabras

«Periodo de retorno bajo el cual no hay daño» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Inundación. Valor por defecto: 5. Rango permitido: de 2 a 25. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Inundación.

Relacionadas: `met.flood`

<details><summary>EN / PT</summary>

**EN** · "Return period below which there is no damage" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Flood. Default value: 5. Allowed range: 2 to 25. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Flood.

**PT** · "Período de retorno abaixo do qual não há dano" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Inundação. Valor padrão: 5. Faixa permitida: de 2 a 25. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Inundação.

</details>

- [ ] revisada

### Unidad de profundidad GIRI

`param.unidad` · Pestaña Climate VaR › Avanzado (valores recomendados) › Inundación · 50 palabras

«Unidad de profundidad GIRI» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Inundación. Opciones: Detectar automáticamente; metros; milímetros; centímetros. Valor por defecto: Detectar automáticamente. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Inundación.

Relacionadas: `met.flood`

<details><summary>EN / PT</summary>

**EN** · "GIRI depth unit" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Flood. Options: Detect automatically; meters; millimeters; centimeters. Default value: Detect automatically. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Flood.

**PT** · "Unidade de profundidade GIRI" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Inundação. Opções: Detectar automaticamente; metros; milímetros; centímetros. Valor padrão: Detectar automaticamente. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Inundação.

</details>

- [ ] revisada

### Radio de búsqueda (m)

`param.radio_m` · Pestaña Climate VaR › Avanzado (valores recomendados) › Inundación · 49 palabras

«Radio de búsqueda (m)» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Inundación. Valor por defecto: 250. Rango permitido: de 0 a 5.000. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Inundación.

Relacionadas: `met.flood`

<details><summary>EN / PT</summary>

**EN** · "Search radius (m)" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Flood. Default value: 250. Allowed range: 0 to 5,000. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Flood.

**PT** · "Raio de busca (m)" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Inundação. Valor padrão: 250. Faixa permitida: de 0 a 5.000. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Inundação.

</details>

- [ ] revisada

### Variabilidad anual de la productividad (CV)

`param.cv_calor` · Pestaña Climate VaR › Avanzado (valores recomendados) › Calor · 54 palabras

«Variabilidad anual de la productividad (CV)» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Calor. Valor por defecto: 0,3. Rango permitido: de 0 a 1,5. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Calor; Metodología › Límites.

Relacionadas: `met.heat`, `met.limits`

<details><summary>EN / PT</summary>

**EN** · "Annual variability of productivity (CV)" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Heat. Default value: 0.3. Allowed range: 0 to 1.5. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Heat; Methodology › Limits.

**PT** · "Variabilidade anual da produtividade (CV)" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Calor. Valor padrão: 0,3. Faixa permitida: de 0 a 1,5. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Calor; Metodologia › Limites.

</details>

- [ ] revisada

### Desviación anual del SPEI

`param.sd_spei` · Pestaña Climate VaR › Avanzado (valores recomendados) › Sequía y agua · 56 palabras

«Desviación anual del SPEI» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Sequía y agua. Valor por defecto: 1. Rango permitido: de 0,3 a 1,5. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Sequía y agua; Metodología › Límites.

Relacionadas: `met.drought-and-water`, `met.limits`

<details><summary>EN / PT</summary>

**EN** · "Annual deviation of SPEI" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Drought and water. Default value: 1. Allowed range: 0.3 to 1.5. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Drought and water; Methodology › Limits.

**PT** · "Desvio anual do SPEI" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Seca e água. Valor padrão: 1. Faixa permitida: de 0,3 a 1,5. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Seca e água; Metodologia › Limites.

</details>

- [ ] revisada

### SPEI donde empieza la pérdida (sequía moderada)

`param.spei_inicio` · Pestaña Climate VaR › Avanzado (valores recomendados) › Sequía y agua · 50 palabras

«SPEI donde empieza la pérdida (sequía moderada)» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Sequía y agua. Valor por defecto: -1. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Sequía y agua.

Relacionadas: `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · "SPEI where the loss starts (moderate drought)" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Drought and water. Default value: -1. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Drought and water.

**PT** · "SPEI onde começa a perda (seca moderada)" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Seca e água. Valor padrão: -1. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Seca e água.

</details>

- [ ] revisada

### SPEI de pérdida máxima (sequía muy extrema)

`param.spei_max` · Pestaña Climate VaR › Avanzado (valores recomendados) › Sequía y agua · 50 palabras

«SPEI de pérdida máxima (sequía muy extrema)» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Sequía y agua. Valor por defecto: -2,5. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Sequía y agua.

Relacionadas: `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · "SPEI of maximum loss (very extreme drought)" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Drought and water. Default value: -2.5. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Drought and water.

**PT** · "SPEI de perda máxima (seca muito extrema)" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Seca e água. Valor padrão: -2,5. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Seca e água.

</details>

- [ ] revisada

### Pérdida máxima (fracción de ingresos dependientes de agua)

`param.perdida_max_sequia` · Pestaña Climate VaR › Avanzado (valores recomendados) › Sequía y agua · 57 palabras

«Pérdida máxima (fracción de ingresos dependientes de agua)» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Sequía y agua. Valor por defecto: 0,15. Rango permitido: de 0 a 1. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Sequía y agua.

Relacionadas: `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · "Maximum loss (share of water-dependent revenue)" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Drought and water. Default value: 0.15. Allowed range: 0 to 1. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Drought and water.

**PT** · "Perda máxima (fração da receita dependente de água)" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Seca e água. Valor padrão: 0,15. Faixa permitida: de 0 a 1. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Seca e água.

</details>

- [ ] revisada

### WSI de estrés alto (referencia del multiplicador)

`param.wsi_ref` · Pestaña Climate VaR › Avanzado (valores recomendados) › Sequía y agua · 52 palabras

«WSI de estrés alto (referencia del multiplicador)» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Sequía y agua. Valor por defecto: 0,4. Mínimo: 0,05. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Sequía y agua.

Relacionadas: `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · "WSI of high stress (multiplier reference)" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Drought and water. Default value: 0.4. Minimum: 0.05. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Drought and water.

**PT** · "WSI de estresse alto (referência do multiplicador)" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Seca e água. Valor padrão: 0,4. Mínimo: 0,05. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Seca e água.

</details>

- [ ] revisada

### Multiplicador WSI mínimo

`param.wsi_min` · Pestaña Climate VaR › Avanzado (valores recomendados) › Sequía y agua · 48 palabras

«Multiplicador WSI mínimo» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Sequía y agua. Valor por defecto: 0,25. Mínimo: 0. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Sequía y agua.

Relacionadas: `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · "Minimum WSI multiplier" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Drought and water. Default value: 0.25. Minimum: 0. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Drought and water.

**PT** · "Multiplicador WSI mínimo" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Seca e água. Valor padrão: 0,25. Mínimo: 0. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Seca e água.

</details>

- [ ] revisada

### Multiplicador WSI máximo

`param.wsi_max` · Pestaña Climate VaR › Avanzado (valores recomendados) › Sequía y agua · 48 palabras

«Multiplicador WSI máximo» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Sequía y agua. Valor por defecto: 2. Mínimo: 0,5. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Sequía y agua.

Relacionadas: `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · "Maximum WSI multiplier" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Drought and water. Default value: 2. Minimum: 0.5. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Drought and water.

**PT** · "Multiplicador WSI máximo" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Seca e água. Valor padrão: 2. Mínimo: 0,5. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Seca e água.

</details>

- [ ] revisada

### Año base (hoy)

`param.anio_base` · Pestaña Climate VaR › Avanzado (valores recomendados) › Climate VaR · 50 palabras

«Año base (hoy)» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Climate VaR. Valor por defecto: 2026. Rango permitido: de 2000 a 2100. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Climate VaR.

Relacionadas: `met.climate-var`

<details><summary>EN / PT</summary>

**EN** · "Base year (today)" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Climate VaR. Default value: 2026. Allowed range: 2000 to 2100. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Climate VaR.

**PT** · "Ano base (hoje)" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Climate VaR. Valor padrão: 2026. Faixa permitida: de 2000 a 2100. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Climate VaR.

</details>

- [ ] revisada

### Años de historia que pesan 50% (k)

`param.k_credibilidad` · Pestaña Climate VaR › Avanzado (valores recomendados) › Calibración con historial · 53 palabras

«Años de historia que pesan 50% (k)» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Calibración con historial. Valor por defecto: 10. Mínimo: 1. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Detalle de la calibración.

Relacionadas: `met.calibration-detail`

<details><summary>EN / PT</summary>

**EN** · "Years of history that weigh 50% (k)" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Calibration with history. Default value: 10. Minimum: 1. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Calibration detail.

**PT** · "Anos de histórico que pesam 50% (k)" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Calibração com histórico. Valor padrão: 10. Mínimo: 1. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Detalhe da calibração.

</details>

- [ ] revisada

### Factor mínimo por canal

`param.factor_min` · Pestaña Climate VaR › Avanzado (valores recomendados) › Calibración con historial · 50 palabras

«Factor mínimo por canal» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Calibración con historial. Valor por defecto: 0,25. Mínimo: 0,01. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Detalle de la calibración.

Relacionadas: `met.calibration-detail`

<details><summary>EN / PT</summary>

**EN** · "Minimum factor per channel" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Calibration with history. Default value: 0.25. Minimum: 0.01. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Calibration detail.

**PT** · "Fator mínimo por canal" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Calibração com histórico. Valor padrão: 0,25. Mínimo: 0,01. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Detalhe da calibração.

</details>

- [ ] revisada

### Factor máximo por canal

`param.factor_max` · Pestaña Climate VaR › Avanzado (valores recomendados) › Calibración con historial · 50 palabras

«Factor máximo por canal» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Calibración con historial. Valor por defecto: 4. Mínimo: 1. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Detalle de la calibración.

Relacionadas: `met.calibration-detail`

<details><summary>EN / PT</summary>

**EN** · "Maximum factor per channel" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Calibration with history. Default value: 4. Minimum: 1. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Calibration detail.

**PT** · "Fator máximo por canal" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Calibração com histórico. Valor padrão: 4. Mínimo: 1. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Detalhe da calibração.

</details>

- [ ] revisada

### Correlación espacial de calor y sequía entre activos

`param.rho_clima` · Pestaña Climate VaR › Avanzado (valores recomendados) › Dependencia · 55 palabras

«Correlación espacial de calor y sequía entre activos» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Dependencia. Valor por defecto: 0,7. Rango permitido: de 0 a 1. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Dependencia entre canales.

Relacionadas: `met.dependence-between-channels`

<details><summary>EN / PT</summary>

**EN** · "Spatial correlation of heat and drought between assets" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Dependence. Default value: 0.7. Allowed range: 0 to 1. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Dependence between channels.

**PT** · "Correlação espacial de calor e seca entre ativos" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Dependência. Valor padrão: 0,7. Faixa permitida: de 0 a 1. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Dependência entre canais.

</details>

- [ ] revisada

### Correlación calor y sequía (años tipo El Niño)

`param.lambda_calor_sequia` · Pestaña Climate VaR › Avanzado (valores recomendados) › Dependencia · 55 palabras

«Correlación calor y sequía (años tipo El Niño)» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Dependencia. Valor por defecto: 0,5. Rango permitido: de 0 a 1. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Dependencia entre canales.

Relacionadas: `met.dependence-between-channels`

<details><summary>EN / PT</summary>

**EN** · "Heat and drought correlation (El Niño-type years)" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Dependence. Default value: 0.5. Allowed range: 0 to 1. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › Dependence between channels.

**PT** · "Correlação calor e seca (anos tipo El Niño)" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Dependência. Valor padrão: 0,5. Faixa permitida: de 0 a 1. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Dependência entre canais.

</details>

- [ ] revisada

### Número de simulaciones

`param.n_sim` · Pestaña Climate VaR › Avanzado (valores recomendados) › Dependencia · 49 palabras

«Número de simulaciones» es un parámetro del Climate VaR, en Climate VaR › Avanzado (valores recomendados) › Dependencia. Valor por defecto: 20.000. Rango permitido: de 1.000 a 50.000. Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos. Se explica en: Metodología › Idea general.

Relacionadas: `met.general-idea`

<details><summary>EN / PT</summary>

**EN** · "Number of simulations" is a Climate VaR parameter, in Climate VaR › Advanced (recommended values) › Dependence. Default value: 20,000. Allowed range: 1,000 to 50,000. Changing these parameters changes the results and is recorded in the assumptions sheet. Explained in: Methodology › General idea.

**PT** · "Número de simulações" é um parâmetro do Climate VaR, em Climate VaR › Avançado (valores recomendados) › Dependência. Valor padrão: 20.000. Faixa permitida: de 1.000 a 50.000. Alterar estes parâmetros muda os resultados e fica registrado na planilha de premissas. Explicado em: Metodologia › Ideia geral.

</details>

- [ ] revisada

## Variables climáticas

### Días de calor peligroso (IC > 40 °C)

`var.hi-danger` · Guía de usuario y ayuda › Qué variables entran en la pérdida · 57 palabras

Variable climática: Días de calor peligroso (IC > 40 °C) (HI-danger). Días por año en que el índice de calor supera 40 °C (umbral de “peligro” de la NOAA). Tipo: Aguda. Unidad: días/año. Valores más altos indican más riesgo. Papel en el Climate VaR: Solo contexto. Son los insumos de la productividad laboral. Sumarlos duplicaría el calor.

Relacionadas: `met.no-double-counting`

<details><summary>EN / PT</summary>

**EN** · Climate variable: Dangerous heat days (HI > 40°C) (HI-danger). Days per year when the heat index exceeds 40°C (NOAA "danger" threshold). Type: Acute. Unit: days/yr. Higher values mean more risk. Role in the Climate VaR: Context only. They are the inputs of labour productivity. Adding them would double count heat.

**PT** · Variável climática: Dias de calor perigoso (IC > 40 °C) (HI-danger). Dias por ano em que o índice de calor supera 40 °C (limiar de “perigo” da NOAA). Tipo: Aguda. Unidade: dias/ano. Valores mais altos indicam mais risco. Papel no Climate VaR: Somente contexto. São os insumos da produtividade do trabalho. Somá-los duplicaria o calor.

</details>

- [ ] revisada

### Temperatura máxima diaria anual

`var.txx` · Guía de usuario y ayuda › Qué variables entran en la pérdida · 42 palabras

Variable climática: Temperatura máxima diaria anual (TXx). Temperatura máxima diaria más alta del año. Tipo: Aguda. Unidad: °C. Valores más altos indican más riesgo. Papel en el Climate VaR: Solo contexto. Son los insumos de la productividad laboral. Sumarlos duplicaría el calor.

Relacionadas: `met.no-double-counting`

<details><summary>EN / PT</summary>

**EN** · Climate variable: Annual max. daily temperature (TXx). Highest daily maximum temperature of the year. Type: Acute. Unit: °C. Higher values mean more risk. Role in the Climate VaR: Context only. They are the inputs of labour productivity. Adding them would double count heat.

**PT** · Variável climática: Temperatura máxima diária anual (TXx). Maior temperatura máxima diária do ano. Tipo: Aguda. Unidade: °C. Valores mais altos indicam mais risco. Papel no Climate VaR: Somente contexto. São os insumos da produtividade do trabalho. Somá-los duplicaria o calor.

</details>

- [ ] revisada

### Precipitación máxima en 1 día

`var.rx1day` · Guía de usuario y ayuda › Qué variables entran en la pérdida · 55 palabras

Variable climática: Precipitación máxima en 1 día (rx1day). Precipitación diaria más alta del año. Tipo: Aguda. Unidad: %. Valores más altos indican más riesgo. Papel en el Climate VaR: Solo contexto. CIE los entrega como cambio relativo (%), no en mm, así que no sirven para un umbral absoluto. Además se solapan con la inundación.

Relacionadas: `met.no-double-counting`

<details><summary>EN / PT</summary>

**EN** · Climate variable: Max. 1-day precipitation (rx1day). Highest daily precipitation in a year. Type: Acute. Unit: %. Higher values mean more risk. Role in the Climate VaR: Context only. CIE delivers them as relative change (%), not in mm, so they cannot be used for an absolute threshold. They also overlap with flooding.

**PT** · Variável climática: Precipitação máxima em 1 dia (rx1day). Maior precipitação diária do ano. Tipo: Aguda. Unidade: %. Valores mais altos indicam mais risco. Papel no Climate VaR: Somente contexto. O CIE os entrega como mudança relativa (%), não em mm, então não servem para um limiar absoluto. Além disso, se sobrepõem à inundação.

</details>

- [ ] revisada

### Precipitación máxima en 5 días

`var.rx5day` · Guía de usuario y ayuda › Qué variables entran en la pérdida · 56 palabras

Variable climática: Precipitación máxima en 5 días (rx5day). Precipitación máxima acumulada en 5 días consecutivos. Tipo: Aguda. Unidad: %. Valores más altos indican más riesgo. Papel en el Climate VaR: Solo contexto. CIE los entrega como cambio relativo (%), no en mm, así que no sirven para un umbral absoluto. Además se solapan con la inundación.

Relacionadas: `met.no-double-counting`

<details><summary>EN / PT</summary>

**EN** · Climate variable: Max. 5-day precipitation (rx5day). Maximum precipitation accumulated over any 5 consecutive days. Type: Acute. Unit: %. Higher values mean more risk. Role in the Climate VaR: Context only. CIE delivers them as relative change (%), not in mm, so they cannot be used for an absolute threshold. They also overlap with flooding.

**PT** · Variável climática: Precipitação máxima em 5 dias (rx5day). Precipitação máxima acumulada em 5 dias consecutivos. Tipo: Aguda. Unidade: %. Valores mais altos indicam mais risco. Papel no Climate VaR: Somente contexto. O CIE os entrega como mudança relativa (%), não em mm, então não servem para um limiar absoluto. Além disso, se sobrepõem à inundação.

</details>

- [ ] revisada

### Días secos consecutivos

`var.consecutive-dry-days` · Guía de usuario y ayuda › Qué variables entran en la pérdida · 50 palabras

Variable climática: Días secos consecutivos (consecutive_dry_days). Racha más larga de días con precipitación inferior a 1 mm en el año. Tipo: Aguda. Unidad: días. Valores más altos indican más riesgo. Papel en el Climate VaR: Solo contexto. Miden el mismo déficit de agua que el SPEI. Sumarlos duplicaría la sequía.

Relacionadas: `met.no-double-counting`

<details><summary>EN / PT</summary>

**EN** · Climate variable: Consecutive dry days (consecutive_dry_days). Longest run of days with precipitation below 1 mm in the year. Type: Acute. Unit: days. Higher values mean more risk. Role in the Climate VaR: Context only. They measure the same water deficit as SPEI. Adding them would double count drought.

**PT** · Variável climática: Dias secos consecutivos (consecutive_dry_days). Maior sequência de dias com precipitação abaixo de 1 mm no ano. Tipo: Aguda. Unidade: dias. Valores mais altos indicam mais risco. Papel no Climate VaR: Somente contexto. Medem o mesmo déficit de água que o SPEI. Somá-los duplicaria a seca.

</details>

- [ ] revisada

### Días con clima de incendio extremo

`var.fwixd` · Guía de usuario y ayuda › Qué variables entran en la pérdida · 53 palabras

Variable climática: Días con clima de incendio extremo (fwixd). Días por año por encima del percentil 95 histórico del Índice Meteorológico de Incendios (FWI). Tipo: Aguda. Unidad: días/año. Valores más altos indican más riesgo. Papel en el Climate VaR: Solo contexto. Incendio: no hay función de daño estándar por tipología todavía. Módulo candidato.

Relacionadas: `met.no-double-counting`

<details><summary>EN / PT</summary>

**EN** · Climate variable: Extreme fire-weather days (fwixd). Days per year above the historical 95th percentile of the Fire Weather Index. Type: Acute. Unit: days/yr. Higher values mean more risk. Role in the Climate VaR: Context only. Wildfire: there is no standard damage function by typology yet. Candidate module.

**PT** · Variável climática: Dias com clima de incêndio extremo (fwixd). Dias por ano acima do percentil 95 histórico do Índice Meteorológico de Incêndios (FWI). Tipo: Aguda. Unidade: dias/ano. Valores mais altos indicam mais risco. Papel no Climate VaR: Somente contexto. Incêndio: ainda não há função de dano padrão por tipologia. Módulo candidato.

</details>

- [ ] revisada

### Temperatura media del aire

`var.tasadjust` · Guía de usuario y ayuda › Qué variables entran en la pérdida · 36 palabras

Variable climática: Temperatura media del aire (tasAdjust). Temperatura media anual a 2 m. Tipo: Crónica. Unidad: °C. Valores más altos indican más riesgo. Papel en el Climate VaR: Solo contexto. Promedios climáticos sin función de daño.

Relacionadas: `met.no-double-counting`

<details><summary>EN / PT</summary>

**EN** · Climate variable: Mean air temperature (tasAdjust). Annual mean temperature at 2 m. Type: Chronic. Unit: °C. Higher values mean more risk. Role in the Climate VaR: Context only. Climate averages without a damage function.

**PT** · Variável climática: Temperatura média do ar (tasAdjust). Temperatura média anual a 2 m. Tipo: Crônica. Unidade: °C. Valores mais altos indicam mais risco. Papel no Climate VaR: Somente contexto. Médias climáticas sem função de dano.

</details>

- [ ] revisada

### Precipitación

`var.pradjust` · Guía de usuario y ayuda › Qué variables entran en la pérdida · 39 palabras

Variable climática: Precipitación (prAdjust). Precipitación diaria media del año (disminución = riesgo de escasez de agua). Tipo: Crónica. Unidad: mm/día. Valores más bajos indican más riesgo. Papel en el Climate VaR: Solo contexto. Promedios climáticos sin función de daño.

Relacionadas: `met.no-double-counting`

<details><summary>EN / PT</summary>

**EN** · Climate variable: Precipitation (prAdjust). Mean daily precipitation of the year (decrease = water-scarcity risk). Type: Chronic. Unit: mm/day. Lower values mean more risk. Role in the Climate VaR: Context only. Climate averages without a damage function.

**PT** · Variável climática: Precipitação (prAdjust). Precipitação diária média do ano (diminuição = risco de escassez de água). Tipo: Crônica. Unidade: mm/dia. Valores mais baixos indicam mais risco. Papel no Climate VaR: Somente contexto. Médias climáticas sem função de dano.

</details>

- [ ] revisada

### Índice de estrés hídrico

`var.wsi` · Guía de usuario y ayuda › Qué variables entran en la pérdida · 65 palabras

Variable climática: Índice de estrés hídrico (wsi). Relación entre la demanda humana de agua y la disponibilidad de agua superficial renovable. Tipo: Crónica. Valores más altos indican más riesgo. Papel en el Climate VaR: Genera pérdida. Sequía y agua: SPEI define qué tan seco es el año; WSI (demanda/oferta de agua) modula cuánto duele. Ingresos x dependencia de agua x WSI x severidad por SPEI.

Relacionadas: `met.no-double-counting`

<details><summary>EN / PT</summary>

**EN** · Climate variable: Water stress index (wsi). Ratio of human water demand to renewable surface water availability. Type: Chronic. Higher values mean more risk. Role in the Climate VaR: Generates loss. Drought and water: SPEI defines how dry the year is; WSI (water demand/supply) modulates how much it hurts. Revenue x water dependence x WSI x severity by SPEI.

**PT** · Variável climática: Índice de estresse hídrico (wsi). Razão entre a demanda humana de água e a disponibilidade de água superficial renovável. Tipo: Crônica. Valores mais altos indicam mais risco. Papel no Climate VaR: Gera perda. Seca e água: o SPEI define quão seco é o ano; o WSI (demanda/oferta de água) modula quanto dói. Receita x dependência de água x WSI x severidade pelo SPEI.

</details>

- [ ] revisada

### Índice de sequía SPEI-12

`var.spei-gamma-12` · Guía de usuario y ayuda › Qué variables entran en la pérdida · 65 palabras

Variable climática: Índice de sequía SPEI-12 (spei_gamma_12). Indicador de sequía meteorológica que combina precipitación y evapotranspiración potencial (negativo = más seco). Tipo: Crónica. Valores más bajos indican más riesgo. Papel en el Climate VaR: Genera pérdida. Sequía y agua: SPEI define qué tan seco es el año; WSI (demanda/oferta de agua) modula cuánto duele. Ingresos x dependencia de agua x WSI x severidad por SPEI.

Relacionadas: `met.no-double-counting`

<details><summary>EN / PT</summary>

**EN** · Climate variable: SPEI-12 drought index (spei_gamma_12). Meteorological drought indicator combining precipitation and potential evapotranspiration (negative = drier). Type: Chronic. Lower values mean more risk. Role in the Climate VaR: Generates loss. Drought and water: SPEI defines how dry the year is; WSI (water demand/supply) modulates how much it hurts. Revenue x water dependence x WSI x severity by SPEI.

**PT** · Variável climática: Índice de seca SPEI-12 (spei_gamma_12). Indicador de seca meteorológica que combina precipitação e evapotranspiração potencial (negativo = mais seco). Tipo: Crônica. Valores mais baixos indicam mais risco. Papel no Climate VaR: Gera perda. Seca e água: o SPEI define quão seco é o ano; o WSI (demanda/oferta de água) modula quanto dói. Receita x dependência de água x WSI x severidade pelo SPEI.

</details>

- [ ] revisada

### Pérdida de productividad laboral

`var.labour-productivity-loss` · Guía de usuario y ayuda › Qué variables entran en la pérdida · 56 palabras

Variable climática: Pérdida de productividad laboral (labour-productivity-loss). Reducción de la eficiencia del trabajo físico por estrés de calor y humedad. Tipo: Crónica. Unidad: %. Valores más altos indican más riesgo. Papel en el Climate VaR: Genera pérdida. Calor: ingresos x intensidad laboral x pérdida de productividad (%). Ya integra temperatura y humedad (Foster et al. 2021).

Relacionadas: `met.no-double-counting`

<details><summary>EN / PT</summary>

**EN** · Climate variable: Labour productivity loss (labour-productivity-loss). Reduction in physical work efficiency due to heat and humidity stress. Type: Chronic. Unit: %. Higher values mean more risk. Role in the Climate VaR: Generates loss. Heat: revenue x labour intensity x productivity loss (%). It already integrates temperature and humidity (Foster et al. 2021).

**PT** · Variável climática: Perda de produtividade do trabalho (labour-productivity-loss). Redução da eficiência do trabalho físico por estresse de calor e umidade. Tipo: Crônica. Unidade: %. Valores mais altos indicam mais risco. Papel no Climate VaR: Gera perda. Calor: receita x intensidade de trabalho x perda de produtividade (%). Já integra temperatura e umidade (Foster et al. 2021).

</details>

- [ ] revisada

### Caudal de río

`var.dis` · Guía de usuario y ayuda › Qué variables entran en la pérdida · 77 palabras

Variable climática: Caudal de río (dis). Cambio relativo del caudal de los ríos frente al período de referencia. Tipo: Crónica. Unidad: %. Valores más bajos indican más riesgo. Papel en el Climate VaR: Mueve la inundación en el tiempo. Inundación en el tiempo: solo se usa en el modo caudal, donde el cambio relativo del caudal (frente a la línea base) mueve el período de retorno de las profundidades de GIRI. No genera daño por sí solo.

Relacionadas: `met.no-double-counting`

<details><summary>EN / PT</summary>

**EN** · Climate variable: River discharge (dis). Relative change in river discharge versus the reference period. Type: Chronic. Unit: %. Lower values mean more risk. Role in the Climate VaR: Moves flood over time. Flood over time: only used in the discharge mode, where the relative change in discharge (against the baseline) shifts the return period of the GIRI depths. It does not generate damage on its own.

**PT** · Variável climática: Vazão dos rios (dis). Mudança relativa da vazão dos rios em relação ao período de referência. Tipo: Crônica. Unidade: %. Valores mais baixos indicam mais risco. Papel no Climate VaR: Move a inundação no tempo. Inundação no tempo: só é usado no modo vazão, onde a mudança relativa da vazão (frente à linha de base) desloca o período de retorno das profundidades do GIRI. Não gera dano por si só.

</details>

- [ ] revisada

### Profundidad de inundación fluvial (GIRI)

`var.flood-giri` · Guía de usuario y ayuda › Qué variables entran en la pérdida · 59 palabras

Variable climática: Profundidad de inundación fluvial (GIRI) (flood_giri). Profundidad esperada de la inundación para un período de retorno y un RCP (MERIT Hydro, Manning). Tipo: Aguda. Valores más altos indican más riesgo. Papel en el Climate VaR: Genera pérdida. Inundación: daño directo (curva profundidad-daño por tipología) e interrupción. CIE no trae daño por inundación; GIRI es la única fuente.

Relacionadas: `met.no-double-counting`

<details><summary>EN / PT</summary>

**EN** · Climate variable: Riverine flood depth (GIRI) (flood_giri). Expected flood water depth for a given return period and RCP (MERIT Hydro, Manning). Type: Acute. Higher values mean more risk. Role in the Climate VaR: Generates loss. Flood: direct damage (depth-damage curve by typology) and interruption. CIE does not provide flood damage; GIRI is the only source.

**PT** · Variável climática: Profundidade de inundação fluvial (GIRI) (flood_giri). Profundidade esperada da inundação para um período de retorno e um RCP (MERIT Hydro, Manning). Tipo: Aguda. Valores mais altos indicam mais risco. Papel no Climate VaR: Gera perda. Inundação: dano direto (curva profundidade-dano por tipologia) e interrupção. O CIE não traz dano por inundação; o GIRI é a única fonte.

</details>

- [ ] revisada

## Tipologías

### Tipología: Industrial / manufactura

`tip.industrial-manufactura` · Guía de usuario y ayuda › Tipologías (parámetros fijos) · 103 palabras

Tipología «Industrial / manufactura». Parámetros fijos: Daño a 0.5 m 0,1; Daño a 1 m 0,22; Daño a 2 m 0,4; Daño a 3 m 0,55; Daño a 5 m 0,75; Máx. días de interrupción 60; Intensidad laboral 0,3; Dependencia del agua 0,4. “Daño a X m” es la razón de daño (0 a 1) a X metros de profundidad de inundación. La vulnerabilidad es fija por tipología; por activo solo se aportan datos descriptivos. Parámetros por tipología, solo lectura. Los mantiene el equipo técnico en el archivo parametros_tipologias.csv (junto a la app); si no existe se usan los valores internos. Versión: defaults-ilustrativos-0.2.

Relacionadas: `met.what-the-user-provides-and-what-is-fixed`, `met.flood`, `met.heat`, `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · Typology «Industrial / manufacturing». Fixed parameters: Damage at 0.5 m 0.1; Damage at 1 m 0.22; Damage at 2 m 0.4; Damage at 3 m 0.55; Damage at 5 m 0.75; Max. days of interruption 60; Labour intensity 0.3; Water dependence 0.4. “Damage at X m” is the damage ratio (0 to 1) at X metres of flood depth. Vulnerability is fixed by typology; each asset only provides descriptive data. Parameters by typology, read only. They are maintained by the technical team in the file parametros_tipologias.csv (next to the app); if it does not exist, the internal values are used. Version: defaults-ilustrativos-0.2.

**PT** · Tipologia «Industrial / manufatura». Parâmetros fixos: Dano a 0.5 m 0,1; Dano a 1 m 0,22; Dano a 2 m 0,4; Dano a 3 m 0,55; Dano a 5 m 0,75; Máx. dias de interrupção 60; Intensidade de trabalho 0,3; Dependência de água 0,4. “Dano a X m” é a razão de dano (0 a 1) a X metros de profundidade de inundação. A vulnerabilidade é fixa por tipologia; cada ativo só fornece dados descritivos. Parâmetros por tipologia, somente leitura. São mantidos pela equipe técnica no arquivo parametros_tipologias.csv (junto ao app); se ele não existir, são usados os valores internos. Versão: defaults-ilustrativos-0.2.

</details>

- [ ] revisada

### Tipología: Plantas de producción y procesamiento

`tip.planta-procesamiento` · Guía de usuario y ayuda › Tipologías (parámetros fijos) · 105 palabras

Tipología «Plantas de producción y procesamiento». Parámetros fijos: Daño a 0.5 m 0,08; Daño a 1 m 0,17; Daño a 2 m 0,32; Daño a 3 m 0,45; Daño a 5 m 0,65; Máx. días de interrupción 45; Intensidad laboral 0,2; Dependencia del agua 0,6. “Daño a X m” es la razón de daño (0 a 1) a X metros de profundidad de inundación. La vulnerabilidad es fija por tipología; por activo solo se aportan datos descriptivos. Parámetros por tipología, solo lectura. Los mantiene el equipo técnico en el archivo parametros_tipologias.csv (junto a la app); si no existe se usan los valores internos. Versión: defaults-ilustrativos-0.2.

Relacionadas: `met.what-the-user-provides-and-what-is-fixed`, `met.flood`, `met.heat`, `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · Typology «Production and processing plants». Fixed parameters: Damage at 0.5 m 0.08; Damage at 1 m 0.17; Damage at 2 m 0.32; Damage at 3 m 0.45; Damage at 5 m 0.65; Max. days of interruption 45; Labour intensity 0.2; Water dependence 0.6. “Damage at X m” is the damage ratio (0 to 1) at X metres of flood depth. Vulnerability is fixed by typology; each asset only provides descriptive data. Parameters by typology, read only. They are maintained by the technical team in the file parametros_tipologias.csv (next to the app); if it does not exist, the internal values are used. Version: defaults-ilustrativos-0.2.

**PT** · Tipologia «Plantas de produção e processamento». Parâmetros fixos: Dano a 0.5 m 0,08; Dano a 1 m 0,17; Dano a 2 m 0,32; Dano a 3 m 0,45; Dano a 5 m 0,65; Máx. dias de interrupção 45; Intensidade de trabalho 0,2; Dependência de água 0,6. “Dano a X m” é a razão de dano (0 a 1) a X metros de profundidade de inundação. A vulnerabilidade é fixa por tipologia; cada ativo só fornece dados descritivos. Parâmetros por tipologia, somente leitura. São mantidos pela equipe técnica no arquivo parametros_tipologias.csv (junto ao app); se ele não existir, são usados os valores internos. Versão: defaults-ilustrativos-0.2.

</details>

- [ ] revisada

### Tipología: Energía y servicios públicos

`tip.energia-utilities` · Guía de usuario y ayuda › Tipologías (parámetros fijos) · 104 palabras

Tipología «Energía y servicios públicos». Parámetros fijos: Daño a 0.5 m 0,06; Daño a 1 m 0,12; Daño a 2 m 0,25; Daño a 3 m 0,38; Daño a 5 m 0,55; Máx. días de interrupción 40; Intensidad laboral 0,1; Dependencia del agua 0,5. “Daño a X m” es la razón de daño (0 a 1) a X metros de profundidad de inundación. La vulnerabilidad es fija por tipología; por activo solo se aportan datos descriptivos. Parámetros por tipología, solo lectura. Los mantiene el equipo técnico en el archivo parametros_tipologias.csv (junto a la app); si no existe se usan los valores internos. Versión: defaults-ilustrativos-0.2.

Relacionadas: `met.what-the-user-provides-and-what-is-fixed`, `met.flood`, `met.heat`, `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · Typology «Energy and utilities». Fixed parameters: Damage at 0.5 m 0.06; Damage at 1 m 0.12; Damage at 2 m 0.25; Damage at 3 m 0.38; Damage at 5 m 0.55; Max. days of interruption 40; Labour intensity 0.1; Water dependence 0.5. “Damage at X m” is the damage ratio (0 to 1) at X metres of flood depth. Vulnerability is fixed by typology; each asset only provides descriptive data. Parameters by typology, read only. They are maintained by the technical team in the file parametros_tipologias.csv (next to the app); if it does not exist, the internal values are used. Version: defaults-ilustrativos-0.2.

**PT** · Tipologia «Energia e serviços públicos». Parâmetros fixos: Dano a 0.5 m 0,06; Dano a 1 m 0,12; Dano a 2 m 0,25; Dano a 3 m 0,38; Dano a 5 m 0,55; Máx. dias de interrupção 40; Intensidade de trabalho 0,1; Dependência de água 0,5. “Dano a X m” é a razão de dano (0 a 1) a X metros de profundidade de inundação. A vulnerabilidade é fixa por tipologia; cada ativo só fornece dados descritivos. Parâmetros por tipologia, somente leitura. São mantidos pela equipe técnica no arquivo parametros_tipologias.csv (junto ao app); se ele não existir, são usados os valores internos. Versão: defaults-ilustrativos-0.2.

</details>

- [ ] revisada

### Tipología: Comercial / oficinas / retail

`tip.comercial-oficinas` · Guía de usuario y ayuda › Tipologías (parámetros fijos) · 105 palabras

Tipología «Comercial / oficinas / retail». Parámetros fijos: Daño a 0.5 m 0,12; Daño a 1 m 0,25; Daño a 2 m 0,45; Daño a 3 m 0,6; Daño a 5 m 0,8; Máx. días de interrupción 30; Intensidad laboral 0,45; Dependencia del agua 0,15. “Daño a X m” es la razón de daño (0 a 1) a X metros de profundidad de inundación. La vulnerabilidad es fija por tipología; por activo solo se aportan datos descriptivos. Parámetros por tipología, solo lectura. Los mantiene el equipo técnico en el archivo parametros_tipologias.csv (junto a la app); si no existe se usan los valores internos. Versión: defaults-ilustrativos-0.2.

Relacionadas: `met.what-the-user-provides-and-what-is-fixed`, `met.flood`, `met.heat`, `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · Typology «Commercial / offices / retail». Fixed parameters: Damage at 0.5 m 0.12; Damage at 1 m 0.25; Damage at 2 m 0.45; Damage at 3 m 0.6; Damage at 5 m 0.8; Max. days of interruption 30; Labour intensity 0.45; Water dependence 0.15. “Damage at X m” is the damage ratio (0 to 1) at X metres of flood depth. Vulnerability is fixed by typology; each asset only provides descriptive data. Parameters by typology, read only. They are maintained by the technical team in the file parametros_tipologias.csv (next to the app); if it does not exist, the internal values are used. Version: defaults-ilustrativos-0.2.

**PT** · Tipologia «Comercial / escritórios / varejo». Parâmetros fixos: Dano a 0.5 m 0,12; Dano a 1 m 0,25; Dano a 2 m 0,45; Dano a 3 m 0,6; Dano a 5 m 0,8; Máx. dias de interrupção 30; Intensidade de trabalho 0,45; Dependência de água 0,15. “Dano a X m” é a razão de dano (0 a 1) a X metros de profundidade de inundação. A vulnerabilidade é fixa por tipologia; cada ativo só fornece dados descritivos. Parâmetros por tipologia, somente leitura. São mantidos pela equipe técnica no arquivo parametros_tipologias.csv (junto ao app); se ele não existir, são usados os valores internos. Versão: defaults-ilustrativos-0.2.

</details>

- [ ] revisada

### Tipología: Residencial / edificios

`tip.residencial` · Guía de usuario y ayuda › Tipologías (parámetros fijos) · 103 palabras

Tipología «Residencial / edificios». Parámetros fijos: Daño a 0.5 m 0,15; Daño a 1 m 0,3; Daño a 2 m 0,5; Daño a 3 m 0,65; Daño a 5 m 0,85; Máx. días de interrupción 0; Intensidad laboral 0; Dependencia del agua 0. “Daño a X m” es la razón de daño (0 a 1) a X metros de profundidad de inundación. La vulnerabilidad es fija por tipología; por activo solo se aportan datos descriptivos. Parámetros por tipología, solo lectura. Los mantiene el equipo técnico en el archivo parametros_tipologias.csv (junto a la app); si no existe se usan los valores internos. Versión: defaults-ilustrativos-0.2.

Relacionadas: `met.what-the-user-provides-and-what-is-fixed`, `met.flood`, `met.heat`, `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · Typology «Residential / buildings». Fixed parameters: Damage at 0.5 m 0.15; Damage at 1 m 0.3; Damage at 2 m 0.5; Damage at 3 m 0.65; Damage at 5 m 0.85; Max. days of interruption 0; Labour intensity 0; Water dependence 0. “Damage at X m” is the damage ratio (0 to 1) at X metres of flood depth. Vulnerability is fixed by typology; each asset only provides descriptive data. Parameters by typology, read only. They are maintained by the technical team in the file parametros_tipologias.csv (next to the app); if it does not exist, the internal values are used. Version: defaults-ilustrativos-0.2.

**PT** · Tipologia «Residencial / edifícios». Parâmetros fixos: Dano a 0.5 m 0,15; Dano a 1 m 0,3; Dano a 2 m 0,5; Dano a 3 m 0,65; Dano a 5 m 0,85; Máx. dias de interrupção 0; Intensidade de trabalho 0; Dependência de água 0. “Dano a X m” é a razão de dano (0 a 1) a X metros de profundidade de inundação. A vulnerabilidade é fixa por tipologia; cada ativo só fornece dados descritivos. Parâmetros por tipologia, somente leitura. São mantidos pela equipe técnica no arquivo parametros_tipologias.csv (junto ao app); se ele não existir, são usados os valores internos. Versão: defaults-ilustrativos-0.2.

</details>

- [ ] revisada

### Tipología: Transporte y logística

`tip.transporte-logistica` · Guía de usuario y ayuda › Tipologías (parámetros fijos) · 103 palabras

Tipología «Transporte y logística». Parámetros fijos: Daño a 0.5 m 0,08; Daño a 1 m 0,16; Daño a 2 m 0,3; Daño a 3 m 0,42; Daño a 5 m 0,6; Máx. días de interrupción 25; Intensidad laboral 0,35; Dependencia del agua 0,1. “Daño a X m” es la razón de daño (0 a 1) a X metros de profundidad de inundación. La vulnerabilidad es fija por tipología; por activo solo se aportan datos descriptivos. Parámetros por tipología, solo lectura. Los mantiene el equipo técnico en el archivo parametros_tipologias.csv (junto a la app); si no existe se usan los valores internos. Versión: defaults-ilustrativos-0.2.

Relacionadas: `met.what-the-user-provides-and-what-is-fixed`, `met.flood`, `met.heat`, `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · Typology «Transport and logistics». Fixed parameters: Damage at 0.5 m 0.08; Damage at 1 m 0.16; Damage at 2 m 0.3; Damage at 3 m 0.42; Damage at 5 m 0.6; Max. days of interruption 25; Labour intensity 0.35; Water dependence 0.1. “Damage at X m” is the damage ratio (0 to 1) at X metres of flood depth. Vulnerability is fixed by typology; each asset only provides descriptive data. Parameters by typology, read only. They are maintained by the technical team in the file parametros_tipologias.csv (next to the app); if it does not exist, the internal values are used. Version: defaults-ilustrativos-0.2.

**PT** · Tipologia «Transporte e logística». Parâmetros fixos: Dano a 0.5 m 0,08; Dano a 1 m 0,16; Dano a 2 m 0,3; Dano a 3 m 0,42; Dano a 5 m 0,6; Máx. dias de interrupção 25; Intensidade de trabalho 0,35; Dependência de água 0,1. “Dano a X m” é a razão de dano (0 a 1) a X metros de profundidade de inundação. A vulnerabilidade é fixa por tipologia; cada ativo só fornece dados descritivos. Parâmetros por tipologia, somente leitura. São mantidos pela equipe técnica no arquivo parametros_tipologias.csv (junto ao app); se ele não existir, são usados os valores internos. Versão: defaults-ilustrativos-0.2.

</details>

- [ ] revisada

### Tipología: Infraestructura pública y servicios

`tip.infraestructura-publica` · Guía de usuario y ayuda › Tipologías (parámetros fijos) · 104 palabras

Tipología «Infraestructura pública y servicios». Parámetros fijos: Daño a 0.5 m 0,05; Daño a 1 m 0,1; Daño a 2 m 0,2; Daño a 3 m 0,3; Daño a 5 m 0,45; Máx. días de interrupción 30; Intensidad laboral 0,4; Dependencia del agua 0,3. “Daño a X m” es la razón de daño (0 a 1) a X metros de profundidad de inundación. La vulnerabilidad es fija por tipología; por activo solo se aportan datos descriptivos. Parámetros por tipología, solo lectura. Los mantiene el equipo técnico en el archivo parametros_tipologias.csv (junto a la app); si no existe se usan los valores internos. Versión: defaults-ilustrativos-0.2.

Relacionadas: `met.what-the-user-provides-and-what-is-fixed`, `met.flood`, `met.heat`, `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · Typology «Public infrastructure and services». Fixed parameters: Damage at 0.5 m 0.05; Damage at 1 m 0.1; Damage at 2 m 0.2; Damage at 3 m 0.3; Damage at 5 m 0.45; Max. days of interruption 30; Labour intensity 0.4; Water dependence 0.3. “Damage at X m” is the damage ratio (0 to 1) at X metres of flood depth. Vulnerability is fixed by typology; each asset only provides descriptive data. Parameters by typology, read only. They are maintained by the technical team in the file parametros_tipologias.csv (next to the app); if it does not exist, the internal values are used. Version: defaults-ilustrativos-0.2.

**PT** · Tipologia «Infraestrutura pública e serviços». Parâmetros fixos: Dano a 0.5 m 0,05; Dano a 1 m 0,1; Dano a 2 m 0,2; Dano a 3 m 0,3; Dano a 5 m 0,45; Máx. dias de interrupção 30; Intensidade de trabalho 0,4; Dependência de água 0,3. “Dano a X m” é a razão de dano (0 a 1) a X metros de profundidade de inundação. A vulnerabilidade é fixa por tipologia; cada ativo só fornece dados descritivos. Parâmetros por tipologia, somente leitura. São mantidos pela equipe técnica no arquivo parametros_tipologias.csv (junto ao app); se ele não existir, são usados os valores internos. Versão: defaults-ilustrativos-0.2.

</details>

- [ ] revisada

### Tipología: Agricultura y agroindustria

`tip.agroindustria` · Guía de usuario y ayuda › Tipologías (parámetros fijos) · 103 palabras

Tipología «Agricultura y agroindustria». Parámetros fijos: Daño a 0.5 m 0,2; Daño a 1 m 0,4; Daño a 2 m 0,65; Daño a 3 m 0,8; Daño a 5 m 0,95; Máx. días de interrupción 90; Intensidad laboral 0,55; Dependencia del agua 0,9. “Daño a X m” es la razón de daño (0 a 1) a X metros de profundidad de inundación. La vulnerabilidad es fija por tipología; por activo solo se aportan datos descriptivos. Parámetros por tipología, solo lectura. Los mantiene el equipo técnico en el archivo parametros_tipologias.csv (junto a la app); si no existe se usan los valores internos. Versión: defaults-ilustrativos-0.2.

Relacionadas: `met.what-the-user-provides-and-what-is-fixed`, `met.flood`, `met.heat`, `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · Typology «Agriculture and agribusiness». Fixed parameters: Damage at 0.5 m 0.2; Damage at 1 m 0.4; Damage at 2 m 0.65; Damage at 3 m 0.8; Damage at 5 m 0.95; Max. days of interruption 90; Labour intensity 0.55; Water dependence 0.9. “Damage at X m” is the damage ratio (0 to 1) at X metres of flood depth. Vulnerability is fixed by typology; each asset only provides descriptive data. Parameters by typology, read only. They are maintained by the technical team in the file parametros_tipologias.csv (next to the app); if it does not exist, the internal values are used. Version: defaults-ilustrativos-0.2.

**PT** · Tipologia «Agricultura e agroindústria». Parâmetros fixos: Dano a 0.5 m 0,2; Dano a 1 m 0,4; Dano a 2 m 0,65; Dano a 3 m 0,8; Dano a 5 m 0,95; Máx. dias de interrupção 90; Intensidade de trabalho 0,55; Dependência de água 0,9. “Dano a X m” é a razão de dano (0 a 1) a X metros de profundidade de inundação. A vulnerabilidade é fixa por tipologia; cada ativo só fornece dados descritivos. Parâmetros por tipologia, somente leitura. São mantidos pela equipe técnica no arquivo parametros_tipologias.csv (junto ao app); se ele não existir, são usados os valores internos. Versão: defaults-ilustrativos-0.2.

</details>

- [ ] revisada

## Fuentes de datos

### Datos de inundación GIRI

`fuente.giri` · Guía de usuario y ayuda › Archivos y descargas de datos › Archivos GIRI · 51 palabras

Las profundidades de inundación vienen de archivos GIRI guardados en el servidor de la plataforma, para Colombia. Inundación: daño directo (curva profundidad-daño por tipología) e interrupción. CIE no trae daño por inundación; GIRI es la única fuente. Archivos disponibles: rcp26, rcp85 × RP 25, 50, 100, 500 (8). Versiones: datos giri:586e7e4fa68c.

Relacionadas: `met.flood-over-time`, `met.flood`, `met.climates`

<details><summary>EN / PT</summary>

**EN** · The flood depths come from GIRI files stored on the platform server, for Colombia. Flood: direct damage (depth-damage curve by typology) and interruption. CIE does not provide flood damage; GIRI is the only source. Available files: rcp26, rcp85 × RP 25, 50, 100, 500 (8). Versions: data giri:586e7e4fa68c.

**PT** · As profundidades de inundação vêm de arquivos GIRI guardados no servidor da plataforma, para a Colômbia. Inundação: dano direto (curva profundidade-dano por tipologia) e interrupção. O CIE não traz dano por inundação; o GIRI é a única fonte. Arquivos disponíveis: rcp26, rcp85 × RP 25, 50, 100, 500 (8). Versões: dados giri:586e7e4fa68c.

</details>

- [ ] revisada

### Datos del Climate Impact Explorer (CIE v2)

`fuente.cie` · Guía de usuario y ayuda › Archivos y descargas de datos › Descargas CIE (API o caché) · 183 palabras

El calor, la sequía, el estrés hídrico y las variables de contexto vienen de la API del Climate Impact Explorer (CIE v2, Climate Analytics), descargadas en vivo para Colombia. Calor: ingresos x intensidad laboral x pérdida de productividad (%). Ya integra temperatura y humedad (Foster et al. 2021). Sequía y agua: SPEI define qué tan seco es el año; WSI (demanda/oferta de agua) modula cuánto duele. Ingresos x dependencia de agua x WSI x severidad por SPEI. Solo contexto: Días de calor peligroso (IC > 40 °C), Temperatura máxima diaria anual, Precipitación máxima en 1 día, Precipitación máxima en 5 días, Días secos consecutivos, Días con clima de incendio extremo, Temperatura media del aire, Precipitación, Caudal de río. Climas. Las amenazas CIE v2 se descargan en vivo por nivel de calentamiento o por escenario NGFS + año. Los climas no son probabilidades ni se ponderan entre sí. El nivel de 3.0 °C subestima la severidad real del RCP8.5. La inundación GIRI solo existe para rcp26 y rcp85, así que cada clima se asigna a uno de los dos (aproximación editable). Versiones: motor py-r1:6317bc892853.

Relacionadas: `met.climates`, `met.heat`, `met.drought-and-water`, `met.no-double-counting`

<details><summary>EN / PT</summary>

**EN** · Heat, drought, water stress and the context variables come from the Climate Impact Explorer API (CIE v2, Climate Analytics), downloaded live for Colombia. Heat: revenue x labour intensity x productivity loss (%). It already integrates temperature and humidity (Foster et al. 2021). Drought and water: SPEI defines how dry the year is; WSI (water demand/supply) modulates how much it hurts. Revenue x water dependence x WSI x severity by SPEI. Context only: Dangerous heat days (HI > 40°C), Annual max. daily temperature, Max. 1-day precipitation, Max. 5-day precipitation, Consecutive dry days, Extreme fire-weather days, Mean air temperature, Precipitation, River discharge. Climates. The CIE v2 hazards are downloaded live by warming level or by NGFS scenario + year. Climates are not probabilities and are not weighted against each other. The 3.0 °C level underestimates the real severity of RCP8.5. GIRI flooding only exists for rcp26 and rcp85, so each climate is assigned to one of the two (editable approximation). Versions: engine py-r1:6317bc892853.

**PT** · Calor, seca, estresse hídrico e as variáveis de contexto vêm da API do Climate Impact Explorer (CIE v2, Climate Analytics), baixadas ao vivo para a Colômbia. Calor: receita x intensidade de trabalho x perda de produtividade (%). Já integra temperatura e umidade (Foster et al. 2021). Seca e água: o SPEI define quão seco é o ano; o WSI (demanda/oferta de água) modula quanto dói. Receita x dependência de água x WSI x severidade pelo SPEI. Somente contexto: Dias de calor perigoso (IC > 40 °C), Temperatura máxima diária anual, Precipitação máxima em 1 dia, Precipitação máxima em 5 dias, Dias secos consecutivos, Dias com clima de incêndio extremo, Temperatura média do ar, Precipitação, Vazão dos rios. Climas. As ameaças CIE v2 são baixadas ao vivo por nível de aquecimento ou por cenário NGFS + ano. Os climas não são probabilidades nem são ponderados entre si. O nível de 3.0 °C subestima a severidade real do RCP8.5. A inundação GIRI só existe para rcp26 e rcp85, então cada clima é atribuído a um dos dois (aproximação editável). Versões: motor py-r1:6317bc892853.

</details>

- [ ] revisada

## Results y Geovisor: qué muestra cada bloque

### Climate VaR

`res.climate-var` · Resultados › Climate VaR · 69 palabras

Climate VaR. Valor presente de las pérdidas por clima entre el año base y el horizonte, con descuento real de la tasa elegida en la pestaña Climate VaR y pesos constantes. Es el promedio, el Climate VaR central, separado en la pérdida de hoy mantenida (igual en todos los escenarios) y el aporte del clima (lo que cambia entre escenarios); los años malos se ven abajo, año por año.

Relacionadas: `met.climate-var`, `met.metrics`

<details><summary>EN / PT</summary>

**EN** · Climate VaR. Present value of the climate losses between the base year and the horizon, with a real discount rate of the rate chosen in the Climate VaR tab and constant prices. It is the average, the central Climate VaR, split into today’s loss maintained (the same in all scenarios) and the climate contribution (what changes between scenarios); the bad years are shown below, year by year.

**PT** · Climate VaR. Valor presente das perdas por clima entre o ano base e o horizonte, com desconto real de a taxa escolhida na aba Climate VaR e preços constantes. É a média, o Climate VaR central, separado na perda de hoje mantida (igual em todos os cenários) e na contribuição do clima (o que muda entre cenários); os anos ruins aparecem abaixo, ano a ano.

</details>

- [ ] revisada

### Climate VaR por horizonte y tasa de descuento: lo que ya pierde la empresa y lo que agrega el clima

`res.horizontes` · Resultados › Climate VaR por horizonte y tasa de descuento: lo que ya pierde la empresa y lo que agrega el clima · 68 palabras

Climate VaR por horizonte y tasa de descuento: lo que ya pierde la empresa y lo que agrega el clima. Promedios. La pérdida de hoy mantenida es la pérdida de la línea base sin cambio climático. El aporte del clima es la diferencia. Parte del aporte en los primeros años es el salto entre la línea base y el primer año de referencia del escenario, no una tendencia.

Relacionadas: `met.short-term-reading`

<details><summary>EN / PT</summary>

**EN** · Climate VaR by horizon and discount rate: what the company already loses and what the climate adds. Averages. Today’s loss maintained is the baseline loss without climate change. The climate contribution is the difference. Part of the contribution in the first years is the jump between the baseline and the first reference year of the scenario, not a trend.

**PT** · Climate VaR por horizonte e taxa de desconto: o que a empresa já perde e o que o clima acrescenta. Médias. A perda de hoje mantida é a perda da linha de base sem mudança climática. A contribuição do clima é a diferença. Parte da contribuição nos primeiros anos é o salto entre a linha de base e o primeiro ano de referência do cenário, não uma tendência.

</details>

- [ ] revisada

### Un año malo (1 de cada N): cuánto pierde la empresa en un solo año

`res.ano-malo` · Resultados › Un año malo (1 de cada N): cuánto pierde la empresa en un solo año · 149 palabras

Un año malo (1 de cada N): cuánto pierde la empresa en un solo año. Es la pérdida de un solo año que se supera con probabilidad uno menos el nivel de confianza elegido. Se calcula con la simulación de cada año de referencia, por eso sí responde al clima: compara hoy con 2030, 2050 y los años siguientes. No es una suma de años y no se descuenta. Lectura de la variabilidad: la dispersión entre años (qué tan seguidos y fuertes son los eventos) se mantiene igual en todos los escenarios, porque los datos de clima disponibles dan niveles medios y no cambios en la variabilidad. Por eso el clima sube el nivel de la pérdida, y el año malo crece junto con el promedio. No se muestra un escenario adverso de varios años: sumar muchos años independientes diluye la dispersión y no reflejaría el efecto del clima.

Relacionadas: `met.climate-var`, `met.metrics`, `param.alpha`

<details><summary>EN / PT</summary>

**EN** · A bad year (1 in N): how much the company loses in a single year. It is the loss of a single year that is exceeded with probability one minus the chosen confidence level. It is calculated with the simulation of each reference year, so it does respond to the climate: it compares today with 2030, 2050 and the following years. It is not a sum of years and it is not discounted. Reading the variability: the spread between years (how frequent and strong the events are) stays the same in all scenarios, because the available climate data give mean levels and not changes in variability. That is why the climate raises the level of the loss, and the bad year grows together with the average. A multi-year adverse scenario is not shown: adding up many independent years dilutes the spread and would not reflect the effect of the climate.

**PT** · Um ano ruim (1 em cada N): quanto a empresa perde em um só ano. É a perda de um só ano que é superada com probabilidade um menos o nível de confiança escolhido. É calculada com a simulação de cada ano de referência, por isso responde ao clima: compara hoje com 2030, 2050 e os anos seguintes. Não é uma soma de anos e não é descontada. Leitura da variabilidade: a dispersão entre anos (quão seguidos e fortes são os eventos) se mantém igual em todos os cenários, porque os dados de clima disponíveis dão níveis médios e não mudanças na variabilidade. Por isso o clima sobe o nível da perda, e o ano ruim cresce junto com a média. Não se mostra um cenário adverso de vários anos: somar muitos anos independentes dilui a dispersão e não refletiria o efeito do clima.

</details>

- [ ] revisada

### Pérdida anual esperada en el tiempo

`res.perdida-tiempo` · Resultados › Pérdida anual esperada en el tiempo · 17 palabras

Pérdida anual esperada en el tiempo. Entre años de referencia se interpola; después del último se mantiene.

Relacionadas: `met.climate-var`

<details><summary>EN / PT</summary>

**EN** · Expected annual loss over time. Between reference years it is interpolated; after the last one it is held.

**PT** · Perda anual esperada ao longo do tempo. Entre anos de referência se interpola; depois do último se mantém.

</details>

- [ ] revisada

### ¿De qué amenaza viene el Climate VaR?

`res.cvar-amenaza` · Resultados › ¿De qué amenaza viene el Climate VaR? · 33 palabras

¿De qué amenaza viene el Climate VaR? Se muestra en pesos y como % del valor del portafolio, por escenario, canal y activo. Los aportes por activo y canal suman exactamente el total.

Relacionadas: `met.flood`, `met.heat`, `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · Which hazard does the Climate VaR come from? It is shown in currency and as % of the portfolio value, by scenario, channel and asset. The contributions by asset and channel add up exactly to the total.

**PT** · De qual ameaça vem o Climate VaR? Mostra-se em moeda e como % do valor do portfólio, por cenário, canal e ativo. As contribuições por ativo e canal somam exatamente o total.

</details>

- [ ] revisada

### Climate VaR por activo

`res.cvar-activo` · Resultados › Climate VaR por activo · 30 palabras

Climate VaR por activo. Se muestra en pesos y como % del valor del portafolio, por escenario, canal y activo. Los aportes por activo y canal suman exactamente el total.

Relacionadas: `met.metrics`

<details><summary>EN / PT</summary>

**EN** · Climate VaR by asset. It is shown in currency and as % of the portfolio value, by scenario, channel and asset. The contributions by asset and channel add up exactly to the total.

**PT** · Climate VaR por ativo. Mostra-se em moeda e como % do valor do portfólio, por cenário, canal e ativo. As contribuições por ativo e canal somam exatamente o total.

</details>

- [ ] revisada

### ¿Qué tan grande puede ser la pérdida en un año?

`res.perdida-un-ano` · Resultados › ¿Qué tan grande puede ser la pérdida en un año? · 44 palabras

¿Qué tan grande puede ser la pérdida en un año? Pérdida en un año, por clima. Probabilidad de que la pérdida de un año sea al menos esta (escala log). Línea punteada: desde ahí se promedia la pérdida en años malos. Simulación, no pronóstico.

Relacionadas: `met.metrics`, `param.alpha`

<details><summary>EN / PT</summary>

**EN** · How large can the loss be in one year? Loss in one year, by climate. Probability that the loss of one year is at least this (log scale). Dotted line: from there the loss in bad years is averaged. Simulation, not a forecast.

**PT** · Quão grande pode ser a perda em um ano? Perda em um ano, por clima. Probabilidade de que a perda de um ano seja pelo menos esta (escala log). Linha pontilhada: a partir dali se calcula a média da perda em anos ruins. Simulação, não previsão.

</details>

- [ ] revisada

### ¿De qué amenaza viene la pérdida esperada?

`res.amenaza-estado` · Resultados › ¿De qué amenaza viene la pérdida esperada? · 17 palabras

¿De qué amenaza viene la pérdida esperada? Los aportes por activo y canal suman exactamente el total.

Relacionadas: `met.flood`, `met.heat`, `met.drought-and-water`

<details><summary>EN / PT</summary>

**EN** · Which hazard does the expected loss come from? The contributions by asset and channel add up exactly to the total.

**PT** · De qual ameaça vem a perda esperada? As contribuições por ativo e canal somam exatamente o total.

</details>

- [ ] revisada

### ¿Qué activos pesan más en los años extremos?

`res.activos-extremos` · Resultados › ¿Qué activos pesan más en los años extremos? · 33 palabras

¿Qué activos pesan más en los años extremos? Pérdida media del activo en los años extremos (aporte a los años malos), la moneda. Los aportes por activo y canal suman exactamente el total.

Relacionadas: `met.metrics`, `met.dependence-between-channels`

<details><summary>EN / PT</summary>

**EN** · Which assets weigh the most in the extreme years? Average loss of the asset in the extreme years (contribution to the bad years), the currency. The contributions by asset and channel add up exactly to the total.

**PT** · Quais ativos pesam mais nos anos extremos? Perda média do ativo nos anos extremos (contribuição para os anos ruins), a moeda. As contribuições por ativo e canal somam exatamente o total.

</details>

- [ ] revisada

### Calibración con el historial de la empresa

`res.calibracion` · Resultados › Calibración con el historial de la empresa · 86 palabras

Calibración con el historial de la empresa. Base histórica: la pérdida del pasado es el punto de partida y el clima solo la proyecta (factor completo). Curvas calibradas: las curvas mandan y el historial las ajusta con un peso que crece con los años de historia. Si el historial trae activos, cada activo se acerca a lo suyo y el total de la empresa se mantiene. El factor se aplica igual a todos los climas. Revisión de la cola: el peor año observado frente al modelo.

Relacionadas: `met.calibration-detail`, `met.mixed-model`, `param.apply_history`

<details><summary>EN / PT</summary>

**EN** · Calibration with the company’s history. Historical base: the past loss is the starting point and the climate only projects it (full factor). Calibrated curves: the curves rule and the history adjusts them with a weight that grows with the years of history. If the history includes assets, each asset moves towards its own and the company total is kept. The factor is applied equally to all climates. Tail review: the worst observed year compared with the model.

**PT** · Calibração com o histórico da empresa. Base histórica: a perda do passado é o ponto de partida e o clima só a projeta (fator completo). Curvas calibradas: as curvas mandam e o histórico as ajusta com um peso que cresce com os anos de histórico. Se o histórico traz ativos, cada ativo se aproxima do seu e o total da empresa se mantém. O fator se aplica igualmente a todos os climas. Revisão da cauda: o pior ano observado frente ao modelo.

</details>

- [ ] revisada

### Avisos en Results

`res.avisos` · Resultados › Avisos en Results · 86 palabras

Los parámetros por tipología son ILUSTRATIVOS. No usar estos resultados como cifra oficial hasta calibrarlos. Sin historial: las cifras salen solo de las curvas ilustrativas por tipología, así que sirven para ver exposición y priorizar, no como pérdida esperada. Carga el historial de pérdidas de la empresa para que el pasado sea la línea base. Para ver el Climate VaR elige al menos un escenario NGFS con años de referencia y un horizonte posterior al año base. Abajo ves la pérdida de un año por clima.

Relacionadas: `met.limits`, `met.mixed-model`

<details><summary>EN / PT</summary>

**EN** · The parameters by typology are ILLUSTRATIVE. Do not use these results as an official figure until they are calibrated. No history: the figures come only from the illustrative curves by typology, so they serve to see exposure and prioritise, not as expected loss. Upload the company’s loss history so that the past becomes the baseline. To see the Climate VaR choose at least one NGFS scenario with reference years and a horizon after the base year. Below you see the loss in one year by climate.

**PT** · Os parâmetros por tipologia são ILUSTRATIVOS. Não usar estes resultados como número oficial até calibrá-los. Sem histórico: os números saem só das curvas ilustrativas por tipologia, então servem para ver exposição e priorizar, não como perda esperada. Carregue o histórico de perdas da empresa para que o passado seja a linha de base. Para ver o Climate VaR escolha pelo menos um cenário NGFS com anos de referência e um horizonte posterior ao ano base. Abaixo você vê a perda de um ano por clima.

</details>

- [ ] revisada

### Gráficos y tablas en Results

`res.indice` · Resultados · 117 palabras

Después de calcular el Climate VaR, la pestaña Results muestra estos gráficos y tablas: Climate VaR; Climate VaR por horizonte y tasa de descuento: lo que ya pierde la empresa y lo que agrega el clima; Un año malo (1 de cada N): cuánto pierde la empresa en un solo año; Pérdida anual esperada en el tiempo; ¿De qué amenaza viene el Climate VaR; Climate VaR por activo; ¿Qué tan grande puede ser la pérdida en un año; ¿De qué amenaza viene la pérdida esperada; ¿Qué activos pesan más en los años extremos; Calibración con el historial de la empresa. Todas las tablas se pueden descargar como archivos CSV y en un ZIP con todos los resultados.

Relacionadas: `res.climate-var`, `res.horizontes`, `res.ano-malo`, `res.perdida-tiempo`, `res.cvar-amenaza`, `res.cvar-activo`, `res.perdida-un-ano`, `res.amenaza-estado`, `res.activos-extremos`, `res.calibracion`

<details><summary>EN / PT</summary>

**EN** · After calculating the Climate VaR, the Results tab shows these charts and tables: Climate VaR; Climate VaR by horizon and discount rate: what the company already loses and what the climate adds; A bad year (1 in N): how much the company loses in a single year; Expected annual loss over time; Which hazard does the Climate VaR come from; Climate VaR by asset; How large can the loss be in one year; Which hazard does the expected loss come from; Which assets weigh the most in the extreme years; Calibration with the company’s history. All the tables can be downloaded as CSV files and as a ZIP with all the results.

**PT** · Depois de calcular o Climate VaR, a aba Results mostra estes gráficos e tabelas: Climate VaR; Climate VaR por horizonte e taxa de desconto: o que a empresa já perde e o que o clima acrescenta; Um ano ruim (1 em cada N): quanto a empresa perde em um só ano; Perda anual esperada ao longo do tempo; De qual ameaça vem o Climate VaR; Climate VaR por ativo; Quão grande pode ser a perda em um ano; De qual ameaça vem a perda esperada; Quais ativos pesam mais nos anos extremos; Calibração com o histórico da empresa. Todas as tabelas podem ser baixadas como arquivos CSV e em um ZIP com todos os resultados.

</details>

- [ ] revisada

### Mapas en el Geovisor

`geo.indice` · Geovisor · 130 palabras

La pestaña Geovisor tiene un mapa 2D y un globo 3D, uno al lado del otro, con los activos del portafolio. Después de calcular el Climate VaR muestra estas vistas en los mapas: Riesgo: aporte de cada activo a la pérdida en años malos; Exposición climática (CIE); Exposición a inundación (GIRI). Mapa 2D: El tamaño y el color muestran el peso de cada activo. Haga clic en un círculo o una celda para ver su detalle; la leyenda explica los colores. Mapa 3D: La misma vista sobre un globo con relieve. Con GIRI, acérquese a un activo para ver el mapa de inundación a su alrededor. Herramientas del mapa: Busque lugares, muévase entre los activos, cambie el mapa base y use las herramientas de análisis: punto, rectángulo, lazo y medir.

Relacionadas: `geo.cvar`, `geo.cie`, `geo.giri`

<details><summary>EN / PT</summary>

**EN** · The Geovisor tab has a 2D map and a 3D globe, side by side, with the assets of the portfolio. After calculating the Climate VaR it shows these map views: Risk: each asset's contribution to the loss in bad years; Climate exposure (CIE); Flood exposure (GIRI). 2D map: Size and colour show each asset’s weight. Click a circle or a cell to see its detail; the legend explains the colours. 3D map: The same view on a globe with terrain. With GIRI, zoom in on an asset to see the flood map around it. Map tools: Search places, move between the assets, change the basemap and use the analysis tools: point, rectangle, lasso and measure.

**PT** · A aba Geovisor tem um mapa 2D e um globo 3D, lado a lado, com os ativos do portfólio. Depois de calcular o Climate VaR mostra estas vistas nos mapas: Risco: contribuição de cada ativo para a perda nos anos ruins; Exposição climática (CIE); Exposição à inundação (GIRI). Mapa 2D: O tamanho e a cor mostram o peso de cada ativo. Clique num círculo ou numa célula para ver o detalhe; a legenda explica as cores. Mapa 3D: A mesma vista sobre um globo com relevo. Com GIRI, aproxime-se de um ativo para ver o mapa de inundação ao seu redor. Ferramentas do mapa: Pesquise lugares, mova-se entre os ativos, troque o mapa base e use as ferramentas de análise: ponto, retângulo, laço e medir.

</details>

- [ ] revisada

### Riesgo: aporte de cada activo a la pérdida en años malos

`geo.cvar` · Geovisor › Riesgo: aporte de cada activo a la pérdida en años malos · 56 palabras

Geovisor › Qué quieres ver: Riesgo: aporte de cada activo a la pérdida en años malos. Tamaño y color: aporte de cada activo a la pérdida del portafolio en los años malos del clima elegido. Pérdida esperada anual; Aporte a años malos. Calcula primero en la pestaña Climate VaR para ver estas vistas en los mapas.

Relacionadas: `res.activos-extremos`

<details><summary>EN / PT</summary>

**EN** · Geovisor › What do you want to see: Risk: each asset's contribution to the loss in bad years. Size and colour: each asset's contribution to the portfolio loss in the bad years of the chosen climate. Expected annual loss; Contribution to bad years. Calculate in the Climate VaR tab to see these views on the maps.

**PT** · Geovisor › O que você quer ver: Risco: contribuição de cada ativo para a perda nos anos ruins. Tamanho e cor: contribuição de cada ativo para a perda do portfólio nos anos ruins do clima escolhido. Perda anual esperada; Contribuição para anos ruins. Calcule primeiro na aba Climate VaR para ver estas vistas nos mapas.

</details>

- [ ] revisada

### Exposición climática (CIE)

`geo.cie` · Geovisor › Exposición climática (CIE) · 49 palabras

Geovisor › Qué quieres ver: Exposición climática (CIE). Celdas de la grilla CIE (0.5°). Los círculos son los activos, con el valor de la celda más cercana. Variable; Mostrar cambio respecto a el año base. Calcula primero en la pestaña Climate VaR para ver estas vistas en los mapas.

Relacionadas: `fuente.cie`, `met.climates`

<details><summary>EN / PT</summary>

**EN** · Geovisor › What do you want to see: Climate exposure (CIE). Cells of the CIE grid (0.5°). The circles are the assets, with the value of the nearest cell. Variable; Show change from the base year. Calculate in the Climate VaR tab to see these views on the maps.

**PT** · Geovisor › O que você quer ver: Exposição climática (CIE). Células da grade CIE (0.5°). Os círculos são os ativos, com o valor da célula mais próxima. Variável; Mostrar mudança em relação a o ano base. Calcule primeiro na aba Climate VaR para ver estas vistas nos mapas.

</details>

- [ ] revisada

### Exposición a inundación (GIRI)

`geo.giri` · Geovisor › Exposición a inundación (GIRI) · 112 palabras

Geovisor › Qué quieres ver: Exposición a inundación (GIRI). Raster de profundidad de inundación GIRI (m) en una ventana alrededor de cada activo, del clima y período de retorno elegidos; en el modo de mezcla combina rcp26 y rcp85 como el cálculo. Los círculos muestran la profundidad que usa el modelo en cada activo (máximo dentro del radio de búsqueda). Las celdas secas no se pintan. Se reduce la resolución si la ventana es muy grande. Periodo de retorno (años); Mostrar el mapa de inundación (raster) alrededor de cada activo; Radio del mapa alrededor de cada activo (km). Calcula primero en la pestaña Climate VaR para ver estas vistas en los mapas.

Relacionadas: `fuente.giri`, `met.flood`

<details><summary>EN / PT</summary>

**EN** · Geovisor › What do you want to see: Flood exposure (GIRI). GIRI flood depth raster (m) in a window around each asset, for the chosen climate and return period; in the mix mode it combines rcp26 and rcp85 as the calculation does. The circles show the depth the model uses at each asset (maximum within the search radius). Dry cells are not painted. The resolution is reduced if the window is very large. Return period (years); Show the flood map (raster) around each asset; Radius of the map around each asset (km). Calculate in the Climate VaR tab to see these views on the maps.

**PT** · Geovisor › O que você quer ver: Exposição à inundação (GIRI). Raster de profundidade de inundação GIRI (m) numa janela ao redor de cada ativo, do clima e período de retorno escolhidos; no modo de mistura combina rcp26 e rcp85 como o cálculo. Os círculos mostram a profundidade que o modelo usa em cada ativo (máximo dentro do raio de busca). As células secas não são pintadas. A resolução é reduzida se a janela for muito grande. Período de retorno (anos); Mostrar o mapa de inundação (raster) ao redor de cada ativo; Raio do mapa ao redor de cada ativo (km). Calcule primeiro na aba Climate VaR para ver estas vistas nos mapas.

</details>

- [ ] revisada

## Cómo hacer

### Descargas en Results

`res.descargas` · Resultados › Detalle por activo · 47 palabras

En Results las tablas se pueden descargar como archivos CSV: Portafolio (CSV) (cvar_portafolio.csv); Por activo (CSV) (cvar_por_activo.csv); Horizontes (CSV) (climate_var_horizontes.csv); Año malo (CSV) (climate_var_ano_malo.csv); Portafolio (CSV) (climate_var_portafolio.csv); Por activo (CSV) (climate_var_por_activo.csv); Hoja de supuestos (CSV) (cvar_hoja_de_supuestos.csv). La hoja de supuestos con cada descarga permite reproducir cualquier cifra.

Relacionadas: `met.what-the-user-provides-and-what-is-fixed`

<details><summary>EN / PT</summary>

**EN** · In Results the tables can be downloaded as CSV files: Portfolio (CSV) (cvar_portafolio.csv); By asset (CSV) (cvar_por_activo.csv); Horizons (CSV) (climate_var_horizontes.csv); Bad year (CSV) (climate_var_ano_malo.csv); Portfolio (CSV) (climate_var_portafolio.csv); By asset (CSV) (climate_var_por_activo.csv); Assumptions sheet (CSV) (cvar_hoja_de_supuestos.csv). The assumptions sheet included with each download makes it possible to reproduce any figure.

**PT** · Em Results as tabelas podem ser baixadas como arquivos CSV: Portfólio (CSV) (cvar_portafolio.csv); Por ativo (CSV) (cvar_por_activo.csv); Horizontes (CSV) (climate_var_horizontes.csv); Ano ruim (CSV) (climate_var_ano_malo.csv); Portfólio (CSV) (climate_var_portafolio.csv); Por ativo (CSV) (climate_var_por_activo.csv); Planilha de premissas (CSV) (cvar_hoja_de_supuestos.csv). A planilha de premissas que acompanha cada download permite reproduzir qualquer número.

</details>

- [ ] revisada

### Pestaña Portafolio

`pestana.portfolio` · Bienvenida · Términos y condiciones de uso › Qué puede hacer en cada pestaña · 21 palabras

Pestaña Portafolio: Elija los datos climáticos, suba o cree su portafolio (activos e historial de pérdidas) y vea las primeras estadísticas.

<details><summary>EN / PT</summary>

**EN** · Tab Portfolio: Choose the climate data, upload or create your portfolio (assets and loss history) and see the first statistics.

**PT** · Aba Portfólio: Escolha os dados climáticos, carregue ou crie seu portfólio (ativos e histórico de perdas) e veja as primeiras estatísticas.

</details>

- [ ] revisada

### Pestaña Climate VaR

`pestana.climate-var` · Bienvenida · Términos y condiciones de uso › Qué puede hacer en cada pestaña · 16 palabras

Pestaña Climate VaR: Elija escenarios, horizonte y opciones avanzadas, y calcule el Climate VaR del portafolio.

<details><summary>EN / PT</summary>

**EN** · Tab Climate VaR: Choose scenarios, horizon and advanced options, and calculate the Climate VaR of the portfolio.

**PT** · Aba Climate VaR: Escolha cenários, horizonte e opções avançadas, e calcule o Climate VaR do portfólio.

</details>

- [ ] revisada

### Pestaña Resultados

`pestana.results` · Bienvenida · Términos y condiciones de uso › Qué puede hacer en cada pestaña · 21 palabras

Pestaña Resultados: Lea el Climate VaR, la pérdida en un año malo, la calibración con su historial y descargue las tablas.

<details><summary>EN / PT</summary>

**EN** · Tab Results: Read the Climate VaR, the loss in a bad year, the calibration with your history and download the tables.

**PT** · Aba Resultados: Leia o Climate VaR, a perda em um ano ruim, a calibração com seu histórico e baixe as tabelas.

</details>

- [ ] revisada

### Pestaña Geovisor

`pestana.maps` · Bienvenida · Términos y condiciones de uso › Qué puede hacer en cada pestaña · 17 palabras

Pestaña Geovisor: Mapas 2D y 3D: riesgo por activo, exposición climática CIE y exposición a inundación GIRI.

<details><summary>EN / PT</summary>

**EN** · Tab Geovisor: 2D and 3D maps: risk by asset, CIE climate exposure and GIRI flood exposure.

**PT** · Aba Geovisor: Mapas 2D e 3D: risco por ativo, exposição climática CIE e exposição à inundação GIRI.

</details>

- [ ] revisada

### Pestaña IA y reportes

`pestana.ai` · Bienvenida · Términos y condiciones de uso › Qué puede hacer en cada pestaña · 21 palabras

Pestaña IA y reportes: Consulte a los agentes de IA sobre el riesgo climático de su portafolio y obtenga un reporte.

<details><summary>EN / PT</summary>

**EN** · Tab AI & Reports: Ask the AI agents about the climate risk of your portfolio and get a report.

**PT** · Aba IA e relatórios: Consulte os agentes de IA sobre o risco climático do seu portfólio e obtenha um relatório.

</details>

- [ ] revisada

### Pestaña Guía de usuario y ayuda

`pestana.guide` · Bienvenida · Términos y condiciones de uso › Qué puede hacer en cada pestaña · 15 palabras

Pestaña Guía de usuario y ayuda: Metodología, variables, tipologías, estados climáticos y archivos de datos.

<details><summary>EN / PT</summary>

**EN** · Tab User guide & help: Methodology, variables, typologies, climate states and data files.

**PT** · Aba Guia do usuário e ajuda: Metodologia, variáveis, tipologias, estados climáticos e arquivos de dados.

</details>

- [ ] revisada

### Recorrido guiado

`como.00-guided-tour` · Guided tour › Recorrido guiado · 40 palabras

Portafolio › Recorrido guiado: Vamos a hacer juntos el ejemplo completo: armar el portafolio, calcular el Climate VaR, leer los resultados, ver los mapas, consultar a la IA y encontrar ayuda. Use Siguiente y Atrás; puede salir en cualquier momento.

<details><summary>EN / PT</summary>

**EN** · Portfolio › Guided tour: We will do the complete example together: build the portfolio, calculate the Climate VaR, read the results, look at the maps, ask the AI and find help. Use Next and Back; you can leave at any moment.

**PT** · Portfólio › Tour guiado: Vamos fazer juntos o exemplo completo: montar o portfólio, calcular o Climate VaR, ler os resultados, ver os mapas, consultar a IA e encontrar ajuda. Use Próximo e Voltar; você pode sair a qualquer momento.

</details>

- [ ] revisada

### Datos climáticos

`como.01-climate-data` · Guided tour › 1 · Datos climáticos · 29 palabras

Portafolio › Datos climáticos: Elija la fuente de datos y la variable climática. Alimentan las primeras estadísticas del portafolio. Los escenarios se eligen después, en la pestaña Climate VaR.

<details><summary>EN / PT</summary>

**EN** · Portfolio › Climate data: Choose the data source and the climate variable. They feed the first statistics of the portfolio. The scenarios are chosen later, in the Climate VaR tab.

**PT** · Portfólio › Dados climáticos: Escolha a fonte de dados e a variável climática. Elas alimentam as primeiras estatísticas do portfólio. Os cenários são escolhidos depois, na aba Climate VaR.

</details>

- [ ] revisada

### Suba su portafolio

`como.02-upload-your-portfolio` · Guided tour › 2 · Suba su portafolio · 46 palabras

Portafolio › Suba su portafolio: Descargue las dos plantillas, llénelas en Excel y súbalas: los activos (ubicación, tipología, valor de reposición, ingresos anuales…) y, si la tiene, el historial de pérdidas, que calibra el modelo. Para este recorrido, cargue el ejemplo (7 plantas y su historial).

<details><summary>EN / PT</summary>

**EN** · Portfolio › Upload your portfolio: Download the two templates, fill them in Excel and upload them: the assets (location, typology, replacement value, annual revenue…) and, optionally, the loss history, which calibrates the model. For this tour, load the example (7 plants and their history).

**PT** · Portfólio › Carregue seu portfólio: Baixe os dois modelos, preencha no Excel e carregue: os ativos (localização, tipologia, valor de reposição, receita anual…) e, se tiver, o histórico de perdas, que calibra o modelo. Para este tour, carregue o exemplo (7 plantas e seu histórico).

</details>

- [ ] revisada

### O créelo a mano

`como.03-or-create-it-by-hand` · Guided tour › 3 · O créelo a mano · 38 palabras

Portafolio › O créelo a mano: En Datos manuales puede agregar activos uno por uno, con los mismos campos de la plantilla, y agregar pérdidas del historial. Todo lo que sube o crea se muestra en estos paneles.

<details><summary>EN / PT</summary>

**EN** · Portfolio › Or create it by hand: In Manual data you can add assets one by one, with the same fields of the template, and add losses of the history. Everything you upload or create is shown in these panels.

**PT** · Portfólio › Ou crie à mão: Em Dados manuais você pode adicionar ativos um a um, com os mesmos campos do modelo, e adicionar perdas do histórico. Tudo o que você carrega ou cria aparece nestes painéis.

</details>

- [ ] revisada

### Métricas del portafolio

`como.04-portfolio-metrics` · Guided tour › 4 · Métricas del portafolio · 29 palabras

Portafolio › Métricas del portafolio: Una primera mirada a sus activos con la variable climática elegida: promedios, los activos más expuestos y más resilientes, y una comparación entre activos.

<details><summary>EN / PT</summary>

**EN** · Portfolio › Portfolio metrics: A first look at your assets with the chosen climate variable: averages, the most exposed and most resilient assets, and a comparison between assets.

**PT** · Portfólio › Métricas do portfólio: Um primeiro olhar sobre seus ativos com a variável climática escolhida: médias, os ativos mais expostos e mais resilientes, e uma comparação entre ativos.

</details>

- [ ] revisada

### Tabla del portafolio

`como.05-portfolio-table` · Guided tour › 5 · Tabla del portafolio · 34 palabras

Portafolio › Tabla del portafolio: Revise sus activos. Doble clic en una celda para editarla; las celdas en rojo faltan o están mal. Cuando todos los activos estén listos para el Climate VaR, continúe.

<details><summary>EN / PT</summary>

**EN** · Portfolio › Portfolio table: Review your assets. Double-click a cell to edit it; cells in red are missing or wrong. When every asset is ready for Climate VaR, continue.

**PT** · Portfólio › Tabela do portfólio: Revise seus ativos. Clique duas vezes numa célula para editá-la; as células em vermelho faltam ou estão erradas. Quando todos os ativos estiverem prontos para o Climate VaR, continue.

</details>

- [ ] revisada

### Climate VaR: su portafolio

`como.06-climate-var-your-portfolio` · Guided tour › 6 · Climate VaR: su portafolio · 25 palabras

Climate VaR › Climate VaR: su portafolio: El cálculo usa el portafolio de la primera pestaña. Aquí ve cuántos activos están listos y la moneda.

<details><summary>EN / PT</summary>

**EN** · Climate VaR › Climate VaR: your portfolio: The calculation uses the portfolio of the first tab. Here you see how many assets are ready and the currency.

**PT** · Climate VaR › Climate VaR: seu portfólio: O cálculo usa o portfólio da primeira aba. Aqui você vê quantos ativos estão prontos e a moeda.

</details>

- [ ] revisada

### Historial de pérdidas

`como.07-loss-history` · Guided tour › 7 · Historial de pérdidas · 34 palabras

Climate VaR › Historial de pérdidas: Si subió un historial, el modelo se calibra con él. Elija si los precios son corrientes o constantes y, por canal, la base histórica o las curvas calibradas.

<details><summary>EN / PT</summary>

**EN** · Climate VaR › Loss history: If you uploaded a history, the model is calibrated with it. Choose whether the prices are current or constant and, by channel, the historical base or the calibrated curves.

**PT** · Climate VaR › Histórico de perdas: Se você carregou um histórico, o modelo é calibrado com ele. Escolha se os preços são correntes ou constantes e, por canal, a base histórica ou as curvas calibradas.

</details>

- [ ] revisada

### Escenarios y horizonte

`como.08-scenarios-and-horizon` · Guided tour › 8 · Escenarios y horizonte · 35 palabras

Climate VaR › Escenarios y horizonte: Elija los niveles de calentamiento y los escenarios NGFS a comparar, la línea base, el horizonte y la tasa de descuento. Los valores del ejemplo son un buen comienzo.

<details><summary>EN / PT</summary>

**EN** · Climate VaR › Scenarios and horizon: Choose the warming levels and the NGFS scenarios to compare, the baseline, the horizon and the discount rate. The example values are a good start.

**PT** · Climate VaR › Cenários e horizonte: Escolha os níveis de aquecimento e os cenários NGFS a comparar, a linha de base, o horizonte e a taxa de desconto. Os valores do exemplo são um bom começo.

</details>

- [ ] revisada

### Calcular

`como.09-calculate` · Guided tour › 9 · Calcular · 26 palabras

Climate VaR › Calcular: Presione Calcular Climate VaR. El servidor simula miles de años de inundación, calor y sequía; suele tardar unos segundos. Cuando termine, continúe.

<details><summary>EN / PT</summary>

**EN** · Climate VaR › Calculate: Press Calculate Climate VaR. The server simulates thousands of years of flood, heat and drought; it usually takes a few seconds. When it finishes, continue.

**PT** · Climate VaR › Calcular: Pressione Calcular Climate VaR. O servidor simula milhares de anos de inundação, calor e seca; costuma levar alguns segundos. Quando terminar, continue.

</details>

- [ ] revisada

### Estado del cálculo

`como.10-status-of-the-calculation` · Guided tour › 10 · Estado del cálculo · 24 palabras

Climate VaR › Estado del cálculo: Aquí ve el avance, los errores si los hay y, sin iniciar sesión, cuántos cálculos le quedan hoy.

<details><summary>EN / PT</summary>

**EN** · Climate VaR › Status of the calculation: Here you see the progress, any error and, without signing in, how many calculations you have left today.

**PT** · Climate VaR › Estado do cálculo: Aqui você vê o progresso, os erros, se houver, e, sem entrar, quantos cálculos ainda tem hoje.

</details>

- [ ] revisada

### Resultados: avisos

`como.11-results-notices` · Guided tour › 11 · Resultados: avisos · 22 palabras

Resultados › Resultados: avisos: Arriba, los avisos: los parámetros son ilustrativos, si el modelo se calibró con su historial y qué revisar.

<details><summary>EN / PT</summary>

**EN** · Results › Results: notices: At the top, the notices: the parameters are illustrative, whether the model was calibrated with your history and what to review.

**PT** · Resultados › Resultados: avisos: No topo, os avisos: os parâmetros são ilustrativos, se o modelo foi calibrado com seu histórico e o que revisar.

</details>

- [ ] revisada

### El Climate VaR

`como.12-the-climate-var` · Guided tour › 12 · El Climate VaR · 41 palabras

Resultados › El Climate VaR: Una caja por escenario: el valor presente de las pérdidas por clima hasta el horizonte, en moneda y como % del portafolio. La barra separa la pérdida de hoy mantenida de lo que agrega el clima.

<details><summary>EN / PT</summary>

**EN** · Results › The Climate VaR: One box per scenario: the present value of the climate losses up to the horizon, in currency and as % of the portfolio. The bar separates today’s loss maintained from what the climate adds.

**PT** · Resultados › O Climate VaR: Uma caixa por cenário: o valor presente das perdas climáticas até o horizonte, em moeda e como % do portfólio. A barra separa a perda de hoje mantida do que o clima acrescenta.

</details>

- [ ] revisada

### Pérdida en un año

`como.13-loss-in-one-year` · Guided tour › 13 · Pérdida en un año · 42 palabras

Resultados › Pérdida en un año: Para cada clima: la pérdida esperada anual, la pérdida de un año malo (1 de cada 20) y el promedio de los años malos, con la curva de excedencia y el reparto por amenaza y activo.

<details><summary>EN / PT</summary>

**EN** · Results › Loss in one year: For each climate: the expected annual loss, the loss of a bad year (1 in 20) and the average of the bad years, with the exceedance curve and the split by hazard and asset.

**PT** · Resultados › Perda em um ano: Para cada clima: a perda anual esperada, a perda de um ano ruim (1 em 20) e a média dos anos ruins, com a curva de excedência e a divisão por ameaça e ativo.

</details>

- [ ] revisada

### Descargas

`como.14-downloads` · Guided tour › 14 · Descargas · 17 palabras

Resultados › Descargas: Descargue las tablas (CSV), incluida la hoja de supuestos, que permite reproducir cualquier cifra.

<details><summary>EN / PT</summary>

**EN** · Results › Downloads: Download the tables (CSV), including the assumptions sheet, which allows reproducing every figure.

**PT** · Resultados › Downloads: Baixe as tabelas (CSV), incluindo a planilha de premissas, que permite reproduzir qualquer número.

</details>

- [ ] revisada

### Geovisor: qué ver

`como.15-geovisor-what-to-see` · Guided tour › 15 · Geovisor: qué ver · 31 palabras

Geovisor › Geovisor: qué ver: Elija la vista — riesgo por activo, exposición climática CIE o exposición a inundación GIRI — y el clima. Los dos mapas cambian a la vez.

<details><summary>EN / PT</summary>

**EN** · Geovisor › Geovisor: what to see: Choose the view — risk by asset, CIE climate exposure or GIRI flood exposure — and the climate. Both maps change together.

**PT** · Geovisor › Geovisor: o que ver: Escolha a vista — risco por ativo, exposição climática CIE ou exposição à inundação GIRI — e o clima. Os dois mapas mudam juntos.

</details>

- [ ] revisada

### Mapa 2D

`como.16-2d-map` · Guided tour › 16 · Mapa 2D · 32 palabras

Geovisor › Mapa 2D: El tamaño y el color muestran el peso de cada activo. Haga clic en un círculo o una celda para ver su detalle; la leyenda explica los colores.

<details><summary>EN / PT</summary>

**EN** · Geovisor › 2D map: Size and colour show each asset’s weight. Click a circle or a cell to see its detail; the legend explains the colours.

**PT** · Geovisor › Mapa 2D: O tamanho e a cor mostram o peso de cada ativo. Clique num círculo ou numa célula para ver o detalhe; a legenda explica as cores.

</details>

- [ ] revisada

### Mapa 3D

`como.17-3d-map` · Guided tour › 17 · Mapa 3D · 27 palabras

Geovisor › Mapa 3D: La misma vista sobre un globo con relieve. Con GIRI, acérquese a un activo para ver el mapa de inundación a su alrededor.

<details><summary>EN / PT</summary>

**EN** · Geovisor › 3D map: The same view on a globe with terrain. With GIRI, zoom in on an asset to see the flood map around it.

**PT** · Geovisor › Mapa 3D: A mesma vista sobre um globo com relevo. Com GIRI, aproxime-se de um ativo para ver o mapa de inundação ao seu redor.

</details>

- [ ] revisada

### Herramientas del mapa

`como.18-map-tools` · Guided tour › 18 · Herramientas del mapa · 26 palabras

Geovisor › Herramientas del mapa: Busque lugares, muévase entre los activos, cambie el mapa base y use las herramientas de análisis: punto, rectángulo, lazo y medir.

<details><summary>EN / PT</summary>

**EN** · Geovisor › Map tools: Search places, move between the assets, change the basemap and use the analysis tools: point, rectangle, lasso and measure.

**PT** · Geovisor › Ferramentas do mapa: Pesquise lugares, mova-se entre os ativos, troque o mapa base e use as ferramentas de análise: ponto, retângulo, laço e medir.

</details>

- [ ] revisada

### IA y reportes

`como.19-ai-reports` · Guided tour › 19 · IA y reportes · 36 palabras

IA y reportes › IA y reportes: Cuatro agentes de IA trabajan en orden: selección de los datos, evaluación del riesgo, respuesta y reporte, y entrega y retroalimentación. Responden con su portafolio y los datos climáticos.

<details><summary>EN / PT</summary>

**EN** · AI & Reports › AI & Reports: Four AI agents work in order: selection of the data, risk assessment, response and report, and delivery and feedback. They answer with your portfolio and climate data.

**PT** · IA e relatórios › IA e relatórios: Quatro agentes de IA trabalham em ordem: seleção dos dados, avaliação do risco, resposta e relatório, e entrega e feedback. Respondem com seu portfólio e os dados climáticos.

</details>

- [ ] revisada

### Haga una pregunta

`como.20-ask-a-question` · Guided tour › 20 · Haga una pregunta · 27 palabras

IA y reportes › Haga una pregunta: Escriba su pregunta con sus palabras, por ejemplo: “¿Qué planta está más expuesta al calor en 2050?”, y presione Enviar.

<details><summary>EN / PT</summary>

**EN** · AI & Reports › Ask a question: Write your question in plain words, for example: “Which plant is most exposed to heat in 2050?”, and press Send.

**PT** · IA e relatórios › Faça uma pergunta: Escreva sua pergunta com suas palavras, por exemplo: “Qual planta está mais exposta ao calor em 2050?”, e pressione Enviar.

</details>

- [ ] revisada

### Guía de usuario y ayuda

`como.21-user-guide-help` · Guided tour › 21 · Guía de usuario y ayuda · 35 palabras

Guía de usuario y ayuda › Guía de usuario y ayuda: Si todavía le quedan dudas: cómo se calcula, qué variables entran en la pérdida, las tipologías, los estados climáticos y los archivos de datos.

<details><summary>EN / PT</summary>

**EN** · User guide & help › User guide & help: If you still have questions: how it is calculated, which variables enter the loss, the typologies, the climate states and the data files.

**PT** · Guia do usuário e ajuda › Guia do usuário e ajuda: Se ainda tiver dúvidas: como é calculado, quais variáveis entram na perda, as tipologias, os estados climáticos e os arquivos de dados.

</details>

- [ ] revisada

### Recorrido terminado

`como.22-tour-completed` · Guided tour › Recorrido terminado · 24 palabras

Guía de usuario y ayuda › Recorrido terminado: Ya hizo el ejemplo completo. Ahora pruébelo con su propio portafolio: empiece en la pestaña Portafolio.

<details><summary>EN / PT</summary>

**EN** · User guide & help › Tour completed: You have done the complete example. Now try it with your own portfolio: start in the Portfolio tab.

**PT** · Guia do usuário e ajuda › Tour concluído: Você fez o exemplo completo. Agora experimente com seu próprio portfólio: comece na aba Portfólio.

</details>

- [ ] revisada

### Guardar su trabajo

`como.sesion` · Climate VaR › Sesión iniciada · 81 palabras

Sin iniciar sesión no se guarda nada: el portafolio, el cálculo, los resultados y la conversación con la IA se pierden al recargar o cerrar la página. Con sesión iniciada (por ahora, solo personal de SEI) los cálculos se guardan en la cuenta. Sesión iniciada: Sus cálculos se guardan en su cuenta y siguen en el servidor aunque cierre la página. Sus cálculos guardados: Abrir, Renombrar, Borrar. Mismas entradas que un cálculo guardado: se reusaron sus resultados (no se recalculó nada).

<details><summary>EN / PT</summary>

**EN** · Without signing in nothing is saved: the portfolio, the calculation, the results and the conversation with the AI are lost when the page is reloaded or closed. When signed in (currently SEI staff only), the calculations are saved in the account. Signed in: Your calculations are saved in your account and keep running on the server even if you close the page. Your saved calculations: Open, Rename, Delete. Same inputs as a saved calculation: its results were reused (nothing was recalculated).

**PT** · Sem entrar não se salva nada: o portfólio, o cálculo, os resultados e a conversa com a IA se perdem ao recarregar ou fechar a página. Com a sessão iniciada (por enquanto, apenas equipe do SEI) os cálculos ficam salvos na conta. Sessão iniciada: Seus cálculos ficam salvos na sua conta e continuam no servidor mesmo se você fechar a página. Seus cálculos salvos: Abrir, Renomear, Apagar. Mesmas entradas de um cálculo salvo: seus resultados foram reutilizados (nada foi recalculado).

</details>

- [ ] revisada

## Términos y límites

### Términos y condiciones

`general.terminos` · Bienvenida · Términos y condiciones de uso · 58 palabras

Términos y condiciones: SEI no se hace responsable de los resultados ni de las decisiones derivadas del uso de los datos o de las combinaciones de capas que se muestran en la plataforma. La plataforma no ofrece asesoría de inversión, financiera ni legal: sus resultados sirven para priorizar y comparar el riesgo físico del clima en los activos.

Relacionadas: `met.limits`

<details><summary>EN / PT</summary>

**EN** · Terms and conditions: SEI is not responsible for the results and/or decisions derived from the use of data or combinations of layers displayed on the platform. The platform does not provide investment, financial or legal advice: its results serve to prioritise and compare the physical climate risk of the assets.

**PT** · Termos e condições: O SEI não se responsabiliza pelos resultados nem pelas decisões derivadas do uso dos dados ou das combinações de camadas exibidas na plataforma. A plataforma não oferece assessoria de investimento, financeira nem jurídica: seus resultados servem para priorizar e comparar o risco físico do clima nos ativos.

</details>

- [ ] revisada
