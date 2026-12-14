-- Reportes de Climate VaR enviados por correo (usuarios con sesión). Una fila por envío o intento.
-- Sirve para los topes diarios y para la gobernanza. Se puede correr más de una vez.
CREATE TABLE IF NOT EXISTS cvar_report_emails (
  id           BIGSERIAL PRIMARY KEY,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  owner_email  TEXT NOT NULL,
  run_id       TEXT NOT NULL,
  lang         TEXT NOT NULL CHECK (lang IN ('en','es','pt')),
  status       TEXT NOT NULL CHECK (status IN ('sent','failed')),
  reason       TEXT,
  message_id   TEXT
);
CREATE INDEX IF NOT EXISTS cvar_report_owner_idx   ON cvar_report_emails (owner_email, created_at DESC);
CREATE INDEX IF NOT EXISTS cvar_report_created_idx ON cvar_report_emails (created_at DESC);
