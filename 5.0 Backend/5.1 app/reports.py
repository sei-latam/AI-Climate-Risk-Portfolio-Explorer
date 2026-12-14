"""Reporte de Climate VaR por correo (pendiente 7).

Solo usuarios con sesión (registrados aprobados y personal de SEI). El reporte se arma en el servidor con una
corrida GUARDADA de la persona y llega SOLO al correo de su cuenta (el verificado por Cloudflare Access):
nadie puede usar la plataforma para mandarle correos a otro. Lleva un resumen en el idioma de la página y,
adjunto, el mismo ZIP de CSV que se descarga en Resultados.
"""
import base64
import html
import logging
import os
import re
from datetime import timezone
from typing import Literal

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from slowapi import Limiter

from . import config, db
from .security import clave_usuario, client_ip, require_user

log = logging.getLogger("ace.reports")
router = APIRouter(prefix="/v1/cvar", tags=["reports"])
limiter = Limiter(key_func=client_ip)

_RUN_ID = re.compile(r"^[a-f0-9]{32}$")
REPORT_DAILY_PER_USER = int(os.getenv("REPORT_DAILY_PER_USER", "5"))
REPORT_DAILY_TOTAL = int(os.getenv("REPORT_DAILY_TOTAL", "60"))   # plan gratis de Resend: 100 correos al día en total

ESC = {
    "h_cpol": ("NGFS current policies", "NGFS políticas actuales", "NGFS políticas atuais"),
    "h_cpol_high_impact": ("NGFS current policies, high impact", "NGFS políticas actuales, alta respuesta", "NGFS políticas atuais, alto impacto"),
    "o_1p5c": ("NGFS net zero 2050", "NGFS cero neto 2050", "NGFS emissões líquidas zero 2050"),
    "o_2c": ("NGFS below 2 °C", "NGFS bajo 2 °C", "NGFS abaixo de 2 °C"),
    "h_ndc": ("NGFS NDCs", "NGFS NDC", "NGFS NDCs"),
    "d_delfrag": ("NGFS delayed transition", "NGFS transición retrasada", "NGFS transição atrasada"),
    "d_strain": ("NGFS fragmented world", "NGFS mundo fragmentado", "NGFS mundo fragmentado"),
    "o_lowdem": ("NGFS low demand", "NGFS baja demanda", "NGFS baixa demanda"),
    "cat_current": ("CAT current policies", "CAT políticas actuales", "CAT políticas atuais"),
}
AMENAZA = {"Inundación": ("Flood", "Inundación", "Inundação"),
           "Calor (productividad laboral)": ("Heat (labour productivity)", "Calor (productividad laboral)", "Calor (produtividade do trabalho)"),
           "Sequía y agua": ("Drought and water", "Sequía y agua", "Seca e água")}
IDX = {"en": 0, "es": 1, "pt": 2}

