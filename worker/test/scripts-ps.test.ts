import { describe, it, expect } from 'vitest';
import { psMenuScript, psPullScript, psQuote, type MenuDrop } from '../src/scripts-ps';
import { utf8ToB64 } from '../src/base64';
import type { PullPayload } from '../src/pull';

const MD_TEXT = '# Smoke test\n\n## app.js\n\n```js\nconsole.log("$env:PATH");\n```\n';

function mdOnlyPayload(overrides: Partial<PullPayload> = {}): PullPayload {
  return {
    slug: 'smoke-test',
    title: 'Smoke test',
    tags: 'js',
    mode: 'md-only',
    markdown_filename: 'smoke-test.md',
    markdown_b64: utf8ToB64(MD_TEXT),
    file_names: [],
    file_count: 0,
    ...overrides,
  };
}

function countOf(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

const OPTS = { origin: 'https://termlink.example' };

describe('psQuote', () => {
  it('doubles single quotes', () => {
    expect(psQuote("O'Brien")).toBe("'O''Brien'");
  });

  it('doubles typographic single quotes that PowerShell also treats as quotes', () => {
    expect(psQuote('it’s')).toBe("'it’’s'");
    expect(psQuote('‘x‘')).toBe("'‘‘x‘‘'");
  });

  it('replaces CR and LF with a space', () => {
    expect(psQuote('line one\nline two')).toBe("'line one line two'");
    expect(psQuote('a\r\nb')).toBe("'a  b'");
  });

  it('leaves $ backtick and double quotes literal inside the quotes', () => {
    expect(psQuote('$env:PATH `x` "dq"')).toBe("'$env:PATH `x` \"dq\"'");
  });
});

describe('psPullScript (md-only)', () => {
  const script = psPullScript(mdOnlyPayload(), OPTS);
  const b64 = utf8ToB64(MD_TEXT);

  it('embeds the markdown base64 exactly once', () => {
    expect(countOf(script, b64)).toBe(1);
  });

  it('declares the markdown file name once as <slug>.md', () => {
    expect(countOf(script, "$mdName = 'smoke-test.md'")).toBe(1);
  });

  it('writes exactly one payload through FromBase64String', () => {
    expect(countOf(script, 'FromBase64String')).toBe(1);
  });

  it('never creates folders, loops, or references a -files directory', () => {
    expect(script).not.toContain('-files');
    expect(script).not.toContain('New-Item -ItemType Directory');
    expect(script).not.toContain('foreach');
  });

  it('is wrapped in a scriptblock with strict error handling', () => {
    expect(script.startsWith('& {\n')).toBe(true);
    expect(script.trimEnd().endsWith('}')).toBe(true);
    expect(script).toContain("$ErrorActionPreference = 'Stop'");
    expect(script).toContain('$dest = (Get-Location).ProviderPath');
  });

  it('embeds the origin once, quoted', () => {
    expect(countOf(script, OPTS.origin)).toBe(1);
    expect(script).toContain(`$origin = '${OPTS.origin}'`);
  });

  it('reports the decoded size of the markdown', () => {
    expect(script).toContain(`(${MD_TEXT.length} bytes)`);
  });

  it('keeps a hostile title inside a single-quoted literal', () => {
    const hostile = mdOnlyPayload({ title: "O'Brien\r\n$(Remove-Item x) '@" });
    const out = psPullScript(hostile, OPTS);
    expect(out).toContain("$title = 'O''Brien $(Remove-Item x) ''@'");
    expect(out).not.toContain('\r');
  });

  it('keeps the script ASCII-only when the title is ASCII', () => {
    expect(/^[\x00-\x7f]*$/.test(script)).toBe(true);
  });

  it('does not treat an md-only payload as dynamic', () => {
    expect(script).toContain('.md only -> writes smoke-test.md');
    expect(script).not.toContain('isolated ->');
  });
});

describe('psPullScript (dynamic)', () => {
  const APP_JS = "console.log('hi');\n";
  const USERS_JS = 'export const users = [];\n';
  const APP_B64 = utf8ToB64(APP_JS);
  const USERS_B64 = utf8ToB64(USERS_JS);
  const payload = mdOnlyPayload({
    file_names: ['app.js', 'users.js'],
    file_count: 2,
    files: [
      { filename: 'app.js', content_b64: APP_B64, size_bytes: APP_JS.length },
      { filename: 'users.js', content_b64: USERS_B64, size_bytes: USERS_JS.length },
    ],
    mode: 'dynamic-write',
  });
  const script = psPullScript(payload, OPTS);

  it('writes into the smoke-test-files folder', () => {
    expect(script).toContain("$filesDirName = 'smoke-test-files'");
    expect(script).toContain('New-Item -ItemType Directory -Force');
  });

  it('names both files and their bytes', () => {
    expect(countOf(script, "'app.js'")).toBe(1);
    expect(countOf(script, "'users.js'")).toBe(1);
    expect(countOf(script, APP_B64)).toBe(1);
    expect(countOf(script, USERS_B64)).toBe(1);
  });

  it('still writes smoke-test.md into the destination', () => {
    expect(script).toContain("$mdName = 'smoke-test.md'");
    expect(countOf(script, utf8ToB64(MD_TEXT))).toBe(1);
  });

  it('never writes a drop file into the destination root', () => {
    expect(script).not.toContain('Join-Path $dest \'app.js\'');
    expect(script).not.toContain('Join-Path $dest \'users.js\'');
    expect(script).toContain("$filePath = Join-Path $filesDir 'app.js'");
  });

  it('uses the banner for isolated mode', () => {
    expect(script).toContain('isolated -> writes smoke-test.md and smoke-test-files\\ (2 files)');
  });
});

describe('psPullScript (njsproj update block)', () => {
  const dynamic = mdOnlyPayload({
    mode: 'dynamic-write',
    file_names: ['app.js'],
    file_count: 1,
    files: [{ filename: 'app.js', content_b64: utf8ToB64('x'), size_bytes: 1 }],
  });

  it('is present in md-only mode and in dynamic mode', () => {
    expect(psPullScript(mdOnlyPayload(), OPTS)).toContain('*.njsproj');
    expect(psPullScript(dynamic, OPTS)).toContain('*.njsproj');
  });

  it('keeps the project backup and warning guards', () => {
    const script = psPullScript(dynamic, OPTS);
    expect(script).toContain(".bak'");
    expect(script).toContain('Write-Warning');
    expect(script).toContain('$xml.Save($projPath)');
  });

  it('md-only block lists only <slug>.md and never a -files folder', () => {
    const script = psPullScript(mdOnlyPayload(), OPTS);
    expect(script).toContain("$wanted = @('smoke-test.md')");
    expect(script).toContain('$wantedFolders = @()');
    expect(script).not.toContain('-files');
  });

  it('dynamic block lists the md file, each file, and the folder entry', () => {
    const script = psPullScript(dynamic, OPTS);
    expect(script).toContain("'smoke-test-files\\app.js'");
    expect(script).toContain("$wantedFolders = @('smoke-test-files\\')");
  });

  it('keeps the Done line as the last status line before the closing brace', () => {
    const script = psPullScript(dynamic, OPTS);
    const lines = script.trimEnd().split('\n');
    expect(lines[lines.length - 1]).toBe('}');
    expect(lines[lines.length - 2]).toContain('Done. Wrote 2 file(s)');
  });
});

describe('psMenuScript', () => {
  const DROPS: MenuDrop[] = [
    { slug: 'smoke-test', title: "O'Brien's drop", file_count: 2, updated_at: 1 },
    { slug: 'notes', title: 'Line one\nline two', file_count: 1, updated_at: 2 },
  ];

  it('quotes titles and keeps the origin embedded once', () => {
    const script = psMenuScript(DROPS, { origin: OPTS.origin, mode: 'md-only' });
    expect(countOf(script, OPTS.origin)).toBe(1);
    expect(script).toContain("O''Brien''s drop");
    expect(script).toContain('Line one line two');
  });

  it('prints a table with code, title, file count and updated date', () => {
    const script = psMenuScript(DROPS, { origin: OPTS.origin, mode: 'md-only' });
    expect(script).toContain("Write-Host '  #  Code");
    expect(script).toMatch(/1  smoke-test  O''Brien''s drop  +2  +1970-01-01/);
    expect(script).toMatch(/2  notes  +Line one line two  +1  +1970-01-01/);
  });

  it('prints the selection before fetching the drop', () => {
    const script = psMenuScript(DROPS, { origin: OPTS.origin, mode: 'md-only' });
    const selected = script.indexOf("Write-Host ('Selected ' + $choice + ' - ' + $titles[$idx])");
    const fetched = script.indexOf('Invoke-RestMethod');
    expect(selected).toBeGreaterThan(0);
    expect(selected).toBeLessThan(fetched);
    expect(script).toContain("$titles = @('O''Brien''s drop', 'Line one line two')");
  });

  it('shows the mode line for each mode', () => {
    expect(psMenuScript(DROPS, { origin: OPTS.origin, mode: 'md-only' })).toContain('MD-ONLY - pulls write <slug>.md only');
    expect(psMenuScript(DROPS, { origin: OPTS.origin, mode: 'dynamic-write' })).toContain('DYNAMIC - files go to .\\<slug>-files\\');
  });

  it('enables TLS 1.2 inside a try/catch for PowerShell 5.1', () => {
    const script = psMenuScript(DROPS, { origin: OPTS.origin, mode: 'md-only' });
    expect(script).toContain('Tls12');
    expect(script).toMatch(/try \{ \[Net\.ServicePointManager\]/);
  });

  it('exits early with the empty message when there are no drops', () => {
    const script = psMenuScript([], { origin: OPTS.origin, mode: 'md-only' });
    expect(script).toContain('No drops are live right now.');
    expect(script).not.toContain('Read-Host');
    expect(script).toContain('return');
  });

  it('pulls the chosen drop through the origin and Invoke-Expression', () => {
    const script = psMenuScript(DROPS, { origin: OPTS.origin, mode: 'md-only' });
    expect(script).toContain("Invoke-RestMethod -Uri ($origin + '/' + $choice) -UseBasicParsing | Invoke-Expression");
    expect(script).toContain("Read-Host 'Pick a number or slug (Enter to cancel)'");
  });
});

describe('psPullScript (folder paths)', () => {
  const NESTED = [
    { filename: 'app.js', content_b64: utf8ToB64('a'), size_bytes: 1 },
    { filename: 'models/User.js', content_b64: utf8ToB64('b'), size_bytes: 1 },
    { filename: 'middleware/authorize.js', content_b64: utf8ToB64('c'), size_bytes: 1 },
    { filename: 'config/passport.js', content_b64: utf8ToB64('d'), size_bytes: 1 },
  ];
  const payload = mdOnlyPayload({
    mode: 'dynamic-write',
    file_names: NESTED.map((f) => f.filename),
    file_count: NESTED.length,
    files: NESTED,
  });
  const script = psPullScript(payload, OPTS);

  it('joins nested segments with backslashes under the drop folder', () => {
    expect(script).toContain("$filePath = Join-Path $filesDir 'models\\User.js'");
    expect(script).toContain("$filePath = Join-Path $filesDir 'middleware\\authorize.js'");
    expect(script).toContain("$filePath = Join-Path $filesDir 'app.js'");
  });

  it('creates the parent of nested files and not for root files', () => {
    expect(countOf(script, 'New-Item -ItemType Directory -Force -Path (Split-Path -Parent $filePath)')).toBe(3);
  });

  it('refuses any target that resolves outside the drop folder', () => {
    expect(script).toContain('StartsWith($filesRoot, [StringComparison]::OrdinalIgnoreCase)');
    expect(script).toContain("throw 'Refusing to write outside the drop folder'");
  });

  it('shows relative paths in the status lines', () => {
    expect(script).toContain("Write-Host ('  + ' + 'smoke-test-files\\models\\User.js'");
  });

  it('lists a Content entry per file and a Folder entry per new subfolder', () => {
    expect(script).toContain("$wanted = @('smoke-test.md', 'smoke-test-files\\app.js', 'smoke-test-files\\models\\User.js', 'smoke-test-files\\middleware\\authorize.js', 'smoke-test-files\\config\\passport.js')");
    expect(script).toContain("$wantedFolders = @('smoke-test-files\\', 'smoke-test-files\\models\\', 'smoke-test-files\\middleware\\', 'smoke-test-files\\config\\')");
  });

  it('refuses to generate a script for an unsafe stored path', () => {
    expect(() => psPullScript(mdOnlyPayload({ mode: 'dynamic-write', files: [{ filename: '../x.js', content_b64: utf8ToB64('x'), size_bytes: 1 }] }), OPTS)).toThrow(/unsafe relative path/);
    expect(() => psPullScript(mdOnlyPayload({ mode: 'dynamic-write', files: [{ filename: 'C:/x', content_b64: utf8ToB64('x'), size_bytes: 1 }] }), OPTS)).toThrow(/unsafe relative path/);
  });
});
