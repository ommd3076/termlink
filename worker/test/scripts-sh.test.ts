import { describe, it, expect } from 'vitest';
import { shMenuScript, shPullScript, shQuote } from '../src/scripts-sh';
import type { MenuDrop } from '../src/scripts-ps';
import { utf8ToB64 } from '../src/base64';
import type { PullPayload } from '../src/pull';

const MD_TEXT = '# Smoke test\n\n## app.js\n\n```js\nconsole.log("$HOME");\n```\n';
const OPTS = { origin: 'https://termlink.example' };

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

describe('shQuote', () => {
  it('wraps a plain value in single quotes', () => {
    expect(shQuote('smoke-test')).toBe("'smoke-test'");
  });

  it('closes, escapes and reopens around an embedded single quote', () => {
    expect(shQuote("O'Brien")).toBe("'O'\\''Brien'");
  });

  it('leaves $ backtick double quotes and backslashes literal', () => {
    expect(shQuote('$HOME `x` "dq" \\n')).toBe("'$HOME `x` \"dq\" \\n'");
  });

  it('flattens CR and LF to a space', () => {
    expect(shQuote('line one\nline two')).toBe("'line one line two'");
    expect(shQuote('a\r\nb')).toBe("'a  b'");
  });
});

describe('shPullScript (md-only)', () => {
  const script = shPullScript(mdOnlyPayload(), OPTS);
  const b64 = utf8ToB64(MD_TEXT);

  it('starts with a POSIX shebang and runs inside a subshell with strict flags', () => {
    expect(script.startsWith('#!/bin/sh\n')).toBe(true);
    expect(script).toContain('\n(\nset -eu\n');
    expect(script.trimEnd().endsWith(')')).toBe(true);
  });

  it('embeds the markdown base64 exactly once', () => {
    expect(countOf(script, b64)).toBe(1);
  });

  it('writes exactly one payload through the tl_b64 decoder', () => {
    expect(countOf(script, 'tl_b64 >')).toBe(1);
    expect(countOf(script, `printf '%s' '${b64}' | tl_b64 > "$dest"/'smoke-test.md'`)).toBe(1);
  });

  it('defines the portable decoder with GNU, BSD and openssl fallbacks', () => {
    expect(script).toContain('tl_b64() {');
    expect(script).toContain('base64 -d');
    expect(script).toContain('base64 -D');
    expect(script).toContain('openssl base64 -d -A');
  });

  it('never creates folders, loops, or references a -files directory', () => {
    expect(script).not.toContain('-files');
    expect(script).not.toContain('mkdir');
    expect(script).not.toMatch(/^\s*for /m);
  });

  it('captures the destination with pwd and keeps the origin out of the banner', () => {
    expect(script).toContain('dest=$(pwd)');
    expect(countOf(script, OPTS.origin)).toBe(0);
  });

  it('reports the decoded size of the markdown', () => {
    expect(script).toContain(`'smoke-test.md' ${MD_TEXT.length}`);
  });

  it('is labelled MD-ONLY and never DYNAMIC', () => {
    expect(script).toContain('.md only -> writes smoke-test.md');
    expect(script).not.toContain('isolated ->');
  });

  it('keeps a hostile title inside a single-quoted literal', () => {
    const hostile = mdOnlyPayload({ title: "O'Brien\r\n$(rm -rf x) '" });
    const out = shPullScript(hostile, OPTS);
    expect(out).toContain("'  Title : O'\\''Brien $(rm -rf x) '\\'''");
    expect(out).not.toContain('\r');
  });

  it('keeps the script ASCII-only when the title is ASCII', () => {
    expect(/^[\x00-\x7f]*$/.test(script)).toBe(true);
  });
});