T = {
    "en": {
        "subject": "Your Climate VaR report · {n}", "title": "Climate VaR report", "sin_nombre": "Calculation of {f}",
        "hola": "This is the summary of your saved calculation. The attached ZIP has all the results in CSV, with the assumptions sheet to reproduce every figure.",
        "datos": "Calculation", "activos": "Assets", "valor": "Total replacement value", "fecha": "Calculated on (UTC)", "moneda": "Currency",
        "t_cvar": "Climate VaR by scenario", "esc": "Scenario", "horiz": "Horizon", "desc": "Discount rate", "cvar": "Climate VaR", "cola": "Climate VaR, bad years",
        "t_anual": "Annual loss by climate", "clima": "Climate", "eal": "Expected annual loss", "var": "Bad year ({a})", "colaa": "Average of the bad years",
        "t_activos": "Most exposed assets · {c}", "activo": "Asset", "pct": "% of its value",
        "t_amenaza": "Expected annual loss by hazard · {c}", "amenaza": "Hazard",
        "avisos": "Notes", "abrir": "Open the explorer",
        "nota": "Screening results with illustrative parameters: they describe climate risk exposure, not a forecast of losses. Climate data: Climate Analytics CIE v2 and GIRI flood maps, processed by SEI Latin America.",
        "por_que": "You received this email because you asked for it from your account in the AI Climate Risk Portfolio Explorer.",
    },
    "es": {
        "subject": "Su reporte de Climate VaR · {n}", "title": "Reporte de Climate VaR", "sin_nombre": "Cálculo del {f}",
        "hola": "Este es el resumen de su cálculo guardado. El ZIP adjunto tiene todos los resultados en CSV, con la hoja de supuestos para reproducir cada cifra.",
        "datos": "Cálculo", "activos": "Activos", "valor": "Valor de reposición total", "fecha": "Calculado el (UTC)", "moneda": "Moneda",
        "t_cvar": "Climate VaR por escenario", "esc": "Escenario", "horiz": "Horizonte", "desc": "Tasa de descuento", "cvar": "Climate VaR", "cola": "Climate VaR, años malos",
        "t_anual": "Pérdida anual por clima", "clima": "Clima", "eal": "Pérdida anual esperada", "var": "Año malo ({a})", "colaa": "Promedio de los años malos",
        "t_activos": "Activos más expuestos · {c}", "activo": "Activo", "pct": "% de su valor",
        "t_amenaza": "Pérdida anual esperada por amenaza · {c}", "amenaza": "Amenaza",
        "avisos": "Avisos", "abrir": "Abrir el visor",
        "nota": "Resultados de tamizaje con parámetros ilustrativos: describen la exposición al riesgo climático, no un pronóstico de pérdidas. Datos climáticos: Climate Analytics CIE v2 y mapas de inundación GIRI, procesados por SEI América Latina.",
        "por_que": "Recibió este correo porque lo pidió desde su cuenta en AI Climate Risk Portfolio Explorer.",
    },
    "pt": {
        "subject": "Seu relatório de Climate VaR · {n}", "title": "Relatório de Climate VaR", "sin_nombre": "Cálculo de {f}",
        "hola": "Este é o resumo do seu cálculo salvo. O ZIP anexo tem todos os resultados em CSV, com a planilha de premissas para reproduzir cada número.",
        "datos": "Cálculo", "activos": "Ativos", "valor": "Valor de reposição total", "fecha": "Calculado em (UTC)", "moneda": "Moeda",
        "t_cvar": "Climate VaR por cenário", "esc": "Cenário", "horiz": "Horizonte", "desc": "Taxa de desconto", "cvar": "Climate VaR", "cola": "Climate VaR, anos ruins",
        "t_anual": "Perda anual por clima", "clima": "Clima", "eal": "Perda anual esperada", "var": "Ano ruim ({a})", "colaa": "Média dos anos ruins",
        "t_activos": "Ativos mais expostos · {c}", "activo": "Ativo", "pct": "% do seu valor",
        "t_amenaza": "Perda anual esperada por ameaça · {c}", "amenaza": "Ameaça",
        "avisos": "Avisos", "abrir": "Abrir o visualizador",
        "nota": "Resultados de triagem com parâmetros ilustrativos: descrevem a exposição ao risco climático, não uma previsão de perdas. Dados climáticos: Climate Analytics CIE v2 e mapas de inundação GIRI, processados pelo SEI América Latina.",
        "por_que": "Você recebeu este e-mail porque o solicitou a partir da sua conta no AI Climate Risk Portfolio Explorer.",
    },
}


class ReportIn(BaseModel):
    lang: Literal["en", "es", "pt"] = "en"
    currency: str = Field(default="", max_length=24)


def _filas(tabla) -> list[dict]:
    if not isinstance(tabla, dict) or "columns" not in tabla:
        return []
    return [dict(zip(tabla["columns"], f)) for f in tabla.get("data", [])]


def _num(v, lang, dec=0) -> str:
    if v is None:
        return "—"
    s = f"{float(v):,.{dec}f}"
    if lang in ("es", "pt"):
        s = s.replace(",", "§").replace(".", ",").replace("§", ".")
    return s


