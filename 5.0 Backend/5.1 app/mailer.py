"""Envío del reporte por correo con Resend (API HTTPS; no usa SMTP ni el puerto 25)."""
import hashlib
import html
import logging
import re

import httpx

from . import config, db

log = logging.getLogger("ace.mailer")

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$")

T = {
    "en": {"subject": "Your climate risk report · AI Climate Risk Portfolio Explorer", "title": "Climate risk summary report",
           "question": "Question", "answer": "Answer", "data": "Data used", "variable": "Variable", "scenario": "Scenario",
           "horizons": "Horizons", "ranking": "Ranking of locations", "asset": "Asset", "source": "Source",
           "open": "Open the explorer", "id": "Report ID",
           "note": "This report was produced by the AI agent workflow: an open-source LLM wrote the text from verified CIE v2 values, and SEI specialists may review it. Values are changes relative to the CIE reference period at ~55 km resolution and describe climate hazard, not financial losses.",
           "why": "You received this email because this address was entered in the AI Climate Risk Portfolio Explorer to receive a report. Only a masked version of your address is kept."},
    "es": {"subject": "Su reporte de riesgo climático · AI Climate Risk Portfolio Explorer", "title": "Reporte resumen de riesgo climático",
           "question": "Pregunta", "answer": "Respuesta", "data": "Datos utilizados", "variable": "Variable", "scenario": "Escenario",
           "horizons": "Horizontes", "ranking": "Ranking de ubicaciones", "asset": "Activo", "source": "Fuente",
           "open": "Abrir el visor", "id": "ID del reporte",
           "note": "Este reporte fue generado por el flujo de agentes de IA: un LLM de código abierto redactó el texto a partir de valores verificados de CIE v2, y especialistas de SEI pueden revisarlo. Los valores son cambios frente al periodo de referencia de CIE a ~55 km de resolución y describen la amenaza climática, no pérdidas financieras.",
           "why": "Recibió este correo porque esta dirección se ingresó en AI Climate Risk Portfolio Explorer para recibir un reporte. Solo se guarda una versión enmascarada de su dirección."},
    "pt": {"subject": "Seu relatório de risco climático · AI Climate Risk Portfolio Explorer", "title": "Relatório resumo de risco climático",
           "question": "Pergunta", "answer": "Resposta", "data": "Dados utilizados", "variable": "Variável", "scenario": "Cenário",
           "horizons": "Horizontes", "ranking": "Ranking de localidades", "asset": "Ativo", "source": "Fonte",
           "open": "Abrir o visualizador", "id": "ID do relatório",
           "note": "Este relatório foi gerado pelo fluxo de agentes de IA: um LLM de código aberto redigiu o texto a partir de valores verificados do CIE v2, e especialistas do SEI podem revisá-lo. Os valores são mudanças em relação ao período de referência do CIE a ~55 km de resolução e descrevem a ameaça climática, não perdas financeiras.",
           "why": "Você recebeu este e-mail porque este endereço foi informado no AI Climate Risk Portfolio Explorer para receber um relatório. Apenas uma versão mascarada do seu endereço é guardada."},
}


class MailError(RuntimeError):
    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


def valid_email(addr: str) -> bool:
    return bool(addr) and len(addr) <= 254 and bool(EMAIL_RE.match(addr))


def _num(v, lang, signed=False):
    if v is None:
        return "—"
    a = abs(v)
    s = f"{v:.{1 if a >= 10 else 2 if a >= 1 else 3}f}"
    if signed and v > 0:
        s = "+" + s
    return s.replace(".", ",") if lang in ("es", "pt") else s


