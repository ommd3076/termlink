import { describe, it, expect } from 'vitest';
import { handleAdmin } from '../src/admin';
import { isValidSlug } from '../src/sanitize';
import { CODE_RE } from '../src/codes';
import type { Env } from '../src/types';
import { fakeD1, USERS_JS, APP_JS } from './fake-d1';
import { utf8ToB64 } from '../src/base64';

const KEY = 'k';

function harness(existing?: string[]) {
  const fake = fakeD1({ existing });
  const env = fake.env as Env;
  const call = (path: string, init: RequestInit = {}, auth: string | null = `Bearer ${KEY}`) => {
    const headers = new Headers(init.headers);
    if (auth !== null) headers.set('authorization', auth);
    const url = new URL(`https://example.test${path}`);
    return handleAdmin(new Request(url, { ...init, headers }), env, url);
  };
  return { ...fake, call };
}

function postDrop(body: unknown): RequestInit {
  return {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  };
}

const FILES = [{ filename: 'app.js', content_b64: utf8ToB64(APP_JS) }];

describe('GET /api/admin/codes/new', () => {
  it('returns an unused, valid code', async () => {
    const { call, taken } = harness(['smoke-test']);
    const res = await call('/api/admin/codes/new');
    expect(res.status).toBe(200);
    const { code } = (await res.json()) as { code: string };
    expect(CODE_RE.test(code)).toBe(true);
    expect(code).toHaveLength(3);
    expect(taken.has(code)).toBe(false);
  });

  it('requires the admin key and only accepts GET', async () => {
    const { call } = harness();
    expect((await call('/api/admin/codes/new', {}, null)).status).toBe(401);
    const wrong = await call('/api/admin/codes/new', { method: 'POST' });
    expect(wrong.status).toBe(405);
    expect(wrong.headers.get('allow')).toBe('GET');
  });
});

describe('POST /api/admin/drops', () => {
  it('issues a code when no slug is given and answers 201 with the summary', async () => {
    const { call, batches } = harness();
    const res = await call('/api/admin/drops', postDrop({ title: 'Express auth starter', files: FILES }));
    expect(res.status).toBe(201);
    const { drop } = (await res.json()) as { drop: { slug: string } };
    expect(CODE_RE.test(drop.slug)).toBe(true);
    const insert = batches.find((b) => b.sql.startsWith('INSERT INTO drops'));
    expect(insert?.args.slice(0, 2)).toEqual([drop.slug, 'Express auth starter']);
  });

  it('uses a supplied slug when it is valid and free', async () => {
    const { call, batches } = harness();
    const res = await call('/api/admin/drops', postDrop({ slug: 'my-drop', title: 'Mine', files: FILES }));
    expect(res.status).toBe(201);
    expect(((await res.json()) as { drop: { slug: string } }).drop.slug).toBe('my-drop');
    expect(batches.find((b) => b.sql.startsWith('INSERT INTO drops'))?.args[0]).toBe('my-drop');
  });

  it('treats an empty slug as absent and issues a code', async () => {
    const { call } = harness();
    const res = await call('/api/admin/drops', postDrop({ slug: '', title: 'Blank', files: FILES }));
    expect(res.status).toBe(201);
    expect(CODE_RE.test(((await res.json()) as { drop: { slug: string } }).drop.slug)).toBe(true);
  });

  it('accepts a numeric custom code of 3 to 8 digits', async () => {
    const { call } = harness();
    const res = await call('/api/admin/drops', postDrop({ slug: '482', title: 'Num', files: FILES }));
    expect(res.status).toBe(201);
    expect(((await res.json()) as { drop: { slug: string } }).drop.slug).toBe('482');
  });

  it('rejects numeric custom codes outside 3 to 8 digits or with a leading zero', async () => {
    const { call } = harness();
    for (const slug of ['12', '0482', '123456789']) {
      const res = await call('/api/admin/drops', postDrop({ slug, title: 'x', files: FILES }));
      expect(res.status, slug).toBe(400);
      expect(await res.json()).toEqual({ error: 'codes are 3–8 digits, no leading zero' });
    }
  });

  it('answers 409 when the supplied slug is already taken', async () => {
    const { call, batches } = harness(['smoke-test']);
    const res = await call('/api/admin/drops', postDrop({ slug: 'smoke-test', title: 'Dup', files: FILES }));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: 'code "smoke-test" is already taken' });
    expect(batches).toHaveLength(0);
  });

  it('rejects an invalid or reserved supplied slug with 400', async () => {
    const { call } = harness();
    for (const slug of ['Bad Slug', 'api', 'assets', '-dash', 'k7q2MX']) {
      const res = await call('/api/admin/drops', postDrop({ slug, title: 'x', files: FILES }));
      expect(res.status, slug).toBe(400);
      expect(await res.json()).toEqual({ error: 'invalid slug' });
    }
  });

  it('rejects a non-string slug with 400', async () => {
    const { call } = harness();
    const res = await call('/api/admin/drops', postDrop({ slug: 42, title: 'x', files: FILES }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'slug must be a string' });
  });

  it('applies the same validation as PUT', async () => {
    const { call } = harness();
    const res = await call('/api/admin/drops', postDrop({ files: FILES }));
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toContain('title is required');
  });

  it('rejects invalid JSON with 400', async () => {
    const { call } = harness();
    const res = await call('/api/admin/drops', postDrop('{nope'));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'invalid JSON' });
  });

  it('rejects a declared body over 12 MiB with 413', async () => {
    const { call } = harness();
    const res = await call('/api/admin/drops', {
      method: 'POST',
      headers: { 'content-length': String(12 * 1024 * 1024 + 1) },
      body: '{}',
    });
    expect(res.status).toBe(413);
  });

  it('requires the admin key', async () => {
    const { call } = harness();
    expect((await call('/api/admin/drops', postDrop({ title: 'x', files: FILES }), null)).status).toBe(401);
  });
});

describe('PUT /api/admin/drops/:slug stays the edit path', () => {
  it('replaces an existing drop and answers 200 with its summary', async () => {
    const { call, batches } = harness(['smoke-test']);
    const res = await call('/api/admin/drops/smoke-test', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Edited', files: [{ filename: 'users.js', content_b64: utf8ToB64(USERS_JS) }] }),
    });
    expect(res.status).toBe(200);
    expect(((await res.json()) as { drop: { slug: string } }).drop.slug).toBe('smoke-test');
    expect(batches.some((b) => b.sql.startsWith('INSERT INTO drops') && b.args[0] === 'smoke-test')).toBe(true);
  });
});
