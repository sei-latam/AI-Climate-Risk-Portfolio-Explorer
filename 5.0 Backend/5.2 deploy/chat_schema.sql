-- AI & Reports · conversación con el asistente de la plataforma
-- Un registro por mensaje (pregunta y respuesta). Sin sesión, el usuario no puede recuperarlos:
-- sirven solo para la gobernanza (revisión humana). Se aplica con chat_instalar.sh.
CREATE TABLE IF NOT EXISTS chat_messages (
  id               BIGSERIAL PRIMARY KEY,
  msg_id           TEXT NOT NULL UNIQUE,
  conv_id          TEXT NOT NULL,
  user_email       TEXT,                       -- solo con sesión @sei.org (más adelante)
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  lang             TEXT NOT NULL CHECK (lang IN ('en','es','pt')),
  page             TEXT,
  question         TEXT NOT NULL,              -- sin correos ni teléfonos (scrub_pii)
  answer           TEXT,
  kind             TEXT NOT NULL CHECK (kind IN ('answer','out_of_scope','advice','failed','action')),
  sources          TEXT[] NOT NULL DEFAULT '{}',
  model            TEXT,
  flags            TEXT[] NOT NULL DEFAULT '{}',
  latency_ms       INTEGER,
  trace            JSONB,                      -- lo que hizo cada uno de los 4 agentes
  action           JSONB,                      -- acción propuesta (la ejecuta el navegador)
  action_status    TEXT,                       -- done | cancelled | failed
  action_detail    TEXT,
  useful           BOOLEAN,
  feedback_comment TEXT,
  review_status    TEXT NOT NULL DEFAULT 'pending'
                   CHECK (review_status IN ('pending','approved','corrected','rejected'))
);
CREATE INDEX IF NOT EXISTS chat_conv_idx    ON chat_messages (conv_id, created_at);
CREATE INDEX IF NOT EXISTS chat_created_idx ON chat_messages (created_at DESC);

-- Actualización para tablas creadas antes de las acciones (se puede correr más de una vez)
ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS action JSONB;
ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS action_status TEXT;
ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS action_detail TEXT;
ALTER TABLE chat_messages DROP CONSTRAINT IF EXISTS chat_messages_kind_check;
ALTER TABLE chat_messages ADD CONSTRAINT chat_messages_kind_check
  CHECK (kind IN ('answer','out_of_scope','advice','failed','action'));
