import type { Env } from './types';
import { apiError, jsonError } from './http';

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

/** A signed-in account. Passkey sessions fill this in; until then nobody is signed in. */
export interface SessionUser {
  id: string;
  display_name: string;
}

/**
 * The signed-in user for this request, or null. Guest-only today: every request is
 * a guest until the passkey sessions land, and then this reads the `tl_session` cookie.
 */
export async function getSessionUser(_request: Request, _env: Pick<Env, 'DB'>): Promise<SessionUser | null> {
  return null;
}

/** SHA-256 hex of a string. Used to store token hashes, never the tokens themselves. */
export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
