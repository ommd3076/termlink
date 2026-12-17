import { describe, it, expect } from 'vitest';
import { normalizeUploadInput, TIER_LIMITS } from '../src/validate';
import { b64ToUtf8 } from '../src/base64';

const file = (path: string, content: string) => ({ path, content });

describe('normalizeUploadInput', () => {
  it('accepts a folder layout and stores UTF-8 text as base64', () => {
    const r = normalizeUploadInput(
      { title: 'Demo', files: [file('models/User.js', 'export const a = 1;\n'), file('README.md', 'hi')] },
      'guest',
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.title).toBe('Demo');
    expect(r.value.files.map((f) => f.filename)).toEqual(['models/User.js', 'README.md']);
    expect(b64ToUtf8(r.value.files[0]?.content_b64 ?? '')).toBe('export const a = 1;\n');
    expect(r.value.files[0]?.size_bytes).toBe(20);
    expect(r.value.tags).toBe('');
    expect(r.value.custom_markdown).toBeNull();
  });

  it('defaults the title to the first file path', () => {
    const r = normalizeUploadInput({ files: [file('app.js', 'x')] }, 'guest');
    expect(r.ok && r.value.title).toBe('app.js');
  });

  it('counts bytes, not characters', () => {
    const r = normalizeUploadInput({ files: [file('a.txt', 'é€')] }, 'guest');
    expect(r.ok && r.value.files[0]?.size_bytes).toBe(5);
  });

  it('rejects NUL bytes as non-text', () => {
    const r = normalizeUploadInput({ files: [file('a.bin', 'ab\u0000cd')] }, 'user');
    expect(r).toMatchObject({ ok: false });
    if (!r.ok) expect(r.error).toContain('not a text file');
  });

  it('rejects lone surrogates', () => {
    const r = normalizeUploadInput({ files: [file('a.txt', 'bad \uD800 text')] }, 'user');
    expect(r.ok).toBe(false);
  });

  it('applies the per-file limit of 1 MB on every tier', () => {
    const big = 'a'.repeat(1_048_577);
    for (const tier of ['guest', 'user', 'admin'] as const) {
      const r = normalizeUploadInput({ files: [file('big.txt', big)] }, tier);
      expect(r.ok).toBe(false);
    }
  });

  it('caps a guest drop at 512 KB total but lets a user drop reach 2 MB', () => {
    const chunk = 'a'.repeat(300 * 1024);
    const two = { files: [file('a.txt', chunk), file('b.txt', chunk)] };
    expect(normalizeUploadInput(two, 'guest')).toMatchObject({ ok: false });
    expect(normalizeUploadInput(two, 'user')).toMatchObject({ ok: true });
    expect(TIER_LIMITS.guest.max_bytes).toBe(512 * 1024);
    expect(TIER_LIMITS.user.max_bytes).toBe(2 * 1024 * 1024);
    expect(TIER_LIMITS.admin.max_bytes).toBe(8 * 1024 * 1024);
  });

  it('caps the file count per tier', () => {
    const files = Array.from({ length: 21 }, (_, i) => file(`f${i}.txt`, 'x'));
    expect(normalizeUploadInput({ files }, 'guest')).toMatchObject({ ok: false });
    expect(normalizeUploadInput({ files: files.slice(0, 20) }, 'guest')).toMatchObject({ ok: true });
    const fifty = Array.from({ length: 50 }, (_, i) => file(`f${i}.txt`, 'x'));
    expect(normalizeUploadInput({ files: fifty }, 'user')).toMatchObject({ ok: true });
    expect(normalizeUploadInput({ files: [...fifty, file('x.txt', 'x')] }, 'user')).toMatchObject({ ok: false });
  });

  it('rejects unsafe paths through sanitizePath', () => {
    for (const path of ['/etc/passwd', '../x.js', 'a\\b.js', 'C:x.js', 'a//b.js', './a.js', 'a/./b.js']) {
      const r = normalizeUploadInput({ files: [file(path, 'x')] }, 'guest');
      expect(r.ok, path).toBe(false);
    }
  });

  it('detects duplicates case-insensitively and file/folder clashes', () => {
    expect(normalizeUploadInput({ files: [file('A.js', 'x'), file('a.JS', 'y')] }, 'guest')).toMatchObject({ ok: false });
    expect(normalizeUploadInput({ files: [file('src', 'x'), file('src/a.js', 'y')] }, 'guest')).toMatchObject({ ok: false });
    expect(normalizeUploadInput({ files: [file('src/a.js', 'x'), file('src/b.js', 'y')] }, 'guest')).toMatchObject({ ok: true });
  });

  it('requires at least one file and a string content', () => {
    expect(normalizeUploadInput({ files: [] }, 'guest')).toMatchObject({ ok: false });
    expect(normalizeUploadInput({ files: [{ path: 'a.js', content: 5 }] }, 'guest')).toMatchObject({ ok: false });
    expect(normalizeUploadInput({ files: [{ content: 'x' }] }, 'guest')).toMatchObject({ ok: false });
  });

  it('rejects a title over 120 characters', () => {
    expect(normalizeUploadInput({ title: 'x'.repeat(121), files: [file('a', 'x')] }, 'guest')).toMatchObject({ ok: false });
  });
});
