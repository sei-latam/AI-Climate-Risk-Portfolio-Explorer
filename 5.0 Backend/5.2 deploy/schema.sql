-- AI Climate Risk Portfolio Explorer: esquema de la base de datos (adaptado de SEI-GENA v2)

-- 1. Cada consulta al panel de agentes
CREATE TABLE IF NOT EXISTS runs (
  run_id          TEXT PRIMARY KEY,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  lang            TEXT NOT NULL CHECK (lang IN ('en','es','pt')),
  question        TEXT NOT NULL,
  variable        TEXT,
  scenario        TEXT,
  horizons        TEXT[],
  payload         JSONB,
  facts           JSONB,
  answer          TEXT,
  model           TEXT,
  prompt_version  TEXT,
  latency_ms      INTEGER,
  status          TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','ok','flagged','fallback','error')),
  flags           TEXT[] NOT NULL DEFAULT '{}',
  review_status   TEXT NOT NULL DEFAULT 'pending'
                  CHECK (review_status IN ('pending','approved','corrected','rejected')),
  delivery_channel TEXT,
  delivery_to     TEXT
);
CREATE INDEX IF NOT EXISTS runs_created_idx ON runs (created_at DESC);
CREATE INDEX IF NOT EXISTS runs_review_idx  ON runs (review_status);

-- 2. Lo que hizo cada agente (igual que en SEI-GENA)
CREATE TABLE IF NOT EXISTS agent_audit_log (
  id              BIGSERIAL PRIMARY KEY,
  run_id          TEXT REFERENCES runs(run_id) ON DELETE CASCADE,
  agent           TEXT NOT NULL,
  model           TEXT,
  prompt_version  TEXT,
  status          TEXT,
  duration_ms     INTEGER,
  output          JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_run_idx ON agent_audit_log (run_id);

-- 3. Encuesta de satisfacción
CREATE TABLE IF NOT EXISTS feedback (
  id              BIGSERIAL PRIMARY KEY,
  run_id          TEXT REFERENCES runs(run_id) ON DELETE CASCADE,
  rating          SMALLINT CHECK (rating BETWEEN 1 AND 5),
  useful          BOOLEAN,
  comment         TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Human-in-the-loop: la decisión humana es final
CREATE TABLE IF NOT EXISTS reviews (
  id              BIGSERIAL PRIMARY KEY,
  run_id          TEXT REFERENCES runs(run_id) ON DELETE CASCADE,
  reviewer        TEXT NOT NULL,
  decision        TEXT NOT NULL CHECK (decision IN ('approved','corrected','rejected')),
  categories      TEXT[] NOT NULL DEFAULT '{}',
  note            TEXT,
  corrected_answer TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Base de conocimiento (RAG) con vectores bge-m3 (1024 dimensiones)
CREATE TABLE IF NOT EXISTS knowledge (
  id              BIGSERIAL PRIMARY KEY,
  doc_id          TEXT NOT NULL,
  layer           TEXT NOT NULL,
  source          TEXT,
  title           TEXT,
  lang            TEXT,
  license         TEXT,
  chunk_no        INTEGER NOT NULL,
  content         TEXT NOT NULL,
  embedding       vector(1024),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (doc_id, chunk_no)
);
CREATE INDEX IF NOT EXISTS knowledge_vec_idx ON knowledge USING hnsw (embedding vector_cosine_ops);

-- Vista para seguir el proceso en pgAdmin
CREATE OR REPLACE VIEW v_runs_overview AS
SELECT r.created_at, r.run_id, r.lang, r.question, r.variable, r.status, r.flags,
       r.review_status, r.latency_ms, r.model,
       f.rating, f.useful, rv.reviewer, rv.decision
FROM runs r
LEFT JOIN LATERAL (SELECT rating, useful FROM feedback WHERE run_id = r.run_id ORDER BY created_at DESC LIMIT 1) f ON true
LEFT JOIN LATERAL (SELECT reviewer, decision FROM reviews WHERE run_id = r.run_id ORDER BY created_at DESC LIMIT 1) rv ON true
ORDER BY r.created_at DESC;
