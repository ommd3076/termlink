import type { Env } from './types';
import { jsonError } from './http';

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