describe('shPullScript (dynamic)', () => {
  const APP_JS = "console.log('hi');\n";
  const USERS_JS = 'export const users = [];\n';
  const APP_B64 = utf8ToB64(APP_JS);
  const USERS_B64 = utf8ToB64(USERS_JS);
  const payload = mdOnlyPayload({
    mode: 'dynamic-write',
    file_names: ['app.js', 'users.js'],
    file_count: 2,
    files: [
      { filename: 'app.js', content_b64: APP_B64, size_bytes: APP_JS.length },
      { filename: 'users.js', content_b64: USERS_B64, size_bytes: USERS_JS.length },
    ],
  });
  const script = shPullScript(payload, OPTS);

  it('creates the smoke-test-files folder', () => {
    expect(script).toContain(`mkdir -p "$dest"/'smoke-test-files'`);
  });

  it('writes each file into the folder with its own decode-write', () => {
    expect(countOf(script, `"$dest"/'smoke-test-files'/'app.js'`)).toBe(1);
    expect(countOf(script, `"$dest"/'smoke-test-files'/'users.js'`)).toBe(1);
    expect(countOf(script, APP_B64)).toBe(1);
    expect(countOf(script, USERS_B64)).toBe(1);
  });

  it('still writes smoke-test.md into the destination', () => {
    expect(countOf(script, `"$dest"/'smoke-test.md'`)).toBe(1);
    expect(countOf(script, utf8ToB64(MD_TEXT))).toBe(1);
  });

  it('never writes a drop file into the destination root', () => {
    expect(script).not.toContain(`"$dest"/'app.js'`);
    expect(script).not.toContain(`"$dest"/'users.js'`);
  });

  it('is labelled DYNAMIC - ISOLATED and reports the total file count', () => {
    expect(script).toContain('isolated -> writes smoke-test.md and smoke-test-files/ (2 files)');
    expect(script).toContain("printf '  Done. Wrote %s file(s) to %s\\n' 3 \"$dest\"");
  });
});

describe('shMenuScript', () => {
  const DROPS: MenuDrop[] = [
    { slug: 'smoke-test', title: "O'Brien's drop", file_count: 2, updated_at: 1 },
    { slug: 'notes', title: 'Line one\nline two', file_count: 1, updated_at: 2 },
  ];

  it('quotes titles, flattens newlines and embeds the origin once', () => {
    const script = shMenuScript(DROPS, { origin: OPTS.origin, mode: 'md-only' });
    expect(countOf(script, OPTS.origin)).toBe(1);
    expect(script).toContain("'O'\\''Brien'\\''s drop'");
    expect(script).toContain("'Line one line two'");
  });

  it('prints a table with code, title, file count and updated date', () => {
    const script = shMenuScript(DROPS, { origin: OPTS.origin, mode: 'md-only' });
    expect(script).toContain("printf '%s\\n' '  #  Code");
    expect(script).toContain('1  smoke-test  O');
    expect(script).toContain('1970-01-01');
  });

  it('prints the selection before fetching the drop', () => {
    const script = shMenuScript(DROPS, { origin: OPTS.origin, mode: 'md-only' });
    const selected = script.indexOf('printf \'Selected %s - %s\\n\' "$choice" "$title"');
    const fetched = script.indexOf('curl -fsSL');
    expect(selected).toBeGreaterThan(0);
    expect(selected).toBeLessThan(fetched);
    expect(script).toContain("'smoke-test') title='O'\\''Brien'\\''s drop' ;;");
  });

  it('shows the mode line for each mode', () => {
    expect(shMenuScript(DROPS, { origin: OPTS.origin, mode: 'md-only' })).toContain(
      'MD-ONLY - pulls write <slug>.md only',
    );
    expect(shMenuScript(DROPS, { origin: OPTS.origin, mode: 'dynamic-write' })).toContain(
      'DYNAMIC - files go to ./<slug>-files/',
    );
  });

  it('reads the choice from /dev/tty because stdin is the piped script', () => {
    const script = shMenuScript(DROPS, { origin: OPTS.origin, mode: 'md-only' });
    expect(script).toContain('read -r pick 2>/dev/null < /dev/tty');
    expect(script).not.toMatch(/read -r pick\s*$/m);
  });

  it('maps numbers and slugs and fetches the chosen drop through /<slug>/sh', () => {
    const script = shMenuScript(DROPS, { origin: OPTS.origin, mode: 'md-only' });
    expect(script).toContain("set -- 'smoke-test' 'notes'");
    expect(script).toContain('"$origin/$choice/sh"');
    expect(script).toContain('curl -fsSL');
    expect(script).toContain('wget -qO-');
    expect(script).toContain("printf '%s\\n' \"$script\" | sh");
  });

  it('exits gracefully when no terminal is available', () => {
    const script = shMenuScript(DROPS, { origin: OPTS.origin, mode: 'md-only' });
    expect(script).toContain('No terminal available');
  });

  it('prints the empty message and never prompts when there are no drops', () => {
    const script = shMenuScript([], { origin: OPTS.origin, mode: 'md-only' });
    expect(script).toContain('No drops are live right now.');
    expect(script).not.toContain('read -r');
  });
});

