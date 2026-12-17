-- Termlink D1 schema, concatenated from migrations/ in order.
-- GENERATED FILE: do not edit by hand. Rebuild with:
-- Each migration is preceded by a "-- source:" line, in file-name order.
-- Use it for a fresh local database only. Remote databases use
-- 'wrangler d1 migrations apply'. Idempotent statements in 0001 are safe to re-run;
-- the ALTER TABLE statements in 0002 are not.

-- source: migrations/0001_initial.sql
-- Termlink D1 schema. Idempotent: safe to run repeatedly.
-- Timestamps are UNIX seconds.

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS drops (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '',
  custom_markdown TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS drop_files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  drop_slug TEXT NOT NULL REFERENCES drops(slug) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  content_b64 TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  is_binary INTEGER NOT NULL DEFAULT 0,
  UNIQUE(drop_slug, filename)
);

CREATE TABLE IF NOT EXISTS pull_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  drop_slug TEXT NOT NULL,
  mode_served TEXT NOT NULL,
  client_type TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pull_logs_created_at ON pull_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_pull_logs_drop_slug ON pull_logs(drop_slug);
CREATE INDEX IF NOT EXISTS idx_drop_files_slug ON drop_files(drop_slug);

INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES
  ('dynamic_write_enabled', '0', strftime('%s', 'now')),
  ('public_pulls_enabled', '1', strftime('%s', 'now'));

-- source: migrations/0002_ownership_and_expiry.sql
-- 0002: ownership, expiry, moderation flags, shard placement and usage counters.
-- Timestamps are UNIX seconds.

ALTER TABLE drops ADD COLUMN owner_kind TEXT NOT NULL DEFAULT 'admin' CHECK (owner_kind IN ('admin', 'user', 'guest'));
ALTER TABLE drops ADD COLUMN owner_id TEXT;
ALTER TABLE drops ADD COLUMN created_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE drops ADD COLUMN expires_at INTEGER;
ALTER TABLE drops ADD COLUMN keep_forever INTEGER NOT NULL DEFAULT 0;
ALTER TABLE drops ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0;
ALTER TABLE drops ADD COLUMN shard INTEGER NOT NULL DEFAULT 0;
ALTER TABLE drops ADD COLUMN total_bytes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE drops ADD COLUMN file_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE drops ADD COLUMN delete_token_hash TEXT;

-- Backfill. Existing drops are admin drops. Their 20-day clock starts at the
-- later of their last update and this migration, so no pre-existing drop is
-- deleted by the first retention run.
UPDATE drops SET created_at = updated_at WHERE created_at = 0;
UPDATE drops
   SET expires_at = MAX(updated_at, CAST(strftime('%s', 'now') AS INTEGER)) + 20 * 86400
 WHERE expires_at IS NULL AND keep_forever = 0;
UPDATE drops
   SET total_bytes = (SELECT COALESCE(SUM(f.size_bytes), 0) FROM drop_files f WHERE f.drop_slug = drops.slug),
       file_count = (SELECT COUNT(*) FROM drop_files f WHERE f.drop_slug = drops.slug);

CREATE INDEX IF NOT EXISTS idx_drops_expires_at ON drops(expires_at);
CREATE INDEX IF NOT EXISTS idx_drops_owner_kind ON drops(owner_kind);
CREATE INDEX IF NOT EXISTS idx_drops_owner_id ON drops(owner_id);

CREATE TABLE IF NOT EXISTS shards (
  idx INTEGER PRIMARY KEY,
  bytes INTEGER NOT NULL DEFAULT 0
);

-- Shard 0 is the legacy DB.drop_files table (base64 rows).
INSERT OR IGNORE INTO shards (idx, bytes)
  VALUES (0, (SELECT COALESCE(SUM(size_bytes), 0) FROM drop_files));

CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  drop_slug TEXT NOT NULL,
  reason TEXT NOT NULL,
  ip_hash TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reports_drop_slug ON reports(drop_slug);

CREATE TABLE IF NOT EXISTS usage_daily (
  day TEXT NOT NULL,
  metric TEXT NOT NULL,
  value INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, metric)
);

-- source: migrations/0003_accounts.sql
-- 0003: passkey accounts, sessions and WebAuthn challenges.
-- Timestamps are UNIX seconds. Passwords, email addresses and OAuth identities are never stored.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- One row per registered credential. id is the WebAuthn credential id (base64url).
-- public_key is the COSE public key (base64url). counter is the last signature counter seen.
CREATE TABLE IF NOT EXISTS passkeys (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  public_key TEXT NOT NULL,
  counter INTEGER NOT NULL,
  transports TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_passkeys_user_id ON passkeys(user_id);

-- Session tokens are never stored: id_hash is the SHA-256 hex of the cookie value.
CREATE TABLE IF NOT EXISTS sessions (
  id_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

-- A pending WebAuthn ceremony. id is the value of the short-lived tl_chal cookie and the
-- row is deleted as soon as it is verified, so a challenge can be used once.
-- user_id and display_name are set only for registrations (the user row is created on verify).
CREATE TABLE IF NOT EXISTS auth_challenges (
  id TEXT PRIMARY KEY,
  challenge TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('register', 'login')),
  user_id TEXT,
  display_name TEXT,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_auth_challenges_expires_at ON auth_challenges(expires_at);
