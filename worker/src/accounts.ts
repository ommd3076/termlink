// Passkey accounts. Registration and sign-in use WebAuthn discoverable credentials
// through @simplewebauthn/server. The browser posts the raw credential JSON that
// @simplewebauthn/browser produced; options go out bare (not wrapped in optionsJSON).
//
// Each ceremony stores its challenge in auth_challenges. The row id travels in the
// short-lived tl_chal cookie and the row is deleted when verification starts, so a
// challenge can be used once. Successful verification creates a session whose token
// is only ever held in the tl_session cookie; the database keeps its SHA-256.

import {
  type AuthenticatorTransport,
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from '@simplewebauthn/server';
import { checkSameOrigin, sha256Hex } from './auth';
import { b64UrlToBytes, bytesToB64Url, randomB64Url } from './base64';
import {
  CHALLENGE_COOKIE,
  CHALLENGE_MAX_AGE_SECONDS,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  challengeClearCookie,
  challengeSetCookie,
  readCookie,
  sessionClearCookie,
  sessionSetCookie,
} from './cookies';
import { apiError, json } from './http';
import { rateLimited } from './ratelimit';
import { nowSeconds } from './time';
import type { Env } from './types';

export const RP_NAME = 'Termlink';
export const DISPLAY_NAME_MAX_CHARS = 40;
const CREDENTIAL_ID_MAX_CHARS = 1024;

type ChallengeKind = 'register' | 'login';

interface ChallengeRow {
  challenge: string;
  user_id: string | null;
  display_name: string | null;
}

interface PasskeyLoginRow {
  id: string;
  user_id: string;
  public_key: string;
  counter: number;
  transports: string | null;
  display_name: string;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** 1 to 40 characters after trimming, with no control characters. */
export function validDisplayName(name: string): boolean {
  if (/[\u0000-\u001f\u007f]/.test(name)) return false;
  const length = [...name].length;
  return length >= 1 && length <= DISPLAY_NAME_MAX_CHARS;
}

/** The request body as JSON, or null when it is absent or not JSON. */
async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/** A JSON response that also sets the given Set-Cookie headers. */
function jsonWithCookies(data: unknown, cookies: string[], status = 200): Response {
  const res = json(data, { status });
  for (const cookie of cookies) res.headers.append('set-cookie', cookie);
  return res;
}

function challengeExpired(): Response {
  return apiError(400, 'challenge_expired', 'That sign-in took too long or was already used. Start again.');
}

function verificationFailed(): Response {
  return apiError(400, 'verification_failed', "Your passkey couldn't be verified. Try again.");
}

/**
 * Consumes the ceremony named by the tl_chal cookie. The row is deleted before any
 * verification, so a challenge is single use even when the verification fails.
 * Returns null when the cookie, row, kind or expiry does not match.
 */
async function takeChallenge(env: Env, request: Request, kind: ChallengeKind): Promise<ChallengeRow | null> {
  const id = readCookie(request, CHALLENGE_COOKIE);
  if (id === null || id.length > 64) return null;

  const row = await env.DB.prepare(
    'SELECT challenge, kind, user_id, display_name, expires_at FROM auth_challenges WHERE id = ?',
  )
    .bind(id)
    .first<{ challenge: string; kind: string; user_id: string | null; display_name: string | null; expires_at: number }>();
  if (row === null) return null;

  const deleted = await env.DB.prepare('DELETE FROM auth_challenges WHERE id = ?').bind(id).run();
  if ((deleted.meta.changes ?? 0) === 0) return null;
  if (row.kind !== kind || Number(row.expires_at) <= nowSeconds()) return null;
  return { challenge: row.challenge, user_id: row.user_id, display_name: row.display_name };
}

/** Stores a new ceremony and returns the id for the tl_chal cookie. */
async function storeChallenge(
  env: Env,
  challenge: string,
  kind: ChallengeKind,
  userId: string | null,
  displayName: string | null,
): Promise<string> {
  const id = randomB64Url(16);
  await env.DB.prepare(
    'INSERT INTO auth_challenges (id, challenge, kind, user_id, display_name, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
  )
    .bind(id, challenge, kind, userId, displayName, nowSeconds() + CHALLENGE_MAX_AGE_SECONDS)
    .run();
  return id;
}

/** A new session row. Returns the token for the cookie; only its hash is stored. */
async function sessionStatement(env: Env, userId: string, now: number): Promise<{ token: string; statement: D1PreparedStatement }> {
  const token = randomB64Url(32);
  const statement = env.DB.prepare(
    'INSERT INTO sessions (id_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
  ).bind(await sha256Hex(token), userId, now, now + SESSION_MAX_AGE_SECONDS);
  return { token, statement };
}

/** Passkey user handles are the UTF-8 bytes of the internal user id, base64url-encoded. */
function userHandleFor(userId: string): string {
  return bytesToB64Url(new TextEncoder().encode(userId));
}

function transportsOf(raw: string | null): AuthenticatorTransport[] | undefined {
  if (raw === null) return undefined;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed.filter((t) => typeof t === 'string') as AuthenticatorTransport[]) : undefined;
  } catch {
    return undefined;
  }
}

