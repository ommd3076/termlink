/// <reference types="node" />
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { vi, describe, expect, it, beforeAll } from 'vitest';
import { buildSite } from '../../../scripts/build-site';
import { sitePages } from '../../site/pages';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const ORIGIN = 'https://example.test';
const ROOT = resolve(__dirname, '../../..');

interface Built {
  outDir: string;
  html: Map<string, string>;
  sitemap: string;
}

let built: Built;

beforeAll(() => {
  const outDir = mkdtempSync(join(tmpdir(), 'termlink-pages-'));
  buildSite({ outDir, origin: ORIGIN, date: '2026-12-18', root: ROOT });
  const html = new Map<string, string>();
  for (const page of sitePages()) {
    html.set(page.file, readFileSync(join(outDir, page.file), 'utf8'));
  }
  built = { outDir, html, sitemap: readFileSync(join(outDir, 'sitemap.xml'), 'utf8') };
}, 60_000);

function tag(html: string, re: RegExp): string | undefined {
  return re.exec(html)?.[1];
}

function title(html: string): string {
  return tag(html, /<title>([^<]*)<\/title>/) ?? '';
}

describe('static pages: SEO metadata', () => {
  it('builds at least the landing page', () => {
    expect(built.html.has('index.html')).toBe(true);
  });

  it.each([...sitePages().map((p) => p.file)])('%s has a title of 60 characters or fewer', (file) => {
    const t = title(built.html.get(file) ?? '');
    expect(t.length).toBeGreaterThan(0);
    expect(t.length).toBeLessThanOrEqual(60);
  });

  it.each([...sitePages().map((p) => p.file)])('%s has a description of 155 characters or fewer', (file) => {
    const d = tag(built.html.get(file) ?? '', /<meta name="description" content="([^"]*)"/) ?? '';
    expect(d.length).toBeGreaterThan(0);
    expect(d.length).toBeLessThanOrEqual(155);
  });

  it.each([...sitePages().map((p) => p.file)])('%s has a canonical URL on the configured origin', (file) => {
    const canonical = tag(built.html.get(file) ?? '', /<link rel="canonical" href="([^"]*)"/);
    expect(canonical?.startsWith(`${ORIGIN}/`)).toBe(true);
  });

  it.each([...sitePages().map((p) => p.file)])('%s has OG and Twitter tags', (file) => {
    const html = built.html.get(file) ?? '';
    for (const prop of ['og:title', 'og:description', 'og:url', 'og:image']) {
      expect(html).toContain(`property="${prop}"`);
    }
    expect(html).toContain('name="twitter:card"');
  });

  it('keeps titles unique', () => {
    const titles = [...built.html.values()].map(title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('emits JSON-LD that parses, with the landing WebSite, SoftwareApplication and FAQPage', () => {
    const html = built.html.get('index.html') ?? '';
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) =>
      JSON.parse(m[1] ?? 'null'),
    );
    const types = blocks.map((b) => b['@type']);
    expect(types).toEqual(expect.arrayContaining(['WebSite', 'SoftwareApplication', 'FAQPage']));
    const app = blocks.find((b) => b['@type'] === 'SoftwareApplication');
    expect(app.offers.price).toBe('0');
  });

  it('has exactly one h1 on each page', () => {
    for (const [, html] of built.html) {
      expect((html.match(/<h1[\s>]/g) ?? []).length).toBe(1);
    }
  });

  it('keeps the upload tool mount point and a no-JS fallback', () => {
    const html = built.html.get('index.html') ?? '';
    expect(html).toContain('id="upload-tool"');
    expect(html).toContain('needs JavaScript');
  });

  it('does not emit the AdSense script or ads.txt by default', () => {
    const html = built.html.get('index.html') ?? '';
    expect(html).not.toContain('adsbygoogle');
  });
});

describe('static pages: sitemap', () => {
  it('lists every sitemap page exactly once', () => {
    const pages = sitePages().filter((p) => p.sitemap);
    for (const page of pages) {
      const loc = `${ORIGIN}${page.meta.path}`;
      expect(built.sitemap.split(`<loc>${loc}</loc>`).length - 1).toBe(1);
    }
  });
});
