import { describe, it, expect } from 'vitest';
import {
  CODE_RE,
  MAX_CODE_DIGITS,
  MIN_CODE_DIGITS,
  generateCode,
  generateUniqueCode,
  type RandomUint32,
} from '../src/codes';
import { isValidSlug } from '../src/sanitize';

/** Scripted 32-bit source: hands out the given values in order, then throws. */
function scripted(values: number[]): RandomUint32 {
  const queue = [...values];
  return () => {
    if (queue.length === 0) throw new Error('scripted random source exhausted');
    return queue.shift() as number;
  };
}

/** D1 double whose only query is the slug existence check; `taken` decides the answer. */
function fakeDb(taken: (slug: string) => boolean): { db: D1Database; checks: string[] } {
  const checks: string[] = [];
  const db = {
    prepare(sql: string) {
      return {
        bind(slug: string) {
          return {
            async first() {
              if (!sql.startsWith('SELECT 1 FROM drops')) throw new Error(`unexpected SQL: ${sql}`);
              checks.push(slug);
              return taken(slug) ? { 1: 1 } : null;
            },
          };
        },
      };
    },
  } as unknown as D1Database;
  return { db, checks };
}

describe('generateCode', () => {
  it('defaults to three digits', () => {
    for (let i = 0; i < 300; i++) expect(generateCode()).toMatch(/^[1-9][0-9]{2}$/);
  });

  it('produces digits only, never a leading zero, at every allowed length', () => {
    for (let digits = MIN_CODE_DIGITS; digits <= MAX_CODE_DIGITS; digits++) {
      for (let i = 0; i < 200; i++) {
        const code = generateCode(digits);
        expect(code).toHaveLength(digits);
        expect(code).toMatch(/^[1-9][0-9]*$/);
        expect(CODE_RE.test(code)).toBe(true);
      }
    }
  });

  it('maps the bounds of each length onto the first and last code of that length', () => {
    expect(generateCode(3, scripted([0]))).toBe('100');
    expect(generateCode(3, scripted([899]))).toBe('999');
    expect(generateCode(8, scripted([0]))).toBe('10000000');
    expect(generateCode(8, scripted([9 * 10 ** 7 - 1]))).toBe('99999999');
  });

  it('rejects draws at or above the largest multiple of the range', () => {
    // For three digits the range is 900; 2^32 - 1 falls in the rejected tail.
    expect(generateCode(3, scripted([0xffffffff, 0]))).toBe('100');
    expect(generateCode(3, scripted([0xffffffff, 901]))).toBe('101');
  });

  it('throws a RangeError outside 3 to 8 digits', () => {
    for (const digits of [0, 1, 2, 9, 12, 3.5, Number.NaN]) {
      expect(() => generateCode(digits)).toThrow(RangeError);
    }
  });

  it('gives a valid slug for every code it returns', () => {
    for (let i = 0; i < 1000; i++) expect(isValidSlug(generateCode())).toBe(true);
  });

  it('is uniform enough that every leading and trailing digit appears in a 10k sample', () => {
    const lead = new Map<string, number>();
    const last = new Map<string, number>();
    for (let i = 0; i < 10_000; i++) {
      const code = generateCode(4);
      lead.set(code[0] as string, (lead.get(code[0] as string) ?? 0) + 1);
      last.set(code[3] as string, (last.get(code[3] as string) ?? 0) + 1);
    }
    for (let d = 1; d <= 9; d++) {
      // Expected 1111 per leading digit; allow a wide band.
      expect(lead.get(String(d)) ?? 0).toBeGreaterThan(800);
      expect(lead.get(String(d)) ?? 0).toBeLessThan(1450);
    }
    for (let d = 0; d <= 9; d++) expect(last.get(String(d)) ?? 0).toBeGreaterThan(0);
    expect(lead.has('0')).toBe(false);
  });
});

describe('generateUniqueCode', () => {
  it('returns a three-digit code when nothing collides', async () => {
    const { db, checks } = fakeDb(() => false);
    const code = await generateUniqueCode(db);
    expect(code).toMatch(/^[1-9][0-9]{2}$/);
    expect(checks).toEqual([code]);
    expect(isValidSlug(code)).toBe(true);
  });

  it('escalates to four digits after six taken three-digit codes', async () => {
    const { db, checks } = fakeDb((slug) => slug.length === 3);
    const code = await generateUniqueCode(db);
    expect(code).toHaveLength(4);
    expect(checks.filter((c) => c.length === 3)).toHaveLength(6);
    expect(checks.filter((c) => c.length === 4)).toHaveLength(1);
    expect(isValidSlug(code)).toBe(true);
  });

  it('keeps escalating one digit at a time, up to eight', async () => {
    const { db, checks } = fakeDb((slug) => slug.length < 8);
    const code = await generateUniqueCode(db);
    expect(code).toHaveLength(8);
    for (let digits = 3; digits <= 7; digits++) {
      expect(checks.filter((c) => c.length === digits)).toHaveLength(6);
    }
  });

  it('throws only after every length fails, which is 36 checks', async () => {
    const { db, checks } = fakeDb(() => true);
    await expect(generateUniqueCode(db)).rejects.toThrow('could not find an unused drop code');
    expect(checks).toHaveLength(36);
  });
});
