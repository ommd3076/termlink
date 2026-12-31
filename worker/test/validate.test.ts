import { describe, it, expect } from 'vitest';
import { LIMITS, normalizeDropInput } from '../src/validate';
import { bytesToB64, utf8ToB64 } from '../src/base64';

const APP_JS = utf8ToB64('console.log("hi");\n');
const USERS_JS = utf8ToB64('export const users = [];\n');

function base(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    title: 'Demo drop',
    files: [
      { filename: 'app.js', content_b64: APP_JS },
      { filename: 'users.js', content_b64: USERS_JS },
    ],
    ...overrides,
  };
}

function expectError(body: unknown, fragment: string): void {
  const res = normalizeDropInput(body);
  expect(res.ok).toBe(false);
  if (!res.ok) expect(res.error).toContain(fragment);
}

describe('normalizeDropInput: happy path', () => {
  it('accepts two text files and computes sizes and flags', () => {
    const res = normalizeDropInput(base());
    expect(res).toEqual({
      ok: true,
      value: {
        title: 'Demo drop',
        tags: '',
        custom_markdown: null,
        files: [
          { filename: 'app.js', content_b64: APP_JS, size_bytes: 19, is_binary: 0 },
          { filename: 'users.js', content_b64: USERS_JS, size_bytes: 25, is_binary: 0 },
        ],
      },
    });
  });

  it('trims the title', () => {
    const res = normalizeDropInput(base({ title: '  Padded  ' }));
    expect(res.ok && res.value.title).toBe('Padded');
  });

  it('accepts markdown alone without files', () => {
    const res = normalizeDropInput({ title: 'Notes', custom_markdown: '# Hello' });
    expect(res).toEqual({
      ok: true,
      value: { title: 'Notes', tags: '', custom_markdown: '# Hello', files: [] },
    });
  });

  it('keeps custom markdown untrimmed when it has content', () => {
    const res = normalizeDropInput(base({ custom_markdown: '  # Keep  \n' }));
    expect(res.ok && res.value.custom_markdown).toBe('  # Keep  \n');
  });

  it('uses the sanitized filename', () => {
    const res = normalizeDropInput({ title: 'x', files: [{ filename: '  readme.md ', content_b64: APP_JS }] });
    expect(res.ok && res.value.files[0]?.filename).toBe('readme.md');
  });
});

describe('normalizeDropInput: tags', () => {
  it('splits, trims, lowercases, drops empties and dedupes in order', () => {
    const res = normalizeDropInput(base({ tags: ' Web, api ,,WEB,  ,Edge ,api' }));
    expect(res.ok && res.value.tags).toBe('web, api, edge');
  });

  it('treats null and missing tags as empty', () => {
    const res = normalizeDropInput(base({ tags: null }));
    expect(res.ok && res.value.tags).toBe('');
  });

  it('rejects non-string tags', () => {
    expectError(base({ tags: ['a'] }), 'tags must be a string');
  });

  it('rejects tags longer than the limit before normalizing', () => {
    expectError(base({ tags: 'a'.repeat(LIMITS.maxTags + 1) }), `tags must be at most ${LIMITS.maxTags}`);
  });
});

describe('normalizeDropInput: title and body', () => {
  it('rejects a non-object body', () => {
    for (const body of [null, 'x', 3, [], undefined]) {
      expectError(body, 'body must be a JSON object');
    }
  });

  it('rejects a missing or non-string title', () => {
    expectError({ files: [] }, 'title is required');
    expectError(base({ title: 42 }), 'title is required');
  });

  it('rejects an empty or whitespace-only title', () => {
    expectError(base({ title: '   ' }), 'title cannot be empty');
  });

  it('rejects a title over the limit after trimming', () => {
    expectError(base({ title: 'x'.repeat(LIMITS.maxTitle + 1) }), `at most ${LIMITS.maxTitle}`);
    expect(normalizeDropInput(base({ title: 'x'.repeat(LIMITS.maxTitle) })).ok).toBe(true);
  });

  it('rejects custom_markdown of the wrong type', () => {
    expectError(base({ custom_markdown: 5 }), 'custom_markdown must be a string or null');
  });

  it('rejects markdown over the byte limit, counting UTF-8 bytes', () => {
    expectError(base({ custom_markdown: 'x'.repeat(LIMITS.maxMarkdownBytes + 1) }), 'custom_markdown must be at most');
    // 3 bytes per character, so this exceeds the byte limit while being shorter than it in characters.
    const cjk = '日'.repeat(Math.floor(LIMITS.maxMarkdownBytes / 3) + 1);
    expectError(base({ custom_markdown: cjk }), 'custom_markdown must be at most');
  });

  it('turns whitespace-only markdown into null', () => {
    const res = normalizeDropInput(base({ custom_markdown: ' \n\t ' }));
    expect(res.ok && res.value.custom_markdown).toBeNull();
  });

  it('rejects markdown with NUL bytes or lone UTF-16 surrogates', () => {
    expectError(base({ custom_markdown: 'hello\u0000world' }), 'custom_markdown must not contain NUL bytes');
    expectError(base({ custom_markdown: 'bad \uD800 surrogate' }), 'custom_markdown is not valid UTF-8 text');
    expectError(base({ custom_markdown: 'bad \uDC00 surrogate' }), 'custom_markdown is not valid UTF-8 text');
  });
});

