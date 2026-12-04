# 5.0 Backend — ACE API

Backend de la plataforma: agentes de IA, correo, administración y Climate VaR.
Corre en la VM `ace-llm-server` (FastAPI + PostgreSQL/pgvector + Ollama), detrás del túnel de Cloudflare en
`api.ai-climate-risk-portfolio-explorer.org`. Versión 1.2.0.

Las credenciales viven solo en `~/ace-app/.env` de la VM y **no** están en este repositorio.

## Estructura

| Carpeta | Contenido |
|---|---|
| `5.1 app/` | Código de la API (en la VM: `~/ace-app/app/`) |
| `5.1 app/cvar/` | Climate VaR: motor `climate_var.py` + `rcompat.py` (traducción exacta del modelo en R), `service.py` (entradas y salidas) y `api.py` (rutas) |
| `5.2 deploy/` | Servicio systemd, esquemas SQL, instalador de Climate VaR y precarga de la caché CIE |
| `5.3 tests/` | Pruebas: agentes (`smoke_test.py`) y Climate VaR (idénticos a R, en local y por la API) |

| Archivo de `5.1 app/` | Qué hace |
|---|---|
| `config.py` | Configuración (todo sale del `.env`) |
| `db.py` | Conexión a PostgreSQL y registro de auditoría |
| `llm.py` | Ollama: salida estructurada y embeddings bge-m3 |
| `agents.py` | Los 4 agentes, el verificador y el orquestador |
| `texts.py` | Textos fijos aprobados en EN / ES / PT |
| `mailer.py` | Envío de reportes por correo (Resend) |
| `security.py` | Login de Cloudflare Access: administración y usuarios registrados |
| `main.py` | Rutas de la API |

## Climate VaR

El motor reproduce exactamente el modelo en R de `0. Alternative versions/v2.0/` (mismos resultados, validado con
`5.3 tests/cvar_referencia_local.py`). Datos en la VM:

| Ruta | Qué hay |
|---|---|
| `/srv/data/giri/flood_giri_colombia/` | Mapas de inundación GIRI (rcp26 / rcp85, RP25–RP500, mm) |
| `/srv/data/cie_cache/` | Respuestas guardadas de la API Climate Impact Explorer |
| `/srv/data/cvar/` | Plantillas de activos e historial de pérdidas |

### Rutas

| Ruta | Quién | Qué hace |
|---|---|---|
| `GET /v1/cvar/options` | todos | opciones, valores por defecto, límites, versión del motor y de los datos |
| `GET /v1/cvar/templates/assets` · `/history` | todos | plantillas CSV |
| `GET /v1/cvar/public/quota` | sin sesión | corridas que le quedan hoy a esta IP |
| `POST /v1/cvar/public/run` | sin sesión | corre y devuelve resultados + ZIP de CSV; **no guarda nada** |
| `GET /v1/cvar/me` | con sesión | correo del usuario |
| `POST /v1/cvar/me/run` | con sesión | calcula en segundo plano y guarda; si ya existe una corrida idéntica, la reutiliza |
| `GET /v1/cvar/me/runs` · `/me/runs/latest` · `/me/runs/{id}` | con sesión | lista, última, una corrida |
| `GET /v1/cvar/me/runs/{id}/csv` | con sesión | ZIP con los mismos CSV que descarga la app de R |
| `POST /v1/cvar/me/runs/{id}/rename` · `DELETE /v1/cvar/me/runs/{id}` | con sesión | renombrar, borrar |

*Con sesión* = JWT de Cloudflare Access verificado y correo de un dominio permitido (`CVAR_USER_DOMAINS`, por defecto
`sei.org`). Cada usuario solo ve sus corridas.

### Límites (`.env`, opcionales)

| Variable | Por defecto | |
|---|---|---|
| `CVAR_ANON_DAILY` | 10 | corridas cada 24 h por IP, sin sesión (se guarda solo la IP cifrada) |
| `CVAR_ANON_MAX_ASSETS` | 10 | activos por portafolio, sin sesión |
| `CVAR_USER_MAX_ASSETS` | 200 | activos por portafolio, con sesión |
| `CVAR_MAX_STATES` | 24 | estados climáticos por corrida |
| `CVAR_MAX_CONCURRENT` | 2 | cálculos simultáneos en toda la VM |
| `RATE_LIMIT_CVAR` | 5/minute | corridas por minuto |

Consumo medido: 10 activos ≈ 4 s / 165 MB · 100 activos ≈ 15 s / 650 MB · 500 activos ≈ 100 s / 2.6 GB.

### Instalar o actualizar en la VM

```bash
# 1. Desde el PC (PowerShell): copiar esta carpeta a la VM
gcloud compute scp --recurse "<repo>\5.0 Backend" ace-llm-server:/home/carlos_mendez/ --zone=us-central1-a --project=ai-climate-risk

# 2. En la VM
bash ~/"5.0 Backend/5.2 deploy/cvar_instalar.sh" ~/"5.0 Backend"
~/ace-app/venv/bin/python ~/ace-app/tests/cvar_probar_api.py               # debe decir: idénticos a R
nohup ~/ace-app/venv/bin/python ~/ace-app/deploy/cvar_calentar_cache.py > ~/cvar_cache.log 2>&1 &
```

El instalador verifica los archivos que reemplaza, hace copia de seguridad y no toca nada si algo no coincide.
