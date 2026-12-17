import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { b64ToUtf8, utf8ToB64 } from '../src/base64';
import { contentShards, deleteDrop, readDrop, replaceDrop } from '../src/store';
import type { Env, NormalizedDropInput } from '../src/types';
import { CONTENT_MIGRATIONS_DIR, MAIN_MIGRATIONS_DIR, createTestD1, type TestD1 } from './d1-sqlite';

function input(files: Record<string, string>, title = 'T'): NormalizedDropInput {
  return {
    title,
    tags: '',
    custom_markdown: null,
    files: Object.entries(files).map(([filename, text]) => {
      const b64 = utf8ToB64(text);
      return {
        filename,
        content_b64: b64,
        size_bytes: new TextEncoder().encode(text).length,
        is_binary: 0 as const,
      };
    }),
  };
}

function shardBytes(main: TestD1): Record<number, number> {
  const rows = main.sqlite.prepare('SELECT idx, bytes FROM shards ORDER BY idx').all() as { idx: number; bytes: number }[];
  return Object.fromEntries(rows.map((r) => [r.idx, r.bytes]));
}

/** The files table of one content shard, as plain rows. */
function contentRows(t: TestD1, slug: string) {
  return t.sqlite
    .prepare('SELECT path, content, size_bytes FROM files WHERE drop_slug = ? ORDER BY path')
    .all(slug) as { path: string; content: string; size_bytes: number }[];
}

describe('store with content shards', () => {
  let main: TestD1;
  let shards: TestD1[];
  let env: Env;

  beforeEach(() => {
    main = createTestD1();
    main.migrate(MAIN_MIGRATIONS_DIR);
    shards = [1, 2, 3].map(() => {
      const t = createTestD1();
      t.migrate(CONTENT_MIGRATIONS_DIR);
      return t;
    });
    env = {
      DB: main.binding,
      ASSETS: {} as Fetcher,
      ADMIN_KEY: 'k',
      CONTENT_1: shards[0]!.binding,
      CONTENT_2: shards[1]!.binding,
      CONTENT_3: shards[2]!.binding,
    };
  });

  afterEach(() => {
    main.close();
    for (const s of shards) s.close();
  });

  it('lists only bound content shards, in index order', () => {
    expect(contentShards({ CONTENT_3: shards[2]!.binding, CONTENT_1: shards[0]!.binding }).map((s) => s.index)).toEqual([
      1, 3,
    ]);
    expect(contentShards({})).toEqual([]);
  });

  it('places a new drop on the shard with the fewest bytes, lowest index on ties', async () => {
    await replaceDrop(env, '100001', input({ 'a.js': 'x'.repeat(500) }), 1000);
    await replaceDrop(env, '100002', input({ 'b.js': 'y'.repeat(100) }), 1000);
    await replaceDrop(env, '100003', input({ 'c.js': 'z'.repeat(50) }), 1000);

    const placed = main.sqlite.prepare('SELECT slug, shard FROM drops ORDER BY slug').all() as {
      slug: string;
      shard: number;
    }[];
    expect(placed).toEqual([
      { slug: '100001', shard: 1 },
      { slug: '100002', shard: 2 },
      { slug: '100003', shard: 3 },
    ]);
    expect(shardBytes(main)).toMatchObject({ 1: 500, 2: 100, 3: 50 });

    // Shard 3 is now the emptiest, so the next drop goes there.
    await replaceDrop(env, '100004', input({ 'd.js': 'w'.repeat(10) }), 1000);
    expect(main.sqlite.prepare("SELECT shard FROM drops WHERE slug = '100004'").get()).toEqual({ shard: 3 });
  });

  it('stores UTF-8 text in the content shard, not base64', async () => {
    await replaceDrop(env, '100010', input({ 'models/User.js': 'export const é = 1;\n' }), 1000);
    expect(contentRows(shards[0]!, '100010')).toEqual([
      { path: 'models/User.js', content: 'export const é = 1;\n', size_bytes: new TextEncoder().encode('export const é = 1;\n').length },
    ]);
  });

  it('reads back the same base64 the upload carried, BOM included', async () => {
    const text = '﻿console.log(1);\n';
    await replaceDrop(env, '100020', input({ 'a.js': text }), 1000);
    const drop = await readDrop(env, '100020');
    expect(drop).not.toBeNull();
    expect(drop!.shard).toBe(1);
    expect(drop!.files).toHaveLength(1);
    expect(drop!.files[0]!.content_b64).toBe(utf8ToB64(text));
    expect(drop!.files[0]!.filename).toBe('a.js');
    expect(drop!.total_bytes).toBe(new TextEncoder().encode(text).length);
    expect(drop!.file_count).toBe(1);
  });

  it('rewrite on the same shard credits only the byte difference', async () => {
    await replaceDrop(env, '100030', input({ 'a.js': 'x'.repeat(100) }), 1000);
    await replaceDrop(env, '100030', input({ 'a.js': 'x'.repeat(40), 'b.js': 'y'.repeat(10) }), 2000);
    expect(shardBytes(main)[1]).toBe(50);
    expect(contentRows(shards[0]!, '100030').map((r) => r.path)).toEqual(['a.js', 'b.js']);
    expect(main.sqlite.prepare("SELECT created_at, updated_at FROM drops WHERE slug = '100030'").get()).toEqual({
      created_at: 1000,
      updated_at: 2000,
    });
  });

  it('moves a drop off an unbound shard onto a bound one; the old text stays in the unbound database', async () => {
    await replaceDrop(env, '100040', input({ 'a.js': 'x'.repeat(100) }), 1000);
    // Shard 1 is unbound by the operator. The next write has to leave it.
    const without1: Env = { DB: env.DB, ASSETS: env.ASSETS, ADMIN_KEY: env.ADMIN_KEY, CONTENT_2: env.CONTENT_2, CONTENT_3: env.CONTENT_3 };
    await replaceDrop(without1, '100040', input({ 'a.js': 'q'.repeat(7) }), 1500);

    expect(main.sqlite.prepare("SELECT shard FROM drops WHERE slug = '100040'").get()).toEqual({ shard: 2 });
    expect(contentRows(shards[1]!, '100040')).toHaveLength(1);
    expect(contentRows(shards[0]!, '100040')).toHaveLength(1);
    expect(shardBytes(main)).toMatchObject({ 1: 0, 2: 7 });
  });

  it('deletes content, decrements the shard, and reports missing drops', async () => {
    await replaceDrop(env, '100050', input({ 'a.js': 'hello' }), 1000);
    expect(await deleteDrop(env, '100050')).toBe(true);
    expect(contentRows(shards[0]!, '100050')).toEqual([]);
    expect(main.sqlite.prepare("SELECT COUNT(*) AS n FROM drops WHERE slug = '100050'").get()).toEqual({ n: 0 });
    expect(shardBytes(main)[1]).toBe(0);
    expect(await deleteDrop(env, '100050')).toBe(false);
  });

  it('keeps the drop unchanged when the content write fails', async () => {
    await replaceDrop(env, '100060', input({ 'a.js': 'before' }), 1000);
    const failing: Env = {
      ...env,
      CONTENT_1: { ...(shards[0]!.binding as object), batch: async () => { throw new Error('shard down'); } } as unknown as D1Database,
    };
    // The drop is on shard 1, so the rewrite targets that failing shard.
    await expect(replaceDrop(failing, '100060', input({ 'a.js': 'after' }), 2000)).rejects.toThrow('shard down');
    expect(b64ToUtf8((await readDrop(env, '100060'))!.files[0]!.content_b64)).toBe('before');
  });

  it('removes new content when the metadata write fails, so no row points at missing text', async () => {
    const failingMain = {
      ...main.binding,
      prepare: main.binding.prepare.bind(main.binding),
      batch: async (stmts: { _pending?: { sql: string } }[]) => {
        if (stmts.some((s) => s._pending?.sql.startsWith('INSERT INTO drops'))) throw new Error('meta down');
        return main.binding.batch(stmts as never);
      },
    } as unknown as D1Database;
    const failing: Env = { ...env, DB: failingMain };

    await expect(replaceDrop(failing, '100070', input({ 'a.js': 'orphan?' }), 1000)).rejects.toThrow('meta down');
    expect(contentRows(shards[0]!, '100070')).toEqual([]);
    expect(main.sqlite.prepare("SELECT COUNT(*) AS n FROM drops WHERE slug = '100070'").get()).toEqual({ n: 0 });
  });
});