async function registerOptions(request: Request, env: Env, url: URL): Promise<Response> {
  const body = await readJson(request);
  const name = isPlainObject(body) && typeof body.display_name === 'string' ? body.display_name.trim() : null;
  if (name === null || !validDisplayName(name)) {
    return apiError(400, 'invalid_request', `display_name must be 1-${DISPLAY_NAME_MAX_CHARS} characters`);
  }

  // The user id is created now but the user row is only written once a passkey verifies.
  const pendingUserId = randomB64Url(16);
  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID: url.hostname,
    userName: name,
    userID: new TextEncoder().encode(pendingUserId),
    userDisplayName: name,
    attestationType: 'none',
    excludeCredentials: [],
    authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' },
  });

  const id = await storeChallenge(env, options.challenge, 'register', pendingUserId, name);
  return jsonWithCookies(options, [challengeSetCookie(url, id)]);
}

async function registerVerify(request: Request, env: Env, url: URL): Promise<Response> {
  const challenge = await takeChallenge(env, request, 'register');
  if (challenge === null || challenge.user_id === null || challenge.display_name === null) return challengeExpired();

  const body = await readJson(request);
  if (!isPlainObject(body)) return verificationFailed();

  let registration;
  try {
    registration = await verifyRegistrationResponse({
      response: body as unknown as RegistrationResponseJSON,
      expectedChallenge: challenge.challenge,
      expectedOrigin: url.origin,
      expectedRPID: url.hostname,
    });
  } catch {
    return verificationFailed();
  }
  if (!registration.verified) return verificationFailed();

  const { credential } = registration.registrationInfo;
  const now = nowSeconds();
  const session = await sessionStatement(env, challenge.user_id, now);
  try {
    await env.DB.batch([
      env.DB.prepare('INSERT INTO users (id, display_name, created_at) VALUES (?, ?, ?)').bind(
        challenge.user_id,
        challenge.display_name,
        now,
      ),
      env.DB.prepare(
        'INSERT INTO passkeys (id, user_id, public_key, counter, transports, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      ).bind(
        credential.id,
        challenge.user_id,
        bytesToB64Url(credential.publicKey),
        credential.counter,
        credential.transports === undefined ? null : JSON.stringify(credential.transports),
        now,
      ),
      session.statement,
    ]);
  } catch (err) {
    if (/UNIQUE/i.test(String(err))) {
      return apiError(409, 'passkey_exists', 'A passkey for this device already exists. Sign in with it instead.');
    }
    throw err;
  }

  return jsonWithCookies(
    { user: { id: challenge.user_id, display_name: challenge.display_name } },
    [sessionSetCookie(url, session.token), challengeClearCookie(url)],
  );
}

async function loginOptions(env: Env, url: URL): Promise<Response> {
  // Discoverable credentials: no allowCredentials list, so the browser offers every passkey for this site.
  const options = await generateAuthenticationOptions({
    rpID: url.hostname,
    allowCredentials: [],
    userVerification: 'preferred',
  });
  const id = await storeChallenge(env, options.challenge, 'login', null, null);
  return jsonWithCookies(options, [challengeSetCookie(url, id)]);
}

