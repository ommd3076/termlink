import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getSessionUser } from '../src/auth';
import { resetUsageState } from '../src/usage';
import { createTestD1, MAIN_MIGRATIONS_DIR, type TestD1 } from './d1-sqlite';
import { createSoftwareAuthenticator } from './software-authenticator';
import { createWorkerClient, ORIGIN, type WorkerClient } from './worker-client';

const DAY = 86400;

let t: TestD1;
let client: WorkerClient;

beforeEach(() => {
  resetUsageState();
  t = createTestD1();
  t.migrate(MAIN_MIGRATIONS_DIR);
  client = createWorkerClient(t);
});

afterEach(() => t.close());

const upload = (cookie: string | undefined, title = 'Demo', origin?: string | null) =>
  client.call('POST', '/api/drops', {
    cookie,
    origin,
    body: { title, files: [{ path: 'app.js', content: "console.log('hi');\n" }], turnstile_token: 'tok' },
  });

describe('signed-in uploads', () => {
  it('stores a user drop: owner, 7-day expiry, no delete token', async () => {
    const authn = await createSoftwareAuthenticator();
    const { cookie, userId } = await client.register('Ada', authn);
    const before = Math.floor(Date.now() / 1000);
    const res = await upload(cookie);
    expect(res.status).toBe(201);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).not.toHaveProperty('delete_token');
    expect(body.code).toMatch(/^[1-9][0-9]{6}$/);

    const row = t.sqlite.prepare('SELECT owner_kind, owner_id, expires_at FROM drops WHERE slug = ?').get(body.code as string) as {
      owner_kind: string;
      owner_id: string;
      expires_at: number;
    };
    expect(row.owner_kind).toBe('user');
    expect(row.owner_id).toBe(userId);
    expect(Number(row.expires_at)).toBeGreaterThanOrEqual(before + 7 * DAY);
    expect(Number(row.expires_at)).toBeLessThanOrEqual(before + 7 * DAY + 60);
    expect(body.expires_at).toBe(row.expires_at);
  });

  it('refuses a signed-in upload that arrives from another site, and stores nothing', async () => {
    const authn = await createSoftwareAuthenticator();
    const { cookie } = await client.register('Ada', authn);
    const res = await upload(cookie, 'Demo', 'https://evil.example');
    expect(res.status).toBe(403);
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM drops').get()).toEqual({ n: 0 });
  });

  it('keeps guest uploads working without an Origin header and still returns a delete token', async () => {
    const res = await upload(undefined, 'Guest', null);
    expect(res.status).toBe(201);
    const body = (await res.json()) as { delete_token?: string; code: string };
    expect(typeof body.delete_token).toBe('string');
    expect(t.sqlite.prepare('SELECT owner_kind FROM drops WHERE slug = ?').get(body.code)).toEqual({ owner_kind: 'guest' });
  });
});

describe('GET /api/me and /api/status', () => {
  it('reports the signed-in account from the session cookie', async () => {
    const authn = await createSoftwareAuthenticator();
    const { cookie, userId } = await client.register('Ada', authn);
    const res = await client.call('GET', '/api/me', { cookie });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ user: { id: userId, display_name: 'Ada' } });
  });

  it('answers user null without a session, and with an unknown or expired token', async () => {
    expect(await (await client.call('GET', '/api/me')).json()).toEqual({ user: null });
    expect(await (await client.call('GET', '/api/me', { cookie: 'tl_session=not-a-real-token' })).json()).toEqual({
      user: null,
    });
    const authn = await createSoftwareAuthenticator();
    const { cookie } = await client.register('Ada', authn);
    t.sqlite.exec('UPDATE sessions SET expires_at = 1');
    expect(await (await client.call('GET', '/api/me', { cookie })).json()).toEqual({ user: null });
  });

  it('rejects non-GET requests on /api/me with 405', async () => {
    const res = await client.call('POST', '/api/me', { origin: ORIGIN });
    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toBe('GET');
  });

  it('status reports signed_in from the session', async () => {
    const authn = await createSoftwareAuthenticator();
    const { cookie } = await client.register('Ada', authn);
    expect(await (await client.call('GET', '/api/status', { cookie })).json()).toMatchObject({ signed_in: true });
    expect(await (await client.call('GET', '/api/status')).json()).toMatchObject({ signed_in: false });
  });
});

