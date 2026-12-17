import { describe, it, expect } from 'vitest';
import { handlePublic } from '../src/public';
import type { Env } from '../src/types';

const DROP_ROWS = [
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

/** D1 double answering the settings and drop-summary reads used by the list route. */
function fakeEnv(publicPulls: string): Env {
  const db = {
    prepare(sql: string) {
      const stmt = {
        bind() {
          return stmt;
        },
        async all() {
          if (sql.includes('FROM settings')) {
            return {
              results: [
                { key: 'dynamic_write_enabled', value: '0' },
                { key: 'public_pulls_enabled', value: publicPulls },
              ],
            };
          }
          if (sql.includes('FROM drops d')) return { results: DROP_ROWS };
          return { results: [] };
        },
      };
      return stmt;
    },
  };
  return { DB: db, ADMIN_KEY: 'k' } as unknown as Env;
}

const CTX = { waitUntil() {}, passThroughOnException() {} } as unknown as ExecutionContext;

function call(path: string, env: Env, init: RequestInit = {}): Promise<Response> {
  const url = new URL(`https://example.test${path}`);
  return handlePublic(new Request(url, init), env, CTX, url);
}

describe('GET /api/public/drops', () => {
  it('lists drops with only the public fields', async () => {
    const res = await call('/api/public/drops', fakeEnv('1'));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(await res.json()).toEqual({
      drops: [{ slug: 'smoke-test', title: 'Smoke test', tags: 'js', file_count: 2, updated_at: 1765000000 }],
    });
  });

  it('returns the pause response when public pulls are disabled', async () => {
    const res = await call('/api/public/drops', fakeEnv('0'));
    expect(res.status).toBe(503);
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(res.headers.get('retry-after')).toBe('300');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.text()).toBe('Transfers paused by host.\n');
  });

  it('ignores query parameters', async () => {
    const res = await call('/api/public/drops?dynamic=1&files=1', fakeEnv('1'));
    expect(res.status).toBe(200);
    expect(Object.keys((await res.json()) as object)).toEqual(['drops']);
  });

  it('rejects non-GET methods with 405 and an Allow header', async () => {
    const res = await call('/api/public/drops', fakeEnv('1'), { method: 'POST' });
    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toBe('GET');
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
  });

  it('returns a JSON 404 for an unknown public path', async () => {
    const res = await call('/api/public/nope', fakeEnv('1'));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'not found' });
  });
});
