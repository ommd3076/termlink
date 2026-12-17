import { describe, it, expect } from 'vitest';
import { isValidSlug, sanitizeFilename, sanitizePath } from '../src/sanitize';

describe('isValidSlug', () => {
  it.each(['12', 'smoke-test', 'a'])('accepts %s', (s) => {
    expect(isValidSlug(s)).toBe(true);
  });

  it.each(['A', '-x', 'x-', 'a/b', '..', '', 'api', 'assets', 'admin', 'static', 'favicon.ico', 'robots.txt', 'index.html', 'sh', 'md', 'ps'])(
    'rejects %s',
    (s) => {
      expect(isValidSlug(s)).toBe(false);
    },
  );

  it('rejects slugs longer than 64 characters', () => {
    expect(isValidSlug('a'.repeat(64))).toBe(true);
    expect(isValidSlug('a'.repeat(65))).toBe(false);
  });
});

describe('sanitizeFilename', () => {
  it.each(['app.js', 'users.js', 'passport.js', '.env', 'README.md'])('accepts %s', (name) => {
    expect(sanitizeFilename(name)).toEqual({ ok: true, name });
  });

  it('trims surrounding whitespace before validating', () => {
    expect(sanitizeFilename('  app.js  ')).toEqual({ ok: true, name: 'app.js' });
  });

  it.each(['../x', 'a/b', 'a\\b', '..', '...', 'con', 'aux.js', '', 'a b', 'con.txt', 'LPT1.log', 'com9', 'a:b', 'a\u0001b', 'a'.repeat(129)])(
    'rejects %j',
    (name) => {
      expect(sanitizeFilename(name).ok).toBe(false);
    },
  );

  it('explains path separators in the error message', () => {
    const r = sanitizeFilename('a/b.js');
    expect(r).toEqual({ ok: false, error: 'invalid filename "a/b.js": path separators are not allowed' });
  });
});

describe('sanitizeFilename edge cases', () => {
  it('rejects a unicode homoglyph (U+2024 one dot leader) in place of a dot', () => {
    expect(sanitizeFilename('app\u2024js').ok).toBe(false);
  });

  it('rejects a 129-character name and accepts a 128-character name', () => {
    expect(sanitizeFilename('a'.repeat(129)).ok).toBe(false);
    expect(sanitizeFilename('a'.repeat(128))).toEqual({ ok: true, name: 'a'.repeat(128) });
  });

  it('trims leading and trailing whitespace including tabs', () => {
    expect(sanitizeFilename('\t x.js \t')).toEqual({ ok: true, name: 'x.js' });
  });

  it('rejects reserved device names with an extension', () => {
    expect(sanitizeFilename('COM1.txt').ok).toBe(false);
  });

  it('rejects names whose first dot-segment is a reserved device name', () => {
    expect(sanitizeFilename('con.js.map').ok).toBe(false);
  });

  it('accepts names that merely start with a reserved word', () => {
    expect(sanitizeFilename('concat.js')).toEqual({ ok: true, name: 'concat.js' });
  });
});

describe('sanitizePath: safe relative folder paths', () => {
  it.each(['app.js', 'models/User.js', 'config/passport.js', 'middleware/authorize.js', 'a/b/c/d/e.txt', 'x/y.md'])(
    'accepts %s',
    (p) => {
      expect(sanitizePath(p)).toEqual({ ok: true, name: p });
    },
  );

  it('accepts exactly five levels and rejects six', () => {
    expect(sanitizePath('a/b/c/d/e.js').ok).toBe(true);
    expect(sanitizePath('a/b/c/d/e/f.js').ok).toBe(false);
  });

  it('accepts a 200-character path and rejects 201', () => {
    const segment = 'a'.repeat(50);
    const ok = [segment, segment, segment, 'b'.repeat(47)].join('/');
    expect(ok.length).toBe(200);
    expect(sanitizePath(ok).ok).toBe(true);
    expect(sanitizePath(`${ok}c`).ok).toBe(false);
  });

  it('trims the outer whitespace of the whole path', () => {
    expect(sanitizePath('  models/User.js  ')).toEqual({ ok: true, name: 'models/User.js' });
  });

  it.each([
    ['../x', 'parent'],
    ['a/../../b', 'parent'],
    ['a/../b', 'parent'],
    ['a/./b', 'segment'],
    ['./a', 'segment'],
    ['/etc/passwd', 'absolute'],
    ['C:/x', 'colons'],
    ['C:\\x', 'colons'],
    ['a\\b', 'backslash'],
    ['a//b', 'empty'],
    ['a/', 'empty'],
    ['/', 'absolute'],
    ['a/ b.js', 'spaces'],
    ['a /b.js', 'spaces'],
    ['a／b', 'invalid'],
    ['a/b\u0001.js', 'invalid'],
    ['a/con/b.js', 'reserved'],
    ['a/b:c', 'colons'],
    ['', 'empty'],
    ['   ', 'empty'],
    ['a/b/c/d/e/f', 'folder levels'],
  ])('rejects %j (%s)', (p) => {
    const r = sanitizePath(p);
    expect(r.ok).toBe(false);
  });

  it('rejects a unicode fullwidth solidus that looks like a slash', () => {
    expect(sanitizePath('a\uFF0Fb').ok).toBe(false);
  });

  it('rejects a unicode dot leader used in place of a segment dot', () => {
    expect(sanitizePath('models/User\u2024js').ok).toBe(false);
  });

  it('applies the filename rules to every segment', () => {
    expect(sanitizePath('models/bad name.js').ok).toBe(false);
    expect(sanitizePath('models/aux.js').ok).toBe(false);
    expect(sanitizePath('models/' + 'a'.repeat(129)).ok).toBe(false);
  });

  it('names the offending path and segment in the error', () => {
    const r = sanitizePath('a/../b');
    expect(r).toEqual({ ok: false, error: 'invalid path "a/../b": "." and ".." segments are not allowed' });
  });

  it('explains absolute paths', () => {
    expect(sanitizePath('/etc/passwd')).toEqual({ ok: false, error: 'invalid path "/etc/passwd": absolute paths are not allowed' });
  });
});
