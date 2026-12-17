import { describe, it, expect } from 'vitest';
import {
  b64ToBytes,
  b64ToUtf8,
  bytesToB64,
  decodedLength,
  isValidB64,
  isTextBytes,
  looksBinary,
  utf8ToB64,
} from '../src/base64';

const TRICKY_TEXT = [
  'rocket 🚀 emoji',
  '日本語のテキスト 中文',
  'line one\r\nline two\r\n',
  'tab\tseparated\tvalues',
  '$env:PATH and $(rm -rf /)',
  '`backticks` and ```fences```',
  `'single' "double" \`back\``,
  "@' single here-string marker '@",
  '@" double here-string marker "@',
  '',
];

describe('utf8ToB64 / b64ToUtf8', () => {
  it.each(TRICKY_TEXT)('round-trips %j', (text) => {
    expect(b64ToUtf8(utf8ToB64(text))).toBe(text);
  });

  it('encodes known text to the expected base64', () => {
    expect(utf8ToB64('hello')).toBe('aGVsbG8=');
    expect(utf8ToB64('🚀')).toBe('8J+agA==');
  });
});

describe('bytesToB64 / b64ToBytes', () => {
  it('round-trips every byte value 0..255 byte-for-byte', () => {
    const bytes = Uint8Array.from({ length: 256 }, (_, i) => i);
    const decoded = b64ToBytes(bytesToB64(bytes));
    expect(decoded.length).toBe(256);
    expect(Array.from(decoded)).toEqual(Array.from(bytes));
  });

  it('round-trips a 200 KB buffer without stack overflow', () => {
    const size = 200 * 1024;
    const bytes = new Uint8Array(size);
    for (let i = 0; i < size; i++) bytes[i] = (i * 31 + 7) & 0xff;
    const decoded = b64ToBytes(bytesToB64(bytes));
    expect(decoded.length).toBe(size);
    let mismatch = -1;
    for (let i = 0; i < size; i++) {
      if (decoded[i] !== bytes[i]) {
        mismatch = i;
        break;
      }
    }
    expect(mismatch).toBe(-1);
  });

  it('round-trips an empty buffer', () => {
    expect(bytesToB64(new Uint8Array(0))).toBe('');
    expect(b64ToBytes('').length).toBe(0);
  });

  it('throws on invalid base64 input', () => {
    expect(() => b64ToBytes('@@@@')).toThrow();
    expect(() => b64ToBytes('QQ')).toThrow();
    expect(() => b64ToBytes('QQ===')).toThrow();
  });
});

describe('isValidB64', () => {
  it.each(['', 'QQ==', 'QUI=', 'QUJD', 'AAAAAAAA'])('accepts %j', (s) => {
    expect(isValidB64(s)).toBe(true);
  });

  it.each(['Q', 'QQ', 'QQ===', '=QQ=', 'QU$=', 'QUI ', 'QU\nI=', 'QUI=QQ=='])('rejects %j', (s) => {
    expect(isValidB64(s)).toBe(false);
  });
});

describe('decodedLength', () => {
  it.each([
    ['', 0],
    ['QQ==', 1],
    ['QUI=', 2],
    ['QUJD', 3],
    ['QUJDRA==', 4],
    ['AAAAAAAA', 6],
  ])('decodes length of %j as %i bytes', (b64, expected) => {
    expect(decodedLength(b64)).toBe(expected);
  });

  it('matches the real decoded size', () => {
    for (const n of [0, 1, 2, 3, 4, 5, 100, 4097]) {
      const bytes = new Uint8Array(n).fill(0xab);
      expect(decodedLength(bytesToB64(bytes))).toBe(n);
    }
  });
});

describe('isTextBytes', () => {
  it('rejects a NUL byte anywhere in the content', () => {
    expect(isTextBytes(new Uint8Array([72, 105, 0]))).toBe(false);
    const late = new Uint8Array(20000).fill(65);
    late[19999] = 0;
    expect(isTextBytes(late)).toBe(false);
  });

  it('rejects invalid UTF-8', () => {
    expect(isTextBytes(new Uint8Array([0xff, 0xfe]))).toBe(false);
  });

  it('accepts normal UTF-8 text, emoji, and empty content', () => {
    expect(isTextBytes(new TextEncoder().encode('hello 🚀 日本語'))).toBe(true);
    expect(isTextBytes(new Uint8Array(0))).toBe(true);
  });

  it('accepts a UTF-8 byte-order mark', () => {
    expect(isTextBytes(new Uint8Array([0xef, 0xbb, 0xbf, 0x61, 0x0a]))).toBe(true);
  });

  it('rejects a PNG header and a UTF-16 file', () => {
    expect(isTextBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]))).toBe(false);
    expect(isTextBytes(new Uint8Array([0xff, 0xfe, 0x61, 0x00, 0x62, 0x00]))).toBe(false);
  });
});

describe('looksBinary', () => {
  it('treats a NUL byte as binary', () => {
    expect(looksBinary(new Uint8Array([72, 105, 0]))).toBe(true);
  });

  it('treats invalid UTF-8 as binary', () => {
    expect(looksBinary(new Uint8Array([0xff, 0xfe]))).toBe(true);
  });

  it('treats normal UTF-8 text as text', () => {
    expect(looksBinary(new TextEncoder().encode('hello 🚀 日本語'))).toBe(false);
    expect(looksBinary(new Uint8Array(0))).toBe(false);
  });
});
