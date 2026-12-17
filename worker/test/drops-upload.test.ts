import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createHash } from 'node:crypto';
import { handleDrops, MAX_UPLOAD_BODY_BYTES } from '../src/drops';
import { resetUsageState } from '../src/usage';
import { b64ToUtf8 } from '../src/base64';
import { createTestD1, MAIN_MIGRATIONS_DIR, type TestD1 } from './d1-sqlite';
import type { Env } from '../src/types';

const ORIGIN = 'https://termlink.example';
const URL_BASE = `${ORIGIN}/api/drops`;

let t: TestD1;

beforeEach(() => {
  resetUsageState();
  t = createTestD1();
  t.migrate(MAIN_MIGRATIONS_DIR);
});

afterEach(() => t.close());

function baseEnv(extra: Partial<Env> = {}): Env {
  return { DB: t.binding, ASSETS: {} as Fetcher, ADMIN_KEY: 'k', TURNSTILE_SECRET: 'secret', ...extra } as Env;
}

function ctx(): ExecutionContext {
  return { waitUntil: () => undefined } as unknown as ExecutionContext;
}

function post(body: unknown, headers: Record<string, string> = {}, raw?: string): Request {
  const text = raw ?? JSON.stringify(body);
  return new Request(URL_BASE, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.7', ...headers },
    body: text,
  });
}

/** Turnstile stub that records the form it received. */
function turnstile(success: boolean) {
  const calls: { url: string; form: FormData }[] = [];
  const fetchFn = async (url: string, init?: RequestInit) => {
    calls.push({ url, form: init?.body as FormData });
    return new Response(JSON.stringify({ success }), { status: 200 });
  };
  return { fetchFn, calls };
}

const GOOD = { title: 'Demo', files: [{ path: 'app.js', content: "console.log('hi');\n" }], turnstile_token: 'tok-123' };

describe('POST /api/drops (guest)', () => {
  it('creates a seven-digit guest drop and returns the delete token once', async () => {
    const ts = turnstile(true);
    const before = Math.floor(Date.now() / 1000);
    const res = await handleDrops(post(GOOD), baseEnv(), ctx(), new URL(URL_BASE), { turnstileFetch: ts.fetchFn });
    expect(res.status).toBe(201);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.code).toMatch(/^[1-9][0-9]{6}$/);
    expect(body.url).toBe(`${ORIGIN}/${body.code}`);
    expect(body.commands).toEqual({
      powershell: `irm ${ORIGIN}/${body.code} | iex`,
      sh: `curl -sL ${ORIGIN}/${body.code}/sh | sh`,
      markdown: `${ORIGIN}/${body.code}/md`,
    });
    const token = body.delete_token as string;
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const expires = body.expires_at as number;
    expect(Math.abs(expires - (before + 86400))).toBeLessThanOrEqual(5);

    const row = t.sqlite.prepare('SELECT owner_kind, owner_id, delete_token_hash, expires_at, file_count FROM drops WHERE slug = ?').get(body.code as string) as Record<string, unknown>;
    expect(row.owner_kind).toBe('guest');
    expect(row.owner_id).toBeNull();
    expect(row.file_count).toBe(1);
    expect(row.delete_token_hash).toBe(createHash('sha256').update(token).digest('hex'));
    expect(String(row.delete_token_hash)).not.toBe(token);
  });

  it('sends the secret, token and client IP to Turnstile', async () => {
    const ts = turnstile(true);
    await handleDrops(post(GOOD), baseEnv(), ctx(), new URL(URL_BASE), { turnstileFetch: ts.fetchFn });
    expect(ts.calls).toHaveLength(1);
    expect(ts.calls[0]?.url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    expect(ts.calls[0]?.form.get('secret')).toBe('secret');
    expect(ts.calls[0]?.form.get('response')).toBe('tok-123');
    expect(ts.calls[0]?.form.get('remoteip')).toBe('198.51.100.7');
  });

  it('stores the file text so a pull can read it back', async () => {
    const res = await handleDrops(post(GOOD), baseEnv(), ctx(), new URL(URL_BASE), { turnstileFetch: turnstile(true).fetchFn });
    const { code } = (await res.json()) as { code: string };
    const file = t.sqlite.prepare('SELECT filename, content_b64 FROM drop_files WHERE drop_slug = ?').get(code) as { filename: string; content_b64: string };
    expect(file.filename).toBe('app.js');
    expect(b64ToUtf8(file.content_b64)).toBe("console.log('hi');\n");
  });

  it('gives each drop its own code', async () => {
    const codes = new Set<string>();
    for (let i = 0; i < 5; i++) {
      const res = await handleDrops(post(GOOD), baseEnv(), ctx(), new URL(URL_BASE), { turnstileFetch: turnstile(true).fetchFn });
      codes.add(((await res.json()) as { code: string }).code);
    }
    expect(codes.size).toBe(5);
  });
});

