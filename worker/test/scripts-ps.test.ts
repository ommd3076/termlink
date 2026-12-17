import { describe, it, expect } from 'vitest';
import { psPullScript, psQuote } from '../src/scripts-ps';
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

  it('names the markdown file once and only as <slug>.md', () => {
    expect(countOf(script, "'smoke-test.md'")).toBe(1);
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
    expect(out).toContain("$title = 'O''Brien  $(Remove-Item x) ''@'");
    expect(out).not.toContain('\r');
  });

  it('keeps the script ASCII-only when the title is ASCII', () => {
    expect(/^[\x00-\x7f]*$/.test(script)).toBe(true);
  });

  it('refuses dynamic payloads until the isolated writer lands', () => {
    expect(() => psPullScript(mdOnlyPayload({ files: [] }), OPTS)).toThrow();
  });
});