describe('shPullScript (folder paths)', () => {
  const NESTED = [
    { filename: 'app.js', content_b64: utf8ToB64('a'), size_bytes: 1 },
    { filename: 'models/User.js', content_b64: utf8ToB64('b'), size_bytes: 1 },
    { filename: 'middleware/authorize.js', content_b64: utf8ToB64('c'), size_bytes: 1 },
    { filename: 'config/passport.js', content_b64: utf8ToB64('d'), size_bytes: 1 },
  ];
  const script = shPullScript(
    mdOnlyPayload({ mode: 'dynamic-write', file_names: NESTED.map((f) => f.filename), file_count: 4, files: NESTED }),
    OPTS,
  );

  it('creates each subfolder once with mkdir -p under the drop folder', () => {
    expect(script).toContain(`mkdir -p "$dest"/'smoke-test-files'/'models'\n`);
    expect(script).toContain(`mkdir -p "$dest"/'smoke-test-files'/'middleware'\n`);
    expect(script).toContain(`mkdir -p "$dest"/'smoke-test-files'/'config'\n`);
    expect(script.split(`'smoke-test-files'/'models'\n`).length - 1).toBe(1);
  });

  it('writes nested targets with a quoted segment for each folder level', () => {
    expect(script).toContain(`> "$dest"/'smoke-test-files'/'models'/'User.js'`);
    expect(script).toContain(`> "$dest"/'smoke-test-files'/'app.js'`);
  });

  it('reports relative paths with forward slashes', () => {
    expect(script).toContain(`printf '  + %s  (%s bytes)\\n' 'smoke-test-files/models/User.js' 1`);
  });

  it('quotes segments so shell metacharacters that pass the rules stay literal', () => {
    const quoted = shPullScript(
      mdOnlyPayload({ mode: 'dynamic-write', file_names: ['x'], file_count: 1, files: [{ filename: 'a(1)/b+c@d.js', content_b64: utf8ToB64('x'), size_bytes: 1 }] }),
      OPTS,
    );
    expect(quoted).toContain(`mkdir -p "$dest"/'smoke-test-files'/'a(1)'`);
    expect(quoted).toContain(`> "$dest"/'smoke-test-files'/'a(1)'/'b+c@d.js'`);
  });

  it('rejects shell metacharacters before any script is generated', () => {
    expect(() =>
      shPullScript(mdOnlyPayload({ mode: 'dynamic-write', files: [{ filename: 'a$(id)/b.js', content_b64: utf8ToB64('x'), size_bytes: 1 }] }), OPTS),
    ).toThrow(/unsafe relative path/);
  });

  it('refuses to generate a script for an unsafe stored path', () => {
    expect(() =>
      shPullScript(mdOnlyPayload({ mode: 'dynamic-write', files: [{ filename: '../x.js', content_b64: utf8ToB64('x'), size_bytes: 1 }] }), OPTS),
    ).toThrow(/unsafe relative path/);
  });
});
