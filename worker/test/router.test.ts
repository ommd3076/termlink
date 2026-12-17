import { describe, it, expect } from 'vitest';
import worker, { matchRoute } from '../src/index';
import { isValidSlug } from '../src/sanitize';
import { fakeD1 } from './fake-d1';
import type { Env } from '../src/types';

describe('matchRoute (GET)', () => {
  const cases: [string, ReturnType<typeof matchRoute>][] = [
    ['/', { kind: 'root' }],
    ['/smoke-test', { kind: 'ps-pull', slug: 'smoke-test' }],
    ['/12', { kind: 'ps-pull', slug: '12' }],
    ['/smoke-test/sh', { kind: 'sh-pull', slug: 'smoke-test' }],
    ['/smoke-test/md', { kind: 'md', slug: 'smoke-test' }],
    ['/assets/x.js', { kind: 'asset' }],
    ['/assets/index-abc.js', { kind: 'asset' }],
    ['/favicon.svg', { kind: 'asset' }],
    ['/api/admin/session', { kind: 'api' }],
    ['/api/public/drops', { kind: 'api' }],
    ['/api', { kind: 'api' }],
    ['/Bad', { kind: 'ps-pull', slug: 'bad' }],
    ['/K7Q2MX', { kind: 'ps-pull', slug: 'k7q2mx' }],
    ['/482/SH', { kind: 'asset' }],
    ['/482/Sh', { kind: 'asset' }],
    ['/Smoke_Test', { kind: 'asset' }],
    ['/API', { kind: 'asset' }],
    ['/Assets', { kind: 'asset' }],
    ['/a/b/c', { kind: 'asset' }],
    ['/assets', { kind: 'asset' }],
    ['/sh', { kind: 'asset' }],
    ['/smoke-test/', { kind: 'asset' }],
    ['/index.html', { kind: 'asset' }],
  ];

  for (const [path, expected] of cases) {
    it(`${path} -> ${expected.kind}`, () => {
      expect(matchRoute('GET', path)).toEqual(expected);
    });
  }

  it('treats HEAD like GET on script routes', () => {
    expect(matchRoute('HEAD', '/smoke-test')).toEqual({ kind: 'ps-pull', slug: 'smoke-test' });
    expect(matchRoute('HEAD', '/')).toEqual({ kind: 'root' });
  });
});

describe('matchRoute (other methods)', () => {
  it('answers 405 on script and markdown routes', () => {
    expect(matchRoute('POST', '/smoke-test')).toEqual({ kind: 'method-not-allowed' });
    expect(matchRoute('PUT', '/smoke-test/sh')).toEqual({ kind: 'method-not-allowed' });
    expect(matchRoute('DELETE', '/smoke-test/md')).toEqual({ kind: 'method-not-allowed' });
    expect(matchRoute('POST', '/')).toEqual({ kind: 'method-not-allowed' });
  });

  it('leaves non-GET requests to static paths and the API alone', () => {
    expect(matchRoute('POST', '/assets/x.js')).toEqual({ kind: 'asset' });
    expect(matchRoute('PUT', '/api/admin/drops/smoke-test')).toEqual({ kind: 'api' });
  });
});

describe('matchRoute (typed codes)', () => {
  it('lowercases a typed code so any letter case reaches the drop', () => {
    expect(matchRoute('GET', '/K7Q2MX')).toEqual({ kind: 'ps-pull', slug: 'k7q2mx' });
    expect(matchRoute('GET', '/Smoke-Test/MD')).toEqual({ kind: 'asset' });
    expect(matchRoute('GET', '/Smoke-Test/md')).toEqual({ kind: 'md', slug: 'smoke-test' });
  });

  it('still sends reserved names to the static assets in any case', () => {
    expect(matchRoute('GET', '/Admin')).toEqual({ kind: 'asset' });
    expect(matchRoute('GET', '/SH')).toEqual({ kind: 'asset' });
  });
});

describe('matchRoute (app shell)', () => {
  it.each(['/app', '/app/', '/app/drops', '/admin', '/admin/', '/admin/drops/abc'])('%s -> app-shell', (path) => {
    expect(matchRoute('GET', path)).toEqual({ kind: 'app-shell' });
    expect(matchRoute('HEAD', path)).toEqual({ kind: 'app-shell' });
  });

  it('answers 405 to writes on the shell paths', () => {
    expect(matchRoute('POST', '/app')).toEqual({ kind: 'method-not-allowed' });
    expect(matchRoute('DELETE', '/admin/x')).toEqual({ kind: 'method-not-allowed' });
  });

  it('keeps case-sensitive matching and leaves lookalikes to the assets', () => {
    expect(matchRoute('GET', '/Application')).toEqual({ kind: 'ps-pull', slug: 'application' });
    expect(matchRoute('GET', '/appendix/x')).toEqual({ kind: 'asset' });
  });
});

