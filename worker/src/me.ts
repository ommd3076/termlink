// Signed-in account reads: GET /api/me (who is signed in) and GET /api/me/drops (the
// live drops this account owns). Both answer with private, uncached JSON and are
// limited by the API limiter. Deletes of owned drops live in drops.ts.

import { getSessionUser } from './auth';
import { apiError, json } from './http';
import { rateLimited } from './ratelimit';
import { nowSeconds } from './time';
import type { Env } from './types';

/** How many of an account's drops the list returns. Newest first. */
export const MY_DROPS_LIMIT = 200;

export interface MyDropRow {
  code: string;
  title: string;
  created_at: number;
  expires_at: number | null;
  total_bytes: number;
  file_count: number;
  pull_count: number;
}

/** Live (not hidden, not expired) user drops owned by `ownerId`, newest first. */
export async function listOwnedDrops(db: D1Database, ownerId: string, now: number): Promise<MyDropRow[]> {
  const { results } = await db
    .prepare(
      `SELECT d.slug AS code, d.title AS title, d.created_at AS created_at, d.expires_at AS expires_at,
              d.total_bytes AS total_bytes, d.file_count AS file_count,
              (SELECT COUNT(*) FROM pull_logs p WHERE p.drop_slug = d.slug) AS pull_count
         FROM drops d
        WHERE d.owner_kind = 'user' AND d.owner_id = ? AND d.hidden = 0
          AND (d.expires_at IS NULL OR d.expires_at > ?)
        ORDER BY d.created_at DESC, d.slug
        LIMIT ?`,
    )
    .bind(ownerId, now, MY_DROPS_LIMIT)
    .all<Record<string, unknown>>();
  return results.map((r) => ({
    code: String(r.code),
    title: String(r.title),
    created_at: Number(r.created_at),
    expires_at: r.expires_at === null || r.expires_at === undefined ? null : Number(r.expires_at),
    total_bytes: Number(r.total_bytes),
    file_count: Number(r.file_count),
    pull_count: Number(r.pull_count),
  }));
}

/** Router for `/api/me` and `/api/me/*`. GET only. */
export async function handleMe(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method !== 'GET') return apiError(405, 'method_not_allowed', 'method not allowed', { allow: 'GET' });
  const limited = await rateLimited(request, env, 'API_LIMITER', 'json');
  if (limited) return limited;

  const user = await getSessionUser(request, env);
  if (url.pathname === '/api/me') {
    return json({ user: user === null ? null : { id: user.id, display_name: user.display_name } });
  }
  if (url.pathname === '/api/me/drops') {
    if (user === null) return apiError(401, 'unauthorized', 'Sign in to see your drops.');
    return json({ drops: await listOwnedDrops(env.DB, user.id, nowSeconds()) });
  }
  return apiError(404, 'not_found', 'not found');
}
