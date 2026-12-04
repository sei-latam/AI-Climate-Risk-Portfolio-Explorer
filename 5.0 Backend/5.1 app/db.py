"""Conexión a PostgreSQL con un grupo de conexiones listas (psycopg 3)."""
import json
import logging
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool

from . import config

log = logging.getLogger("ace.db")

pool = ConnectionPool(
    conninfo=(f"host={config.DB_HOST} port={config.DB_PORT} dbname={config.DB_NAME} "
              f"user={config.DB_USER} password={config.DB_PASS} connect_timeout=5"),
    min_size=1, max_size=10, open=False,
    kwargs={"row_factory": dict_row, "autocommit": True},
    check=ConnectionPool.check_connection,
)


def open_pool():
    pool.open(wait=False)


def close_pool():
    pool.close()


def fetch_all(sql: str, params=None) -> list[dict]:
    with pool.connection() as conn:
        return conn.execute(sql, params or ()).fetchall()


def fetch_one(sql: str, params=None) -> dict | None:
    with pool.connection() as conn:
        return conn.execute(sql, params or ()).fetchone()


def execute(sql: str, params=None) -> None:
    with pool.connection() as conn:
        conn.execute(sql, params or ())


def jsonb(value) -> Jsonb:
    return Jsonb(json.loads(json.dumps(value, ensure_ascii=False, default=str)))


def log_audit(run_id: str, agent: str, status: str, output: dict, model: str = "rules", duration_ms: int | None = None):
    """Registro de lo que hizo cada agente (igual que agent_audit_log de SEI-GENA)."""
    try:
        execute(
            """INSERT INTO agent_audit_log (run_id, agent, model, prompt_version, status, duration_ms, output)
               VALUES (%s, %s, %s, %s, %s, %s, %s)""",
            (run_id, agent, model, config.PROMPT_VERSION, status, duration_ms, jsonb(output)),
        )
    except Exception:  # la auditoría nunca debe tumbar la respuesta al usuario
        log.exception("No se pudo escribir el registro de auditoría (%s, %s)", run_id, agent)


def is_up() -> bool:
    try:
        return fetch_one("SELECT 1 AS ok")["ok"] == 1
    except Exception:
        return False
