/// <reference types="node" />
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { vi, describe, expect, it, beforeAll } from 'vitest';
import { buildSite } from '../../../scripts/build-site';
import { ALL_GUIDES } from '../../site/guides/data';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const ORIGIN = 'https://example.test';
const ROOT = resolve(__dirname, '../../..');

const pages = new Map<string, string>();

beforeAll(() => {
  const outDir = mkdtempSync(join(tmpdir(), 'termlink-guides-'));
  buildSite({ outDir, origin: ORIGIN, date: '2026-12-18', root: ROOT });
  for (const g of ALL_GUIDES) {
    pages.set(g.slug, readFileSync(join(outDir, 'guides', g.slug, 'index.html'), 'utf8'));
  }
}, 60_000);

function articleText(html: string): string {
  const article = /<article[\s\S]*?<\/article>/.exec(html)?.[0] ?? '';
  const noScript = article.replace(/<script[\s\S]*?<\/script>/g, ' ');
  return noScript
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'");
}

describe('guides: content contract', () => {
  it('has at least the 16 launch guides', () => {
    expect(ALL_GUIDES.length).toBeGreaterThanOrEqual(16);
  });

  it.each(ALL_GUIDES.map((g) => g.slug))('%s is 600 to 1200 words', (slug) => {
    const words = articleText(pages.get(slug) ?? '').split(/\s+/).filter(Boolean).length;
    expect(words).toBeGreaterThanOrEqual(600);
    expect(words).toBeLessThanOrEqual(1200);
  });

  it.each(ALL_GUIDES.map((g) => g.slug))('%s has no unfilled origin placeholder', (slug) => {
    expect(pages.get(slug)).not.toContain('{origin}');
    expect(pages.get(slug)).toContain(ORIGIN);
  });

  it.each(ALL_GUIDES.map((g) => g.slug))('%s has three to five FAQs', (slug) => {
    const guide = ALL_GUIDES.find((g) => g.slug === slug);
    expect(guide?.faqs.length).toBeGreaterThanOrEqual(3);
    expect(guide?.faqs.length).toBeLessThanOrEqual(5);
  });

  it.each(ALL_GUIDES.map((g) => g.slug))('%s links only to guides that exist', (slug) => {
    const guide = ALL_GUIDES.find((g) => g.slug === slug);
    const known = new Set(ALL_GUIDES.map((g) => g.slug));
    for (const rel of guide?.related ?? []) {
      expect(known.has(rel)).toBe(true);
      expect(rel).not.toBe(slug);
    }
  });

  it.each(ALL_GUIDES.map((g) => g.slug))('%s emits breadcrumb and FAQ JSON-LD that parse', (slug) => {
    const html = pages.get(slug) ?? '';
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) =>
      JSON.parse(m[1] ?? 'null'),
    );
    const types = blocks.map((b) => b['@type']);
    expect(types).toContain('BreadcrumbList');
    expect(types).toContain('FAQPage');
  });

  it('keeps the copy script and copy buttons on guides', () => {
    const html = pages.get('share-files-to-powershell') ?? '';
    expect(html).toContain('data-copy=');
    expect(html).toContain("addEventListener('click'");
  });
});
