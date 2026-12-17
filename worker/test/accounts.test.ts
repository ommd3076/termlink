import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createHash } from 'node:crypto';
import { resetUsageState } from '../src/usage';
import { bytesToB64Url } from '../src/base64';
import { createTestD1, MAIN_MIGRATIONS_DIR, type TestD1 } from './d1-sqlite';
import { createSoftwareAuthenticator, type SoftwareAuthenticator } from './software-authenticator';
import { createWorkerClient, ORIGIN, setCookieLine, setCookieValue, type WorkerClient } from './worker-client';

let t: TestD1;
let client: WorkerClient;

beforeEach(() => {
  resetUsageState();
  t = createTestD1();
  t.migrate(MAIN_MIGRATIONS_DIR);
  client = createWorkerClient(t);
});

afterEach(() => t.close());

const call = (...a: Parameters<WorkerClient['call']>) => client.call(...a);
const register = (...a: Parameters<WorkerClient['register']>) => client.register(...a);
const signIn = (...a: Parameters<WorkerClient['signIn']>) => client.signIn(...a);

const sha = (v: string) => createHash('sha256').update(v).digest('hex');

describe('registration options', () => {
  it('returns bare options and sets the challenge cookie', async () => {
    const res = await call('POST', '/api/auth/register/options', { body: { display_name: '  Ada  ' } });
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).not.toHaveProperty('optionsJSON');
    expect(body).toMatchObject({
      rp: { id: 'termlink.example', name: 'Termlink' },
      user: { name: 'Ada', displayName: 'Ada' },
      authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' },
      attestation: 'none',
    });
    const line = setCookieLine(res, 'tl_chal');
    expect(line).toMatch(/HttpOnly/);
    expect(line).toMatch(/Secure/);
    expect(line).toMatch(/SameSite=Lax/);
    expect(line).toMatch(/Max-Age=300/);
    expect(line).toMatch(/Path=\/api\/auth/);
  });

  it('omits Secure on http://localhost so local development works', async () => {
    const res = await client.call('POST', '/api/auth/register/options', {
      body: { display_name: 'Dev' },
      base: 'http://localhost:8787',
      origin: 'http://localhost:8787',
    });
    expect(res.status).toBe(200);
    expect(setCookieLine(res, 'tl_chal')).not.toMatch(/Secure/);
  });

  it.each([
    ['empty', ''],
    ['too long', 'x'.repeat(41)],
    ['control character', 'bad\u0007name'],
  ])('rejects a display name that is %s', async (_label, name) => {
    const res = await call('POST', '/api/auth/register/options', { body: { display_name: name } });
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: 'invalid_request' });
  });

  it('accepts exactly 40 characters', async () => {
    const res = await call('POST', '/api/auth/register/options', { body: { display_name: 'x'.repeat(40) } });
    expect(res.status).toBe(200);
  });

  it('rejects a body that is not JSON', async () => {
    const res = await call('POST', '/api/auth/register/options', { body: '{nope' });
    expect(res.status).toBe(400);
  });
});

