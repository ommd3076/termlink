import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import worker from '../src/index';
import { handleDrops } from '../src/drops';
import { handleStatus } from '../src/status';
import { resetUsageState } from '../src/usage';
import { createTestD1, MAIN_MIGRATIONS_DIR, type TestD1 } from './d1-sqlite';
import type { Env } from '../src/types';

const ORIGIN = 'https://termlink.example';
let t: TestD1;

beforeEach(() => {
  resetUsageState();
  t = createTestD1();
  t.migrate(MAIN_MIGRATIONS_DIR);
});
afterEach(() => t.close());

function env(extra: Partial<Env> = {}): Env {
  return { DB: t.binding, ASSETS: {} as Fetcher, ADMIN_KEY: 'k', TURNSTILE_SECRET: 'secret', ...extra } as Env;
}
const ctx = { waitUntil: () => undefined } as unknown as ExecutionContext;
const ok = async () => new Response(JSON.stringify({ success: true }));
const IP = { 'cf-connecting-ip': '198.51.100.9' };

async function create(files = [{ path: 'models/User.js', content: 'export const u = 1;\n' }]): Promise<{ code: string; delete_token: string }> {
  const res = await handleDrops(
    new Request(`${ORIGIN}/api/drops`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...IP },
      body: JSON.stringify({ files, turnstile_token: 't' }),
    }),
    env(),
    ctx,
    new URL(`${ORIGIN}/api/drops`),
    { turnstileFetch: ok },
  );
  expect(res.status).toBe(201);
  return (await res.json()) as { code: string; delete_token: string };
}

function get(code: string, headers: Record<string, string> = IP, e = env()) {
  return handleDrops(new Request(`${ORIGIN}/api/drops/${code}`, { headers }), e, ctx, new URL(`${ORIGIN}/api/drops/${code}`));
}

function del(code: string, token?: string) {
  const headers: Record<string, string> = { ...IP };
  if (token !== undefined) headers['x-delete-token'] = token;
  return handleDrops(new Request(`${ORIGIN}/api/drops/${code}`, { method: 'DELETE', headers }), env(), ctx, new URL(`${ORIGIN}/api/drops/${code}`));
}

function report(code: string, body: unknown, headers: Record<string, string> = IP, e = env()) {
  return handleDrops(
    new Request(`${ORIGIN}/api/drops/${code}/report`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }),
    e,
    ctx,
    new URL(`${ORIGIN}/api/drops/${code}/report`),
  );
}

describe('GET /api/drops/:code', () => {
  it('returns the files with path, size, language and content, privately', async () => {
    const { code } = await create();
    const res = await get(code);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toMatchObject({ code, owner_kind: 'guest', total_bytes: 20 });
    expect(body.files).toEqual([{ path: 'models/User.js', size: 20, language: 'javascript', content: 'export const u = 1;\n' }]);
    expect(typeof body.expires_at).toBe('number');
  });

  it('returns markdown null for a drop with files and no custom markdown', async () => {
    const { code } = await create();
    const body = (await (await get(code)).json()) as Record<string, unknown>;
    expect(body.markdown).toBeNull();
  });

  it('returns a Markdown-only drop with its text, no files, and the text in total_bytes', async () => {
    const { code } = await create();
    const markdown = '# Notes\n\nCafé ✓\n';
    t.sqlite.prepare('UPDATE drops SET custom_markdown = ?, total_bytes = 0 WHERE slug = ?').run(markdown, code);
    t.sqlite.prepare('DELETE FROM drop_files WHERE drop_slug = ?').run(code);
    const res = await get(code);
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.markdown).toBe(markdown);
    expect(body.files).toEqual([]);
    expect(body.total_bytes).toBe(new TextEncoder().encode(markdown).byteLength);
  });

  it('adds the Markdown bytes to the file bytes for a drop with both', async () => {
    const { code } = await create();
    const markdown = '# Both\n';
    t.sqlite.prepare('UPDATE drops SET custom_markdown = ? WHERE slug = ?').run(markdown, code);
    const body = (await (await get(code)).json()) as Record<string, unknown>;
    expect(body.markdown).toBe(markdown);
    expect(body.total_bytes).toBe(20 + markdown.length);
    expect((body.files as unknown[]).length).toBe(1);
  });

  it('answers 404 for missing, expired and hidden drops alike', async () => {
    const { code } = await create();
    expect((await get('1234567')).status).toBe(404);

    t.sqlite.prepare('UPDATE drops SET expires_at = 1 WHERE slug = ?').run(code);
    const expired = await get(code);
    expect(expired.status).toBe(404);

    t.sqlite.prepare('UPDATE drops SET expires_at = ?, hidden = 1 WHERE slug = ?').run(Math.floor(Date.now() / 1000) + 9999, code);
    expect((await get(code)).status).toBe(404);
  });

  it('is throttled by the API limiter', async () => {
    const { code } = await create();
    const limiter = { limit: async () => ({ success: false }) } as unknown as RateLimit;
    const res = await get(code, IP, env({ API_LIMITER: limiter }));
    expect(res.status).toBe(429);
  });
});

