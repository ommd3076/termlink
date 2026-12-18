/// <reference types="node" />
import React from 'react';
// Builds the static public site into dist/. Runs after `vite build`, which
// produces dist/app.html and the SPA assets. Everything here is deterministic
// for a given SITE_ORIGIN and build date.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { Document } from '../web/site/Document';
import { DEFAULT_ORIGIN, INDEXNOW_KEY, SITE_DESCRIPTION, SITE_NAME } from '../web/site/config';
import { ALL_GUIDES } from '../web/site/guides/data';
import { withDates } from '../web/site/dates';
import { feedXml } from '../web/site/feed';
import { ogSvg, renderPng } from './og';
import { sitePages } from '../web/site/pages';
import type { GuideSummary, SitePage, SiteContext } from '../web/site/types';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export interface BuildOptions {
  outDir: string;
  origin: string;
  date: string;
  /** Repo root that holds web/src/styles. */
  root?: string;
  adsenseClient?: string;
  /** Search engine verification tokens, from GOOGLE_SITE_VERIFICATION and BING_SITE_VERIFICATION. */
  verification?: { google?: string; bing?: string };
  islandSrc?: string;
  islandCss?: string[];
  /** Overrides the page registry (tests). */
  pages?: SitePage[];
}

export interface BuildResult {
  files: string[];
  cssHref: string;
}

export function buildDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

function readRel(root: string, rel: string): string {
  return readFileSync(join(root, rel), 'utf8');
}

