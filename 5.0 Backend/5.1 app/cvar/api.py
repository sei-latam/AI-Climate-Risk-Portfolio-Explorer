"""Rutas de Climate VaR.

/v1/cvar/public/*  visitantes sin sesión: 10 corridas cada 24 h por IP, hasta 10 activos, NO se guarda nada
                   (solo un contador con la IP cifrada).
/v1/cvar/me/*      usuarios con sesión (Cloudflare Access): corridas guardadas a su nombre, reuso de resultados,
                   el cálculo sigue en el servidor aunque se cierre la página.
"""
import base64
import hashlib
import hmac
import logging
import os
import re
import threading
import time
import uuid
from contextlib import contextmanager

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from pydantic import BaseModel, Field
from slowapi import Limiter

from .. import config, db
from ..security import clave_usuario, client_ip, is_staff, require_user
from . import climate_var as cv
from . import service as svc

log = logging.getLogger("ace.cvar")
router = APIRouter(prefix="/v1/cvar", tags=["climate-var"])
limiter = Limiter(key_func=client_ip)

_RUN_ID = re.compile(r"^[a-f0-9]{32}$")
_LOCK_CLASS = 7301  # espacio de los candados de PostgreSQL para los cálculos


# ---------------------------------------------------------------------------
# Cupos de cálculo compartidos por todos los procesos (candados de PostgreSQL)
# ---------------------------------------------------------------------------
class Busy(Exception):
    pass


@contextmanager
def cupo_calculo():
    """Toma uno de los CVAR_MAX_CONCURRENT cupos; si no hay, Busy. Se libera solo si el proceso muere."""
    with db.pool.connection() as conn:
        tomado = None
        for k in range(config.CVAR_MAX_CONCURRENT):
            if conn.execute("SELECT pg_try_advisory_lock(%s, %s) AS ok", (_LOCK_CLASS, k)).fetchone()["ok"]:
                tomado = k
                break
        if tomado is None:
            raise Busy()
        try:
            yield
        finally:
            conn.execute("SELECT pg_advisory_unlock(%s, %s)", (_LOCK_CLASS, tomado))


def _ocupado():
    return JSONResponse(status_code=503, headers={"Retry-After": "30"},
                        content={"detail": "busy", "message": "The server is running other calculations. Try again in a minute."})


def _error_entrada(e: Exception):
    raise HTTPException(status_code=422, detail={"code": "invalid_input", "message": str(e)})


# ---------------------------------------------------------------------------
# Rutas públicas
# ---------------------------------------------------------------------------
@router.get("/options")
def options():
    return svc.opciones()


_PLANTILLAS = {"assets": "plantilla_activos.csv", "history": "plantilla_historial_perdidas.csv"}


@router.get("/templates/{name}")
def template(name: str):
    f = _PLANTILLAS.get(name)
    if not f:
        raise HTTPException(status_code=404, detail="Not found")
    ruta = os.path.join(config.CVAR_DATA_DIR, f)
    if not os.path.exists(ruta):
        raise HTTPException(status_code=404, detail="Not found")
    return FileResponse(ruta, media_type="text/csv; charset=utf-8", filename=f)


def _ip_hash(request: Request) -> str:
    sal = (config.IP_HASH_SALT or config.DB_PASS or "ace").encode()
    return hmac.new(sal, client_ip(request).encode(), hashlib.sha256).hexdigest()


def _usadas_hoy(ip_hash: str) -> int:
    r = db.fetch_one("SELECT count(*) AS n FROM cvar_anon_usage WHERE ip_hash=%s AND created_at > now() - interval '24 hours'",
                     (ip_hash,))
    return int(r["n"])


@router.get("/public/quota")
def public_quota(request: Request):
    usadas = _usadas_hoy(_ip_hash(request))
    return {"limit": config.CVAR_ANON_DAILY, "used": usadas, "remaining": max(config.CVAR_ANON_DAILY - usadas, 0),
            "max_assets": config.CVAR_ANON_MAX_ASSETS}


# Pestaña "Mapas": grilla CIE de la caché y ventanas del raster GIRI (no cuentan como cálculo)
@router.get("/public/cie_grid")
@limiter.limit(config.RATE_LIMIT_MAPS)
def public_cie_grid(request: Request, state: str = Query(..., max_length=40), var: str = Query(..., max_length=40),
                    agg: str = Query("gdp", max_length=8)):
    try:
        g = svc.grilla_cie(state, var, agg)
    except svc.InputError as e:
        _error_entrada(e)
    if g is None:
        raise HTTPException(status_code=404, detail={"code": "not_cached", "message": "No CIE data for this state and variable."})
    return g


@router.post("/public/giri_points")
@limiter.limit(config.RATE_LIMIT_MAPS)
def public_giri_points(request: Request, body: svc.GiriPuntosIn):
    try:
        return svc.giri_puntos(body)
    except Exception:  # noqa: BLE001
        log.exception("giri_points")
        raise HTTPException(status_code=503, detail="Flood data not available")


