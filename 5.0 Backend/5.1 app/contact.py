"""Consultas al equipo: el formulario "Contactar al equipo" (Ayuda y chat) se guarda y se avisa al equipo por correo."""
import hashlib
import hmac
import html
import logging
import os
from datetime import timezone
from typing import Literal

import httpx
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from slowapi import Limiter

from . import config, db, mailer
from .security import client_ip

log = logging.getLogger("ace.contact")
router = APIRouter(prefix="/v1", tags=["contact"])
limiter = Limiter(key_func=client_ip)

TEAM_EMAILS = [x.strip() for x in os.getenv("TEAM_EMAILS", "").split(",") if x.strip()]   # solo en el .env
RATE_LIMIT_CONTACT = os.getenv("RATE_LIMIT_CONTACT", "3/hour;10/day")
CONTACT_NOTIFY_DAILY = int(os.getenv("CONTACT_NOTIFY_DAILY", "50"))   # avisos al equipo cada 24 h (tope contra abuso)
TEMAS = {"climate_var": "Climate VaR", "data": "Datos", "geovisor": "Geovisor", "ai": "Análisis con IA",
         "account": "Cuenta y registro", "other": "Otro"}
ORIGEN = {"help": "Ayuda", "chat": "Chat de Análisis con IA"}


class ContactIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: str = Field(min_length=3, max_length=200)
    topic: Literal["climate_var", "data", "geovisor", "ai", "account", "other"] = "other"
    message: str = Field(min_length=1, max_length=2000)
    source: Literal["help", "chat"] = "help"
    lang: Literal["en", "es", "pt"] = "en"


def _una_linea(v: str) -> str:
    return " ".join((v or "").split())


def _ip_hash(request: Request) -> str | None:
    if not config.IP_HASH_SALT:
        return None
    return hmac.new(config.IP_HASH_SALT.encode(), client_ip(request).encode(), hashlib.sha256).hexdigest()[:32]


def _avisar_equipo(fila: dict) -> bool:
    """Correo al equipo. Si falla, el mensaje igual queda guardado."""
    if not (config.RESEND_API_KEY and TEAM_EMAILS):
        log.warning("Consulta sin aviso: falta RESEND_API_KEY o TEAM_EMAILS")
        return False
    hoy = db.fetch_one("SELECT count(*) AS n FROM contact_messages WHERE notified AND created_at > now() - interval '24 hours'")["n"]
    if hoy >= CONTACT_NOTIFY_DAILY:
        log.warning("Consulta sin aviso: tope diario alcanzado (%s)", CONTACT_NOTIFY_DAILY)
        return False
    datos = [("Nombre", fila["name"]), ("Correo", fila["email"]), ("Tema", TEMAS[fila["topic"]]),
             ("Desde", ORIGEN[fila["source"]]), ("Idioma de la página", fila["lang"]),
             ("Fecha (UTC)", fila["created_at"].astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M"))]
    e = lambda s: html.escape(str(s))
    filas = "".join(f'<tr><td style="padding:4px 12px 4px 0;color:#64748b">{e(k)}</td><td style="padding:4px 0">{e(v)}</td></tr>'
                    for k, v in datos)
    mensaje = e(fila["message"]).replace("\n", "<br>")
    cuerpo = (f'<div style="font-family:Arial,sans-serif;font-size:14px;color:#0f172a">'
              f'<p>Nueva consulta al equipo en AI Climate Risk Portfolio Explorer.</p>'
              f'<table style="border-collapse:collapse">{filas}</table>'
              f'<div style="margin:14px 0;padding:12px 14px;border-left:3px solid #2563eb;background:#f1f5f9">{mensaje}</div>'
              f'<p style="color:#64748b;font-size:12px">Consulta n.º {fila["id"]}. Responda este correo para escribirle '
              f'directamente a la persona.</p></div>')
    texto = ("Nueva consulta al equipo en AI Climate Risk Portfolio Explorer.\n\n" +
             "\n".join(f"{k}: {v}" for k, v in datos) + f"\n\n{fila['message']}\n\nConsulta n.º {fila['id']}.")
    try:
        r = httpx.post(config.RESEND_API_URL, timeout=15,
                       headers={"Authorization": f"Bearer {config.RESEND_API_KEY}", "Content-Type": "application/json",
                                "Idempotency-Key": f"contact-{fila['id']}"},
                       json={"from": config.MAIL_FROM, "to": TEAM_EMAILS, "reply_to": fila["email"],
                             "subject": f"Consulta al equipo ({TEMAS[fila['topic']]}): {fila['name']}",
                             "html": cuerpo, "text": texto})
    except httpx.HTTPError as ex:
        log.warning("Resend no respondió (consulta %s): %s", fila["id"], type(ex).__name__)
        return False
    if r.status_code >= 300:
        log.warning("Resend rechazó el aviso de la consulta %s (%s): %s", fila["id"], r.status_code, r.text[:300])
        return False
    return True


@router.post("/contact")
@limiter.limit(RATE_LIMIT_CONTACT)
def crear_consulta(request: Request, body: ContactIn):
    email = body.email.strip()
    if not mailer.valid_email(email):
        raise HTTPException(status_code=422, detail="invalid_email")
    nombre = _una_linea(body.name)
    if not nombre:
        raise HTTPException(status_code=422, detail="invalid_name")
    mensaje = "\n".join(l.rstrip() for l in body.message.strip().splitlines()).strip()
    if not mensaje:
        raise HTTPException(status_code=422, detail="invalid_message")
    # El mismo mensaje de la misma persona en 24 h (doble clic, reenvío): no se repite, pero se responde igual
    if db.fetch_one("""SELECT 1 AS x FROM contact_messages WHERE lower(email)=lower(%s) AND message=%s
                       AND created_at > now() - interval '24 hours'""", (email, mensaje)):
        return {"ok": True}
    fila = db.fetch_one(
        """INSERT INTO contact_messages (name, email, topic, message, source, lang, ip_hash)
           VALUES (%s, %s, %s, %s, %s, %s, %s)
           RETURNING id, created_at, name, email, topic, message, source, lang""",
        (nombre, email, body.topic, mensaje, body.source, body.lang, _ip_hash(request)))
    if _avisar_equipo(fila):
        db.execute("UPDATE contact_messages SET notified = TRUE WHERE id = %s", (fila["id"],))
    log.info("Consulta %s guardada", fila["id"])
    return {"ok": True}
