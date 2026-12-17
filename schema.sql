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
