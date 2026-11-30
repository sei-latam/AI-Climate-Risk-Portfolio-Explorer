# ============================================================
# CLIMATE RISK PORTFOLIO EXPLORER - Modulo Climate VaR (proxy)
# SEI Latinoamerica
#
# Archivo unico: motor de calculo + interfaz.
# Como correrla (RStudio): abrir este archivo y presionar "Run App",
# o en la consola:  shiny::runApp("ruta/a/esta/carpeta")
#
# Datos:
#   - Amenazas CIE v2: se descargan en vivo de la API de Climate Analytics
#     (por nivel de calentamiento o por escenario NGFS + anio) y se guardan en cache.
#   - Inundacion GIRI: GeoTIFF locales en <carpeta>/flood_giri_colombia/<rcp>/
#
# Paquetes: shiny, bslib, DT, ggplot2, dplyr, tidyr, scales, terra, httr, leaflet
# ============================================================

suppressPackageStartupMessages({
  library(shiny)
  library(bslib)
  library(DT)
  library(ggplot2)
  library(scales)
  library(terra)
  library(dplyr)
  library(tidyr)
  library(httr)
})

# ============================================================
# PARTE 1: MOTOR DE CALCULO
# ============================================================

# ------------------------------------------------------------
# 0. CONFIGURACION BASE
# ------------------------------------------------------------

CIE_BASE <- Sys.getenv("CIE_API_BASE", "https://cie-api-v2.climateanalytics.org/api/geo-data/")

# Variables CIE que generan perdida: una por mecanismo, sin solapes
CIE_VARS_MODELO <- c("labour-productivity-loss", "spei_gamma_12", "wsi")
# Variables CIE de contexto (mapas y tablas; no suman perdida, ver ROLES_VARIABLES)
CIE_VARS_CONTEXTO <- c("TXx", "HI-danger", "wet_bulb_temperature", "spei_gamma_12_min",
                       "consecutive_dry_days", "fwixd", "tasAdjust", "prAdjust",
                       "rx5day", "rx1day", "dis")
CIE_VARS <- c(CIE_VARS_MODELO, CIE_VARS_CONTEXTO)

# Canales de perdida (amenazas) del Climate VaR agregado: tres canales, un mecanismo cada uno
AMENAZAS <- c(inundacion = "Inundación", calor = "Calor (productividad laboral)",
              sequia = "Sequía y agua")

# Que hace cada variable en el modelo (regla: cada variable alimenta como maximo un canal)
ROLES_VARIABLES <- data.frame(
  variable = c("Inundación GIRI (RP 25 a 500)",
               "labour-productivity-loss",
               "spei_gamma_12 (nivel) y wsi (vulnerabilidad)",
               "TXx, HI-danger, wet_bulb_temperature",
               "consecutive_dry_days, spei_gamma_12_min",
               "rx5day, rx1day",
               "fwixd",
               "tasAdjust, prAdjust",
               "dis (caudal de ríos, cambio %)"),
  rol = c(rep("Genera pérdida", 3), rep("Solo contexto", 5), "Mueve la inundación en el tiempo"),
  canal_o_motivo = c(
    "Inundación: daño directo (curva profundidad-daño por tipología) e interrupción. CIE no trae daño por inundación; GIRI es la única fuente.",
    "Calor: ingresos x intensidad laboral x pérdida de productividad (%). Ya integra temperatura y humedad (Foster et al. 2021).",
    "Sequía y agua: SPEI define qué tan seco es el año; WSI (demanda/oferta de agua) modula cuánto duele. Ingresos x dependencia de agua x WSI x severidad por SPEI.",
    "Son los insumos de la productividad laboral. Sumarlos duplicaría el calor.",
    "Miden el mismo déficit de agua que el SPEI. Sumarlos duplicaría la sequía.",
    "CIE los entrega como cambio relativo (%), no en mm, así que no sirven para un umbral absoluto. Además se solapan con la inundación.",
    "Incendio: no hay función de daño estándar por tipología todavía. Módulo candidato.",
    "Promedios climáticos sin función de daño.",
    "Inundación en el tiempo: solo se usa en el modo caudal, donde el cambio relativo del caudal (frente a la línea base) mueve el período de retorno de las profundidades de GIRI. No genera daño por sí solo."),
  stringsAsFactors = FALSE)

# Parametros del modelo (todos quedan en la hoja de supuestos)
params_default <- function() list(
  alpha = 0.95, n_sim = 20000,
  rho = 0.5,               # correlacion espacial de eventos de inundacion
  rp_cero = 5,             # periodo de retorno bajo el cual no hay dano
  inund_modo = "mezcla",    # "mezcla": interpola rcp26 y rcp85 de GIRI segun el calentamiento; "caudal": un archivo de referencia y el caudal CIE mueve la frecuencia; "archivo": rcp26 o rcp85 segun el clima
  wl_rcp26 = 2.0, wl_rcp85 = 3.0,   # calentamiento (C) que representa cada archivo GIRI; entre ambos se interpola
  rcp_ref = "rcp26",         # archivo GIRI de referencia en modo caudal
  cv_caudal = 0.5,         # variabilidad de los maximos anuales de caudal (Gumbel) para convertir cambio de caudal en cambio de periodo de retorno
  unidad = "auto", radio_m = 250,
  # Calor
  cv_calor = 0.30,         # variabilidad anual de la productividad laboral (CV)
  # Sequia y agua (SPEI define el nivel de sequia del ano; WSI modula la vulnerabilidad)
  sd_spei = 1.0,           # desviacion estandar anual del SPEI (estandarizado por construccion)
  spei_inicio = -1.0,      # SPEI donde empieza la perdida (sequia moderada, McKee)
  spei_max = -2.5,         # SPEI donde la perdida es maxima (sequia muy extrema)
  perdida_max_sequia = 0.15,  # fraccion de ingresos dependientes de agua perdida en sequia maxima
  wsi_ref = 0.4,           # WSI de estres alto (umbral de CIE y Aqueduct)
  wsi_min = 0.25, wsi_max = 2.0,   # limites del multiplicador de vulnerabilidad WSI/wsi_ref
  rho_clima = 0.70,        # correlacion espacial de calor y sequia entre activos
  lambda_calor_sequia = 0.50,  # correlacion entre calor y sequia (tipo El Nino)
  # Calibracion con historial de la empresa (opcional)
  # Climate VaR: valor presente de las perdidas entre el ano base y el horizonte
  tasa_descuento = 0.05, anio_base = 2026L, anio_horizonte = 2050L,
  k_credibilidad = 10,     # anos de historia que pesan 50% (peso = N / (N + k))
  factor_min = 0.25, factor_max = 4,  # limites del factor de ajuste por canal
  inflacion_historial = 0  # inflacion anual promedio para llevar el historial a pesos de hoy (0 = ya esta en pesos constantes)
)

ESCENARIOS_NGFS <- c(
  "NGFS politicas actuales (h_cpol)" = "h_cpol",
  "NGFS politicas actuales, alta respuesta (h_cpol_high_impact)" = "h_cpol_high_impact",
  "NGFS cero neto 2050 (o_1p5c)" = "o_1p5c",
  "NGFS bajo 2 C (o_2c)" = "o_2c",
  "NGFS NDC (h_ndc)" = "h_ndc",
  "NGFS transicion retrasada (d_delfrag)" = "d_delfrag",
  "NGFS mundo fragmentado (d_strain)" = "d_strain",
  "NGFS baja demanda (o_lowdem)" = "o_lowdem",
  "CAT politicas actuales (cat_current)" = "cat_current"
)

RP_GIRI <- c(25, 50, 100, 500)

RUTA_DEFECTO <- paste0(
  "C:/Users/JuanSebastiánHerrera/SEI/Transiciones sostenibles - Documents/",
  "Finanzas sostenibles/02. Proyectos SEI/Herramienta de Riegos/ClimateExplorerData"
)

# ------------------------------------------------------------
# 1. ESTADOS CLIMATICOS (nivel de calentamiento O escenario + anio)
#    Cada estado necesita un RCP de GIRI para la inundacion (editable en la app).
# ------------------------------------------------------------

rcp_defecto <- function(tipo, wl, escenario) {
  if (tipo == "wl") return(if (wl <= 2.0) "rcp26" else "rcp85")
  if (escenario %in% c("o_1p5c", "o_2c")) "rcp26" else "rcp85"
}

definir_estados <- function(wls = character(0), escenarios = character(0),
                            anios = character(0), rcp_user = character(0)) {
  filas <- list()
  for (w in as.numeric(wls)) {
    filas[[length(filas) + 1]] <- data.frame(
      estado = paste0("wl", gsub("\\.", "p", format(w, nsmall = 1))),
      etiqueta = paste0(format(w, nsmall = 1), " C"),
      tipo = "wl", wl = w, escenario = NA_character_, anio = NA_integer_,
      rcp = rcp_defecto("wl", w, NA), stringsAsFactors = FALSE)
  }
  for (e in escenarios) for (a in as.integer(anios)) {
    filas[[length(filas) + 1]] <- data.frame(
      estado = paste0(e, "_", a), etiqueta = paste0(e, " ", a),
      tipo = "escenario", wl = NA_real_, escenario = e, anio = a,
      rcp = rcp_defecto("escenario", NA, e), stringsAsFactors = FALSE)
  }
  d <- bind_rows(filas)
  if (nrow(d) && length(rcp_user)) {
    i <- match(names(rcp_user), d$estado)
    ok <- !is.na(i)
    d$rcp[i[ok]] <- unname(rcp_user[ok])
  }
  d
}

# ------------------------------------------------------------
# 2. TIPOLOGIAS DE ACTIVO (parametros ILUSTRATIVOS, editables)
#    dano_X = razon de dano (0-1) a profundidad de inundacion X metros.
#    Reemplazar por curvas calibradas (JRC Huizinga, HAZUS, ingeniero V2).
# ------------------------------------------------------------

tipologias_default <- function() {
  data.frame(
    tipologia = c("industrial_manufactura", "planta_procesamiento",
                  "energia_utilities", "comercial_oficinas",
                  "residencial", "transporte_logistica",
                  "infraestructura_publica", "agroindustria"),
    descripcion = c("Industrial / manufactura", "Plantas de produccion y procesamiento",
                    "Energia y utilities", "Comercial / oficinas / retail",
                    "Residencial / edificios", "Transporte y logistica",
                    "Infraestructura publica y servicios", "Agricultura y agroindustria"),
    dano_0.5 = c(0.10, 0.08, 0.06, 0.12, 0.15, 0.08, 0.05, 0.20),
    dano_1   = c(0.22, 0.17, 0.12, 0.25, 0.30, 0.16, 0.10, 0.40),
    dano_2   = c(0.40, 0.32, 0.25, 0.45, 0.50, 0.30, 0.20, 0.65),
    dano_3   = c(0.55, 0.45, 0.38, 0.60, 0.65, 0.42, 0.30, 0.80),
    dano_5   = c(0.75, 0.65, 0.55, 0.80, 0.85, 0.60, 0.45, 0.95),
    max_dias_interrupcion = c(60, 45, 40, 30, 0, 25, 30, 90),
    intensidad_laboral    = c(0.30, 0.20, 0.10, 0.45, 0.00, 0.35, 0.40, 0.55),
    dependencia_agua      = c(0.40, 0.60, 0.50, 0.15, 0.00, 0.10, 0.30, 0.90),
    stringsAsFactors = FALSE
  )
}

PARAMS_VERSION <- "defaults-ilustrativos-0.2"

# Campos descriptivos por activo: NO entran al calculo. Sirven para priorizar que datos recolectar
# antes de modelar vulnerabilidad por activo (fase 2).
DESC_COLS <- c("pisos", "sotano", "altura_primer_piso_m", "medidas_proteccion", "dias_parada_estimados")
DESC_NUM  <- c("pisos", "altura_primer_piso_m", "dias_parada_estimados")
# Columnas de versiones anteriores que ya no se usan (la vulnerabilidad queda fija por tipologia)
COLS_IGNORADAS <- c("intensidad_laboral", "dependencia_agua", "max_dias_interrupcion")

# Carga los parametros por tipologia: si existe parametros_tipologias.csv junto a la app lo usa
# (lo mantiene el equipo tecnico); si no, usa los defaults internos.
cargar_tipologias <- function(archivo = "parametros_tipologias.csv") {
  d <- tipologias_default(); fuente <- "defaults internos (ilustrativos)"
  if (file.exists(archivo)) {
    x <- tryCatch(read.csv(archivo, stringsAsFactors = FALSE, fileEncoding = "UTF-8"), error = function(e) NULL)
    ok <- !is.null(x) && all(names(d) %in% names(x)) && nrow(x) > 0 &&
      all(vapply(x[setdiff(names(d), c("tipologia", "descripcion"))], is.numeric, logical(1)))
    if (ok) { d <- x[, names(d)]; fuente <- paste0(archivo, " (modificado ", format(file.mtime(archivo), "%Y-%m-%d"), ")") }
  }
  attr(d, "fuente") <- fuente
  attr(d, "aviso") <- if (file.exists(archivo) && !grepl("^parametros", fuente))
    paste0(archivo, " no tiene todas las columnas esperadas (", paste(names(d), collapse = ", "),
           "); se usaron los valores internos.") else NA_character_
  d
}

# Acepta el codigo de la tipologia o su descripcion, sin importar mayusculas
normalizar_tip <- function(x, tipologias) {
  k <- tolower(trimws(as.character(x)))
  i <- match(k, tolower(tipologias$tipologia))
  j <- match(k, tolower(tipologias$descripcion))
  i[is.na(i)] <- j[is.na(i)]
  ifelse(is.na(i), as.character(x), tipologias$tipologia[i])
}

asegurar_cols_activos <- function(d) {
  if (!"anio_inicio" %in% names(d)) d$anio_inicio <- NA_real_
  for (cc in DESC_COLS) if (!cc %in% names(d)) d[[cc]] <- if (cc %in% DESC_NUM) NA_real_ else NA_character_
  d
}

# Ejemplo ILUSTRATIVO: las 7 plantas de tu script, con valores inventados.
activos_ejemplo <- function() {
  asegurar_cols_activos(data.frame(
    activo = c("Planta Cartagena", "Planta Cairo", "Planta Nare", "Planta Rioclaro",
               "Planta Sogamoso", "Planta Tolu", "Planta Yumbo"),
    lat = c(10.336597, 5.865301, 6.218793, 5.867073, 5.762965, 9.471250, 3.562625),
    lon = c(-75.504036, -75.533499, -74.572677, -74.851288, -72.888826, -75.466215, -76.488304),
    tipologia = "planta_procesamiento",
    valor_reposicion = c(900000, 700000, 1200000, 1000000, 650000, 450000, 800000),
    ingresos_anuales = c(400000, 300000, 550000, 450000, 280000, 200000, 350000),
    stringsAsFactors = FALSE
  ))
}

# Parametros por activo = los de su tipologia (fijos)
parametros_activos <- function(activos, tipologias) {
  tp <- tipologias[match(activos$tipologia, tipologias$tipologia), ]
  ap <- activos
  for (cc in setdiff(names(tp), c("tipologia", "descripcion"))) ap[[cc]] <- tp[[cc]]
  ap
}

# ------------------------------------------------------------
# 3. LECTURA Y VALIDACION
# ------------------------------------------------------------

validar_activos <- function(df, tipologias) {
  req <- c("activo", "lat", "lon", "tipologia", "valor_reposicion", "ingresos_anuales")
  faltan <- setdiff(req, names(df))
  if (length(faltan)) stop("Faltan columnas en activos: ", paste(faltan, collapse = ", "))
  ign <- intersect(COLS_IGNORADAS, names(df))
  df <- df[, setdiff(names(df), COLS_IGNORADAS), drop = FALSE]
  df <- asegurar_cols_activos(df)
  df <- df %>%
    mutate(across(c(lat, lon, valor_reposicion, ingresos_anuales, anio_inicio, all_of(DESC_NUM)), as.numeric),
           across(all_of(setdiff(DESC_COLS, DESC_NUM)), as.character),
           activo = as.character(activo),
           tipologia = normalizar_tip(tipologia, tipologias))
  if (anyNA(df[req])) stop("Hay valores vacios o no numericos en activos (lat, lon, valor_reposicion, ingresos_anuales, tipologia).")
  if (any(abs(df$lat) > 90 | abs(df$lon) > 180)) stop("Coordenadas fuera de rango (lat/lon).")
  if (any(df$valor_reposicion < 0 | df$ingresos_anuales < 0)) stop("Costo de reposicion e ingresos no pueden ser negativos.")
  if (anyDuplicated(df$activo)) stop("Hay nombres de activo repetidos; cada activo debe tener un nombre unico.")
  malas <- !df$tipologia %in% tipologias$tipologia
  if (any(malas))
    stop("Tipologia no reconocida en: ", paste(df$activo[malas], collapse = ", "),
         ". Valores validos: ", paste(tipologias$tipologia, collapse = ", "))
  if (any(df$pisos < 0 | df$altura_primer_piso_m < 0 | df$dias_parada_estimados < 0 |
          df$dias_parada_estimados > 365, na.rm = TRUE))
    stop("pisos, altura_primer_piso_m y dias_parada_estimados no pueden ser negativos (dias hasta 365).")
  if (any(df$anio_inicio < 1900 | df$anio_inicio > 2100, na.rm = TRUE))
    stop("anio_inicio debe ser un año entre 1900 y 2100 (déjalo vacío si el activo existía en todo el historial).")
  attr(df, "ignoradas") <- ign
  df
}