function notRecognised(): Response {
  return apiError(401, 'unauthorized', "That passkey isn't registered on Termlink. Create an account instead.");
}

async function loginVerify(request: Request, env: Env, url: URL): Promise<Response> {
  const challenge = await takeChallenge(env, request, 'login');
  if (challenge === null) return challengeExpired();

  const body = await readJson(request);
  if (!isPlainObject(body) || typeof body.id !== 'string' || body.id.length === 0 || body.id.length > CREDENTIAL_ID_MAX_CHARS) {
    return verificationFailed();
  }
  const credentialId = body.id;

  const passkey = await env.DB.prepare(
    `SELECT p.id, p.user_id, p.public_key, p.counter, p.transports, u.display_name
       FROM passkeys p JOIN users u ON u.id = p.user_id
      WHERE p.id = ?`,
  )
    .bind(credentialId)
    .first<PasskeyLoginRow>();
  if (passkey === null) return notRecognised();

  // A discoverable sign-in names the account in userHandle. It must be the account that owns this passkey.
  const handle = isPlainObject(body.response) ? body.response.userHandle : undefined;
  if (typeof handle === 'string' && handle !== userHandleFor(passkey.user_id)) return notRecognised();

  const storedCounter = Number(passkey.counter);
  let verification;
  try {
    verification = await verifyAuthenticationResponse({
      response: body as unknown as AuthenticationResponseJSON,
      expectedChallenge: challenge.challenge,
      expectedOrigin: url.origin,
      expectedRPID: url.hostname,
      credential: {
        id: passkey.id,
        publicKey: b64UrlToBytes(passkey.public_key) as Uint8Array<ArrayBuffer>,
        counter: storedCounter,
        transports: transportsOf(passkey.transports),
      },
    });
  } catch {
    return notRecognised();
  }
  if (!verification.verified) return notRecognised();

  const newCounter = verification.authenticationInfo.newCounter;
  // The counter update is conditional on the value that was verified, so two concurrent
  // assertions cannot both sign in with the same signature counter.
  const advanced = await env.DB.prepare('UPDATE passkeys SET counter = ? WHERE id = ? AND counter = ?')
    .bind(newCounter, passkey.id, storedCounter)
    .run();
  if ((advanced.meta.changes ?? 0) === 0) return notRecognised();

  const session = await sessionStatement(env, passkey.user_id, nowSeconds());
  await session.statement.run();

  return jsonWithCookies(
    { user: { id: passkey.user_id, display_name: passkey.display_name } },
    [sessionSetCookie(url, session.token), challengeClearCookie(url)],
  );
}

async function logout(request: Request, env: Env, url: URL): Promise<Response> {
  const token = readCookie(request, SESSION_COOKIE);
  if (token !== null && token.length <= 128) {
    await env.DB.prepare('DELETE FROM sessions WHERE id_hash = ?').bind(await sha256Hex(token)).run();
  }
  return new Response(null, {
    status: 204,
    headers: [
      ['set-cookie', sessionClearCookie(url)],
      ['cache-control', 'no-store'],
    ],
  });
}

/**
 * Router for `/api/auth/*`. Every route is POST, is limited by AUTH_LIMITER, and must
 * come from this site's origin (the browser sends Origin on same-origin POSTs).
 */
export async function handleAuth(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method !== 'POST') {
    return apiError(405, 'method_not_allowed', 'method not allowed', { allow: 'POST' });
  }
  const limited = await rateLimited(request, env, 'AUTH_LIMITER', 'json');
  if (limited) return limited;

  const foreign = checkSameOrigin(request, url);
  if (foreign) return foreign;

  switch (url.pathname) {
    case '/api/auth/register/options':
      return registerOptions(request, env, url);
    case '/api/auth/register/verify':
      return registerVerify(request, env, url);
    case '/api/auth/login/options':
      return loginOptions(env, url);
    case '/api/auth/login/verify':
      return loginVerify(request, env, url);
    case '/api/auth/logout':
      return logout(request, env, url);
    default:
      return apiError(404, 'not_found', 'not found');
  }
}
