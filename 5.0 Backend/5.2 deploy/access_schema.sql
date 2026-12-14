-- Solicitudes de registro (formulario "Register" de la página). Una fila por solicitud.
-- Se aplica como postgres y se asigna a ace_app. Se puede correr más de una vez.
CREATE TABLE IF NOT EXISTS access_requests (
  id            BIGSERIAL PRIMARY KEY,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  name          TEXT NOT NULL,
  email         TEXT NOT NULL,
  organization  TEXT,
  country       TEXT,
  use_case      TEXT CHECK (use_case IN ('research','finance','public','private','education','other')),
  consent       BOOLEAN NOT NULL,
  updates       BOOLEAN NOT NULL DEFAULT FALSE,
  lang          TEXT NOT NULL CHECK (lang IN ('en','es','pt')),
  ip_hash       TEXT,                          -- nunca la IP en claro
  notified      BOOLEAN NOT NULL DEFAULT FALSE,  -- el aviso al equipo salió por correo
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  decided_by    TEXT,
  decided_at    TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS access_req_email_idx   ON access_requests (lower(email), created_at DESC);
CREATE INDEX IF NOT EXISTS access_req_created_idx ON access_requests (created_at DESC);