ruta_giri <- function(root, rcp, rp) {
  file.path(root, "flood_giri_colombia", rcp, paste0("flood_", rcp, "_RP", rp, ".tif"))
}

inventario_giri <- function(root, estados) {
  rcps <- unique(c(estados$rcp, "rcp26", "rcp85"))
  gi <- expand.grid(rcp = rcps, rp = RP_GIRI, stringsAsFactors = FALSE)
  gi$archivo <- mapply(ruta_giri, root, gi$rcp, gi$rp)
  gi$existe <- file.exists(gi$archivo)
  gi
}

# ------------------------------------------------------------
# 4. API CIE v2: descarga con cache, parseo y extraccion
# ------------------------------------------------------------

cie_url <- function(var, est, agg = "gdp", season = "annual") {
  q <- c(iso = "COL", var = var, season = season, format = "csv")
  if (!is.na(agg) && nzchar(agg)) q[["aggregation_spatial"]] <- agg
  if (est$tipo == "wl") {
    q[["warming_levels"]] <- format(est$wl, nsmall = 1)
  } else {
    q[["scenarios"]] <- est$escenario
    q[["years"]] <- as.character(est$anio)
  }
  paste0(CIE_BASE, "?",
         paste0(names(q), "=", vapply(q, utils::URLencode, "", reserved = TRUE), collapse = "&"))
}

# Descarga (o lee de cache). Devuelve list(texto, fuente, ok, error, url).
cie_descargar <- function(var, est, agg, cache_dir, refrescar = FALSE) {
  nombre <- gsub("[^A-Za-z0-9_.-]", "_", paste0("cie_", var, "_", est$estado, "_", agg, ".csv"))
  f <- file.path(cache_dir, nombre)
  url <- cie_url(var, est, agg)
  if (!refrescar && file.exists(f)) {
    return(list(texto = paste(readLines(f, warn = FALSE, encoding = "UTF-8"), collapse = "\n"),
                fuente = "cache", ok = TRUE, error = NA_character_, url = url))
  }
  intentar <- function(u) {
    for (k in 1:3) {
      r <- tryCatch(GET(u, timeout(90)), error = function(e) e)
      if (!inherits(r, "error")) {
        if (status_code(r) == 200) return(list(ok = TRUE, texto = content(r, "text", encoding = "UTF-8")))
        if (status_code(r) < 500) return(list(ok = FALSE, error = paste("HTTP", status_code(r))))
      }
      Sys.sleep(1.5 * k)
    }
    list(ok = FALSE, error = if (inherits(r, "error")) conditionMessage(r) else paste("HTTP", status_code(r)))
  }
  r <- intentar(url)
  if (!r$ok && !is.na(agg) && nzchar(agg)) {     # algunas variables no admiten esa ponderacion
    url2 <- cie_url(var, est, agg = NA)
    r2 <- intentar(url2)
    if (r2$ok) { r <- r2; url <- url2 }
  }
  if (r$ok && !any(startsWith(tolower(strsplit(r$texto, "\r?\n")[[1]]), "lat"))) {
    r <- list(ok = FALSE, error = paste("Respuesta sin grilla:", substr(gsub("\\s+", " ", r$texto), 1, 120)))
  }
  if (!r$ok) return(list(texto = NULL, fuente = "api", ok = FALSE, error = r$error, url = url))
  try(writeLines(r$texto, f, useBytes = TRUE), silent = TRUE)
  list(texto = r$texto, fuente = "api", ok = TRUE, error = NA_character_, url = url)
}

# Texto CSV de la API -> data.frame(lat, lon, valor) + nivel de calentamiento reportado
cie_parsear <- function(texto) {
  lineas <- strsplit(texto, "\r?\n")[[1]]
  i_hdr <- which(startsWith(tolower(lineas), "lat"))[1]
  if (is.na(i_hdr)) stop("No encuentro la fila de encabezado de la grilla (lat \\ lon).")
  wl_line <- lineas[startsWith(tolower(lineas), "warming level")][1]
  wl <- if (is.na(wl_line)) NA_real_ else suppressWarnings(as.numeric(sub("^[^,]*,", "", wl_line)))
  df <- read.csv(text = paste(lineas[i_hdr:length(lineas)], collapse = "\n"),
                 header = TRUE, check.names = FALSE, stringsAsFactors = FALSE)
  lon <- suppressWarnings(as.numeric(names(df)[-1]))
  m <- as.matrix(df[, -1, drop = FALSE])
  suppressWarnings(storage.mode(m) <- "numeric")
  g <- data.frame(lat = rep(as.numeric(df[[1]]), times = ncol(m)),
                  lon = rep(lon, each = nrow(m)),
                  valor = as.vector(m))
  g <- g[is.finite(g$valor) & is.finite(g$lat) & is.finite(g$lon), ]
  list(grilla = g, wl_api = wl)
}

# Valor de la celda valida mas cercana a cada activo
cie_en_activos <- function(grilla, activos) {
  if (!nrow(grilla)) return(rep(NA_real_, nrow(activos)))
  vapply(seq_len(nrow(activos)), function(i) {
    dx <- (grilla$lon - activos$lon[i]) * cos(activos$lat[i] * pi / 180)
    dy <- grilla$lat - activos$lat[i]
    grilla$valor[which.min(dx^2 + dy^2)]
  }, numeric(1))
}

# Capa 1: amenazas CIE por activo y estado, descargadas de la API
extraer_exposicion_cie <- function(activos, estados, agg, cache_dir, vars = CIE_VARS,
                                   refrescar = FALSE, progreso = function(msg) invisible(NULL)) {
  expo <- list(); log <- list(); wls <- list(); grillas <- list()
  for (i in seq_len(nrow(estados))) for (v in vars) {
    est <- estados[i, ]
    progreso(sprintf("CIE %s | %s", v, est$etiqueta))
    d <- cie_descargar(v, est, agg, cache_dir, refrescar)
    val <- rep(NA_real_, nrow(activos))
    if (d$ok) {
      p <- tryCatch(cie_parsear(d$texto), error = function(e) { d$ok <<- FALSE; d$error <<- conditionMessage(e); NULL })
      if (!is.null(p)) {
        val <- cie_en_activos(p$grilla, activos)
        grillas[[paste(est$estado, v, sep = "|")]] <- p$grilla
        wls[[length(wls) + 1]] <- data.frame(estado = est$estado, variable = v, wl_api = p$wl_api)
      }
    }
    log[[length(log) + 1]] <- data.frame(estado = est$estado, variable = v, fuente = d$fuente,
                                         ok = d$ok, error = d$error, url = d$url, stringsAsFactors = FALSE)
    expo[[length(expo) + 1]] <- data.frame(activo = activos$activo, estado = est$estado,
                                           variable = v, valor = val, stringsAsFactors = FALSE)
  }
  list(expo = bind_rows(expo), log = bind_rows(log), grillas = grillas,
       wl_api = if (length(wls)) bind_rows(wls) else data.frame(estado = character(), variable = character(), wl_api = numeric()))
}

# ------------------------------------------------------------
# 5. EXTRACCION GIRI (GeoTIFF locales)
# ------------------------------------------------------------

# Estadistico dentro de una ventana cuadrada alrededor del activo. Lee SOLO esa
# ventana del disco (rapido incluso con rasters GIRI enormes).
extraer_puntos <- function(archivo, activos, radio_max_m = NULL, radio_na_m = 0) {
  if (!file.exists(archivo)) return(rep(NA_real_, nrow(activos)))
  r <- rast(archivo)[[1]]
  estadistico_ventana <- function(i, ancho_m, fun) {
    dlat <- ancho_m / 111320
    dlon <- ancho_m / (111320 * cos(activos$lat[i] * pi / 180))
    e <- ext(activos$lon[i] - dlon, activos$lon[i] + dlon,
             activos$lat[i] - dlat, activos$lat[i] + dlat)
    v <- tryCatch({
      e <- terra::intersect(e, ext(r))
      terra::values(terra::crop(r, e, snap = "out"), mat = FALSE)
    }, error = function(err) numeric(0))
    v <- v[is.finite(v)]
    if (length(v)) fun(v) else NA_real_
  }
  n <- nrow(activos)
  if (!is.null(radio_max_m) && radio_max_m > 0) {
    v <- vapply(seq_len(n), estadistico_ventana, numeric(1), ancho_m = radio_max_m, fun = max)
  } else {
    pts <- vect(activos[, c("lon", "lat")], geom = c("lon", "lat"), crs = "EPSG:4326")
    v <- as.numeric(terra::extract(r, pts)[[2]])
  }
  na_idx <- which(is.na(v))
  if (length(na_idx) && radio_na_m > 0) {
    v[na_idx] <- vapply(na_idx, estadistico_ventana, numeric(1), ancho_m = radio_na_m, fun = mean)
  }
  v
}

factor_unidad <- function(unidad) switch(unidad, mm = 1/1000, cm = 1/100, m = 1)

# Profundidad de inundacion (m) por activo, estado y periodo de retorno.
# La unidad (m o mm) se detecta con los valores extraidos en los activos:
# si el maximo supera 50, es casi seguro mm (50 m de inundacion no existe).
extraer_inundacion <- function(activos, root, estados, unidad = "auto", radio_m = 250,
                               progreso = function(msg) invisible(NULL)) {
  crudo <- list()
  cache_rcp <- list()
  leer <- function(rcp, rp) {
    clave <- paste(rcp, rp)
    if (is.null(cache_rcp[[clave]])) {
      progreso(sprintf("GIRI %s RP%d", rcp, rp))
      cache_rcp[[clave]] <<- extraer_puntos(ruta_giri(root, rcp, rp), activos, radio_max_m = radio_m, radio_na_m = 0)
    }
    cache_rcp[[clave]]
  }
  for (i in seq_len(nrow(estados))) for (rp in RP_GIRI) {
    if ("w85" %in% names(estados)) {
      # Mezcla: los archivos solo traen celdas inundadas (vacio = seco = 0). Mas calentamiento no baja la
      # amenaza: la profundidad con rcp85 no puede ser menor que con rcp26 (el ruido entre modelos se descarta).
      d26 <- leer("rcp26", rp); d85 <- leer("rcp85", rp)
      seco <- is.na(d26) & is.na(d85)
      a <- ifelse(is.na(d26), 0, d26); b <- pmax(ifelse(is.na(d85), 0, d85), a)
      prof <- ifelse(seco, NA_real_, (1 - estados$w85[i]) * a + estados$w85[i] * b)
    } else prof <- leer(estados$rcp[i], rp)
    crudo[[length(crudo) + 1]] <- data.frame(
      activo = activos$activo, estado = estados$estado[i], rp = rp,
      profundidad_m = prof, stringsAsFactors = FALSE)
  }
  res <- bind_rows(crudo)
  if (unidad == "auto") {
    mx <- suppressWarnings(max(res$profundidad_m, na.rm = TRUE))
    unidad <- if (is.finite(mx) && mx > 50) "mm" else "m"
  }
  res$profundidad_m <- pmax(res$profundidad_m * factor_unidad(unidad), 0)
  attr(res, "unidad") <- unidad
  res
}

# ------------------------------------------------------------
# 6. FUNCIONES DE DANO Y PERDIDA
# ------------------------------------------------------------

razon_dano <- function(prof_m, fila_tip) {
  x <- c(0, 0.5, 1, 2, 3, 5)
  y <- c(0, fila_tip$dano_0.5, fila_tip$dano_1, fila_tip$dano_2, fila_tip$dano_3, fila_tip$dano_5)
  approx(x, y, xout = prof_m, rule = 2)$y
}

# Perdida por inundacion (directa + interrupcion) por activo y RP.
# 'ap' trae los parametros finales por activo (ver parametros_activos).
perdida_inundacion_rp <- function(ap, inund) {
  d <- inund %>%
    left_join(ap, by = "activo") %>%
    mutate(prof = ifelse(is.na(profundidad_m), 0, profundidad_m))
  d$dano <- 0
  for (a in unique(d$activo)) {
    i <- which(d$activo == a)
    d$dano[i] <- razon_dano(d$prof[i], ap[ap$activo == a, ][1, ])
  }
  d %>%
    mutate(
      perdida_directa = valor_reposicion * dano,
      dias = max_dias_interrupcion * pmin(prof / 2, 1),
      perdida_interrupcion = pmin(ingresos_anuales * dias / 365, ingresos_anuales),
      perdida_inundacion = perdida_directa + perdida_interrupcion
    ) %>%
    select(activo, estado, rp, profundidad_m = prof, perdida_directa,
           perdida_interrupcion, perdida_inundacion)
}

# Insumos de calor y sequia por activo y estado (antes de la variabilidad anual)
#  - calor: perdida base anual = ingresos x intensidad laboral x perdida de productividad
#  - sequia: ingresos expuestos = ingresos x dependencia de agua x multiplicador WSI;
#            spei_mu = SPEI medio del clima elegido (centro de la distribucion anual)
perdida_cronica <- function(ap, expo, pm) {
  w <- expo %>%
    filter(variable %in% CIE_VARS_MODELO) %>%
    pivot_wider(names_from = variable, values_from = valor)
  for (nm in CIE_VARS_MODELO) if (!nm %in% names(w)) w[[nm]] <- NA_real_
  cero <- function(x) ifelse(is.finite(x), x, 0)
  w %>%
    left_join(ap, by = "activo") %>%
    mutate(
      lp = cero(pmin(pmax(`labour-productivity-loss`, 0), 100)) / 100,
      base_calor = ingresos_anuales * intensidad_laboral * lp,
      # WSI faltante = vulnerabilidad neutra (1)
      m_wsi = ifelse(is.finite(wsi),
                     pmin(pmax(pmax(wsi, 0) / pm$wsi_ref, pm$wsi_min), pm$wsi_max), 1),
      ingresos_agua = ingresos_anuales * dependencia_agua * m_wsi,
      spei_mu = cero(spei_gamma_12)
    ) %>%
    select(activo, estado, base_calor, ingresos_agua, spei_mu, m_wsi)
}

# ------------------------------------------------------------
# 7. SIMULACION Y CLIMATE VaR
# ------------------------------------------------------------

# Curva perdida-excedencia de inundacion por activo: puntos (log10 p, perdida).
# Bajo rp_cero no hay dano; sobre RP500 se mantiene la perdida de RP500.
# Un cambio de caudal k (futuro / referencia) vuelve mas frecuentes los eventos: con maximos anuales Gumbel
# (cv = variabilidad), el evento que hoy ocurre cada T anos ocurre cada T' anos.
desplazar_rp <- function(rp, k, cv) {
  if (!is.finite(k) || abs(k - 1) < 1e-9) return(rp)
  a <- cv * sqrt(6) / pi; g <- 0.5772157
  y <- -log(-log(1 - 1 / rp)); z <- (1 + a * (y - g)) / k
  yp <- (z - 1) / a + g
  pexc <- pmin(1 - exp(-exp(-yp)), 0.95)
  1 / pexc
}

interp_perdida <- function(lp_sim, rps, perdidas, rp_cero) {
  lp_nodes <- log10(1 / c(rp_cero, rps))
  l_nodes  <- cummax(c(0, perdidas))
  ord <- order(lp_nodes)
  approx(lp_nodes[ord], l_nodes[ord], xout = lp_sim, rule = 2)$y
}

