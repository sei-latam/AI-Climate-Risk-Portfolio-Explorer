-- Gobernanza de la IA en el servidor: revisión humana de las respuestas del chat (Análisis con IA).
-- Una fila por decisión (la última manda). Solo personal de SEI. Se puede correr más de una vez.
CREATE TABLE IF NOT EXISTS chat_reviews (
  id                BIGSERIAL PRIMARY KEY,
  msg_id            TEXT NOT NULL REFERENCES chat_messages(msg_id) ON DELETE CASCADE,
  reviewer          TEXT NOT NULL,
  decision          TEXT NOT NULL CHECK (decision IN ('approved','corrected','rejected')),
  categories        TEXT[] NOT NULL DEFAULT '{}',
  note              TEXT,
  corrected_answer  TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chat_reviews_msg_idx     ON chat_reviews (msg_id, created_at DESC);
CREATE INDEX IF NOT EXISTS chat_reviews_created_idx ON chat_reviews (created_at DESC);
CREATE INDEX IF NOT EXISTS chat_review_status_idx   ON chat_messages (review_status, created_at DESC);