describe('registration and sign-in', () => {
  it('registers a passkey, stores a hashed session and signs in again', async () => {
    const authn = await createSoftwareAuthenticator();
    const { cookie, userId } = await register('Ada', authn);

    const token = cookie.slice('tl_session='.length);
    const user = t.sqlite.prepare('SELECT id, display_name FROM users').all();
    expect(user).toEqual([{ id: userId, display_name: 'Ada' }]);
    const passkey = t.sqlite.prepare('SELECT id, user_id, counter FROM passkeys').all();
    expect(passkey).toEqual([{ id: authn.credentialId, user_id: userId, counter: 0 }]);
    // Only the hash of the session token is stored.
    expect(t.sqlite.prepare('SELECT id_hash FROM sessions').all()).toEqual([{ id_hash: sha(token) }]);
    expect(JSON.stringify(t.sqlite.prepare('SELECT * FROM sessions').all())).not.toContain(token);

    const logins = await signIn(authn, 1);
    expect(logins.status).toBe(200);
    expect(await logins.json()).toEqual({ user: { id: userId, display_name: 'Ada' } });
    expect(setCookieValue(logins, 'tl_session')).not.toBeNull();
    expect(t.sqlite.prepare('SELECT counter FROM passkeys').get()).toEqual({ counter: 1 });
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM sessions').get()).toEqual({ n: 2 });
  });

  it('refuses a replayed registration (the challenge is single use)', async () => {
    const authn = await createSoftwareAuthenticator();
    const opts = await call('POST', '/api/auth/register/options', { body: { display_name: 'Ada' } });
    const options = (await opts.json()) as { challenge: string };
    const cookie = `tl_chal=${setCookieValue(opts, 'tl_chal')}`;
    const credential = await authn.register({ challenge: options.challenge, rpId: 'termlink.example', origin: ORIGIN });
    expect((await call('POST', '/api/auth/register/verify', { body: credential, cookie })).status).toBe(200);
    const replay = await call('POST', '/api/auth/register/verify', { body: credential, cookie });
    expect(replay.status).toBe(400);
    expect(await replay.json()).toMatchObject({ error: 'challenge_expired' });
  });

  it('refuses a registration whose challenge has expired', async () => {
    const authn = await createSoftwareAuthenticator();
    const opts = await call('POST', '/api/auth/register/options', { body: { display_name: 'Ada' } });
    const options = (await opts.json()) as { challenge: string };
    const cookie = `tl_chal=${setCookieValue(opts, 'tl_chal')}`;
    t.sqlite.exec('UPDATE auth_challenges SET expires_at = 1');
    const credential = await authn.register({ challenge: options.challenge, rpId: 'termlink.example', origin: ORIGIN });
    const res = await call('POST', '/api/auth/register/verify', { body: credential, cookie });
    expect(res.status).toBe(400);
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM users').get()).toEqual({ n: 0 });
  });

  it('refuses a registration signed for a different challenge', async () => {
    const authn = await createSoftwareAuthenticator();
    const opts = await call('POST', '/api/auth/register/options', { body: { display_name: 'Ada' } });
    const cookie = `tl_chal=${setCookieValue(opts, 'tl_chal')}`;
    const credential = await authn.register({ challenge: 'some-other-challenge', rpId: 'termlink.example', origin: ORIGIN });
    const res = await call('POST', '/api/auth/register/verify', { body: credential, cookie });
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: 'verification_failed' });
  });

  it('refuses a registration bound to another origin', async () => {
    const authn = await createSoftwareAuthenticator();
    const opts = await call('POST', '/api/auth/register/options', { body: { display_name: 'Ada' } });
    const options = (await opts.json()) as { challenge: string };
    const cookie = `tl_chal=${setCookieValue(opts, 'tl_chal')}`;
    const credential = await authn.register({
      challenge: options.challenge,
      rpId: 'termlink.example',
      origin: 'https://phish.example',
    });
    const res = await call('POST', '/api/auth/register/verify', { body: credential, cookie });
    expect(res.status).toBe(400);
  });

  it('refuses a second registration of the same credential id with 409', async () => {
    const authn = await createSoftwareAuthenticator();
    await register('Ada', authn);
    const opts = await call('POST', '/api/auth/register/options', { body: { display_name: 'Ada again' } });
    const options = (await opts.json()) as { challenge: string };
    const cookie = `tl_chal=${setCookieValue(opts, 'tl_chal')}`;
    const credential = await authn.register({ challenge: options.challenge, rpId: 'termlink.example', origin: ORIGIN });
    const res = await call('POST', '/api/auth/register/verify', { body: credential, cookie });
    expect(res.status).toBe(409);
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM users').get()).toEqual({ n: 1 });
  });

  it('refuses sign-in with a passkey the server does not know', async () => {
    const authn = await createSoftwareAuthenticator();
    await register('Ada', authn);
    const stranger = await createSoftwareAuthenticator();
    const opts = await call('POST', '/api/auth/login/options');
    const options = (await opts.json()) as { challenge: string };
    const assertion = await stranger.assert({
      challenge: options.challenge,
      rpId: 'termlink.example',
      origin: ORIGIN,
      signCount: 1,
    });
    const res = await call('POST', '/api/auth/login/verify', {
      body: assertion,
      cookie: `tl_chal=${setCookieValue(opts, 'tl_chal')}`,
    });
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ error: 'unauthorized' });
  });

  it('refuses a sign-in whose signature counter does not advance', async () => {
    const authn = await createSoftwareAuthenticator();
    await register('Ada', authn);
    expect((await signIn(authn, 5)).status).toBe(200);
    const stale = await signIn(authn, 5);
    expect(stale.status).toBe(401);
    expect(t.sqlite.prepare('SELECT counter FROM passkeys').get()).toEqual({ counter: 5 });
  });

  it('refuses a sign-in whose userHandle names a different account', async () => {
    const authn = await createSoftwareAuthenticator();
    await register('Ada', authn);
    const opts = await call('POST', '/api/auth/login/options');
    const options = (await opts.json()) as { challenge: string };
    const assertion = await authn.assert({
      challenge: options.challenge,
      rpId: 'termlink.example',
      origin: ORIGIN,
      signCount: 1,
      userHandle: bytesToB64Url(new TextEncoder().encode('someone-else')),
    });
    const res = await call('POST', '/api/auth/login/verify', {
      body: assertion,
      cookie: `tl_chal=${setCookieValue(opts, 'tl_chal')}`,
    });
    expect(res.status).toBe(401);
  });

  it('refuses a register challenge used at sign-in', async () => {
    const authn = await createSoftwareAuthenticator();
    const opts = await call('POST', '/api/auth/register/options', { body: { display_name: 'Ada' } });
    const cookie = `tl_chal=${setCookieValue(opts, 'tl_chal')}`;
    const res = await call('POST', '/api/auth/login/verify', {
      body: await authn.assert({ challenge: 'x', rpId: 'termlink.example', origin: ORIGIN, signCount: 1 }),
      cookie,
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: 'challenge_expired' });
  });

  it('logout deletes the session row and clears the cookie', async () => {
    const authn = await createSoftwareAuthenticator();
    const { cookie } = await register('Ada', authn);
    const res = await call('POST', '/api/auth/logout', { cookie });
    expect(res.status).toBe(204);
    expect(setCookieLine(res, 'tl_session')).toMatch(/Max-Age=0/);
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM sessions').get()).toEqual({ n: 0 });
  });
});

describe('auth route guards', () => {
  it('refuses a cross-site POST with 403 and never creates a challenge', async () => {
    const res = await call('POST', '/api/auth/register/options', {
      body: { display_name: 'Ada' },
      origin: 'https://evil.example',
    });
    expect(res.status).toBe(403);
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM auth_challenges').get()).toEqual({ n: 0 });
  });

  it('refuses a POST with no Origin header', async () => {
    const res = await call('POST', '/api/auth/logout', { origin: null });
    expect(res.status).toBe(403);
  });

  it('answers GET on an auth route with 405', async () => {
    const res = await call('GET', '/api/auth/logout');
    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toBe('POST');
  });

  it('answers 404 for an unknown auth route', async () => {
    const res = await call('POST', '/api/auth/nope');
    expect(res.status).toBe(404);
  });
});
