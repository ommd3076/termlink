import { describe, it, expect } from 'vitest';
import worker from '../src/index';
import { clientIp, hashWithSalt, rateLimited } from '../src/ratelimit';
import { fakeD1 } from './fake-d1';
import type { Env } from '../src/types';

interface Call {
  key: string;
}

/** A limiter that allows the first `allow` calls and then refuses. */
function fakeLimiter(allow: number) {
  const calls: Call[] = [];
  const limiter = {
    limit: async ({ key }: { key: string }) => {
      calls.push({ key });
      return { success: calls.length <= allow };
    },
  } as unknown as RateLimit;
  return { limiter, calls };
}

const IP = { 'cf-connecting-ip': '203.0.113.9' };

describe('client key', () => {
  it('hashes the IP with SHA-256 and never returns the raw address', async () => {
    const key = await hashWithSalt('203.0.113.9');
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(key).not.toContain('203.0.113.9');
    expect(await hashWithSalt('203.0.113.9')).toBe(key);
    expect(await hashWithSalt('203.0.113.10')).not.toBe(key);
  });

  it('reads CF-Connecting-IP, falling back to a shared bucket', () => {
    expect(clientIp(new Request('https://x/', { headers: IP }))).toBe('203.0.113.9');
    expect(clientIp(new Request('https://x/'))).toBe('unknown');
  });
});

describe('rateLimited', () => {
  const env = { ADMIN_KEY: 'secret-admin' };

  it('allows everything when the binding is absent', async () => {
    expect(await rateLimited(new Request('https://x/', { headers: IP }), env, 'PULL_LIMITER', 'text')).toBeNull();
  });

  it('returns a 429 JSON body with Retry-After on the JSON style', async () => {
    const { limiter } = fakeLimiter(0);
    const res = await rateLimited(new Request('https://x/', { headers: IP }), { ...env, API_LIMITER: limiter }, 'API_LIMITER', 'json');
    expect(res?.status).toBe(429);
    expect(res?.headers.get('retry-after')).toBe('60');
    expect(await res?.json()).toEqual({
      error: 'rate_limited',
      message: 'Too many requests. Try again in a minute.',
      retry_after: 60,
    });
  });

  it('returns plain text on the text style', async () => {
    const { limiter } = fakeLimiter(0);
    const res = await rateLimited(new Request('https://x/', { headers: IP }), { ...env, PULL_LIMITER: limiter }, 'PULL_LIMITER', 'text');
    expect(res?.status).toBe(429);
    expect(res?.headers.get('content-type')).toContain('text/plain');
    expect(await res?.text()).toBe('Slow down: too many pulls. Try again in a minute.\n');
  });

  it('lets a valid admin key bypass the limiter', async () => {
    const { limiter, calls } = fakeLimiter(0);
    const admin = new Request('https://x/', { headers: { ...IP, authorization: 'Bearer secret-admin' } });
    expect(await rateLimited(admin, { ...env, UPLOAD_LIMITER: limiter }, 'UPLOAD_LIMITER', 'json')).toBeNull();
    expect(calls).toHaveLength(0);
  });

  it('fails open when the limiter throws', async () => {
    const broken = { limit: async () => Promise.reject(new Error('down')) } as unknown as RateLimit;
    expect(await rateLimited(new Request('https://x/', { headers: IP }), { ...env, PULL_LIMITER: broken }, 'PULL_LIMITER', 'text')).toBeNull();
  });
});

describe('worker fetch: rate limits on routes', () => {
  function setup(limiters: Partial<Record<'PULL_LIMITER' | 'API_LIMITER', RateLimit>>) {
    const { env, ctx } = fakeD1();
    const ASSETS = { fetch: async () => new Response('asset', { status: 200 }) };
    return { env: { ...env, ...limiters, ASSETS } as unknown as Env, ctx };
  }

  it('answers a throttled terminal pull with the plain-text 429', async () => {
    const { limiter, calls } = fakeLimiter(0);
    const { env, ctx } = setup({ PULL_LIMITER: limiter });
    const res = await worker.fetch(new Request('https://termlink.example/smoke-test', { headers: { 'user-agent': 'PowerShell/7', ...IP } }), env, ctx);
    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBe('60');
    expect(calls).toHaveLength(1);
    expect(calls[0]?.key).toMatch(/^[0-9a-f]{64}$/);
  });

  it('throttles sh pulls, markdown and the terminal menu', async () => {
    const { limiter, calls } = fakeLimiter(0);
    const { env, ctx } = setup({ PULL_LIMITER: limiter });
    const paths: [string, string][] = [
      ['/smoke-test/sh', 'curl/8.0'],
      ['/smoke-test/md', 'curl/8.0'],
      ['/', 'curl/8.0'],
    ];
    for (const [path, ua] of paths) {
      const res = await worker.fetch(new Request(`https://termlink.example${path}`, { headers: { 'user-agent': ua, ...IP } }), env, ctx);
      expect(res.status, path).toBe(429);
    }
    expect(calls).toHaveLength(3);
  });

  it('leaves the SPA drop page alone for browsers', async () => {
    const { limiter, calls } = fakeLimiter(0);
    const { env, ctx } = setup({ PULL_LIMITER: limiter });
    const res = await worker.fetch(new Request('https://termlink.example/smoke-test', { headers: { 'user-agent': 'Mozilla/5.0 Chrome/120', ...IP } }), env, ctx);
    expect(res.status).toBe(200);
    expect(calls).toHaveLength(0);
  });

  it('limits public API reads with the API limiter in JSON', async () => {
    const { limiter } = fakeLimiter(0);
    const { env, ctx } = setup({ API_LIMITER: limiter });
    const res = await worker.fetch(new Request('https://termlink.example/api/public/drops', { headers: IP }), env, ctx);
    expect(res.status).toBe(429);
    expect(await res.json()).toMatchObject({ error: 'rate_limited', retry_after: 60 });
  });

  it('passes requests that are under the limit', async () => {
    const { limiter } = fakeLimiter(5);
    const { env, ctx } = setup({ PULL_LIMITER: limiter });
    const res = await worker.fetch(new Request('https://termlink.example/smoke-test', { headers: { 'user-agent': 'curl/8.0', ...IP } }), env, ctx);
    expect(res.status).not.toBe(429);
  });
});
