/// <reference types="node" />
// Technical SEO quality gates. Written against the data, not a fixed list, so
// they keep passing as guides and groups are added.
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { vi, describe, expect, it, beforeAll } from 'vitest';
import { buildSite, SITEMAP_URL_LIMIT } from '../../../scripts/build-site';
import { sitePages } from '../../site/pages';
import { ALL_GUIDES } from '../../site/guides/data';
import { groupSlug, groupsOf } from '../../site/guides/groups';
import { hubCopy } from '../../site/guides/hubCopy';
import { relatedFor } from '../../site/guides/related';
import { INDEXNOW_KEY } from '../../site/config';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const ORIGIN = 'https://example.test';
const ROOT = resolve(__dirname, '../../..');
const DATE = '2026-12-18';

let outDir: string;
const html = new Map<string, string>();
let sitemap = '';
let feed = '';

beforeAll(() => {
  outDir = mkdtempSync(join(tmpdir(), 'termlink-seo-'));
  buildSite({ outDir, origin: ORIGIN, date: DATE, root: ROOT });
  for (const page of sitePages()) html.set(page.file, readFileSync(join(outDir, page.file), 'utf8'));
  sitemap = readFileSync(join(outDir, 'sitemap.xml'), 'utf8');
  feed = readFileSync(join(outDir, 'feed.xml'), 'utf8');
});

const indexable = () => sitePages().filter((p) => !p.meta.noindex);

function decode(s: string): string {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function meta(page: string, re: RegExp): string {
  return decode(re.exec(html.get(page) ?? '')?.[1] ?? '');
}

function jsonLd(page: string): object[] {
  return [...(html.get(page) ?? '').matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
    (m) => JSON.parse(m[1] ?? 'null') as object,
  );
}

function article(page: string): string {
  return /<article[\s\S]*?<\/article>/.exec(html.get(page) ?? '')?.[0] ?? '';
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Stack-based well-formedness check for the feed. No XML parser is a dependency here. */
function wellFormedXml(xml: string): boolean {
  const stack: string[] = [];
  const tokens = xml.replace(/<\?[\s\S]*?\?>/g, '').match(/<\/?[A-Za-z][^>]*>|<[A-Za-z][^>]*\/>/g) ?? [];
  for (const t of tokens) {
    if (t.endsWith('/>')) continue;
    const name = /^<\/?([A-Za-z][\w:-]*)/.exec(t)?.[1] ?? '';
    if (t.startsWith('</')) {
      if (stack.pop() !== name) return false;
    } else {
      stack.push(name);
    }
  }
  const bareAmpersand = /&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(xml);
  return stack.length === 0 && !bareAmpersand;
}

const guideSlugs = ALL_GUIDES.map((g) => g.slug);

describe('seo: every indexable page', () => {
  it.each(indexable().map((p) => p.file))('%s has a unique title of 60 characters or fewer', (file) => {
    const t = meta(file, /<title>([^<]*)<\/title>/);
    expect(t.length).toBeGreaterThan(0);
    expect(t.length).toBeLessThanOrEqual(60);
  });

  it('keeps every title unique', () => {
    const titles = indexable().map((p) => meta(p.file, /<title>([^<]*)<\/title>/));
    expect(new Set(titles).size).toBe(titles.length);
  });

  it.each(indexable().map((p) => p.file))('%s has a description of 70 to 155 characters', (file) => {
    const d = meta(file, /<meta name="description" content="([^"]*)"/);
    expect(d.length).toBeGreaterThanOrEqual(70);
    expect(d.length).toBeLessThanOrEqual(155);
  });

  it.each(indexable().map((p) => p.file))('%s has exactly one h1', (file) => {
    expect((html.get(file)?.match(/<h1[\s>]/g) ?? []).length).toBe(1);
  });

  it.each(indexable().map((p) => p.file))('%s has JSON-LD that parses', (file) => {
    expect(() => jsonLd(file)).not.toThrow();
    for (const block of jsonLd(file)) expect(typeof (block as { '@type'?: unknown })['@type']).toBe('string');
  });

  it.each(indexable().map((p) => p.file))('%s has a canonical URL equal to its own path', (file) => {
    const page = sitePages().find((p) => p.file === file);
    const canonical = meta(file, /<link rel="canonical" href="([^"]*)"/);
    expect(canonical).toBe(`${ORIGIN}${page?.meta.path}`);
  });

  it('lists each sitemap page once, at the canonical URL', () => {
    for (const page of indexable().filter((p) => p.sitemap)) {
      const loc = `<loc>${ORIGIN}${page.meta.path}</loc>`;
      expect(sitemap.split(loc).length - 1).toBe(1);
    }
    expect(sitemap.match(/<url>/g)?.length ?? 0).toBeLessThanOrEqual(SITEMAP_URL_LIMIT);
  });

  it('gives every sitemap URL a lastmod date', () => {
    const urls = sitemap.match(/<url>[\s\S]*?<\/url>/g) ?? [];
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) expect(u).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  });
});

