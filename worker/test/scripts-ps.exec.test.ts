/// <reference types="node" />
// Executes the generated pull scripts with the real powershell.exe. Runs only on
// Windows where powershell.exe is reachable; elsewhere the suite is skipped.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { psPullScript } from '../src/scripts-ps';
import { b64ToBytes, bytesToB64, utf8ToB64 } from '../src/base64';
import type { PullFile, PullPayload } from '../src/pull';

function powershellAvailable(): boolean {
  if (process.platform !== 'win32') return false;
  const probe = spawnSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', 'exit 0'],
    { encoding: 'utf8' },
  );
  return probe.status === 0;
}

const RUN = powershellAvailable();
const OPTS = { origin: 'https://termlink.example' };
const MD_TEXT = '# Smoke test\n\n## app.js\n\n```js\nconsole.log(1);\n```\n';

// Tricky content: PowerShell expansion, backticks, quotes, here-string markers,
// emoji, and CRLF. Built from parts so the TS source stays readable.
const APP_TRICKY = [
  'console.log("$env:PATH ',
  '`backtick` ',
  "'q' ",
  '\\"dq\\" ',
  "@' '@ ",
  '\u{1F680}',
  '")',
  '\r\n',
  'line2',
].join('');
const USERS_CRLF_TABS = 'export const a = 1;\r\n\texport const b = 2;\r\n\t\tend\r\n';
const LOGO_BYTES = Uint8Array.from({ length: 256 }, (_, i) => i);
const PROJ_XML =
  '<?xml version="1.0" encoding="utf-8"?>\r\n' +
  '<Project ToolsVersion="15.0" DefaultTargets="Build" xmlns="http://schemas.microsoft.com/developer/msbuild/2003">\r\n' +
  '  <ItemGroup>\r\n' +
  '    <Content Include="server.js" />\r\n' +
  '  </ItemGroup>\r\n' +
  '</Project>\r\n';

function makePayload(files?: PullFile[]): PullPayload {
  const base: PullPayload = {
    slug: 'smoke-test',
    title: "O'Brien's drop",
    tags: 'js',
    mode: files === undefined ? 'md-only' : 'dynamic-write',
    markdown_filename: 'smoke-test.md',
    markdown_b64: utf8ToB64(MD_TEXT),
    file_names: files?.map((f) => f.filename) ?? [],
    file_count: files?.length ?? 0,
  };
  if (files !== undefined) base.files = files;
  return base;
}

/** Writes the script as a UTF-8 BOM .ps1 (so 5.1 reads non-ASCII correctly) and runs it in cwd. */
function runPull(payload: PullPayload, cwd: string) {
  const scriptDir = mkdtempSync(join(tmpdir(), 'termlink-ps-'));
  const scriptPath = join(scriptDir, 'pull.ps1');
  const body = Buffer.from(psPullScript(payload, OPTS), 'utf8');
  writeFileSync(scriptPath, Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), body]));
  const res = spawnSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
    { cwd, encoding: 'utf8', timeout: 120000 },
  );
  rmSync(scriptDir, { recursive: true, force: true });
  return res;
}