def build_report(run: dict) -> tuple[str, str, str]:
    lang = run["lang"] if run["lang"] in T else "en"
    L = T[lang]
    e = lambda s: html.escape(str(s or ""))
    payload = run.get("payload") or {}
    facts = (run.get("facts") or {}).get("facts") or {}
    ya, yb = (run.get("horizons") or ["A", "B"])[:2]
    warming = payload.get("warming")
    scen = e(run.get("scenario")) + (f" (+{warming[0]} °C / +{warming[1]} °C)" if warming and len(warming) == 2 else "")
    unit = payload.get("unit", "")
    var = e(payload.get("variable_name") or run.get("variable")) + (f" ({e(unit)})" if unit else "")
    rows = "".join(
        f"<tr><td style='padding:5px 6px;border-bottom:1px solid #eef2f7'>{i}</td>"
        f"<td style='padding:5px 6px;border-bottom:1px solid #eef2f7'><b>{e(r['name'])}</b></td>"
        f"<td style='padding:5px 6px;border-bottom:1px solid #eef2f7;text-align:right;font-family:monospace'>{_num(r.get('a'), lang)}</td>"
        f"<td style='padding:5px 6px;border-bottom:1px solid #eef2f7;text-align:right;font-family:monospace'>{_num(r.get('b'), lang)}</td>"
        f"<td style='padding:5px 6px;border-bottom:1px solid #eef2f7;text-align:right;font-family:monospace'>{_num(r.get('delta'), lang, True)}</td></tr>"
        for i, r in enumerate((facts.get("ranking") or [])[:15], 1))
    th = "style='text-align:left;font-size:11px;color:#475569;border-bottom:2px solid #cbd5e1;padding:5px 6px'"
    body = f"""<!doctype html><html lang="{lang}"><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;background:#ffffff;border-radius:10px;padding:22px">
<tr><td style="font-size:11px;color:#0f766e;font-weight:bold;letter-spacing:.08em;text-transform:uppercase">SEI · AI Climate Risk Portfolio Explorer</td></tr>
<tr><td style="font-size:20px;font-weight:bold;padding:4px 0 12px;border-bottom:3px solid #0f766e">{L['title']}</td></tr>
<tr><td style="padding-top:14px;font-size:13px;color:#0f766e;font-weight:bold">{L['question']}</td></tr>
<tr><td style="background:#f1f5f9;border-left:4px solid #2563eb;padding:8px 10px;font-size:13px">{e(run['question'])}</td></tr>
<tr><td style="padding-top:14px;font-size:13px;color:#0f766e;font-weight:bold">{L['answer']}</td></tr>
<tr><td style="font-size:13px;line-height:1.55">{e(run.get('answer'))}</td></tr>
<tr><td style="padding-top:14px;font-size:13px;color:#0f766e;font-weight:bold">{L['data']}</td></tr>
<tr><td style="font-size:12px;line-height:1.7">{L['variable']}: <b>{var}</b><br>{L['scenario']}: {scen}<br>{L['horizons']}: {e(ya)} · {e(yb)}<br>{L['source']}: Climate Analytics — Climate Impact Explorer (CIE v2)</td></tr>
{f'''<tr><td style="padding-top:14px;font-size:13px;color:#0f766e;font-weight:bold">{L['ranking']}</td></tr>
<tr><td><table width="100%" cellpadding="0" cellspacing="0" style="font-size:12px;border-collapse:collapse"><tr><th {th}>#</th><th {th}>{L['asset']}</th><th {th}>{e(ya)}</th><th {th}>{e(yb)}</th><th {th}>Δ</th></tr>{rows}</table></td></tr>''' if rows else ''}
<tr><td style="padding-top:18px"><a href="{config.SITE_URL}" style="background:#1d4ed8;color:#ffffff;text-decoration:none;padding:9px 14px;border-radius:6px;font-size:13px;font-weight:bold">{L['open']}</a></td></tr>
<tr><td style="padding-top:18px;font-size:11px;color:#475569;line-height:1.5;border-top:1px solid #e2e8f0">{L['note']}<br>{L['id']}: {e(run['run_id'])}</td></tr>
<tr><td style="padding-top:10px;font-size:10px;color:#94a3b8">{L['why']}</td></tr>
</table></td></tr></table></body></html>"""
    text = (f"{L['title']}\n\n{L['question']}: {run['question']}\n\n{L['answer']}: {run.get('answer') or ''}\n\n"
            f"{L['variable']}: {payload.get('variable_name') or run.get('variable')}\n{L['scenario']}: {run.get('scenario')}\n"
            f"{L['horizons']}: {ya} · {yb}\n\n{L['note']}\n{L['id']}: {run['run_id']}\n{config.SITE_URL}")
    return L["subject"], body, text


def check_limits(run_id: str):
    """Topes contra abuso: 2 correos por consulta y un máximo diario global (plan gratis de Resend: 100/día)."""
    per_run = db.fetch_one("SELECT count(*) AS n FROM agent_audit_log WHERE run_id=%s AND agent='4_email' AND status='sent'",
                           (run_id,))["n"]
    if per_run >= config.MAIL_MAX_PER_RUN:
        raise MailError("run_limit")
    today = db.fetch_one("SELECT count(*) AS n FROM agent_audit_log WHERE agent='4_email' AND status='sent' "
                         "AND created_at > now() - interval '24 hours'")["n"]
    if today >= config.MAIL_DAILY_CAP:
        raise MailError("daily_limit")


def send_report(run: dict, to: str) -> str:
    if not config.RESEND_API_KEY:
        raise MailError("not_configured")
    check_limits(run["run_id"])
    subject, body, text = build_report(run)
    try:
        r = httpx.post(config.RESEND_API_URL, timeout=15,
                       headers={"Authorization": f"Bearer {config.RESEND_API_KEY}", "Content-Type": "application/json",
                                "Idempotency-Key": f"{run['run_id']}-{hashlib.sha256(to.lower().encode()).hexdigest()[:16]}"},
                       json={"from": config.MAIL_FROM, "to": [to], "subject": subject, "html": body, "text": text,
                             **({"reply_to": config.MAIL_REPLY_TO} if config.MAIL_REPLY_TO else {})})
    except httpx.HTTPError as e:
        log.warning("Resend no respondió: %s", type(e).__name__)
        raise MailError("provider_unreachable")
    if r.status_code >= 300:
        log.warning("Resend rechazó el envío (%s): %s", r.status_code, r.text[:300])
        raise MailError(f"provider_{r.status_code}")
    return (r.json() or {}).get("id", "")
