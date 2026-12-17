import { handleAdmin } from './admin';
import { detectClient } from './client';
import { jsonError, text } from './http';
import { rateLimited } from './ratelimit';
import { handlePublic } from './public';
import { handleMd, handlePsMenu, handlePsPull, handleShMenu, handleShPull } from './pulls';
import { isValidSlug } from './sanitize';
import { runRetention } from './retention';
import { nowSeconds } from './time';
import type { Env } from './types';

/**
 * Where a request goes. `api` covers every `/api` path (the API router keeps its
 * own method rules). The script and markdown kinds come from the pathname alone;
 * the menu at `/` is picked by the caller's User-Agent in the fetch handler.
 */
export type Route =
  | { kind: 'api' }
  | { kind: 'root' }
  | { kind: 'ps-pull'; slug: string }
  | { kind: 'sh-pull'; slug: string }
  | { kind: 'md'; slug: string }
  | { kind: 'method-not-allowed' }
  | { kind: 'app-shell' }
  | { kind: 'asset' };

const SCRIPT_PATH = /^\/([^/]+)(\/sh|\/md)?$/;
/** The SPA shell: the signed-in app at /app and the admin dashboard at /admin. */
const SHELL_PATH = /^\/(app|admin)(\/.*)?$/;
/** A typed code may use any letter case; it is lowercased before the slug check. */
const CODE_TEXT_RE = /^[A-Za-z0-9-]{1,64}$/;

export function matchRoute(method: string, pathname: string): Route {
  if (pathname === '/api' || pathname.startsWith('/api/')) return { kind: 'api' };

  const isRead = method === 'GET' || method === 'HEAD';
  if (pathname === '/') return isRead ? { kind: 'root' } : { kind: 'method-not-allowed' };
  if (SHELL_PATH.test(pathname)) return isRead ? { kind: 'app-shell' } : { kind: 'method-not-allowed' };

  const match = SCRIPT_PATH.exec(pathname);
  if (match === null) return { kind: 'asset' };

  const typed = match[1] ?? '';
  if (!CODE_TEXT_RE.test(typed)) return { kind: 'asset' };
  const slug = typed.toLowerCase();
  if (!isValidSlug(slug)) return { kind: 'asset' };

  if (!isRead) return { kind: 'method-not-allowed' };
  switch (match[2]) {
    case '/sh':
      return { kind: 'sh-pull', slug };
    case '/md':
      return { kind: 'md', slug };
    default:
      return { kind: 'ps-pull', slug };
  }
}

/**
 * Serves the SPA shell (dist/app.html) for any client. Falls back to the landing
 * page when the shell has not been built yet. `headers` is layered on top.
 */
async function serveAppShell(request: Request, env: Env, url: URL, headers?: Record<string, string>): Promise<Response> {
  let res = await env.ASSETS.fetch(new Request(new URL('/app.html', url), request));
  if (res.status === 404) {
    res = await env.ASSETS.fetch(new Request(new URL('/index.html', url), request));
  }
  if (headers === undefined) return res;
  const merged = new Headers(res.headers);
  for (const [name, value] of Object.entries(headers)) merged.set(name, value);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: merged });
}

function isAdminPath(pathname: string): boolean {
  return pathname === '/api/admin' || pathname.startsWith('/api/admin/');
}

function isPublicPath(pathname: string): boolean {
  return pathname === '/api/public' || pathname.startsWith('/api/public/');
}

async function handleApi(request: Request, env: Env, ctx: ExecutionContext, url: URL): Promise<Response> {
  if (isAdminPath(url.pathname)) {
    return handleAdmin(request, env, url);
  }
  if (isPublicPath(url.pathname)) {
    return handlePublic(request, env, ctx, url);
  }
  return jsonError(404, 'not found');
}

/**
 * Applies the per-client limiter a route calls for. Terminal pulls, menus and
 * markdown share the pull limiter and answer in plain text. Public API reads use
 * the API limiter and answer JSON. A browser opening a drop code is not a pull.
 */
async function rateLimitRoute(request: Request, env: Env, route: Route, url: URL): Promise<Response | null> {
  switch (route.kind) {
    case 'root':
    case 'ps-pull':
      if (detectClient(request, url) === 'browser') return null;
      return rateLimited(request, env, 'PULL_LIMITER', 'text');
    case 'sh-pull':
    case 'md':
      return rateLimited(request, env, 'PULL_LIMITER', 'text');
    case 'api':
      return isPublicPath(url.pathname) && request.method === 'GET'
        ? rateLimited(request, env, 'API_LIMITER', 'json')
        : null;
    default:
      return null;
  }
}

export default {
  async fetch(request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const route = matchRoute(request.method, url.pathname);

    if (route.kind === 'asset') {
      return env.ASSETS.fetch(request);
    }

    try {
      const denied = await rateLimitRoute(request, env, route, url);
      if (denied) return denied;

      switch (route.kind) {
        case 'api':
          return await handleApi(request, env, ctx, url);

        case 'root': {
          const client = detectClient(request, url);
          if (client === 'browser') return env.ASSETS.fetch(request);
          return client === 'powershell'
            ? await handlePsMenu(env, url.origin)
            : await handleShMenu(env, url.origin);
        }

        case 'app-shell':
          return await serveAppShell(request, env, url);

        case 'ps-pull':
          // A browser opening a drop code gets the SPA drop page, kept out of search.
          if (detectClient(request, url) === 'browser') {
            return await serveAppShell(request, env, url, { 'x-robots-tag': 'noindex' });
          }
          return await handlePsPull(env, ctx, route.slug, url.origin);

        case 'sh-pull':
          return await handleShPull(env, ctx, route.slug, url.origin);

        case 'md':
          return await handleMd(env, ctx, route.slug);

        case 'method-not-allowed':
          return text('method not allowed\n', 405, { allow: 'GET, HEAD' });
      }
    } catch (err) {
      console.error('unhandled error', err);
      return route.kind === 'api' ? jsonError(500, 'internal error') : text('internal error\n', 500);
    }
  },

  /** Hourly cron (wrangler.toml [triggers]): expire drops and prune old counters. */
  async scheduled(_controller, env: Env): Promise<void> {
    const result = await runRetention(env, nowSeconds());
    console.log('retention run', JSON.stringify(result));
  },
} satisfies ExportedHandler<Env>;
