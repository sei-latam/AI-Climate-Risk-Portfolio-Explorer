"""Configuración del backend. Todo sale del archivo .env (nunca del código)."""
import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def _list(name: str, default: str = "") -> list[str]:
    return [x.strip() for x in os.getenv(name, default).split(",") if x.strip()]


# Base de datos (mismo .env que usa pgAdmin)
DB_USER = os.getenv("DB_USER", "ace_app")
DB_PASS = os.getenv("DB_PASS", "")
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = int(os.getenv("DB_PORT", "5432"))
DB_NAME = os.getenv("DB_NAME", "ace")

# Ollama (solo dentro de la VM)
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434")
LLM_MODEL = os.getenv("LLM_MODEL", "granite3.3:2b")
LLM_FALLBACK_MODEL = os.getenv("LLM_FALLBACK_MODEL", "phi4-mini")
EMBED_MODEL = os.getenv("EMBED_MODEL", "bge-m3")
LLM_TIMEOUT_S = float(os.getenv("LLM_TIMEOUT_S", "45"))
PROMPT_VERSION = os.getenv("PROMPT_VERSION", "ace-v1.0")

# RAG
RAG_TOP_K = int(os.getenv("RAG_TOP_K", "3"))
RAG_MAX_DISTANCE = float(os.getenv("RAG_MAX_DISTANCE", "0.45"))  # distancia coseno máxima aceptada

# Human-in-the-loop: fracción de respuestas "ok" que se mandan a revisión como muestra
REVIEW_SAMPLE_RATE = float(os.getenv("REVIEW_SAMPLE_RATE", "0.10"))

# Web
ALLOWED_ORIGINS = _list("ALLOWED_ORIGINS", "https://ai-climate-risk-portfolio-explorer.org")
RATE_LIMIT_RUN = os.getenv("RATE_LIMIT_RUN", "10/minute")
RATE_LIMIT_SMALL = os.getenv("RATE_LIMIT_SMALL", "30/minute")

# Administración (Cloudflare Access)
CF_ACCESS_TEAM_DOMAIN = os.getenv("CF_ACCESS_TEAM_DOMAIN", "sei-latinoamerica.cloudflareaccess.com")
CF_ACCESS_AUD = os.getenv("CF_ACCESS_AUD", "")
CF_ACCESS_AUD_USERS = os.getenv("CF_ACCESS_AUD_USERS", "")   # aplicación "ACE usuarios" (/cuenta y /api/cvar/me), aparte de /admin
ADMIN_EMAIL_DOMAIN = os.getenv("ADMIN_EMAIL_DOMAIN", "sei.org").lower()
ADMIN_TEST_KEY = os.getenv("ADMIN_TEST_KEY", "")  # solo para pruebas con curl; vacío = desactivado

# Correo (Resend)
RESEND_API_KEY = os.getenv("RESEND_API_KEY", "")
RESEND_API_URL = os.getenv("RESEND_API_URL", "https://api.resend.com/emails")
MAIL_FROM = os.getenv("MAIL_FROM", "AI Climate Risk Explorer <reportes@ai-climate-risk-portfolio-explorer.org>")
MAIL_REPLY_TO = os.getenv("MAIL_REPLY_TO", "")
MAIL_MAX_PER_RUN = int(os.getenv("MAIL_MAX_PER_RUN", "2"))
MAIL_DAILY_CAP = int(os.getenv("MAIL_DAILY_CAP", "80"))
SITE_URL = os.getenv("SITE_URL", "https://ai-climate-risk-portfolio-explorer.org")

# Climate VaR (motor validado contra R; ver app/cvar/)
GIRI_ROOT = os.getenv("GIRI_ROOT", "/srv/data/giri")            # contiene flood_giri_colombia/<rcp>/
CVAR_DATA_DIR = os.getenv("CVAR_DATA_DIR", "/srv/data/cvar")    # plantillas y parametros_tipologias.csv (opcional)
CIE_CACHE_DIR = os.getenv("CIE_CACHE_DIR", "/srv/data/cie_cache")
CVAR_USER_DOMAINS = [d.lower() for d in _list("CVAR_USER_DOMAINS", "sei.org")]  # quién puede guardar corridas
CVAR_ANON_DAILY = int(os.getenv("CVAR_ANON_DAILY", "10"))            # corridas por IP cada 24 h (sin sesión)
CVAR_ANON_MAX_ASSETS = int(os.getenv("CVAR_ANON_MAX_ASSETS", "10"))
CVAR_USER_MAX_ASSETS = int(os.getenv("CVAR_USER_MAX_ASSETS", "200"))
CVAR_MAX_STATES = int(os.getenv("CVAR_MAX_STATES", "24"))
CVAR_MAX_HISTORY_ROWS = int(os.getenv("CVAR_MAX_HISTORY_ROWS", "5000"))
CVAR_MAX_CONCURRENT = int(os.getenv("CVAR_MAX_CONCURRENT", "2"))     # cálculos simultáneos en toda la VM
CVAR_STALE_MIN = int(os.getenv("CVAR_STALE_MIN", "30"))              # una corrida "running" más vieja se da por interrumpida
RATE_LIMIT_CVAR = os.getenv("RATE_LIMIT_CVAR", "5/minute")
RATE_LIMIT_MAPS = os.getenv("RATE_LIMIT_MAPS", "60/minute")   # pestaña Mapas (grilla CIE y raster GIRI)

# Conversación de AI & Reports (base de conocimiento: carpeta 6.0 Knowledge base)
KB_LAYER = os.getenv("KB_LAYER", "ace-kb")
RAG_CHAT_MAX_DISTANCE = float(os.getenv("RAG_CHAT_MAX_DISTANCE", "0.52"))   # medido con probar_busqueda.py
RAG_CHAT_TOP_K = int(os.getenv("RAG_CHAT_TOP_K", "4"))
RAG_CHAT_SURE_DISTANCE = float(os.getenv("RAG_CHAT_SURE_DISTANCE", "0.42"))   # tan cerca que "fuera de alcance" es un error
RATE_LIMIT_CHAT = os.getenv("RATE_LIMIT_CHAT", "12/minute;300/day")
IP_HASH_SALT = os.getenv("IP_HASH_SALT", "")                         # secreto para no guardar IPs en claro

APP_VERSION = "1.3.0"
