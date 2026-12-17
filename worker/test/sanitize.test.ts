import { describe, it, expect } from 'vitest';
import { isValidSlug, sanitizeFilename } from '../src/sanitize';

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
