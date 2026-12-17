import { describe, it, expect } from 'vitest';
import { handleMd, handlePsMenu, handlePsPull, handleShMenu, handleShPull } from '../src/pulls';
import { utf8ToB64 } from '../src/base64';
import { resolveBundle } from '../src/markdown';
import { APP_JS, DROP_ROW, FILE_ROWS, ORIGIN, fakeD1 as fakeEnv } from './fake-d1';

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
    expect(await res.text()).toBe(`Drop "smoke-test" not found. Check the code, or run: irm ${ORIGIN} | iex\n`);
    const sh = await handleShPull(missing.env, missing.ctx, 'smoke-test', ORIGIN);
    expect(await sh.text()).toBe(`Drop "smoke-test" not found. Check the code, or run: curl -sL ${ORIGIN} | sh\n`);
  });
});

describe('menu handlers', () => {
  it('lists live drops in both menus without logging a pull', async () => {
    const { env, logs, flush } = fakeEnv();
    const ps = await (await handlePsMenu(env, ORIGIN)).text();
    const sh = await (await handleShMenu(env, ORIGIN)).text();
    expect(ps).toMatch(/1 +smoke-test/);
    expect(sh).toMatch(/1 +smoke-test/);
    await flush();
    expect(logs).toHaveLength(0);
  });

  it('answers 503 when paused', async () => {
    const { env } = fakeEnv({ publicPulls: '0' });
    expect((await handlePsMenu(env, ORIGIN)).status).toBe(503);
    expect((await handleShMenu(env, ORIGIN)).status).toBe(503);
  });
});
