import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import worker from '../src/index';
import { expiryFor, isLive, TIER_TTL_SECONDS } from '../src/lifecycle';
import { runRetention, RETENTION_BATCH } from '../src/retention';
import { preparePull } from '../src/pull';
import { readDrop, replaceDrop } from '../src/store';
import { utf8ToB64 } from '../src/base64';
import type { Env, NormalizedDropInput } from '../src/types';
import { CONTENT_MIGRATIONS_DIR, MAIN_MIGRATIONS_DIR, createTestD1, type TestD1 } from './d1-sqlite';

const DAY = 86400;
const NOW = 1_800_000_000;

function input(files: Record<string, string>): NormalizedDropInput {
  return {
    title: 'T',
    tags: '',
    custom_markdown: null,
    files: Object.entries(files).map(([filename, text]) => ({
      filename,
      content_b64: utf8ToB64(text),
      size_bytes: new TextEncoder().encode(text).length,
      is_binary: 0 as const,
    })),
  };
}

describe('expiry tiers', () => {
  it('gives guest 24 h, user 7 days and admin 20 days from now', () => {
    expect(expiryFor('guest', NOW, false)).toBe(NOW + DAY);
    expect(expiryFor('user', NOW, false)).toBe(NOW + 7 * DAY);
    expect(expiryFor('admin', NOW, false)).toBe(NOW + 20 * DAY);
    expect(TIER_TTL_SECONDS.admin).toBe(20 * DAY);
  });

  it('keeps an admin drop forever when keep_forever is set, and only for admin', () => {
    expect(expiryFor('admin', NOW, true)).toBeNull();
    expect(expiryFor('guest', NOW, true)).toBe(NOW + DAY);
    expect(expiryFor('user', NOW, true)).toBe(NOW + 7 * DAY);
  });

  it('treats hidden drops and expired drops as not live', () => {
    expect(isLive({ expires_at: null, hidden: 0 }, NOW)).toBe(true);
    expect(isLive({ expires_at: NOW + 1, hidden: 0 }, NOW)).toBe(true);
    expect(isLive({ expires_at: NOW, hidden: 0 }, NOW)).toBe(false);
    expect(isLive({ expires_at: null, hidden: 1 }, NOW)).toBe(false);
  });
});

describe('retention and expiry with a real SQL binding', () => {
  let main: TestD1;
  let shards: TestD1[];
  let env: Env;

  beforeEach(() => {
    main = createTestD1();
    main.migrate(MAIN_MIGRATIONS_DIR);
    shards = [1, 2].map(() => {
      const t = createTestD1();
      t.migrate(CONTENT_MIGRATIONS_DIR);
      return t;
    });
    env = { DB: main.binding, ASSETS: {} as Fetcher, ADMIN_KEY: 'k', CONTENT_1: shards[0]!.binding, CONTENT_2: shards[1]!.binding };
  });

  afterEach(() => {
    main.close();
    shards.forEach((s) => s.close());
  });

  function expireAt(slug: string, at: number): void {
    main.sqlite.prepare('UPDATE drops SET expires_at = ? WHERE slug = ?').run(at, slug);
  }

  it('gives admin drops a 20-day expiry on every write, and keep_forever survives a rewrite', async () => {
    await replaceDrop(env, '300001', input({ 'a.js': 'a' }), NOW);
    expect(main.sqlite.prepare("SELECT expires_at, owner_kind FROM drops WHERE slug = '300001'").get()).toEqual({
      expires_at: NOW + 20 * DAY,
      owner_kind: 'admin',
    });

    main.sqlite.prepare("UPDATE drops SET keep_forever = 1, expires_at = NULL WHERE slug = '300001'").run();
    await replaceDrop(env, '300001', input({ 'a.js': 'b' }), NOW + 5 * DAY);
    expect(main.sqlite.prepare("SELECT expires_at, keep_forever FROM drops WHERE slug = '300001'").get()).toEqual({
      expires_at: null,
      keep_forever: 1,
    });

    // A rewrite after keep_forever is cleared refreshes the 20-day clock from the update.
    main.sqlite.prepare("UPDATE drops SET keep_forever = 0 WHERE slug = '300001'").run();
    await replaceDrop(env, '300001', input({ 'a.js': 'c' }), NOW + 6 * DAY);
    expect(main.sqlite.prepare("SELECT expires_at FROM drops WHERE slug = '300001'").get()).toEqual({
      expires_at: NOW + 6 * DAY + 20 * DAY,
    });
  });

  it('deletes expired drops from their shard and keeps live, kept and hidden-but-unexpired drops', async () => {
    await replaceDrop(env, '300010', input({ 'a.js': 'x'.repeat(40) }), NOW);
    await replaceDrop(env, '300011', input({ 'b.js': 'y'.repeat(30) }), NOW);
    await replaceDrop(env, '300012', input({ 'c.js': 'z'.repeat(20) }), NOW);
    await replaceDrop(env, '300013', input({ 'd.js': 'w'.repeat(10) }), NOW);
    expireAt('300010', NOW - 1);
    expireAt('300011', NOW);
    main.sqlite.prepare("UPDATE drops SET expires_at = NULL, keep_forever = 1 WHERE slug = '300012'").run();
    main.sqlite.prepare("UPDATE drops SET hidden = 1 WHERE slug = '300013'").run();
    expireAt('300013', NOW + 100);

    // Give 300010 and 300011 pull logs and a report, which the purge must remove too.
    main.sqlite.exec(`
      INSERT INTO pull_logs (drop_slug, mode_served, client_type, created_at) VALUES ('300010', 'md-only', 'md', ${NOW - 10});
      INSERT INTO reports (drop_slug, reason, created_at) VALUES ('300011', 'spam', ${NOW - 10});
    `);

    const result = await runRetention(env, NOW);
    expect(result.drops_deleted).toBe(2);

    const left = (main.sqlite.prepare('SELECT slug FROM drops ORDER BY slug').all() as { slug: string }[]).map((r) => r.slug);
    expect(left).toEqual(['300012', '300013']);
    // 300010 sat on shard 1 and 300011 on shard 2. Each survivor keeps its shard.
    expect(shards[0]!.sqlite.prepare('SELECT drop_slug FROM files').all()).toEqual([{ drop_slug: '300013' }]);
    expect(shards[1]!.sqlite.prepare('SELECT drop_slug FROM files').all()).toEqual([{ drop_slug: '300012' }]);
    expect(main.sqlite.prepare("SELECT COUNT(*) AS n FROM pull_logs WHERE drop_slug = '300010'").get()).toEqual({ n: 0 });
    expect(main.sqlite.prepare("SELECT COUNT(*) AS n FROM reports WHERE drop_slug = '300011'").get()).toEqual({ n: 0 });
    expect(main.sqlite.prepare('SELECT idx, bytes FROM shards WHERE idx IN (1, 2) ORDER BY idx').all()).toEqual([
      { idx: 1, bytes: 10 },
      { idx: 2, bytes: 20 },
    ]);
  });

  it('removes at most one batch of expired drops per run', async () => {
    const insert = main.sqlite.prepare(
      'INSERT INTO drops (slug, title, tags, updated_at, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
    );
    main.sqlite.exec('BEGIN');
    for (let i = 0; i < RETENTION_BATCH + 3; i++) {
      insert.run(String(100_000 + i), 'bulk', '', NOW, NOW, NOW - 10);
    }
    main.sqlite.exec('COMMIT');

    expect((await runRetention(env, NOW)).drops_deleted).toBe(RETENTION_BATCH);
    expect((await runRetention(env, NOW)).drops_deleted).toBe(3);
    expect(main.sqlite.prepare('SELECT COUNT(*) AS n FROM drops').get()).toEqual({ n: 0 });
  });

  it('prunes usage rows older than 35 days and pull logs older than 90 days', async () => {
    main.sqlite.exec(`
      INSERT INTO usage_daily (day, metric, value) VALUES ('2026-01-01', 'worker_requests', 5), ('2099-01-01', 'worker_requests', 1);
      INSERT INTO pull_logs (drop_slug, mode_served, client_type, created_at) VALUES
        ('a', 'md-only', 'md', ${NOW - 91 * DAY}), ('a', 'md-only', 'md', ${NOW - 89 * DAY});
    `);
    const result = await runRetention(env, NOW);
    expect(result.usage_rows_pruned).toBe(1);
    expect(result.pull_logs_pruned).toBe(1);
    expect(main.sqlite.prepare('SELECT day FROM usage_daily').all()).toEqual([{ day: '2099-01-01' }]);
  });

  it('the scheduled handler runs the same retention pass', async () => {
    await replaceDrop(env, '300020', input({ 'a.js': 'gone' }), NOW);
    expireAt('300020', 1);
    await worker.scheduled({} as ScheduledController, env);
    expect(main.sqlite.prepare('SELECT COUNT(*) AS n FROM drops').get()).toEqual({ n: 0 });
    expect(shards[0]!.sqlite.prepare('SELECT COUNT(*) AS n FROM files').get()).toEqual({ n: 0 });
  });
});