simular_estado <- function(estado, ap, perd_inund_rp, crono, pm, semilla = 123) {
  set.seed(semilla)
  n_sim <- pm$n_sim; n_a <- nrow(ap); ids <- ap$activo
  pir <- perd_inund_rp %>% filter(estado == !!estado)
  cro <- crono %>% filter(estado == !!estado) %>% arrange(match(activo, ids))
  
  # Inundacion: cuasi-copula gaussiana de un factor (correlacion espacial rho)
  Z <- rnorm(n_sim)
  M_fl <- matrix(0, n_sim, n_a)
  for (j in seq_len(n_a)) {
    e <- rnorm(n_sim)
    u <- pnorm(sqrt(pm$rho) * Z + sqrt(1 - pm$rho) * e)
    p_exc <- pmax(1 - u, 1e-9)
    pj <- pir %>% filter(activo == ids[j]) %>% arrange(rp)
    kq <- if ("k_caudal" %in% names(pj) && is.finite(pj$k_caudal[1])) pj$k_caudal[1] else 1
    M_fl[, j] <- interp_perdida(log10(p_exc), desplazar_rp(pj$rp, kq, pm$cv_caudal), pj$perdida_inundacion,
                                desplazar_rp(pm$rp_cero, kq, pm$cv_caudal))
  }
  
  # Calor y sequia: factor comun W (anos tipo El Nino: calientes y secos) y correlacion
  # espacial rho_clima entre activos.
  lam <- pm$lambda_calor_sequia
  W <- rnorm(n_sim)
  Z_calor <- sqrt(lam) * W + sqrt(1 - lam) * rnorm(n_sim)
  Z_seq   <- sqrt(lam) * W + sqrt(1 - lam) * rnorm(n_sim)
  choque <- function(Zc) {
    e <- matrix(rnorm(n_sim * n_a), n_sim, n_a)
    sqrt(pm$rho_clima) * Zc + sqrt(1 - pm$rho_clima) * e     # N(0,1) por activo
  }
  # Calor: severidad lognormal con media 1 sobre la perdida base de productividad
  sig <- sqrt(log(1 + pm$cv_calor^2))
  S_calor <- exp(sig * choque(Z_calor) - sig^2 / 2)
  # Sequia: SPEI del ano = SPEI medio del clima - sd x choque (choque alto = ano seco).
  # La perdida crece linealmente entre spei_inicio y spei_max.
  spei_t <- sweep(-pm$sd_spei * choque(Z_seq), 2, cro$spei_mu, "+")
  sev <- pmin(pmax((pm$spei_inicio - spei_t) / (pm$spei_inicio - pm$spei_max), 0), 1)
  M <- list(
    inundacion = M_fl,
    calor   = sweep(S_calor, 2, cro$base_calor, "*"),
    sequia  = sweep(sev, 2, cro$ingresos_agua * pm$perdida_max_sequia, "*")
  )
  M$tot <- Reduce(`+`, M[names(AMENAZAS)])
  c(list(estado = estado, ids = ids), M)
}

# Resumen anual: EAL, VaR anual, cola anual (portafolio, por amenaza, por activo)
resumir_estado <- function(sim, activos, alpha = 0.95) {
  L <- rowSums(sim$tot)
  var_a <- as.numeric(quantile(L, alpha, type = 7))
  cola <- L >= var_a
  cvar_a <- mean(L[cola])
  V <- sum(activos$valor_reposicion)
  
  portafolio <- data.frame(
    estado = sim$estado, valor_total = V,
    EAL = mean(L), VaR_anual = var_a, Cola_anual = cvar_a,
    EAL_pct = mean(L) / V * 100, VaR_anual_pct = var_a / V * 100, Cola_anual_pct = cvar_a / V * 100
  )
  Lh <- lapply(names(AMENAZAS), function(h) rowSums(sim[[h]]))
  por_amenaza <- data.frame(
    estado = sim$estado, amenaza = unname(AMENAZAS),
    EAL = vapply(Lh, mean, numeric(1)),
    Cola_aporte = vapply(Lh, function(x) mean(x[cola]), numeric(1)),
    stringsAsFactors = FALSE
  )
  por_activo <- activos %>%
    transmute(activo, tipologia, valor_reposicion, ingresos_anuales,
              estado = sim$estado,
              EAL = colMeans(sim$tot),
              Cola_aporte = colMeans(sim$tot[cola, , drop = FALSE]),
              Cola_aporte_pct_portafolio = Cola_aporte / cvar_a * 100,
              EAL_pct_valor = EAL / valor_reposicion * 100)
  for (h in names(AMENAZAS)) por_activo[[paste0("EAL_", h)]] <- colMeans(sim[[h]])
  list(portafolio = portafolio, por_amenaza = por_amenaza,
       por_activo = por_activo, L = L)
}

curva_excedencia <- function(L, estado, n_puntos = 400) {
  p <- c(seq(0.5, 0.05, length.out = 120), seq(0.05, 0.001, length.out = n_puntos - 120))
  data.frame(estado = estado, prob_excedencia = p,
             perdida = as.numeric(quantile(L, 1 - p, type = 7)))
}

# Hoja de supuestos: todo lo necesario para reproducir y auditar un resultado
construir_supuestos <- function(estados, wl_api, tipologias, ap, params) {
  fila <- function(seccion, elemento, parametro, valor)
    data.frame(seccion = seccion, elemento = elemento, parametro = parametro,
               valor = as.character(valor), stringsAsFactors = FALSE)
  out <- list(
    fila("general", "-", "fecha_calculo", format(Sys.time(), "%Y-%m-%d %H:%M")),
    fila("general", "-", "version_parametros", PARAMS_VERSION),
    fila("general", "-", "fuente_tipologias", attr(tipologias, "fuente")),
    fila("general", "-", "fuente_amenazas_CIE", CIE_BASE),
    fila("general", "-", "fuente_inundacion", "GIRI (archivos locales)"))
  for (n in names(params)) out[[length(out) + 1]] <- fila("modelo", "-", n, params[[n]])
  for (i in seq_len(nrow(estados))) {
    e <- estados[i, ]
    w <- wl_api$wl_api[wl_api$estado == e$estado]
    out[[length(out) + 1]] <- fila("estado", e$estado, "tipo", e$tipo)
    out[[length(out) + 1]] <- fila("estado", e$estado, "nivel_calentamiento_CIE",
                                   if (length(w)) paste(sort(unique(w)), collapse = ",") else "n/d")
    out[[length(out) + 1]] <- fila("estado", e$estado, "rcp_GIRI", e$rcp)
    if ("w85" %in% names(e)) {
      out[[length(out) + 1]] <- fila("estado", e$estado, "calentamiento_usado_inundacion", e$wl_usado)
      out[[length(out) + 1]] <- fila("estado", e$estado, "peso_rcp85_inundacion", round(e$w85, 3))
    }
  }
  pc <- setdiff(names(tipologias), c("tipologia", "descripcion"))
  for (i in seq_len(nrow(tipologias))) for (cc in pc)
    out[[length(out) + 1]] <- fila("tipologia", tipologias$tipologia[i], cc, tipologias[[cc]][i])
  cal <- attr(params, "calibracion")
  if (!is.null(cal)) for (i in seq_len(nrow(cal))) {
    for (cc in c("anos_historia", "anos_efectivos", "perdida_observada_anual", "EAL_modelo_sin_calibrar", "razon_obs_modelo", "credibilidad", "factor_aplicado", "modo_efectivo", "nivel", "incluido_en_total", "nota"))
      out[[length(out) + 1]] <- fila("calibracion", cal$canal[i], cc, cal[[cc]][i])
  }
  bind_rows(out)
}

# ------------------------------------------------------------
# CALIBRACION OPCIONAL CON HISTORIAL DE PERDIDAS DE LA EMPRESA
# Historial: anio, canal (inundacion, calor, sequia), perdida (misma moneda que el portafolio).
# Los anos sin filas cuentan como ano sin perdida (periodo = primer a ultimo ano).
# Factor por canal = (observado / modelado) ^ peso, con peso = N / (N + k) (credibilidad).
# ------------------------------------------------------------
CANALES_HIST <- c(inundacion = "inundacion", calor = "calor", sequia = "sequia")

parsear_historial <- function(d) {
  names(d) <- tolower(trimws(names(d)))
  if (!all(c("anio", "perdida") %in% names(d)))
    stop("El historial necesita al menos las columnas anio y perdida (canal y activo son opcionales).")
  if (!"canal" %in% names(d)) d$canal <- NA_character_
  if (!"activo" %in% names(d)) d$activo <- NA_character_
  d <- d[, c("anio", "canal", "activo", "perdida")]
  cr <- trimws(as.character(d$canal)); cr[is.na(cr)] <- ""
  cn <- tolower(iconv(cr, to = "ASCII//TRANSLIT"))
  d$canal <- ifelse(cn == "", "sin_canal",
                    ifelse(grepl("inund", cn), "inundacion",
                           ifelse(grepl("calor", cn), "calor",
                                  ifelse(grepl("sequ|agua", cn), "sequia", NA))))
  d$activo <- trimws(as.character(d$activo)); d$activo[d$activo %in% c("", "NA")] <- NA
  d$anio <- suppressWarnings(as.integer(d$anio)); d$perdida <- suppressWarnings(as.numeric(d$perdida))
  if (anyNA(d$canal)) stop("Canal no reconocido. Usa inundacion, calor o sequia, o déjalo vacío si no lo sabes.")
  if (anyNA(d$anio) || anyNA(d$perdida) || any(d$perdida < 0)) stop("anio y perdida deben ser numeros; la perdida no puede ser negativa.")
  d
}

plantilla_historial <- function() data.frame(
  anio = c(2010, 2010, 2010, 2011, 2011, 2011, 2011, 2012, 2014, 2015, 2015, 2016, 2016, 2017, 2019, 2019, 2020, 2020, 2020, 2021, 2022, 2022, 2022, 2023, 2024, 2024, 2024, 2025),
  canal = c("inundacion", "inundacion", "inundacion", "inundacion", "inundacion", "inundacion", "inundacion", "inundacion", "sequia", "sequia", "calor", "sequia", "calor", "inundacion", "sequia", "calor", "inundacion", "inundacion", "sequia", "inundacion", "inundacion", "inundacion", "", "calor", "sequia", "calor", "inundacion", ""),
  activo = c("Planta Nare", "Planta Sogamoso", "", "Planta Nare", "Planta Sogamoso", "Planta Yumbo", "", "", "", "", "", "", "", "Planta Yumbo", "", "", "Planta Tolu", "", "", "", "Planta Nare", "", "", "", "", "", "", ""),
  perdida = c(9000, 6000, 5000, 14000, 7000, 2500, 4500, 3000, 2000, 9000, 1500, 15000, 2500, 4000, 3500, 800, 3000, 2500, 1500, 4500, 7000, 5000, 1800, 1800, 4000, 2400, 3000, 2000), stringsAsFactors = FALSE)

# Las filas sin canal se reparten entre canales segun la perdida esperada del modelo en el clima base
repartir_sin_canal <- function(hist, eal_mod) {
  i <- hist$canal == "sin_canal"
  if (!any(i)) return(hist)
  sh <- eal_mod / sum(eal_mod); if (!all(is.finite(sh))) sh <- rep(1 / length(eal_mod), length(eal_mod)); names(sh) <- names(eal_mod)
  nuevo <- do.call(rbind, lapply(names(sh), function(h) { x <- hist[i, ]; x$canal <- h; x$perdida <- x$perdida * sh[[h]]; x }))
  out <- rbind(hist[!i, ], nuevo)
  attr(out, "repartido") <- sum(hist$perdida[i]); attr(out, "reparto") <- sh
  out
}

# Calibracion. Modo por canal:
#  - "historico": la pérdida base es lo observado (factor completo); el clima solo la proyecta.
#  - "curvas": las curvas mandan y el historial las ajusta con peso de credibilidad N / (N + k).
# Con historial por activo, cada activo se acerca a su propia pérdida observada (con el mismo peso), y se
# renormaliza para que el total de la empresa quede en lo que dice el canal.
calibrar_historial <- function(hist, eal_mod, eal_act, ap, modos, pm) {
  ids <- ap$activo
  anios <- seq(min(hist$anio), max(hist$anio)); N <- length(anios)
  # Anos efectivos: cada ano pesa el valor del portafolio que existia ese ano frente al de hoy (anio_inicio)
  ini <- ap$anio_inicio; ini[is.na(ini)] <- -Inf
  Vt <- sum(ap$valor_reposicion)
  N_eff <- sum(vapply(anios, function(y) sum(ap$valor_reposicion[ini <= y]) / Vt, numeric(1)))
  if (!is.finite(N_eff) || N_eff <= 0) stop("Ningún activo existía en el periodo del historial: revisa anio_inicio.")
  N_a <- pmax(vapply(seq_along(ids), function(j) sum(anios >= ini[j]), numeric(1)), 1)
  F <- matrix(1, nrow = length(ids), ncol = length(AMENAZAS), dimnames = list(ids, names(AMENAZAS)))
  rep_tot <- attr(hist, "repartido"); if (is.null(rep_tot)) rep_tot <- 0
  filas <- lapply(names(AMENAZAS), function(h) {
    rows <- hist[hist$canal == h, ]; m <- unname(eal_mod[h])
    modo <- if (!is.na(modos[h])) modos[[h]] else "historico"
    base <- data.frame(canal = unname(AMENAZAS[h]), canal_id = h, anos_historia = N, anos_efectivos = N_eff,
                       perdida_observada_anual = sum(rows$perdida) / N_eff,
                       EAL_modelo_sin_calibrar = if (is.finite(m)) m else NA_real_,
                       razon_obs_modelo = NA_real_, credibilidad = NA_real_, factor_aplicado = 1,
                       modo_efectivo = "curvas sin calibrar", nivel = "-", nota = "", stringsAsFactors = FALSE)
    if (!nrow(rows)) { base$nota <- "sin registros en el historial: se usan las curvas ilustrativas sin calibrar"; return(base) }
    if (!is.finite(m) || m <= 0) { base$nota <- "el modelo no da pérdida en este canal: no se puede proyectar"; return(base) }
    obs <- sum(rows$perdida) / N_eff; r <- obs / m
    w <- if (modo == "historico") 1 else N / (N + pm$k_credibilidad)
    f <- if (r <= 0) 0.01 else exp(w * log(r))
    if (modo == "curvas") f <- min(max(f, pm$factor_min), pm$factor_max)
    nota <- character(0)
    if (N < 10) nota <- c(nota, "historia corta (menos de 10 años)")
    if (modo == "historico" && (f < pm$factor_min || f > pm$factor_max))
      nota <- c(nota, "lo observado y las curvas ilustrativas difieren más de 4 veces: revisar")
    if (modo == "curvas" && f %in% c(pm$factor_min, pm$factor_max)) nota <- c(nota, "factor en el límite")
    nivel <- "empresa"
    act <- !is.na(rows$activo)
    if (any(act)) {
      nivel <- if (all(act)) "activo" else "activo + empresa"
      tag <- tapply(rows$perdida[act], rows$activo[act], sum)
      tag <- tag / N_a[match(names(tag), ids)]
      T <- setNames(numeric(length(ids)), ids); T[names(tag)] <- tag
      resto <- sum(rows$perdida[!act]) / N_eff
      e <- eal_act[, h]; sh <- if (sum(e) > 0) e / sum(e) else rep(1 / length(e), length(e))
      T <- T + resto * sh
      wa <- N / (N + pm$k_credibilidad)
      raw <- ifelse(e > 0, pmax(T / e, 0.01), NA_real_)
      fa <- ifelse(is.na(raw), f, f^(1 - wa) * raw^wa)
      fa <- fa * (f * m) / sum(fa * e)
      F[, h] <<- fa
      if (any(e == 0 & T > 0)) nota <- c(nota, "hay pérdidas en activos sin pérdida modelada: no se reflejan")
    } else F[, h] <<- f
    if (rep_tot > 0) nota <- c(nota, "incluye pérdidas sin canal repartidas con el modelo (estimado)")
    if (N_eff < 0.9 * N) nota <- c(nota, sprintf("el portafolio creció durante el historial: %.1f años efectivos de %d", N_eff, N))
    base$razon_obs_modelo <- r; base$credibilidad <- w; base$factor_aplicado <- f
    base$modo_efectivo <- if (modo == "historico") "base histórica" else "curvas calibradas"
    base$nivel <- nivel
    base$nota <- if (length(nota)) paste(nota, collapse = " | ") else "ok"
    base
  })
  list(tabla = do.call(rbind, filas), F = F)
}

aplicar_factores <- function(sim, factores) {
  for (h in names(AMENAZAS)) sim[[h]] <- sweep(sim[[h]], 2, factores[, h], `*`)
  sim$tot <- Reduce(`+`, lapply(names(AMENAZAS), function(h) sim[[h]]))
  sim
}

