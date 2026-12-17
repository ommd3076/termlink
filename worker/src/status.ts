// GET /api/status: what the upload page needs before it shows the form. Safe to
// call often; it reads the day's budget (cached per isolate) and nothing else.

import { getSessionUser } from './auth';
import { json } from './http';
import { rateLimited } from './ratelimit';
import { turnstileMode } from './turnstile';
import { CAPACITY_MESSAGE, safeBudget } from './usage';
import { TIER_LIMITS } from './validate';
import type { Env } from './types';

const WARN_MESSAGE = "Termlink is close to today's free capacity. Large uploads may be paused soon.";

export async function handleStatus(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') {
    return json({ error: 'method_not_allowed', message: 'method not allowed' }, { status: 405, headers: { allow: 'GET' } });
  }
  const limited = await rateLimited(request, env, 'API_LIMITER', 'json');
  if (limited) return limited;

  const budget = await safeBudget(env);
  const session = await getSessionUser(request, env);
  const level = budget?.level ?? 'ok';
  const message = level === 'brake' ? CAPACITY_MESSAGE : level === 'warn' ? WARN_MESSAGE : undefined;

  return json({
    uploads_open: level !== 'brake' && turnstileMode(env) !== 'unconfigured',
    level,
    ...(message === undefined ? {} : { message }),
    turnstile_site_key: env.TURNSTILE_SITE_KEY ?? '',
    limits: {
      guest: publicLimits(TIER_LIMITS.guest),
      user: publicLimits(TIER_LIMITS.user),
    },
    signed_in: session !== null,
  });
}

function publicLimits(l: (typeof TIER_LIMITS)['guest']) {
  return { max_bytes: l.max_bytes, max_files: l.max_files, ttl_hours: l.ttl_hours };
}
