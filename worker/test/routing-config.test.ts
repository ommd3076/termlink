import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker, { matchRoute } from '../src/index';
import type { Env } from '../src/types';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const toml = readFileSync(join(ROOT, 'wrangler.toml'), 'utf8');

/** The run_worker_first array from wrangler.toml. */
function runWorkerFirst(): string[] {
  const match = /^run_worker_first\s*=\s*\[(.*)\]\s*$/m.exec(toml);
  if (!match) throw new Error('run_worker_first array not found in wrangler.toml');
  return [...(match[1] ?? '').matchAll(/"([^"]*)"/g)].map((m) => m[1] ?? '');
}

/**
 * Mirrors the Workers rule semantics: a path goes to the Worker when some
 * positive rule matches and no negative rule ("!/...") does. `*` matches any run
 * of characters, including slashes.
 */
function globToRegExp(glob: string): RegExp {
  const escaped = glob.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`);
}

function runsInWorker(path: string): boolean {
  const rules = runWorkerFirst();
  const positive = rules.filter((r) => !r.startsWith('!'));
  const negative = rules.filter((r) => r.startsWith('!')).map((r) => r.slice(1));
  const hit = positive.some((r) => globToRegExp(r).test(path));
  const excluded = negative.some((r) => globToRegExp(r).test(path));
  return hit && !excluded;
}

describe('wrangler.toml asset routing', () => {
  it('uses a pattern list with 404-page for missing paths', () => {
    expect(runWorkerFirst()).toEqual(['/*', '!/assets/*', '!/guides/*', '!/legal/*', '!/og/*', '!/*.*']);
    expect(toml).toMatch(/not_found_handling\s*=\s*"404-page"/);
  });

  it('keeps static guides, legal pages, images, assets and root files off the Worker', () => {
    const staticPaths = [
      '/assets/index-CJthG9RJ.js',
      '/assets/index-abc.css',
      '/guides/what-is-file-sharing',
      '/legal/terms',
      '/legal/privacy',
      '/legal/abuse',
      '/og/home.png',
      '/robots.txt',
      '/sitemap.xml',
      '/llms.txt',
      '/favicon.svg',
      '/ads.txt',
    ];
    for (const p of staticPaths) expect(runsInWorker(p), p).toBe(false);
  });

  it('sends drop codes, the SPA shell, the landing page and the API to the Worker', () => {
    const workerPaths = ['/', '/app', '/app/drops', '/admin', '/admin/drops', '/482', '/482/sh', '/482/md', '/api/public/drops', '/api/admin/session'];
    for (const p of workerPaths) expect(runsInWorker(p), p).toBe(true);
  });
});

describe('Worker routing assumptions', () => {
  it('maps the SPA shell and browser drop pages to the app-shell and drop routes', () => {
    expect(matchRoute('GET', '/app')).toEqual({ kind: 'app-shell' });
    expect(matchRoute('GET', '/app/anything')).toEqual({ kind: 'app-shell' });
    expect(matchRoute('GET', '/admin')).toEqual({ kind: 'app-shell' });
    expect(matchRoute('GET', '/482')).toEqual({ kind: 'ps-pull', slug: '482' });
  });

  it('hands static-looking and unknown paths to the Asset binding, so a missing route is the asset 404', async () => {
    expect(matchRoute('GET', '/guides/missing')).toEqual({ kind: 'asset' });
    expect(matchRoute('GET', '/no/such/route')).toEqual({ kind: 'asset' });

    const seen: string[] = [];
    const env = {
      ADMIN_KEY: 'k',
      DB: {} as D1Database,
      ASSETS: {
        fetch: async (req: Request) => {
          seen.push(new URL(req.url).pathname);
          return new Response('not found', { status: 404 });
        },
      } as unknown as Fetcher,
    } as Env;
    const res = await worker.fetch(new Request('https://termlink.example/no/such/route'), env, {
      waitUntil: () => undefined,
    } as unknown as ExecutionContext);
    expect(res.status).toBe(404);
    expect(seen).toEqual(['/no/such/route']);
  });
});