# ------------------------------------------------------------
# CLIMATE VaR: valor presente de las perdidas climaticas entre el ano base y el horizonte, por escenario.
# Anclas: el clima de la linea base en el ano base y cada estado del escenario en su ano. Entre anclas la
# distribucion anual se interpola linealmente; despues de la ultima ancla se mantiene. Cada ano se sortea
# (con reemplazo) de las simulaciones, de modo que los anos son independientes entre si y los activos y
# canales de un mismo ano se mueven juntos. Pesos constantes y tasa de descuento real.
#  Climate VaR (promedio) = media del valor presente; Climate VaR (adverso) = percentil alpha;
#  Cola = promedio por encima de ese percentil. Las contribuciones por activo y canal suman la cola.
# ------------------------------------------------------------
climate_var_escenario <- function(sims, estados, base_estado, esc, ap, pm, semilla = 123) {
  ee <- estados[!is.na(estados$escenario) & estados$escenario == esc, ]
  ee <- ee[ee$anio > pm$anio_base, ]
  if (!nrow(ee) || !base_estado %in% names(sims)) return(NULL)
  anc <- data.frame(anio = c(pm$anio_base, ee$anio), estado = c(base_estado, ee$estado), stringsAsFactors = FALSE)
  anc <- anc[order(anc$anio), ]
  H <- max(pm$anio_horizonte, pm$anio_base + 1L)
  anios <- seq(pm$anio_base + 1L, H)
  n <- nrow(sims[[1]]$tot); na <- ncol(sims[[1]]$tot)
  set.seed(semilla + 7L)
  pv <- lapply(setNames(names(AMENAZAS), names(AMENAZAS)), function(h) matrix(0, n, na))
  tray <- vector("list", length(anios))
  for (k in seq_along(anios)) {
    t <- anios[k]
    j <- findInterval(t, anc$anio)
    if (j >= nrow(anc)) { a <- b <- nrow(anc); w <- 0 } else {
      a <- j; b <- j + 1; w <- (t - anc$anio[a]) / (anc$anio[b] - anc$anio[a]) }
    idx <- sample.int(n, n, replace = TRUE)
    d <- (1 + pm$tasa_descuento)^-(t - pm$anio_base)
    sa <- sims[[anc$estado[a]]]; sb <- sims[[anc$estado[b]]]
    tot_t <- 0
    for (h in names(AMENAZAS)) {
      x <- (1 - w) * sa[[h]][idx, , drop = FALSE] + w * sb[[h]][idx, , drop = FALSE]
      pv[[h]] <- pv[[h]] + d * x
      tot_t <- tot_t + sum(x) / n
    }
    tray[[k]] <- data.frame(escenario = esc, anio = t, perdida_anual_esperada = tot_t, factor_descuento = d)
  }
  tot <- Reduce(`+`, pv); L <- rowSums(tot)
  V <- sum(ap$valor_reposicion)
  adv <- as.numeric(quantile(L, pm$alpha, type = 7)); cola <- L >= adv
  port <- data.frame(escenario = esc, anio_base = pm$anio_base, anio_horizonte = H, tasa_descuento = pm$tasa_descuento,
                     valor_total = V, ClimateVaR = mean(L), ClimateVaR_pct = mean(L) / V * 100,
                     ClimateVaR_cola = mean(L[cola]), ClimateVaR_cola_pct = mean(L[cola]) / V * 100)
  Lh <- lapply(pv, rowSums)
  amen <- data.frame(escenario = esc, amenaza = unname(AMENAZAS),
                     ClimateVaR = vapply(Lh, mean, numeric(1)),
                     ClimateVaR_cola_aporte = vapply(Lh, function(x) mean(x[cola]), numeric(1)), stringsAsFactors = FALSE)
  act <- data.frame(escenario = esc, activo = ap$activo, tipologia = ap$tipologia, valor_reposicion = ap$valor_reposicion,
                    ClimateVaR = colMeans(tot), ClimateVaR_pct_valor = colMeans(tot) / ap$valor_reposicion * 100,
                    ClimateVaR_cola_aporte = colMeans(tot[cola, , drop = FALSE]), stringsAsFactors = FALSE)
  for (h in names(AMENAZAS)) act[[paste0("ClimateVaR_", h)]] <- colMeans(pv[[h]])
  list(portafolio = port, por_amenaza = amen, por_activo = act, trayectoria = do.call(rbind, tray),
       ultima_ancla = max(anc$anio))
}

# Climate VaR promedio a distintos horizontes y tasas, separando lo que la empresa ya pierde (la perdida de la
# linea base mantenida plana) de lo que agrega el clima. Solo usa promedios, no necesita nuevas simulaciones.
tabla_horizontes <- function(sims, estados, base_estado, esc, pm, horizontes, tasas) {
  ee <- estados[!is.na(estados$escenario) & estados$escenario == esc & estados$anio > pm$anio_base, ]
  if (!nrow(ee) || !base_estado %in% names(sims)) return(NULL)
  eal <- function(est) mean(rowSums(sims[[est]]$tot))
  anc <- data.frame(anio = c(pm$anio_base, ee$anio), estado = c(base_estado, ee$estado), stringsAsFactors = FALSE)
  anc <- anc[order(anc$anio), ]; anc$eal <- vapply(anc$estado, eal, numeric(1))
  base_eal <- eal(base_estado)
  anios <- seq(pm$anio_base + 1L, pm$anio_base + max(horizontes))
  Lt <- vapply(anios, function(t) {
    j <- findInterval(t, anc$anio)
    if (j >= nrow(anc)) anc$eal[nrow(anc)] else {
      w <- (t - anc$anio[j]) / (anc$anio[j + 1] - anc$anio[j]); (1 - w) * anc$eal[j] + w * anc$eal[j + 1] }
  }, numeric(1))
  out <- do.call(rbind, lapply(horizontes, function(h) do.call(rbind, lapply(tasas, function(r) {
    d <- (1 + r)^-(seq_len(h)); pv <- sum(Lt[seq_len(h)] * d); plano <- base_eal * sum(d)
    data.frame(escenario = esc, horizonte_anos = h, hasta_anio = pm$anio_base + h, tasa_descuento_pct = r * 100,
               ClimateVaR_promedio = pv, perdida_de_hoy_mantenida = plano, aporte_del_clima = pv - plano,
               aporte_del_clima_pct = if (plano > 0) (pv / plano - 1) * 100 else NA_real_)
  }))))
  attr(out, "base_eal") <- base_eal
  out
}

# Revision de cola: la peor perdida anual observada frente a la distribucion modelada (ya calibrada)
revision_cola <- function(hist, L_cal) {
  anios <- seq(min(hist$anio), max(hist$anio)); N <- length(anios)
  por_anio <- tapply(hist$perdida, hist$anio, sum); mx <- max(por_anio)
  pexc <- mean(L_cal >= mx); esp <- pexc * N
  data.frame(anos_historia = N, peor_ano_observado = mx, prob_modelada_de_superarla = pexc,
             veces_esperadas_en_el_periodo = esp,
             lectura = if (esp < 0.2) "El modelo ve el peor año observado como muy raro: la cola podría estar subestimada."
             else if (esp > 3) "El modelo ve el peor año observado como común: la cola podría estar sobreestimada."
             else "El peor año observado es compatible con el modelo.",
             stringsAsFactors = FALSE)
}

# Orquestador
correr_modelo <- function(activos, tipologias, root, estados, pm = params_default(),
                          agg = "gdp", cache_dir = "cache_cie",
                          solo_necesarias = FALSE, refrescar = FALSE,
                          historial = NULL, estado_base = NULL, excluir_sin_historial = TRUE,
                          modos = setNames(rep("historico", length(AMENAZAS)), names(AMENAZAS)),
                          progreso = function(msg) invisible(NULL)) {
  pm <- modifyList(params_default(), pm)
  if (!nrow(estados)) stop("Elige al menos un estado climatico (nivel de calentamiento o escenario con anio).")
  activos <- validar_activos(activos, tipologias)
  ap <- parametros_activos(activos, tipologias)
  dir.create(cache_dir, showWarnings = FALSE, recursive = TRUE)
  
  vars <- if (solo_necesarias) c(CIE_VARS_MODELO, "dis") else CIE_VARS
  cie <- extraer_exposicion_cie(activos, estados, agg, cache_dir, vars, refrescar, progreso)
  # estados donde fallaron todas las variables del modelo no se pueden calcular
  ok_estado <- cie$log %>% filter(variable %in% CIE_VARS_MODELO) %>%
    group_by(estado) %>% summarise(ok = any(ok), .groups = "drop")
  malos <- ok_estado$estado[!ok_estado$ok]
  if (length(malos)) {
    err <- cie$log %>% filter(estado %in% malos, !ok) %>% slice(1)
    if (length(malos) == nrow(estados))
      stop("La API de CIE no respondio para ningun estado (", err$error, "). Revisa conexion o parametros.")
    estados <- estados %>% filter(!estado %in% malos)
  }
  
  base_cv <- if (!is.null(estado_base) && estado_base %in% estados$estado) estado_base else estados$estado[1]
  if (identical(pm$inund_modo, "caudal")) estados$rcp <- pm$rcp_ref
  if (identical(pm$inund_modo, "mezcla")) {
    # calentamiento de cada estado: el que reporta la API; si falta, el del nivel elegido; si no, rcp por defecto
    wl_est <- cie$wl_api %>% group_by(estado) %>% summarise(wl_api = median(wl_api, na.rm = TRUE), .groups = "drop")
    wl_s <- wl_est$wl_api[match(estados$estado, wl_est$estado)]
    wl_s <- ifelse(is.finite(wl_s), wl_s, estados$wl)
    w85 <- pmin(pmax((wl_s - pm$wl_rcp26) / (pm$wl_rcp85 - pm$wl_rcp26), 0), 1)
    estados$wl_usado <- wl_s
    estados$w85 <- ifelse(is.finite(w85), w85, ifelse(estados$rcp == "rcp85", 1, 0))
  }
  progreso("Leyendo GIRI")
  inund <- extraer_inundacion(activos, root, estados, pm$unidad, pm$radio_m, progreso)
  progreso("Calculando perdidas")
  pir <- perdida_inundacion_rp(ap, inund)
  # cambio de caudal por activo y estado respecto de la linea base (neutro si falta el dato)
  pir$k_caudal <- 1
  if (identical(pm$inund_modo, "caudal")) {
    dq <- cie$expo %>% filter(variable == "dis") %>% select(activo, estado, valor)
    if (nrow(dq)) {
      b <- dq %>% filter(estado == base_cv) %>% select(activo, vb = valor)
      kq <- dq %>% left_join(b, by = "activo") %>%
        mutate(k = ifelse(is.na(valor) | is.na(vb), 1,
                          pmin(pmax((1 + valor / 100) / pmax(1 + vb / 100, 0.1), 0.5), 3))) %>%
        select(activo, estado, k)
      pir <- pir %>% left_join(kq, by = c("activo", "estado")) %>%
        mutate(k_caudal = ifelse(is.na(k), 1, k)) %>% select(-k)
    }
  }
  cro <- perdida_cronica(ap, cie$expo, pm)
  progreso("Simulando")
  sims <- lapply(estados$estado, function(e) simular_estado(e, ap, pir, cro, pm))
  names(sims) <- estados$estado
  cal <- NULL; cola <- NULL; avisos_hist <- character(0); excl <- character(0)
  F <- matrix(1, nrow = nrow(ap), ncol = length(AMENAZAS), dimnames = list(ap$activo, names(AMENAZAS)))
  raw_eal <- lapply(sims, function(sm) vapply(names(AMENAZAS), function(h) mean(rowSums(sm[[h]])), numeric(1)))
  if (!is.null(historial) && nrow(historial)) {
    progreso("Calibrando con historial")
    desconocidos <- setdiff(na.omit(unique(historial$activo)), ap$activo)
    if (length(desconocidos)) stop("El historial menciona activos que no están en el portafolio: ", paste(desconocidos, collapse = ", "))
    eb <- if (!is.null(estado_base) && estado_base %in% names(sims)) estado_base else names(sims)[1]
    eal0 <- raw_eal[[eb]]
    eal_act <- vapply(names(AMENAZAS), function(h) colMeans(sims[[eb]][[h]]), numeric(nrow(ap)))
    if (isTRUE(pm$inflacion_historial > 0)) {
      historial$perdida <- historial$perdida * (1 + pm$inflacion_historial)^pmax(pm$anio_base - historial$anio, 0)
      avisos_hist <- c(avisos_hist, sprintf("El historial se llevó a pesos de %d con una inflación anual de %s%% (supuesto editable; conviene usar el IPC real).",
                                            pm$anio_base, format(round(pm$inflacion_historial * 100, 1))))
    }
    N_h <- max(historial$anio) - min(historial$anio) + 1
    razon <- sum(historial$perdida) / N_h / sum(ap$valor_reposicion)
    if (razon > 0.25 || (razon > 0 && razon < 1e-5))
      avisos_hist <- c(avisos_hist, sprintf("Revisa las unidades: la pérdida anual del historial es %s%% del valor del portafolio. ¿Están en la misma moneda y unidad (pesos o millones de pesos)?",
                                            format(signif(razon * 100, 2), scientific = FALSE)))
    historial <- repartir_sin_canal(historial, eal0)
    cc <- calibrar_historial(historial, eal0, eal_act, ap, modos, pm)
    cal <- cc$tabla; cal$estado_base <- eb; F <- cc$F
    if (isTRUE(excluir_sin_historial)) excl <- cal$canal_id[cal$modo_efectivo == "curvas sin calibrar"]
    if (length(excl)) F[, excl] <- 0
    cal$incluido_en_total <- !(cal$canal_id %in% excl)
    sims <- lapply(sims, aplicar_factores, factores = F)
    cola <- revision_cola(historial, rowSums(sims[[eb]]$tot)); cola$estado_base <- eb
  }
  res <- lapply(sims, resumir_estado, activos = ap, alpha = pm$alpha)
  progreso("Climate VaR")
  cv <- lapply(unique(na.omit(estados$escenario)), function(esc) climate_var_escenario(sims, estados, base_cv, esc, ap, pm))
  cv <- cv[!vapply(cv, is.null, logical(1))]
  climate_var <- if (length(cv)) list(
    portafolio = bind_rows(lapply(cv, `[[`, "portafolio")), por_amenaza = bind_rows(lapply(cv, `[[`, "por_amenaza")),
    por_activo = bind_rows(lapply(cv, `[[`, "por_activo")), trayectoria = bind_rows(lapply(cv, `[[`, "trayectoria")),
    estado_base = base_cv,
    horizontes = {
      hz <- sort(unique(c(5L, 10L, 25L, as.integer(pm$anio_horizonte - pm$anio_base))))
      hz <- hz[hz >= 1]; tz <- sort(unique(c(0.02, 0.05, 0.10, pm$tasa_descuento)))
      bind_rows(lapply(unique(na.omit(estados$escenario)), function(esc) tabla_horizontes(sims, estados, base_cv, esc, pm, hz, tz)))
    },
    ano_malo = bind_rows(lapply(unique(na.omit(estados$escenario)), function(esc) {
      ee <- estados[!is.na(estados$escenario) & estados$escenario == esc & estados$anio > pm$anio_base & estados$anio <= pm$anio_horizonte, ]
      if (!nrow(ee)) return(NULL)
      est <- c(base_cv, ee$estado); anio <- c(pm$anio_base, ee$anio)
      pf <- bind_rows(lapply(est, function(e) res[[e]]$portafolio))
      data.frame(escenario = esc, anio = anio, perdida_esperada_anual = pf$EAL, perdida_ano_malo = pf$VaR_anual,
                 ano_malo_veces_promedio = pf$VaR_anual / pf$EAL, ano_malo_pct_valor = pf$VaR_anual_pct,
                 probabilidad_ano_malo = 1 - pm$alpha, stringsAsFactors = FALSE)
    })),
    base_eal = mean(rowSums(sims[[base_cv]]$tot)), valor_total = sum(ap$valor_reposicion),
    base_eal_canal = vapply(names(AMENAZAS), function(h) mean(rowSums(sims[[base_cv]][[h]])), numeric(1))) else NULL
  for (e in names(res)) {
    pa <- res[[e]]$por_amenaza
    pa$EAL_sin_calibrar <- unname(raw_eal[[e]][names(AMENAZAS)])
    pa$factor_calibracion <- ifelse(pa$EAL_sin_calibrar > 0, pa$EAL / pa$EAL_sin_calibrar, 1)
    pa$incluido_en_total <- !(names(AMENAZAS) %in% excl)
    res[[e]]$por_amenaza <- pa
  }
  pm$unidad <- attr(inund, "unidad")
  list(
    estados = estados, estados_omitidos = malos,
    expo = cie$expo, cie_log = cie$log, wl_api = cie$wl_api, grillas = cie$grillas,
    inund = inund, perd_inund_rp = pir, cronica = cro,
    portafolio = bind_rows(lapply(res, `[[`, "portafolio")),
    por_amenaza = bind_rows(lapply(res, `[[`, "por_amenaza")),
    por_activo = bind_rows(lapply(res, `[[`, "por_activo")),
    curvas = bind_rows(lapply(estados$estado, function(e) curva_excedencia(res[[e]]$L, e))),
    supuestos = construir_supuestos(estados, cie$wl_api, tipologias, ap,
                                    structure(c(pm, list(ponderacion_CIE = agg, semilla = 123)), calibracion = cal)),
    calibracion = cal, revision_cola = cola, climate_var = climate_var, avisos_historial = avisos_hist, canales_excluidos = excl,
    unidad_profundidad = attr(inund, "unidad"),
    alpha = pm$alpha,
    n_nas_inundacion = sum(is.na(inund$profundidad_m)),
    n_nas_cie = sum(is.na(cie$expo$valor))
  )
}

# ============================================================
# PARTE 2: INTERFAZ Y SERVIDOR
# ============================================================

`%||%` <- function(a, b) if (is.null(a)) b else a
HAY_LEAFLET <- requireNamespace("leaflet", quietly = TRUE)

