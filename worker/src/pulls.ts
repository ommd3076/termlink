// Route handlers for the non-API pull surfaces: raw combined markdown, the
// PowerShell and POSIX pull scripts, and the two interactive menus. Every pull
// goes through preparePull, so the paused switch and the not-found text stay
// identical across all of them.

import { b64ToBytes } from './base64';
import { listPublicDrops } from './db';
import { text } from './http';
import { recordPull } from './logging';
import type { MenuDrop } from './scripts-ps';
import { psMenuScript, psPullScript } from './scripts-ps';
import { shMenuScript, shPullScript } from './scripts-sh';
import { pausedResponse, preparePull } from './pull';
import { nowSeconds } from './time';
import { getSettings, modeFor } from './settings';
import type { Env } from './types';

/** Script responses are plain text and never cached or sniffed as HTML. */
export function scriptResponse(body: string): Response {
  return text(body, 200, {
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
}

/**
 * GET /<slug>/md. The combined bundle is served as a file download. It is always
 * md-only: per-file contents never appear in this route, whatever the switch says.
 */
export async function handleMd(env: Env, ctx: ExecutionContext, slug: string): Promise<Response> {
  const result = await preparePull(env, slug);
  if (!result.ok) return result.response;

  recordPull(env, ctx, {
    drop_slug: result.payload.slug,
    mode_served: 'md-only',
    client_type: 'md',
  });

  return new Response(b64ToBytes(result.payload.markdown_b64), {
    status: 200,
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      'content-disposition': `attachment; filename="${result.payload.markdown_filename}"`,
      'cache-control': 'no-store',
    },
  });
}

/** GET /<slug>: PowerShell pull script for `irm <host>/<slug> | iex`. */
export async function handlePsPull(
  env: Env,
  ctx: ExecutionContext,
  slug: string,
  origin: string,
): Promise<Response> {
  const result = await preparePull(env, slug, `Check the code, or run: irm ${origin} | iex`);
  if (!result.ok) return result.response;

  recordPull(env, ctx, {
    drop_slug: result.payload.slug,
    mode_served: result.payload.mode,
    client_type: 'powershell',
  });
  return scriptResponse(psPullScript(result.payload, { origin }));
}

/** GET /<slug>/sh: POSIX pull script for `curl -sL <host>/<slug>/sh | sh`. */
export async function handleShPull(
  env: Env,
  ctx: ExecutionContext,
  slug: string,
  origin: string,
): Promise<Response> {
  const result = await preparePull(env, slug, `Check the code, or run: curl -sL ${origin} | sh`);
  if (!result.ok) return result.response;

  recordPull(env, ctx, {
    drop_slug: result.payload.slug,
    mode_served: result.payload.mode,
    client_type: 'sh',
  });
  return scriptResponse(shPullScript(result.payload, { origin }));
}

/** Live drops for the interactive menus. Menu listings are not logged as pulls. */
async function menuDrops(env: Env): Promise<MenuDrop[]> {
  const drops = await listPublicDrops(env.DB, nowSeconds());
  return drops.map((d) => ({
    slug: d.slug,
    title: d.title,
    file_count: d.file_count,
    updated_at: d.updated_at,
  }));
}

/** Menu routes share the pause switch: a paused host answers 503 like every pull path. */
export async function handlePsMenu(env: Env, origin: string): Promise<Response> {
  const settings = await getSettings(env.DB);
  if (settings.public_pulls_enabled !== '1') return pausedResponse();

  const drops = await menuDrops(env);
  return scriptResponse(psMenuScript(drops, { origin, mode: modeFor(settings) }));
}

export async function handleShMenu(env: Env, origin: string): Promise<Response> {
  const settings = await getSettings(env.DB);
  if (settings.public_pulls_enabled !== '1') return pausedResponse();

  const drops = await menuDrops(env);
  return scriptResponse(shMenuScript(drops, { origin, mode: modeFor(settings) }));
}
