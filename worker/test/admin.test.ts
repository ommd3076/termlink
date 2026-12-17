import { describe, it, expect } from 'vitest';
import { handleAdmin } from '../src/admin';
import type { Env } from '../src/types';

const KEY = 'admin-test-key';
// These routes are exercised without touching D1: auth, routing and method checks
// all run before any database access.
const env = { ADMIN_KEY: KEY } as unknown as Env;

function call(path: string, init: RequestInit = {}, auth: string | null = `Bearer ${KEY}`): Promise<Response> {
  const headers = new Headers(init.headers);
  if (auth !== null) headers.set('authorization', auth);
  const url = new URL(`https://example.test${path}`);
  return handleAdmin(new Request(url, { ...init, headers }), env, url);
}

describe('handleAdmin', () => {
  it('rejects requests without the admin key', async () => {
    const res = await call('/api/admin/session', {}, null);
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'unauthorized' });
  });

  it('answers the session check with ok', async () => {
    const res = await call('/api/admin/session');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ ok: true });
  });

  it('returns 405 with an Allow header for a wrong method on a known path', async () => {
    const res = await call('/api/admin/session', { method: 'POST' });
    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toBe('GET');
  });

  it('lists both methods in Allow for the settings path', async () => {
    const res = await call('/api/admin/settings', { method: 'PUT' });
    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toBe('GET, PATCH');
  });

  it('returns 404 for an unknown admin path', async () => {
    const res = await call('/api/admin/nope');
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'not found' });
  });

  it('returns 400 for a PATCH body that is not valid JSON', async () => {
    const res = await call('/api/admin/settings', { method: 'PATCH', body: '{nope' });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid JSON' });
  });

  it('returns 400 for a PATCH body that is not an object', async () => {
    const res = await call('/api/admin/settings', { method: 'PATCH', body: '[1]' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for an invalid flag value before touching the database', async () => {
    const res = await call('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify({ dynamic_write_enabled: 'yes' }),
    });
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toContain('dynamic_write_enabled');
  });

  it('returns 400 when the PATCH body has no known settings', async () => {
    const res = await call('/api/admin/settings', { method: 'PATCH', body: JSON.stringify({ bogus: '1' }) });
    expect(res.status).toBe(400);
  });

  it('returns 400 for an invalid drop slug', async () => {
    const res = await call('/api/admin/drops/Bad%20Slug');
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid slug' });
  });

  it('returns 400 for a malformed percent-encoding in the slug', async () => {
    expect((await call('/api/admin/drops/%E0%A4%A')).status).toBe(400);
  });

  it('returns 405 with Allow for an unsupported method on a drop', async () => {
    const res = await call('/api/admin/drops/smoke-test', { method: 'POST' });
    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toBe('GET, PUT, PATCH, DELETE');
  });

  it('returns 405 for a wrong method on the drops list and pull-logs', async () => {
    expect((await call('/api/admin/drops', { method: 'PUT' })).headers.get('allow')).toBe('GET, POST');
    expect((await call('/api/admin/pull-logs', { method: 'GET' })).headers.get('allow')).toBe('DELETE');
  });

  it('returns 400 when pull-logs is called without a valid slug', async () => {
    expect((await call('/api/admin/pull-logs?slug=Bad', { method: 'DELETE' })).status).toBe(400);
    expect((await call('/api/admin/pull-logs', { method: 'DELETE' })).status).toBe(400);
  });

  it('returns 413 when the declared Content-Length exceeds 12 MiB', async () => {
    const res = await call('/api/admin/drops/smoke-test', {
      method: 'PUT',
      headers: { 'content-length': String(12 * 1024 * 1024 + 1) },
      body: '{}',
    });
    expect(res.status).toBe(413);
  });

  it('returns 400 for a PUT body that is not valid JSON', async () => {
    const res = await call('/api/admin/drops/smoke-test', { method: 'PUT', body: '{bad' });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid JSON' });
  });

  it('returns 405 for a wrong method on telemetry', async () => {
    const res = await call('/api/admin/telemetry', { method: 'POST' });
    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toBe('GET');
  });
});
