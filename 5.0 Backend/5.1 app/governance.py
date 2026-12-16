"""Gobernanza de la IA en el servidor (pendiente 8): revisión humana de las respuestas del chat.

Solo personal de SEI (require_admin: sesión de la aplicación de /admin en Cloudflare Access y correo @sei.org).
La página llega por /api/admin/... (el Worker lo reenvía a /v1/admin/...). Las personas del chat aparecen con un
seudónimo (U-xxxx): la gobernanza revisa respuestas, no personas.
"""
import hashlib
import logging
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from . import db
from .security import require_admin

log = logging.getLogger("ace.governance")
router = APIRouter(prefix="/v1/admin/chat", tags=["governance"])

CATS = {"c_data", "c_interp", "c_caveat", "c_scope", "c_lang"}
# Marcada automáticamente: sin respuesta segura, fuera de alcance, asesoría, "no útil" o banderas del motor
_MARCADA = "(m.kind IN ('failed','out_of_scope','advice') OR coalesce(m.useful, TRUE) = FALSE OR m.flags <> '{}')"


def _seudonimo(conv_id: str | None) -> str:
    return "U-" + hashlib.sha256((conv_id or "").encode()).hexdigest()[:4].upper()


@router.get("/stats")
def stats(email: str = Depends(require_admin)):
    r = db.fetch_one(f"""
        SELECT count(*) AS total,
               count(*) FILTER (WHERE m.created_at > now() - interval '7 days') AS last7,
               count(*) FILTER (WHERE m.review_status = 'pending') AS pending,
               count(*) FILTER (WHERE m.review_status = 'pending' AND {_MARCADA}) AS flagged,
               count(*) FILTER (WHERE m.review_status = 'approved') AS approved,
               count(*) FILTER (WHERE m.review_status = 'corrected') AS corrected,
               count(*) FILTER (WHERE m.review_status = 'rejected') AS rejected,
               count(*) FILTER (WHERE m.useful IS NOT NULL) AS rated,
               count(*) FILTER (WHERE m.useful) AS useful_yes,
               count(*) FILTER (WHERE m.useful = FALSE) AS useful_no,
               count(*) FILTER (WHERE m.feedback_comment IS NOT NULL AND m.feedback_comment <> '') AS comments,
               round(avg(m.latency_ms)) AS avg_latency_ms
        FROM chat_messages m""")
    # Categorías de la última revisión de cada mensaje
    cats = db.fetch_all("""
        SELECT unnest(categories) AS category, count(*) AS n FROM (
          SELECT DISTINCT ON (msg_id) categories FROM chat_reviews ORDER BY msg_id, created_at DESC) u
        GROUP BY 1""")
    return {**r, "categories": cats}


@router.get("/messages")
def mensajes(email: str = Depends(require_admin),
             filter: Literal["all", "pending", "flagged", "reviewed"] = "all",
             limit: int = Query(default=200, ge=1, le=500)):
    where = {"all": "TRUE", "pending": "m.review_status = 'pending'",
             "flagged": _MARCADA, "reviewed": "m.review_status <> 'pending'"}[filter]
    filas = db.fetch_all(f"""
        SELECT m.msg_id, m.conv_id, m.created_at, m.lang, m.page, left(m.question, 300) AS question, m.kind, m.flags,
               m.useful, (m.feedback_comment IS NOT NULL AND m.feedback_comment <> '') AS has_comment,
               m.review_status, m.action_status, m.latency_ms, m.model, {_MARCADA} AS flagged
        FROM chat_messages m WHERE {where}
        ORDER BY (m.review_status = 'pending') DESC, {_MARCADA} DESC, m.created_at DESC
        LIMIT %s""", (limit,))
    for f in filas:
        f["user"] = _seudonimo(f.pop("conv_id"))
    return filas