describe('POST /api/drops Turnstile', () => {
  it('rejects a token Turnstile refuses, and stores nothing', async () => {
    const res = await handleDrops(post(GOOD), baseEnv(), ctx(), new URL(URL_BASE), { turnstileFetch: turnstile(false).fetchFn });
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ error: 'turnstile_failed' });
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM drops').get()).toEqual({ n: 0 });
  });

  it('rejects a missing token without calling Turnstile', async () => {
    const ts = turnstile(true);
    const { turnstile_token: _drop, ...noToken } = GOOD;
    const res = await handleDrops(post(noToken), baseEnv(), ctx(), new URL(URL_BASE), { turnstileFetch: ts.fetchFn });
    expect(res.status).toBe(403);
    expect(ts.calls).toHaveLength(0);
  });

  it('fails closed when Turnstile cannot be reached', async () => {
    const down = async () => {
      throw new Error('network');
    };
    const res = await handleDrops(post(GOOD), baseEnv(), ctx(), new URL(URL_BASE), { turnstileFetch: down });
    expect(res.status).toBe(403);
  });

  it('answers 503 uploads_not_configured with no secret and no bypass', async () => {
    const res = await handleDrops(post(GOOD), baseEnv({ TURNSTILE_SECRET: undefined }), ctx(), new URL(URL_BASE));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ error: 'uploads_not_configured' });
  });

  it('skips verification for local development when TURNSTILE_BYPASS is 1', async () => {
    const ts = turnstile(false);
    const env = baseEnv({ TURNSTILE_SECRET: undefined, TURNSTILE_BYPASS: '1' });
    const res = await handleDrops(post(GOOD), env, ctx(), new URL(URL_BASE), { turnstileFetch: ts.fetchFn });
    expect(res.status).toBe(201);
    expect(ts.calls).toHaveLength(0);
  });
});

describe('POST /api/drops limits and validation', () => {
  it('refuses a declared body over 3 MB before reading it', async () => {
    const res = await handleDrops(
      post(GOOD, { 'content-length': String(MAX_UPLOAD_BODY_BYTES + 1) }, '{}'),
      baseEnv(),
      ctx(),
      new URL(URL_BASE),
      { turnstileFetch: turnstile(true).fetchFn },
    );
    expect(res.status).toBe(413);
    expect(await res.json()).toMatchObject({ error: 'too_large' });
  });

  it('refuses an undeclared body over 3 MB', async () => {
    const huge = JSON.stringify({ files: [{ path: 'a.txt', content: 'x'.repeat(MAX_UPLOAD_BODY_BYTES + 10) }] });
    const res = await handleDrops(post(null, {}, huge), baseEnv(), ctx(), new URL(URL_BASE), { turnstileFetch: turnstile(true).fetchFn });
    expect(res.status).toBe(413);
  });

  it('caps a guest drop at 512 KB total with 413 too_large', async () => {
    const chunk = 'a'.repeat(300 * 1024);
    const body = { files: [{ path: 'a.txt', content: chunk }, { path: 'b.txt', content: chunk }], turnstile_token: 't' };
    const res = await handleDrops(post(body), baseEnv(), ctx(), new URL(URL_BASE), { turnstileFetch: turnstile(true).fetchFn });
    expect(res.status).toBe(413);
    expect(await res.json()).toMatchObject({ error: 'too_large' });
  });

  it('returns 400 invalid_request for bad JSON and bad paths', async () => {
    const bad = await handleDrops(post(null, {}, '{nope'), baseEnv(), ctx(), new URL(URL_BASE));
    expect(bad.status).toBe(400);
    expect(await bad.json()).toMatchObject({ error: 'invalid_request' });

    const path = await handleDrops(post({ files: [{ path: '../x.js', content: 'x' }], turnstile_token: 't' }), baseEnv(), ctx(), new URL(URL_BASE), { turnstileFetch: turnstile(true).fetchFn });
    expect(path.status).toBe(400);
  });

  it('answers 405 for other methods', async () => {
    const res = await handleDrops(new Request(URL_BASE, { method: 'GET' }), baseEnv(), ctx(), new URL(URL_BASE));
    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toBe('POST');
  });

  it('answers 429 JSON when the upload limiter refuses', async () => {
    const limiter = { limit: async () => ({ success: false }) } as unknown as RateLimit;
    const res = await handleDrops(post(GOOD), baseEnv({ UPLOAD_LIMITER: limiter }), ctx(), new URL(URL_BASE), { turnstileFetch: turnstile(true).fetchFn });
    expect(res.status).toBe(429);
    expect(await res.json()).toMatchObject({ error: 'rate_limited', retry_after: 60 });
  });

  it('answers 503 capacity while braked', async () => {
    const today = new Date().toISOString().slice(0, 10);
    t.sqlite.prepare("INSERT INTO usage_daily (day, metric, value) VALUES (?, 'd1_writes', 80000)").run(today);
    const res = await handleDrops(post(GOOD), baseEnv(), ctx(), new URL(URL_BASE), { turnstileFetch: turnstile(true).fetchFn });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      error: 'capacity',
      message: "Termlink has reached today's free capacity. Uploads reopen at 00:00 UTC.",
    });
  });
});
