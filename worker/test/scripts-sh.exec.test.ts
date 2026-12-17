/// <reference types="node" />
// Executes the generated POSIX pull scripts with the `sh` on PATH (Git Bash on
// Windows, /bin/sh elsewhere). Skipped when no working `sh` is found.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { shPullScript } from '../src/scripts-sh';
import { b64ToBytes, bytesToB64, utf8ToB64 } from '../src/base64';
import type { PullFile, PullPayload } from '../src/pull';

function shAvailable(): boolean {
  const probe = spawnSync('sh', ['-c', 'exit 0'], { encoding: 'utf8' });
  return probe.status === 0;
}

const RUN = shAvailable();
const OPTS = { origin: 'https://termlink.example' };
const MD_TEXT = '# Smoke test\n\n## app.js\n\n```js\nconsole.log(1);\n```\n';

// Tricky content: shell expansion, backticks, quotes, single-quote escapes,
// emoji, and CRLF. Built from parts so the TS source stays readable.
const APP_TRICKY = [
  'console.log("$HOME ',
  '`backtick` ',
  "'q' ",
  "'\\''escape' ",
  '\\"dq\\" ',
  '\u{1F680}',
  '")',
  '\r\n',
  'line2',
].join('');
const USERS_CRLF_TABS = 'export const a = 1;\r\n\texport const b = 2;\r\n\t\tend\r\n';
const LOGO_BYTES = Uint8Array.from({ length: 256 }, (_, i) => i);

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

/** Writes the generated script to a temp file and runs it with sh in cwd. */
function runPull(payload: PullPayload, cwd: string) {
  const scriptDir = mkdtempSync(join(tmpdir(), 'termlink-sh-'));
  const scriptPath = join(scriptDir, 'pull.sh');
  writeFileSync(scriptPath, shPullScript(payload, OPTS), 'utf8');
  const res = spawnSync('sh', [scriptPath.replace(/\\/g, '/')], {
    cwd,
    encoding: 'utf8',
    timeout: 120000,
  });
  rmSync(scriptDir, { recursive: true, force: true });
  return res;
}

describe.skipIf(!RUN)('shPullScript exec (sh)', () => {
  let work: string;

  beforeEach(() => {
    work = mkdtempSync(join(tmpdir(), 'termlink-sh-work-'));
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

  it('dynamic: an existing smoke-test-files folder is reused without error', () => {
    mkdirSync(join(work, 'smoke-test-files'));
    const payload = makePayload([{ filename: 'app.js', content_b64: utf8ToB64('x'), size_bytes: 1 }]);
    const res = runPull(payload, work);
    expect(res.status, res.stderr).toBe(0);
    expect(readFileSync(join(work, 'smoke-test-files', 'app.js'), 'utf8')).toBe('x');
  }, 120000);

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
});
