import { describe, it, expect } from 'vitest';
import { buildBundle, bundleFilename, fenceFor, resolveBundle, type BundleFile } from '../src/markdown';
import { utf8ToB64 } from '../src/base64';

function textFile(filename: string, content: string): BundleFile {
  const bytes = new TextEncoder().encode(content);
  return { filename, content_b64: utf8ToB64(content), size_bytes: bytes.length, is_binary: 0 };
}

const TWO_FILES = [textFile('app.js', "console.log('hi');\n"), textFile('users.js', 'export const users = [];')];

describe('bundleFilename', () => {
  it('appends .md to the slug', () => {
    expect(bundleFilename('demo-drop')).toBe('demo-drop.md');
  });
});

describe('fenceFor', () => {
  it('uses three backticks for content without backticks', () => {
    expect(fenceFor('plain')).toBe('```');
  });

  it('is one longer than the longest backtick run', () => {
    expect(fenceFor('a ``` b')).toBe('````');
    expect(fenceFor('x `` y')).toBe('```');
  });
});

describe('buildBundle', () => {
  it('renders two flat files to the exact expected markdown', () => {
    const out = buildBundle({ slug: 'demo-drop', title: 'Demo', files: TWO_FILES });
    expect(out).toBe(
      [
        '# Demo',
        '',
        'Termlink drop `demo-drop` · 2 files',
        '',
        '## app.js',
        '',
        '```javascript',
        "console.log('hi');",
        '```',
        '',
        '## users.js',
        '',
        '```javascript',
        'export const users = [];',
        '```',
        '',
      ].join('\n'),
    );
  });

  it('uses language tags from filenames and a plain fence for unknown types', () => {
    const out = buildBundle({
      slug: 's',
      title: 'T',
      files: [
        textFile('Dockerfile', 'FROM node\n'),
        textFile('data.bin.xyz', 'x\n'),
        textFile('run.ps1', 'Get-Date\n'),
      ],
    });
    expect(out).toContain('```dockerfile\nFROM node\n```');
    expect(out).toContain('```\nx\n```');
    expect(out).toContain('```powershell\nGet-Date\n```');
  });

  it('uses a four-backtick fence when content contains triple backticks', () => {
    const content = 'Use ```js blocks\n';
    const out = buildBundle({ slug: 's', title: 'T', files: [textFile('notes.md', content)] });
    expect(out).toContain('````markdown\nUse ```js blocks\n````');
  });

  it('handles a missing trailing newline by adding exactly one', () => {
    const out = buildBundle({ slug: 's', title: 'T', files: [textFile('a.txt', 'no newline')] });
    expect(out).toContain('```text\nno newline\n```');
  });

  it('renders an empty text file as an adjacent open and close fence', () => {
    const out = buildBundle({ slug: 's', title: 'T', files: [textFile('empty.js', '')] });
    expect(out).toContain('```javascript\n```');
  });

  it('renders binary files as a placeholder instead of a fence', () => {
    const binary: BundleFile = { filename: 'logo.png', content_b64: 'AAEC', size_bytes: 3, is_binary: 1 };
    const out = buildBundle({ slug: 's', title: 'T', files: [binary] });
    expect(out).toBe(
      ['# T', '', 'Termlink drop `s` · 1 file', '', '## logo.png', '', '_Binary file · 3 bytes · not inlined._', ''].join('\n'),
    );
    expect(out).not.toContain('```');
  });

  it('renders zero files as heading and meta line only', () => {
    expect(buildBundle({ slug: 'empty', title: 'Empty', files: [] })).toBe(
      '# Empty\n\nTermlink drop `empty` · 0 files\n',
    );
  });
});

describe('resolveBundle', () => {
  const drop = { slug: 'demo-drop', title: 'Demo', files: TWO_FILES };

  it('prefers non-empty custom_markdown and ensures a trailing newline', () => {
    expect(resolveBundle({ ...drop, custom_markdown: '# Mine' })).toBe('# Mine\n');
    expect(resolveBundle({ ...drop, custom_markdown: '# Mine\n' })).toBe('# Mine\n');
  });

  it('falls back to the generated bundle when custom_markdown is null or blank', () => {
    const generated = buildBundle(drop);
    expect(resolveBundle({ ...drop, custom_markdown: null })).toBe(generated);
    expect(resolveBundle({ ...drop, custom_markdown: '   \n\t' })).toBe(generated);
  });
});
