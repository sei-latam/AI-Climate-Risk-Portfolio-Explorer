"""Cliente de Ollama: salida estructurada (como llm_json de SEI-GENA) y embeddings bge-m3."""
import json
import logging
import time
import httpx
from pydantic import BaseModel, ValidationError

from . import config

log = logging.getLogger("ace.llm")
_client = httpx.Client(base_url=config.OLLAMA_URL, timeout=httpx.Timeout(config.LLM_TIMEOUT_S, connect=3.0))


class LLMError(RuntimeError):
    pass


def chat_json(model: str, schema: type[BaseModel], system: str, user: str,
              num_predict: int = 320) -> tuple[BaseModel, dict]:
    """Llama al modelo con un esquema JSON obligatorio y valida la salida con Pydantic."""
    body = {
        "model": model, "stream": False, "keep_alive": -1,
        "format": schema.model_json_schema(),
        "options": {"temperature": 0.1, "num_predict": num_predict, "num_ctx": 4096},
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
    }
    t = time.time()
    try:
        r = _client.post("/api/chat", json=body)
        r.raise_for_status()
        res = r.json()
        content = res["message"]["content"]
        if "</think>" in content:
            content = content.split("</think>")[-1]
        parsed = schema.model_validate_json(content.strip())
    except (httpx.HTTPError, KeyError, ValueError, ValidationError) as e:
        raise LLMError(f"{type(e).__name__}: {str(e)[:200]}") from e
    meta = {
        "model": model,
        "wall_ms": int((time.time() - t) * 1000),
        "tokens": res.get("eval_count"),
        "tok_per_s": round(res.get("eval_count", 0) / max(res.get("eval_duration", 1) / 1e9, 1e-9), 1),
    }
    return parsed, meta


def embed(texts: list[str]) -> list[list[float]]:
    r = _client.post("/api/embed", json={"model": config.EMBED_MODEL, "input": texts, "keep_alive": -1})
    r.raise_for_status()
    return r.json()["embeddings"]


def models_available() -> set[str]:
    r = _client.get("/api/tags", timeout=5)
    r.raise_for_status()
    names = set()
    for m in r.json().get("models", []):
        names.add(m["name"])
        if m["name"].endswith(":latest"):
            names.add(m["name"][: -len(":latest")])
    return names


def quick_generate_ms(model: str) -> int:
    """Prueba real de que el modelo responde (para /health?deep=1)."""
    t = time.time()
    r = _client.post("/api/generate", json={"model": model, "prompt": "Reply with: ok", "stream": False,
                                            "keep_alive": -1, "options": {"num_predict": 3}}, timeout=60)
    r.raise_for_status()
    json.dumps(r.json())
    return int((time.time() - t) * 1000)
