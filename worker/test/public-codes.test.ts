import { describe, it, expect } from 'vitest';
import { generatePublicCode, generateUniquePublicCode, CODE_RE } from '../src/codes';
import { fakeD1 } from './fake-d1';

/** Yields the given raw 32-bit draws, then repeats the last one. */
function draws(...values: number[]): () => number {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)] ?? 0;
}

describe('generatePublicCode', () => {
  it('returns seven digits with no leading zero', () => {
    for (const d of [0, 1, 123, 4_292_999_999, 987_654_321]) {
      const code = generatePublicCode(draws(d));
      expect(code).toMatch(/^[1-9][0-9]{6}$/);
      expect(CODE_RE.test(code)).toBe(true);
    }
  });

  it('maps the smallest and largest draws into the 7-digit range', () => {
    expect(generatePublicCode(draws(0))).toBe('1000000');
    const top = generatePublicCode(draws(4_292_999_999));
    expect(top).toBe(String(1_000_000 + (4_292_999_999 % 9_000_000)));
    // Draws at or above the largest multiple of the range are rejected, then the next draw is used.
    expect(generatePublicCode(draws(0xffff_ffff, 5))).toBe('1000005');
  });
});

describe('generateUniquePublicCode', () => {
  it('returns a code that no drop uses', async () => {
    const { env: { DB: binding } } = fakeD1({ existing: ['1000000'] });
    const code = await generateUniquePublicCode(binding, draws(0, 1_000_000 * 3));
    expect(code).not.toBe('1000000');
    expect(code).toMatch(/^[1-9][0-9]{6}$/);
  });

  it('gives up after ten collisions in a row', async () => {
    const { env: { DB: binding } } = fakeD1({ existing: ['1000000'] });
    await expect(generateUniquePublicCode(binding, draws(0))).rejects.toThrow('unused public drop code');
  });
});