def _pct(v, lang) -> str:
    return "—" if v is None else _num(v, lang, 2) + " %"


def _clima(e: dict, lang: str) -> str:
    """Nombre de un estado climático, igual que en la pestaña Resultados (rsEstado)."""
    L = T[lang]
    if e.get("tipo") == "wl" and e.get("wl") is not None:
        return f"+{float(e['wl']):.1f} °C"   # igual que en Resultados
    esc = ESC.get(e.get("escenario") or "")
    nombre = esc[IDX[lang]] if esc else (e.get("escenario") or e.get("estado") or "")
    return f"{nombre} {e.get('anio') or ''}".strip()


def construir(run: dict, lang: str, moneda: str, site_url: str) -> tuple[str, str, str]:
    """Asunto, HTML y texto del reporte. Todo valor que viene de la corrida se escapa."""
    L = T[lang]
    r = run.get("results") or {}
    e = lambda s: html.escape(str(s if s is not None else ""))
    fecha = (run.get("finished_at") or run["created_at"]).astimezone(timezone.utc)
    nombre = run.get("name") or L["sin_nombre"].format(f=fecha.strftime("%Y-%m-%d %H:%M"))
    mon = f" ({moneda})" if moneda else ""
    estados = {f["estado"]: f for f in _filas(r.get("estados"))}
    nom_estado = lambda k: _clima(estados.get(k, {"estado": k}), lang)
    porta = _filas(r.get("portafolio"))
    valor_total = porta[0]["valor_total"] if porta else None
    alpha = r.get("alpha") or 0.95

    th = 'style="text-align:left;padding:6px 10px;border-bottom:1px solid #cbd5e1;color:#475569;font-weight:600;font-size:12px"'
    thr = th.replace("text-align:left", "text-align:right")
    td = 'style="padding:6px 10px;border-bottom:1px solid #e2e8f0;font-size:13px"'
    tdr = td.replace("padding", "text-align:right;white-space:nowrap;padding")

    def tabla(cab, filas, derecha_desde=1):
        h = "".join(f"<th {thr if i >= derecha_desde else th}>{e(c)}</th>" for i, c in enumerate(cab))
        b = "".join("<tr>" + "".join(f"<td {tdr if i >= derecha_desde else td}>{e(c)}</td>" for i, c in enumerate(f)) + "</tr>"
                    for f in filas)
        return f'<table style="border-collapse:collapse;width:100%;margin:6px 0 18px">{f"<tr>{h}</tr>"}{b}</table>'

    secciones, texto = [], []

    # 1. Datos del cálculo
    datos = [(L["datos"], nombre), (L["activos"], run.get("n_assets") or "—"),
             (L["valor"] + mon, _num(valor_total, lang)), (L["fecha"], fecha.strftime("%Y-%m-%d %H:%M"))]
    secciones.append('<table style="border-collapse:collapse;margin:0 0 18px">' + "".join(
        f'<tr><td style="padding:3px 14px 3px 0;font-size:12px;color:#64748b">{e(k)}</td>'
        f'<td style="padding:3px 0;font-size:13px;font-weight:600">{e(v)}</td></tr>' for k, v in datos) + "</table>")
    texto += [f"{k}: {v}" for k, v in datos] + [""]

    # 2. Climate VaR por escenario
    cv = _filas((r.get("climate_var") or {}).get("portafolio"))
    if cv:
        cab = [L["esc"], L["horiz"], L["desc"], L["cvar"] + mon, "%", L["cola"] + mon, "%"]
        filas = [[(ESC.get(f["escenario"]) or (f["escenario"],) * 3)[IDX[lang]], f"{f['anio_base']}–{f['anio_horizonte']}",
                  _pct(100 * f["tasa_descuento"], lang), _num(f["ClimateVaR"], lang), _pct(f["ClimateVaR_pct"], lang),
                  _num(f["ClimateVaR_cola"], lang), _pct(f["ClimateVaR_cola_pct"], lang)] for f in cv]
        secciones.append(f'<h3 style="font-size:14px;margin:8px 0 2px">{e(L["t_cvar"])}</h3>' + tabla(cab, filas))
        texto += [L["t_cvar"]] + [" · ".join(map(str, f)) for f in filas] + [""]

    # 3. Pérdida anual por clima
    if porta:
        a = _num(100 * alpha, lang, 0) + " %"
        cab = [L["clima"], L["eal"] + mon, "%", L["var"].format(a=a) + mon, L["colaa"] + mon]
        filas = [[nom_estado(f["estado"]), _num(f["EAL"], lang), _pct(f["EAL_pct"], lang), _num(f["VaR_anual"], lang),
                  _num(f["Cola_anual"], lang)] for f in porta]
        secciones.append(f'<h3 style="font-size:14px;margin:8px 0 2px">{e(L["t_anual"])}</h3>' + tabla(cab, filas))
        texto += [L["t_anual"]] + [" · ".join(map(str, f)) for f in filas] + [""]

        # El clima con mayor pérdida esperada: ahí se muestran activos y amenazas
        peor = max(porta, key=lambda f: f.get("EAL") or 0)["estado"]
        c = nom_estado(peor)
        act = sorted([f for f in _filas(r.get("por_activo")) if f["estado"] == peor], key=lambda f: -(f.get("EAL") or 0))[:5]
        if act:
            cab = [L["activo"], L["eal"] + mon, L["pct"]]
            filas = [[f["activo"], _num(f["EAL"], lang), _pct(f["EAL_pct_valor"], lang)] for f in act]
            secciones.append(f'<h3 style="font-size:14px;margin:8px 0 2px">{e(L["t_activos"].format(c=c))}</h3>' + tabla(cab, filas))
            texto += [L["t_activos"].format(c=c)] + [" · ".join(map(str, f)) for f in filas] + [""]
        amen = [f for f in _filas(r.get("por_amenaza")) if f["estado"] == peor and f.get("incluido_en_total", True)]
        if amen:
            cab = [L["amenaza"], L["eal"] + mon]
            filas = [[(AMENAZA.get(f["amenaza"]) or (f["amenaza"],) * 3)[IDX[lang]], _num(f["EAL"], lang)] for f in amen]
            secciones.append(f'<h3 style="font-size:14px;margin:8px 0 2px">{e(L["t_amenaza"].format(c=c))}</h3>' + tabla(cab, filas))
            texto += [L["t_amenaza"].format(c=c)] + [" · ".join(map(str, f)) for f in filas] + [""]

    # Los avisos del motor solo existen en español: no se mezclan idiomas en el correo (en EN y PT quedan en el ZIP)
    avisos = [str(a) for a in (r.get("avisos_historial") or []) if a][:5] if lang == "es" else []
    if avisos:
        secciones.append(f'<h3 style="font-size:14px;margin:8px 0 2px">{e(L["avisos"])}</h3><ul style="margin:4px 0 16px;padding-left:18px;font-size:12px;color:#475569">'
                         + "".join(f"<li>{e(a)}</li>" for a in avisos) + "</ul>")
        texto += [L["avisos"]] + [f"- {a}" for a in avisos] + [""]

    cuerpo = (f'<div style="font-family:Arial,sans-serif;color:#0f172a;max-width:720px">'
              f'<h2 style="font-size:18px;margin:0 0 4px">{e(L["title"])}</h2>'
              f'<p style="font-size:13px;color:#475569;margin:0 0 16px">{e(L["hola"])}</p>'
              + "".join(secciones) +
              f'<p style="margin:18px 0"><a href="{e(site_url)}" style="background:#2563eb;color:#fff;text-decoration:none;padding:9px 16px;border-radius:8px;font-size:13px;font-weight:bold">{e(L["abrir"])}</a></p>'
              f'<p style="font-size:11px;color:#64748b">{e(L["nota"])}</p>'
              f'<p style="font-size:11px;color:#94a3b8">{e(L["por_que"])}</p></div>')
    asunto = L["subject"].format(n=nombre)[:180]
    texto = "\n".join([L["title"], "", L["hola"], ""] + texto + [site_url, "", L["nota"], L["por_que"]])
    return asunto, cuerpo, texto


