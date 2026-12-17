/** The screens served from dist/app.html. Chosen by pathname; no router library. */
export type Route =
  | { kind: 'app' }
  | { kind: 'admin' }
  | { kind: 'drop'; code: string }
  | { kind: 'notFound' };

const DROP_PATH = /^\/([0-9]+)$/;

/**
 * Parses a pathname. Trailing slashes are ignored, and `/app.html` and
 * `/admin.html` count as their screens so the Vite dev server can open them.
 * `/app/...` and `/admin/...` belong to their screen.
 */
export function parseRoute(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '').replace(/\.html$/, '') || '/';
  if (path === '/app' || path.startsWith('/app/')) return { kind: 'app' };
  if (path === '/admin' || path.startsWith('/admin/')) return { kind: 'admin' };
  const drop = DROP_PATH.exec(path);
  if (drop) return { kind: 'drop', code: drop[1]! };
  return { kind: 'notFound' };
}

/** Browser tab title for a route. */
export function titleForRoute(route: Route): string {
  switch (route.kind) {
    case 'app':
      return 'Your drops · Termlink';
    case 'admin':
      return 'Admin · Termlink';
    case 'drop':
      return `${route.code} · Termlink`;
    default:
      return 'Termlink';
  }
}
