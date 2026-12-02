-- ARD Betriebssystem: Datenbank-Schema (PostgreSQL)
-- Wird beim Start des Servers automatisch angelegt (IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  pass_hash   TEXT NOT NULL,
  rolle       TEXT NOT NULL DEFAULT 'Geschäftsführung',
  aktiv       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Verknüpfung eines Zugangs mit einem Mitarbeiter im Programm (Rolle „Mitarbeiter“: sieht nur die Mitarbeiter-App)
ALTER TABLE users ADD COLUMN IF NOT EXISTS mitarbeiter_id TEXT;

-- Aktueller Stand je Mandant (Firma). Das Programm speichert seinen kompletten Stand als JSON.
CREATE TABLE IF NOT EXISTS app_state (
  tenant      TEXT PRIMARY KEY,
  version     INTEGER NOT NULL DEFAULT 0,
  data        JSONB NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by  TEXT
);

-- Jeder frühere Stand bleibt erhalten (Änderungsprotokoll, Wiederherstellung).
CREATE TABLE IF NOT EXISTS app_state_history (
  id          BIGSERIAL PRIMARY KEY,
  tenant      TEXT NOT NULL,
  version     INTEGER NOT NULL,
  data        JSONB NOT NULL,
  saved_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  saved_by    TEXT
);
CREATE INDEX IF NOT EXISTS app_state_history_tenant_idx ON app_state_history (tenant, version DESC);

-- Zugriffsprotokoll (DSGVO: Zugriffe protokollieren)
CREATE TABLE IF NOT EXISTS audit_log (
  id          BIGSERIAL PRIMARY KEY,
  at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  user_name   TEXT,
  action      TEXT NOT NULL,
  tenant      TEXT,
  ip          TEXT
);
CREATE INDEX IF NOT EXISTS audit_log_at_idx ON audit_log (at DESC);
