"""
CLIMATE RISK PORTFOLIO EXPLORER - Módulo Climate VaR (proxy)
SEI Latinoamérica

Traducción a Python, línea por línea, del motor de cálculo de "climate_var_aura 2.R"
(PARTE 1: MOTOR DE CALCULO), de Juan Sebastián Herrera.

Regla de esta traducción: dar EXACTAMENTE los mismos resultados que R. Por eso:
  - se conservan los nombres, el orden de las operaciones y los supuestos del original,
    incluso donde el original podría discutirse (no se corrige nada aquí);
  - los números aleatorios, rnorm(), sample.int(), pnorm(), quantile(), mean() y sum()
    usan las réplicas exactas de R del archivo rcompat.py.

Datos:
  - Amenazas CIE v2: se descargan en vivo de la API de Climate Analytics (por nivel de
    calentamiento o por escenario NGFS + año) y se guardan en caché.
  - Inundación GIRI: GeoTIFF locales en <carpeta>/flood_giri_colombia/<rcp>/
"""
from __future__ import annotations

import math
import os
import re
import time
import unicodedata
import urllib.parse
from collections import OrderedDict
from datetime import datetime
from typing import Callable, Optional

import numpy as np
import pandas as pd

try:  # dentro del backend (paquete) o como archivo suelto junto a rcompat.py
    from .rcompat import (RRandom, c_exp, c_log, pnorm, r_approx_ties_mean, r_colmeans, r_mean, r_num_str,
                          r_quantile7, r_rowsums, r_seq_len_out, r_sum_fast)
except ImportError:
    from rcompat import (RRandom, c_exp, c_log, pnorm, r_approx_ties_mean, r_colmeans, r_mean, r_num_str,
                         r_quantile7, r_rowsums, r_seq_len_out, r_sum_fast)

# log10() de la biblioteca de C (la misma que usa R)
_c_log10 = np.frompyfunc(math.log10, 1, 1)


def c_log10(x):
    return _c_log10(np.asarray(x, dtype=np.float64)).astype(np.float64)


def r_pow(x: float, y: float) -> float:
    """Operador ^ de R (R_POW): x^2 se calcula como x*x; el resto con pow() de C."""
    if y == 2.0:
        return x * x
    if x == 1.0 or y == 0.0:
        return 1.0
    return math.pow(x, y)


r_pow_vec = np.frompyfunc(r_pow, 2, 1)


def _pow(x, y):
    return r_pow_vec(np.asarray(x, dtype=np.float64), np.asarray(y, dtype=np.float64)).astype(np.float64)


class ErrorModelo(Exception):
    """Equivale a stop() en el R original (mismos mensajes)."""


# ============================================================
# PARTE 1: MOTOR DE CALCULO
# ============================================================

# ------------------------------------------------------------
# 0. CONFIGURACION BASE
# ------------------------------------------------------------
CIE_BASE = os.getenv("CIE_API_BASE", "https://cie-api-v2.climateanalytics.org/api/geo-data/")

# Variables CIE que generan perdida: una por mecanismo, sin solapes
CIE_VARS_MODELO = ["labour-productivity-loss", "spei_gamma_12", "wsi"]
# Variables CIE de contexto (mapas y tablas; no suman perdida, ver ROLES_VARIABLES)
CIE_VARS_CONTEXTO = ["TXx", "HI-danger", "wet_bulb_temperature", "spei_gamma_12_min",
                     "consecutive_dry_days", "fwixd", "tasAdjust", "prAdjust",
                     "rx5day", "rx1day", "dis"]
CIE_VARS = CIE_VARS_MODELO + CIE_VARS_CONTEXTO

# Canales de perdida (amenazas) del Climate VaR agregado: tres canales, un mecanismo cada uno
AMENAZAS = OrderedDict([("inundacion", "Inundación"), ("calor", "Calor (productividad laboral)"),
                        ("sequia", "Sequía y agua")])

# Que hace cada variable en el modelo (regla: cada variable alimenta como maximo un canal)
ROLES_VARIABLES = pd.DataFrame({
    "variable": ["Inundación GIRI (RP 25 a 500)",
                 "labour-productivity-loss",
                 "spei_gamma_12 (nivel) y wsi (vulnerabilidad)",
                 "TXx, HI-danger, wet_bulb_temperature",
                 "consecutive_dry_days, spei_gamma_12_min",
                 "rx5day, rx1day",
                 "fwixd",
                 "tasAdjust, prAdjust",
                 "dis (caudal de ríos, cambio %)"],
    "rol": ["Genera pérdida"] * 3 + ["Solo contexto"] * 5 + ["Mueve la inundación en el tiempo"],
    "canal_o_motivo": [
        "Inundación: daño directo (curva profundidad-daño por tipología) e interrupción. CIE no trae daño por inundación; GIRI es la única fuente.",
        "Calor: ingresos x intensidad laboral x pérdida de productividad (%). Ya integra temperatura y humedad (Foster et al. 2021).",
        "Sequía y agua: SPEI define qué tan seco es el año; WSI (demanda/oferta de agua) modula cuánto duele. Ingresos x dependencia de agua x WSI x severidad por SPEI.",
        "Son los insumos de la productividad laboral. Sumarlos duplicaría el calor.",
        "Miden el mismo déficit de agua que el SPEI. Sumarlos duplicaría la sequía.",
        "CIE los entrega como cambio relativo (%), no en mm, así que no sirven para un umbral absoluto. Además se solapan con la inundación.",
        "Incendio: no hay función de daño estándar por tipología todavía. Módulo candidato.",
        "Promedios climáticos sin función de daño.",
        "Inundación en el tiempo: solo se usa en el modo caudal, donde el cambio relativo del caudal (frente a la línea base) mueve el período de retorno de las profundidades de GIRI. No genera daño por sí solo."],
})


def params_default() -> "OrderedDict[str, object]":
    """Parametros del modelo (todos quedan en la hoja de supuestos). Mismo orden que en R."""
    return OrderedDict([
        ("alpha", 0.95), ("n_sim", 20000),
        ("rho", 0.5),                # correlacion espacial de eventos de inundacion
        ("rp_cero", 5),              # periodo de retorno bajo el cual no hay dano
        ("inund_modo", "mezcla"),    # "mezcla" | "caudal" | "archivo"
        ("wl_rcp26", 2.0), ("wl_rcp85", 3.0),
        ("rcp_ref", "rcp26"),
        ("cv_caudal", 0.5),
        ("unidad", "auto"), ("radio_m", 250),
        # Calor
        ("cv_calor", 0.30),
        # Sequia y agua
        ("sd_spei", 1.0),
        ("spei_inicio", -1.0),
        ("spei_max", -2.5),
        ("perdida_max_sequia", 0.15),
        ("wsi_ref", 0.4),
        ("wsi_min", 0.25), ("wsi_max", 2.0),
        ("rho_clima", 0.70),
        ("lambda_calor_sequia", 0.50),
        # Climate VaR
        ("tasa_descuento", 0.05), ("anio_base", 2026), ("anio_horizonte", 2050),
        ("k_credibilidad", 10),
        ("factor_min", 0.25), ("factor_max", 4),
        ("inflacion_historial", 0),
    ])


# Valores que en R son enteros (2026L, 2050L): se escriben sin decimales en la hoja de supuestos
_ENTEROS_R = {"anio_base", "anio_horizonte"}

ESCENARIOS_NGFS = OrderedDict([
    ("NGFS politicas actuales (h_cpol)", "h_cpol"),
    ("NGFS politicas actuales, alta respuesta (h_cpol_high_impact)", "h_cpol_high_impact"),
    ("NGFS cero neto 2050 (o_1p5c)", "o_1p5c"),
    ("NGFS bajo 2 C (o_2c)", "o_2c"),
    ("NGFS NDC (h_ndc)", "h_ndc"),
    ("NGFS transicion retrasada (d_delfrag)", "d_delfrag"),
    ("NGFS mundo fragmentado (d_strain)", "d_strain"),
    ("NGFS baja demanda (o_lowdem)", "o_lowdem"),
    ("CAT politicas actuales (cat_current)", "cat_current"),
])

RP_GIRI = [25, 50, 100, 500]


def _fmt_nsmall1(w: float) -> str:
    """format(w, nsmall = 1) de R (7 cifras significativas y al menos un decimal)."""
    s = f"{float(w):.7g}"
    if "e" in s:
        return s
    if "." not in s:
        s += ".0"
    return s


# ------------------------------------------------------------
# 1. ESTADOS CLIMATICOS (nivel de calentamiento O escenario + anio)
# ------------------------------------------------------------
def rcp_defecto(tipo, wl, escenario):
    if tipo == "wl":
        return "rcp26" if wl <= 2.0 else "rcp85"
    return "rcp26" if escenario in ("o_1p5c", "o_2c") else "rcp85"


def definir_estados(wls=(), escenarios=(), anios=(), rcp_user: Optional[dict] = None) -> pd.DataFrame:
    filas = []
    for w in [float(x) for x in wls]:
        filas.append(dict(estado="wl" + _fmt_nsmall1(w).replace(".", "p"), etiqueta=_fmt_nsmall1(w) + " C",
                          tipo="wl", wl=w, escenario=None, anio=pd.NA, rcp=rcp_defecto("wl", w, None)))
    for e in escenarios:
        for a in [int(x) for x in anios]:
            filas.append(dict(estado=f"{e}_{a}", etiqueta=f"{e} {a}", tipo="escenario", wl=np.nan,
                              escenario=e, anio=a, rcp=rcp_defecto("escenario", None, e)))
    d = pd.DataFrame(filas, columns=["estado", "etiqueta", "tipo", "wl", "escenario", "anio", "rcp"])
    d["wl"] = d["wl"].astype(float)
    d["anio"] = d["anio"].astype("Int64")
    if len(d) and rcp_user:
        for k, v in rcp_user.items():
            d.loc[d["estado"] == k, "rcp"] = v
    return d


