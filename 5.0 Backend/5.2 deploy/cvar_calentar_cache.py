"""Descarga por adelantado a la caché todas las respuestas de la API CIE que puede pedir la pestaña Climate VaR.

Así las corridas leen de disco y no esperan a la API (ni chocan con el límite de 100 s de Cloudflare).
Solo descarga lo que falta; se puede interrumpir y volver a correr.

Uso (en la VM, desde ~/ace-app, donde el instalador lo deja en deploy/):
    venv/bin/python deploy/cvar_calentar_cache.py            # ponderación gdp (la que viene por defecto)
    venv/bin/python deploy/cvar_calentar_cache.py gdp pop area
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app import config  # noqa: E402
from app.cvar import climate_var as cv  # noqa: E402
from app.cvar import service as svc  # noqa: E402


def main():
    aggs = sys.argv[1:] or ["gdp"]
    est = cv.definir_estados(svc.WLS, svc.ESCENARIOS, svc.ANIOS)
    os.makedirs(config.CIE_CACHE_DIR, exist_ok=True)
    total = len(aggs) * len(est) * len(cv.CIE_VARS)
    n = ok = nuevos = 0
    fallos = []
    t0 = time.time()
    for agg in aggs:
        for _, e in est.iterrows():
            e = e.to_dict()
            for v in cv.CIE_VARS:
                n += 1
                d = cv.cie_descargar(v, e, agg, config.CIE_CACHE_DIR)
                ok += d["ok"]
                nuevos += d["ok"] and d["fuente"] == "api"
                if not d["ok"]:
                    fallos.append(f"{agg} {e['estado']} {v}: {d['error']}")
                print(f"\r{n}/{total}  nuevos {nuevos}  fallos {len(fallos)}  ({time.time() - t0:.0f} s)   ", end="", flush=True)
    print(f"\nListo: {ok} de {total} en caché ({nuevos} descargados ahora).")
    for f in fallos:
        print("  FALLÓ", f)


if __name__ == "__main__":
    main()
