/// <reference types="node" />
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { vi, describe, expect, it } from 'vitest';
import { buildSite, islandAssets, islandCssFromManifest } from '../../../scripts/build-site';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const ORIGIN = 'https://example.test';
const ROOT = resolve(__dirname, '../../..');

function build() {
  const outDir = mkdtempSync(join(tmpdir(), 'termlink-site-'));
  const result = buildSite({ outDir, origin: ORIGIN, date: '2026-12-18', root: ROOT });
  return { outDir, result };
}

describe('buildSite: static files', () => {
  it('writes robots.txt that allows the public site and blocks the app', () => {
    const { outDir } = build();
    const robots = readFileSync(join(outDir, 'robots.txt'), 'utf8');
    expect(robots).toContain('Allow: /');
    for (const p of ['/app', '/admin', '/api']) expect(robots).toContain(`Disallow: ${p}`);
    expect(robots).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
  });

  it('writes a sitemap with the build date as lastmod', () => {
    const outDir = mkdtempSync(join(tmpdir(), 'termlink-site-'));
    buildSite({
      outDir,
      origin: ORIGIN,
      date: '2026-12-18',
      root: ROOT,
      pages: [{ file: 'x/index.html', sitemap: true, meta: { title: 'X', description: 'X', path: '/x/' }, render: () => null }],
    });
    const xml = readFileSync(join(outDir, 'sitemap.xml'), 'utf8');
    expect(xml.startsWith('<?xml')).toBe(true);
    expect(xml).toContain('<urlset');
    expect(xml).toContain(`<loc>${ORIGIN}/x/</loc>`);
    expect(xml).toContain('<lastmod>2026-12-18</lastmod>');
  });

  it('writes llms.txt in llmstxt.org shape with the curl pattern', () => {
    const { outDir } = build();
    const llms = readFileSync(join(outDir, 'llms.txt'), 'utf8');
    expect(llms.startsWith('# Termlink\n')).toBe(true);
    expect(llms).toContain('> ');
    expect(llms).toContain(`curl -sL ${ORIGIN}/<code>/md`);
    expect(llms).toContain('## Guides');
  });

  it('writes a valid web manifest', () => {
    const { outDir } = build();
    const manifest = JSON.parse(readFileSync(join(outDir, 'manifest.webmanifest'), 'utf8'));
    expect(manifest.name).toBe('Termlink');
    expect(manifest.start_url).toBe('/');
  });

  it('writes one hashed stylesheet that contains the design tokens', () => {
    const { outDir, result } = build();
    expect(result.cssHref).toMatch(/^\/assets\/site-[0-9a-f]{10}\.css$/);
    const css = readFileSync(join(outDir, result.cssHref.slice(1)), 'utf8');
    expect(css).toContain('--paper: #FAF9F6');
    expect(css).toContain('.site-footer');
  });

  it('does not write ads.txt unless an AdSense client is set', () => {
    const { outDir } = build();
    expect(existsSync(join(outDir, 'ads.txt'))).toBe(false);
    expect(readdirSync(outDir).length).toBeGreaterThan(0);
  });
});

describe('buildSite: island stylesheets', () => {
  it('collects the css of the island entry and of its imported chunks once each', () => {
    const manifest = {
      'site/island.tsx': { file: 'assets/island-a.js', css: ['assets/tool-b.css'], imports: ['_shared.js'], isEntry: true },
      '_shared.js': { file: 'assets/shared-c.js', css: ['assets/shared-d.css', 'assets/tool-b.css'] },
    };
    expect(islandCssFromManifest(manifest)).toEqual(['/assets/tool-b.css', '/assets/shared-d.css']);
  });

  it('links every stylesheet the island manifest entry lists on the landing page', () => {
    const outDir = mkdtempSync(join(tmpdir(), 'termlink-site-island-'));
    mkdirSync(join(outDir, '.vite'), { recursive: true });
    writeFileSync(
      join(outDir, '.vite', 'manifest.json'),
      JSON.stringify({
        'site/island.tsx': { file: 'assets/island-a1.js', css: ['assets/tool-b2.css', 'assets/extra-c3.css'], isEntry: true },
      }),
    );
    const island = islandAssets(outDir);
    expect(island.islandSrc).toBe('/assets/island-a1.js');
    buildSite({ outDir, origin: ORIGIN, date: '2026-12-18', root: ROOT, ...island });
    const html = readFileSync(join(outDir, 'index.html'), 'utf8');
    for (const css of ['/assets/tool-b2.css', '/assets/extra-c3.css']) {
      expect(html).toContain(`<link rel="stylesheet" href="${css}"/>`);
    }
    expect(html).toContain('<script type="module" src="/assets/island-a1.js"></script>');
  });
});
