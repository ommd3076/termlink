import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTENT_MIGRATIONS_DIR, MAIN_MIGRATIONS_DIR, createTestD1, migrationFiles } from './d1-sqlite';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function columns(sqlite: { prepare(s: string): { all(): unknown[] } }, table: string): string[] {
  return (sqlite.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name);
}

describe('versioned migrations', () => {
  it('orders the main migrations 0001, 0002 then 0003', () => {
    expect(migrationFiles(MAIN_MIGRATIONS_DIR)).toEqual([
      '0001_initial.sql',
      '0002_ownership_and_expiry.sql',
      '0003_accounts.sql',
    ]);
    expect(migrationFiles(CONTENT_MIGRATIONS_DIR)).toEqual(['0001_files.sql']);
  });

  it('applies cleanly to an empty database and adds the new columns and tables', () => {
    const t = createTestD1();
    t.migrate(MAIN_MIGRATIONS_DIR);
    expect(columns(t.sqlite, 'drops')).toEqual(
      expect.arrayContaining([
        'owner_kind',
        'owner_id',
        'created_at',
        'expires_at',
        'keep_forever',
        'hidden',
        'shard',
        'total_bytes',
        'file_count',
        'delete_token_hash',
      ]),
    );
    const tables = (t.sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[])
      .map((r) => r.name);
    expect(tables).toEqual(expect.arrayContaining(['shards', 'reports', 'usage_daily', 'pull_logs', 'drop_files']));
    t.close();
  });

  it('creates the account tables with their indexes (0003)', () => {
    const t = createTestD1();
    t.migrate(MAIN_MIGRATIONS_DIR);
    expect(columns(t.sqlite, 'users')).toEqual(['id', 'display_name', 'created_at']);
    expect(columns(t.sqlite, 'passkeys')).toEqual(['id', 'user_id', 'public_key', 'counter', 'transports', 'created_at']);
    expect(columns(t.sqlite, 'sessions')).toEqual(['id_hash', 'user_id', 'created_at', 'expires_at']);
    expect(columns(t.sqlite, 'auth_challenges')).toEqual(
      expect.arrayContaining(['id', 'challenge', 'kind', 'user_id', 'expires_at']),
    );
    const indexes = (t.sqlite.prepare("SELECT name FROM sqlite_master WHERE type='index'").all() as { name: string }[])
      .map((r) => r.name);
    expect(indexes).toEqual(
      expect.arrayContaining(['idx_passkeys_user_id', 'idx_sessions_user_id', 'idx_sessions_expires_at', 'idx_auth_challenges_expires_at']),
    );
    t.close();
  });

  it('rejects an auth challenge kind outside register and login', () => {
    const t = createTestD1();
    t.migrate(MAIN_MIGRATIONS_DIR);
    expect(() =>
      t.sqlite.exec("INSERT INTO auth_challenges (id, challenge, kind, expires_at) VALUES ('c', 'x', 'root', 1)"),
    ).toThrow();
    t.close();
  });

  it('rejects an owner_kind outside admin, user, guest', () => {
    const t = createTestD1();
    t.migrate(MAIN_MIGRATIONS_DIR);
    expect(() =>
      t.sqlite.exec(
        "INSERT INTO drops (slug, title, tags, updated_at, owner_kind) VALUES ('x', 'x', '', 1, 'root')",
      ),
    ).toThrow();
    t.close();
  });

  it('backfills existing drops: counters from drop_files, expiry and shard 0 bytes', () => {
    const t = createTestD1();
    t.applyFile(MAIN_MIGRATIONS_DIR, '0001_initial.sql');
    const now = Math.floor(Date.now() / 1000);
    t.sqlite.exec(`
      INSERT INTO drops (slug, title, tags, updated_at) VALUES ('100200', 'Old', '', 1000);
      INSERT INTO drop_files (drop_slug, filename, content_b64, size_bytes, is_binary)
        VALUES ('100200', 'a.js', 'YQ==', 10, 0), ('100200', 'b.js', 'Yg==', 5, 0);
      INSERT INTO drops (slug, title, tags, updated_at) VALUES ('100300', 'Forever', '', 1000);
    `);
    t.applyFile(MAIN_MIGRATIONS_DIR, '0002_ownership_and_expiry.sql');

    const row = t.sqlite
      .prepare("SELECT owner_kind, created_at, expires_at, total_bytes, file_count, shard FROM drops WHERE slug = '100200'")
      .get() as Record<string, number | string>;
    expect(row.owner_kind).toBe('admin');
    expect(row.created_at).toBe(1000);
    expect(row.total_bytes).toBe(15);
    expect(row.file_count).toBe(2);
    expect(row.shard).toBe(0);
    // Never earlier than the migration run, so the first cron run cannot delete it.
    expect(Number(row.expires_at)).toBeGreaterThanOrEqual(now + 20 * 86400 - 5);

    const shard0 = t.sqlite.prepare('SELECT bytes FROM shards WHERE idx = 0').get() as { bytes: number };
    expect(shard0.bytes).toBe(15);
    t.close();
  });

  it('applies the content shard migration', () => {
    const t = createTestD1();
    t.migrate(CONTENT_MIGRATIONS_DIR);
    expect(columns(t.sqlite, 'files')).toEqual(['drop_slug', 'path', 'content', 'size_bytes']);
    t.close();
  });

  it('keeps schema.sql as the concatenation of the main migrations', () => {
    const schema = readFileSync(join(ROOT, 'schema.sql'), 'utf8').replace(/\r\n/g, '\n');
    for (const file of migrationFiles(MAIN_MIGRATIONS_DIR)) {
      const body = readFileSync(join(MAIN_MIGRATIONS_DIR, file), 'utf8').replace(/\r\n/g, '\n');
      expect(schema).toContain(`-- source: migrations/${file}\n${body}`);
    }
    expect(schema.startsWith('-- Termlink D1 schema, concatenated from migrations/')).toBe(true);
  });
});

describe('test D1 harness', () => {
  it('runs batches atomically', async () => {
    const t = createTestD1();
    t.migrate(MAIN_MIGRATIONS_DIR);
    const db = t.binding;
    await expect(
      db.batch([
        db.prepare("INSERT INTO settings (key, value, updated_at) VALUES ('a', '1', 1)"),
        db.prepare('INSERT INTO nope (x) VALUES (1)'),
      ]),
    ).rejects.toThrow();
    const row = await db.prepare("SELECT key FROM settings WHERE key = 'a'").first();
    expect(row).toBeNull();
    t.close();
  });
});