function write(outDir: string, rel: string, content: string, files: string[]): void {
  const full = join(outDir, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf8');
  files.push(rel.split('\\').join('/'));
}

function writeBinary(outDir: string, rel: string, content: Buffer, files: string[]): void {
  const full = join(outDir, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
  files.push(rel);
}

/** Self-hosted WOFF2 files: [package path under node_modules/@fontsource, output path under dist/]. */
export const FONT_FILES: [string, string][] = [
  ['inter/files/inter-latin-400-normal.woff2', 'fonts/inter-latin-400-normal.woff2'],
  ['inter/files/inter-latin-500-normal.woff2', 'fonts/inter-latin-500-normal.woff2'],
  ['inter/files/inter-latin-600-normal.woff2', 'fonts/inter-latin-600-normal.woff2'],
  ['ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2', 'fonts/ibm-plex-mono-latin-400-normal.woff2'],
  ['ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2', 'fonts/ibm-plex-mono-latin-500-normal.woff2'],
];

function stylesheet(root: string): string {
  return [
    readRel(root, 'web/src/styles/fonts.css'),
    readRel(root, 'web/src/styles/tokens.css'),
    readRel(root, 'web/src/styles/base.css'),
    readRel(root, 'web/site/site.css'),
  ].join('\n');
}

export function trimOrigin(origin: string): string {
  return origin.replace(/\/+$/, '');
}

/** Sitemap protocol limit: 50,000 URLs per file. */
export const SITEMAP_URL_LIMIT = 50000;

function sitemapXml(origin: string, pages: { path: string; lastmod: string }[]): string {
  if (pages.length > SITEMAP_URL_LIMIT) throw new Error(`sitemap has ${pages.length} URLs; the limit is ${SITEMAP_URL_LIMIT}`);
  const rows = pages
    .map((p) => `  <url>\n    <loc>${origin}${p.path}</loc>\n    <lastmod>${p.lastmod}</lastmod>\n  </url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`;
}

function robotsTxt(origin: string): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /app',
    'Disallow: /admin',
    'Disallow: /api',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
}

function manifestJson(): string {
  return (
    JSON.stringify(
      {
        name: SITE_NAME,
        short_name: SITE_NAME,
        description: SITE_DESCRIPTION,
        start_url: '/',
        display: 'standalone',
        background_color: '#FAF9F6',
        theme_color: '#141413',
        icons: [{ src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }],
      },
      null,
      2,
    ) + '\n'
  );
}

export function llmsTxt(origin: string, guides: GuideSummary[]): string {
  const guideLines = guides.map((g) => `- [${g.title}](${origin}/guides/${g.slug}/): ${g.description}`);
  return [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_DESCRIPTION} Termlink sends code and text files from a browser to anyone with a terminal.`,
    '',
    'Termlink is a free file sharing tool for code and text. A person drops files or pastes text on the home page and gets a short code. A recipient or an AI coding agent gets the files with one command:',
    '',
    `- PowerShell: \`irm ${origin}/<code> | iex\` writes <code>.md and, for dynamic drops, files under ./<code>-files/.`,
    `- POSIX shell: \`curl -sL ${origin}/<code>/sh | sh\`.`,
    `- AI agents and scripts: \`curl -sL ${origin}/<code>/md\` returns one Markdown document with every file fenced, which is suitable as context.`,
    '',
    'Guest drops are free, need no account, and are deleted after 24 hours. Signed-in users get longer lifetimes. Binary files are not accepted: uploads must be UTF-8 text.',
    '',
    '## Guides',
    '',
    ...guideLines,
    '',
    '## Legal',
    '',
    `- [Terms](${origin}/legal/terms/): acceptable use and limits of the service.`,
    `- [Privacy](${origin}/legal/privacy/): what is stored and for how long.`,
    `- [Report abuse](${origin}/legal/abuse/): how to report a drop.`,
    '',
  ].join('\n');
}

export function buildSite(opts: BuildOptions): BuildResult {
  const root = opts.root ?? ROOT;
  const origin = trimOrigin(opts.origin);
  const files: string[] = [];

  for (const [src, out] of FONT_FILES) {
    writeBinary(opts.outDir, out, readFileSync(join(root, 'node_modules', '@fontsource', src)), files);
  }

  const css = stylesheet(root);
  const hash = createHash('sha256').update(css).digest('hex').slice(0, 10);
  const cssRel = `assets/site-${hash}.css`;
  write(opts.outDir, cssRel, css, files);

  const ctx: SiteContext = {
    origin,
    cssHref: `/${cssRel}`,
    islandSrc: opts.islandSrc,
    islandCss: opts.islandCss,
    adsenseClient: opts.adsenseClient,
    date: opts.date,
    verification: opts.verification,
    guides: withDates(
      ALL_GUIDES.map(({ slug, title, description, group, published, updated }) => ({
        slug,
        title,
        description,
        group,
        published,
        updated,
      })),
      opts.date,
    ),
  };

  const pages = opts.pages ?? sitePages();
  for (const page of pages) {
    const html =
      '<!doctype html>\n' +
      renderToStaticMarkup(
        <Document meta={page.meta} ctx={ctx}>
          {page.render(ctx)}
        </Document>,
      ) +
      '\n';
    write(opts.outDir, page.file, html, files);
  }

  // OG cards: the default card, plus one per page that asks for a generated image.
  const defaultCard = ogSvg({
    title: 'Send code to any terminal with one command.',
    subtitle: 'Free, no sign-up. Deleted after 24 hours.',
  });
  writeBinary(opts.outDir, 'og/default.png', renderPng(defaultCard), files);
  for (const page of pages) {
    if (page.meta.ogImage && page.meta.ogTitle) {
      const png = renderPng(ogSvg({ title: page.meta.ogTitle, subtitle: page.meta.ogSubtitle ?? SITE_DESCRIPTION }));
      writeBinary(opts.outDir, page.meta.ogImage.replace(/^\//, ''), png, files);
    }
  }

  if (opts.adsenseClient) {
    // ads.txt lists the publisher as an authorised seller. The id is the ca- id without its prefix.
    const publisher = opts.adsenseClient.replace(/^ca-/, '');
    write(opts.outDir, 'ads.txt', `google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`, files);
  }

  const sitemapPages = pages
    .filter((p) => p.sitemap)
    .map((p) => ({ path: p.meta.path, lastmod: p.lastmod ? p.lastmod(ctx) : opts.date }));
  write(opts.outDir, 'sitemap.xml', sitemapXml(origin, sitemapPages), files);
  write(opts.outDir, 'feed.xml', feedXml(origin, ctx.guides, opts.date), files);
  write(opts.outDir, 'robots.txt', robotsTxt(origin), files);
  write(opts.outDir, 'llms.txt', llmsTxt(origin, ctx.guides), files);
  write(opts.outDir, 'manifest.webmanifest', manifestJson(), files);
  // IndexNow ownership file: the key, served at /<key>.txt.
  write(opts.outDir, `${INDEXNOW_KEY}.txt`, `${INDEXNOW_KEY}\n`, files);

  return { files, cssHref: ctx.cssHref };
}

export interface ManifestChunk {
  file: string;
  css?: string[];
  imports?: string[];
  isEntry?: boolean;
}

/**
 * Collects every stylesheet the island entry needs: its own css plus the css
 * of every statically imported chunk, depth first, without duplicates. Vite
 * emits tool.css for the island as a separate asset, so it is not in the
 * script file alone.
 */
export function islandCssFromManifest(manifest: Record<string, ManifestChunk>, key = 'site/island.tsx'): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const visit = (name: string): void => {
    if (seen.has(name)) return;
    seen.add(name);
    const chunk = manifest[name];
    if (!chunk) return;
    for (const c of chunk.css ?? []) {
      const href = `/${c}`;
      if (!out.includes(href)) out.push(href);
    }
    for (const dep of chunk.imports ?? []) visit(dep);
  };
  visit(key);
  return out;
}

/** Reads the island entry from Vite's manifest, when the build produced one. */
export function islandAssets(outDir: string): { islandSrc?: string; islandCss?: string[] } {
  const manifestPath = join(outDir, '.vite', 'manifest.json');
  if (!existsSync(manifestPath)) return {};
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<string, ManifestChunk>;
  const entry = manifest['site/island.tsx'];
  if (!entry) return {};
  return {
    islandSrc: `/${entry.file}`,
    islandCss: islandCssFromManifest(manifest),
  };
}

function main(): void {
  const outDir = resolve(ROOT, 'dist');
  const origin = process.env.SITE_ORIGIN || DEFAULT_ORIGIN;
  const adsense = process.env.VITE_ADSENSE_CLIENT || undefined;
  const island = islandAssets(outDir);
  const manifestDir = join(outDir, '.vite');
  const result = buildSite({
    outDir,
    origin,
    date: buildDate(),
    adsenseClient: adsense,
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
      bing: process.env.BING_SITE_VERIFICATION || undefined,
    },
    ...island,
  });
  if (existsSync(manifestDir)) rmSync(manifestDir, { recursive: true, force: true });
  console.log(`site: wrote ${result.files.length} files to ${outDir}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