describe('DELETE /api/drops/:code', () => {
  it('deletes a guest drop with its delete token', async () => {
    const { code, delete_token } = await create();
    expect((await del(code, delete_token)).status).toBe(204);
    expect((await get(code)).status).toBe(404);
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM drop_files WHERE drop_slug = ?').get(code)).toEqual({ n: 0 });
  });

  it('refuses a wrong or missing token, and a token for another drop', async () => {
    const a = await create();
    const b = await create([{ path: 'b.txt', content: 'b' }]);
    expect((await del(a.code)).status).toBe(403);
    expect((await del(a.code, 'nope')).status).toBe(403);
    expect((await del(a.code, b.delete_token)).status).toBe(403);
    expect((await get(a.code)).status).toBe(200);
  });

  it('answers 404 for a missing drop', async () => {
    expect((await del('1234567', 'anything')).status).toBe(404);
  });
});

describe('POST /api/drops/:code/report', () => {
  it('accepts a report with 202 and stores only a salted IP hash', async () => {
    const { code } = await create();
    const res = await report(code, { reason: '  spam  ' });
    expect(res.status).toBe(202);
    const row = t.sqlite.prepare('SELECT drop_slug, reason, ip_hash FROM reports').get() as { drop_slug: string; reason: string; ip_hash: string };
    expect(row).toMatchObject({ drop_slug: code, reason: 'spam' });
    expect(row.ip_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(row.ip_hash).not.toContain('198.51.100.9');
  });

  it('silently ignores reports beyond five per IP per drop', async () => {
    const { code } = await create();
    for (let i = 0; i < 8; i++) {
      expect((await report(code, { reason: `r${i}` })).status).toBe(202);
    }
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM reports WHERE drop_slug = ?').get(code)).toEqual({ n: 5 });

    const other = await report(code, { reason: 'from another ip' }, { 'cf-connecting-ip': '203.0.113.1' });
    expect(other.status).toBe(202);
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM reports WHERE drop_slug = ?').get(code)).toEqual({ n: 6 });
  });

  it('validates the reason length', async () => {
    const { code } = await create();
    expect((await report(code, { reason: '' })).status).toBe(400);
    expect((await report(code, { reason: '   ' })).status).toBe(400);
    expect((await report(code, { reason: 'x'.repeat(501) })).status).toBe(400);
    expect((await report(code, {})).status).toBe(400);
    expect((await report(code, { reason: 'x'.repeat(500) })).status).toBe(202);
  });

  it('answers 404 for a missing drop', async () => {
    expect((await report('1234567', { reason: 'x' })).status).toBe(404);
  });
});

describe('GET /api/status', () => {
  const status = (e = env(), method = 'GET') =>
    handleStatus(new Request(`${ORIGIN}/api/status`, { method, headers: IP }), e);

  it('describes the uploads, limits and site key', async () => {
    const res = await status(env({ TURNSTILE_SITE_KEY: '1x00000000000000000000AA' }));
    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
    expect(await res.json()).toEqual({
      uploads_open: true,
      level: 'ok',
      turnstile_site_key: '1x00000000000000000000AA',
      limits: {
        guest: { max_bytes: 524288, max_files: 20, ttl_hours: 24 },
        user: { max_bytes: 2097152, max_files: 50, ttl_hours: 168 },
      },
      signed_in: false,
    });
  });

  it('closes uploads and explains the capacity brake', async () => {
    const today = new Date().toISOString().slice(0, 10);
    t.sqlite.prepare("INSERT INTO usage_daily (day, metric, value) VALUES (?, 'worker_requests', 80000)").run(today);
    const body = (await (await status(env({ TURNSTILE_SITE_KEY: 'k' }))).json()) as Record<string, unknown>;
    expect(body).toMatchObject({ uploads_open: false, level: 'brake' });
    expect(body.message).toBe("Termlink has reached today's free capacity. Uploads reopen at 00:00 UTC.");
  });

  it('closes uploads when Turnstile is not configured', async () => {
    const body = (await (await status(env({ TURNSTILE_SECRET: undefined }))).json()) as Record<string, unknown>;
    expect(body.uploads_open).toBe(false);
  });

  it('rejects non-GET requests', async () => {
    expect((await status(env(), 'POST')).status).toBe(405);
  });
});

describe('worker routing for the new API', () => {
  it('serves /api/status through the Worker and never sends CORS headers', async () => {
    const res = await worker.fetch(new Request(`${ORIGIN}/api/status`, { headers: IP }), env({ ASSETS: {} as Fetcher }), ctx);
    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });
});
