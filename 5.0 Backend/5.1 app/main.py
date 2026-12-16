"""AI Climate Risk Portfolio Explorer · API de los agentes (FastAPI)."""
import logging
import re
from contextlib import asynccontextmanager
from typing import Literal, Optional

from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded

from . import access, agents, chat, config, contact, db, governance, llm, mailer, reports
from .cvar.api import router as cvar_router
from .security import client_ip, require_admin

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("ace.api")


@asynccontextmanager
async def lifespan(app: FastAPI):
    db.open_pool()
    log.info("ACE API %s iniciada (modelo %s, respaldo %s)", config.APP_VERSION, config.LLM_MODEL,
             config.LLM_FALLBACK_MODEL)
    yield
    db.close_pool()


app = FastAPI(title="ACE API", version=config.APP_VERSION, docs_url=None, redoc_url=None, openapi_url=None,
              lifespan=lifespan)
limiter = Limiter(key_func=client_ip)
RATE_LIMIT_EMAIL = "3/minute;10/hour"
app.state.limiter = limiter
app.add_middleware(CORSMiddleware, allow_origins=config.ALLOWED_ORIGINS, allow_methods=["GET", "POST"],
                   allow_headers=["Content-Type"], allow_credentials=False, max_age=3600)


app.include_router(cvar_router)   # Climate VaR (/v1/cvar/...)
app.include_router(access.router)   # Solicitudes de registro (/v1/access-requests)
app.include_router(contact.router)  # Consultas al equipo (/v1/contact)
app.include_router(reports.router)  # Reporte de Climate VaR por correo (/v1/cvar/me/runs/{id}/email)
app.include_router(governance.router)  # Gobernanza de la IA en el servidor (/v1/admin/chat/...), solo SEI


@app.exception_handler(RateLimitExceeded)
async def rate_limited(request: Request, exc: RateLimitExceeded):
    return JSONResponse(status_code=429, content={"detail": "Too many requests. Please wait a minute."})


@app.exception_handler(Exception)
async def unexpected(request: Request, exc: Exception):
    log.exception("Error no controlado en %s", request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal error"})


# ---------------------------------------------------------------------------
# Salud: comprueba de verdad la base de datos y el modelo
# ---------------------------------------------------------------------------
@app.get("/health")
def health(deep: bool = False):
    out = {"version": config.APP_VERSION, "db": db.is_up(), "ollama": False, "models": {}}
    try:
        names = llm.models_available()
        out["ollama"] = True
        out["models"] = {m: (m in names) for m in (config.LLM_MODEL, config.LLM_FALLBACK_MODEL, config.EMBED_MODEL)}
        if deep and out["models"].get(config.LLM_MODEL):
            out["llm_ms"] = llm.quick_generate_ms(config.LLM_MODEL)
    except Exception as e:
        out["ollama_error"] = type(e).__name__
    ok = out["db"] and out["ollama"] and all(out["models"].values())
    out["status"] = "ok" if ok else "degraded"
    return JSONResponse(status_code=200 if ok else 503, content=out)


# ---------------------------------------------------------------------------
# Rutas públicas (las usa el panel de agentes del visor)
# ---------------------------------------------------------------------------
@app.post("/v1/agents/run")
@limiter.limit(config.RATE_LIMIT_RUN)
def run_agents(request: Request, body: agents.RunIn):
    return agents.run_pipeline(body)


# ---------------------------------------------------------------------------
# Conversación de AI & Reports (mismas funciones para todos; sin sesión no se guarda nada para el usuario)
# ---------------------------------------------------------------------------
@app.post("/v1/chat")
@limiter.limit(config.RATE_LIMIT_CHAT)
def chat_message(request: Request, body: chat.ChatIn):
    return chat.run_chat(body)


@app.post("/v1/chat/{msg_id}/action")
@limiter.limit(config.RATE_LIMIT_SMALL)
def chat_action_status(request: Request, msg_id: str, body: chat.ActionStatusIn):
    if not chat.save_action_status(msg_id, body):
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}


@app.post("/v1/chat/{msg_id}/feedback")
@limiter.limit(config.RATE_LIMIT_SMALL)
def chat_feedback(request: Request, msg_id: str, body: chat.FeedbackIn):
    if not chat.save_feedback(msg_id, body):
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}


class DeliveryIn(BaseModel):
    channel: Literal["email", "download"]
    to: Optional[str] = Field(default=None, max_length=120)