PALETA <- c("#2A9D8F", "#D1495B", "#E9A03B", "#3D7EA6", "#7B6D8D", "#6A994E", "#BC6C25", "#264653")
PAL_AMENAZA <- setNames(c("#3D7EA6", "#E9A03B", "#7B6D8D"), unname(AMENAZAS))

NOMBRES_VARS <- c(
  "labour-productivity-loss" = "Pérdida de productividad laboral por calor (%)",
  "HI-danger" = "Peligro por índice de calor",
  "TXx" = "Temperatura máxima anual",
  "tasAdjust" = "Temperatura media",
  "rx1day" = "Precipitación máxima en 1 día (cambio %)",
  "rx5day" = "Precipitación máxima en 5 días (cambio %)",
  "wet_bulb_temperature" = "Temperatura de bulbo húmedo máxima (°C)",
  "spei_gamma_12_min" = "SPEI mínimo anual",
  "prAdjust" = "Precipitación media",
  "consecutive_dry_days" = "Días secos consecutivos",
  "spei_gamma_12" = "SPEI 12 meses (sequía)",
  "wsi" = "Estrés hídrico (WSI)",
  "dis" = "Caudal de ríos (cambio %)",
  "fwixd" = "Clima propenso a incendios (fwixd)"
)

# CSV sin notacion cientifica (900000 y no 9e+05)
escribir_csv <- function(d, f, na = "NA") {
  op <- options(scipen = 999); on.exit(options(op))
  write.csv(d, f, row.names = FALSE, na = na, fileEncoding = "UTF-8")
}

fmt <- function(x, d = 0) format(round(x, d), big.mark = ",", scientific = FALSE, trim = TRUE)

# Raster de profundidad GIRI (m) en una ventana cuadrada alrededor de un activo, para un clima 'est' (fila de
# estados). Lee solo la ventana del disco y reduce la resolucion si es muy grande. En el modo de mezcla combina
# rcp26 y rcp85 con el peso del estado, igual que el calculo; si no, usa el archivo del clima. Devuelve un
# SpatRaster en metros (celdas secas = NA) o NULL si no hay archivos.
giri_capa_activo <- function(root, est, rp, lat, lon, radio_km, unidad, max_px = 700) {
  dlat <- radio_km / 111.32
  dlon <- radio_km / (111.32 * cos(lat * pi / 180))
  win <- terra::ext(lon - dlon, lon + dlon, lat - dlat, lat + dlat)
  leer <- function(rcp) {
    f <- ruta_giri(root, rcp, rp)
    if (!file.exists(f)) return(NULL)
    r <- terra::rast(f)[[1]]
    e <- tryCatch(terra::intersect(win, terra::ext(r)), error = function(err) NULL)
    if (is.null(e)) return(NULL)
    x <- tryCatch(terra::crop(r, e, snap = "out"), error = function(err) NULL)
    if (is.null(x) || terra::ncell(x) == 0) return(NULL)
    fct <- ceiling(max(terra::ncol(x), terra::nrow(x)) / max_px)
    if (fct > 1) x <- terra::aggregate(x, fact = fct, fun = "max", na.rm = TRUE)
    x
  }
  mezcla <- "w85" %in% names(est) && is.finite(est$w85)
  if (mezcla) {
    d26 <- leer("rcp26"); d85 <- leer("rcp85")
    if (is.null(d26) && is.null(d85)) return(NULL)
    if (is.null(d26)) d26 <- terra::ifel(is.na(d85), NA, 0)
    if (is.null(d85)) d85 <- d26
    if (!terra::compareGeom(d26, d85, stopOnError = FALSE)) d85 <- terra::resample(d85, d26, method = "near")
    seco <- is.na(d26) & is.na(d85)
    a <- terra::ifel(is.na(d26), 0, d26)
    b <- max(terra::ifel(is.na(d85), 0, d85), a)
    out <- terra::ifel(seco, NA, (1 - est$w85) * a + est$w85 * b)
  } else {
    out <- leer(est$rcp)
    if (is.null(out)) return(NULL)
  }
  out <- out * factor_unidad(unidad)
  terra::ifel(out > 0.01, out, NA)     # bajo 1 cm se considera seco
}

# addRasterImage de versiones viejas de leaflet no acepta SpatRaster: se convierte con el paquete raster
raster_para_leaflet <- function(x) {
  if (inherits(x, "SpatRaster") && utils::packageVersion("leaflet") < "2.2.0") {
    if (requireNamespace("raster", quietly = TRUE)) return(raster::raster(x))
    return(NULL)
  }
  x
}

# Carpeta de cache: junto a la app si se puede escribir, si no en una carpeta temporal
cache_dir_app <- function() {
  d <- "cache_cie"
  ok <- tryCatch({ dir.create(d, showWarnings = FALSE, recursive = TRUE); file.access(d, 2) == 0 },
                 error = function(e) FALSE)
  if (ok) d else file.path(tempdir(), "cache_cie")
}

TIPOLOGIAS <- cargar_tipologias()   # bloqueadas: las mantiene el equipo tecnico
PD <- params_default()

ui <- page_sidebar(
  title = "Climate Risk Portfolio Explorer",
  theme = bs_theme(version = 5, bootswatch = "flatly", primary = "#0D6B5E"),
  sidebar = sidebar(
    width = 340,
    h6("1. Tu portafolio"),
    fileInput("csv_activos", NULL, buttonLabel = "Cargar activos (CSV)", placeholder = "Usa el ejemplo o carga el tuyo",
              accept = ".csv"),
    div(class = "d-flex gap-2 align-items-center mb-2",
        downloadButton("dl_plantilla", "Plantilla", class = "btn-sm btn-outline-secondary"),
        textInput("moneda", NULL, value = "millones COP", width = "170px")),
    h6("2. Historial de pérdidas (opcional)"),
    fileInput("csv_hist", NULL, buttonLabel = "Cargar historial (CSV)", placeholder = "Sin historial: no se calibra", accept = ".csv"),
    div(class = "d-flex gap-2 align-items-center mb-2",
        downloadButton("dl_plantilla_hist", "Plantilla", class = "btn-sm btn-outline-secondary"),
        checkboxInput("aplicar_cal", "Calibrar con el historial", TRUE)),
    uiOutput("ui_modos"),
    h6("3. Escenarios y horizonte"),
    checkboxGroupInput("wls", "Compara niveles de calentamiento (°C)",
                       choices = c("1.5", "2.0", "2.5", "3.0"), selected = c("1.5", "3.0"), inline = TRUE),
    selectizeInput("escen", "Escenarios para el Climate VaR (NGFS)", choices = ESCENARIOS_NGFS, multiple = TRUE,
                   selected = c("h_cpol", "o_1p5c")),
    checkboxGroupInput("anios", "Años de referencia de cada escenario",
                       choices = c("2030", "2050", "2080", "2100"), selected = c("2030", "2050"), inline = TRUE),
    div(class = "d-flex gap-2",
        numericInput("anio_horizonte", "Horizonte (año final)", PD$anio_horizonte, min = 2027, max = 2100, step = 1),
        numericInput("tasa", "Descuento real (%)", PD$tasa_descuento * 100, min = 0, max = 20, step = 0.5)),
    uiOutput("ui_estado_base"),
    h6("4. Calcular"),
    selectInput("alpha", "Mirar los peores años (nivel de confianza)",
                c("1 de cada 10 (90%)" = 0.90, "1 de cada 20 (95%)" = 0.95, "1 de cada 100 (99%)" = 0.99),
                selected = 0.95),
    actionButton("correr", "Calcular Climate VaR", class = "btn-primary w-100"),
    accordion(
      open = FALSE, class = "mt-3",
      accordion_panel(
        "Avanzado (valores recomendados)",
        helpText("Cambiar estos parámetros modifica los resultados y queda registrado en la hoja de supuestos."),
        h6("Datos"),
        textInput("root", "Carpeta ClimateExplorerData (GIRI)", value = RUTA_DEFECTO),
        div(class = "d-flex gap-2 mb-2",
            actionButton("verificar", "Verificar GIRI", class = "btn-sm btn-outline-primary"),
            actionButton("probar_api", "Probar API CIE", class = "btn-sm btn-outline-primary")),
        selectInput("agg", "Ponderación espacial CIE",
                    c("PIB (gdp)" = "gdp", "Población (pop)" = "pop", "Área (area)" = "area")),
        checkboxInput("solo_nec", "Descargar solo las 4 variables que alimentan la pérdida (más rápido)", FALSE),
        checkboxInput("refrescar", "Volver a descargar CIE (ignorar caché)", FALSE),
        h6("Inundación"),
        sliderInput("rho", "Correlación espacial de inundaciones", 0, 1, PD$rho, step = 0.05),
        selectInput("inund_modo", "Inundación en el tiempo",
                    c("Mezcla de GIRI rcp26 y rcp85 según el calentamiento (recomendado)" = "mezcla",
                      "Archivo de referencia y caudal de ríos de CIE mueve la frecuencia" = "caudal",
                      "Archivo GIRI según el clima (rcp26 o rcp85)" = "archivo")),
        div(class = "d-flex gap-2",
            numericInput("wl_rcp26", "Calentamiento de rcp26 (°C)", PD$wl_rcp26, min = 1, max = 4, step = 0.1),
            numericInput("wl_rcp85", "Calentamiento de rcp85 (°C)", PD$wl_rcp85, min = 1.5, max = 5, step = 0.1)),
        selectInput("rcp_ref", "Archivo GIRI de referencia (modo caudal)", c("rcp26", "rcp85"), selected = PD$rcp_ref),
        sliderInput("cv_caudal", "Variabilidad de los caudales máximos (modo caudal)", 0.2, 1.2, PD$cv_caudal, step = 0.05),
        sliderInput("rp0", "Periodo de retorno bajo el cual no hay daño", 2, 25, PD$rp_cero, step = 1),
        selectInput("unidad", "Unidad de profundidad GIRI",
                    c("Detectar automáticamente" = "auto", "metros" = "m", "milímetros" = "mm", "centímetros" = "cm")),
        numericInput("radio", "Radio de búsqueda (m)", PD$radio_m, min = 0, step = 50),
        h6("Calor"),
        sliderInput("cv_calor", "Variabilidad anual de la productividad (CV)", 0, 1.5, PD$cv_calor, step = 0.05),
        h6("Sequía y agua"),
        sliderInput("sd_spei", "Desviación anual del SPEI", 0.3, 1.5, PD$sd_spei, step = 0.05),
        numericInput("spei_inicio", "SPEI donde empieza la pérdida (sequía moderada)", PD$spei_inicio, step = 0.1),
        numericInput("spei_max", "SPEI de pérdida máxima (sequía muy extrema)", PD$spei_max, step = 0.1),
        numericInput("perdida_max_sequia", "Pérdida máxima (fracción de ingresos dependientes de agua)", PD$perdida_max_sequia, min = 0, max = 1, step = 0.01),
        numericInput("wsi_ref", "WSI de estrés alto (referencia del multiplicador)", PD$wsi_ref, min = 0.05, step = 0.05),
        numericInput("wsi_min", "Multiplicador WSI mínimo", PD$wsi_min, min = 0, step = 0.05),
        numericInput("wsi_max", "Multiplicador WSI máximo", PD$wsi_max, min = 0.5, step = 0.25),
        h6("Climate VaR"),
        numericInput("anio_base", "Año base (hoy)", PD$anio_base, min = 2000, max = 2100, step = 1),
        h6("Calibración con historial"),
        numericInput("k_cred", "Años de historia que pesan 50% (k)", PD$k_credibilidad, min = 1, step = 1),
        numericInput("factor_min", "Factor mínimo por canal", PD$factor_min, min = 0.01, step = 0.05),
        numericInput("factor_max", "Factor máximo por canal", PD$factor_max, min = 1, step = 0.5),
        h6("Dependencia"),
        sliderInput("rho_clima", "Correlación espacial de calor y sequía entre activos", 0, 1, PD$rho_clima, step = 0.05),
        sliderInput("lam", "Correlación calor y sequía (años tipo El Niño)", 0, 1, PD$lambda_calor_sequia, step = 0.05),
        numericInput("nsim", "Número de simulaciones", PD$n_sim, min = 1000, step = 5000)
      )
    )
  ),
  navset_underline(
    id = "tabs",
    nav_panel("Portafolio",
              p("Para cada activo: nombre, coordenadas, tipología, costo de reposición e ingresos anuales. Edita las celdas con doble clic."),
              p(class = "text-muted small",
                "Obligatorio: activo, lat, lon, tipologia, valor_reposicion e ingresos_anuales. ",
                "Opcional y sí entra al cálculo: anio_inicio (año desde el que el activo es tuyo; vacío si ya existía en todo el historial), para no atribuir al portafolio de hoy pérdidas de un portafolio más pequeño. ",
                "Opcional y descriptivo (no entra al cálculo todavía): pisos, sotano, altura_primer_piso_m, medidas_proteccion y dias_parada_estimados. ",
                "Sirven para priorizar qué datos recolectar antes de modelar la vulnerabilidad de cada activo. El ejemplo son 7 plantas con valores ILUSTRATIVOS."),
              div(class = "mb-2 d-flex gap-2 align-items-end",
                  selectInput("nueva_tip", NULL, width = "320px",
                              choices = setNames(TIPOLOGIAS$tipologia, TIPOLOGIAS$descripcion)),
                  actionButton("add_row", "Agregar activo con esta tipología", class = "btn-sm btn-outline-secondary mb-3"),
                  actionButton("del_row", "Borrar seleccionados", class = "btn-sm btn-outline-secondary mb-3")),
              DTOutput("tbl_activos")
    ),
    nav_panel("Resultados",
              uiOutput("vacio"),
              uiOutput("aviso_params"),
              uiOutput("aviso_cal"),
              uiOutput("aviso_hist"),
              uiOutput("ui_cvar"),
              h4(class = "mt-4", "Pérdida en un año, por clima"),
              uiOutput("lectura"),
              uiOutput("cajas"),
              layout_columns(
                col_widths = c(6, 6),
                card(card_header("¿Qué tan grande puede ser la pérdida en un año?"), plotOutput("p_curva", height = 320)),
                card(card_header("¿De qué amenaza viene la pérdida esperada?"), plotOutput("p_amenaza", height = 320))
              ),
              card(card_header("¿Qué activos pesan más en los años extremos?"), plotOutput("p_activo", height = 340)),
              uiOutput("ui_cal"),
              card(card_header("Detalle por activo"),
                   div(class = "mb-2",
                       downloadButton("dl_activo", "Por activo (CSV)", class = "btn-sm"),
                       downloadButton("dl_port", "Portafolio (CSV)", class = "btn-sm"),
                       downloadButton("dl_sup", "Hoja de supuestos (CSV)", class = "btn-sm")),
                   DTOutput("tbl_res"))
    ),
    nav_panel("Mapas", uiOutput("ui_mapa")),
    nav_panel("Ayuda y datos",
              accordion(
                open = FALSE,
                accordion_panel("Cómo se calcula", uiOutput("metodologia")),
                accordion_panel("Qué variables entran en la pérdida", DTOutput("tbl_roles")),
                accordion_panel("Tipologías (parámetros fijos)", uiOutput("nota_tip"), DTOutput("tbl_tip")),
                accordion_panel("Estados climáticos y RCP de inundación",
                                p("Esta columna solo se usa en el modo de archivo GIRI según el clima (y como respaldo si la API no reporta calentamiento). Los valores por defecto son una aproximación (hasta 2.0 °C o escenarios 1.5/2 °C: rcp26; el resto: rcp85). En el modo de mezcla, el peso de cada archivo sale del calentamiento del estado. Edita la columna rcp con doble clic."),
                                DTOutput("tbl_estados")),
                accordion_panel("Exposición por activo (tablas)",
                                h6("Nivel de calentamiento que reporta la API para cada estado"), DTOutput("tbl_wl"),
                                h6(class = "mt-3", "Amenazas CIE por activo"), DTOutput("tbl_expo"),
                                h6(class = "mt-3", "Profundidad de inundación GIRI (m)"), DTOutput("tbl_inund")),
                accordion_panel("Archivos y descargas de datos",
                                h6("Descargas CIE (API o caché)"), DTOutput("tbl_log"),
                                h6(class = "mt-3", "Archivos GIRI"), DTOutput("tbl_inv"))
              )
    )
  )
)

