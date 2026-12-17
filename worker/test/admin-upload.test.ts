import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { handleDrops } from '../src/drops';
import { resetUsageState, utcDay } from '../src/usage';
import { createTestD1, MAIN_MIGRATIONS_DIR, type TestD1 } from './d1-sqlite';
import type { Env } from '../src/types';

const ORIGIN = 'https://termlink.example';
const ADMIN = 'admin-test-key';
const IP = { 'cf-connecting-ip': '198.51.100.77' };
const ctx = { waitUntil: () => undefined } as unknown as ExecutionContext;
const failTurnstile = async () => new Response(JSON.stringify({ success: false }));

let t: TestD1;

beforeEach(() => {
  resetUsageState();
  t = createTestD1();
  t.migrate(MAIN_MIGRATIONS_DIR);
});
afterEach(() => t.close());

function env(extra: Partial<Env> = {}): Env {
  return { DB: t.binding, ASSETS: {} as Fetcher, ADMIN_KEY: ADMIN, TURNSTILE_SECRET: 'secret', ...extra } as Env;
}

function upload(headers: Record<string, string>, body: unknown = { files: [{ path: 'app.js', content: 'x\n' }] }, e = env()) {
  const url = `${ORIGIN}/api/drops`;
  return handleDrops(
    new Request(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...IP, ...headers },
      body: JSON.stringify(body),
    }),
    e,
    ctx,
    new URL(url),
    { turnstileFetch: failTurnstile },
  );
}

const adminAuth = { authorization: `Bearer ${ADMIN}` };

describe('admin key on POST /api/drops', () => {
  it('skips Turnstile and stores an admin drop by default', async () => {
    const res = await upload(adminAuth);
    expect(res.status).toBe(201);
    const body = (await res.json()) as { code: string; delete_token?: string };
    expect(body.delete_token).toBeUndefined();
    const row = t.sqlite.prepare('SELECT owner_kind FROM drops WHERE slug = ?').get(body.code) as { owner_kind: string };
    expect(row.owner_kind).toBe('admin');
  });

  it('stores as guest with X-Termlink-Tier: guest and returns a delete token', async () => {
    const res = await upload({ ...adminAuth, 'x-termlink-tier': 'guest' });
    expect(res.status).toBe(201);
    const body = (await res.json()) as { code: string; delete_token?: string };
    expect(typeof body.delete_token).toBe('string');
    const row = t.sqlite.prepare('SELECT owner_kind FROM drops WHERE slug = ?').get(body.code) as { owner_kind: string };
    expect(row.owner_kind).toBe('guest');
  });

  it('stores as user with X-Termlink-Tier: user, with no delete token', async () => {
    const res = await upload({ ...adminAuth, 'x-termlink-tier': 'USER ' });
    expect(res.status).toBe(201);
    const body = (await res.json()) as { code: string; delete_token?: string };
    expect(body.delete_token).toBeUndefined();
    const row = t.sqlite.prepare('SELECT owner_kind FROM drops WHERE slug = ?').get(body.code) as { owner_kind: string };
    expect(row.owner_kind).toBe('user');
  });

  it('refuses an unknown X-Termlink-Tier value', async () => {
    const res = await upload({ ...adminAuth, 'x-termlink-tier': 'root' });
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toBe('invalid_request');
  });

  it('bypasses the capacity brake that refuses everyone else', async () => {
    t.sqlite
      .prepare('INSERT INTO usage_daily (day, metric, value) VALUES (?, ?, ?)')
      .run(utcDay(Date.now()), 'worker_requests', 90_000);

    const refused = await upload({ 'x-termlink-tier': 'guest' }, undefined, env({ TURNSTILE_BYPASS: '1', TURNSTILE_SECRET: '' }));
    expect(refused.status).toBe(503);

    const admitted = await upload(adminAuth, undefined, env());
    expect(admitted.status).toBe(201);
  });
});

describe('without the admin key', () => {
  it('ignores X-Termlink-Tier and still requires Turnstile', async () => {
    const res = await upload({ 'x-termlink-tier': 'admin', authorization: 'Bearer wrong' });
    expect(res.status).toBe(403);
    expect(((await res.json()) as { error: string }).error).toBe('turnstile_failed');
    const count = t.sqlite.prepare('SELECT COUNT(*) AS n FROM drops').get() as { n: number };
    expect(count.n).toBe(0);
  });

  it('stores a guest drop when Turnstile passes, whatever the tier header says', async () => {
    const ok = async () => new Response(JSON.stringify({ success: true }));
    const url = `${ORIGIN}/api/drops`;
    const res = await handleDrops(
      new Request(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...IP, 'x-termlink-tier': 'admin' },
        body: JSON.stringify({ files: [{ path: 'app.js', content: 'x\n' }], turnstile_token: 't' }),
      }),
      env(),
      ctx,
      new URL(url),
      { turnstileFetch: ok },
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as { code: string; delete_token?: string };
    expect(typeof body.delete_token).toBe('string');
    const row = t.sqlite.prepare('SELECT owner_kind FROM drops WHERE slug = ?').get(body.code) as { owner_kind: string };
    expect(row.owner_kind).toBe('guest');
  });
});
