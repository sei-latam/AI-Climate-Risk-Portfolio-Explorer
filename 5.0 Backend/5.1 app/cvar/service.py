"""Climate VaR: arma las entradas, corre el motor (idéntico a R) y prepara la salida para la API.

El motor (climate_var.py, rcompat.py) no se toca: aquí solo se traduce la petición web a los mismos
argumentos que usa la interfaz de R, y el resultado a JSON y a los mismos CSV que descarga R.
"""
import base64
import hashlib
import io
import json
import math
import os
import re
import tempfile
import zipfile
import zlib
from datetime import date, datetime
from typing import Literal, Optional

import numpy as np
import pandas as pd
from pydantic import BaseModel, Field, field_validator

from .. import config
from . import climate_var as cv

_AQUI = os.path.dirname(os.path.abspath(__file__))

# Opciones que ofrece la interfaz de R
WLS = ["1.5", "2.0", "2.5", "3.0"]
ANIOS = ["2030", "2050", "2080", "2100"]
ESCENARIOS = list(cv.ESCENARIOS_NGFS.values())
ALPHAS = [0.90, 0.95, 0.99]
MODOS = ["historico", "curvas"]


def _sha(*parts: bytes) -> str:
    h = hashlib.sha256()
    for p in parts:
        h.update(p)
    return h.hexdigest()


def _engine_version() -> str:
    with open(os.path.join(_AQUI, "climate_var.py"), "rb") as a, open(os.path.join(_AQUI, "rcompat.py"), "rb") as b:
        return "py-r1:" + _sha(a.read(), b.read())[:12]


def _data_version() -> str:
    """Huella de los rasters GIRI (nombre, tamaño, fecha). Si cambian los datos, cambia la versión."""
    partes = []
    base = os.path.join(config.GIRI_ROOT, "flood_giri_colombia")
    for raiz, _, archivos in sorted(os.walk(base)):
        for f in sorted(archivos):
            if f.endswith(".tif"):
                st = os.stat(os.path.join(raiz, f))
                partes.append(f"{os.path.relpath(os.path.join(raiz, f), base)}:{st.st_size}:{int(st.st_mtime)}")
    return "giri:" + (_sha("|".join(partes).encode())[:12] if partes else "missing")


ENGINE_VERSION = _engine_version()
DATA_VERSION = _data_version()


def tipologias() -> pd.DataFrame:
    return cv.cargar_tipologias(os.path.join(config.CVAR_DATA_DIR, "parametros_tipologias.csv"))


# ---------------------------------------------------------------------------
# Petición
# ---------------------------------------------------------------------------
class Advanced(BaseModel):
    """Parámetros avanzados (mismos rangos que la interfaz de R). Vacío = valores recomendados."""
    n_sim: Optional[int] = Field(default=None, ge=1000, le=50000)
    rho: Optional[float] = Field(default=None, ge=0, le=1)
    rp_cero: Optional[int] = Field(default=None, ge=2, le=25)
    inund_modo: Optional[Literal["mezcla", "caudal", "archivo"]] = None
    wl_rcp26: Optional[float] = Field(default=None, ge=1, le=4)
    wl_rcp85: Optional[float] = Field(default=None, ge=1.5, le=5)
    rcp_ref: Optional[Literal["rcp26", "rcp85"]] = None
    cv_caudal: Optional[float] = Field(default=None, ge=0.2, le=1.2)
    unidad: Optional[Literal["auto", "m", "mm", "cm"]] = None
    radio_m: Optional[float] = Field(default=None, ge=0, le=5000)
    cv_calor: Optional[float] = Field(default=None, ge=0, le=1.5)
    sd_spei: Optional[float] = Field(default=None, ge=0.3, le=1.5)
    spei_inicio: Optional[float] = Field(default=None, ge=-5, le=0)
    spei_max: Optional[float] = Field(default=None, ge=-6, le=0)
    perdida_max_sequia: Optional[float] = Field(default=None, ge=0, le=1)
    wsi_ref: Optional[float] = Field(default=None, ge=0.05, le=10)
    wsi_min: Optional[float] = Field(default=None, ge=0, le=10)
    wsi_max: Optional[float] = Field(default=None, ge=0.5, le=20)
    rho_clima: Optional[float] = Field(default=None, ge=0, le=1)
    lambda_calor_sequia: Optional[float] = Field(default=None, ge=0, le=1)
    anio_base: Optional[int] = Field(default=None, ge=2000, le=2100)
    k_credibilidad: Optional[float] = Field(default=None, ge=1, le=1000)
    factor_min: Optional[float] = Field(default=None, ge=0.01, le=1)
    factor_max: Optional[float] = Field(default=None, ge=1, le=100)


