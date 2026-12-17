import { describe, it, expect } from 'vitest';
import { handlePublic } from '../src/public';
import { b64ToUtf8, utf8ToB64 } from '../src/base64';
import type { Env } from '../src/types';

const APP_JS = "console.log('hi');\n";
const USERS_JS = 'export const users = [];\n';

const DROP_ROW = {
  slug: 'smoke-test',
  title: 'Smoke test',
  tags: 'js',
  custom_markdown: null,
  updated_at: 1765000000,
};
const FILE_ROWS = [
  { filename: 'app.js', content_b64: utf8ToB64(APP_JS), size_bytes: APP_JS.length, is_binary: 0 },
  { filename: 'users.js', content_b64: utf8ToB64(USERS_JS), size_bytes: USERS_JS.length, is_binary: 0 },
];
const SUMMARY_ROWS = [
  {
    slug: 'smoke-test',
    title: 'Smoke test',
    tags: 'js',
    updated_at: 1765000000,
    file_count: 2,
    total_bytes: 44,
    has_custom_markdown: 0,
    pull_count: 3,
  },
];

interface FakeOptions {
  publicPulls?: string;
  dynamic?: string;
  dropExists?: boolean;
  pullLogs?: unknown[][];
  failLog?: boolean;
}

/** D1 double answering the reads and the pull-log insert used by the public routes. */
function fakeEnv(opts: FakeOptions = {}): Env {
  const dropExists = opts.dropExists ?? true;
  const db = {
    prepare(sql: string) {
      const stmt = {
        bind(...args: unknown[]) {
          bound = args;
          return stmt;
        },
        async all() {
          if (sql.includes('FROM settings')) {
            return {
              results: [
                { key: 'dynamic_write_enabled', value: opts.dynamic ?? '0' },
                { key: 'public_pulls_enabled', value: opts.publicPulls ?? '1' },
              ],
            };
          }
          if (sql.includes('FROM drops d')) return { results: SUMMARY_ROWS };
          if (sql.includes('FROM drop_files')) return { results: dropExists ? FILE_ROWS : [] };
          return { results: [] };
        },
        async first() {
          if (sql.includes('FROM drops WHERE')) return dropExists ? DROP_ROW : null;
          return null;
        },
        async run() {
          if (opts.failLog) throw new Error('d1 down');
          opts.pullLogs?.push(bound);
          return { meta: { changes: 1 } };
        },
      };
      let bound: unknown[] = [];
      return stmt;
    },
  };
  return { DB: db, ADMIN_KEY: 'k' } as unknown as Env;
}

function ctxCollecting(): { ctx: ExecutionContext; pending: Promise<unknown>[] } {
  const pending: Promise<unknown>[] = [];
  const ctx = {
    waitUntil(p: Promise<unknown>) {
      pending.push(p);
    },
    passThroughOnException() {},
  } as unknown as ExecutionContext;
  return { ctx, pending };
}

function call(
  path: string,
  env: Env,
  init: RequestInit = {},
  ctx: ExecutionContext = ctxCollecting().ctx,
): Promise<Response> {
  const url = new URL(`https://example.test${path}`);
  return handlePublic(new Request(url, init), env, ctx, url);
}

describe('GET /api/public/drops', () => {
  it('lists drops with only the public fields', async () => {
    const res = await call('/api/public/drops', fakeEnv());
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(await res.json()).toEqual({
      drops: [{ slug: 'smoke-test', title: 'Smoke test', tags: 'js', file_count: 2, updated_at: 1765000000 }],
    });
  });

  it('returns the pause response when public pulls are disabled', async () => {
    const res = await call('/api/public/drops', fakeEnv({ publicPulls: '0' }));
    expect(res.status).toBe(503);
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(res.headers.get('retry-after')).toBe('300');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.text()).toBe('Transfers paused by host.\n');
  });

  it('ignores query parameters', async () => {
    const res = await call('/api/public/drops?dynamic=1&files=1', fakeEnv());
    expect(res.status).toBe(200);
    expect(Object.keys((await res.json()) as object)).toEqual(['drops']);
  });

  it('rejects non-GET methods with 405 and an Allow header', async () => {
    const res = await call('/api/public/drops', fakeEnv(), { method: 'POST' });
    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toBe('GET');
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
  });

  it('returns a JSON 404 for an unknown public path', async () => {
    const res = await call('/api/public/nope', fakeEnv());
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'not found' });
  });
});

describe('GET /api/public/drops/:slug', () => {
  it('md-only: returns the payload without a files key and logs an api pull', async () => {
    const logs: unknown[][] = [];
    const { ctx, pending } = ctxCollecting();
    const res = await call('/api/public/drops/smoke-test', fakeEnv({ pullLogs: logs }), {}, ctx);
    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    const text = await res.text();
    expect(text).not.toContain('"files"');
    const body = JSON.parse(text) as Record<string, unknown>;
    expect(body.mode).toBe('md-only');
    expect(body.markdown_filename).toBe('smoke-test.md');
    expect(b64ToUtf8(body.markdown_b64 as string)).toContain('## app.js');

    await Promise.all(pending);
    expect(logs).toEqual([['smoke-test', 'md-only', 'api']].map((r) => [r[0], r[1], r[2], expect.any(Number)]));
  });

  it('md-only: query parameters cannot force files out', async () => {
    const res = await call('/api/public/drops/smoke-test?dynamic=1&files=1', fakeEnv());
    expect(res.status).toBe(200);
    expect(await res.text()).not.toContain('"files"');
  });

  it('dynamic: returns both files byte-for-byte', async () => {
    const res = await call('/api/public/drops/smoke-test', fakeEnv({ dynamic: '1' }));
    const body = (await res.json()) as { mode: string; files: { filename: string; content_b64: string }[] };
    expect(body.mode).toBe('dynamic-write');
    expect(body.files.map((f) => f.filename)).toEqual(['app.js', 'users.js']);
    expect(b64ToUtf8(body.files[0]!.content_b64)).toBe(APP_JS);
    expect(b64ToUtf8(body.files[1]!.content_b64)).toBe(USERS_JS);
  });

  it('paused: returns the 503 text response', async () => {
    const res = await call('/api/public/drops/smoke-test', fakeEnv({ publicPulls: '0' }));
    expect(res.status).toBe(503);
    expect(res.headers.get('retry-after')).toBe('300');
    expect(await res.text()).toBe('Transfers paused by host.\n');
  });

  it('returns a JSON 404 for a missing drop or invalid slug', async () => {
    const missing = await call('/api/public/drops/smoke-test', fakeEnv({ dropExists: false }));
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ error: 'not found' });

    const invalid = await call('/api/public/drops/Bad_Slug', fakeEnv());
    expect(invalid.status).toBe(404);
    expect(await invalid.json()).toEqual({ error: 'not found' });
  });

  it('returns 404 for an undecodable slug', async () => {
    const res = await call('/api/public/drops/%E0%A4%A', fakeEnv());
    expect(res.status).toBe(404);
  });

  it('rejects non-GET methods', async () => {
    const res = await call('/api/public/drops/smoke-test', fakeEnv(), { method: 'DELETE' });
    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toBe('GET');
  });

  it('does not fail the response when the pull log write fails', async () => {
    const { ctx, pending } = ctxCollecting();
    const res = await call('/api/public/drops/smoke-test', fakeEnv({ failLog: true }), {}, ctx);
    expect(res.status).toBe(200);
    await expect(Promise.all(pending)).resolves.toBeDefined();
  });
});
