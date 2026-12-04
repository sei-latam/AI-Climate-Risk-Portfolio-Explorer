"""Prueba completa del backend en la VM: salud, los 3 idiomas, encuesta y administración."""
import json, sys, time, urllib.request
from pathlib import Path

B = "http://127.0.0.1:8000"
env = dict(l.split("=", 1) for l in Path.home().joinpath("ace-app/.env").read_text().splitlines() if "=" in l)
KEY = env.get("ADMIN_TEST_KEY", "").strip()


def call(method, path, body=None, headers=None):
    req = urllib.request.Request(B + path, method=method, headers={"Content-Type": "application/json", **(headers or {})},
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"{}")


base = json.loads(Path(__file__).with_name("test_request_es.json").read_text())
Q = {"en": ("Which location will have the highest risk of consecutive dry days in 2030 and 2050?", "Consecutive dry days", "days"),
     "es": (base["question"], base["variable_name"], base["unit"]),
     "pt": ("Qual local terá o maior risco de dias secos consecutivos em 2030 e 2050?", "Dias secos consecutivos", "dias")}

print("1) SALUD:", call("GET", "/health?deep=1"))
run_id = None
for lang, (q, vn, u) in Q.items():
    t = time.time()
    code, j = call("POST", "/v1/agents/run", {**base, "lang": lang, "question": q, "variable_name": vn, "unit": u})
    print(f"\n2) {lang.upper()} -> HTTP {code} | {time.time() - t:.1f}s | estado={j.get('status')} | modelo={j.get('model')} | banderas={j.get('flags')}")
    print("   RESPUESTA:", j.get("answer"))
    run_id = j.get("run_id") or run_id
print("\n3) ENCUESTA:", call("POST", f"/v1/runs/{run_id}/feedback", {"rating": 5, "useful": True, "comment": "Prueba"}))
print("4) ADMIN sin login (debe ser 401):", call("GET", "/v1/admin/stats")[0])
if KEY:
    code, s = call("GET", "/v1/admin/stats", headers={"X-Admin-Test-Key": KEY})
    print("5) ADMIN con clave de prueba:", code, json.dumps(s, default=str))