class RunIn(BaseModel):
    name: Optional[str] = Field(default=None, max_length=120)          # nombre del portafolio (solo usuarios)
    assets_csv: str = Field(min_length=10, max_length=2_000_000)       # mismo CSV que la plantilla de activos
    history_csv: Optional[str] = Field(default=None, max_length=2_000_000)
    apply_history: bool = True
    warming_levels: list[Literal["1.5", "2.0", "2.5", "3.0"]] = Field(default_factory=lambda: ["1.5", "3.0"])
    scenarios: list[str] = Field(default_factory=lambda: ["h_cpol", "o_1p5c"])
    years: list[Literal["2030", "2050", "2080", "2100"]] = Field(default_factory=lambda: ["2030", "2050"])
    rcp_overrides: dict[str, Literal["rcp26", "rcp85"]] = Field(default_factory=dict)
    base_state: Optional[str] = Field(default=None, max_length=60)
    horizon_year: int = Field(default=2050, ge=2027, le=2100)
    discount_pct: float = Field(default=5, ge=0, le=20)
    alpha: float = 0.95
    agg: Literal["gdp", "pop", "area"] = "gdp"
    only_needed_vars: bool = False
    exclude_without_history: bool = True
    history_prices: Literal["corrientes", "constantes"] = "corrientes"
    inflation_pct: float = Field(default=5, ge=0, le=30)
    modes: dict[Literal["inundacion", "calor", "sequia"], Literal["historico", "curvas"]] = Field(default_factory=dict)
    advanced: Advanced = Field(default_factory=Advanced)

    @field_validator("scenarios")
    @classmethod
    def _escenarios(cls, v):
        malos = [e for e in v if e not in ESCENARIOS]
        if malos:
            raise ValueError("unknown scenario: " + ", ".join(malos))
        return list(dict.fromkeys(v))

    @field_validator("warming_levels", "years")
    @classmethod
    def _unicos(cls, v):
        return list(dict.fromkeys(v))

    @field_validator("alpha")
    @classmethod
    def _alpha(cls, v):
        if not any(abs(v - a) < 1e-9 for a in ALPHAS):
            raise ValueError("alpha must be 0.90, 0.95 or 0.99")
        return v


class InputError(Exception):
    """Error de los datos del usuario (se muestra tal cual)."""


def _leer_csv(texto: str) -> pd.DataFrame:
    """Lee el CSV exactamente como la app de R (read.csv), pasando por un archivo temporal."""
    texto = texto.lstrip("﻿")
    with tempfile.NamedTemporaryFile("w", suffix=".csv", encoding="utf-8", delete=False) as fh:
        fh.write(texto)
        ruta = fh.name
    try:
        return cv.leer_csv_r(ruta)
    except Exception as e:  # noqa: BLE001
        raise InputError(f"No pude leer el CSV: {e}") from e
    finally:
        os.unlink(ruta)


