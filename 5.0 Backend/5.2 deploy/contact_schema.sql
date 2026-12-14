-- Consultas al equipo (formulario "Contactar al equipo" en Ayuda y en el chat). Una fila por mensaje.
-- Se aplica como postgres y se asigna a ace_app. Se puede correr más de una vez.
CREATE TABLE IF NOT EXISTS contact_messages (
  id          BIGSERIAL PRIMARY KEY,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  topic       TEXT NOT NULL CHECK (topic IN ('climate_var','data','geovisor','ai','account','other')),
  message     TEXT NOT NULL,
  source      TEXT NOT NULL DEFAULT 'help' CHECK (source IN ('help','chat')),
  lang        TEXT NOT NULL CHECK (lang IN ('en','es','pt')),
  ip_hash     TEXT,                            -- nunca la IP en claro
  notified    BOOLEAN NOT NULL DEFAULT FALSE,  -- el aviso al equipo salió por correo
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','answered','closed'))
);
CREATE INDEX IF NOT EXISTS contact_email_idx   ON contact_messages (lower(email), created_at DESC);
CREATE INDEX IF NOT EXISTS contact_created_idx ON contact_messages (created_at DESC);
