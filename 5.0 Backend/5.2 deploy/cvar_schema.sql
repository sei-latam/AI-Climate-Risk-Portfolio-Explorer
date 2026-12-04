-- Climate VaR: tablas nuevas (no modifica ninguna tabla existente). Se puede correr varias veces.

-- 1. Corridas de usuarios con sesión (cada fila pertenece a un correo verificado por Cloudflare Access)
CREATE TABLE IF NOT EXISTS cvar_runs (
  run_id          TEXT PRIMARY KEY,
  owner_email     TEXT NOT NULL,
  name            TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  started_at      TIMESTAMPTZ,
  finished_at     TIMESTAMPTZ,
  last_opened_at  TIMESTAMPTZ,
  status          TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running','done','error')),
  error           TEXT,
  fingerprint     TEXT NOT NULL,          -- entradas + versión del motor + versión de los datos
  engine_version  TEXT NOT NULL,
  data_version    TEXT NOT NULL,
  request         JSONB NOT NULL,         -- portafolio, historial y parámetros tal como se enviaron
  n_assets        INTEGER,
  n_states        INTEGER,
  duration_ms     INTEGER,
  results         JSONB,
  csv_zip         BYTEA,                  -- los mismos CSV que descarga la app de R
  reused_count    INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS cvar_runs_owner_idx ON cvar_runs (owner_email, created_at DESC);
CREATE INDEX IF NOT EXISTS cvar_runs_fp_idx    ON cvar_runs (owner_email, fingerprint);

-- 2. Visitantes sin sesión: solo un contador (IP cifrada con HMAC; sin portafolio ni resultados)
CREATE TABLE IF NOT EXISTS cvar_anon_usage (
  id              BIGSERIAL PRIMARY KEY,
  ip_hash         TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  n_assets        INTEGER,
  n_states        INTEGER,
  duration_ms     INTEGER
);
CREATE INDEX IF NOT EXISTS cvar_anon_ip_idx ON cvar_anon_usage (ip_hash, created_at DESC);