def preparar(req: RunIn, max_activos: int) -> dict:
    """Valida y arma los argumentos de correr_modelo, igual que la interfaz de R."""
    T = tipologias()
    act = _leer_csv(req.assets_csv)
    act.columns = [str(c).strip().lower() for c in act.columns]
    if len(act) == 0:
        raise InputError("El portafolio no tiene activos.")
    if len(act) > max_activos:
        raise InputError(f"El portafolio tiene {len(act)} activos; el máximo permitido es {max_activos}.")
    if "tipologia" in act.columns:
        act["tipologia"] = cv.normalizar_tip(list(act["tipologia"]), T)
    act = cv.asegurar_cols_activos(act)
    try:
        cv.validar_activos(act, T)                       # mismo control que hace el motor, antes de gastar recursos
    except cv.ErrorModelo as e:
        raise InputError(str(e)) from e

    hist = None
    if req.history_csv and req.history_csv.strip():
        h = _leer_csv(req.history_csv)
        if len(h) > config.CVAR_MAX_HISTORY_ROWS:
            raise InputError(f"El historial tiene {len(h)} filas; el máximo es {config.CVAR_MAX_HISTORY_ROWS}.")
        try:
            hist = cv.parsear_historial(h)
        except cv.ErrorModelo as e:
            raise InputError(str(e)) from e

    estados = cv.definir_estados(req.warming_levels, req.scenarios, req.years, req.rcp_overrides or None)
    if not len(estados):
        raise InputError("Elige al menos un estado climático (nivel de calentamiento o escenario con año).")
    if len(estados) > config.CVAR_MAX_STATES:
        raise InputError(f"Elegiste {len(estados)} estados climáticos; el máximo es {config.CVAR_MAX_STATES}.")
    base = req.base_state if req.base_state in list(estados["estado"]) else None

    # pm_inputs() de la app de R: valores principales + avanzados (los vacíos quedan con el valor recomendado)
    pm = {k: v for k, v in req.advanced.model_dump().items() if v is not None}
    if "anio_base" in pm:
        pm["anio_base"] = int(pm["anio_base"])
    pm.update(alpha=float(req.alpha), tasa_descuento=req.discount_pct / 100, anio_horizonte=int(req.horizon_year),
              inflacion_historial=(req.inflation_pct / 100) if req.history_prices == "corrientes" else 0)
    if pm["anio_horizonte"] <= pm.get("anio_base", 2026):
        raise InputError("El horizonte debe ser posterior al año base.")
    modos = {h: req.modes.get(h, "historico") for h in cv.AMENAZAS}
    return dict(activos=act, tipologias=T, estados=estados, pm=pm, agg=req.agg, solo_necesarias=req.only_needed_vars,
                historial=hist if req.apply_history else None, estado_base=base,
                excluir_sin_historial=req.exclude_without_history, modos=modos, n_activos=len(act))


def correr(args: dict) -> dict:
    a = dict(args)
    a.pop("n_activos", None)
    return cv.correr_modelo(a.pop("activos"), a.pop("tipologias"), config.GIRI_ROOT, a.pop("estados"),
                            cache_dir=config.CIE_CACHE_DIR, refrescar=False, **a)


def huella(req: RunIn) -> str:
    """Misma huella = misma corrida (entradas, motor y datos). Sirve para no recalcular."""
    d = req.model_dump(exclude={"name"})
    return _sha(json.dumps(d, sort_keys=True, ensure_ascii=False).encode(), ENGINE_VERSION.encode(),
                DATA_VERSION.encode())


# ---------------------------------------------------------------------------
# Salida
# ---------------------------------------------------------------------------
_OMITIR = {"grillas"}  # grillas completas de CIE: pesadas y no se muestran


def _valor(x):
    if x is None or x is pd.NA or x is pd.NaT:
        return None
    if isinstance(x, (np.bool_, bool)):
        return bool(x)
    if isinstance(x, (np.integer,)):
        return int(x)
    if isinstance(x, (np.floating, float)):
        f = float(x)
        return f if math.isfinite(f) else None
    if isinstance(x, (pd.Timestamp, datetime, date)):
        return x.isoformat()
    if isinstance(x, pd.DataFrame):
        return {"columns": [str(c) for c in x.columns],
                "data": [[_valor(v) for v in fila] for fila in x.itertuples(index=False, name=None)]}
    if isinstance(x, pd.Series):
        return [_valor(v) for v in x.tolist()]
    if isinstance(x, np.ndarray):
        return [_valor(v) for v in x.tolist()]
    if isinstance(x, dict):
        return {str(k): _valor(v) for k, v in x.items()}
    if isinstance(x, (list, tuple, set)):
        return [_valor(v) for v in x]
    if isinstance(x, (str, int)):
        return x
    return str(x)


def a_json(r: dict) -> dict:
    return {k: _valor(v) for k, v in r.items() if k not in _OMITIR}


def csv_zip(r: dict) -> bytes:
    """Los mismos CSV que descarga la app de R, en un ZIP."""
    with tempfile.TemporaryDirectory() as d:
        cv.exportar_csv(r, d)
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
            for f in sorted(os.listdir(d)):
                z.write(os.path.join(d, f), f)
        return buf.getvalue()


