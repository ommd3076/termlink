// Public, unauthenticated read API. Every response here is subject to the
// server-enforced switches; when public pulls are paused each route returns 503.

import { listPublicDrops } from './db';
import { json, jsonError } from './http';
import { recordPull } from './logging';
import { pausedResponse, preparePull } from './pull';
import { getSettings } from './settings';
import { nowSeconds } from './time';
import type { Env } from './types';

const PUBLIC_CORS = { 'access-control-allow-origin': '*' } as const;

function publicJson(data: unknown, status = 200): Response {
  return json(data, { status, headers: PUBLIC_CORS });
}

function methodNotAllowed(): Response {
  return jsonError(405, 'method not allowed', { allow: 'GET', ...PUBLIC_CORS });
}

async function handleDropsList(env: Env): Promise<Response> {
  const settings = await getSettings(env.DB);
  if (settings.public_pulls_enabled !== '1') return pausedResponse();

  const drops = await listPublicDrops(env.DB, nowSeconds());
  return publicJson({
    drops: drops.map((d) => ({
      slug: d.slug,
      title: d.title,
      tags: d.tags,
      file_count: d.file_count,
      updated_at: d.updated_at,
    })),
  });
}

/**
 * GET /api/public/drops/:slug. The payload comes straight from preparePull, so
 * the per-file list exists only while dynamic write is on; query parameters are
 * never read. A paused server answers with the shared 503 text response.
 */
async function handleDropGet(env: Env, ctx: ExecutionContext, rawSlug: string): Promise<Response> {
  let slug: string;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    return publicJson({ error: 'not found' }, 404);
  }

  const result = await preparePull(env, slug);
  if (!result.ok) {
    if (result.reason === 'paused') return result.response;
    return publicJson({ error: 'not found' }, 404);
  }

  recordPull(env, ctx, {
    drop_slug: result.payload.slug,
    mode_served: result.payload.mode,
    client_type: 'api',
  });
  return publicJson(result.payload);
}

/**
 * Router for `/api/public/*`. Only GET is accepted. Paused responses reuse the
 * central pause response so the body and headers match every other pull path.
 */
export async function handlePublic(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  url: URL,
): Promise<Response> {
  if (request.method !== 'GET') return methodNotAllowed();

  const route = url.pathname.slice('/api/public'.length);
  if (route === '/drops') return handleDropsList(env);

  const drop = /^\/drops\/([^/]+)$/.exec(route);
  if (drop?.[1] !== undefined) return handleDropGet(env, ctx, drop[1]);

  return publicJson({ error: 'not found' }, 404);
}
