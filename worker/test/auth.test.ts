import { describe, it, expect } from 'vitest';
import { checkAdmin, timingSafeEqual } from '../src/auth';

const KEY = 'secret-key-123';

function req(authorization?: string): Request {
  const headers: Record<string, string> = {};
  if (authorization !== undefined) headers.authorization = authorization;
  return new Request('https://example.test/api/admin/session', { headers });
}

describe('timingSafeEqual', () => {
  it('accepts identical strings', () => {
    expect(timingSafeEqual(KEY, KEY)).toBe(true);
    expect(timingSafeEqual('', '')).toBe(true);
  });

  it('rejects different strings of the same length', () => {
    expect(timingSafeEqual('abcd', 'abce')).toBe(false);
  });

  it('rejects strings that differ only in length', () => {
    expect(timingSafeEqual('abc', 'abcd')).toBe(false);
    expect(timingSafeEqual('abcd', 'abc')).toBe(false);
    expect(timingSafeEqual('', 'a')).toBe(false);
  });

  it('compares multi-byte characters by their UTF-8 bytes', () => {
    expect(timingSafeEqual('héllo', 'héllo')).toBe(true);
    expect(timingSafeEqual('héllo', 'hello')).toBe(false);
  });
});

describe('checkAdmin', () => {
  it('returns null for a valid bearer token', async () => {
    expect(checkAdmin(req(`Bearer ${KEY}`), { ADMIN_KEY: KEY })).toBeNull();
  });

  it('accepts the scheme case-insensitively and trims surrounding whitespace', () => {
    expect(checkAdmin(req(`bearer ${KEY}`), { ADMIN_KEY: KEY })).toBeNull();
    expect(checkAdmin(req(`BEARER   ${KEY}  `), { ADMIN_KEY: KEY })).toBeNull();
  });

  it('returns 401 unauthorized for a wrong token', async () => {
    const res = checkAdmin(req('Bearer nope'), { ADMIN_KEY: KEY });
    expect(res?.status).toBe(401);
    expect(await res?.json()).toEqual({ error: 'unauthorized' });
  });

  it('returns 401 when the Authorization header is missing', async () => {
    const res = checkAdmin(req(), { ADMIN_KEY: KEY });
    expect(res?.status).toBe(401);
    expect(await res?.json()).toEqual({ error: 'unauthorized' });
  });

  it('returns 401 for a non-bearer scheme carrying the right key', () => {
    expect(checkAdmin(req(`Basic ${KEY}`), { ADMIN_KEY: KEY })?.status).toBe(401);
    expect(checkAdmin(req(KEY), { ADMIN_KEY: KEY })?.status).toBe(401);
  });

  it('returns 401 for an empty bearer token', () => {
    expect(checkAdmin(req('Bearer '), { ADMIN_KEY: KEY })?.status).toBe(401);
  });

  it('returns 503 when ADMIN_KEY is empty or missing', async () => {
    for (const env of [{ ADMIN_KEY: '' }, {} as { ADMIN_KEY: string }]) {
      const res = checkAdmin(req(`Bearer ${KEY}`), env);
      expect(res?.status).toBe(503);
      expect(await res?.json()).toEqual({ error: 'admin key not configured' });
    }
  });

  it('sets JSON content-type and no-store on error responses', () => {
    const res = checkAdmin(req(), { ADMIN_KEY: KEY });
    expect(res?.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(res?.headers.get('cache-control')).toBe('no-store');
  });
});
