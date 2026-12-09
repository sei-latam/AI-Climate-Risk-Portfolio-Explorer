"""
ACE · Base de conocimiento · Carga de las fichas en la VM
----------------------------------------------------------
Reemplaza las fichas de la capa 'ace-kb' de la tabla knowledge por las de fichas.json,
con sus vectores bge-m3. No toca ninguna otra fila de la tabla.

Uso en la VM:
    cd ~/ace-app && venv/bin/python ~/kb/cargar_fichas.py ~/kb/fichas.json
"""
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path.cwd()))          # se corre desde ~/ace-app para usar su .env y sus módulos
from app import config, db, llm             # noqa: E402

LANGS = ("en", "es", "pt")


def main():
    archivo = Path(sys.argv[1] if len(sys.argv) > 1 else "fichas.json")
    datos = json.loads(archivo.read_text(encoding="utf-8"))
    fichas = datos["fichas"]
    filas = []
    for f in fichas:
        for i, l in enumerate(LANGS):
            filas.append({"doc_id": f["id"], "chunk_no": i, "lang": l, "title": f["titulo"][l],
                          "source": f["origen"][l], "content": f"{f['titulo'][l]}. {f['texto'][l]}"})

    db.open_pool()
    db.pool.wait(timeout=10)
    t0 = time.time()
    print(f"Vectorizando {len(filas)} textos ({len(fichas)} fichas × 3 idiomas) con {config.EMBED_MODEL}…", flush=True)
    vectores = []
    for i in range(0, len(filas), 16):
        vectores += llm.embed([x["content"] for x in filas[i:i + 16]])
    print(f"  listo en {time.time() - t0:.0f} s", flush=True)

    with db.pool.connection() as conn:
        with conn.transaction():
            conn.execute("DELETE FROM knowledge WHERE layer = %s", (config.KB_LAYER,))
            for x, v in zip(filas, vectores):
                conn.execute(
                    """INSERT INTO knowledge (doc_id, layer, source, title, lang, license, chunk_no, content, embedding)
                       VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s::vector)""",
                    (x["doc_id"], config.KB_LAYER, x["source"], x["title"], x["lang"], "SEI", x["chunk_no"],
                     x["content"], "[" + ",".join(f"{a:.6f}" for a in v) + "]"))
    n = db.fetch_one("SELECT count(*) AS n FROM knowledge WHERE layer = %s", (config.KB_LAYER,))["n"]
    print(f"Cargadas {n} filas en la capa '{config.KB_LAYER}' (generadas el {datos.get('generado', '?')}).")
    db.close_pool()


if __name__ == "__main__":
    main()
