"""
Prueba local del motor Climate VaR: corre el caso de referencia en Python y lo compara con la corrida de R.

Uso (desde la raíz del repo o desde esta carpeta):
    python "5.0 Backend/5.3 tests/cvar_referencia_local.py"

Lee:
    5.0 Backend/5.1 app/cvar/                         motor (climate_var.py, rcompat.py)
    0. Alternative versions/v2.0/plantilla_activos.csv  portafolio de ejemplo (7 plantas)
    0. Alternative versions/v2.0/cache_cie/             respuestas de la API CIE guardadas por la app de R
    0. Alternative versions/v2.0/resultados_referencia/ resultados de la app de R
    3.0 Data/flood_giri_colombia/                       mapas de inundación GIRI (milímetros)
Escribe:
    5.0 Backend/5.3 tests/salida_python/                los mismos CSV que descarga la app de R (no se suben a git)
"""
import os
import sys
import time

import numpy as np
import pandas as pd

AQUI = os.path.dirname(os.path.abspath(__file__))
BACKEND = os.path.dirname(AQUI)
REPO = os.path.dirname(BACKEND)
sys.path.insert(0, os.path.join(BACKEND, "5.1 app", "cvar"))
import climate_var as cv  # noqa: E402

V2 = os.path.join(REPO, "0. Alternative versions", "v2.0")
DATOS = os.path.join(REPO, "3.0 Data")
CACHE = os.path.join(V2, "cache_cie")
REF = os.path.join(V2, "resultados_referencia")
SALIDA = os.path.join(AQUI, "salida_python")


def main():
    T = cv.cargar_tipologias(os.path.join(V2, "parametros_tipologias.csv"))
    act = cv.leer_csv_r(os.path.join(V2, "plantilla_activos.csv"))
    act.columns = [c.strip().lower() for c in act.columns]
    act["tipologia"] = cv.normalizar_tip(list(act["tipologia"]), T)
    act = cv.asegurar_cols_activos(act)
    # Mismos valores que la interfaz de R: 1.5 y 3.0 °C, h_cpol y o_1p5c en 2030 y 2050, línea base 1.5 °C
    est = cv.definir_estados(["1.5", "3.0"], ["h_cpol", "o_1p5c"], ["2030", "2050"])
    pm = dict(alpha=0.95, inund_modo="mezcla", unidad="auto", tasa_descuento=5 / 100,
              anio_base=2026, anio_horizonte=2050, inflacion_historial=5 / 100)
    t0 = time.time()
    r = cv.correr_modelo(act, T, DATOS, est, pm=pm, agg="gdp", cache_dir=CACHE, historial=None, estado_base="wl1p5",
                         progreso=lambda m: print(f"\r  · {m:<60}", end="", flush=True))
    print(f"\nCálculo terminado en {time.time() - t0:.1f} s (unidad GIRI detectada: {r['unidad_profundidad']}).")
    cv.exportar_csv(r, SALIDA)
    print(f"Resultados en: {SALIDA}\n")
    comparar(REF, SALIDA)
def comparar(ref, nuevo):
    print("Comparación con la corrida de R (0. Alternative versions/v2.0/resultados_referencia):")
    archivos = ["cvar_portafolio.csv", "cvar_por_activo.csv", "climate_var_portafolio.csv", "climate_var_por_activo.csv",
                "climate_var_horizontes.csv", "climate_var_ano_malo.csv", "cvar_hoja_de_supuestos.csv"]
    peor = 0.0
    for f in archivos:
        a, b = os.path.join(ref, f), os.path.join(nuevo, f)
        if not os.path.exists(a):
            print(f"  {f:30s} (no hay referencia)"); continue
        A, B = pd.read_csv(a), pd.read_csv(b)
        if f == "cvar_hoja_de_supuestos.csv":
            A = A[A.parametro != "fecha_calculo"].reset_index(drop=True); B = B[B.parametro != "fecha_calculo"].reset_index(drop=True)
            ok = A.shape == B.shape and (A.astype(str).values == B.astype(str).values).all()
            print(f"  {f:30s} {'idéntica' if ok else 'DIFERENTE'} ({len(A)} filas)"); continue
        num = A.select_dtypes("number").columns
        rel = np.max(np.abs(A[num].values - B[num].values) / np.maximum(np.abs(A[num].values), 1e-12)) if len(num) else 0.0
        peor = max(peor, rel)
        print(f"  {f:30s} diferencia relativa máxima = {rel:.1e}")
    print("\nRESULTADO:", "idénticos a R" if peor < 1e-12 else f"diferencia máxima {peor:.1e}")


if __name__ == "__main__":
    main()
