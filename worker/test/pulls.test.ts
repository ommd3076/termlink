import { describe, it, expect } from 'vitest';
import { handleMd, handlePsMenu, handlePsPull, handleShMenu, handleShPull } from '../src/pulls';
import { utf8ToB64 } from '../src/base64';
import { resolveBundle } from '../src/markdown';
import type { Env } from '../src/types';

const APP_JS = "console.log('hi');\n";
const USERS_JS = 'export const users = [];\n';
const ORIGIN = 'https://termlink.example';

const DROP_ROW = { slug: 'smoke-test', title: 'Smoke test', tags: 'js', custom_markdown: null, updated_at: 1 };
const FILE_ROWS: { filename: string; content_b64: string; size_bytes: number; is_binary: 0 | 1 }[] = [
  { filename: 'app.js', content_b64: utf8ToB64(APP_JS), size_bytes: APP_JS.length, is_binary: 0 as const },
  { filename: 'users.js', content_b64: utf8ToB64(USERS_JS), size_bytes: USERS_JS.length, is_binary: 0 as const },
];
const SUMMARY_ROW = {
  slug: 'smoke-test',
  title: 'Smoke test',
  tags: 'js',
  updated_at: 1,
  file_count: 2,
  total_bytes: 44,
  has_custom_markdown: 0,
  pull_count: 0,
};

interface FakeOptions {
  publicPulls?: string;
  dynamic?: string;
  dropExists?: boolean;
}

/** D1 double for the reads and the pull-log insert used by the pull routes. */
function fakeEnv(opts: FakeOptions = {}) {
  const logs: unknown[][] = [];
  const db = {
    prepare(sql: string) {
      let args: unknown[] = [];
      const stmt = {
        bind(...a: unknown[]) {
          args = a;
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
          if (sql.includes('FROM drops d')) return { results: [SUMMARY_ROW] };
          if (sql.includes('FROM drop_files')) return { results: FILE_ROWS };
          return { results: [] };
        },
        async first() {
          if (sql.includes('FROM drops WHERE')) {
            return opts.dropExists === false ? null : DROP_ROW;
          }
          return null;
        },
        async run() {
          if (sql.includes('INSERT INTO pull_logs')) logs.push(args);
          return { meta: { changes: 1 } };
        },
      };
      return stmt;
    },
  } as unknown as D1Database;

  const env: Env = { DB: db, ASSETS: {} as Fetcher, ADMIN_KEY: 'k' };
  const waits: Promise<unknown>[] = [];
  const ctx = { waitUntil: (p: Promise<unknown>) => waits.push(p) } as unknown as ExecutionContext;
  return {
    env,
    ctx,
    logs,
    flush: async () => {
      await Promise.all(waits);
    },
  };
}

describe('handleMd', () => {
  it('serves the combined bundle as a markdown download with no-store caching', async () => {
    const { env, ctx, flush } = fakeEnv();
    const res = await handleMd(env, ctx, 'smoke-test');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
    expect(res.headers.get('content-disposition')).toBe('attachment; filename="smoke-test.md"');
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = await res.text();
    expect(body).toBe(resolveBundle({ ...DROP_ROW, files: FILE_ROWS }));
    await flush();
  });

  it('stays md-only and logs client md even when dynamic write is on', async () => {
    const { env, ctx, logs, flush } = fakeEnv({ dynamic: '1' });
    const res = await handleMd(env, ctx, 'smoke-test');
    expect(await res.text()).not.toContain(utf8ToB64(APP_JS));
    await flush();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toEqual(['smoke-test', 'md-only', 'md', expect.any(Number)]);
  });

  it('returns the shared 503 pause response when public pulls are off', async () => {
    const { env, ctx } = fakeEnv({ publicPulls: '0' });
    const res = await handleMd(env, ctx, 'smoke-test');
    expect(res.status).toBe(503);
    expect(await res.text()).toBe('Transfers paused by host.\n');
  });

  it('returns a text 404 for an unknown drop', async () => {
    const { env, ctx } = fakeEnv({ dropExists: false });
    const res = await handleMd(env, ctx, 'smoke-test');
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  });
});

describe('script pull handlers', () => {
  it('serves a PowerShell script with script headers and logs client powershell', async () => {
    const { env, ctx, logs, flush } = fakeEnv();
    const res = await handlePsPull(env, ctx, 'smoke-test', ORIGIN);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    const body = await res.text();
    expect(body).toContain("$mdName = 'smoke-test.md'");
    expect(body).not.toContain('-files');
    await flush();
    expect(logs[0]?.[2]).toBe('powershell');
  });

  it('serves a POSIX script in dynamic mode with the files folder and logs client sh', async () => {
    const { env, ctx, logs, flush } = fakeEnv({ dynamic: '1' });
    const res = await handleShPull(env, ctx, 'smoke-test', ORIGIN);
    const body = await res.text();
    expect(body.startsWith('#!/bin/sh\n')).toBe(true);
    expect(body).toContain("mkdir -p \"$dest\"/'smoke-test-files'");
    await flush();
    expect(logs[0]).toEqual(['smoke-test', 'dynamic-write', 'sh', expect.any(Number)]);
  });

  it('answers 503 and no script when paused, and 404 text for unknown drops', async () => {
    const paused = fakeEnv({ publicPulls: '0' });
    expect((await handlePsPull(paused.env, paused.ctx, 'smoke-test', ORIGIN)).status).toBe(503);
    expect((await handleShPull(paused.env, paused.ctx, 'smoke-test', ORIGIN)).status).toBe(503);

    const missing = fakeEnv({ dropExists: false });
    const res = await handlePsPull(missing.env, missing.ctx, 'smoke-test', ORIGIN);
    expect(res.status).toBe(404);
    expect(await res.text()).toBe('Drop "smoke-test" not found.\n');
  });
});

describe('menu handlers', () => {
  it('lists live drops in both menus without logging a pull', async () => {
    const { env, logs, flush } = fakeEnv();
    const ps = await (await handlePsMenu(env, ORIGIN)).text();
    const sh = await (await handleShMenu(env, ORIGIN)).text();
    expect(ps).toContain('[1] smoke-test');
    expect(sh).toContain("'smoke-test'");
    await flush();
    expect(logs).toHaveLength(0);
  });

  it('answers 503 when paused', async () => {
    const { env } = fakeEnv({ publicPulls: '0' });
    expect((await handlePsMenu(env, ORIGIN)).status).toBe(503);
    expect((await handleShMenu(env, ORIGIN)).status).toBe(503);
  });
});
