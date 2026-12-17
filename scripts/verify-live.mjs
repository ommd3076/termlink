#!/usr/bin/env node
// Live end-to-end verification for a deployed Termlink Worker.
//
// Usage: ADMIN_KEY=... node scripts/verify-live.mjs <baseUrl>
//
// Prints a PASS/FAIL/WARN table and exits 1 when any check FAILs (WARN does not fail
// the run). The cleanup in the finally block removes every drop this run created,
// with their pull logs, then restores both host switches to the values they had
// before the run. It also confirms that only the drops that existed at the start
// remain.
//
// Environment:
//   KEEP=1            skip deleting drops and pull logs (used to run a real
//                     terminal pull before cleanup). Switches are still restored.
//   CLEANUP_ONLY=1    skip the checks; remove leftovers from a KEEP run. Pass the
//                     numeric code in SMOKE_CODE and the expected total in
//                     BASELINE_PULLS (default 0), then both switches go to defaults.
//
// Requires Node 20+ (global fetch). No dependencies.

import { readFileSync } from 'node:fs';

const SLUG = 'smoke-test';
const CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const PS_UA = 'Mozilla/5.0 (Windows NT 10.0; Microsoft Windows 10.0.26100) PowerShell/7.5.0';
const CURL_UA = 'curl/8.7.1';
const PAUSED_TEXT = 'Transfers paused by host.';
const LANDING_TEXT = 'Send code to any terminal';
const CODE_RE = /^[1-9][0-9]{2,7}$/;
const PUBLIC_CODE_RE = /^[1-9][0-9]{6}$/;
const DEFAULT_SWITCHES = { dynamic_write_enabled: '0', public_pulls_enabled: '1' };
const CLEANUP_NO = 99;

const APP_JS = "// $env:PATH and `backticks`, \"quotes\" and 'single'\r\nconst label = 'café \u{1F680}';\r\nconsole.log(label);\r\n";
const USERS_JS = 'export const users = [];\n';
const FOLDER_FILES = [
  { path: 'app.js', content: "import { User } from './models/User.js';\nconsole.log(User);\n" },
  { path: 'models/User.js', content: 'export class User {}\n' },
  { path: 'middleware/authorize.js', content: 'export const authorize = () => {};\n' },
];
const BIG_BYTES = 1_000_000;

const KEEP = process.env.KEEP === '1';
const CLEANUP_ONLY = process.env.CLEANUP_ONLY === '1';
const KEY = process.env.ADMIN_KEY ?? '';
const rawBase = process.argv[2] ?? '';

if (!/^https?:\/\//.test(rawBase)) {
  console.error('usage: ADMIN_KEY=... node scripts/verify-live.mjs <baseUrl>');
  process.exit(2);
}
if (KEY.length === 0) {
  console.error('ADMIN_KEY must be set in the environment');
  process.exit(2);
}
const BASE = rawBase.replace(/\/+$/, '');