def opciones() -> dict:
    p = cv.params_default()
    return {
        "warming_levels": WLS, "years": ANIOS, "alphas": ALPHAS, "modes": MODOS,
        "scenarios": [{"id": v, "label": k} for k, v in cv.ESCENARIOS_NGFS.items()],
        "defaults": {"warming_levels": ["1.5", "3.0"], "scenarios": ["h_cpol", "o_1p5c"], "years": ["2030", "2050"],
                     "horizon_year": int(p["anio_horizonte"]), "discount_pct": p["tasa_descuento"] * 100,
                     "alpha": p["alpha"], "agg": "gdp", "inflation_pct": 5,
                     "advanced": {k: _valor(v) for k, v in p.items()}},
        "typologies": _valor(tipologias()[["tipologia", "descripcion"]]),
        "limits": {"anon_daily": config.CVAR_ANON_DAILY, "anon_max_assets": config.CVAR_ANON_MAX_ASSETS,
                   "user_max_assets": config.CVAR_USER_MAX_ASSETS, "max_states": config.CVAR_MAX_STATES},
        "engine_version": ENGINE_VERSION, "data_version": DATA_VERSION,
        "help": ayuda(),
    }


def ayuda() -> dict:
    """Pestaña "Ayuda y datos" de la app de R: tipologías (solo lectura) y archivos GIRI."""
    T = tipologias()
    inv = cv.inventario_giri(config.GIRI_ROOT, cv.definir_estados())
    inv["archivo"] = [os.path.relpath(f, config.GIRI_ROOT).replace(os.sep, "/") for f in inv["archivo"]]
    return {
        "typologies": _valor(T),
        "typologies_source": T.attrs.get("fuente"),
        "typologies_notice": T.attrs.get("aviso"),
        "params_version": cv.PARAMS_VERSION,
        "giri_inventory": _valor(inv),
    }


# ---------------------------------------------------------------------------
# Pestaña "Mapas" de la app de R
# ---------------------------------------------------------------------------
_ESTADO_ID = re.compile(r"^(wl\d+p\d+|[a-z0-9_]+_\d{4})$")


def grilla_cie(estado: str, var: str, agg: str) -> Optional[dict]:
    """Grilla CIE (0.5°) de un estado y variable, leída de la caché que dejó el cálculo (r$grillas en R)."""
    if not _ESTADO_ID.match(estado or "") or var not in cv.CIE_VARS or agg not in ("gdp", "pop", "area"):
        raise InputError("Parámetros no válidos.")
    nombre = re.sub(r"[^A-Za-z0-9_.-]", "_", f"cie_{var}_{estado}_{agg}.csv")
    f = os.path.join(config.CIE_CACHE_DIR, nombre)
    if not os.path.exists(f):
        return None
    with open(f, encoding="utf-8") as fh:
        g = cv.cie_parsear("\n".join(fh.read().splitlines()))["grilla"]
    return {"lat": [float(x) for x in g["lat"]], "lon": [float(x) for x in g["lon"]],
            "valor": [None if not np.isfinite(x) else float(x) for x in g["valor"]]}


