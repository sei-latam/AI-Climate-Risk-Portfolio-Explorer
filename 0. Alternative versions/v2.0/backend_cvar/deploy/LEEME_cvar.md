# Climate VaR en el backend (ACE API 1.2.0)

Motor: `app/cvar/climate_var.py` + `rcompat.py` (port exacto del R de Juan Sebastián, validado: idénticos a R).

## Rutas
| Ruta | Quién | Qué hace |
|---|---|---|
| `GET /v1/cvar/options` | todos | opciones, valores por defecto, límites, versión del motor y de los datos |
| `GET /v1/cvar/templates/assets` · `/history` | todos | plantillas CSV |
| `GET /v1/cvar/public/quota` | sin sesión | corridas que le quedan hoy a esta IP |
| `POST /v1/cvar/public/run` | sin sesión | corre y devuelve resultados + ZIP de CSV. **No guarda nada** (solo un contador con la IP cifrada). 10 corridas/24 h, máx. 10 activos |
| `GET /v1/cvar/me` | con sesión | correo del usuario |
| `POST /v1/cvar/me/run` | con sesión | crea la corrida y la calcula en segundo plano; si ya existe una idéntica, la reutiliza |
| `GET /v1/cvar/me/runs` · `/me/runs/latest` · `/me/runs/{id}` | con sesión | lista, última, una corrida |
| `GET /v1/cvar/me/runs/{id}/csv` | con sesión | ZIP con los mismos CSV que descarga R |
| `POST /v1/cvar/me/runs/{id}/rename` · `DELETE /v1/cvar/me/runs/{id}` | con sesión | renombrar, borrar |

Con sesión = JWT de Cloudflare Access verificado (cabecera `Cf-Access-Jwt-Assertion`) y correo de `CVAR_USER_DOMAINS` (por defecto `sei.org`). Cada usuario solo ve lo suyo.

## Límites (.env, opcionales)
`CVAR_ANON_DAILY=10`, `CVAR_ANON_MAX_ASSETS=10`, `CVAR_USER_MAX_ASSETS=200`, `CVAR_MAX_STATES=24`, `CVAR_MAX_CONCURRENT=2`, `RATE_LIMIT_CVAR=5/minute`.
Rutas de datos: `GIRI_ROOT=/srv/data/giri`, `CIE_CACHE_DIR=/srv/data/cie_cache`, `CVAR_DATA_DIR=/srv/data/cvar`.

Medido: 10 activos ≈ 4 s / 165 MB; 100 activos ≈ 15 s / 650 MB; 500 activos ≈ 100 s / 2.6 GB.

## Instalar (en la VM)
    bash ~/backend_cvar/deploy/cvar_instalar.sh ~/backend_cvar
    ~/ace-app/venv/bin/python ~/ace-app/deploy/cvar_probar_api.py
    nohup ~/ace-app/venv/bin/python ~/ace-app/deploy/cvar_calentar_cache.py > ~/cvar_cache.log 2>&1 &
