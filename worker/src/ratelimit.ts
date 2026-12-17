// Per-client rate limits on Workers Rate Limiting bindings (free plan). A client is
// identified by a SHA-256 digest of its IP and a fixed salt. The digest is only
// used as the limiter key and is never stored, so the raw IP never reaches a
// binding or a log. Bindings that are not configured (tests, local dev) allow every
// request. A valid admin key bypasses every limiter. A limiter error fails open,
// since a counter outage should not take the whole site down.

import { checkAdmin } from './auth';
import { json, text } from './http';
import type { Env, LimiterBinding } from './types';

export const RATE_WINDOW_SECONDS = 60;
export const RATE_LIMIT_SALT = 'termlink:ratelimit:v1';

const SLOW_PULLS_TEXT = 'Slow down: too many pulls. Try again in a minute.\n';

export type LimitStyle = 'json' | 'text';

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** SHA-256 hex of the salt and a value. Used for limiter keys and abuse-report IP hashes. */
export async function hashWithSalt(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${RATE_LIMIT_SALT}|${value}`));
  return toHex(digest);
}

/** The caller's IP as reported by Cloudflare. Requests without it share one bucket. */
export function clientIp(request: Request): string {
  return request.headers.get('cf-connecting-ip') ?? 'unknown';
}

/** Returns a 429 response when the caller is over `binding`'s limit, otherwise null. */
export async function rateLimited(
  request: Request,
  env: Partial<Record<LimiterBinding, RateLimit>> & Pick<Env, 'ADMIN_KEY'>,
  binding: LimiterBinding,
  style: LimitStyle,
): Promise<Response | null> {
  const limiter = env[binding];
  if (limiter === undefined) return null;
  if (checkAdmin(request, env) === null) return null;

  let success = true;
  try {
    const key = await hashWithSalt(clientIp(request));
    ({ success } = await limiter.limit({ key }));
  } catch (err) {
    console.error(`rate limiter ${binding} failed open`, err);
    return null;
  }
  if (success) return null;

  const headers = { 'retry-after': String(RATE_WINDOW_SECONDS) };
  if (style === 'text') {
    return text(SLOW_PULLS_TEXT, 429, headers);
  }
  return json(
    { error: 'rate_limited', message: 'Too many requests. Try again in a minute.', retry_after: RATE_WINDOW_SECONDS },
    { status: 429, headers },
  );
}