describe('normalizeDropInput: files', () => {
  it('rejects a non-array files value', () => {
    expectError(base({ files: 'app.js' }), 'files must be an array');
  });

  it('defaults to no files when files is omitted', () => {
    const res = normalizeDropInput({ title: 'Md only', custom_markdown: 'hi' });
    expect(res.ok && res.value.files).toEqual([]);
  });

  it('rejects more than the maximum file count', () => {
    const files = Array.from({ length: LIMITS.maxFiles + 1 }, (_, i) => ({
      filename: `f${i}.txt`,
      content_b64: APP_JS,
    }));
    expectError(base({ files }), `at most ${LIMITS.maxFiles} files`);
  });

  it('rejects a file entry that is not an object', () => {
    expectError(base({ files: ['app.js'] }), 'files[0] must be an object');
  });

  it('rejects a missing filename', () => {
    expectError(base({ files: [{ content_b64: APP_JS }] }), 'files[0].filename is required');
  });

  it('rejects path traversal and reports the file index', () => {
    expectError(base({ files: [{ filename: 'ok.js', content_b64: APP_JS }, { filename: '../evil.js', content_b64: APP_JS }] }), 'files[1]: invalid filename "../evil.js"');
  });

  it('rejects duplicate names case-insensitively ("App.js" vs "app.js")', () => {
    expectError(
      base({ files: [{ filename: 'App.js', content_b64: APP_JS }, { filename: 'app.js', content_b64: USERS_JS }] }),
      'duplicate filename "app.js" (names are case-insensitive)',
    );
  });

  it('rejects content_b64 that is not valid base64', () => {
    expectError(base({ files: [{ filename: 'a.txt', content_b64: 'QQ' }] }), 'content_b64 must be valid base64');
    expectError(base({ files: [{ filename: 'a.txt', content_b64: 'not base64!' }] }), 'content_b64 must be valid base64');
    expectError(base({ files: [{ filename: 'a.txt' }] }), 'content_b64 must be valid base64');
  });

  it('rejects a single file over the per-file byte limit', () => {
    const big = bytesToB64(new Uint8Array(LIMITS.maxFileBytes + 1));
    expectError(base({ files: [{ filename: 'big.bin', content_b64: big }] }), 'the limit is 1048576 bytes per file');
  });

  it('accepts a file exactly at the per-file byte limit', () => {
    const exact = bytesToB64(new Uint8Array(LIMITS.maxFileBytes).fill(97));
    expect(normalizeDropInput(base({ files: [{ filename: 'exact.bin', content_b64: exact }] })).ok).toBe(true);
  });

  it('rejects when the total size exceeds the limit', () => {
    const chunk = bytesToB64(new Uint8Array(LIMITS.maxFileBytes).fill(97));
    const files = Array.from({ length: 9 }, (_, i) => ({ filename: `c${i}.bin`, content_b64: chunk }));
    expectError(base({ files }), `total file size exceeds ${LIMITS.maxTotalBytes}`);
  });

  it('accepts an empty file', () => {
    const res = normalizeDropInput(base({ files: [{ filename: 'empty.txt', content_b64: '' }] }));
    expect(res.ok && res.value.files[0]).toEqual({ filename: 'empty.txt', content_b64: '', size_bytes: 0, is_binary: 0 });
  });
});

