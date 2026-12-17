import { handleAdmin } from './admin';
import { jsonError } from './http';
import { handlePublic } from './public';
import type { Env } from './types';

function isAdminPath(pathname: string): boolean {
  return pathname === '/api/admin' || pathname.startsWith('/api/admin/');
}

function isPublicPath(pathname: string): boolean {
  return pathname === '/api/public' || pathname.startsWith('/api/public/');
}

export default {
  async fetch(request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (!url.pathname.startsWith('/api/') && url.pathname !== '/api') {
      return env.ASSETS.fetch(request);
    }

    try {
      if (isAdminPath(url.pathname)) {
        return await handleAdmin(request, env, url);
      }
      if (isPublicPath(url.pathname)) {
        return await handlePublic(request, env, ctx, url);
      }
      return jsonError(404, 'not found');
    } catch (err) {
      console.error('unhandled error', err);
      return jsonError(500, 'internal error');
    }
  },
} satisfies ExportedHandler<Env>;