describe.skipIf(!RUN)('psPullScript exec (powershell.exe)', () => {
  let work: string;

  beforeEach(() => {
    work = mkdtempSync(join(tmpdir(), 'termlink-ps-work-'));
  });

  afterEach(() => {
    rmSync(work, { recursive: true, force: true });
  });

  it('md-only: writes <slug>.md byte-exact and leaves other files alone', () => {
    writeFileSync(join(work, 'app.js'), 'ORIGINAL');
    const payload = makePayload();
    const res = runPull(payload, work);
    expect(res.status, res.stderr).toBe(0);

    const md = readFileSync(join(work, 'smoke-test.md'));
    expect(md.equals(Buffer.from(b64ToBytes(payload.markdown_b64)))).toBe(true);
    expect(readFileSync(join(work, 'app.js'), 'utf8')).toBe('ORIGINAL');
    expect(existsSync(join(work, 'smoke-test-files'))).toBe(false);
  }, 120000);

  it('dynamic: every file lands byte-identical inside smoke-test-files', () => {
    writeFileSync(join(work, 'app.js'), 'ORIGINAL');
    const files: PullFile[] = [
      { filename: 'app.js', content_b64: utf8ToB64(APP_TRICKY), size_bytes: 0 },
      { filename: 'users.js', content_b64: utf8ToB64(USERS_CRLF_TABS), size_bytes: 0 },
      { filename: 'logo.bin', content_b64: bytesToB64(LOGO_BYTES), size_bytes: 256 },
    ];
    const payload = makePayload(files);
    const res = runPull(payload, work);
    expect(res.status, res.stderr).toBe(0);

    const folder = join(work, 'smoke-test-files');
    expect(readFileSync(join(folder, 'app.js')).equals(Buffer.from(APP_TRICKY, 'utf8'))).toBe(true);
    expect(readFileSync(join(folder, 'users.js')).equals(Buffer.from(USERS_CRLF_TABS, 'utf8'))).toBe(true);
    expect(readFileSync(join(folder, 'logo.bin')).equals(Buffer.from(LOGO_BYTES))).toBe(true);

    expect(readFileSync(join(work, 'app.js'), 'utf8')).toBe('ORIGINAL');
    expect(existsSync(join(work, 'users.js'))).toBe(false);
    expect(existsSync(join(work, 'logo.bin'))).toBe(false);
    expect(readFileSync(join(work, 'smoke-test.md')).equals(Buffer.from(b64ToBytes(payload.markdown_b64)))).toBe(true);
  }, 120000);

  it('njsproj: backs up once and adds entries without duplicates on a second run', () => {
    mkdirSync(work, { recursive: true });
    const projPath = join(work, 'Demo.njsproj');
    writeFileSync(projPath, Buffer.from(PROJ_XML, 'utf8'));
    const files: PullFile[] = [{ filename: 'app.js', content_b64: utf8ToB64('x'), size_bytes: 1 }];
    const payload = makePayload(files);

    const first = runPull(payload, work);
    expect(first.status, first.stderr).toBe(0);
    const bakPath = join(work, 'Demo.njsproj.bak');
    expect(readFileSync(bakPath).equals(Buffer.from(PROJ_XML, 'utf8'))).toBe(true);

    const afterFirst = readFileSync(projPath, 'utf8');
    expect(afterFirst).toMatch(/<Content Include="smoke-test\.md"/);
    expect(afterFirst).toMatch(/<Content Include="smoke-test-files\\app\.js"/);
    expect(afterFirst).toMatch(/<Folder Include="smoke-test-files\\"/);

    const second = runPull(payload, work);
    expect(second.status, second.stderr).toBe(0);
    const afterSecond = readFileSync(projPath, 'utf8');
    expect(afterSecond.split('Include="smoke-test.md"').length - 1).toBe(1);
    expect(afterSecond.split('Include="smoke-test-files\\app.js"').length - 1).toBe(1);
    expect(readFileSync(bakPath).equals(Buffer.from(PROJ_XML, 'utf8'))).toBe(true);
  }, 240000);

  it('nested paths: creates the subfolder tree, keeps root app.js, writes nothing outside the drop folder', () => {
    const outer = mkdtempSync(join(tmpdir(), 'termlink-nest-'));
    try {
      const dir = join(outer, 'project');
      mkdirSync(dir);
      writeFileSync(join(dir, 'app.js'), 'ROOT-ORIGINAL');
      const models = 'export class User {}\n';
      const authorize = 'module.exports = () => {};\n';
      const passport = "passport.use('local', null);\n";
      const files: PullFile[] = [
        { filename: 'app.js', content_b64: utf8ToB64('DROP-APP'), size_bytes: 8 },
        { filename: 'models/User.js', content_b64: utf8ToB64(models), size_bytes: 0 },
        { filename: 'middleware/authorize.js', content_b64: utf8ToB64(authorize), size_bytes: 0 },
        { filename: 'config/passport.js', content_b64: utf8ToB64(passport), size_bytes: 0 },
      ];
      const res = runPull(makePayload(files), dir);
      expect(res.status, res.stderr).toBe(0);

      const folder = join(dir, 'smoke-test-files');
      expect(readFileSync(join(folder, 'app.js'), 'utf8')).toBe('DROP-APP');
      expect(readFileSync(join(folder, 'models', 'User.js'), 'utf8')).toBe(models);
      expect(readFileSync(join(folder, 'middleware', 'authorize.js'), 'utf8')).toBe(authorize);
      expect(readFileSync(join(folder, 'config', 'passport.js'), 'utf8')).toBe(passport);
      expect(readFileSync(join(dir, 'app.js'), 'utf8')).toBe('ROOT-ORIGINAL');
      expect(existsSync(join(dir, 'models'))).toBe(false);
      expect(existsSync(join(dir, 'config'))).toBe(false);

      expect(readdirSync(outer)).toEqual(['project']);
      expect(readdirSync(dir).sort()).toEqual(['app.js', 'smoke-test-files', 'smoke-test.md']);
    } finally {
      rmSync(outer, { recursive: true, force: true });
    }
  }, 120000);

  it('njsproj with nested paths: adds Content per file and Folder per new subfolder', () => {
    mkdirSync(work, { recursive: true });
    writeFileSync(join(work, 'Demo.njsproj'), Buffer.from(PROJ_XML, 'utf8'));
    const files: PullFile[] = [
      { filename: 'app.js', content_b64: utf8ToB64('x'), size_bytes: 1 },
      { filename: 'models/User.js', content_b64: utf8ToB64('y'), size_bytes: 1 },
      { filename: 'middleware/authorize.js', content_b64: utf8ToB64('z'), size_bytes: 1 },
    ];
    const res = runPull(makePayload(files), work);
    expect(res.status, res.stderr).toBe(0);
    const proj = readFileSync(join(work, 'Demo.njsproj'), 'utf8');
    expect(proj).toMatch(/<Content Include="smoke-test-files\\models\\User\.js"/);
    expect(proj).toMatch(/<Content Include="smoke-test-files\\middleware\\authorize\.js"/);
    expect(proj).toMatch(/<Folder Include="smoke-test-files\\"/);
    expect(proj).toMatch(/<Folder Include="smoke-test-files\\models\\"/);
    expect(proj).toMatch(/<Folder Include="smoke-test-files\\middleware\\"/);
    expect(proj).not.toMatch(/Include="smoke-test-files\\config\\"/);
    expect(proj.split('Include="smoke-test-files\\models\\"').length - 1).toBe(1);
  }, 120000);
});