describe('seo: guides', () => {
  it.each(guideSlugs)('%s links to at least four other guides inside the article', (slug) => {
    const links = new Set(
      [...article(`guides/${slug}/index.html`).matchAll(/href="\/guides\/([a-z0-9-]+)\/"/g)].map((m) => m[1] ?? ''),
    );
    links.delete(slug);
    const others = [...links].filter((s) => guideSlugs.includes(s));
    expect(others.length).toBeGreaterThanOrEqual(4);
  });

  it.each(ALL_GUIDES.map((g) => [g.slug, groupSlug(g.group)]))('%s has its cluster hub in the breadcrumb', (slug, hub) => {
    const crumbs = jsonLd(`guides/${slug}/index.html`).find(
      (b) => (b as { '@type'?: string })['@type'] === 'BreadcrumbList',
    ) as { itemListElement: { item: string }[] } | undefined;
    expect(crumbs?.itemListElement.map((i) => i.item)).toContain(`${ORIGIN}/guides/${hub}/`);
    expect(html.get(`guides/${slug}/index.html`)).toContain(`href="/guides/${hub}/"`);
  });

  it.each(guideSlugs)('%s has TechArticle metadata and a visible updated date', (slug) => {
    const article_ = jsonLd(`guides/${slug}/index.html`).find(
      (b) => (b as { '@type'?: string })['@type'] === 'TechArticle',
    ) as { datePublished: string; dateModified: string; headline: string } | undefined;
    expect(article_?.headline).toBeTruthy();
    expect(article_?.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(article_?.dateModified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(html.get(`guides/${slug}/index.html`)).toContain('Updated');
  });

  it.each(ALL_GUIDES.map((g) => g.slug))('%s has related guides, at least four, none of them itself', (slug) => {
    const guide = ALL_GUIDES.find((g) => g.slug === slug);
    const summaries = ALL_GUIDES.map((g) => ({ slug: g.slug, title: g.title, description: g.description, group: g.group }));
    const related = relatedFor(guide!, summaries);
    expect(related.length).toBeGreaterThanOrEqual(Math.min(4, summaries.length - 1));
    expect(related.some((r) => r.slug === slug)).toBe(false);
  });

  it('has no guide without a hub and no orphan guide', () => {
    const groups = groupsOf(ALL_GUIDES);
    for (const g of ALL_GUIDES) {
      expect(groups).toContain(g.group);
      const hub = html.get(`guides/${groupSlug(g.group)}/index.html`) ?? '';
      expect(hub, `hub for ${g.group} lists ${g.slug}`).toContain(`href="/guides/${g.slug}/"`);
      expect(html.get('guides/index.html')).toContain(`href="/guides/${g.slug}/"`);
    }
  });

  it('does not let a guide slug collide with a hub slug', () => {
    for (const group of groupsOf(ALL_GUIDES)) expect(guideSlugs).not.toContain(groupSlug(group));
  });
});

describe('seo: hubs', () => {
  it.each(groupsOf(ALL_GUIDES))('%s hub has an H1, an intro of 120 to 200 words and its guide list', (group) => {
    const copy = hubCopy(group);
    const words = wordCount(copy.intro.join(' '));
    expect(words).toBeGreaterThanOrEqual(120);
    expect(words).toBeLessThanOrEqual(200);
    const page = html.get(`guides/${groupSlug(group)}/index.html`) ?? '';
    expect(page).toContain(`<h1>${copy.h1}</h1>`);
    expect(page).toContain('Guides in this group');
  });

  it('gives an unknown group a generic hub copy within the same length range', () => {
    const copy = hubCopy('Brand new topic');
    expect(copy.h1).toBe('Brand new topic guides');
    expect(copy.title.length).toBeLessThanOrEqual(60);
    expect(copy.description.length).toBeGreaterThanOrEqual(70);
    expect(copy.description.length).toBeLessThanOrEqual(155);
    const words = wordCount(copy.intro.join(' '));
    expect(words).toBeGreaterThanOrEqual(120);
    expect(words).toBeLessThanOrEqual(200);
  });

  it('lists every hub in the sitemap and on the landing page', () => {
    const landing = html.get('index.html') ?? '';
    for (const group of groupsOf(ALL_GUIDES)) {
      expect(sitemap).toContain(`<loc>${ORIGIN}/guides/${groupSlug(group)}/</loc>`);
      expect(landing).toContain(`href="/guides/${groupSlug(group)}/"`);
    }
  });
});

describe('seo: IndexNow and feed', () => {
  it('writes the IndexNow key file with the configured key', () => {
    expect(INDEXNOW_KEY).toMatch(/^[0-9a-f]{32}$/);
    expect(readdirSync(outDir)).toContain(`${INDEXNOW_KEY}.txt`);
    expect(readFileSync(join(outDir, `${INDEXNOW_KEY}.txt`), 'utf8').trim()).toBe(INDEXNOW_KEY);
  });

  it('writes a well-formed Atom feed with one entry per guide', () => {
    expect(wellFormedXml(feed)).toBe(true);
    expect(feed.startsWith('<?xml')).toBe(true);
    expect(feed.match(/<entry>/g)?.length ?? 0).toBe(ALL_GUIDES.length);
    for (const slug of guideSlugs) expect(feed).toContain(`<id>${ORIGIN}/guides/${slug}/</id>`);
  });

  it('links the feed from the landing page and guide pages', () => {
    expect(html.get('index.html')).toContain('type="application/atom+xml"');
    expect(html.get(`guides/${guideSlugs[0]}/index.html`)).toContain('type="application/atom+xml"');
  });
});
