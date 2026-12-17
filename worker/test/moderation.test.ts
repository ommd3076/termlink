import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { handleAdmin } from '../src/admin';
import { handlePsMenu, handleShMenu } from '../src/pulls';
import { preparePull } from '../src/pull';
import { replaceDrop } from '../src/store';
import { utf8ToB64 } from '../src/base64';
import type { Env, NormalizedDropInput } from '../src/types';
import { MAIN_MIGRATIONS_DIR, createTestD1, type TestD1 } from './d1-sqlite';

const DAY = 86400;
const ORIGIN = 'https://termlink.example';

function input(title: string): NormalizedDropInput {
  const text = 'x';
  return {
    title,
    tags: '',
    custom_markdown: null,
    files: [{ filename: 'a.js', content_b64: utf8ToB64(text), size_bytes: 1, is_binary: 0 }],
  };
}

function call(env: Env, method: string, path: string, body?: unknown, auth = true): Promise<Response> {
  const headers: Record<string, string> = {};
  if (auth) headers.authorization = 'Bearer k';
  if (body !== undefined) headers['content-type'] = 'application/json';
  const url = new URL(path, ORIGIN);
  return handleAdmin(
    new Request(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }),
    env,
    url,
  );
}

describe('admin moderation API', () => {
  let t: TestD1;
  let env: Env;
  const now = Math.floor(Date.now() / 1000);

  beforeEach(async () => {
    t = createTestD1();
    t.migrate(MAIN_MIGRATIONS_DIR);
    env = { DB: t.binding, ASSETS: {} as Fetcher, ADMIN_KEY: 'k' };
    await replaceDrop(env, '500001', input('Visible'), now);
    await replaceDrop(env, '500002', input('Hidden later'), now);
    await replaceDrop(env, '500003', input('Forever'), now);
  });

  afterEach(() => t.close());

  it('requires the admin key for every moderation route', async () => {
    expect((await call(env, 'GET', '/api/admin/reports', undefined, false)).status).toBe(401);
    expect((await call(env, 'PATCH', '/api/admin/drops/500001', { hidden: true }, false)).status).toBe(401);
    expect((await call(env, 'DELETE', '/api/admin/reports/1', undefined, false)).status).toBe(401);
  });

  it('PATCH hidden removes the drop from pulls and menus without deleting it', async () => {
    const res = await call(env, 'PATCH', '/api/admin/drops/500002', { hidden: true });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { drop: { hidden: boolean; expires_at: number } };
    expect(body.drop.hidden).toBe(true);
    // Hiding leaves the expiry alone.
    expect(body.drop.expires_at).toBeGreaterThan(now);

    const pull = await preparePull(env, '500002');
    expect(pull.ok).toBe(false);

    const menu = await (await handleShMenu(env, ORIGIN)).text();
    expect(menu).toContain('500001');
    expect(menu).not.toContain('500002');
    expect(menu).toContain('500003');
  });

  it('PATCH keep_forever clears the expiry, and clearing it restarts the 20-day clock', async () => {
    let body = (await (await call(env, 'PATCH', '/api/admin/drops/500001', { keep_forever: true })).json()) as {
      drop: { keep_forever: boolean; expires_at: number | null };
    };
    expect(body.drop.keep_forever).toBe(true);
    expect(body.drop.expires_at).toBeNull();

    body = (await (await call(env, 'PATCH', '/api/admin/drops/500001', { keep_forever: false })).json()) as typeof body;
    expect(body.drop.keep_forever).toBe(false);
    expect(body.drop.expires_at).toBeGreaterThanOrEqual(now + 20 * DAY - 5);
  });

  it('rejects bad flags, empty patches and unknown drops', async () => {
    expect((await call(env, 'PATCH', '/api/admin/drops/500001', { hidden: 'yes' })).status).toBe(400);
    expect((await call(env, 'PATCH', '/api/admin/drops/500001', { title: 'nope' })).status).toBe(400);
    expect((await call(env, 'PATCH', '/api/admin/drops/500001', [])).status).toBe(400);
    expect((await call(env, 'PATCH', '/api/admin/drops/999999', { hidden: true })).status).toBe(404);
    // The ignored key did not change the title.
    expect(t.sqlite.prepare("SELECT title FROM drops WHERE slug = '500001'").get()).toEqual({ title: 'Visible' });
  });

  it('lists reports with counts on each drop, then dismisses one', async () => {
    t.sqlite.exec(`
      INSERT INTO reports (drop_slug, reason, ip_hash, created_at) VALUES
        ('500001', 'spam', 'hash-a', ${now - 5}), ('500001', 'malware', 'hash-b', ${now - 1});
    `);

    const list = (await (await call(env, 'GET', '/api/admin/reports')).json()) as {
      reports: Record<string, unknown>[];
    };
    expect(list.reports).toHaveLength(2);
    expect(list.reports[0]).toEqual({ id: expect.any(Number), drop_slug: '500001', reason: 'malware', created_at: now - 1 });
    expect(JSON.stringify(list)).not.toContain('hash-');

    const drops = (await (await call(env, 'GET', '/api/admin/drops')).json()) as {
      drops: { slug: string; report_count: number }[];
    };
    expect(drops.drops.find((d) => d.slug === '500001')?.report_count).toBe(2);

    const id = (list.reports[0] as { id: number }).id;
    expect((await call(env, 'DELETE', `/api/admin/reports/${id}`)).status).toBe(200);
    expect((await call(env, 'DELETE', `/api/admin/reports/${id}`)).status).toBe(404);
    expect((await call(env, 'DELETE', '/api/admin/reports/abc')).status).toBe(400);
    expect((await call(env, 'POST', '/api/admin/reports')).status).toBe(405);
  });

  it('admin list items carry owner, timestamps, flags and report count', async () => {
    await call(env, 'PATCH', '/api/admin/drops/500003', { keep_forever: true });
    const list = (await (await call(env, 'GET', '/api/admin/drops')).json()) as { drops: Record<string, unknown>[] };
    const forever = list.drops.find((d) => d.slug === '500003');
    expect(forever).toEqual({
      slug: '500003',
      title: 'Forever',
      tags: '',
      updated_at: now,
      file_count: 1,
      total_bytes: 1,
      has_custom_markdown: false,
      pull_count: 0,
      owner_kind: 'admin',
      created_at: now,
      expires_at: null,
      keep_forever: true,
      hidden: false,
      report_count: 0,
    });
  });

  it('keeps the pull menu to admin, visible, unexpired drops', async () => {
    t.sqlite.prepare("UPDATE drops SET owner_kind = 'guest' WHERE slug = '500001'").run();
    t.sqlite.prepare("UPDATE drops SET expires_at = 1 WHERE slug = '500003'").run();
    const menu = await (await handlePsMenu(env, ORIGIN)).text();
    expect(menu).not.toContain('500001');
    expect(menu).toContain('500002');
    expect(menu).not.toContain('500003');
  });
});
