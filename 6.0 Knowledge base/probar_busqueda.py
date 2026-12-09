"""
ACE · Base de conocimiento · Prueba de búsqueda (solo lectura)
---------------------------------------------------------------
Mide si la búsqueda encuentra la ficha correcta para cada pregunta.
No toca la base de datos ni el chat: vectoriza las fichas con el mismo
modelo de la VM (bge-m3 en Ollama) y compara en memoria.

Uso en la VM:
    cd ~/ace-app && venv/bin/python ~/kb/probar_busqueda.py ~/kb

Salida: un resumen en pantalla y resultados_busqueda.md en la misma carpeta.
"""
import json
import os
import sys
import time
import urllib.request
from pathlib import Path

import numpy as np

CARPETA = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parent)
OLLAMA = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434")
MODELO = os.getenv("EMBED_MODEL", "bge-m3")
DIST_MAX = float(os.getenv("RAG_MAX_DISTANCE", "0.45"))   # el mismo corte que usa el chat
TOP = 3


def vectorizar(textos: list[str]) -> np.ndarray:
    out = []
    for i in range(0, len(textos), 16):
        cuerpo = json.dumps({"model": MODELO, "input": textos[i:i + 16], "keep_alive": -1}).encode()
        req = urllib.request.Request(f"{OLLAMA}/api/embed", data=cuerpo, headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=300) as r:
            out.extend(json.load(r)["embeddings"])
    m = np.array(out, dtype=np.float32)
    return m / np.linalg.norm(m, axis=1, keepdims=True)


def main():
    fichas = json.loads((CARPETA / "fichas.json").read_text(encoding="utf-8"))["fichas"]
    preguntas = json.loads((CARPETA / "preguntas_prueba.json").read_text(encoding="utf-8"))["preguntas"]

    # Una fila por ficha y por idioma (así quedará en la tabla knowledge)
    filas = [(f["id"], l, f["titulo"][l]) for f in fichas for l in ("en", "es", "pt")]
    textos = [f"{f['titulo'][l]}. {f['texto'][l]}" for f in fichas for l in ("en", "es", "pt")]
    t0 = time.time()
    print(f"Vectorizando {len(textos)} fichas con {MODELO}…", flush=True)
    V = vectorizar(textos)
    print(f"  listo en {time.time() - t0:.0f} s", flush=True)

    Q = vectorizar([p["q"] for p in preguntas])
    md = ["# Prueba de búsqueda · base de conocimiento", "",
          f"Modelo {MODELO} · {len(fichas)} fichas × 3 idiomas · corte de distancia del chat {DIST_MAX}", "",
          "| # | Idioma | Pregunta | Acierto | Fichas encontradas (distancia, idioma) |", "|---|---|---|---|---|"]
    aciertos = aciertos_mismo = bajo_corte = 0
    d_buenas, d_fuera = [], []          # distancia de la ficha correcta / de la mejor ficha en preguntas fuera de alcance
    n_fuera = sum(1 for p in preguntas if not p["esperadas"])
    for i, (p, q) in enumerate(zip(preguntas, Q), 1):
        dist = 1 - V @ q
        # mejor fila de cada ficha (sin repetir la misma ficha en otro idioma)
        mejores = {}
        for j in np.argsort(dist):
            fid, l, tit = filas[j]
            if fid not in mejores:
                mejores[fid] = (float(dist[j]), l, tit)
            if len(mejores) == TOP:
                break
        top = list(mejores.items())
        if not p["esperadas"]:
            # fuera de alcance: lo correcto es que ninguna ficha quede bajo el corte
            d_fuera.append(top[0][1][0])
            ok = top[0][1][0] > DIST_MAX
            enc = "<br>".join(f"{fid} ({d:.2f}, {l})" for fid, (d, l, _) in top)
            md.append(f"| {i} | {p['lang']} | {p['q']} | fuera de alcance: {'bien' if ok else 'PASA EL CORTE'} | {enc} |")
            print(f"{i:>2} {'OK ' if ok else 'NO '} {top[0][1][0]:.2f} [{p['lang']}] {p['q'][:60]:<60} -> (fuera de alcance) {top[0][0]}")
            continue
        ok = any(fid in p["esperadas"] for fid, _ in top)
        dc = [d for fid, (d, _, _) in top if fid in p["esperadas"]]
        if dc:
            d_buenas.append(min(dc))
        aciertos += ok
        # en el mismo idioma de la pregunta
        mismo = [j for j in np.argsort(dist) if filas[j][1] == p["lang"]]
        vistos = []
        for j in mismo:
            if filas[j][0] not in vistos:
                vistos.append(filas[j][0])
            if len(vistos) == TOP:
                break
        aciertos_mismo += any(fid in p["esperadas"] for fid in vistos)
        bajo_corte += top[0][1][0] <= DIST_MAX
        enc = "<br>".join(f"{'**' if fid in p['esperadas'] else ''}{fid}{'**' if fid in p['esperadas'] else ''} ({d:.2f}, {l})"
                          for fid, (d, l, _) in top)
        md.append(f"| {i} | {p['lang']} | {p['q']} | {'sí' if ok else 'NO'} | {enc} |")
        print(f"{i:>2} {'OK ' if ok else 'NO '} {top[0][1][0]:.2f} [{p['lang']}] {p['q'][:60]:<60} -> {top[0][0]}")

    n = len(preguntas) - n_fuera
    fuera_bien = sum(1 for d in d_fuera if d > DIST_MAX)
    resumen = [
        "", "## Resumen", "",
        f"- Aciertos (la ficha esperada está entre las {TOP} primeras): **{aciertos} de {n}** ({100 * aciertos / n:.0f} %)",
        f"- Aciertos buscando solo en el idioma de la pregunta: **{aciertos_mismo} de {n}** ({100 * aciertos_mismo / n:.0f} %)",
        f"- Preguntas con respuesta cuya mejor ficha pasa el corte del chat ({DIST_MAX}): **{bajo_corte} de {n}**",
    ]
    if d_fuera and d_buenas:
        b = sorted(d_buenas)
        resumen += [
            f"- Preguntas fuera de alcance que quedan por encima del corte (bien): **{fuera_bien} de {n_fuera}**",
            f"- Distancia de la ficha correcta: mediana {b[len(b) // 2]:.2f}, 90 % por debajo de {b[int(len(b) * 0.9) - 1]:.2f}, máxima {b[-1]:.2f}",
            f"- Distancia de la mejor ficha en preguntas fuera de alcance: mínima {min(d_fuera):.2f}, mediana {sorted(d_fuera)[len(d_fuera) // 2]:.2f}",
        ]
        # corte que separa mejor: maximiza aciertos con respuesta + fuera de alcance bien clasificadas
        mejor = max((sum(d <= c for d in d_buenas) + sum(d > c for d in d_fuera), -abs(c - DIST_MAX), c)
                    for c in [x / 100 for x in range(30, 81)])
        resumen.append(f"- Corte sugerido: **{mejor[2]:.2f}** (clasifica bien {mejor[0]} de {len(d_buenas) + len(d_fuera)})")
    md += resumen
    (CARPETA / "resultados_busqueda.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print("\n".join(resumen).replace("**", ""))
    print(f"\nDetalle en {CARPETA / 'resultados_busqueda.md'}")


if __name__ == "__main__":
    main()