def _agregar_max(a: np.ndarray, fct: int) -> np.ndarray:
    """terra::aggregate(fact = fct, fun = "max", na.rm = TRUE): bloques de fct x fct (los bordes se completan)."""
    nr, nc = a.shape
    R, C = -(-nr // fct), -(-nc // fct)
    b = np.full((R * fct, C * fct), np.nan)
    b[:nr, :nc] = a
    b = b.reshape(R, fct, C, fct)
    with np.errstate(all="ignore"):
        import warnings
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", RuntimeWarning)
            return np.nanmax(b, axis=(1, 3))


def giri_capa(rcp: str, w85: Optional[float], rp: int, lat: float, lon: float, radio_km: float, unidad: str,
              max_px: int = 700) -> Optional[dict]:
    """giri_capa_activo() de R: profundidad GIRI (m) en una ventana alrededor de un activo; secas = NA."""
    dlat = radio_km / 111.32
    dlon = radio_km / (111.32 * math.cos(lat * math.pi / 180))

    def leer(r_):
        f = cv.ruta_giri(config.GIRI_ROOT, r_, rp)
        if not os.path.exists(f):
            return None
        ras = cv._Raster(f)
        try:
            w = ras.ventana(lon - dlon, lon + dlon, lat - dlat, lat + dlat)
            if w is None:
                return None
            r0, r1, c0, c1 = w
            x = ras.leer(r0, r1, c0, c1)
            ext = [ras.xmin + c0 * ras.xres, ras.ymax - (r1 + 1) * ras.yres, ras.xres, ras.yres]
        finally:
            ras.cerrar()
        if x.size == 0:
            return None
        fct = math.ceil(max(x.shape) / max_px)
        if fct > 1:
            x = _agregar_max(x, fct)
            ext[2] *= fct; ext[3] *= fct
            ext[1] = ext[1] + (r1 - r0 + 1) * ras.yres - x.shape[0] * ext[3]
        return x, ext

    if w85 is not None and np.isfinite(w85):
        d26, d85 = leer("rcp26"), leer("rcp85")
        if d26 is None and d85 is None:
            return None
        if d26 is None:
            d26 = (np.where(np.isnan(d85[0]), np.nan, 0.0), d85[1])
        if d85 is None:
            d85 = d26
        a, ext = d26
        b = d85[0]
        if b.shape != a.shape:   # misma grilla en GIRI; por si acaso, se recorta al tamaño común
            n0, n1 = min(a.shape[0], b.shape[0]), min(a.shape[1], b.shape[1])
            a, b = a[:n0, :n1], b[:n0, :n1]
        seco = np.isnan(a) & np.isnan(b)
        a0 = np.where(np.isnan(a), 0, a)
        b0 = np.maximum(np.where(np.isnan(b), 0, b), a0)
        out = np.where(seco, np.nan, (1 - w85) * a0 + w85 * b0)
    else:
        d = leer(rcp)
        if d is None:
            return None
        out, ext = d
    if unidad == "auto":   # misma detección automática del motor (profundidades > 50 no existen en metros)
        mx = np.nanmax(out) if np.isfinite(out).any() else 0
        unidad = "mm" if mx > 50 else "m"
    out = out * cv.factor_unidad(unidad)
    out = np.where(out > 0.01, out, np.nan)   # bajo 1 cm se considera seco
    nr, nc = out.shape
    # profundidad en cm (uint16, 0 = seco), comprimida con zlib
    cm = np.where(np.isnan(out), 0, np.clip(np.round(out * 100), 1, 65535)).astype("<u2")
    return {"west": ext[0], "south": ext[1], "east": ext[0] + nc * ext[2], "north": ext[1] + nr * ext[3],
            "ncol": nc, "nrow": nr, "max_m": float(np.nanmax(out)) if np.isfinite(out).any() else 0.0,
            "cm_zlib_b64": base64.b64encode(zlib.compress(cm.tobytes(), 6)).decode()}


class GiriPuntosIn(BaseModel):
    """Profundidad GIRI en cada activo, para el pre-análisis de la pestaña Portafolio."""
    points: list[tuple[float, float]] = Field(min_length=1, max_length=200)   # (lat, lon)
    rp: Literal[25, 50, 100, 500] = 100
    radio_m: float = Field(default=250, ge=0, le=5000)


def giri_puntos(body: GiriPuntosIn) -> dict:
    """Profundidad (cm) con rcp26 y rcp85 en cada activo: máximo dentro del radio, como el Climate VaR.
    Sin celda inundada alrededor = seco = 0. Con rcp85 nunca menos que con rcp26 (mismo criterio del motor)."""
    act = pd.DataFrame({"lat": [p[0] for p in body.points], "lon": [p[1] for p in body.points]})
    crudo = {r: cv.extraer_puntos(cv.ruta_giri(config.GIRI_ROOT, r, body.rp), act, radio_max_m=body.radio_m)
             for r in ("rcp26", "rcp85")}
    mx = np.nanmax(np.concatenate(list(crudo.values()))) if any(np.isfinite(v).any() for v in crudo.values()) else 0
    unidad = "mm" if mx > 50 else "m"                       # misma detección automática del motor
    a = np.nan_to_num(crudo["rcp26"], nan=0.0) * cv.factor_unidad(unidad) * 100
    b = np.maximum(np.nan_to_num(crudo["rcp85"], nan=0.0) * cv.factor_unidad(unidad) * 100, a)
    return {"rp": body.rp, "unit": "cm", "radio_m": body.radio_m,
            "rcp26": [round(float(x), 1) for x in np.maximum(a, 0)],
            "rcp85": [round(float(x), 1) for x in np.maximum(b, 0)]}


class GiriIn(BaseModel):
    rcp: Literal["rcp26", "rcp85"]
    w85: Optional[float] = Field(default=None, ge=0, le=1)
    rp: Literal[25, 50, 100, 500]
    unidad: Literal["mm", "cm", "m", "auto"] = "auto"   # auto: el Geovisor antes de calcular
    radio_km: float = Field(default=25, ge=2, le=100)
    points: list[tuple[float, float]] = Field(min_length=1, max_length=200)   # (lat, lon) de cada activo