describe('readers treat expired and hidden drops as not found', () => {
  it('pull preparation and the store read path', async () => {
    const main = createTestD1();
    main.migrate(MAIN_MIGRATIONS_DIR);
    const env: Env = { DB: main.binding, ASSETS: {} as Fetcher, ADMIN_KEY: 'k' };
    await replaceDrop(env, '400001', input({ 'a.js': 'x' }), NOW);
    expect((await preparePull(env, '400001')).ok).toBe(true);

    main.sqlite.prepare("UPDATE drops SET hidden = 1 WHERE slug = '400001'").run();
    const hidden = await preparePull(env, '400001');
    expect(hidden.ok).toBe(false);
    expect(hidden.ok === false && hidden.response.status).toBe(404);

    main.sqlite.prepare("UPDATE drops SET hidden = 0, expires_at = 1 WHERE slug = '400001'").run();
    expect((await preparePull(env, '400001')).ok).toBe(false);

    // The admin path still reads it, with its state.
    expect((await readDrop(env, '400001'))?.expires_at).toBe(1);
    main.close();
  });
});

describe('retention: accounts', () => {
  it('deletes expired sessions and challenges and keeps live ones', async () => {
    const t = createTestD1();
    t.migrate(MAIN_MIGRATIONS_DIR);
    t.sqlite.exec(`
      INSERT INTO users (id, display_name, created_at) VALUES ('u1', 'Ada', ${NOW});
      INSERT INTO sessions (id_hash, user_id, created_at, expires_at) VALUES
        ('old', 'u1', ${NOW - 40 * DAY}, ${NOW - 1}), ('live', 'u1', ${NOW}, ${NOW + DAY});
      INSERT INTO auth_challenges (id, challenge, kind, expires_at) VALUES
        ('stale', 'c1', 'login', ${NOW - 1}), ('fresh', 'c2', 'login', ${NOW + 300});
    `);
    const result = await runRetention({ DB: t.binding } as unknown as Env, NOW);
    expect(result.sessions_pruned).toBe(1);
    expect(result.challenges_pruned).toBe(1);
    expect(t.sqlite.prepare('SELECT id_hash FROM sessions').all()).toEqual([{ id_hash: 'live' }]);
    expect(t.sqlite.prepare('SELECT id FROM auth_challenges').all()).toEqual([{ id: 'fresh' }]);
    t.close();
  });
});
