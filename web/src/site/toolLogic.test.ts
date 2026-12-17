import { describe, expect, it } from 'vitest';
import {
  addRecent,
  checkPath,
  collectEntries,
  describeError,
  duplicateKey,
  type EntryLike,
  formatBytes,
  formatCaps,
  formatCountdown,
  isBinary,
  loadRecent,
  readText,
  saveRecent,
  RECENT_KEY,
} from '../../site/toolLogic';

function fileEntry(name: string, body: string): EntryLike {
  return {
    isFile: true,
    isDirectory: false,
    name,
    file: (ok) => ok(new File([body], name)),
  };
}

function dirEntry(name: string, children: EntryLike[]): EntryLike {
  let served = false;
  return {
    isFile: false,
    isDirectory: true,
    name,
    createReader: () => ({
      readEntries: (ok) => {
        // First call returns the children in one batch; the next call returns [] (done).
        if (served) ok([]);
        else {
          served = true;
          ok(children);
        }
      },
    }),
  };
}

describe('checkPath', () => {
  it.each(['a.js', 'models/User.js', 'a/b/c/d/e.txt', 'My-File_v1+(copy).md'])('accepts %s', (p) => {
    expect(checkPath(p)).toBeNull();
  });

  it.each([
    ['', 'empty'],
    ['/abs.js', 'relative'],
    ['a\\b.js', 'slash'],
    ['c:x.js', 'colon'],
    ['a/../b.js', 'relative'],
    ['./a.js', 'relative'],
    ['a//b.js', 'empty'],
    ['a/b/c/d/e/f.js', 'deep'],
    ['CON.txt', 'reserved'],
    ['bad name.js', 'not allowed'],
    ['..', 'dot segment'],
  ])('rejects %s (%s)', (p) => {
    expect(checkPath(p)).not.toBeNull();
  });

  it('rejects paths over 200 characters', () => {
    expect(checkPath('a'.repeat(201))).toMatch(/200/);
  });

  it('keys duplicates case-insensitively on the full path', () => {
    expect(duplicateKey('Models/User.js')).toBe('models/user.js');
    expect(duplicateKey('models/user.js')).toBe(duplicateKey('MODELS/USER.JS'));
  });
});

describe('isBinary', () => {
  it('accepts UTF-8 text including multi-byte characters', () => {
    expect(isBinary(new TextEncoder().encode('const é = "ok";\n'))).toBe(false);
  });

  it('rejects NUL bytes', () => {
    expect(isBinary(new Uint8Array([104, 105, 0, 33]))).toBe(true);
  });

  it('rejects invalid UTF-8 sequences', () => {
    expect(isBinary(new Uint8Array([0xc3, 0x28]))).toBe(true);
  });
});

describe('readText', () => {
  it('returns text for a small UTF-8 file', async () => {
    const r = await readText(new File(['hello'], 'a.txt'));
    expect(r).toEqual({ ok: true, text: 'hello', size: 5 });
  });

  it('rejects binary content', async () => {
    const r = await readText(new File([new Uint8Array([1, 0, 2])], 'x.bin'));
    expect(r).toEqual({ ok: false, reason: 'binary' });
  });
});

describe('collectEntries (drop walker)', () => {
  it('keeps relative paths for nested folders', async () => {
    const tree = [
      dirEntry('app', [
        fileEntry('index.js', '1'),
        dirEntry('models', [fileEntry('User.js', '2')]),
      ]),
      fileEntry('README.md', '3'),
    ];
    const out = await collectEntries(tree);
    expect(out.map((f) => f.path)).toEqual(['app/index.js', 'app/models/User.js', 'README.md']);
    expect(out[1]?.file.name).toBe('User.js');
  });

  it('returns nothing for an empty folder', async () => {
    expect(await collectEntries([dirEntry('empty', [])])).toEqual([]);
  });
});

describe('formatting', () => {
  it('formats bytes in KB and MB', () => {
    expect(formatBytes(512 * 1024)).toBe('512 KB');
    expect(formatBytes(2 * 1024 * 1024)).toBe('2.0 MB');
    expect(formatBytes(800)).toBe('800 B');
  });

  it('formats the guest caps line', () => {
    expect(formatCaps({ max_bytes: 512 * 1024, max_files: 20, ttl_hours: 24 })).toBe(
      'Up to 512 KB · 20 files · deleted after 24 h',
    );
  });

  it('formats countdowns', () => {
    expect(formatCountdown(0)).toBe('expired');
    expect(formatCountdown(5 * 60_000)).toBe('5 min left');
    expect(formatCountdown(3 * 3600_000 + 5 * 60_000)).toBe('3 h 5 min left');
  });

  it('maps API statuses to plain messages', () => {
    expect(describeError(429, null)).toMatch(/Too many drops/);
    expect(describeError(503, { message: 'Capacity message' })).toBe('Capacity message');
    expect(describeError(503, null)).toMatch(/free capacity/);
    expect(describeError(413, null)).toMatch(/larger than the limit/);
    expect(describeError(403, null)).toMatch(/security check/);
  });
});

describe('recent drops storage', () => {
  function memory(initial?: string) {
    const store = new Map<string, string>();
    if (initial !== undefined) store.set(RECENT_KEY, initial);
    return {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    };
  }

  it('drops expired entries and bad JSON safely', () => {
    const now = 1_000_000_000_000;
    const live = { code: '1234567', url: 'https://x/1234567', title: 'a', expires_at: now / 1000 + 60 };
    const dead = { code: '7654321', url: 'https://x/7654321', title: 'b', expires_at: now / 1000 - 60 };
    expect(loadRecent(memory(JSON.stringify([live, dead])), now)).toEqual([live]);
    expect(loadRecent(memory('not json'), now)).toEqual([]);
  });

  it('round-trips and keeps the newest first without duplicates', () => {
    const m = memory();
    const a = { code: 'aaa', url: 'u', title: 't', expires_at: 2e9 };
    const b = { code: 'bbb', url: 'u', title: 't', expires_at: 2e9 };
    const list = addRecent(addRecent([a], b), { ...a, title: 'again' });
    expect(list.map((d) => d.code)).toEqual(['aaa', 'bbb']);
    saveRecent(m, list);
    expect(JSON.parse(m.getItem(RECENT_KEY) ?? '[]')).toHaveLength(2);
  });
});