describe('normalizeDropInput: text only', () => {
  const TEXT_ERROR = (name: string) => `"${name}" is not a text file. ZenCMD shares code and text only.`;

  it('rejects a PNG header', () => {
    const png = bytesToB64(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]));
    expectError(base({ files: [{ path: 'logo.png', content_b64: png }] }), TEXT_ERROR('logo.png'));
    const res = normalizeDropInput(base({ files: [{ path: 'logo.png', content_b64: png }] }));
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toBe(TEXT_ERROR('logo.png'));
  });

  it('rejects a UTF-16 file', () => {
    const utf16 = bytesToB64(new Uint8Array([0xff, 0xfe, 0x61, 0x00, 0x62, 0x00, 0x0a, 0x00]));
    const res = normalizeDropInput(base({ files: [{ path: 'src/a.js', content_b64: utf16 }] }));
    expect(res).toEqual({ ok: false, error: TEXT_ERROR('src/a.js') });
  });

  it('rejects invalid UTF-8 and a NUL byte deep inside the content', () => {
    const bad = normalizeDropInput(base({ files: [{ filename: 'x.dat', content_b64: bytesToB64(new Uint8Array([0xff, 0xfe])) }] }));
    expect(bad).toEqual({ ok: false, error: TEXT_ERROR('x.dat') });
    const nul = new Uint8Array(30000).fill(97);
    nul[29999] = 0;
    const late = normalizeDropInput(base({ files: [{ filename: 'late.txt', content_b64: bytesToB64(nul) }] }));
    expect(late).toEqual({ ok: false, error: TEXT_ERROR('late.txt') });
  });

  it('accepts a valid emoji file and a BOM-prefixed file', () => {
    const emoji = normalizeDropInput(base({ files: [{ path: 'notes/rocket.md', content_b64: utf8ToB64('ship it 🚀\n') }] }));
    expect(emoji.ok && emoji.value.files[0]?.is_binary).toBe(0);
    const bom = normalizeDropInput(base({ files: [{ path: 'bom.txt', content_b64: bytesToB64(new Uint8Array([0xef, 0xbb, 0xbf, 0x61])) }] }));
    expect(bom.ok).toBe(true);
  });

  it('always stores is_binary 0, ignoring a client flag', () => {
    const res = normalizeDropInput(base({ files: [{ filename: 'a.txt', content_b64: APP_JS, is_binary: true }] }));
    expect(res.ok && res.value.files[0]?.is_binary).toBe(0);
  });

  it('names the path that failed, not a generic index', () => {
    const res = normalizeDropInput(base({ files: [{ filename: 'ok.js', content_b64: APP_JS }, { filename: 'b.png', content_b64: bytesToB64(new Uint8Array([0, 1])) }] }));
    expect(res).toEqual({ ok: false, error: TEXT_ERROR('b.png') });
  });
});

describe('normalizeDropInput: emptiness', () => {
  it('rejects a drop with no files and no markdown', () => {
    expectError({ title: 'Empty', files: [] }, 'a drop needs at least one file or markdown');
    expectError({ title: 'Blank md', custom_markdown: '   ', files: [] }, 'a drop needs at least one file or markdown');
  });
});

describe('normalizeDropInput: folder paths', () => {
  it('stores the full path in the filename column when path is given', () => {
    const res = normalizeDropInput(base({ files: [{ path: 'models/User.js', content_b64: APP_JS }] }));
    expect(res.ok && res.value.files[0]?.filename).toBe('models/User.js');
  });

  it('prefers path over the legacy filename key when both are sent', () => {
    const res = normalizeDropInput(base({ files: [{ path: 'config/passport.js', filename: 'ignored.js', content_b64: APP_JS }] }));
    expect(res.ok && res.value.files[0]?.filename).toBe('config/passport.js');
  });

  it('keeps the legacy filename key flat', () => {
    expectError(base({ files: [{ filename: 'models/User.js', content_b64: APP_JS }] }), 'invalid filename "models/User.js"');
  });

  it('rejects traversal and absolute paths through path', () => {
    expectError(base({ files: [{ path: '../x', content_b64: APP_JS }] }), 'files[0]: invalid path "../x"');
    expectError(base({ files: [{ path: '/etc/passwd', content_b64: APP_JS }] }), 'files[0]: invalid path "/etc/passwd"');
    expectError(base({ files: [{ path: 'C:/x', content_b64: APP_JS }] }), 'files[0]: invalid path "C:/x"');
  });

  it('rejects a non-string path', () => {
    expectError(base({ files: [{ path: 3, content_b64: APP_JS }] }), 'files[0].path must be a string');
  });

  it('detects duplicates on the full path case-insensitively', () => {
    expectError(
      base({ files: [{ path: 'Models/User.js', content_b64: APP_JS }, { path: 'models/user.js', content_b64: USERS_JS }] }),
      'duplicate filename "models/user.js"',
    );
  });

  it('treats the same basename in different folders as distinct', () => {
    const res = normalizeDropInput(
      base({ files: [{ path: 'a/index.js', content_b64: APP_JS }, { path: 'b/index.js', content_b64: USERS_JS }, { path: 'index.js', content_b64: APP_JS }] }),
    );
    expect(res.ok && res.value.files.map((f) => f.filename)).toEqual(['a/index.js', 'b/index.js', 'index.js']);
  });

  it('rejects a file and a folder that share a name', () => {
    expectError(
      base({ files: [{ path: 'models', content_b64: APP_JS }, { path: 'models/User.js', content_b64: USERS_JS }] }),
      'conflicts with "models"',
    );
    expectError(
      base({ files: [{ path: 'models/User.js', content_b64: USERS_JS }, { path: 'Models', content_b64: APP_JS }] }),
      'conflicts with "models/user.js"',
    );
  });

  it('does not treat a shared prefix without a slash as a conflict', () => {
    const res = normalizeDropInput(base({ files: [{ path: 'app', content_b64: APP_JS }, { path: 'app.js', content_b64: USERS_JS }] }));
    expect(res.ok).toBe(true);
  });
});