# ------------------------------------------------------------
# 2. TIPOLOGIAS DE ACTIVO (parametros ILUSTRATIVOS, editables)
# ------------------------------------------------------------
def tipologias_default() -> pd.DataFrame:
    return pd.DataFrame({
        "tipologia": ["industrial_manufactura", "planta_procesamiento",
                      "energia_utilities", "comercial_oficinas",
                      "residencial", "transporte_logistica",
                      "infraestructura_publica", "agroindustria"],
        "descripcion": ["Industrial / manufactura", "Plantas de produccion y procesamiento",
                        "Energia y utilities", "Comercial / oficinas / retail",
                        "Residencial / edificios", "Transporte y logistica",
                        "Infraestructura publica y servicios", "Agricultura y agroindustria"],
        "dano_0.5": [0.10, 0.08, 0.06, 0.12, 0.15, 0.08, 0.05, 0.20],
        "dano_1": [0.22, 0.17, 0.12, 0.25, 0.30, 0.16, 0.10, 0.40],
        "dano_2": [0.40, 0.32, 0.25, 0.45, 0.50, 0.30, 0.20, 0.65],
        "dano_3": [0.55, 0.45, 0.38, 0.60, 0.65, 0.42, 0.30, 0.80],
        "dano_5": [0.75, 0.65, 0.55, 0.80, 0.85, 0.60, 0.45, 0.95],
        "max_dias_interrupcion": [60, 45, 40, 30, 0, 25, 30, 90],
        "intensidad_laboral": [0.30, 0.20, 0.10, 0.45, 0.00, 0.35, 0.40, 0.55],
        "dependencia_agua": [0.40, 0.60, 0.50, 0.15, 0.00, 0.10, 0.30, 0.90],
    })


PARAMS_VERSION = "defaults-ilustrativos-0.2"

# Campos descriptivos por activo: NO entran al calculo.
DESC_COLS = ["pisos", "sotano", "altura_primer_piso_m", "medidas_proteccion", "dias_parada_estimados"]
DESC_NUM = ["pisos", "altura_primer_piso_m", "dias_parada_estimados"]
# Columnas de versiones anteriores que ya no se usan (la vulnerabilidad queda fija por tipologia)
COLS_IGNORADAS = ["intensidad_laboral", "dependencia_agua", "max_dias_interrupcion"]


def leer_csv_r(ruta: str) -> pd.DataFrame:
    """read.csv() de R: '' queda como texto vacío en columnas de texto y como NA en columnas numéricas."""
    d = pd.read_csv(ruta, dtype=str, keep_default_na=False, na_values=["NA"], encoding="utf-8")
    for c in d.columns:
        col = d[c]
        no_vacio = col.notna() & (col.str.strip() != "")
        conv = pd.to_numeric(col.where(no_vacio), errors="coerce")
        if (conv.notna() == no_vacio).all():
            d[c] = conv.astype(float)
    return d


def cargar_tipologias(archivo: str = "parametros_tipologias.csv") -> pd.DataFrame:
    """Usa parametros_tipologias.csv si existe y es válido; si no, los defaults internos."""
    d = tipologias_default()
    fuente = "defaults internos (ilustrativos)"
    if os.path.exists(archivo):
        try:
            x = leer_csv_r(archivo)
        except Exception:
            x = None
        ok = (x is not None and all(c in x.columns for c in d.columns) and len(x) > 0 and
              all(pd.api.types.is_numeric_dtype(x[c]) for c in d.columns if c not in ("tipologia", "descripcion")))
        if ok:
            d = x[list(d.columns)].copy()
            fuente = f"{archivo} (modificado {datetime.fromtimestamp(os.path.getmtime(archivo)).strftime('%Y-%m-%d')})"
    d.attrs["fuente"] = fuente
    d.attrs["aviso"] = (f"{archivo} no tiene todas las columnas esperadas ({', '.join(tipologias_default().columns)}); "
                        "se usaron los valores internos.") if os.path.exists(archivo) and not re.match(r"^parametros", fuente) else None
    return d


def normalizar_tip(x, tipologias: pd.DataFrame):
    """Acepta el codigo de la tipologia o su descripcion, sin importar mayusculas."""
    tip = [str(t).lower() for t in tipologias["tipologia"]]
    des = [str(t).lower() for t in tipologias["descripcion"]]
    out = []
    for v in x:
        k = str(v).strip().lower() if v is not None and not (isinstance(v, float) and math.isnan(v)) else "na"
        if k in tip:
            out.append(tipologias["tipologia"].iloc[tip.index(k)])
        elif k in des:
            out.append(tipologias["tipologia"].iloc[des.index(k)])
        else:
            out.append(v if isinstance(v, str) else ("NA" if v is None or (isinstance(v, float) and math.isnan(v)) else str(v)))
    return out


def asegurar_cols_activos(d: pd.DataFrame) -> pd.DataFrame:
    d = d.copy()
    if "anio_inicio" not in d.columns:
        d["anio_inicio"] = np.nan
    for cc in DESC_COLS:
        if cc not in d.columns:
            d[cc] = np.nan if cc in DESC_NUM else None
    return d


def activos_ejemplo() -> pd.DataFrame:
    """Ejemplo ILUSTRATIVO: las 7 plantas, con valores inventados."""
    return asegurar_cols_activos(pd.DataFrame({
        "activo": ["Planta Cartagena", "Planta Cairo", "Planta Nare", "Planta Rioclaro",
                   "Planta Sogamoso", "Planta Tolu", "Planta Yumbo"],
        "lat": [10.336597, 5.865301, 6.218793, 5.867073, 5.762965, 9.471250, 3.562625],
        "lon": [-75.504036, -75.533499, -74.572677, -74.851288, -72.888826, -75.466215, -76.488304],
        "tipologia": "planta_procesamiento",
        "valor_reposicion": [900000, 700000, 1200000, 1000000, 650000, 450000, 800000],
        "ingresos_anuales": [400000, 300000, 550000, 450000, 280000, 200000, 350000],
    }))


def parametros_activos(activos: pd.DataFrame, tipologias: pd.DataFrame) -> pd.DataFrame:
    """Parametros por activo = los de su tipologia (fijos)."""
    idx = [list(tipologias["tipologia"]).index(t) if t in list(tipologias["tipologia"]) else None for t in activos["tipologia"]]
    ap = activos.copy()
    for cc in [c for c in tipologias.columns if c not in ("tipologia", "descripcion")]:
        ap[cc] = [tipologias[cc].iloc[i] if i is not None else np.nan for i in idx]
    return ap


# ------------------------------------------------------------
# 3. LECTURA Y VALIDACION
# ------------------------------------------------------------
def _as_numeric(s: pd.Series) -> pd.Series:
    return pd.to_numeric(s, errors="coerce").astype(float)


def validar_activos(df: pd.DataFrame, tipologias: pd.DataFrame) -> pd.DataFrame:
    req = ["activo", "lat", "lon", "tipologia", "valor_reposicion", "ingresos_anuales"]
    faltan = [c for c in req if c not in df.columns]
    if faltan:
        raise ErrorModelo("Faltan columnas en activos: " + ", ".join(faltan))
    ign = [c for c in COLS_IGNORADAS if c in df.columns]
    df = df[[c for c in df.columns if c not in COLS_IGNORADAS]].copy()
    df = asegurar_cols_activos(df)
    for c in ["lat", "lon", "valor_reposicion", "ingresos_anuales", "anio_inicio"] + DESC_NUM:
        df[c] = _as_numeric(df[c])
    for c in [c for c in DESC_COLS if c not in DESC_NUM]:
        df[c] = df[c].map(lambda v: None if v is None or (isinstance(v, float) and math.isnan(v)) else str(v))
    df["activo"] = df["activo"].map(lambda v: None if v is None or (isinstance(v, float) and math.isnan(v)) else str(v))
    df["tipologia"] = normalizar_tip(list(df["tipologia"]), tipologias)
    if df[req].isna().any().any():
        raise ErrorModelo("Hay valores vacios o no numericos en activos (lat, lon, valor_reposicion, ingresos_anuales, tipologia).")
    if ((df["lat"].abs() > 90) | (df["lon"].abs() > 180)).any():
        raise ErrorModelo("Coordenadas fuera de rango (lat/lon).")
    if ((df["valor_reposicion"] < 0) | (df["ingresos_anuales"] < 0)).any():
        raise ErrorModelo("Costo de reposicion e ingresos no pueden ser negativos.")
    if df["activo"].duplicated().any():
        raise ErrorModelo("Hay nombres de activo repetidos; cada activo debe tener un nombre unico.")
    malas = ~df["tipologia"].isin(list(tipologias["tipologia"]))
    if malas.any():
        raise ErrorModelo("Tipologia no reconocida en: " + ", ".join(df.loc[malas, "activo"]) +
                          ". Valores validos: " + ", ".join(tipologias["tipologia"]))
    if (((df["pisos"] < 0) | (df["altura_primer_piso_m"] < 0) | (df["dias_parada_estimados"] < 0) |
         (df["dias_parada_estimados"] > 365)).fillna(False)).any():
        raise ErrorModelo("pisos, altura_primer_piso_m y dias_parada_estimados no pueden ser negativos (dias hasta 365).")
    if (((df["anio_inicio"] < 1900) | (df["anio_inicio"] > 2100)).fillna(False)).any():
        raise ErrorModelo("anio_inicio debe ser un año entre 1900 y 2100 (déjalo vacío si el activo existía en todo el historial).")
    df = df.reset_index(drop=True)
    df.attrs["ignoradas"] = ign
    return df


