#!/usr/bin/env node
// Live end-to-end verification for a deployed Termlink Worker.
//
// Usage: ADMIN_KEY=... node scripts/verify-live.mjs <baseUrl>
//
// Prints a PASS/FAIL table and exits 1 when any check fails. The cleanup in the
// finally block removes the smoke-test drop, the numeric drop from check 7 and
// their pull logs, then restores both host switches to the values they had
// before the run.
//
// Environment:
//   KEEP=1            skip deleting drops and pull logs (used to run a real
//                     terminal pull before cleanup). Switches are still restored.
//   CLEANUP_ONLY=1    skip the checks; remove leftovers from a KEEP run. Pass the
//                     numeric code in SMOKE_CODE and the expected total in
//                     BASELINE_PULLS (default 0), then both switches go to defaults.
//
// Requires Node 20+ (global fetch). No dependencies.

const SLUG = 'smoke-test';
const CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const PS_UA = 'Mozilla/5.0 (Windows NT 10.0; Microsoft Windows 10.0.26100) PowerShell/7.5.0';
const CURL_UA = 'curl/8.7.1';
const PAUSED_TEXT = 'Transfers paused by host.';
const CODE_RE = /^[1-9][0-9]{2,7}$/;
const DEFAULT_SWITCHES = { dynamic_write_enabled: '0', public_pulls_enabled: '1' };

const APP_JS = "// $env:PATH and `backticks`, \"quotes\" and 'single'\r\nconst label = 'café \u{1F680}';\r\nconsole.log(label);\r\n";
const USERS_JS = 'export const users = [];\n';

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

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const countOf = (s, needle) => s.split(needle).length - 1;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function call(method, path, { key, body, ua } = {}) {
  const headers = {};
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
  return { status: res.status, type: res.headers.get('content-type') ?? '', text, json };
}

const admin = (method, path, body) => call(method, path, { key: KEY, body });
const setFlags = (patch) => admin('PATCH', '/api/admin/settings', patch);

const rows = [];
function record(no, name, ok, detail) {
  rows.push({ no, name, ok: Boolean(ok), detail });
}

async function step(no, name, fn) {
  try {
    const { ok, detail } = await fn();
    record(no, name, ok, detail);
  } catch (err) {
    record(no, name, false, `error: ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function cleanup(codes) {
  for (const slug of [SLUG, ...codes]) {
    await admin('DELETE', `/api/admin/pull-logs?slug=${encodeURIComponent(slug)}`);
    await admin('DELETE', `/api/admin/drops/${encodeURIComponent(slug)}`);
  }
}

async function verifyClean(slugs, expectedSwitches, baseline) {
  const drops = (await admin('GET', '/api/admin/drops')).json?.drops ?? [];
  const telemetry = (await admin('GET', '/api/admin/telemetry')).json;
  const settings = (await admin('GET', '/api/admin/settings')).json?.settings ?? {};
  const droppedLeft = drops.filter((d) => slugs.includes(d.slug)).length;
  const logsLeft = (telemetry?.recent ?? []).filter((r) => slugs.includes(r.drop_slug)).length;
  const total = telemetry?.kpis?.total_pulls;
  const switchesOk =
    settings.dynamic_write_enabled === expectedSwitches.dynamic_write_enabled &&
    settings.public_pulls_enabled === expectedSwitches.public_pulls_enabled;
  const ok = droppedLeft === 0 && logsLeft === 0 && total === baseline && switchesOk;
  return {
    ok,
    detail: `drops left ${droppedLeft}, logs left ${logsLeft}, total_pulls ${total} (expected ${baseline}), switches ${settings.dynamic_write_enabled}/${settings.public_pulls_enabled}`,
  };
}

function printTable() {
  const width = Math.max(...rows.map((r) => r.name.length));
  for (const r of rows) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${String(r.no).padStart(2)}  ${r.name.padEnd(width)}  ${r.detail}`);
  }
  const failed = rows.filter((r) => !r.ok).length;
  console.log(`\n${rows.length - failed} passed, ${failed} failed`);
  return failed;
}

if (CLEANUP_ONLY) {
  const codes = process.env.SMOKE_CODE ? [process.env.SMOKE_CODE] : [];
  const baseline = Number(process.env.BASELINE_PULLS ?? '0');
  await setFlags(DEFAULT_SWITCHES);
  await sleep(1500);
  await cleanup(codes);
  await step(10, 'Cleanup: drops and pull logs gone, totals restored', () =>
    verifyClean([SLUG, ...codes], DEFAULT_SWITCHES, baseline),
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

  console.log(`Verifying ${BASE}\n`);
  const state = { codes: [] };

  try {
    await step(1, 'Browser GET / is the app shell', async () => {
      const r = await call('GET', '/', { ua: CHROME_UA });
      const ok = r.status === 200 && r.type.includes('text/html') && r.text.includes('<div id="root">');
      return { ok, detail: `status ${r.status}, ${r.type.split(';')[0]}` };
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
      const ps = await call('GET', '/?ps=1', { ua: CHROME_UA });
      const sh = await call('GET', '/', { ua: CURL_UA });
      const ok =
        ps.status === 200 &&
        ps.text.includes('Invoke-RestMethod') &&
        ps.text.includes(SLUG) &&
        sh.status === 200 &&
        sh.text.includes(SLUG);
      return { ok, detail: `ps menu ${ps.status}, sh menu ${sh.status}` };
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
      await step(10, 'Cleanup: drops and pull logs gone, totals restored', () =>
        verifyClean([SLUG, ...state.codes], original, baseline),
      );
    }
  }

  process.exitCode = printTable() > 0 ? 1 : 0;
}
