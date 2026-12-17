-- Content shard schema. Each CONTENT_<n> database holds the text of the drops
-- placed on it. Metadata lives in the main DB (drops.shard).
CREATE TABLE IF NOT EXISTS files (
  drop_slug TEXT NOT NULL,
  path TEXT NOT NULL,
  content TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  PRIMARY KEY (drop_slug, path)
);