def _registrar(email, run_id, lang, status, reason=None, message_id=None):
    try:
        db.execute("""INSERT INTO cvar_report_emails (owner_email, run_id, lang, status, reason, message_id)
                      VALUES (%s, %s, %s, %s, %s, %s)""", (email, run_id, lang, status, reason, message_id))
    except Exception:  # noqa: BLE001  el registro nunca tumba la respuesta
        log.exception("No se pudo registrar el envío del reporte %s", run_id)


@router.post("/me/runs/{run_id}/email")
@limiter.limit("5/minute", key_func=clave_usuario)
def enviar_reporte(request: Request, run_id: str, body: ReportIn, email: str = Depends(require_user)):
    if not _RUN_ID.match(run_id):
        raise HTTPException(status_code=404, detail="Not found")
    run = db.fetch_one("""SELECT run_id, name, created_at, finished_at, n_assets, results, csv_zip FROM cvar_runs
                          WHERE run_id=%s AND owner_email=%s AND status='done'""", (run_id, email))
    if not run or not run.get("results"):
        raise HTTPException(status_code=404, detail="Not found")   # tampoco revela si existe para otro usuario
    if not config.RESEND_API_KEY:
        return JSONResponse(status_code=503, content={"ok": False, "reason": "not_configured"})
    usados = db.fetch_one("""SELECT count(*) AS n FROM cvar_report_emails WHERE owner_email=%s AND status='sent'
                             AND created_at > now() - interval '24 hours'""", (email,))["n"]
    if usados >= REPORT_DAILY_PER_USER:
        return JSONResponse(status_code=429, content={"ok": False, "reason": "daily_limit", "limit": REPORT_DAILY_PER_USER})
    total = db.fetch_one("""SELECT count(*) AS n FROM cvar_report_emails WHERE status='sent'
                            AND created_at > now() - interval '24 hours'""")["n"]
    if total >= REPORT_DAILY_TOTAL:
        return JSONResponse(status_code=429, content={"ok": False, "reason": "global_limit"})

    moneda = " ".join(body.currency.split())[:24]
    asunto, cuerpo, texto = construir(run, body.lang, moneda, config.SITE_URL)
    adjuntos = []
    if run.get("csv_zip") is not None:
        adjuntos.append({"filename": f"climate_var_{run_id[:8]}.zip",
                         "content": base64.b64encode(bytes(run["csv_zip"])).decode()})
    try:
        r = httpx.post(config.RESEND_API_URL, timeout=30,
                       headers={"Authorization": f"Bearer {config.RESEND_API_KEY}", "Content-Type": "application/json"},
                       json={"from": config.MAIL_FROM, "to": [email], "subject": asunto, "html": cuerpo, "text": texto,
                             "attachments": adjuntos,
                             **({"reply_to": config.MAIL_REPLY_TO} if config.MAIL_REPLY_TO else {})})
    except httpx.HTTPError as ex:
        log.warning("Resend no respondió (reporte %s): %s", run_id, type(ex).__name__)
        _registrar(email, run_id, body.lang, "failed", "provider_unreachable")
        return JSONResponse(status_code=503, content={"ok": False, "reason": "provider_unreachable"})
    if r.status_code >= 300:
        log.warning("Resend rechazó el reporte %s (%s): %s", run_id, r.status_code, r.text[:300])
        _registrar(email, run_id, body.lang, "failed", f"provider_{r.status_code}")
        return JSONResponse(status_code=503, content={"ok": False, "reason": "provider_error"})
    _registrar(email, run_id, body.lang, "sent", message_id=(r.json() or {}).get("id", ""))
    return {"ok": True, "to": email, "remaining": REPORT_DAILY_PER_USER - usados - 1}