def _mask(to: str | None) -> str | None:
    if not to:
        return None
    m = re.match(r"^([^@\s]+)@([^@\s]+)$", to.strip())
    return f"{m.group(1)[0]}***@{m.group(2)}" if m else "***"


def _require_run(run_id: str):
    if not re.fullmatch(r"[A-Za-z0-9_-]{4,50}", run_id) or not db.fetch_one(
            "SELECT 1 AS x FROM runs WHERE run_id = %s", (run_id,)):
        raise HTTPException(status_code=404, detail="Not found")


@app.post("/v1/runs/{run_id}/delivery")
@limiter.limit(RATE_LIMIT_EMAIL)
def delivery(request: Request, run_id: str, body: DeliveryIn):
    _require_run(run_id)
    if body.channel == "download":
        db.execute("UPDATE runs SET delivery_channel='download' WHERE run_id=%s", (run_id,))
        db.log_audit(run_id, "4_delivery", "ok", {"channel": "download"})
        return {"ok": True, "sent": False}
    to = (body.to or "").strip()
    if not mailer.valid_email(to):
        raise HTTPException(status_code=422, detail="invalid_email")
    masked = _mask(to)
    run = db.fetch_one("SELECT run_id, lang, question, answer, variable, scenario, horizons, payload, facts "
                       "FROM runs WHERE run_id=%s", (run_id,))
    if not run.get("answer"):
        raise HTTPException(status_code=409, detail="no_answer")
    try:
        msg_id = mailer.send_report(run, to)
    except mailer.MailError as e:
        db.log_audit(run_id, "4_email", "failed", {"to": masked, "reason": e.code})
        code = 429 if e.code in ("run_limit", "daily_limit") else 503
        return JSONResponse(status_code=code, content={"ok": False, "sent": False, "reason": e.code})
    db.execute("UPDATE runs SET delivery_channel='email', delivery_to=%s WHERE run_id=%s", (masked, run_id))
    db.log_audit(run_id, "4_email", "sent", {"to": masked, "provider": "resend", "message_id": msg_id})
    return {"ok": True, "sent": True}


class FeedbackIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    useful: Optional[bool] = None
    comment: str = Field(default="", max_length=500)


@app.post("/v1/runs/{run_id}/feedback")
@limiter.limit(config.RATE_LIMIT_SMALL)
def feedback(request: Request, run_id: str, body: FeedbackIn):
    _require_run(run_id)
    comment = agents.scrub_pii(body.comment.strip())
    db.execute("INSERT INTO feedback (run_id, rating, useful, comment) VALUES (%s, %s, %s, %s)",
               (run_id, body.rating, body.useful, comment or None))
    new_flags = (["low_rating"] if body.rating <= 2 else []) + (["not_useful"] if body.useful is False else [])
    if new_flags:
        db.execute("""UPDATE runs SET flags = (SELECT ARRAY(SELECT DISTINCT unnest(flags || %s::text[]))),
                      status = CASE WHEN status = 'ok' THEN 'flagged' ELSE status END WHERE run_id = %s""",
                   (new_flags, run_id))
    db.log_audit(run_id, "4_feedback", "ok", {"rating": body.rating, "useful": body.useful, "flags": new_flags})
    return {"ok": True}


# ---------------------------------------------------------------------------
# Administración y human-in-the-loop (solo @sei.org vía Cloudflare Access)
# ---------------------------------------------------------------------------
REVIEW_CATEGORIES = {"c_data", "c_interp", "c_caveat", "c_scope", "c_lang"}


@app.get("/v1/admin/me")
def admin_me(email: str = Depends(require_admin)):
    return {"email": email}


@app.get("/v1/admin/stats")
def admin_stats(email: str = Depends(require_admin)):
    r = db.fetch_one("""
        SELECT count(*) AS total,
               count(*) FILTER (WHERE review_status = 'pending') AS pending,
               count(*) FILTER (WHERE review_status = 'pending' AND (status IN ('flagged','fallback') OR flags <> '{}')) AS flagged,
               count(*) FILTER (WHERE review_status = 'approved') AS approved,
               count(*) FILTER (WHERE review_status = 'corrected') AS corrected,
               count(*) FILTER (WHERE review_status = 'rejected') AS rejected,
               round(avg(latency_ms)) AS avg_latency_ms
        FROM runs""")
    f = db.fetch_one("""SELECT count(*) AS responses, round(avg(rating)::numeric, 2) AS avg_rating,
                               count(*) FILTER (WHERE useful) AS useful_yes,
                               count(*) FILTER (WHERE rating <= 2) AS low
                        FROM feedback""")
    dist = db.fetch_all("SELECT rating, count(*) AS n FROM feedback GROUP BY rating ORDER BY rating")
    cats = db.fetch_all("SELECT unnest(categories) AS category, count(*) AS n FROM reviews GROUP BY 1")
    return {"runs": r, "feedback": f, "rating_distribution": dist, "categories": cats}