/** The production Turnstile site key committed in wrangler.toml. */
const EXPECTED_SITEKEY = (() => {
  const toml = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
  return /TURNSTILE_SITE_KEY\s*=\s*"([^"]+)"/.exec(toml)?.[1] ?? '';
})();

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const countOf = (s, needle) => s.split(needle).length - 1;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function call(method, path, { key, body, ua, headers: extra } = {}) {
  const headers = { ...(extra ?? {}) };
  if (ua) headers['user-agent'] = ua;
  if (key) headers.authorization = `Bearer ${key}`;
  let payload;
  if (body !== undefined) {
    headers['content-type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(BASE + path, { method, headers, body: payload, redirect: 'manual' });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // Not JSON: callers inspect `text`.
  }
  return { status: res.status, type: res.headers.get('content-type') ?? '', text, json, headers: res.headers };
}

const admin = (method, path, body) => call(method, path, { key: KEY, body });
const setFlags = (patch) => admin('PATCH', '/api/admin/settings', patch);
/** Public upload through the admin key: skips Turnstile and the capacity brake. */
const adminUpload = (body, tier) =>
  call('POST', '/api/drops', { key: KEY, body, headers: tier === undefined ? {} : { 'x-termlink-tier': tier } });

const rows = [];
/** ok: PASS. warn (with !ok): WARN, which does not fail the run. Otherwise FAIL. */
function record(no, name, ok, detail, warn = false) {
  rows.push({ no, name, ok: Boolean(ok), warn: Boolean(warn) && !ok, detail });
}

async function step(no, name, fn) {
  try {
    const { ok, detail, warn } = await fn();
    record(no, name, ok, detail, warn);
  } catch (err) {
    record(no, name, false, `error: ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function cleanup(slugs) {
  for (const slug of [SLUG, ...slugs]) {
    await admin('DELETE', `/api/admin/pull-logs?slug=${encodeURIComponent(slug)}`);
    await admin('DELETE', `/api/admin/drops/${encodeURIComponent(slug)}`);
  }
}

/**
 * Checks that every slug this run created is gone, that no pull logs remain for them,
 * that totals and switches are back, and (when given) that exactly the drops that
 * existed before the run remain.
 */
async function verifyClean(slugs, expectedSwitches, baseline, preExisting) {
  const drops = (await admin('GET', '/api/admin/drops')).json?.drops ?? [];
  const telemetry = (await admin('GET', '/api/admin/telemetry')).json;
  const settings = (await admin('GET', '/api/admin/settings')).json?.settings ?? {};
  const remaining = drops.map((d) => d.slug).sort();
  const droppedLeft = drops.filter((d) => slugs.includes(d.slug)).length;
  const logsLeft = (telemetry?.recent ?? []).filter((r) => slugs.includes(r.drop_slug)).length;
  const total = telemetry?.kpis?.total_pulls;
  const switchesOk =
    settings.dynamic_write_enabled === expectedSwitches.dynamic_write_enabled &&
    settings.public_pulls_enabled === expectedSwitches.public_pulls_enabled;
  const sameAsBefore =
    preExisting === null || JSON.stringify(remaining) === JSON.stringify([...preExisting].sort());
  const ok = droppedLeft === 0 && logsLeft === 0 && total === baseline && switchesOk && sameAsBefore;
  return {
    ok,
    detail:
      `drops left ${droppedLeft}, logs left ${logsLeft}, total_pulls ${total} (expected ${baseline}), ` +
      `switches ${settings.dynamic_write_enabled}/${settings.public_pulls_enabled}, ` +
      `remaining drops [${remaining.join(', ')}]${preExisting === null ? '' : sameAsBefore ? ' = pre-run set' : ' != pre-run set'}`,
  };
}

function printTable() {
  rows.sort((a, b) => a.no - b.no);
  const width = Math.max(...rows.map((r) => r.name.length));
  for (const r of rows) {
    const tag = r.ok ? 'PASS' : r.warn ? 'WARN' : 'FAIL';
    console.log(`${tag}  ${String(r.no).padStart(2)}  ${r.name.padEnd(width)}  ${r.detail}`);
  }
  const failed = rows.filter((r) => !r.ok && !r.warn).length;
  const warned = rows.filter((r) => r.warn).length;
  console.log(`\n${rows.length - failed - warned} passed, ${warned} warned, ${failed} failed`);
  return failed;
}

if (CLEANUP_ONLY) {
  const codes = process.env.SMOKE_CODE ? [process.env.SMOKE_CODE] : [];
  const baseline = Number(process.env.BASELINE_PULLS ?? '0');
  await setFlags(DEFAULT_SWITCHES);
  await sleep(1500);
  await cleanup(codes);
  await step(CLEANUP_NO, 'Cleanup: drops and pull logs gone, totals restored', () =>
    verifyClean([SLUG, ...codes], DEFAULT_SWITCHES, baseline, null),
  );
  console.log(`Verifying ${BASE}\n`);
  process.exitCode = printTable() > 0 ? 1 : 0;
} else {
  const originalResp = await admin('GET', '/api/admin/settings');
  const original = originalResp.json?.settings;
  if (!original) {
    console.error(`could not read settings (status ${originalResp.status}); check ADMIN_KEY and the URL`);
    process.exit(2);
  }
  const baselineResp = await admin('GET', '/api/admin/telemetry');
  const baseline = baselineResp.json?.kpis?.total_pulls ?? 0;
  const preDrops = ((await admin('GET', '/api/admin/drops')).json?.drops ?? []).map((d) => d.slug);

  console.log(`Verifying ${BASE}\n`);
  const state = { codes: [] };

  try {
    await step(1, 'Browser GET / is the landing page', async () => {
      const r = await call('GET', '/', { ua: CHROME_UA });
      const ok = r.status === 200 && r.type.includes('text/html') && r.text.includes(LANDING_TEXT);
      return { ok, detail: `status ${r.status}, ${r.type.split(';')[0]}, landing copy ${ok ? 'found' : 'missing'}` };
    });

    await step(2, 'Admin key accepted, rejected without it', async () => {
      const withKey = await admin('GET', '/api/admin/session');
      const withoutKey = await call('GET', '/api/admin/session');
      const ok = withKey.status === 200 && withKey.json?.ok === true && withoutKey.status === 401;
      return { ok, detail: `with key ${withKey.status}, without key ${withoutKey.status}` };
    });

    await step(3, 'PUT smoke-test with tricky flat files', async () => {
      const r = await admin('PUT', `/api/admin/drops/${SLUG}`, {
        title: 'Smoke test',
        tags: 'js',
        files: [
          { filename: 'app.js', content_b64: b64(APP_JS) },
          { filename: 'users.js', content_b64: b64(USERS_JS) },
        ],
      });
      const fileCount = r.json?.drop?.file_count;
      return { ok: r.status === 200 && fileCount === 2, detail: `status ${r.status}, file_count ${fileCount}` };
    });

    await step(4, 'MD-only PowerShell script has one write', async () => {
      await setFlags({ dynamic_write_enabled: '0' });
      const r = await call('GET', `/${SLUG}`, { ua: PS_UA });
      const b64Calls = countOf(r.text, 'FromBase64String');
      const ok =
        r.status === 200 &&
        r.type.includes('text/plain') &&
        r.text.includes('smoke-test.md') &&
        r.text.includes('Termlink - pulling drop smoke-test') &&
        b64Calls === 1 &&
        !r.text.includes('smoke-test-files');
      return { ok, detail: `status ${r.status}, FromBase64String x${b64Calls}` };
    });

    await step(5, 'Dynamic PowerShell script writes every file', async () => {
      await setFlags({ dynamic_write_enabled: '1' });
      let r;
      try {
        r = await call('GET', `/${SLUG}`, { ua: PS_UA });
      } finally {
        await setFlags({ dynamic_write_enabled: '0' });
      }
      const names = ['smoke-test.md', 'smoke-test-files', 'app.js', 'users.js'];
      const b64Calls = countOf(r.text, 'FromBase64String');
      const ok = r.status === 200 && names.every((n) => r.text.includes(n)) && b64Calls === 3;
      return { ok, detail: `status ${r.status}, FromBase64String x${b64Calls}` };
    });

    await step(6, 'Shell script and md route are md-only', async () => {
      const sh = await call('GET', `/${SLUG}/sh`, { ua: CURL_UA });
      const md = await call('GET', `/${SLUG}/md`, { ua: CHROME_UA });
      const ok =
        sh.status === 200 &&
        sh.text.includes('smoke-test.md') &&
        !sh.text.includes('smoke-test-files') &&
        md.status === 200 &&
        md.type.startsWith('text/markdown') &&
        md.text.includes('## app.js');
      return { ok, detail: `sh ${sh.status} (no -files), md ${md.status} ${md.type.split(';')[0]}` };
    });

    await step(7, 'POST without slug issues a numeric code', async () => {
      const r = await admin('POST', '/api/admin/drops', {
        title: 'Verify code drop',
        tags: '',
        files: [{ filename: 'hello.txt', content_b64: b64('hello\n') }],
      });
      const code = r.json?.drop?.slug ?? '';
      if (CODE_RE.test(code)) state.codes.push(code);
      if (r.status !== 201 || !CODE_RE.test(code)) {
        return { ok: false, detail: `status ${r.status}, slug "${code}"` };
      }
      const banner = await call('GET', `/${code}`, { ua: PS_UA });
      const shown = banner.text.includes(`Termlink - pulling drop ${code}`);
      const del = await admin('DELETE', `/api/admin/drops/${code}`);
      await admin('DELETE', `/api/admin/pull-logs?slug=${code}`);
      return {
        ok: shown && del.status === 200,
        detail: `code ${code}, banner ${banner.status} ${shown ? 'shows code' : 'missing code'}, deleted ${del.status}`,
      };
    });

    await step(8, 'Paused switch returns 503 on pulls, browser stays up', async () => {
      await setFlags({ public_pulls_enabled: '0' });
      try {
        const ps = await call('GET', `/${SLUG}`, { ua: PS_UA });
        const sh = await call('GET', `/${SLUG}/sh`, { ua: CURL_UA });
        const md = await call('GET', `/${SLUG}/md`, { ua: CHROME_UA });
        const browser = await call('GET', '/', { ua: CHROME_UA });
        const pulls = [ps, sh, md];
        const ok = pulls.every((r) => r.status === 503 && r.text.trim() === PAUSED_TEXT) && browser.status === 200;
        return {
          ok,
          detail: `ps ${ps.status}, sh ${sh.status}, md ${md.status}, browser ${browser.status}`,
        };
      } finally {
        await setFlags({ public_pulls_enabled: '1' });
      }
    });

    await step(9, 'Interactive menus list smoke-test', async () => {
      const ps = await call('GET', '/?ps=1', { ua: PS_UA });
      const sh = await call('GET', '/', { ua: CURL_UA });
      const ok =
        ps.status === 200 &&
        ps.text.includes('Invoke-RestMethod') &&
        ps.text.includes(SLUG) &&
        sh.status === 200 &&
        sh.text.includes(SLUG);
      return { ok, detail: `ps menu ${ps.status}, sh menu ${sh.status}` };
    });

    await step(10, 'Static SEO files, guide, legal and og image', async () => {
      const robots = await call('GET', '/robots.txt');
      const sitemap = await call('GET', '/sitemap.xml');
      const llms = await call('GET', '/llms.txt');
      const guides = await call('GET', '/guides/');
      const guide = await call('GET', '/guides/share-files-to-powershell/');
      const privacy = await call('GET', '/legal/privacy/');
      const og = await call('GET', '/og/default.png');
      const favicon = await call('GET', '/favicon.svg');
      const urls = countOf(sitemap.text, '<loc>');
      const ok =
        robots.status === 200 &&
        sitemap.status === 200 &&
        urls >= 20 &&
        llms.status === 200 &&
        guides.status === 200 &&
        /<title>[^<]+<\/title>/.test(guide.text) &&
        guide.status === 200 &&
        /rel="canonical"/.test(guide.text) &&
        privacy.status === 200 &&
        og.status === 200 &&
        og.type.startsWith('image/png') &&
        favicon.status === 200;
      return {
        ok,
        detail:
          `robots ${robots.status}, sitemap ${sitemap.status} (${urls} urls), llms ${llms.status}, ` +
          `guides ${guides.status}, guide ${guide.status}, privacy ${privacy.status}, og ${og.status} ${og.type.split(';')[0]}, favicon ${favicon.status}`,
      };
    });

    await step(11, 'App and admin return the SPA shell; unknown page is 404', async () => {
      const app = await call('GET', '/app', { ua: CHROME_UA });
      const adminPage = await call('GET', '/admin', { ua: CHROME_UA });
      const missing = await call('GET', '/definitely-missing.html', { ua: CHROME_UA });
      const ok =
        app.status === 200 &&
        app.text.includes('id="root"') &&
        adminPage.status === 200 &&
        adminPage.text.includes('id="root"') &&
        missing.status === 404;
      return { ok, detail: `app ${app.status}, admin ${adminPage.status}, unknown ${missing.status}` };
    });

    await step(12, 'GET /api/status reports the production sitekey and open uploads', async () => {
      const r = await call('GET', '/api/status', { ua: CHROME_UA });
      const key = r.json?.turnstile_site_key;
      const ok = r.status === 200 && key === EXPECTED_SITEKEY && EXPECTED_SITEKEY.length > 0 && r.json?.uploads_open === true;
      return { ok, detail: `status ${r.status}, sitekey ${key === EXPECTED_SITEKEY ? 'matches wrangler.toml' : 'MISMATCH'}, uploads_open ${r.json?.uploads_open}` };
    });

    await step(13, 'Public upload without a Turnstile token is refused', async () => {
      const r = await call('POST', '/api/drops', {
        body: { files: [{ path: 'app.js', content: 'console.log(1);\n' }], turnstile_token: '' },
        ua: CURL_UA,
      });
      const ok = r.status === 403 && r.json?.error === 'turnstile_failed';
      return { ok, detail: `status ${r.status}, error ${r.json?.error ?? 'none'}` };
    });

    await step(14, 'Admin-hook guest upload with folder paths returns 201', async () => {
      const r = await adminUpload({ title: 'Verify folders', files: FOLDER_FILES }, 'guest');
      const code = r.json?.code ?? '';
      if (PUBLIC_CODE_RE.test(code)) state.codes.push(code);
      state.guest = { code, token: r.json?.delete_token ?? '' };
      const ok = r.status === 201 && PUBLIC_CODE_RE.test(code) && typeof r.json?.delete_token === 'string';
      return { ok, detail: `status ${r.status}, code ${code || 'none'}, delete_token ${r.json?.delete_token ? 'issued' : 'missing'}` };
    });

    await step(15, 'GET /api/drops lists the three files with paths', async () => {
      const code = state.guest?.code;
      if (!code) return { ok: false, detail: 'no guest drop from check 14' };
      const r = await call('GET', `/api/drops/${code}`, { ua: CURL_UA });
      const paths = (r.json?.files ?? []).map((f) => f.path).sort();
      const want = FOLDER_FILES.map((f) => f.path).sort();
      const ok = r.status === 200 && JSON.stringify(paths) === JSON.stringify(want) && r.json?.owner_kind === 'guest';
      return { ok, detail: `status ${r.status}, paths [${paths.join(', ')}]` };
    });

    await step(16, 'Browser GET of a drop code is the SPA shell with noindex', async () => {
      const code = state.guest?.code;
      if (!code) return { ok: false, detail: 'no guest drop from check 14' };
      const r = await call('GET', `/${code}`, { ua: CHROME_UA });
      const robots = r.headers.get('x-robots-tag') ?? '';
      const ok = r.status === 200 && r.text.includes('id="root"') && robots.includes('noindex');
      return { ok, detail: `status ${r.status}, x-robots-tag "${robots || 'none'}"` };
    });

    await step(17, 'PowerShell script creates folders only in dynamic mode', async () => {
      const code = state.guest?.code;
      if (!code) return { ok: false, detail: 'no guest drop from check 14' };
      const mdOnly = await call('GET', `/${code}`, { ua: PS_UA });
      await setFlags({ dynamic_write_enabled: '1' });
      let dynamic;
      try {
        dynamic = await call('GET', `/${code}`, { ua: PS_UA });
      } finally {
        await setFlags({ dynamic_write_enabled: '0' });
      }
      const mkdirMarker = 'Split-Path -Parent';
      const ok =
        mdOnly.status === 200 &&
        !mdOnly.text.includes(mkdirMarker) &&
        dynamic.status === 200 &&
        dynamic.text.includes(mkdirMarker) &&
        dynamic.text.includes('models');
      return {
        ok,
        detail: `md-only folder code ${mdOnly.text.includes(mkdirMarker) ? 'present' : 'absent'}, dynamic folder code ${dynamic.text.includes(mkdirMarker) ? 'present' : 'absent'}`,
      };
    });

    await step(18, '/<code>/md renders the nested path heading', async () => {
      const code = state.guest?.code;
      if (!code) return { ok: false, detail: 'no guest drop from check 14' };
      const r = await call('GET', `/${code}/md`, { ua: CHROME_UA });
      const ok = r.status === 200 && r.text.includes('## models/User.js');
      return { ok, detail: `status ${r.status}, heading ${r.text.includes('## models/User.js') ? 'found' : 'missing'}` };
    });

    await step(19, 'Owner delete token removes the drop (204, then 404)', async () => {
      const { code, token } = state.guest ?? {};
      if (!code) return { ok: false, detail: 'no guest drop from check 14' };
      const del = await call('DELETE', `/api/drops/${code}`, { headers: { 'x-delete-token': token }, ua: CURL_UA });
      const after = await call('GET', `/api/drops/${code}`, { ua: CURL_UA });
      const ok = del.status === 204 && after.status === 404;
      return { ok, detail: `delete ${del.status}, read after ${after.status}` };
    });

    await step(20, 'Content with a NUL byte is refused (binary)', async () => {
      const r = await adminUpload({ files: [{ path: 'blob.bin', content: 'ab\u0000cd' }] });
      return { ok: r.status === 400, detail: `status ${r.status}, error ${r.json?.error ?? 'none'}` };
    });

    await step(21, 'Admin upload of a 1,000,000-byte text file is stored', async () => {
      const r = await adminUpload({ title: 'Big text', files: [{ path: 'big.txt', content: 'a'.repeat(BIG_BYTES) }] });
      const code = r.json?.code ?? '';
      if (CODE_RE.test(code)) state.codes.push(code);
      if (r.status !== 201) return { ok: false, detail: `status ${r.status}, error ${r.json?.error ?? 'none'}` };
      const read = await call('GET', `/api/drops/${code}`, { ua: CURL_UA });
      const size = read.json?.total_bytes;
      await admin('DELETE', `/api/admin/drops/${code}`);
      const ok = read.status === 200 && size === BIG_BYTES;
      return { ok, detail: `status ${r.status}, read ${read.status}, total_bytes ${size}, deleted` };
    });

    await step(22, 'GET /api/admin/usage has four metrics and shards 0-3', async () => {
      const r = await admin('GET', '/api/admin/usage');
      const metrics = r.json?.metrics ?? {};
      const names = ['worker_requests', 'd1_writes', 'd1_reads', 'storage_bytes'];
      const idx = (r.json?.shards ?? []).map((s) => s.index).sort();
      // Shard 0 is the legacy drop_files table; 1-3 are CONTENT_1..3.
      const ok =
        r.status === 200 &&
        names.every((n) => n in metrics) &&
        JSON.stringify(idx) === JSON.stringify([0, 1, 2, 3]);
      return { ok, detail: `status ${r.status}, metrics ${Object.keys(metrics).length}, shard indexes [${idx.join(', ')}]` };
    });

    await step(23, 'Pull rate limit: 70 rapid pulls reach 429', async () => {
      const missing = String(1_000_000 + Math.floor(Math.random() * 8_999_999));
      let hit = 0;
      for (let i = 0; i < 70 && hit === 0; i++) {
        const r = await call('GET', `/${missing}`, { ua: PS_UA });
        if (r.status === 429) hit = i + 1;
      }
      if (hit > 0) return { ok: true, detail: `429 after ${hit} pulls` };
      return { ok: false, warn: true, detail: 'no 429 within 70 pulls (limiter is eventually consistent; not a failure)' };
    });
  } finally {
    try {
      await setFlags({
        dynamic_write_enabled: original.dynamic_write_enabled,
        public_pulls_enabled: original.public_pulls_enabled,
      });
    } catch (err) {
      console.error(`could not restore switches: ${err instanceof Error ? err.message : String(err)}`);
    }
    if (KEEP) {
      console.log(`KEEP=1: drops ${[SLUG, ...state.codes].join(', ')} and their pull logs were left in place.`);
    } else {
      await sleep(1500);
      await cleanup(state.codes);
      await step(CLEANUP_NO, 'Cleanup: drops and pull logs gone, totals restored', () =>
        verifyClean([SLUG, ...state.codes], original, baseline, preDrops),
      );
    }
  }

  process.exitCode = printTable() > 0 ? 1 : 0;
}
