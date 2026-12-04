"""Prueba la API de Climate VaR ya instalada: corre el caso de referencia por la API y lo compara con R.

Uso (en la VM):  ~/ace-app/venv/bin/python ~/ace-app/tests/cvar_probar_api.py
CVAR_V2 = carpeta con plantilla_activos.csv y resultados_referencia/ (la copia de "0. Alternative versions/v2.0").
"""
import base64
import io
import json
import os
import sys
import tempfile
import urllib.request
import zipfile

import numpy as np
import pandas as pd

API = os.getenv("ACE_API", "http://127.0.0.1:8000/v1/cvar")
V2 = os.path.expanduser(os.getenv("CVAR_V2", "~/cvar_test/alt/v2.0"))


def pedir(metodo, ruta, cuerpo=None):
    rq = urllib.request.Request(API + ruta, method=metodo, headers={"Content-Type": "application/json"},
                                data=json.dumps(cuerpo).encode() if cuerpo is not None else None)
    try:
        with urllib.request.urlopen(rq, timeout=300) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:300]


def main():
    st, op = pedir("GET", "/options")
    print("options:", st, "| motor", op.get("engine_version"), "| datos", op.get("data_version"), "| límites", op.get("limits"))
    st, q = pedir("GET", "/public/quota")
    print("cupo de esta IP:", q)
    cuerpo = dict(assets_csv=open(os.path.join(V2, "plantilla_activos.csv"), encoding="utf-8").read(),
                  warming_levels=["1.5", "3.0"], scenarios=["h_cpol", "o_1p5c"], years=["2030", "2050"], base_state="wl1p5",
                  horizon_year=2050, discount_pct=5, alpha=0.95, agg="gdp", history_prices="corrientes", inflation_pct=5)
    st, d = pedir("POST", "/public/run", cuerpo)
    if st != 200:
        print("ERROR en la corrida:", st, d)
        sys.exit(1)
    print(f"corrida: {d['duration_ms']} ms, guardada={d['saved']}, quedan hoy {d['remaining_today']}")
    with tempfile.TemporaryDirectory() as out:
        zipfile.ZipFile(io.BytesIO(base64.b64decode(d["csv_zip_b64"]))).extractall(out)
        ref = os.path.join(V2, "resultados_referencia")
        peor, sup_ok = 0.0, True
        for f in sorted(os.listdir(ref)):
            if not f.endswith(".csv") or not os.path.exists(os.path.join(out, f)):
                continue
            A, B = pd.read_csv(os.path.join(ref, f), dtype=str), pd.read_csv(os.path.join(out, f), dtype=str)
            if f == "cvar_hoja_de_supuestos.csv":
                A, B = [x[x.parametro != "fecha_calculo"].fillna("NA").reset_index(drop=True) for x in (A, B)]
                sup_ok = A.shape == B.shape and (A.values == B.values).all()
                print(f"  {f:30s} {'idéntica' if sup_ok else 'DIFERENTE'}")
                continue
            A, B = pd.read_csv(os.path.join(ref, f)), pd.read_csv(os.path.join(out, f))
            num = A.select_dtypes("number").columns
            rel = float(np.nanmax(np.abs(A[num].values - B[num].values) / np.maximum(np.abs(A[num].values), 1e-12))) if len(num) else 0.0
            peor = max(peor, rel)
            print(f"  {f:30s} diferencia relativa máxima = {rel:.1e}")
    print("\nRESULTADO API:", "idénticos a R" if peor < 1e-12 and sup_ok else f"DIFERENTE ({peor:.1e})")


if __name__ == "__main__":
    main()