@router.post("/public/giri_layers")
@limiter.limit(config.RATE_LIMIT_MAPS)
def public_giri_layers(request: Request, body: svc.GiriIn):
    capas = []
    for lat, lon in body.points:
        try:
            capas.append(svc.giri_capa(body.rcp, body.w85, body.rp, lat, lon, body.radio_km, body.unidad))
        except Exception:  # noqa: BLE001 - tryCatch(..., error = function(err) NULL) en R
            capas.append(None)
    return {"layers": capas}


@router.post("/public/run")
@limiter.limit(config.RATE_LIMIT_CVAR)
def public_run(request: Request, body: svc.RunIn):
    ip = _ip_hash(request)
    usadas = _usadas_hoy(ip)
    if usadas >= config.CVAR_ANON_DAILY:
        raise HTTPException(status_code=429, detail={"code": "daily_limit", "limit": config.CVAR_ANON_DAILY,
                                                     "message": "Daily limit reached. Sign in to keep using Climate VaR."})
    try:
        args = svc.preparar(body, config.CVAR_ANON_MAX_ASSETS)
    except svc.InputError as e:
        _error_entrada(e)
    t0 = time.time()
    try:
        with cupo_calculo():
            r = svc.correr(args)
    except Busy:
        return _ocupado()
    except cv.ErrorModelo as e:
        _error_entrada(e)
    ms = int((time.time() - t0) * 1000)
    db.execute("INSERT INTO cvar_anon_usage (ip_hash, n_assets, n_states, duration_ms) VALUES (%s, %s, %s, %s)",
               (ip, args["n_activos"], len(args["estados"]), ms))
    db.execute("DELETE FROM cvar_anon_usage WHERE created_at < now() - interval '3 days'")
    return {"saved": False, "duration_ms": ms, "engine_version": svc.ENGINE_VERSION, "data_version": svc.DATA_VERSION,
            "remaining_today": max(config.CVAR_ANON_DAILY - usadas - 1, 0),
            "results": svc.a_json(r), "csv_zip_b64": base64.b64encode(svc.csv_zip(r)).decode()}


# ---------------------------------------------------------------------------
# Usuarios con sesión
# ---------------------------------------------------------------------------
_COLS_LISTA = """run_id, name, created_at, finished_at, status, n_assets, n_states, duration_ms, engine_version,
                 data_version, error, reused_count,
                 (engine_version = %s AND data_version = %s) AS current_version"""


def _marcar_interrumpidas(email: str):
    db.execute(f"""UPDATE cvar_runs SET status='error', error='interrupted', finished_at=now()
                   WHERE owner_email=%s AND status='running'
                     AND created_at < now() - interval '{int(config.CVAR_STALE_MIN)} minutes'""", (email,))


def _trabajo(run_id: str, args: dict):
    """Corre en un hilo: el resultado queda en la base de datos aunque el usuario cierre la página."""
    limite = time.time() + 60 * max(config.CVAR_STALE_MIN - 10, 5)   # espera en cola, sin pasar el límite de corrida viva
    try:
        while True:
            try:
                with cupo_calculo():
                    t0 = time.time()
                    db.execute("UPDATE cvar_runs SET started_at=now() WHERE run_id=%s", (run_id,))
                    r = svc.correr(args)
                break
            except Busy:
                if time.time() > limite:
                    db.execute("UPDATE cvar_runs SET status='error', error='busy', finished_at=now() WHERE run_id=%s",
                               (run_id,))
                    return
                time.sleep(5)
        res = svc.a_json(r)
        z = svc.csv_zip(r)
        db.execute("""UPDATE cvar_runs SET status='done', results=%s, csv_zip=%s, duration_ms=%s, finished_at=now()
                      WHERE run_id=%s""", (db.jsonb(res), z, int((time.time() - t0) * 1000), run_id))
    except cv.ErrorModelo as e:
        db.execute("UPDATE cvar_runs SET status='error', error=%s, finished_at=now() WHERE run_id=%s",
                   (str(e)[:1000], run_id))
    except Exception:  # noqa: BLE001
        log.exception("Climate VaR falló (%s)", run_id)
        db.execute("UPDATE cvar_runs SET status='error', error='internal_error', finished_at=now() WHERE run_id=%s",
                   (run_id,))


@router.get("/me")
def me(email: str = Depends(require_user)):
    return {"email": email, "max_assets": config.CVAR_USER_MAX_ASSETS, "staff": is_staff(email)}


