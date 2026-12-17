// Cloudflare Turnstile verification for uploads. The secret never leaves the Worker,
// and the site key is public (served by /api/status). Verification is skipped only
// when no secret is set and TURNSTILE_BYPASS is "1", which is for local development.

import type { Env } from './types';

export const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;

export type TurnstileMode = 'verify' | 'bypass' | 'unconfigured';

export function turnstileMode(env: Pick<Env, 'TURNSTILE_SECRET' | 'TURNSTILE_BYPASS'>): TurnstileMode {
  if (typeof env.TURNSTILE_SECRET === 'string' && env.TURNSTILE_SECRET.length > 0) return 'verify';
  return env.TURNSTILE_BYPASS === '1' ? 'bypass' : 'unconfigured';
}

/**
 * Asks Turnstile whether a token is valid for this client. Any network or parse
 * failure counts as not verified, so an outage blocks uploads rather than letting
 * them through unchecked.
 */
export async function verifyTurnstile(
  token: string,
  remoteIp: string,
  secret: string,
  fetchFn: FetchFn = (input, init) => fetch(input, init),
): Promise<boolean> {
  const form = new FormData();
  form.set('secret', secret);
  form.set('response', token);
  if (remoteIp !== 'unknown') form.set('remoteip', remoteIp);
  try {
    const res = await fetchFn(SITEVERIFY_URL, { method: 'POST', body: form });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: unknown };
    return data.success === true;
  } catch {
    return false;
  }
}
