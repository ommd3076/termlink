// Public, unauthenticated read API. Every response here is subject to the
// server-enforced switches; when public pulls are paused each route returns 503.

import { listDrops } from './db';
import { json, jsonError } from './http';
import { pausedResponse } from './pull';
import { getSettings } from './settings';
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

  const drops = await listDrops(env.DB);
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

  return publicJson({ error: 'not found' }, 404);
}