describe('store legacy shard 0', () => {
  it('writes base64 rows to drop_files when no content shard is bound', async () => {
    const main = createTestD1();
    main.migrate(MAIN_MIGRATIONS_DIR);
    const env: Env = { DB: main.binding, ASSETS: {} as Fetcher, ADMIN_KEY: 'k' };

    await replaceDrop(env, '200001', input({ 'a.js': 'legacy' }), 1000);
    const rows = main.sqlite.prepare('SELECT filename, content_b64 FROM drop_files').all() as Record<string, string>[];
    expect(rows).toEqual([{ filename: 'a.js', content_b64: utf8ToB64('legacy') }]);
    expect(main.sqlite.prepare("SELECT shard, total_bytes, file_count FROM drops WHERE slug = '200001'").get()).toEqual({
      shard: 0,
      total_bytes: 6,
      file_count: 1,
    });

    const drop = await readDrop(env, '200001');
    expect(drop!.files[0]!.filename).toBe('a.js');
    expect(await deleteDrop(env, '200001')).toBe(true);
    expect(main.sqlite.prepare('SELECT COUNT(*) AS n FROM drop_files').get()).toEqual({ n: 0 });
    main.close();
  });

  it('still reads a legacy drop after content shards are bound, and moves it on rewrite', async () => {
    const main = createTestD1();
    main.migrate(MAIN_MIGRATIONS_DIR);
    const c1 = createTestD1();
    c1.migrate(CONTENT_MIGRATIONS_DIR);
    const legacyEnv: Env = { DB: main.binding, ASSETS: {} as Fetcher, ADMIN_KEY: 'k' };
    await replaceDrop(legacyEnv, '200002', input({ 'a.js': 'old' }), 1000);

    const env: Env = { ...legacyEnv, CONTENT_1: c1.binding };
    expect(b64ToUtf8((await readDrop(env, '200002'))!.files[0]!.content_b64)).toBe('old');

    await replaceDrop(env, '200002', input({ 'a.js': 'new' }), 2000);
    expect(main.sqlite.prepare('SELECT COUNT(*) AS n FROM drop_files').get()).toEqual({ n: 0 });
    expect(b64ToUtf8((await readDrop(env, '200002'))!.files[0]!.content_b64)).toBe('new');
    main.close();
    c1.close();
  });
});