describe('getSessionUser', () => {
  it('runs one session query per request, however often it is asked', async () => {
    const authn = await createSoftwareAuthenticator();
    const { cookie } = await client.register('Ada', authn);

    let sessionQueries = 0;
    const counting = {
      ...t.binding,
      prepare(sql: string) {
        if (sql.includes('FROM sessions')) sessionQueries++;
        return t.binding.prepare(sql);
      },
    } as unknown as D1Database;
    const request = new Request(`${ORIGIN}/api/me`, { headers: { cookie } });
    const first = await getSessionUser(request, { DB: counting });
    const second = await getSessionUser(request, { DB: counting });
    expect(first?.display_name).toBe('Ada');
    expect(second).toEqual(first);
    expect(sessionQueries).toBe(1);
  });
});

describe('GET /api/me/drops', () => {
  it('requires a session', async () => {
    const res = await client.call('GET', '/api/me/drops');
    expect(res.status).toBe(401);
  });

  it('lists only the owner live drops, with file count, size and pull count', async () => {
    const ada = await createSoftwareAuthenticator();
    const bob = await createSoftwareAuthenticator();
    const adaSession = await client.register('Ada', ada);
    const bobSession = await client.register('Bob', bob);

    const mine = (await (await upload(adaSession.cookie, 'Mine')).json()) as { code: string };
    const expired = (await (await upload(adaSession.cookie, 'Expired')).json()) as { code: string };
    const hidden = (await (await upload(adaSession.cookie, 'Hidden')).json()) as { code: string };
    await upload(bobSession.cookie, 'Bob drop');
    t.sqlite.exec(`UPDATE drops SET expires_at = 1 WHERE slug = '${expired.code}'`);
    t.sqlite.exec(`UPDATE drops SET hidden = 1 WHERE slug = '${hidden.code}'`);
    t.sqlite.exec(`INSERT INTO pull_logs (drop_slug, mode_served, client_type, created_at) VALUES
      ('${mine.code}', 'md-only', 'md', 1), ('${mine.code}', 'md-only', 'md', 2)`);

    const res = await client.call('GET', '/api/me/drops', { cookie: adaSession.cookie });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { drops: Record<string, unknown>[] };
    expect(body.drops).toHaveLength(1);
    expect(body.drops[0]).toEqual({
      code: mine.code,
      title: 'Mine',
      created_at: expect.any(Number),
      expires_at: expect.any(Number),
      total_bytes: 19,
      file_count: 1,
      pull_count: 2,
    });
    expect(Object.keys(body.drops[0]!).sort()).toEqual(
      ['code', 'created_at', 'expires_at', 'file_count', 'pull_count', 'title', 'total_bytes'].sort(),
    );
  });
});

describe('DELETE /api/drops/:code for owners', () => {
  it('lets the owner delete with a same-site session (204) and removes the drop', async () => {
    const authn = await createSoftwareAuthenticator();
    const { cookie } = await client.register('Ada', authn);
    const { code } = (await (await upload(cookie)).json()) as { code: string };
    const res = await client.call('DELETE', `/api/drops/${code}`, { cookie });
    expect(res.status).toBe(204);
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM drops').get()).toEqual({ n: 0 });
  });

  it('refuses another account with 403, and keeps the drop', async () => {
    const ada = await createSoftwareAuthenticator();
    const bob = await createSoftwareAuthenticator();
    const adaSession = await client.register('Ada', ada);
    const bobSession = await client.register('Bob', bob);
    const { code } = (await (await upload(adaSession.cookie)).json()) as { code: string };
    const res = await client.call('DELETE', `/api/drops/${code}`, { cookie: bobSession.cookie });
    expect(res.status).toBe(403);
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM drops').get()).toEqual({ n: 1 });
  });

  it('refuses the owner from another site (403) even with a valid session', async () => {
    const authn = await createSoftwareAuthenticator();
    const { cookie } = await client.register('Ada', authn);
    const { code } = (await (await upload(cookie)).json()) as { code: string };
    const res = await client.call('DELETE', `/api/drops/${code}`, { cookie, origin: 'https://evil.example' });
    expect(res.status).toBe(403);
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM drops').get()).toEqual({ n: 1 });
  });

  it('still deletes a guest drop with its X-Delete-Token and no Origin', async () => {
    const created = (await (await upload(undefined, 'Guest', null)).json()) as { code: string; delete_token: string };
    const res = await client.call('DELETE', `/api/drops/${created.code}`, {
      origin: null,
      headers: { 'x-delete-token': created.delete_token },
    });
    expect(res.status).toBe(204);
  });
});