describe('reserved slugs', () => {
  it.each(['app', 'guides', 'legal', 'og', 'sitemap.xml', 'llms.txt', 'ads.txt', 'manifest.webmanifest'])(
    '%s is not a drop code',
    (slug) => {
      expect(isValidSlug(slug)).toBe(false);
    },
  );

  it('a typed reserved word goes to the assets, not a pull', () => {
    expect(matchRoute('GET', '/App')).toEqual({ kind: 'asset' });
    expect(matchRoute('GET', '/app')).toEqual({ kind: 'app-shell' });
  });
});

function shellEnv(assets: Record<string, string | 404>) {
  const { env, ctx, flush } = fakeD1();
  const requested: string[] = [];
  const ASSETS = {
    fetch: async (req: Request) => {
      const path = new URL(req.url).pathname;
      requested.push(path);
      const body = assets[path];
      if (body === undefined || body === 404) return new Response('nope', { status: 404 });
      return new Response(body, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
    },
  };
  return { env: { ...env, ASSETS } as unknown as Env, ctx, flush, requested };
}

const BROWSER = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120' };

describe('worker fetch: app shell', () => {
  it('serves /app.html for /app and /app/* to any client', async () => {
    const { env, ctx, requested } = shellEnv({ '/app.html': 'SHELL', '/index.html': 'LANDING' });
    const res = await worker.fetch(new Request('https://termlink.example/app/drops', { headers: BROWSER }), env, ctx);
    expect(await res.text()).toBe('SHELL');
    expect(requested).toEqual(['/app.html']);
    const curl = await worker.fetch(new Request('https://termlink.example/app', { headers: { 'user-agent': 'curl/8.0' } }), env, ctx);
    expect(await curl.text()).toBe('SHELL');
  });

  it('serves /admin and /admin/* from the shell', async () => {
    const { env, ctx } = shellEnv({ '/app.html': 'SHELL' });
    const res = await worker.fetch(new Request('https://termlink.example/admin/anything', { headers: BROWSER }), env, ctx);
    expect(await res.text()).toBe('SHELL');
  });

  it('falls back to /index.html when app.html is missing', async () => {
    const { env, ctx, requested } = shellEnv({ '/index.html': 'LANDING' });
    const res = await worker.fetch(new Request('https://termlink.example/app', { headers: BROWSER }), env, ctx);
    expect(await res.text()).toBe('LANDING');
    expect(requested).toEqual(['/app.html', '/index.html']);
  });

  it('serves the shell for a browser opening a drop code, marked noindex', async () => {
    const { env, ctx } = shellEnv({ '/app.html': 'SHELL' });
    const res = await worker.fetch(new Request('https://termlink.example/K7Q2MX', { headers: BROWSER }), env, ctx);
    expect(await res.text()).toBe('SHELL');
    expect(res.headers.get('x-robots-tag')).toBe('noindex');
  });

  it('keeps the pull script for terminal clients on a drop code', async () => {
    const { env, ctx } = shellEnv({ '/app.html': 'SHELL' });
    const ps = await worker.fetch(
      new Request('https://termlink.example/smoke-test', { headers: { 'user-agent': 'WindowsPowerShell/5.1' } }),
      env,
      ctx,
    );
    const text = await ps.text();
    expect(text).toContain('$slug = ');
    expect(ps.headers.get('x-robots-tag')).toBeNull();
    const sh = await worker.fetch(new Request('https://termlink.example/smoke-test', { headers: { 'user-agent': 'curl/8.0' } }), env, ctx);
    expect(sh.headers.get('x-robots-tag')).toBeNull();
    expect(await sh.text()).toContain('$slug = ');
  });

  it('leaves the /sh and /md routes unchanged for browsers', async () => {
    const { env, ctx } = shellEnv({ '/app.html': 'SHELL' });
    const md = await worker.fetch(new Request('https://termlink.example/smoke-test/md', { headers: BROWSER }), env, ctx);
    expect(md.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
  });
});