def ruta_giri(root: str, rcp: str, rp: int) -> str:
    return os.path.join(root, "flood_giri_colombia", rcp, f"flood_{rcp}_RP{rp}.tif")


def inventario_giri(root: str, estados: pd.DataFrame) -> pd.DataFrame:
    rcps = list(dict.fromkeys(list(estados["rcp"]) + ["rcp26", "rcp85"]))
    filas = [dict(rcp=rcp, rp=rp) for rp in RP_GIRI for rcp in rcps]   # expand.grid: rcp varía primero
    gi = pd.DataFrame(filas)
    gi["archivo"] = [ruta_giri(root, r, p) for r, p in zip(gi["rcp"], gi["rp"])]
    gi["existe"] = [os.path.exists(f) for f in gi["archivo"]]
    return gi


# ------------------------------------------------------------
# 4. API CIE v2: descarga con cache, parseo y extraccion
# ------------------------------------------------------------
def _urlencode_r(v: str) -> str:
    """utils::URLencode(reserved = TRUE)."""
    return urllib.parse.quote(str(v), safe="-._~")


def cie_url(var: str, est: dict, agg: Optional[str] = "gdp", season: str = "annual") -> str:
    q = OrderedDict([("iso", "COL"), ("var", var), ("season", season), ("format", "csv")])
    if agg is not None and agg != "":
        q["aggregation_spatial"] = agg
    if est["tipo"] == "wl":
        q["warming_levels"] = _fmt_nsmall1(est["wl"])
    else:
        q["scenarios"] = est["escenario"]
        q["years"] = str(int(est["anio"]))
    return CIE_BASE + "?" + "&".join(f"{k}={_urlencode_r(v)}" for k, v in q.items())


def _http_get(url: str, timeout: float = 90):
    try:
        import httpx
        r = httpx.get(url, timeout=timeout)
        return r.status_code, r.text
    except ImportError:
        import urllib.request
        import urllib.error
        try:
            with urllib.request.urlopen(url, timeout=timeout) as r:
                return r.status, r.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            return e.code, ""


