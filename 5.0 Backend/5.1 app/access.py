"""Solicitudes de registro del formulario "Register": se guardan y se avisa al equipo por correo (Resend)."""
import hashlib
import hmac
import html
import logging
import os
from datetime import timezone
from typing import Literal, Optional

import httpx
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from slowapi import Limiter

from . import config, db, mailer
from .security import client_ip

log = logging.getLogger("ace.access")
router = APIRouter(prefix="/v1", tags=["access"])
limiter = Limiter(key_func=client_ip)

TEAM_EMAILS = [x.strip() for x in os.getenv("TEAM_EMAILS", "").split(",") if x.strip()]   # solo en el .env
RATE_LIMIT_ACCESS = os.getenv("RATE_LIMIT_ACCESS", "3/hour;10/day")
ACCESS_NOTIFY_DAILY = int(os.getenv("ACCESS_NOTIFY_DAILY", "30"))   # avisos al equipo cada 24 h (tope contra abuso)
USOS = {"research": "Investigación", "finance": "Sector financiero", "public": "Sector público",
        "private": "Sector privado", "education": "Educación", "other": "Otro"}


class AccessIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: str = Field(min_length=3, max_length=200)
    organization: Optional[str] = Field(default=None, max_length=160)
    country: Optional[str] = Field(default=None, max_length=80)
    use: Optional[Literal["research", "finance", "public", "private", "education", "other"]] = None
    consent: bool
    updates: bool = False
    lang: Literal["en", "es", "pt"] = "en"


def _limpio(v: Optional[str]) -> Optional[str]:
    v = " ".join((v or "").split())          # sin saltos de línea ni espacios de más
    return v or None


def _ip_hash(request: Request) -> Optional[str]:
    if not config.IP_HASH_SALT:
        return None
    return hmac.new(config.IP_HASH_SALT.encode(), client_ip(request).encode(), hashlib.sha256).hexdigest()[:32]


def _avisar_equipo(fila: dict) -> bool:
    """Correo al equipo. Si falla, la solicitud igual queda guardada."""
    if not (config.RESEND_API_KEY and TEAM_EMAILS):
        log.warning("Aviso de registro sin enviar: falta RESEND_API_KEY o TEAM_EMAILS")
        return False
    hoy = db.fetch_one("SELECT count(*) AS n FROM access_requests WHERE notified AND created_at > now() - interval '24 hours'")["n"]
    if hoy >= ACCESS_NOTIFY_DAILY:
        log.warning("Aviso de registro sin enviar: tope diario alcanzado (%s)", ACCESS_NOTIFY_DAILY)
        return False
    datos = [("Nombre", fila["name"]), ("Correo", fila["email"]), ("Organización", fila["organization"] or "—"),
             ("País", fila["country"] or "—"), ("Uso", USOS.get(fila["use_case"] or "", "—")),
             ("Idioma de la página", fila["lang"]),
             ("Quiere recibir novedades", "Sí" if fila["updates"] else "No"),
             ("Fecha (UTC)", fila["created_at"].astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M"))]
    e = lambda s: html.escape(str(s))
    filas = "".join(f'<tr><td style="padding:4px 12px 4px 0;color:#64748b">{e(k)}</td><td style="padding:4px 0">{e(v)}</td></tr>'
                    for k, v in datos)
    cuerpo = (f'<div style="font-family:Arial,sans-serif;font-size:14px;color:#0f172a">'
              f'<p>Nueva solicitud de registro en AI Climate Risk Portfolio Explorer.</p>'
              f'<table style="border-collapse:collapse">{filas}</table>'
              f'<p style="color:#64748b;font-size:12px">Solicitud n.º {fila["id"]}. Puede responder este correo para escribirle '
              f'directamente a la persona.</p></div>')
    texto = "Nueva solicitud de registro en AI Climate Risk Portfolio Explorer.\n\n" + \
            "\n".join(f"{k}: {v}" for k, v in datos) + f"\n\nSolicitud n.º {fila['id']}."
    try:
        r = httpx.post(config.RESEND_API_URL, timeout=15,
                       headers={"Authorization": f"Bearer {config.RESEND_API_KEY}", "Content-Type": "application/json",
                                "Idempotency-Key": f"access-{fila['id']}"},
                       json={"from": config.MAIL_FROM, "to": TEAM_EMAILS, "reply_to": fila["email"],
                             "subject": f"Nueva solicitud de registro: {fila['name']}", "html": cuerpo, "text": texto})
    except httpx.HTTPError as ex:
        log.warning("Resend no respondió (registro %s): %s", fila["id"], type(ex).__name__)
        return False
    if r.status_code >= 300:
        log.warning("Resend rechazó el aviso de registro %s (%s): %s", fila["id"], r.status_code, r.text[:300])
        return False
    return True


@router.post("/access-requests")
@limiter.limit(RATE_LIMIT_ACCESS)
def crear_solicitud(request: Request, body: AccessIn):
    email = body.email.strip()
    if not mailer.valid_email(email):
        raise HTTPException(status_code=422, detail="invalid_email")
    if not body.consent:
        raise HTTPException(status_code=422, detail="consent_required")
    nombre = _limpio(body.name)
    if not nombre:
        raise HTTPException(status_code=422, detail="invalid_name")
    # La misma persona otra vez en 24 h: no se guarda de nuevo ni se vuelve a avisar, pero se responde igual
    if db.fetch_one("SELECT 1 AS x FROM access_requests WHERE lower(email)=lower(%s) AND created_at > now() - interval '24 hours'",
                    (email,)):
        return {"ok": True}
    fila = db.fetch_one(
        """INSERT INTO access_requests (name, email, organization, country, use_case, consent, updates, lang, ip_hash)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
           RETURNING id, created_at, name, email, organization, country, use_case, updates, lang""",
        (nombre, email, _limpio(body.organization), _limpio(body.country), body.use, True, body.updates, body.lang,
         _ip_hash(request)))
    if _avisar_equipo(fila):
        db.execute("UPDATE access_requests SET notified = TRUE WHERE id = %s", (fila["id"],))
    log.info("Solicitud de registro %s guardada", fila["id"])
    return {"ok": True}