@router.post("/me/run")
@limiter.limit(config.RATE_LIMIT_CVAR, key_func=clave_usuario)
def me_run(request: Request, body: svc.RunIn, email: str = Depends(require_user)):
    _marcar_interrumpidas(email)
    try:
        args = svc.preparar(body, config.CVAR_USER_MAX_ASSETS)
    except svc.InputError as e:
        _error_entrada(e)
    fp = svc.huella(body)
    previa = db.fetch_one("""SELECT run_id, status FROM cvar_runs WHERE owner_email=%s AND fingerprint=%s
                             AND status IN ('done','running') ORDER BY created_at DESC LIMIT 1""", (email, fp))
    if previa:   # mismas entradas, mismo motor y mismos datos: no se recalcula
        if previa["status"] == "done":
            db.execute("UPDATE cvar_runs SET reused_count = reused_count + 1, last_opened_at=now() WHERE run_id=%s",
                       (previa["run_id"],))
        return {"run_id": previa["run_id"], "status": previa["status"], "reused": True}
    if db.fetch_one("SELECT count(*) AS n FROM cvar_runs WHERE owner_email=%s AND status='running'", (email,))["n"] >= 2:
        raise HTTPException(status_code=429, detail={"code": "too_many_running",
                                                     "message": "You already have calculations running. Wait for them to finish."})
    run_id = uuid.uuid4().hex
    nombre = (body.name or "").strip() or None
    db.execute("""INSERT INTO cvar_runs (run_id, owner_email, name, fingerprint, engine_version, data_version, status,
                                         request, n_assets, n_states)
                  VALUES (%s, %s, %s, %s, %s, %s, 'running', %s, %s, %s)""",
               (run_id, email, nombre, fp, svc.ENGINE_VERSION, svc.DATA_VERSION, db.jsonb(body.model_dump()),
                args["n_activos"], len(args["estados"])))
    threading.Thread(target=_trabajo, args=(run_id, args), daemon=True, name=f"cvar-{run_id[:8]}").start()
    return {"run_id": run_id, "status": "running", "reused": False}


@router.get("/me/runs")
def me_runs(email: str = Depends(require_user), limit: int = Query(default=50, ge=1, le=200)):
    _marcar_interrumpidas(email)
    filas = db.fetch_all(f"SELECT {_COLS_LISTA} FROM cvar_runs WHERE owner_email=%s ORDER BY created_at DESC LIMIT %s",
                         (svc.ENGINE_VERSION, svc.DATA_VERSION, email, limit))
    return {"runs": filas}


def _una(email: str, run_id: str, con_resultados: bool = True) -> dict:
    if not _RUN_ID.match(run_id):
        raise HTTPException(status_code=404, detail="Not found")
    extra = ", request, results" if con_resultados else ""
    r = db.fetch_one(f"SELECT {_COLS_LISTA}{extra} FROM cvar_runs WHERE run_id=%s AND owner_email=%s",
                     (svc.ENGINE_VERSION, svc.DATA_VERSION, run_id, email))
    if not r:
        raise HTTPException(status_code=404, detail="Not found")   # tampoco revela si existe para otro usuario
    return r


@router.get("/me/runs/latest")
def me_latest(email: str = Depends(require_user)):
    _marcar_interrumpidas(email)
    r = db.fetch_one("SELECT run_id FROM cvar_runs WHERE owner_email=%s ORDER BY created_at DESC LIMIT 1", (email,))
    if not r:
        return {"run": None}
    return {"run": _una(email, r["run_id"])}


@router.get("/me/runs/{run_id}")
def me_get(run_id: str, email: str = Depends(require_user)):
    _marcar_interrumpidas(email)
    r = _una(email, run_id)
    if r["status"] == "done":
        db.execute("UPDATE cvar_runs SET last_opened_at=now() WHERE run_id=%s", (run_id,))
    return {"run": r}


@router.get("/me/runs/{run_id}/csv")
def me_csv(run_id: str, email: str = Depends(require_user)):
    if not _RUN_ID.match(run_id):
        raise HTTPException(status_code=404, detail="Not found")
    r = db.fetch_one("SELECT name, csv_zip FROM cvar_runs WHERE run_id=%s AND owner_email=%s AND status='done'",
                     (run_id, email))
    if not r or r["csv_zip"] is None:
        raise HTTPException(status_code=404, detail="Not found")
    return Response(content=bytes(r["csv_zip"]), media_type="application/zip",
                    headers={"Content-Disposition": f'attachment; filename="climate_var_{run_id[:8]}.zip"'})


class RenameIn(BaseModel):
    name: str = Field(default="", max_length=120)


@router.post("/me/runs/{run_id}/rename")
def me_rename(run_id: str, body: RenameIn, email: str = Depends(require_user)):
    _una(email, run_id, con_resultados=False)
    nombre = body.name.strip() or None
    db.execute("UPDATE cvar_runs SET name=%s WHERE run_id=%s AND owner_email=%s", (nombre, run_id, email))
    return {"ok": True, "name": nombre}


@router.delete("/me/runs/{run_id}")
def me_delete(run_id: str, email: str = Depends(require_user)):
    _una(email, run_id, con_resultados=False)
    db.execute("DELETE FROM cvar_runs WHERE run_id=%s AND owner_email=%s", (run_id, email))
    return {"ok": True, "deleted": run_id}