def _detalle(msg_id: str) -> dict:
    m = db.fetch_one(f"""SELECT m.msg_id, m.conv_id, m.created_at, m.lang, m.page, m.question, m.answer, m.kind, m.sources,
                               m.model, m.flags, m.latency_ms, m.trace, m.action, m.action_status, m.action_detail,
                               m.useful, m.feedback_comment, m.review_status, {_MARCADA} AS flagged
                        FROM chat_messages m WHERE m.msg_id = %s""", (msg_id,))
    if not m:
        raise HTTPException(status_code=404, detail="Not found")
    m["user"] = _seudonimo(m.pop("conv_id"))
    ids = [s for s in (m.get("sources") or []) if s != "data"]
    titulos = {}
    if ids:
        for r in db.fetch_all("SELECT DISTINCT ON (doc_id) doc_id, title, source FROM knowledge WHERE doc_id = ANY(%s)", (ids,)):
            titulos[r["doc_id"]] = {"title": r["title"], "origin": r["source"]}
    m["sources"] = [{"id": s, **titulos.get(s, {"title": s, "origin": ""})} for s in (m.get("sources") or [])]
    m["reviews"] = db.fetch_all("""SELECT reviewer, decision, categories, note, corrected_answer, created_at
                                   FROM chat_reviews WHERE msg_id = %s ORDER BY created_at DESC""", (msg_id,))
    return m


@router.get("/messages/{msg_id}")
def mensaje(msg_id: str, email: str = Depends(require_admin)):
    return _detalle(msg_id[:64])


class ReviewIn(BaseModel):
    decision: Literal["approved", "corrected", "rejected"]
    categories: list[str] = Field(default_factory=list, max_length=5)
    note: str = Field(default="", max_length=1000)
    corrected_answer: str = Field(default="", max_length=4000)


@router.post("/messages/{msg_id}/review")
def revisar(msg_id: str, body: ReviewIn, email: str = Depends(require_admin)):
    msg_id = msg_id[:64]
    if not db.fetch_one("SELECT 1 AS x FROM chat_messages WHERE msg_id = %s", (msg_id,)):
        raise HTTPException(status_code=404, detail="Not found")
    cats = [c for c in dict.fromkeys(body.categories) if c in CATS]
    nota, corregida = body.note.strip(), body.corrected_answer.strip()
    if body.decision != "approved" and (not cats or not nota):
        raise HTTPException(status_code=422, detail="category_and_note_required")
    if body.decision == "corrected" and not corregida:
        raise HTTPException(status_code=422, detail="corrected_answer_required")
    db.execute("""INSERT INTO chat_reviews (msg_id, reviewer, decision, categories, note, corrected_answer)
                  VALUES (%s, %s, %s, %s, %s, %s)""",
               (msg_id, email, body.decision, cats if body.decision != "approved" else [], nota or None,
                corregida if body.decision == "corrected" else None))
    db.execute("UPDATE chat_messages SET review_status = %s WHERE msg_id = %s", (body.decision, msg_id))
    log.info("Revisión %s de %s por %s", body.decision, msg_id, email)
    return _detalle(msg_id)


@router.get("/audit")
def auditoria(email: str = Depends(require_admin), limit: int = Query(default=200, ge=1, le=1000)):
    return db.fetch_all("""SELECT rv.created_at, rv.reviewer, rv.decision, rv.categories, rv.note, rv.msg_id,
                                  left(m.question, 160) AS question
                           FROM chat_reviews rv JOIN chat_messages m USING (msg_id)
                           ORDER BY rv.created_at DESC LIMIT %s""", (limit,))


@router.get("/feedback")
def opiniones(email: str = Depends(require_admin), limit: int = Query(default=200, ge=1, le=1000)):
    return db.fetch_all("""SELECT msg_id, created_at, lang, left(question, 160) AS question, useful, feedback_comment AS comment
                           FROM chat_messages WHERE useful IS NOT NULL OR (feedback_comment IS NOT NULL AND feedback_comment <> '')
                           ORDER BY created_at DESC LIMIT %s""", (limit,))
