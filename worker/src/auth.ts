import type { Env } from './types';
import { apiError, jsonError } from './http';
import { readCookie, SESSION_COOKIE } from './cookies';
import { nowSeconds } from './time';

/**
 * Constant-time string comparison. Always walks the longer of the two inputs so
 * the running time does not depend on where the first mismatch occurs, and a
 * length mismatch is folded into the accumulator instead of returning early.
 */
export function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  const max = Math.max(x.length, y.length);
  let diff = x.length ^ y.length;
  for (let i = 0; i < max; i++) {
    diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  }
  return diff === 0;
}

const BEARER_RE = /^bearer\s+(.+)$/i;

/**
 * Returns an error Response when the request is not authorized for the admin
 * API, or null when it is. Requires `Authorization: Bearer <env.ADMIN_KEY>`.
 */
export function checkAdmin(request: Request, env: Pick<Env, 'ADMIN_KEY'>): Response | null {
  const expected = env.ADMIN_KEY ?? '';
  if (expected.length === 0) {
    return jsonError(503, 'admin key not configured');
  }

  const header = request.headers.get('authorization') ?? '';
  const match = BEARER_RE.exec(header.trim());
  const token = match?.[1]?.trim() ?? '';
  if (token.length === 0 || !timingSafeEqual(token, expected)) {
    return jsonError(401, 'unauthorized');
  }
  return null;
}

/**
 * CSRF guard for state-changing routes. The browser sends Origin on every same-site POST,
 * DELETE and PATCH, so a request whose Origin is anything else (or missing) comes from a
 * cross-site page and is refused. Returns an error Response, or null when the origin matches.
 */
export function checkSameOrigin(request: Request, url: URL): Response | null {
  if (request.headers.get('origin') === url.origin) return null;
  return apiError(403, 'forbidden', 'This request must come from the Termlink site.');
}

/**
 * CSRF guard for drop routes that change state. Only a request that carries the
 * session cookie can act as a signed-in user, so only those requests need a
 * same-site Origin. Guest uploads and deletes use a token rather than ambient
 * credentials, so terminal clients that send no Origin keep working.
 */
export function checkSessionOrigin(request: Request, url: URL): Response | null {
  return readCookie(request, SESSION_COOKIE) === null ? null : checkSameOrigin(request, url);
}

/** A signed-in account. */
export interface SessionUser {
  id: string;
  display_name: string;
}

/** Session lookups already made for a request, so every handler on it shares one query. */
const sessionLookups = new WeakMap<Request, Promise<SessionUser | null>>();

/**
 * The signed-in user for this request, or null. Reads the tl_session cookie, hashes
 * it and makes one indexed query for a live session joined to its user. The result
 * is cached on the Request object, so a route that asks twice pays once.
 */
export function getSessionUser(request: Request, env: Pick<Env, 'DB'>): Promise<SessionUser | null> {
  let pending = sessionLookups.get(request);
  if (pending === undefined) {
    pending = lookupSession(request, env);
    sessionLookups.set(request, pending);
  }
  return pending;
}

async function lookupSession(request: Request, env: Pick<Env, 'DB'>): Promise<SessionUser | null> {
  const token = readCookie(request, SESSION_COOKIE);
  if (token === null || token.length > 128) return null;

  const row = await env.DB.prepare(
    `SELECT u.id AS id, u.display_name AS display_name
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id_hash = ? AND s.expires_at > ?`,
  )
    .bind(await sha256Hex(token), nowSeconds())
    .first<{ id: string; display_name: string }>();
  return row === null ? null : { id: String(row.id), display_name: String(row.display_name) };
}

/** SHA-256 hex of a string. Used to store token hashes, never the tokens themselves. */
export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