def cie_descargar(var: str, est: dict, agg: str, cache_dir: str, refrescar: bool = False) -> dict:
    """Descarga (o lee de cache). Devuelve dict(texto, fuente, ok, error, url)."""
    nombre = re.sub(r"[^A-Za-z0-9_.-]", "_", f"cie_{var}_{est['estado']}_{agg}.csv")
    f = os.path.join(cache_dir, nombre)
    url = cie_url(var, est, agg)
    if not refrescar and os.path.exists(f):
        with open(f, encoding="utf-8") as fh:
            texto = "\n".join(fh.read().splitlines())
        return dict(texto=texto, fuente="cache", ok=True, error=None, url=url)

    def intentar(u):
        err = None
        for k in (1, 2, 3):
            try:
                status, text = _http_get(u, 90)
                if status == 200:
                    return dict(ok=True, texto=text)
                if status < 500:
                    return dict(ok=False, error=f"HTTP {status}")
                err = f"HTTP {status}"
            except Exception as e:  # noqa: BLE001 - igual que tryCatch(error = ...) en R
                err = str(e)
            time.sleep(1.5 * k)
        return dict(ok=False, error=err)

    r = intentar(url)
    if not r["ok"] and agg is not None and agg != "":   # algunas variables no admiten esa ponderacion
        url2 = cie_url(var, est, agg=None)
        r2 = intentar(url2)
        if r2["ok"]:
            r, url = r2, url2
    if r["ok"] and not any(l.lower().startswith("lat") for l in re.split(r"\r?\n", r["texto"])):
        r = dict(ok=False, error="Respuesta sin grilla: " + re.sub(r"\s+", " ", r["texto"])[:120])
    if not r["ok"]:
        return dict(texto=None, fuente="api", ok=False, error=r["error"], url=url)
    try:
        with open(f, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(r["texto"] + "\n")
    except OSError:
        pass
    return dict(texto=r["texto"], fuente="api", ok=True, error=None, url=url)


def _num_r(s: str) -> float:
    s = s.strip()
    if s == "" or s == "NA":
        return np.nan
    try:
        return float(s)
    except ValueError:
        return np.nan


def cie_parsear(texto: str) -> dict:
    """Texto CSV de la API -> grilla (lat, lon, valor) + nivel de calentamiento reportado."""
    lineas = re.split(r"\r?\n", texto)
    i_hdr = next((i for i, l in enumerate(lineas) if l.lower().startswith("lat")), None)
    if i_hdr is None:
        raise ErrorModelo("No encuentro la fila de encabezado de la grilla (lat \\ lon).")
    wl_line = next((l for l in lineas if l.lower().startswith("warming level")), None)
    wl = np.nan if wl_line is None else _num_r(re.sub(r"^[^,]*,", "", wl_line, count=1))
    filas = [l for l in lineas[i_hdr:] if l.strip() != ""]
    cab = filas[0].split(",")
    lon = np.array([_num_r(x) for x in cab[1:]], dtype=float)
    lats, vals = [], []
    for l in filas[1:]:
        p = l.split(",")
        p += [""] * (len(cab) - len(p))
        lats.append(_num_r(p[0]))
        vals.append([_num_r(x) for x in p[1:len(cab)]])
    m = np.array(vals, dtype=float).reshape(len(lats), len(cab) - 1)
    lat = np.array(lats, dtype=float)
    nr, nc = m.shape
    g = pd.DataFrame({"lat": np.tile(lat, nc), "lon": np.repeat(lon, nr), "valor": m.T.ravel()})  # as.vector: por columnas
    g = g[np.isfinite(g["valor"]) & np.isfinite(g["lat"]) & np.isfinite(g["lon"])].reset_index(drop=True)
    return dict(grilla=g, wl_api=wl)


def cie_en_activos(grilla: pd.DataFrame, activos: pd.DataFrame) -> np.ndarray:
    """Valor de la celda valida mas cercana a cada activo."""
    if not len(grilla):
        return np.full(len(activos), np.nan)
    glon = grilla["lon"].to_numpy(); glat = grilla["lat"].to_numpy(); gv = grilla["valor"].to_numpy()
    out = np.empty(len(activos))
    for i, (la, lo) in enumerate(zip(activos["lat"].to_numpy(float), activos["lon"].to_numpy(float))):
        dx = (glon - lo) * math.cos(la * math.pi / 180)
        dy = glat - la
        out[i] = gv[int(np.argmin(dx ** 2 + dy ** 2))]   # which.min: primer mínimo
    return out


def extraer_exposicion_cie(activos, estados, agg, cache_dir, vars_=CIE_VARS, refrescar=False,
                           progreso: Callable[[str], None] = lambda m: None) -> dict:
    """Capa 1: amenazas CIE por activo y estado, descargadas de la API."""
    expo, log, wls, grillas = [], [], [], {}
    for _, est in estados.iterrows():
        est = est.to_dict()
        for v in vars_:
            progreso(f"CIE {v} | {est['etiqueta']}")
            d = cie_descargar(v, est, agg, cache_dir, refrescar)
            val = np.full(len(activos), np.nan)
            if d["ok"]:
                try:
                    p = cie_parsear(d["texto"])
                except Exception as e:  # noqa: BLE001
                    d["ok"] = False; d["error"] = str(e); p = None
                if p is not None:
                    val = cie_en_activos(p["grilla"], activos)
                    grillas[f"{est['estado']}|{v}"] = p["grilla"]
                    wls.append(dict(estado=est["estado"], variable=v, wl_api=p["wl_api"]))
            log.append(dict(estado=est["estado"], variable=v, fuente=d["fuente"], ok=d["ok"], error=d["error"], url=d["url"]))
            expo.append(pd.DataFrame({"activo": activos["activo"].to_numpy(), "estado": est["estado"], "variable": v, "valor": val}))
    return dict(expo=pd.concat(expo, ignore_index=True), log=pd.DataFrame(log), grillas=grillas,
                wl_api=pd.DataFrame(wls) if wls else pd.DataFrame(columns=["estado", "variable", "wl_api"]))


# ------------------------------------------------------------
# 5. EXTRACCION GIRI (GeoTIFF locales)
# ------------------------------------------------------------
class _Raster:
    """Acceso de solo lectura a un GeoTIFF (equivale a terra::rast(archivo)[[1]])."""

    def __init__(self, archivo: str):
        import rasterio
        self.ds = rasterio.open(archivo)
        t = self.ds.transform
        self.xres, self.yres = t.a, -t.e
        self.xmin, self.ymax = t.c, t.f
        self.ncol, self.nrow = self.ds.width, self.ds.height
        self.xmax = self.xmin + self.ncol * self.xres
        self.ymin = self.ymax - self.nrow * self.yres
        self.nodata = self.ds.nodata

    def leer(self, r0, r1, c0, c1) -> np.ndarray:
        from rasterio.windows import Window
        a = self.ds.read(1, window=Window(c0, r0, c1 - c0 + 1, r1 - r0 + 1)).astype(np.float64)
        if self.nodata is not None and not np.isnan(self.nodata):
            a[a == self.nodata] = np.nan
        return a

    def ventana(self, xmin, xmax, ymin, ymax):
        """terra::intersect() + terra::crop(snap = 'out'): filas y columnas que toca la ventana."""
        xmin = max(xmin, self.xmin); xmax = min(xmax, self.xmax)
        ymin = max(ymin, self.ymin); ymax = min(ymax, self.ymax)
        if xmin >= xmax or ymin >= ymax:
            return None
        c0 = math.floor((xmin - self.xmin) / self.xres)
        c1 = math.ceil((xmax - self.xmin) / self.xres) - 1
        r0 = math.floor((self.ymax - ymax) / self.yres)
        r1 = math.ceil((self.ymax - ymin) / self.yres) - 1
        c0 = max(c0, 0); r0 = max(r0, 0); c1 = min(c1, self.ncol - 1); r1 = min(r1, self.nrow - 1)
        if c1 < c0 or r1 < r0:
            return None
        return r0, r1, c0, c1

    def celda(self, x, y):
        if not (self.xmin <= x <= self.xmax and self.ymin <= y <= self.ymax):
            return None
        c = min(int(math.floor((x - self.xmin) / self.xres)), self.ncol - 1)
        r = min(int(math.floor((self.ymax - y) / self.yres)), self.nrow - 1)
        return r, c

    def cerrar(self):
        self.ds.close()


def extraer_puntos(archivo: str, activos: pd.DataFrame, radio_max_m=None, radio_na_m=0) -> np.ndarray:
    """Estadistico dentro de una ventana cuadrada alrededor del activo. Lee SOLO esa ventana del disco."""
    n = len(activos)
    if not os.path.exists(archivo):
        return np.full(n, np.nan)
    r = _Raster(archivo)
    lat = activos["lat"].to_numpy(float); lon = activos["lon"].to_numpy(float)

    def estadistico_ventana(i, ancho_m, fun):
        dlat = ancho_m / 111320
        dlon = ancho_m / (111320 * math.cos(lat[i] * math.pi / 180))
        w = r.ventana(lon[i] - dlon, lon[i] + dlon, lat[i] - dlat, lat[i] + dlat)
        if w is None:
            return np.nan
        v = r.leer(*w).ravel()
        v = v[np.isfinite(v)]
        return fun(v) if v.size else np.nan

    try:
        if radio_max_m is not None and radio_max_m > 0:
            v = np.array([estadistico_ventana(i, radio_max_m, np.max) for i in range(n)], dtype=float)
        else:
            v = np.full(n, np.nan)
            for i in range(n):
                rc = r.celda(lon[i], lat[i])
                if rc is not None:
                    v[i] = r.leer(rc[0], rc[0], rc[1], rc[1])[0, 0]
        na_idx = np.flatnonzero(np.isnan(v))
        if na_idx.size and radio_na_m > 0:
            for i in na_idx:
                v[i] = estadistico_ventana(i, radio_na_m, r_mean)
    finally:
        r.cerrar()
    return v


def factor_unidad(unidad: str) -> float:
    return {"mm": 1 / 1000, "cm": 1 / 100, "m": 1}[unidad]


def extraer_inundacion(activos, root, estados, unidad="auto", radio_m=250,
                       progreso: Callable[[str], None] = lambda m: None) -> pd.DataFrame:
    """Profundidad de inundacion (m) por activo, estado y periodo de retorno."""
    crudo = []
    cache_rcp = {}

    def leer(rcp, rp):
        clave = f"{rcp} {rp}"
        if clave not in cache_rcp:
            progreso(f"GIRI {rcp} RP{rp}")
            cache_rcp[clave] = extraer_puntos(ruta_giri(root, rcp, rp), activos, radio_max_m=radio_m, radio_na_m=0)
        return cache_rcp[clave]

    mezcla = "w85" in estados.columns
    for i in range(len(estados)):
        for rp in RP_GIRI:
            if mezcla:
                # Los archivos solo traen celdas inundadas (vacio = seco = 0). La profundidad con rcp85
                # no puede ser menor que con rcp26 (el ruido entre modelos se descarta).
                d26 = leer("rcp26", rp); d85 = leer("rcp85", rp)
                seco = np.isnan(d26) & np.isnan(d85)
                a = np.where(np.isnan(d26), 0.0, d26)
                b = np.maximum(np.where(np.isnan(d85), 0.0, d85), a)
                w85 = estados["w85"].iloc[i]
                prof = np.where(seco, np.nan, (1 - w85) * a + w85 * b)
            else:
                prof = leer(estados["rcp"].iloc[i], rp)
            crudo.append(pd.DataFrame({"activo": activos["activo"].to_numpy(), "estado": estados["estado"].iloc[i],
                                       "rp": rp, "profundidad_m": prof}))
    res = pd.concat(crudo, ignore_index=True)
    if unidad == "auto":
        mx = np.nanmax(res["profundidad_m"].to_numpy()) if res["profundidad_m"].notna().any() else -np.inf
        unidad = "mm" if np.isfinite(mx) and mx > 50 else "m"
    p = res["profundidad_m"].to_numpy() * factor_unidad(unidad)
    res["profundidad_m"] = np.where(np.isnan(p), np.nan, np.maximum(p, 0))
    res.attrs["unidad"] = unidad
    return res


# ------------------------------------------------------------
# 6. FUNCIONES DE DANO Y PERDIDA
# ------------------------------------------------------------
def razon_dano(prof_m, fila_tip) -> np.ndarray:
    x = [0, 0.5, 1, 2, 3, 5]
    y = [0, fila_tip["dano_0.5"], fila_tip["dano_1"], fila_tip["dano_2"], fila_tip["dano_3"], fila_tip["dano_5"]]
    return r_approx_ties_mean(x, y, prof_m)


def perdida_inundacion_rp(ap: pd.DataFrame, inund: pd.DataFrame) -> pd.DataFrame:
    """Perdida por inundacion (directa + interrupcion) por activo y RP."""
    d = inund.merge(ap, on="activo", how="left", sort=False)
    d["prof"] = np.where(d["profundidad_m"].isna(), 0.0, d["profundidad_m"])
    d["dano"] = 0.0
    for a in pd.unique(d["activo"]):
        i = d["activo"] == a
        d.loc[i, "dano"] = razon_dano(d.loc[i, "prof"].to_numpy(), ap[ap["activo"] == a].iloc[0])
    d["perdida_directa"] = d["valor_reposicion"] * d["dano"]
    d["dias"] = d["max_dias_interrupcion"] * np.minimum(d["prof"] / 2, 1)
    d["perdida_interrupcion"] = np.minimum(d["ingresos_anuales"] * d["dias"] / 365, d["ingresos_anuales"])
    d["perdida_inundacion"] = d["perdida_directa"] + d["perdida_interrupcion"]
    out = d[["activo", "estado", "rp", "prof", "perdida_directa", "perdida_interrupcion", "perdida_inundacion"]]
    return out.rename(columns={"prof": "profundidad_m"}).reset_index(drop=True)


def perdida_cronica(ap: pd.DataFrame, expo: pd.DataFrame, pm: dict) -> pd.DataFrame:
    """Insumos de calor y sequia por activo y estado (antes de la variabilidad anual)."""
    e = expo[expo["variable"].isin(CIE_VARS_MODELO)]
    # pivot_wider: filas en orden de primera aparición de (activo, estado)
    claves = list(dict.fromkeys(zip(e["activo"], e["estado"])))
    w = pd.DataFrame(claves, columns=["activo", "estado"])
    for v in dict.fromkeys(e["variable"]):
        sub = e[e["variable"] == v].set_index(["activo", "estado"])["valor"]
        w[v] = [sub.get(k, np.nan) for k in claves]
    for nm in CIE_VARS_MODELO:
        if nm not in w.columns:
            w[nm] = np.nan
    w = w.merge(ap, on="activo", how="left", sort=False)

    def cero(x):
        x = np.asarray(x, dtype=float)
        return np.where(np.isfinite(x), x, 0.0)
    lpl = w["labour-productivity-loss"].to_numpy(float)
    lp = cero(np.minimum(np.maximum(lpl, 0), 100)) / 100
    w["base_calor"] = w["ingresos_anuales"].to_numpy(float) * w["intensidad_laboral"].to_numpy(float) * lp
    wsi = w["wsi"].to_numpy(float)
    with np.errstate(invalid="ignore"):
        m = np.minimum(np.maximum(np.maximum(wsi, 0) / pm["wsi_ref"], pm["wsi_min"]), pm["wsi_max"])
    w["m_wsi"] = np.where(np.isfinite(wsi), m, 1.0)       # WSI faltante = vulnerabilidad neutra (1)
    w["ingresos_agua"] = w["ingresos_anuales"].to_numpy(float) * w["dependencia_agua"].to_numpy(float) * w["m_wsi"].to_numpy(float)
    w["spei_mu"] = cero(w["spei_gamma_12"].to_numpy(float))
    return w[["activo", "estado", "base_calor", "ingresos_agua", "spei_mu", "m_wsi"]].reset_index(drop=True)


# ------------------------------------------------------------
# 7. SIMULACION Y CLIMATE VaR
# ------------------------------------------------------------
def desplazar_rp(rp, k, cv):
    """Un cambio de caudal k vuelve mas frecuentes los eventos (maximos anuales Gumbel)."""
    rp = np.asarray(rp, dtype=float)
    if not np.isfinite(k) or abs(k - 1) < 1e-9:
        return rp
    a = cv * math.sqrt(6) / math.pi
    g = 0.5772157
    y = -c_log(-c_log(1 - 1 / rp))
    z = (1 + a * (y - g)) / k
    yp = (z - 1) / a + g
    pexc = np.minimum(1 - c_exp(-c_exp(-yp)), 0.95)
    return 1 / pexc


def interp_perdida(lp_sim, rps, perdidas, rp_cero):
    lp_nodes = c_log10(1 / np.concatenate([np.atleast_1d(rp_cero), np.asarray(rps, dtype=float)]))
    l_nodes = np.maximum.accumulate(np.concatenate([[0.0], np.asarray(perdidas, dtype=float)]))
    ord_ = np.argsort(lp_nodes, kind="stable")
    return r_approx_ties_mean(lp_nodes[ord_], l_nodes[ord_], lp_sim)


def simular_estado(estado: str, ap: pd.DataFrame, perd_inund_rp: pd.DataFrame, crono: pd.DataFrame, pm: dict,
                   semilla: int = 123) -> dict:
    rng = RRandom(semilla)
    n_sim = int(pm["n_sim"]); n_a = len(ap); ids = list(ap["activo"])
    pir = perd_inund_rp[perd_inund_rp["estado"] == estado]
    cro = crono[crono["estado"] == estado].copy()
    cro["_o"] = [ids.index(a) for a in cro["activo"]]
    cro = cro.sort_values("_o", kind="stable")

    # Inundacion: cuasi-copula gaussiana de un factor (correlacion espacial rho)
    Z = rng.rnorm(n_sim)
    M_fl = np.zeros((n_sim, n_a))
    for j in range(n_a):
        e = rng.rnorm(n_sim)
        u = pnorm(math.sqrt(pm["rho"]) * Z + math.sqrt(1 - pm["rho"]) * e)
        p_exc = np.maximum(1 - u, 1e-9)
        pj = pir[pir["activo"] == ids[j]].sort_values("rp", kind="stable")
        kq = pj["k_caudal"].iloc[0] if "k_caudal" in pj.columns and np.isfinite(pj["k_caudal"].iloc[0]) else 1
        M_fl[:, j] = interp_perdida(c_log10(p_exc), desplazar_rp(pj["rp"].to_numpy(), kq, pm["cv_caudal"]),
                                    pj["perdida_inundacion"].to_numpy(),
                                    desplazar_rp([pm["rp_cero"]], kq, pm["cv_caudal"]))

    # Calor y sequia: factor comun W (anos tipo El Nino) y correlacion espacial rho_clima entre activos.
    lam = pm["lambda_calor_sequia"]
    W = rng.rnorm(n_sim)
    Z_calor = math.sqrt(lam) * W + math.sqrt(1 - lam) * rng.rnorm(n_sim)
    Z_seq = math.sqrt(lam) * W + math.sqrt(1 - lam) * rng.rnorm(n_sim)

    def choque(Zc):
        e = rng.rnorm(n_sim * n_a).reshape(n_a, n_sim).T      # matrix(rnorm(n*na), n, na): por columnas
        return math.sqrt(pm["rho_clima"]) * Zc[:, None] + math.sqrt(1 - pm["rho_clima"]) * e

    # Calor: severidad lognormal con media 1 sobre la perdida base de productividad
    sig = math.sqrt(math.log(1 + pm["cv_calor"] ** 2))
    S_calor = c_exp(sig * choque(Z_calor) - sig ** 2 / 2)
    # Sequia: SPEI del ano = SPEI medio del clima - sd x choque (choque alto = ano seco).
    spei_t = (-pm["sd_spei"] * choque(Z_seq)) + cro["spei_mu"].to_numpy(float)[None, :]
    sev = np.minimum(np.maximum((pm["spei_inicio"] - spei_t) / (pm["spei_inicio"] - pm["spei_max"]), 0), 1)
    M = OrderedDict([
        ("inundacion", M_fl),
        ("calor", S_calor * cro["base_calor"].to_numpy(float)[None, :]),
        ("sequia", sev * (cro["ingresos_agua"].to_numpy(float) * pm["perdida_max_sequia"])[None, :]),
    ])
    M["tot"] = (M["inundacion"] + M["calor"]) + M["sequia"]
    return dict(estado=estado, ids=ids, **M)


def resumir_estado(sim: dict, activos: pd.DataFrame, alpha: float = 0.95) -> dict:
    """Resumen anual: EAL, VaR anual, cola anual (portafolio, por amenaza, por activo)."""
    L = r_rowsums(sim["tot"])
    var_a = float(r_quantile7(L, alpha)[0])
    cola = L >= var_a
    cvar_a = r_mean(L[cola])
    V = r_sum_fast(activos["valor_reposicion"].to_numpy(float))
    eal = r_mean(L)
    portafolio = pd.DataFrame([dict(estado=sim["estado"], valor_total=V, EAL=eal, VaR_anual=var_a, Cola_anual=cvar_a,
                                    EAL_pct=eal / V * 100, VaR_anual_pct=var_a / V * 100, Cola_anual_pct=cvar_a / V * 100)])
    Lh = [r_rowsums(sim[h]) for h in AMENAZAS]
    por_amenaza = pd.DataFrame({"estado": sim["estado"], "amenaza": list(AMENAZAS.values()),
                                "EAL": [r_mean(x) for x in Lh], "Cola_aporte": [r_mean(x[cola]) for x in Lh]})
    eal_a = r_colmeans(sim["tot"]); cola_a = r_colmeans(sim["tot"][cola, :])
    por_activo = pd.DataFrame({
        "activo": activos["activo"].to_numpy(), "tipologia": activos["tipologia"].to_numpy(),
        "valor_reposicion": activos["valor_reposicion"].to_numpy(float),
        "ingresos_anuales": activos["ingresos_anuales"].to_numpy(float),
        "estado": sim["estado"], "EAL": eal_a, "Cola_aporte": cola_a,
        "Cola_aporte_pct_portafolio": cola_a / cvar_a * 100,
        "EAL_pct_valor": eal_a / activos["valor_reposicion"].to_numpy(float) * 100})
    for h in AMENAZAS:
        por_activo["EAL_" + h] = r_colmeans(sim[h])
    return dict(portafolio=portafolio, por_amenaza=por_amenaza, por_activo=por_activo, L=L)


def curva_excedencia(L, estado: str, n_puntos: int = 400) -> pd.DataFrame:
    p = np.concatenate([r_seq_len_out(0.5, 0.05, 120), r_seq_len_out(0.05, 0.001, n_puntos - 120)])
    return pd.DataFrame({"estado": estado, "prob_excedencia": p, "perdida": r_quantile7(L, 1 - p)})


def construir_supuestos(estados, wl_api, tipologias, ap, params: dict, calibracion=None) -> pd.DataFrame:
    """Hoja de supuestos: todo lo necesario para reproducir y auditar un resultado."""
    out = []

    def fila(seccion, elemento, parametro, valor):
        if isinstance(valor, str):
            s = valor
        elif parametro in _ENTEROS_R:
            s = str(int(valor))
        else:
            s = r_num_str(valor)
        out.append(dict(seccion=seccion, elemento=elemento, parametro=parametro, valor=s))

    fila("general", "-", "fecha_calculo", datetime.now().strftime("%Y-%m-%d %H:%M"))
    fila("general", "-", "version_parametros", PARAMS_VERSION)
    fila("general", "-", "fuente_tipologias", tipologias.attrs.get("fuente", ""))
    fila("general", "-", "fuente_amenazas_CIE", CIE_BASE)
    fila("general", "-", "fuente_inundacion", "GIRI (archivos locales)")
    for n, v in params.items():
        fila("modelo", "-", n, v)
    for _, e in estados.iterrows():
        w = wl_api.loc[wl_api["estado"] == e["estado"], "wl_api"].to_numpy(float) if len(wl_api) else np.array([])
        fila("estado", e["estado"], "tipo", e["tipo"])
        if w.size:
            u = sorted(set(x for x in w if not np.isnan(x)))
            fila("estado", e["estado"], "nivel_calentamiento_CIE", ",".join(r_num_str(x) for x in u))
        else:
            fila("estado", e["estado"], "nivel_calentamiento_CIE", "n/d")
        fila("estado", e["estado"], "rcp_GIRI", e["rcp"])
        if "w85" in estados.columns:
            fila("estado", e["estado"], "calentamiento_usado_inundacion", e["wl_usado"])
            fila("estado", e["estado"], "peso_rcp85_inundacion", round(float(e["w85"]), 3))
    pc = [c for c in tipologias.columns if c not in ("tipologia", "descripcion")]
    for i in range(len(tipologias)):
        for cc in pc:
            fila("tipologia", tipologias["tipologia"].iloc[i], cc, tipologias[cc].iloc[i])
    if calibracion is not None:
        for i in range(len(calibracion)):
            for cc in ["anos_historia", "anos_efectivos", "perdida_observada_anual", "EAL_modelo_sin_calibrar",
                       "razon_obs_modelo", "credibilidad", "factor_aplicado", "modo_efectivo", "nivel",
                       "incluido_en_total", "nota"]:
                fila("calibracion", calibracion["canal"].iloc[i], cc, calibracion[cc].iloc[i])
    return pd.DataFrame(out)


# ------------------------------------------------------------
# CALIBRACION OPCIONAL CON HISTORIAL DE PERDIDAS DE LA EMPRESA
# ------------------------------------------------------------
CANALES_HIST = OrderedDict([("inundacion", "inundacion"), ("calor", "calor"), ("sequia", "sequia")])


def _ascii(s: str) -> str:
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode("ascii")


def parsear_historial(d: pd.DataFrame) -> pd.DataFrame:
    d = d.copy()
    d.columns = [str(c).strip().lower() for c in d.columns]
    if not all(c in d.columns for c in ("anio", "perdida")):
        raise ErrorModelo("El historial necesita al menos las columnas anio y perdida (canal y activo son opcionales).")
    if "canal" not in d.columns:
        d["canal"] = None
    if "activo" not in d.columns:
        d["activo"] = None
    d = d[["anio", "canal", "activo", "perdida"]].copy()

    def txt(v):
        return "" if v is None or (isinstance(v, float) and math.isnan(v)) else str(v).strip()
    cr = [txt(v) for v in d["canal"]]
    cn = [_ascii(c).lower() for c in cr]
    canal = []
    for c in cn:
        if c == "":
            canal.append("sin_canal")
        elif "inund" in c:
            canal.append("inundacion")
        elif "calor" in c:
            canal.append("calor")
        elif re.search(r"sequ|agua", c):
            canal.append("sequia")
        else:
            canal.append(None)
    d["canal"] = canal
    d["activo"] = [None if txt(v) in ("", "NA") else txt(v) for v in d["activo"]]
    d["anio"] = pd.to_numeric(d["anio"], errors="coerce").map(lambda x: np.nan if pd.isna(x) else float(math.trunc(x)))
    d["perdida"] = pd.to_numeric(d["perdida"], errors="coerce").astype(float)
    if any(c is None for c in d["canal"]):
        raise ErrorModelo("Canal no reconocido. Usa inundacion, calor o sequia, o déjalo vacío si no lo sabes.")
    if d["anio"].isna().any() or d["perdida"].isna().any() or (d["perdida"] < 0).any():
        raise ErrorModelo("anio y perdida deben ser numeros; la perdida no puede ser negativa.")
    d["anio"] = d["anio"].astype(int)
    return d.reset_index(drop=True)


def plantilla_historial() -> pd.DataFrame:
    return pd.DataFrame({
        "anio": [2010, 2010, 2010, 2011, 2011, 2011, 2011, 2012, 2014, 2015, 2015, 2016, 2016, 2017, 2019, 2019, 2020, 2020, 2020, 2021, 2022, 2022, 2022, 2023, 2024, 2024, 2024, 2025],
        "canal": ["inundacion", "inundacion", "inundacion", "inundacion", "inundacion", "inundacion", "inundacion", "inundacion", "sequia", "sequia", "calor", "sequia", "calor", "inundacion", "sequia", "calor", "inundacion", "inundacion", "sequia", "inundacion", "inundacion", "inundacion", "", "calor", "sequia", "calor", "inundacion", ""],
        "activo": ["Planta Nare", "Planta Sogamoso", "", "Planta Nare", "Planta Sogamoso", "Planta Yumbo", "", "", "", "", "", "", "", "Planta Yumbo", "", "", "Planta Tolu", "", "", "", "Planta Nare", "", "", "", "", "", "", ""],
        "perdida": [9000, 6000, 5000, 14000, 7000, 2500, 4500, 3000, 2000, 9000, 1500, 15000, 2500, 4000, 3500, 800, 3000, 2500, 1500, 4500, 7000, 5000, 1800, 1800, 4000, 2400, 3000, 2000]})


def repartir_sin_canal(hist: pd.DataFrame, eal_mod: "OrderedDict[str, float]") -> pd.DataFrame:
    """Las filas sin canal se reparten entre canales segun la perdida esperada del modelo en el clima base."""
    i = (hist["canal"] == "sin_canal").to_numpy()
    if not i.any():
        return hist
    vals = np.array(list(eal_mod.values()), dtype=float)
    sh = vals / r_sum_fast(vals)
    if not np.all(np.isfinite(sh)):
        sh = np.repeat(1 / len(vals), len(vals))
    sh = OrderedDict(zip(eal_mod.keys(), sh))
    nuevo = []
    for h, s in sh.items():
        x = hist[i].copy()
        x["canal"] = h
        x["perdida"] = x["perdida"] * s
        nuevo.append(x)
    out = pd.concat([hist[~i]] + nuevo, ignore_index=True)
    out.attrs["repartido"] = r_sum_fast(hist.loc[i, "perdida"].to_numpy(float))
    out.attrs["reparto"] = sh
    return out


def calibrar_historial(hist, eal_mod, eal_act, ap, modos, pm) -> dict:
    """Calibracion por canal: 'historico' (base histórica) o 'curvas' (curvas calibradas por credibilidad)."""
    ids = list(ap["activo"])
    anios = np.arange(int(hist["anio"].min()), int(hist["anio"].max()) + 1)
    N = len(anios)
    ini = ap["anio_inicio"].to_numpy(float).copy(); ini[np.isnan(ini)] = -np.inf
    vr = ap["valor_reposicion"].to_numpy(float)
    Vt = r_sum_fast(vr)
    N_eff = r_sum_fast([r_sum_fast(vr[ini <= y]) / Vt for y in anios])
    if not np.isfinite(N_eff) or N_eff <= 0:
        raise ErrorModelo("Ningún activo existía en el periodo del historial: revisa anio_inicio.")
    N_a = np.maximum([float(np.sum(anios >= ini[j])) for j in range(len(ids))], 1)
    F = np.ones((len(ids), len(AMENAZAS)))
    rep_tot = hist.attrs.get("repartido", 0) or 0
    k = pm["k_credibilidad"]
    filas = []
    for hj, h in enumerate(AMENAZAS):
        rows = hist[hist["canal"] == h]
        m = eal_mod.get(h, np.nan)
        modo = modos.get(h) if modos.get(h) is not None else "historico"
        base = dict(canal=AMENAZAS[h], canal_id=h, anos_historia=N, anos_efectivos=N_eff,
                    perdida_observada_anual=r_sum_fast(rows["perdida"].to_numpy(float)) / N_eff,
                    EAL_modelo_sin_calibrar=m if np.isfinite(m) else np.nan,
                    razon_obs_modelo=np.nan, credibilidad=np.nan, factor_aplicado=1.0,
                    modo_efectivo="curvas sin calibrar", nivel="-", nota="")
        if not len(rows):
            base["nota"] = "sin registros en el historial: se usan las curvas ilustrativas sin calibrar"
            filas.append(base); continue
        if not np.isfinite(m) or m <= 0:
            base["nota"] = "el modelo no da pérdida en este canal: no se puede proyectar"
            filas.append(base); continue
        obs = r_sum_fast(rows["perdida"].to_numpy(float)) / N_eff
        r = obs / m
        w = 1.0 if modo == "historico" else N / (N + k)
        f = 0.01 if r <= 0 else math.exp(w * math.log(r))
        if modo == "curvas":
            f = min(max(f, pm["factor_min"]), pm["factor_max"])
        nota = []
        if N < 10:
            nota.append("historia corta (menos de 10 años)")
        if modo == "historico" and (f < pm["factor_min"] or f > pm["factor_max"]):
            nota.append("lo observado y las curvas ilustrativas difieren más de 4 veces: revisar")
        if modo == "curvas" and f in (pm["factor_min"], pm["factor_max"]):
            nota.append("factor en el límite")
        nivel = "empresa"
        act = rows["activo"].notna().to_numpy()
        if act.any():
            nivel = "activo" if act.all() else "activo + empresa"
            ra = rows[act]
            nombres = sorted(set(ra["activo"]))
            tag = OrderedDict((a, r_sum_fast(ra.loc[ra["activo"] == a, "perdida"].to_numpy(float))) for a in nombres)
            T = np.zeros(len(ids))
            for a, v in tag.items():
                if a in ids:
                    T[ids.index(a)] = v / N_a[ids.index(a)]
            resto = r_sum_fast(rows.loc[~act, "perdida"].to_numpy(float)) / N_eff
            e = eal_act[:, hj]
            se = r_sum_fast(e)
            sh = e / se if se > 0 else np.repeat(1 / len(e), len(e))
            T = T + resto * sh
            wa = N / (N + k)
            with np.errstate(divide="ignore", invalid="ignore"):
                raw = np.where(e > 0, np.maximum(T / e, 0.01), np.nan)
            fa = np.where(np.isnan(raw), f, _pow(np.full_like(raw, f), 1 - wa) * _pow(np.where(np.isnan(raw), 1.0, raw), wa))
            fa = fa * (f * m) / r_sum_fast(fa * e)
            F[:, hj] = fa
            if np.any((e == 0) & (T > 0)):
                nota.append("hay pérdidas en activos sin pérdida modelada: no se reflejan")
        else:
            F[:, hj] = f
        if rep_tot > 0:
            nota.append("incluye pérdidas sin canal repartidas con el modelo (estimado)")
        if N_eff < 0.9 * N:
            nota.append(f"el portafolio creció durante el historial: {N_eff:.1f} años efectivos de {N}")
        base.update(razon_obs_modelo=r, credibilidad=w, factor_aplicado=f,
                    modo_efectivo="base histórica" if modo == "historico" else "curvas calibradas",
                    nivel=nivel, nota=" | ".join(nota) if nota else "ok")
        filas.append(base)
    return dict(tabla=pd.DataFrame(filas), F=F)


def aplicar_factores(sim: dict, factores: np.ndarray) -> dict:
    sim = dict(sim)
    for hj, h in enumerate(AMENAZAS):
        sim[h] = sim[h] * factores[:, hj][None, :]
    sim["tot"] = (sim["inundacion"] + sim["calor"]) + sim["sequia"]
    return sim


# ------------------------------------------------------------
# CLIMATE VaR: valor presente de las perdidas climaticas entre el ano base y el horizonte, por escenario.
# ------------------------------------------------------------
def _find_interval(t, v) -> int:
    """findInterval(t, v) de R (v ordenado): cuántos elementos de v son <= t."""
    return int(np.searchsorted(np.asarray(v), t, side="right"))


def climate_var_escenario(sims, estados, base_estado, esc, ap, pm, semilla=123):
    ee = estados[estados["escenario"].notna() & (estados["escenario"] == esc)]
    ee = ee[ee["anio"].astype(float) > pm["anio_base"]]
    if not len(ee) or base_estado not in sims:
        return None
    anc = pd.DataFrame({"anio": [int(pm["anio_base"])] + [int(a) for a in ee["anio"]],
                        "estado": [base_estado] + list(ee["estado"])})
    anc = anc.iloc[np.argsort(anc["anio"].to_numpy(), kind="stable")].reset_index(drop=True)
    H = max(int(pm["anio_horizonte"]), int(pm["anio_base"]) + 1)
    anios = list(range(int(pm["anio_base"]) + 1, H + 1))
    primero = next(iter(sims.values()))
    n, na = primero["tot"].shape
    rng = RRandom(semilla + 7)
    pv = OrderedDict((h, np.zeros((n, na))) for h in AMENAZAS)
    tray = []
    for t in anios:
        j = _find_interval(t, anc["anio"].to_numpy())
        if j >= len(anc):
            a = b = len(anc); w = 0.0
        else:
            a, b = j, j + 1
            w = (t - anc["anio"].iloc[a - 1]) / (anc["anio"].iloc[b - 1] - anc["anio"].iloc[a - 1])
        idx = rng.sample_int(n, n) - 1
        d = r_pow(1 + pm["tasa_descuento"], -(t - int(pm["anio_base"])))
        sa = sims[anc["estado"].iloc[a - 1]]; sb = sims[anc["estado"].iloc[b - 1]]
        tot_t = 0.0
        for h in AMENAZAS:
            x = (1 - w) * sa[h][idx, :] + w * sb[h][idx, :]
            pv[h] = pv[h] + d * x
            tot_t = tot_t + r_sum_fast(x.T.ravel()) / n       # sum() de R recorre la matriz por columnas
        tray.append(dict(escenario=esc, anio=t, perdida_anual_esperada=tot_t, factor_descuento=d))
    tot = (pv["inundacion"] + pv["calor"]) + pv["sequia"]
    L = r_rowsums(tot)
    V = r_sum_fast(ap["valor_reposicion"].to_numpy(float))
    adv = float(r_quantile7(L, pm["alpha"])[0]); cola = L >= adv
    mL = r_mean(L); mC = r_mean(L[cola])
    port = pd.DataFrame([dict(escenario=esc, anio_base=int(pm["anio_base"]), anio_horizonte=H,
                              tasa_descuento=pm["tasa_descuento"], valor_total=V, ClimateVaR=mL,
                              ClimateVaR_pct=mL / V * 100, ClimateVaR_cola=mC, ClimateVaR_cola_pct=mC / V * 100)])
    Lh = [r_rowsums(pv[h]) for h in AMENAZAS]
    amen = pd.DataFrame({"escenario": esc, "amenaza": list(AMENAZAS.values()),
                         "ClimateVaR": [r_mean(x) for x in Lh],
                         "ClimateVaR_cola_aporte": [r_mean(x[cola]) for x in Lh]})
    cm = r_colmeans(tot)
    act = pd.DataFrame({"escenario": esc, "activo": ap["activo"].to_numpy(), "tipologia": ap["tipologia"].to_numpy(),
                        "valor_reposicion": ap["valor_reposicion"].to_numpy(float), "ClimateVaR": cm,
                        "ClimateVaR_pct_valor": cm / ap["valor_reposicion"].to_numpy(float) * 100,
                        "ClimateVaR_cola_aporte": r_colmeans(tot[cola, :])})
    for h in AMENAZAS:
        act["ClimateVaR_" + h] = r_colmeans(pv[h])
    return dict(portafolio=port, por_amenaza=amen, por_activo=act, trayectoria=pd.DataFrame(tray),
                ultima_ancla=int(anc["anio"].max()))


def tabla_horizontes(sims, estados, base_estado, esc, pm, horizontes, tasas):
    """Climate VaR promedio a distintos horizontes y tasas: lo que ya pierde la empresa y lo que agrega el clima."""
    ee = estados[estados["escenario"].notna() & (estados["escenario"] == esc) & (estados["anio"].astype(float) > pm["anio_base"])]
    if not len(ee) or base_estado not in sims:
        return None

    def eal(est):
        return r_mean(r_rowsums(sims[est]["tot"]))
    anc = pd.DataFrame({"anio": [int(pm["anio_base"])] + [int(a) for a in ee["anio"]],
                        "estado": [base_estado] + list(ee["estado"])})
    anc = anc.iloc[np.argsort(anc["anio"].to_numpy(), kind="stable")].reset_index(drop=True)
    anc["eal"] = [eal(e) for e in anc["estado"]]
    base_eal = eal(base_estado)
    anios = range(int(pm["anio_base"]) + 1, int(pm["anio_base"]) + max(horizontes) + 1)
    Lt = []
    for t in anios:
        j = _find_interval(t, anc["anio"].to_numpy())
        if j >= len(anc):
            Lt.append(anc["eal"].iloc[-1])
        else:
            w = (t - anc["anio"].iloc[j - 1]) / (anc["anio"].iloc[j] - anc["anio"].iloc[j - 1])
            Lt.append((1 - w) * anc["eal"].iloc[j - 1] + w * anc["eal"].iloc[j])
    Lt = np.array(Lt, dtype=float)
    filas = []
    for h in horizontes:
        for r in tasas:
            d = _pow(np.full(h, 1 + r), -np.arange(1, h + 1, dtype=float))
            pv = r_sum_fast(Lt[:h] * d)
            plano = base_eal * r_sum_fast(d)
            filas.append(dict(escenario=esc, horizonte_anos=h, hasta_anio=int(pm["anio_base"]) + h, tasa_descuento_pct=r * 100,
                              ClimateVaR_promedio=pv, perdida_de_hoy_mantenida=plano, aporte_del_clima=pv - plano,
                              aporte_del_clima_pct=(pv / plano - 1) * 100 if plano > 0 else np.nan))
    out = pd.DataFrame(filas)
    out.attrs["base_eal"] = base_eal
    return out


def revision_cola(hist: pd.DataFrame, L_cal) -> pd.DataFrame:
    """Revision de cola: la peor perdida anual observada frente a la distribucion modelada (ya calibrada)."""
    anios = range(int(hist["anio"].min()), int(hist["anio"].max()) + 1)
    N = len(anios)
    por_anio = [r_sum_fast(hist.loc[hist["anio"] == a, "perdida"].to_numpy(float)) for a in sorted(set(hist["anio"]))]
    mx = max(por_anio)
    L_cal = np.asarray(L_cal)
    pexc = float(np.longdouble(np.sum(L_cal >= mx)) / np.longdouble(L_cal.size))
    esp = pexc * N
    lectura = ("El modelo ve el peor año observado como muy raro: la cola podría estar subestimada." if esp < 0.2 else
               "El modelo ve el peor año observado como común: la cola podría estar sobreestimada." if esp > 3 else
               "El peor año observado es compatible con el modelo.")
    return pd.DataFrame([dict(anos_historia=N, peor_ano_observado=mx, prob_modelada_de_superarla=pexc,
                              veces_esperadas_en_el_periodo=esp, lectura=lectura)])


def _median_r(x) -> float:
    x = np.sort(np.asarray([v for v in x if not np.isnan(v)], dtype=float))
    n = x.size
    if n == 0:
        return np.nan
    half = (n + 1) // 2
    return float(x[half - 1]) if n % 2 == 1 else r_mean(x[half - 1:half + 1])


# ------------------------------------------------------------
# Orquestador
# ------------------------------------------------------------
def correr_modelo(activos, tipologias, root, estados, pm: Optional[dict] = None, agg="gdp", cache_dir="cache_cie",
                  solo_necesarias=False, refrescar=False, historial=None, estado_base=None, excluir_sin_historial=True,
                  modos=None, progreso: Callable[[str], None] = lambda m: None) -> dict:
    p = params_default()
    for k_, v_ in (pm or {}).items():
        p[k_] = v_                     # modifyList(params_default(), pm): conserva el orden de los defaults
    pm = p
    modos = modos or {h: "historico" for h in AMENAZAS}
    if not len(estados):
        raise ErrorModelo("Elige al menos un estado climatico (nivel de calentamiento o escenario con anio).")
    estados = estados.copy().reset_index(drop=True)
    activos = validar_activos(activos, tipologias)
    ap = parametros_activos(activos, tipologias)
    os.makedirs(cache_dir, exist_ok=True)

    vars_ = CIE_VARS_MODELO + ["dis"] if solo_necesarias else CIE_VARS
    cie = extraer_exposicion_cie(activos, estados, agg, cache_dir, vars_, refrescar, progreso)
    # estados donde fallaron todas las variables del modelo no se pueden calcular
    lg = cie["log"][cie["log"]["variable"].isin(CIE_VARS_MODELO)]
    ok_estado = lg.groupby("estado", sort=True)["ok"].any()
    malos = [e for e, ok in ok_estado.items() if not ok]
    if malos:
        err = cie["log"][cie["log"]["estado"].isin(malos) & ~cie["log"]["ok"]].iloc[0]
        if len(malos) == len(estados):
            raise ErrorModelo(f"La API de CIE no respondio para ningun estado ({err['error']}). Revisa conexion o parametros.")
        estados = estados[~estados["estado"].isin(malos)].reset_index(drop=True)

    base_cv = estado_base if estado_base is not None and estado_base in list(estados["estado"]) else estados["estado"].iloc[0]
    if pm["inund_modo"] == "caudal":
        estados["rcp"] = pm["rcp_ref"]
    if pm["inund_modo"] == "mezcla":
        # calentamiento de cada estado: el que reporta la API; si falta, el del nivel elegido; si no, rcp por defecto
        wl_est = {e: _median_r(g["wl_api"].to_numpy(float)) for e, g in cie["wl_api"].groupby("estado", sort=True)} if len(cie["wl_api"]) else {}
        wl_s = np.array([wl_est.get(e, np.nan) for e in estados["estado"]], dtype=float)
        wl_s = np.where(np.isfinite(wl_s), wl_s, estados["wl"].to_numpy(float))
        with np.errstate(invalid="ignore"):
            w85 = np.minimum(np.maximum((wl_s - pm["wl_rcp26"]) / (pm["wl_rcp85"] - pm["wl_rcp26"]), 0), 1)
        estados["wl_usado"] = wl_s
        estados["w85"] = np.where(np.isfinite(w85), w85, np.where(estados["rcp"] == "rcp85", 1.0, 0.0))
    progreso("Leyendo GIRI")
    inund = extraer_inundacion(activos, root, estados, pm["unidad"], pm["radio_m"], progreso)
    progreso("Calculando perdidas")
    pir = perdida_inundacion_rp(ap, inund)
    # cambio de caudal por activo y estado respecto de la linea base (neutro si falta el dato)
    pir["k_caudal"] = 1.0
    if pm["inund_modo"] == "caudal":
        dq = cie["expo"][cie["expo"]["variable"] == "dis"][["activo", "estado", "valor"]]
        if len(dq):
            b = dq[dq["estado"] == base_cv][["activo", "valor"]].rename(columns={"valor": "vb"})
            kq = dq.merge(b, on="activo", how="left", sort=False)
            v_, vb_ = kq["valor"].to_numpy(float), kq["vb"].to_numpy(float)
            with np.errstate(invalid="ignore"):
                kk = np.minimum(np.maximum((1 + v_ / 100) / np.maximum(1 + vb_ / 100, 0.1), 0.5), 3)
            kq["k"] = np.where(np.isnan(v_) | np.isnan(vb_), 1.0, kk)
            pir = pir.merge(kq[["activo", "estado", "k"]], on=["activo", "estado"], how="left", sort=False)
            pir["k_caudal"] = np.where(pir["k"].isna(), 1.0, pir["k"])
            pir = pir.drop(columns="k")
    cro = perdida_cronica(ap, cie["expo"], pm)
    progreso("Simulando")
    sims = OrderedDict((e, simular_estado(e, ap, pir, cro, pm)) for e in estados["estado"])
    cal = None; cola = None; avisos_hist = []; excl = []
    F = np.ones((len(ap), len(AMENAZAS)))
    raw_eal = {e: OrderedDict((h, r_mean(r_rowsums(sm[h]))) for h in AMENAZAS) for e, sm in sims.items()}
    if historial is not None and len(historial):
        progreso("Calibrando con historial")
        historial = historial.copy()
        desconocidos = [a for a in dict.fromkeys(historial["activo"]) if pd.notna(a) and a not in list(ap["activo"])]   # na.omit(unique(...))
        if desconocidos:
            raise ErrorModelo("El historial menciona activos que no están en el portafolio: " + ", ".join(desconocidos))
        eb = estado_base if estado_base is not None and estado_base in sims else next(iter(sims))
        eal0 = raw_eal[eb]
        eal_act = np.column_stack([r_colmeans(sims[eb][h]) for h in AMENAZAS])
        if pm["inflacion_historial"] > 0:
            ex = np.maximum(pm["anio_base"] - historial["anio"].to_numpy(float), 0)
            historial["perdida"] = historial["perdida"].to_numpy(float) * _pow(np.full(len(historial), 1 + pm["inflacion_historial"]), ex)
            avisos_hist.append(f"El historial se llevó a pesos de {int(pm['anio_base'])} con una inflación anual de "
                               f"{r_num_str(round(pm['inflacion_historial'] * 100, 1))}% (supuesto editable; conviene usar el IPC real).")
        N_h = int(historial["anio"].max()) - int(historial["anio"].min()) + 1
        razon = r_sum_fast(historial["perdida"].to_numpy(float)) / N_h / r_sum_fast(ap["valor_reposicion"].to_numpy(float))
        if razon > 0.25 or (0 < razon < 1e-5):
            avisos_hist.append(f"Revisa las unidades: la pérdida anual del historial es {r_num_str(float(f'{razon * 100:.2g}'))}% del "
                               "valor del portafolio. ¿Están en la misma moneda y unidad (pesos o millones de pesos)?")
        historial = repartir_sin_canal(historial, eal0)
        cc = calibrar_historial(historial, eal0, eal_act, ap, modos, pm)
        cal = cc["tabla"]; cal["estado_base"] = eb; F = cc["F"]
        if excluir_sin_historial:
            excl = list(cal.loc[cal["modo_efectivo"] == "curvas sin calibrar", "canal_id"])
        if excl:
            for h in excl:
                F[:, list(AMENAZAS).index(h)] = 0
        cal["incluido_en_total"] = ~cal["canal_id"].isin(excl)
        sims = OrderedDict((e, aplicar_factores(s, F)) for e, s in sims.items())
        cola = revision_cola(historial, r_rowsums(sims[eb]["tot"])); cola["estado_base"] = eb
    res = OrderedDict((e, resumir_estado(s, ap, pm["alpha"])) for e, s in sims.items())
    progreso("Climate VaR")
    escs = list(dict.fromkeys(estados["escenario"].dropna()))
    cv = [climate_var_escenario(sims, estados, base_cv, esc, ap, pm) for esc in escs]
    cv = [x for x in cv if x is not None]
    climate_var = None
    if cv:
        hz = sorted(set([5, 10, 25, int(pm["anio_horizonte"] - pm["anio_base"])]))
        hz = [h for h in hz if h >= 1]
        tz = sorted(set([0.02, 0.05, 0.10, pm["tasa_descuento"]]))
        horiz = [tabla_horizontes(sims, estados, base_cv, esc, pm, hz, tz) for esc in escs]
        ano_malo = []
        for esc in escs:
            ee = estados[estados["escenario"].notna() & (estados["escenario"] == esc) &
                         (estados["anio"].astype(float) > pm["anio_base"]) & (estados["anio"].astype(float) <= pm["anio_horizonte"])]
            if not len(ee):
                continue
            est = [base_cv] + list(ee["estado"]); anio = [int(pm["anio_base"])] + [int(a) for a in ee["anio"]]
            pf = pd.concat([res[e]["portafolio"] for e in est], ignore_index=True)
            ano_malo.append(pd.DataFrame({"escenario": esc, "anio": anio, "perdida_esperada_anual": pf["EAL"],
                                          "perdida_ano_malo": pf["VaR_anual"],
                                          "ano_malo_veces_promedio": pf["VaR_anual"] / pf["EAL"],
                                          "ano_malo_pct_valor": pf["VaR_anual_pct"], "probabilidad_ano_malo": 1 - pm["alpha"]}))
        climate_var = dict(
            portafolio=pd.concat([x["portafolio"] for x in cv], ignore_index=True),
            por_amenaza=pd.concat([x["por_amenaza"] for x in cv], ignore_index=True),
            por_activo=pd.concat([x["por_activo"] for x in cv], ignore_index=True),
            trayectoria=pd.concat([x["trayectoria"] for x in cv], ignore_index=True),
            estado_base=base_cv,
            horizontes=pd.concat([h for h in horiz if h is not None], ignore_index=True),
            ano_malo=pd.concat(ano_malo, ignore_index=True) if ano_malo else pd.DataFrame(),
            base_eal=r_mean(r_rowsums(sims[base_cv]["tot"])),
            valor_total=r_sum_fast(ap["valor_reposicion"].to_numpy(float)),
            base_eal_canal=OrderedDict((h, r_mean(r_rowsums(sims[base_cv][h]))) for h in AMENAZAS))
    for e in res:
        pa = res[e]["por_amenaza"]
        pa["EAL_sin_calibrar"] = [raw_eal[e][h] for h in AMENAZAS]
        with np.errstate(divide="ignore", invalid="ignore"):
            pa["factor_calibracion"] = np.where(pa["EAL_sin_calibrar"] > 0, pa["EAL"] / pa["EAL_sin_calibrar"], 1.0)
        pa["incluido_en_total"] = [h not in excl for h in AMENAZAS]
    pm["unidad"] = inund.attrs["unidad"]
    params_sup = OrderedDict(pm); params_sup["ponderacion_CIE"] = agg; params_sup["semilla"] = 123
    return dict(
        estados=estados, estados_omitidos=malos,
        expo=cie["expo"], cie_log=cie["log"], wl_api=cie["wl_api"], grillas=cie["grillas"],
        inund=inund, perd_inund_rp=pir, cronica=cro,
        portafolio=pd.concat([r["portafolio"] for r in res.values()], ignore_index=True),
        por_amenaza=pd.concat([r["por_amenaza"] for r in res.values()], ignore_index=True),
        por_activo=pd.concat([r["por_activo"] for r in res.values()], ignore_index=True),
        curvas=pd.concat([curva_excedencia(res[e]["L"], e) for e in estados["estado"]], ignore_index=True),
        supuestos=construir_supuestos(estados, cie["wl_api"], tipologias, ap, params_sup, cal),
        calibracion=cal, revision_cola=cola, climate_var=climate_var, avisos_historial=avisos_hist,
        canales_excluidos=excl, unidad_profundidad=inund.attrs["unidad"], alpha=pm["alpha"],
        n_nas_inundacion=int(inund["profundidad_m"].isna().sum()), n_nas_cie=int(cie["expo"]["valor"].isna().sum()))


# ------------------------------------------------------------
# Exportar las mismas tablas (CSV) que descarga la interfaz de R
# ------------------------------------------------------------
def exportar_csv(r: dict, carpeta: str) -> None:
    os.makedirs(carpeta, exist_ok=True)
    etq = dict(zip(r["estados"]["estado"], r["estados"]["etiqueta"]))

    def w(d, f):
        if d is None or d.shape[1] == 0:          # tabla vacía: R escribe solo ""
            with open(os.path.join(carpeta, f), "w", encoding="utf-8") as fh:
                fh.write('""\n')
            return
        d.to_csv(os.path.join(carpeta, f), index=False, float_format="%.15g", encoding="utf-8")
    pa = r["por_activo"].copy(); pa["estado"] = pa["estado"].map(etq); w(pa, "cvar_por_activo.csv")
    pp = r["portafolio"].copy(); pp["estado"] = pp["estado"].map(etq); w(pp, "cvar_portafolio.csv")
    w(r["supuestos"], "cvar_hoja_de_supuestos.csv")
    if r["climate_var"] is not None:
        cv = r["climate_var"]
        w(cv["portafolio"], "climate_var_portafolio.csv"); w(cv["por_activo"], "climate_var_por_activo.csv")
        w(cv["horizontes"], "climate_var_horizontes.csv"); w(cv["ano_malo"], "climate_var_ano_malo.csv")