@app.get("/v1/admin/runs")
def admin_runs(email: str = Depends(require_admin),
               filter: Literal["all", "pending", "flagged", "reviewed"] = "all",
               limit: int = Query(default=50, ge=1, le=200)):
    where = {
        "all": "TRUE",
        "pending": "r.review_status = 'pending'",
        "flagged": "(r.status IN ('flagged','fallback') OR r.flags <> '{}')",
        "reviewed": "r.review_status <> 'pending'",
    }[filter]
    return db.fetch_all(f"""
        SELECT r.run_id, r.created_at, r.lang, r.question, r.variable, r.scenario, r.status, r.flags,
               r.review_status, r.model, r.latency_ms, f.rating, f.useful
        FROM runs r
        LEFT JOIN LATERAL (SELECT rating, useful FROM feedback WHERE run_id = r.run_id
                           ORDER BY created_at DESC LIMIT 1) f ON TRUE
        WHERE {where}
        ORDER BY (r.review_status = 'pending') DESC,
                 (r.status IN ('flagged','fallback') OR r.flags <> '{{}}') DESC, r.created_at DESC
        LIMIT %s""", (limit,))


@app.get("/v1/admin/runs/{run_id}")
def admin_run(run_id: str, email: str = Depends(require_admin)):
    run = db.fetch_one("SELECT * FROM runs WHERE run_id = %s", (run_id,))
    if not run:
        raise HTTPException(status_code=404, detail="Not found")
    return {
        "run": run,
        "audit": db.fetch_all("SELECT agent, model, prompt_version, status, duration_ms, output, created_at "
                              "FROM agent_audit_log WHERE run_id = %s ORDER BY id", (run_id,)),
        "feedback": db.fetch_all("SELECT rating, useful, comment, created_at FROM feedback WHERE run_id = %s "
                                 "ORDER BY created_at", (run_id,)),
        "reviews": db.fetch_all("SELECT reviewer, decision, categories, note, corrected_answer, created_at "
                                "FROM reviews WHERE run_id = %s ORDER BY created_at", (run_id,)),
    }


class ReviewIn(BaseModel):
    decision: Literal["approved", "corrected", "rejected"]
    categories: list[str] = Field(default_factory=list, max_length=5)
    note: str = Field(default="", max_length=1000)
    corrected_answer: str = Field(default="", max_length=3000)


@app.post("/v1/admin/runs/{run_id}/review")
def admin_review(run_id: str, body: ReviewIn, email: str = Depends(require_admin)):
    if not db.fetch_one("SELECT 1 AS x FROM runs WHERE run_id = %s", (run_id,)):
        raise HTTPException(status_code=404, detail="Not found")
    cats = [c for c in body.categories if c in REVIEW_CATEGORIES]
    if body.decision != "approved" and (not cats or not body.note.strip()):
        raise HTTPException(status_code=422, detail="Category and note are required to correct or reject")
    if body.decision == "corrected" and not body.corrected_answer.strip():
        raise HTTPException(status_code=422, detail="Corrected answer is required")
    db.execute("""INSERT INTO reviews (run_id, reviewer, decision, categories, note, corrected_answer)
                  VALUES (%s, %s, %s, %s, %s, %s)""",
               (run_id, email, body.decision, cats, body.note.strip() or None,
                body.corrected_answer.strip() or None))
    db.execute("UPDATE runs SET review_status = %s WHERE run_id = %s", (body.decision, run_id))
    db.log_audit(run_id, "human_review", body.decision, {"reviewer": email, "categories": cats,
                                                         "note": body.note.strip()}, model="human")
    return {"ok": True}


@app.get("/v1/admin/audit")
def admin_audit(email: str = Depends(require_admin), limit: int = Query(default=100, ge=1, le=500)):
    return db.fetch_all("""SELECT rv.created_at, rv.reviewer, rv.decision, rv.categories, rv.note, r.run_id, r.question
                           FROM reviews rv JOIN runs r USING (run_id)
                           ORDER BY rv.created_at DESC LIMIT %s""", (limit,))