server <- function(input, output, session) {
  
  activos <- reactiveVal(activos_ejemplo())
  res <- reactiveVal(NULL)
  rcp_user <- reactiveVal(character(0))
  cache_dir <- cache_dir_app()
  
  estados <- reactive(definir_estados(input$wls, input$escen, input$anios, rcp_user()))
  etq <- reactive({ e <- if (!is.null(res())) res()$estados else estados(); setNames(e$etiqueta, e$estado) })
  cols <- reactive({ e <- if (!is.null(res())) res()$estados else estados(); setNames(rep_len(PALETA, nrow(e)), e$estado) })
  
  pm_inputs <- reactive(list(
    alpha = as.numeric(input$alpha), n_sim = input$nsim, rho = input$rho, rp_cero = input$rp0, inund_modo = input$inund_modo %||% "mezcla", wl_rcp26 = input$wl_rcp26 %||% 2, wl_rcp85 = input$wl_rcp85 %||% 3, rcp_ref = input$rcp_ref %||% "rcp26", cv_caudal = input$cv_caudal %||% 0.5,
    unidad = input$unidad, radio_m = input$radio, cv_calor = input$cv_calor,
    sd_spei = input$sd_spei, spei_inicio = input$spei_inicio, spei_max = input$spei_max,
    perdida_max_sequia = input$perdida_max_sequia, wsi_ref = input$wsi_ref,
    wsi_min = input$wsi_min, wsi_max = input$wsi_max,
    rho_clima = input$rho_clima, lambda_calor_sequia = input$lam,
    tasa_descuento = (input$tasa %||% 5) / 100, anio_base = as.integer(input$anio_base %||% 2026),
    anio_horizonte = as.integer(input$anio_horizonte %||% 2050),
    inflacion_historial = if ((input$hist_precios %||% "corrientes") == "corrientes") (input$inflacion %||% 5) / 100 else 0,
    k_credibilidad = input$k_cred, factor_min = input$factor_min, factor_max = input$factor_max))
  
  # --- portafolio
  observeEvent(input$csv_activos, {
    d <- tryCatch(read.csv(input$csv_activos$datapath, fileEncoding = "UTF-8", stringsAsFactors = FALSE),
                  error = function(e) NULL)
    if (is.null(d)) return(showNotification("No pude leer el CSV.", type = "error"))
    names(d) <- tolower(trimws(names(d)))
    if ("tipologia" %in% names(d)) d$tipologia <- normalizar_tip(d$tipologia, TIPOLOGIAS)
    activos(asegurar_cols_activos(d))
  })
  hist <- reactiveVal(NULL)
  observeEvent(input$csv_hist, {
    d <- tryCatch(parsear_historial(read.csv(input$csv_hist$datapath, fileEncoding = "UTF-8", stringsAsFactors = FALSE)),
                  error = function(e) { showNotification(conditionMessage(e), type = "error", duration = 15); NULL })
    hist(d)
    if (!is.null(d)) showNotification(sprintf("Historial cargado: %d registros, %d a %d.", nrow(d), min(d$anio), max(d$anio)), type = "message")
  })
  output$dl_plantilla_hist <- downloadHandler(
    filename = function() "plantilla_historial_perdidas.csv",
    content = function(f) escribir_csv(plantilla_historial(), f, na = ""))
  output$ui_estado_base <- renderUI({
    e <- estados(); req(nrow(e) > 0)
    selectInput("estado_base", "Clima que representa el pasado (línea base)", choices = setNames(e$estado, e$etiqueta))
  })
  output$ui_modos <- renderUI({
    if (is.null(hist())) return(NULL)
    tagList(
      checkboxInput("excluir_sin_hist", "Dejar fuera del total los canales sin historial (se muestran aparte como exposición)", TRUE),
      selectInput("hist_precios", "Precios del historial",
                  c("Pesos corrientes de cada año (se llevan a pesos de hoy)" = "corrientes", "Ya está en pesos constantes de hoy" = "constantes")),
      conditionalPanel("input.hist_precios == 'corrientes'",
                       numericInput("inflacion", "Inflación anual promedio (%)", 5, min = 0, max = 30, step = 0.5)),
      selectInput("modo_inundacion", "Inundación", c("Base histórica (recomendado)" = "historico", "Curvas calibradas" = "curvas")),
      selectInput("modo_calor", "Calor", c("Base histórica (recomendado)" = "historico", "Curvas calibradas" = "curvas")),
      selectInput("modo_sequia", "Sequía y agua", c("Base histórica (recomendado)" = "historico", "Curvas calibradas" = "curvas")),
      helpText("Los años sin filas en el historial cuentan como años sin pérdida. Registra aquí todas las pérdidas del periodo, no solo los años malos."))
  })
  output$dl_plantilla <- downloadHandler(
    filename = function() "plantilla_activos.csv",
    content = function(f) escribir_csv(activos_ejemplo(), f, na = ""))
  output$tbl_activos <- renderDT({
    datatable(activos(), editable = "cell", rownames = FALSE, options = list(pageLength = 15, scrollX = TRUE))
  })
  observeEvent(input$tbl_activos_cell_edit, {
    activos(editData(activos(), input$tbl_activos_cell_edit, rownames = FALSE))
  })
  observeEvent(input$add_row, {
    d <- activos(); nueva <- d[1, , drop = FALSE]; nueva[1, ] <- NA
    nueva$activo <- paste("Activo", nrow(d) + 1); nueva$tipologia <- input$nueva_tip
    activos(rbind(d, nueva))
  })
  observeEvent(input$del_row, {
    s <- input$tbl_activos_rows_selected
    if (length(s)) activos(activos()[-s, , drop = FALSE])
  })
  
  # --- ayuda: estados (RCP GIRI editable)
  output$tbl_estados <- renderDT({
    e <- estados()
    d <- data.frame(estado = e$estado, etiqueta = e$etiqueta,
                    tipo = ifelse(e$tipo == "wl", "nivel de calentamiento", "escenario + año"), rcp = e$rcp)
    datatable(d, editable = "cell", rownames = FALSE, options = list(pageLength = 20, dom = "t"))
  })
  observeEvent(input$tbl_estados_cell_edit, {
    info <- input$tbl_estados_cell_edit
    e <- estados()
    if (info$col == 3 && tolower(info$value) %in% c("rcp26", "rcp85")) {
      u <- rcp_user(); u[e$estado[info$row]] <- tolower(info$value); rcp_user(u)
    } else {
      showNotification("Solo se puede editar la columna rcp, con rcp26 o rcp85.", type = "warning")
    }
  })
  
  output$tbl_roles <- renderDT({
    datatable(ROLES_VARIABLES, rownames = FALSE, selection = "none", options = list(dom = "t", pageLength = 20)) |>
      formatStyle("rol", backgroundColor = styleEqual(c("Genera pérdida", "Solo contexto"), c("#d4edda", "#f1f1f1")))
  })
  
  # --- ayuda: tipologias (solo lectura)
  output$nota_tip <- renderUI({
    aviso <- attr(TIPOLOGIAS, "aviso")
    tagList(
      if (!is.null(aviso) && !is.na(aviso)) div(class = "alert alert-warning", aviso),
      p("Parámetros por tipología, solo lectura. Los mantiene el equipo técnico en el archivo parametros_tipologias.csv (junto a la app); si no existe se usan los valores internos."),
      p(strong("Fuente actual: "), attr(TIPOLOGIAS, "fuente"), " | ", strong("Versión: "), PARAMS_VERSION),
      p(class = "text-muted", "dano_X es la razón de daño (0 a 1) a X metros de profundidad de inundación. La vulnerabilidad es fija por tipología; por activo solo se aportan datos descriptivos.")
    )
  })
  output$tbl_tip <- renderDT({
    datatable(TIPOLOGIAS, rownames = FALSE, selection = "none", options = list(pageLength = 10, scrollX = TRUE))
  })
  
  # --- verificaciones
  inv <- reactiveVal(data.frame())
  observeEvent(list(input$verificar, input$correr), {
    if (nrow(estados())) inv(inventario_giri(input$root, estados()))
  }, ignoreInit = FALSE)
  output$tbl_inv <- renderDT({
    d <- inv(); req(nrow(d) > 0)
    datatable(d, rownames = FALSE, options = list(pageLength = 20, scrollX = TRUE)) |>
      formatStyle("existe", backgroundColor = styleEqual(c(TRUE, FALSE), c("#d4edda", "#f8d7da")))
  })
  observeEvent(input$verificar, {
    d <- inventario_giri(input$root, estados())
    showNotification(sprintf("Archivos GIRI encontrados: %d de %d", sum(d$existe), nrow(d)),
                     type = if (all(d$existe)) "message" else "warning", duration = 8)
  })
  observeEvent(input$probar_api, {
    e <- estados()
    if (!nrow(e)) return(showNotification("Elige al menos un estado climático.", type = "warning"))
    d <- withProgress(message = "Probando API", value = 0.5,
                      cie_descargar("labour-productivity-loss", e[1, ], input$agg, cache_dir, refrescar = TRUE))
    if (d$ok) {
      p <- tryCatch(cie_parsear(d$texto), error = function(err) NULL)
      showNotification(sprintf("API OK. Estado %s: %d celdas con dato; nivel de calentamiento reportado: %s.",
                               e$etiqueta[1], if (is.null(p)) 0L else nrow(p$grilla),
                               if (is.null(p)) "n/d" else p$wl_api), type = "message", duration = 10)
    } else {
      showNotification(paste("La API no respondió:", d$error), type = "error", duration = 15)
    }
  })
  
  # --- calculo
  observeEvent(input$correr, {
    e <- estados()
    if (!nrow(e)) return(showNotification("Elige al menos un estado climático.", type = "error"))
    g <- inventario_giri(input$root, e)
    if (!any(g$existe)) return(showNotification("No encuentro ningún archivo GIRI en esa carpeta. Revisa la ruta en Avanzado.", type = "error"))
    if (!all(g$existe)) showNotification(sprintf("Faltan %d archivos GIRI; esas capas se tratan como sin dato.", sum(!g$existe)),
                                         type = "warning", duration = 10)
    out <- tryCatch(
      withProgress(message = "Calculando", value = 0.05, {
        n_paso <- nrow(e) * (if (input$solo_nec) length(CIE_VARS_MODELO) + 1 else length(CIE_VARS)) + 8
        correr_modelo(activos(), TIPOLOGIAS, input$root, e, pm = pm_inputs(),
                      agg = input$agg, cache_dir = cache_dir,
                      solo_necesarias = input$solo_nec, refrescar = input$refrescar,
                      historial = if (isTRUE(input$aplicar_cal)) hist() else NULL,
                      estado_base = input$estado_base,
                      excluir_sin_historial = isTRUE(input$excluir_sin_hist %||% TRUE),
                      modos = c(inundacion = input$modo_inundacion %||% "historico", calor = input$modo_calor %||% "historico",
                                sequia = input$modo_sequia %||% "historico"),
                      progreso = function(m) incProgress(0.95 / n_paso, detail = m))
      }),
      error = function(err) { showNotification(conditionMessage(err), type = "error", duration = 20); NULL }
    )
    if (!is.null(out)) {
      res(out)
      if (length(out$estados_omitidos))
        showNotification(paste("Sin datos de la API para:", paste(out$estados_omitidos, collapse = ", "),
                               "(se omitieron). Revisa Ayuda y datos."), type = "warning", duration = 15)
      fallos <- sum(!out$cie_log$ok)
      if (fallos) showNotification(sprintf("%d descargas CIE fallaron; esas variables quedan sin dato.", fallos),
                                   type = "warning", duration = 12)
      nav_select("tabs", "Resultados", session = session)
    }
  })
  
  moneda <- reactive(input$moneda)
  
  output$vacio <- renderUI({
    if (is.null(res()))
      div(class = "alert alert-info",
          "Revisa tu portafolio en la pestaña Portafolio, elige los escenarios y presiona ", strong("Calcular Climate VaR"), ".")
  })
  
  output$aviso_params <- renderUI({
    req(res())
    if (grepl("ilustrativos", PARAMS_VERSION) || grepl("ilustrativos", attr(TIPOLOGIAS, "fuente")))
      div(class = "alert alert-warning",
          "Los parámetros por tipología son ILUSTRATIVOS (", PARAMS_VERSION,
          "). No usar estos resultados como cifra oficial hasta calibrarlos.")
  })
  
  output$ui_cvar <- renderUI({
    r <- res(); req(r)
    cv <- r$climate_var
    if (is.null(cv))
      return(div(class = "alert alert-warning",
                 "Para ver el Climate VaR elige al menos un escenario NGFS con años de referencia y un horizonte posterior al año base. Abajo ves la pérdida de un año por clima."))
    pf <- cv$portafolio
    cajas <- lapply(seq_len(nrow(pf)), function(i) {
      # Descomposicion: pérdida de hoy mantenida (línea base plana, descontada) + aporte del clima (el resto)
      H <- pf$anio_horizonte[i] - pf$anio_base[i]
      fd <- sum((1 + pf$tasa_descuento[i])^-(seq_len(H)))
      base_pv <- cv$base_eal * fd
      tot <- pf$ClimateVaR[i]; aporte <- tot - base_pv; V <- pf$valor_total[i]
      am <- cv$por_amenaza[cv$por_amenaza$escenario == pf$escenario[i] & cv$por_amenaza$ClimateVaR > 0, ]
      ids <- names(AMENAZAS)[match(am$amenaza, unname(AMENAZAS))]
      ap_h <- am$ClimateVaR - cv$base_eal_canal[ids] * fd
      signo <- function(x) paste0(ifelse(x >= 0, "+", "-"), fmt(abs(x)))
      pb <- max(min(base_pv / tot * 100, 100), 0)
      detalle <- if (length(ids)) paste(sprintf("%s %s", tolower(am$amenaza), signo(ap_h)), collapse = " | ") else ""
      value_box(
        title = paste0("Climate VaR, ", pf$escenario[i], " (", pf$anio_base[i], " a ", pf$anio_horizonte[i], ")"),
        value = paste(fmt(tot), moneda()),
        p(paste0(fmt(pf$ClimateVaR_pct[i], 2), "% del valor del portafolio (promedio)")),
        div(style = "display:flex;height:10px;border-radius:5px;overflow:hidden;background:rgba(255,255,255,.35);margin:6px 0;",
            div(style = sprintf("width:%s%%;background:rgba(255,255,255,.95);", round(pb, 1))),
            div(style = sprintf("width:%s%%;background:rgba(0,0,0,.45);", round(100 - pb, 1)))),
        p(class = "small mb-1", HTML(sprintf("<b>Pérdida de hoy mantenida:</b> %s (%s%% del valor, %s%% del total)",
                                             fmt(base_pv), fmt(base_pv / V * 100, 2), fmt(pb, 0)))),
        p(class = "small mb-1", HTML(sprintf("<b>Aporte del clima:</b> %s (%s puntos del valor, %s%% del total)",
                                             signo(aporte), fmt(aporte / V * 100, 2), fmt(100 - pb, 0)))),
        if (nzchar(detalle)) p(class = "small mb-0", paste0("Aporte por canal: ", detalle)),
        theme = c("primary", "danger", "warning", "success")[(i - 1) %% 4 + 1])
    })
    tagList(
      h4("Climate VaR"),
      p(class = "text-muted small", sprintf("Valor presente de las pérdidas por clima entre %d y %d, con descuento real de %s%% y pesos constantes. Es el promedio, el Climate VaR central, separado en la pérdida de hoy mantenida (igual en todos los escenarios) y el aporte del clima (lo que cambia entre escenarios); los años malos se ven abajo, año por año.",
                                            pf$anio_base[1], pf$anio_horizonte[1], fmt(pf$tasa_descuento[1] * 100, 1))),
      div(class = "alert alert-secondary",
          HTML(sprintf("<b>Punto de partida: lo que la empresa pierde hoy.</b> Con el clima de la línea base, la pérdida anual esperada es <b>%s %s</b> (%s%% del valor). El Climate VaR de abajo suma ese nivel durante el horizonte y lo que agrega el clima.",
                       fmt(cv$base_eal), moneda(), fmt(cv$base_eal / cv$valor_total * 100, 2)))),
      do.call(layout_columns, c(list(col_widths = rep(if (nrow(pf) <= 2) 6 else 4, nrow(pf))), cajas)),
      card(card_header("Climate VaR por horizonte y tasa de descuento: lo que ya pierde la empresa y lo que agrega el clima"),
           p(class = "small text-muted", "Promedios. La pérdida de hoy mantenida es la pérdida de la línea base sin cambio climático. El aporte del clima es la diferencia. Parte del aporte en los primeros años es el salto entre la línea base y el primer año de referencia del escenario, no una tendencia."),
           div(class = "mb-2", downloadButton("dl_cv_hor", "Horizontes (CSV)", class = "btn-sm")),
           DTOutput("tbl_cv_hor")),
      card(card_header(paste0("Un año malo (1 de cada ", round(1 / (1 - r$alpha)), "): cuánto pierde la empresa en un solo año")),
           p(class = "small text-muted", "Es la pérdida de un solo año que se supera con probabilidad ", fmt((1 - r$alpha) * 100), "%. Se calcula con la simulación de cada año de referencia, por eso sí responde al clima: compara hoy con 2030, 2050 y los años siguientes. No es una suma de años y no se descuenta."),
           div(class = "mb-2", downloadButton("dl_cv_malo", "Año malo (CSV)", class = "btn-sm")),
           DTOutput("tbl_cv_malo")),
      div(class = "alert alert-secondary small",
          "Lectura de la variabilidad: la dispersión entre años (qué tan seguidos y fuertes son los eventos) se mantiene igual en todos los escenarios, porque los datos de clima disponibles dan niveles medios y no cambios en la variabilidad. Por eso el clima sube el nivel de la pérdida, y el año malo crece junto con el promedio. No se muestra un escenario adverso de varios años: sumar muchos años independientes diluye la dispersión y no reflejaría el efecto del clima."),
      layout_columns(col_widths = c(6, 6),
                     card(card_header("Pérdida anual esperada en el tiempo"), plotOutput("p_cv_tray", height = 300)),
                     card(card_header("¿De qué amenaza viene el Climate VaR?"), plotOutput("p_cv_amenaza", height = 300))),
      card(card_header("Climate VaR por activo"),
           div(class = "mb-2", downloadButton("dl_cv_activo", "Por activo (CSV)", class = "btn-sm"),
               downloadButton("dl_cv_port", "Portafolio (CSV)", class = "btn-sm")),
           DTOutput("tbl_cv_activo")))
  })
  output$p_cv_tray <- renderPlot({
    r <- res(); req(r, r$climate_var)
    ggplot(r$climate_var$trayectoria, aes(anio, perdida_anual_esperada, color = escenario)) +
      geom_line(linewidth = 1.2) + scale_y_continuous(labels = comma) +
      labs(x = NULL, y = paste("Pérdida anual esperada,", moneda()), color = "Escenario",
           caption = "Entre años de referencia se interpola; después del último se mantiene.") + tema
  })
  output$p_cv_amenaza <- renderPlot({
    r <- res(); req(r, r$climate_var)
    ggplot(r$climate_var$por_amenaza, aes(escenario, ClimateVaR, fill = amenaza)) +
      geom_col(width = 0.6) + scale_y_continuous(labels = comma) +
      scale_fill_manual(values = PAL_AMENAZA, name = NULL) +
      labs(x = NULL, y = paste("Climate VaR promedio,", moneda())) + tema
  })
  output$tbl_cv_activo <- renderDT({
    r <- res(); req(r, r$climate_var)
    datatable(r$climate_var$por_activo, rownames = FALSE, options = list(pageLength = 20, scrollX = TRUE)) |>
      formatRound(setdiff(names(r$climate_var$por_activo), c("escenario", "activo", "tipologia")), 2)
  })
  output$tbl_cv_hor <- renderDT({
    r <- res(); req(r, r$climate_var$horizontes)
    d <- r$climate_var$horizontes
    datatable(d, rownames = FALSE, options = list(pageLength = 12, scrollX = TRUE)) |>
      formatRound(c("ClimateVaR_promedio", "perdida_de_hoy_mantenida", "aporte_del_clima"), 0) |>
      formatRound(c("aporte_del_clima_pct", "tasa_descuento_pct"), 1)
  })
  output$tbl_cv_malo <- renderDT({
    r <- res(); req(r, r$climate_var$ano_malo)
    d <- r$climate_var$ano_malo
    datatable(d, rownames = FALSE, options = list(pageLength = 12, scrollX = TRUE)) |>
      formatRound(c("perdida_esperada_anual", "perdida_ano_malo"), 0) |>
      formatRound(c("ano_malo_veces_promedio", "ano_malo_pct_valor"), 2) |>
      formatRound("probabilidad_ano_malo", 3)
  })
  output$dl_cv_malo <- downloadHandler(filename = function() "climate_var_ano_malo.csv",
                                       content = function(f) escribir_csv(res()$climate_var$ano_malo, f))
  output$dl_cv_hor <- downloadHandler(filename = function() "climate_var_horizontes.csv",
                                      content = function(f) escribir_csv(res()$climate_var$horizontes, f))
  output$dl_cv_activo <- downloadHandler(filename = function() "climate_var_por_activo.csv",
                                         content = function(f) escribir_csv(res()$climate_var$por_activo, f))
  output$dl_cv_port <- downloadHandler(filename = function() "climate_var_portafolio.csv",
                                       content = function(f) escribir_csv(res()$climate_var$portafolio, f))
  
  output$aviso_hist <- renderUI({
    r <- res(); req(r)
    ex <- r$canales_excluidos
    tagList(
      lapply(r$avisos_historial, function(x) div(class = "alert alert-warning", x)),
      if (length(ex)) {
        eb <- r$calibracion$estado_base[1]
        a <- r$por_amenaza[r$por_amenaza$estado == eb & !r$por_amenaza$incluido_en_total, ]
        div(class = "alert alert-warning",
            HTML(sprintf("<b>Fuera del total por no tener historial:</b> %s. Con las curvas ilustrativas, su pérdida esperada en la línea base sería %s %s al año. Se muestra solo como exposición y no está sumada al Climate VaR.",
                         paste(a$amenaza, collapse = ", "), fmt(sum(a$EAL_sin_calibrar)), moneda())))
      })
  })
  output$aviso_cal <- renderUI({
    r <- res(); req(r)
    if (is.null(r$calibracion))
      div(class = "alert alert-light border",
          "Sin historial: las cifras salen solo de las curvas ilustrativas por tipología, así que sirven para ver exposición y priorizar, no como pérdida esperada. ",
          "Carga el historial de pérdidas de la empresa para que el pasado sea la línea base.")
    else
      div(class = "alert alert-success",
          "Calibrado con el historial de la empresa (", r$calibracion$anos_historia[1], " años; línea base ",
          etq()[[r$calibracion$estado_base[1]]], "). Mira abajo cuánto se movió cada canal.")
  })
  output$ui_cal <- renderUI({
    r <- res(); req(r, r$calibracion)
    card(card_header("Calibración con el historial de la empresa"),
         p(class = "small text-muted", "Base histórica: la pérdida del pasado es el punto de partida y el clima solo la proyecta (factor completo). Curvas calibradas: las curvas mandan y el historial las ajusta con un peso que crece con los años de historia. Si el historial trae activos, cada activo se acerca a lo suyo y el total de la empresa se mantiene. El factor se aplica igual a todos los climas."),
         DTOutput("tbl_cal"),
         h6(class = "mt-3", "Revisión de la cola: el peor año observado frente al modelo"), DTOutput("tbl_cola"))
  })
  output$tbl_cal <- renderDT({
    r <- res(); req(r, r$calibracion)
    d <- r$calibracion[, c("canal", "anos_historia", "anos_efectivos", "perdida_observada_anual", "EAL_modelo_sin_calibrar",
                           "razon_obs_modelo", "credibilidad", "factor_aplicado", "modo_efectivo", "nivel", "incluido_en_total", "nota")]
    datatable(d, rownames = FALSE, selection = "none", options = list(dom = "t", scrollX = TRUE)) |>
      formatRound(c("perdida_observada_anual", "EAL_modelo_sin_calibrar"), 1) |>
      formatRound(c("anos_efectivos", "razon_obs_modelo", "credibilidad", "factor_aplicado"), 2)
  })
  output$tbl_cola <- renderDT({
    r <- res(); req(r, r$revision_cola)
    d <- r$revision_cola[, c("peor_ano_observado", "prob_modelada_de_superarla", "veces_esperadas_en_el_periodo", "lectura")]
    datatable(d, rownames = FALSE, selection = "none", options = list(dom = "t", scrollX = TRUE)) |>
      formatRound(c("peor_ano_observado"), 1) |> formatRound(c("prob_modelada_de_superarla", "veces_esperadas_en_el_periodo"), 3)
  })
  
  # Lectura rapida en lenguaje simple
  output$lectura <- renderUI({
    r <- res(); req(r)
    p <- r$portafolio; n <- nrow(p)
    cada <- round(1 / (1 - r$alpha))
    fuente_principal <- function(est) {
      a <- r$por_amenaza[r$por_amenaza$estado == est, ]
      a <- a[order(-a$Cola_aporte), ][1, ]
      sprintf("%s (%s%% de la pérdida en años extremos)", a$amenaza, fmt(a$Cola_aporte / sum(r$por_amenaza$Cola_aporte[r$por_amenaza$estado == est]) * 100))
    }
    items <- lapply(seq_len(n), function(i) {
      tags$li(HTML(sprintf(
        "<b>Clima %s</b>: en un año malo (1 de cada %d) el portafolio pierde en promedio <b>%s %s</b> (%s%% de su valor). Fuente principal: %s.",
        etq()[[p$estado[i]]], cada, fmt(p$Cola_anual[i]), moneda(), fmt(p$Cola_anual_pct[i], 1), fuente_principal(p$estado[i]))))
    })
    cmp <- if (n > 1 && p$Cola_anual[1] > 0) {
      cambio <- (p$Cola_anual[n] / p$Cola_anual[1] - 1) * 100
      tags$p(class = "mb-0", HTML(sprintf("Pasar de %s a %s cambia la pérdida en años extremos en <b>%s%%</b>.",
                                          etq()[[p$estado[1]]], etq()[[p$estado[n]]],
                                          paste0(ifelse(cambio >= 0, "+", ""), fmt(cambio, 0)))))
    }
    div(class = "alert alert-secondary", tags$ul(items), cmp)
  })
  
  output$cajas <- renderUI({
    r <- res(); req(r)
    p <- r$portafolio
    a <- paste0(round(r$alpha * 100), "%")
    n <- nrow(p)
    cajas <- lapply(seq_len(n), function(i) {
      est <- r$estados[r$estados$estado == p$estado[i], ]
      value_box(
        title = paste0("Clima ", est$etiqueta, ": pérdida en años malos (promedio, nivel ", a, ")"),
        value = paste(fmt(p$Cola_anual[i]), moneda()),
        p(paste0(fmt(p$Cola_anual_pct[i], 2), "% del valor del portafolio")),
        p(class = "small", paste0("Pérdida esperada en un año típico: ", fmt(p$EAL[i]), " (", fmt(p$EAL_pct[i], 2), "%)")),
        theme = if (n == 1) "primary" else if (i == 1) "success" else if (i == n) "danger" else "warning"
      )
    })
    do.call(layout_columns, c(list(col_widths = rep(if (n <= 2) 6 else 4, n)), cajas))
  })
  
  tema <- theme_minimal(base_size = 13)
  
  output$p_curva <- renderPlot({
    r <- res(); req(r)
    ggplot(r$curvas, aes(prob_excedencia, perdida, color = estado)) +
      geom_line(linewidth = 1.2) +
      geom_vline(xintercept = 1 - r$alpha, linetype = "dashed", color = "grey40") +
      scale_x_log10(labels = percent_format(accuracy = 0.1)) +
      scale_y_continuous(labels = comma) +
      scale_color_manual(values = cols(), labels = etq(), name = "Clima") +
      labs(x = "Probabilidad de que la pérdida de un año sea al menos esta (escala log)",
           y = paste("Pérdida anual,", moneda()),
           caption = "Línea punteada: desde ahí se promedia la pérdida en años malos. Simulación, no pronóstico.") + tema
  })
  
  output$p_amenaza <- renderPlot({
    r <- res(); req(r)
    ggplot(r$por_amenaza, aes(estado, EAL, fill = amenaza)) +
      geom_col(width = 0.6) +
      scale_x_discrete(labels = etq()) +
      scale_y_continuous(labels = comma) +
      scale_fill_manual(values = PAL_AMENAZA, name = NULL) +
      labs(x = NULL, y = paste("Pérdida esperada anual,", moneda())) + tema +
      theme(axis.text.x = element_text(angle = 25, hjust = 1))
  })
  
  output$p_activo <- renderPlot({
    r <- res(); req(r)
    ggplot(r$por_activo, aes(reorder(activo, Cola_aporte), Cola_aporte, fill = estado)) +
      geom_col(position = position_dodge(width = 0.7), width = 0.6) +
      coord_flip() +
      scale_y_continuous(labels = comma) +
      scale_fill_manual(values = cols(), labels = etq(), name = "Clima") +
      labs(x = NULL, y = paste("Pérdida media del activo en los años extremos (aporte a los años malos),", moneda())) + tema
  })
  
  tabla_res <- reactive({
    r <- res(); req(r)
    r$por_activo |> dplyr::mutate(estado = unname(etq()[estado]))
  })
  output$tbl_res <- renderDT({
    datatable(tabla_res(), rownames = FALSE, options = list(pageLength = 20, scrollX = TRUE)) |>
      formatRound(c("EAL", paste0("EAL_", names(AMENAZAS)), "Cola_aporte",
                    "Cola_aporte_pct_portafolio", "EAL_pct_valor"), 2)
  })
  output$dl_activo <- downloadHandler(
    filename = function() "cvar_por_activo.csv",
    content = function(f) escribir_csv(tabla_res(), f))
  output$dl_port <- downloadHandler(
    filename = function() "cvar_portafolio.csv",
    content = function(f) {
      p <- res()$portafolio; p$estado <- unname(etq()[p$estado])
      escribir_csv(p, f)
    })
  output$dl_sup <- downloadHandler(
    filename = function() "cvar_hoja_de_supuestos.csv",
    content = function(f) escribir_csv(res()$supuestos, f))
  
  # --- tablas de exposicion (en Ayuda y datos)
  output$tbl_wl <- renderDT({
    r <- res(); req(r)
    w <- r$wl_api |> dplyr::filter(estado %in% r$estados$estado) |> dplyr::group_by(estado) |>
      dplyr::summarise(nivel_calentamiento_API = paste(sort(unique(wl_api)), collapse = ", "), .groups = "drop") |>
      dplyr::mutate(estado = unname(etq()[estado]))
    datatable(w, rownames = FALSE, options = list(dom = "t"))
  })
  output$tbl_expo <- renderDT({
    r <- res(); req(r)
    w <- r$expo |>
      dplyr::filter(estado %in% r$estados$estado) |>
      dplyr::mutate(estado = unname(etq()[estado])) |>
      tidyr::pivot_wider(names_from = variable, values_from = valor)
    datatable(w, rownames = FALSE, options = list(pageLength = 15, scrollX = TRUE)) |>
      formatRound(setdiff(names(w), c("activo", "estado")), 2)
  })
  output$tbl_inund <- renderDT({
    r <- res(); req(r)
    w <- r$inund |>
      dplyr::mutate(estado = unname(etq()[estado]), rp = paste0("RP", rp)) |>
      tidyr::pivot_wider(names_from = rp, values_from = profundidad_m)
    datatable(w, rownames = FALSE, options = list(pageLength = 15, scrollX = TRUE)) |>
      formatRound(setdiff(names(w), c("activo", "estado")), 2)
  })
  output$tbl_log <- renderDT({
    r <- res(); req(r)
    datatable(r$cie_log |> dplyr::mutate(estado = ifelse(estado %in% names(etq()), unname(etq()[estado]), estado)),
              rownames = FALSE, options = list(pageLength = 15, scrollX = TRUE)) |>
      formatStyle("ok", backgroundColor = styleEqual(c(TRUE, FALSE), c("#d4edda", "#f8d7da")))
  })
  
  # --- mapas: riesgo (anos malos) y exposicion (CIE grilla, GIRI en los activos)
  output$ui_mapa <- renderUI({
    if (!HAY_LEAFLET) return(p("Instala el paquete leaflet para ver los mapas: install.packages('leaflet')"))
    r <- res()
    if (is.null(r)) return(p("Calcula primero para ver los mapas."))
    tagList(
      layout_columns(
        col_widths = c(4, 4, 4),
        radioButtons("mapa_tipo", "Qué quieres ver",
                     c("Riesgo: aporte de cada activo a la pérdida en años malos" = "cvar",
                       "Exposición climática (CIE)" = "cie",
                       "Exposición a inundación (GIRI)" = "giri")),
        radioButtons("mapa_estado", "Clima", choices = setNames(r$estados$estado, r$estados$etiqueta)),
        uiOutput("ui_mapa_extra")
      ),
      leaflet::leafletOutput("mapa", height = 560),
      uiOutput("nota_mapa")
    )
  })
  output$ui_mapa_extra <- renderUI({
    r <- res(); req(r, input$mapa_tipo)
    if (input$mapa_tipo == "cie") {
      v <- intersect(names(NOMBRES_VARS), unique(r$expo$variable))
      tagList(
        selectInput("mapa_var", "Variable", choices = setNames(v, NOMBRES_VARS[v])),
        checkboxInput("mapa_diff", paste("Mostrar cambio respecto a", r$estados$etiqueta[1]), FALSE)
      )
    } else if (input$mapa_tipo == "giri") {
      tagList(
        selectInput("mapa_rp", "Periodo de retorno (años)", choices = RP_GIRI, selected = 100),
        checkboxInput("mapa_raster", "Mostrar el mapa de inundación (raster) alrededor de cada activo", TRUE),
        numericInput("mapa_radio_km", "Radio del mapa alrededor de cada activo (km)", 25, min = 2, max = 100, step = 5)
      )
    }
  })
  output$nota_mapa <- renderUI({
    req(input$mapa_tipo)
    txt <- switch(input$mapa_tipo,
                  cvar = "Tamaño y color: aporte de cada activo a la pérdida del portafolio en los años malos del clima elegido.",
                  cie = "Celdas de la grilla CIE (0.5°). Los círculos son los activos, con el valor de la celda más cercana.",
                  giri = "Raster de profundidad de inundación GIRI (m) en una ventana alrededor de cada activo, del clima y período de retorno elegidos; en el modo de mezcla combina rcp26 y rcp85 como el cálculo. Los círculos muestran la profundidad que usa el modelo en cada activo (máximo dentro del radio de búsqueda). Las celdas secas no se pintan. Se reduce la resolución si la ventana es muy grande.")
    p(class = "text-muted small mt-2", txt)
  })
  if (HAY_LEAFLET) {
    output$mapa <- leaflet::renderLeaflet({
      r <- res(); req(r, input$mapa_estado, input$mapa_tipo)
      est <- input$mapa_estado
      overlay <- character(0)
      a <- activos()[, c("activo", "lat", "lon")]
      m <- leaflet::leaflet() |>
        leaflet::addTiles(group = "OpenStreetMap") |>
        leaflet::addProviderTiles("Esri.WorldImagery", group = "Satélite (Esri)") |>
        leaflet::addProviderTiles("Esri.WorldTopoMap", group = "Topográfico (Esri)") |>
        leaflet::fitBounds(min(a$lon) - 1.5, min(a$lat) - 1.5, max(a$lon) + 1.5, max(a$lat) + 1.5)
      
      if (input$mapa_tipo == "cvar") {
        d <- dplyr::filter(r$por_activo, estado == est) |> dplyr::left_join(a, by = "activo")
        pal <- leaflet::colorNumeric(c("#2A9D8F", "#E9C46A", "#D1495B"), d$Cola_aporte)
        m <- m |>
          leaflet::addCircleMarkers(
            data = d, lng = ~lon, lat = ~lat, radius = ~8 + 22 * Cola_aporte / max(Cola_aporte),
            color = "white", weight = 1.5, fillColor = ~pal(Cola_aporte), fillOpacity = 0.9, label = ~activo,
            popup = ~paste0("<b>", activo, "</b><br>", tipologia,
                            "<br>Pérdida esperada anual: ", fmt(EAL),
                            "<br>Aporte a años malos: ", fmt(Cola_aporte),
                            "<br>Inundación: ", fmt(EAL_inundacion), " | Calor: ", fmt(EAL_calor),
                            "<br>Sequía y agua: ", fmt(EAL_sequia))) |>
          leaflet::addLegend("bottomright", pal = pal, values = d$Cola_aporte, title = "Aporte a años malos")
        
      } else if (input$mapa_tipo == "cie") {
        req(input$mapa_var)
        v <- input$mapa_var
        g <- r$grillas[[paste(est, v, sep = "|")]]
        shiny::validate(shiny::need(!is.null(g) && nrow(g) > 0, "Sin datos CIE para esta variable y estado."))
        ref <- r$estados$estado[1]
        dif <- isTRUE(input$mapa_diff) && est != ref
        av <- dplyr::filter(r$expo, estado == est, variable == v) |> dplyr::select(activo, valor)
        if (dif) {
          g0 <- r$grillas[[paste(ref, v, sep = "|")]]
          shiny::validate(shiny::need(!is.null(g0) && nrow(g0) > 0, "Sin datos CIE del estado de referencia."))
          g <- dplyr::inner_join(g, dplyr::rename(g0, valor0 = valor), by = c("lat", "lon")) |>
            dplyr::mutate(valor = valor - valor0)
          av0 <- dplyr::filter(r$expo, estado == ref, variable == v) |> dplyr::select(activo, valor0 = valor)
          av <- dplyr::left_join(av, av0, by = "activo") |> dplyr::mutate(valor = valor - valor0)
        }
        shiny::validate(shiny::need(nrow(g) > 0, "Sin celdas comunes entre los estados."))
        if (dif) {
          lim <- max(abs(g$valor), 1e-9)
          pal <- leaflet::colorNumeric(c("#2c7bb6", "#ffffbf", "#d7191c"), domain = c(-lim, lim))
        } else {
          rg <- range(g$valor); if (diff(rg) == 0) rg <- rg + c(-1e-9, 1e-9)
          pal <- leaflet::colorNumeric(c("#FFF7BC", "#FEC44F", "#D95F0E", "#7F0000"), domain = rg)
        }
        av <- dplyr::left_join(a, av, by = "activo")
        titulo <- paste0(NOMBRES_VARS[[v]], if (dif) paste0("<br>(cambio vs ", r$estados$etiqueta[1], ")") else "")
        m <- m |>
          leaflet::addRectangles(
            data = g, lng1 = ~lon - 0.25, lat1 = ~lat - 0.25, lng2 = ~lon + 0.25, lat2 = ~lat + 0.25,
            fillColor = ~pal(valor), fillOpacity = 0.7, stroke = FALSE,
            label = ~paste0(round(valor, 2))) |>
          leaflet::addCircleMarkers(
            data = av, lng = ~lon, lat = ~lat, radius = 7, color = "black", weight = 1.5,
            fillColor = "white", fillOpacity = 1, label = ~activo,
            popup = ~paste0("<b>", activo, "</b><br>", NOMBRES_VARS[[v]], ": ", round(valor, 2))) |>
          leaflet::addLegend("bottomright", pal = pal, values = g$valor, title = titulo)
        
      } else {
        req(input$mapa_rp)
        rp_sel <- as.numeric(input$mapa_rp)
        d <- dplyr::filter(r$inund, estado == est, rp == rp_sel) |>
          dplyr::left_join(a, by = "activo")
        mx_pts <- max(d$profundidad_m, 0.01, na.rm = TRUE)
        capas <- list()
        if (isTRUE(input$mapa_raster %||% TRUE)) {
          est_row <- r$estados[r$estados$estado == est, ][1, ]
          rad <- input$mapa_radio_km %||% 25
          capas <- withProgress(message = "Leyendo mapas GIRI", value = 0, {
            lapply(seq_len(nrow(a)), function(i) {
              incProgress(1 / nrow(a), detail = a$activo[i])
              tryCatch(giri_capa_activo(input$root, est_row, rp_sel, a$lat[i], a$lon[i], rad, r$unidad_profundidad),
                       error = function(err) NULL)
            })
          })
          capas <- capas[!vapply(capas, is.null, logical(1))]
        }
        mx_r <- suppressWarnings(max(vapply(capas, function(x) as.numeric(terra::global(x, "max", na.rm = TRUE)[[1]]), numeric(1)),
                                     na.rm = TRUE))
        mx <- max(mx_pts, if (is.finite(mx_r)) mx_r else 0)
        pal <- leaflet::colorNumeric(c("#E0F3FF", "#6BAED6", "#08306B"), domain = c(0, mx), na.color = "transparent")
        for (x in capas) {
          xl <- raster_para_leaflet(x)
          if (!is.null(xl))
            m <- leaflet::addRasterImage(m, xl, colors = pal, opacity = 0.75, method = "ngb",
                                         group = "Inundación GIRI (raster)", maxBytes = 8 * 1024 * 1024)
        }
        if (length(capas)) overlay <- "Inundación GIRI (raster)"
        m <- m |>
          leaflet::addCircleMarkers(
            data = d, lng = ~lon, lat = ~lat, radius = 11, color = "black", weight = 1.5,
            fillColor = ~pal(ifelse(is.na(profundidad_m), 0, profundidad_m)), fillOpacity = 0.95, label = ~activo,
            popup = ~paste0("<b>", activo, "</b><br>Profundidad RP", rp, ": ", round(profundidad_m, 2), " m")) |>
          leaflet::addLegend("bottomright", pal = pal, values = c(0, mx),
                             title = paste0("Profundidad (m)<br>RP", input$mapa_rp))
        if (!length(capas) && isTRUE(input$mapa_raster %||% TRUE))
          showNotification("No encontré los archivos GIRI de esa ventana: solo se muestran los activos.", type = "warning")
      }
      m |> leaflet::addLayersControl(baseGroups = c("OpenStreetMap", "Satélite (Esri)", "Topográfico (Esri)"),
                                     overlayGroups = if (length(overlay)) overlay else NULL,
                                     options = leaflet::layersControlOptions(collapsed = TRUE))
    })
  }
  
  output$metodologia <- renderUI({
    HTML("
    <p><b>Idea general.</b> Para cada activo y cada clima elegido se estima la pérdida de un año en tres canales (inundación, calor y sequía y agua),
    se simulan miles de años, se suman las pérdidas del portafolio y se calcula la pérdida de un año malo. Con eso se arma el <b>Climate VaR</b>: el valor presente de las pérdidas por clima entre hoy y un horizonte, en cada escenario.</p>
    <p><b>Lectura de corto plazo.</b> La app muestra primero la pérdida anual de hoy (línea base) y una tabla del Climate VaR promedio a 5, 10 y 25 años con tasas de 2%, 5% y 10%, separando lo que la empresa ya pierde (la pérdida de hoy mantenida) de lo que agrega el clima. Así se puede conversar con la empresa desde lo cercano y ver cuánto pesa la tasa de descuento.</p>\n    <p><b>Climate VaR.</b> Parte del año base con el clima de la línea base y llega a cada escenario NGFS en sus años de referencia (2030, 2050, etc.); entre años se interpola y después del último se mantiene. Cada año se sortea de las simulaciones, así que los años son independientes entre sí y los activos y canales de un mismo año se mueven juntos. Las pérdidas de cada año se descuentan con una tasa real editable (5% por defecto, pesos constantes) y se suman. El <b>promedio</b> es el Climate VaR central. No se presenta un escenario adverso de varios años: al sumar años independientes la dispersión se diluye y el clima solo aparece como un cambio de nivel. Para ver el riesgo de cola se muestra el <b>año malo</b> (pérdida de un solo año superada con probabilidad 1 menos el percentil), en el año base y en cada año de referencia de los escenarios. La variabilidad entre años es la misma en todos los escenarios porque los datos de clima no informan cambios en ella. Se muestra en pesos y como % del valor del portafolio, por escenario, canal y activo. No se ponderan escenarios entre sí.</p>
    <p><b>Qué aporta el usuario y qué es fijo.</b> Obligatorio: ubicación, tipología, costo de reposición e ingresos anuales de cada activo. Opcional: el historial de pérdidas de la empresa por canal y año, que calibra el modelo, y campos descriptivos (pisos, sótano, altura del primer piso, medidas de protección, días de parada) que todavía no entran al cálculo.
    Las curvas de daño y los parámetros por tipología son fijos y versionados, para que los resultados sean comparables y auditables. La hoja de supuestos con cada descarga permite reproducir cualquier cifra.</p>
    <p><b>Para qué sirve.</b> Muestra la exposición y la pérdida indicativa de cada activo y canal para priorizar dónde mirar primero y qué medidas estudiar. <b>No es un retorno de la adaptación</b>: eso exige modelar la vulnerabilidad de cada activo y cuánto reduce la pérdida cada medida, algo que esta versión no hace.</p>
    <p><b>Modelo mixto.</b> Con historial de pérdidas, el pasado es la línea base por defecto: la pérdida anual promedio observada de cada canal se proyecta con el cambio del peligro entre el clima del pasado y el clima futuro. Las curvas por activo solo aportan la forma de la distribución y el reparto entre activos. El usuario puede elegir por canal usar las curvas calibradas en lugar de la base histórica. El historial puede ser de la empresa (sin columna activo) o por activo, y las filas sin canal se reparten entre canales con el modelo y se marcan como estimado. Sin historial, solo hay curvas ilustrativas.</p>
    <p><b>Calidad del historial.</b> (1) Los canales sin registros en el historial no se suman al total por defecto: se muestran aparte como exposición con las curvas ilustrativas. (2) Las pérdidas de años pasados se llevan a pesos de hoy con una inflación anual editable, o se declaran ya en pesos constantes. (3) El campo anio_inicio de cada activo corrige el historial por el tamaño que tenía el portafolio: el periodo cuenta en años efectivos, ponderados por el valor de los activos que ya existían. (4) La app avisa si la escala del historial parece de otra unidad.</p>
    <p><b>Detalle de la calibración.</b> Se compara la pérdida anual promedio observada de cada canal (contando los años sin pérdida) con la que da el modelo en el clima que representa el pasado. El factor resultante pesa por años de historia: con N años y k = 10, el peso es N/(N+k), así que con 5 años se confía poco en lo observado y con 30 se confía bastante. El factor se aplica a todos los climas, queda limitado entre un mínimo y un máximo y se muestra con una revisión de la cola (el peor año observado frente al modelo). Asume que la relación entre modelo y realidad de ese canal se mantiene hacia adelante.</p>
    <p><b>Climas.</b> Las amenazas CIE v2 se descargan en vivo por <b>nivel de calentamiento</b> o por <b>escenario NGFS + año</b>.
    Los climas no son probabilidades ni se ponderan entre sí. El nivel de 3.0 °C subestima la severidad real del RCP8.5.
    La inundación GIRI solo existe para rcp26 y rcp85, así que cada clima se asigna a uno de los dos (aproximación editable).</p>
    <p><b>Inundación en el tiempo.</b> GIRI solo trae dos futuros (rcp26 y rcp85), cada uno con mapas de profundidad para períodos de retorno de 25, 50, 100 y 500 años, sin año y sin mapa del clima presente. Por defecto, para cada clima se interpolan las profundidades de los dos archivos según el calentamiento que reporta la API de CIE (por defecto, rcp26 equivale a 2.0 °C y rcp85 a 3.0 °C, editable). Como cada mapa ya es el evento de ese período de retorno en su propio clima, cambian a la vez la profundidad y el área inundada, y no se desplaza además el período de retorno. Por física, la profundidad con más calentamiento no puede ser menor: si rcp85 sale más bajo que rcp26 en un sitio (ruido entre modelos), se usa el de rcp26. Antes de rcp26 y después de rcp85 no se extrapola, así que en los años cercanos la inundación casi no cambia. Los archivos solo guardan celdas inundadas: una celda vacía es seca. Modos alternativos: un archivo de referencia con el caudal de ríos de CIE moviendo la frecuencia, o un archivo fijo por clima.</p>\n    <p><b>Inundación.</b> Profundidad en el activo para RP 25, 50, 100 y 500 años; curva profundidad-daño de la tipología más días de interrupción. Bajo el periodo de retorno &quot;sin daño&quot; la pérdida es cero y sobre RP500 se mantiene la de RP500 (cola subestimada).</p>
    <p><b>Calor.</b> Pérdida base = ingresos x intensidad laboral x pérdida de productividad (%) de CIE, que ya integra temperatura y humedad. Cada año simulado multiplica la base por una severidad aleatoria con media 1.</p>
    <p><b>Sequía y agua.</b> El SPEI de CIE define el nivel de sequía del clima elegido; cada año simulado se sortea alrededor de ese nivel. La pérdida empieza en sequía moderada (SPEI -1) y crece hasta la sequía muy extrema (SPEI -2.5). El índice de estrés hídrico (WSI, demanda sobre oferta) amplifica o reduce la pérdida según qué tan escaso es el agua en el sitio; CIE y Aqueduct consideran estrés alto sobre 0.4. La base son los ingresos dependientes de agua.</p>
    <p><b>Dependencia entre canales.</b> Calor y sequía comparten un factor común (años tipo El Niño: calientes y secos) y los activos cercanos se mueven juntos. Esto hace que estos canales sí pesen en los años extremos.</p>
    <p><b>Sin doble conteo.</b> Cada variable CIE alimenta como máximo un canal y cada canal tiene un solo mecanismo de pérdida. Las variables de lluvia extrema de CIE (rx5day, rx1day) vienen como cambio relativo en %, no en mm, y se solapan con la inundación, por eso no suman pérdida. Las demás variables de calor y de déficit de agua son insumos de los canales ya incluidos y se muestran solo como contexto.</p>
    <p><b>Métricas.</b> Climate VaR: promedio del valor presente de las pérdidas en el horizonte. Para un solo año: pérdida esperada, VaR anual (pérdida superada 1 de cada N años) y pérdida en años malos (promedio de los años iguales o peores que el VaR anual). Los aportes por activo y canal suman exactamente el total.</p>
    <p><b>Límites.</b> Es un Climate VaR proxy: no incluye riesgo de transición ni efectos en el valor por cambios de demanda o precios, y supone años independientes (sin persistencia entre años secos o cálidos). Los umbrales, curvas, coeficientes y variabilidades son valores ilustrativos que hay que calibrar. Las tres variables de pérdida de CIE vienen como valores absolutos (no como cambio), según el catálogo de la API. La variabilidad anual del calor y del SPEI, los coeficientes de pérdida y las correlaciones son supuestos. No incluye inundación costera ni marejada (CIE no los cubre), incendios, viento, deslizamientos ni efectos en cadena. Úsalo para priorizar y comparar, no como cifra regulatoria sin validación. Con historial corto o con pocas pérdidas registradas, la calibración casi no mueve el modelo, y eso es lo correcto.</p>")
  })
}

shinyApp(ui, server)