#!/usr/bin/env node
// Submits every URL in dist/sitemap.xml to IndexNow (Bing, Yandex and others).
//
//   node scripts/indexnow.mjs [origin] [--dry-run]
//
// The origin defaults to SITE_ORIGIN or the live site. The key is the
// dist/<key>.txt file that scripts/build-site.tsx writes, so run the build
// first. Nothing is sent with --dry-run.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'dist');
const DEFAULT_ORIGIN = 'https://termlink.tlnk.workers.dev';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const BATCH = 10000;

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const origin = (args.find((a) => !a.startsWith('--')) || process.env.SITE_ORIGIN || DEFAULT_ORIGIN).replace(/\/+$/, '');

const keyFile = readdirSync(DIST).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) {
  console.error('No IndexNow key file in dist/. Run npm run build first.');
  process.exit(1);
}
const key = readFileSync(join(DIST, keyFile), 'utf8').trim();

const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
if (urls.length === 0) {
  console.error('dist/sitemap.xml has no URLs.');
  process.exit(1);
}

const host = new URL(origin).host;
const foreign = urls.filter((u) => new URL(u).host !== host);
if (foreign.length > 0) {
  console.error(`${foreign.length} sitemap URL(s) are not on ${host}. Rebuild with SITE_ORIGIN=${origin}.`);
  process.exit(1);
}

const keyLocation = `${origin}/${keyFile}`;
const batches = [];
for (let i = 0; i < urls.length; i += BATCH) batches.push(urls.slice(i, i + BATCH));

console.log(`IndexNow: ${urls.length} URL(s) for ${host} in ${batches.length} batch(es), key location ${keyLocation}`);
if (dryRun) {
  console.log('Dry run: nothing sent.');
  process.exit(0);
}

let failed = false;
for (const [n, urlList] of batches.entries()) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key, keyLocation, urlList }),
  });
  const ok = res.status === 200 || res.status === 202;
  if (!ok) failed = true;
  console.log(`batch ${n + 1}: ${res.status} ${res.statusText}${ok ? '' : ' (not accepted)'}`);
}
process.exit(failed ? 1 : 0);
