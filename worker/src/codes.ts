// Numeric drop codes. A code is a decimal number with no leading zero, so
// `irm https://<host>/482 | iex` is all a user has to type. Codes start at three
// digits and grow by one digit whenever the shorter lengths run out of free values.

import { slugExists } from './store';

export const MIN_CODE_DIGITS = 3;
export const MAX_CODE_DIGITS = 8;
export const CODE_RE = /^[1-9][0-9]{2,7}$/;

/** Random tries per length before the code gets one digit longer. */
const ATTEMPTS_PER_LENGTH = 6;

/** A uniformly distributed unsigned 32-bit integer. */
export type RandomUint32 = () => number;

const defaultRandom: RandomUint32 = () => {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] ?? 0;
};

const UINT32_RANGE = 0x1_0000_0000;

/**
 * Returns a uniformly random code with exactly `digits` digits and no leading
 * zero. Values are drawn by rejection sampling: a 32-bit draw at or above the
 * largest multiple of the range is discarded, so no residue is favoured.
 */
export function generateCode(digits = MIN_CODE_DIGITS, random: RandomUint32 = defaultRandom): string {
  if (!Number.isInteger(digits) || digits < MIN_CODE_DIGITS || digits > MAX_CODE_DIGITS) {
    throw new RangeError(`code length must be ${MIN_CODE_DIGITS}-${MAX_CODE_DIGITS} digits, got ${digits}`);
  }
  const low = 10 ** (digits - 1);
  const span = 9 * low;
  const limit = Math.floor(UINT32_RANGE / span) * span;
  for (;;) {
    const draw = random();
    if (draw >= limit) continue;
    return String(low + (draw % span));
  }
}

/**
 * Looks for an unused code, trying each length in turn: six random codes at
 * three digits, then six at four, and so on up to eight. Throws only when every
 * attempt collides.
 */
export async function generateUniqueCode(db: D1Database): Promise<string> {
  for (let digits = MIN_CODE_DIGITS; digits <= MAX_CODE_DIGITS; digits++) {
    for (let attempt = 0; attempt < ATTEMPTS_PER_LENGTH; attempt++) {
      const code = generateCode(digits);
      if (!(await slugExists(db, code))) return code;
    }
  }
  throw new Error('could not find an unused drop code');
}

/** Public (guest and user) drop codes are always this many digits. */
export const PUBLIC_CODE_DIGITS = 7;
const PUBLIC_CODE_ATTEMPTS = 10;

/** A random public code: seven digits, no leading zero. Admin codes are unchanged. */
export function generatePublicCode(random: RandomUint32 = defaultRandom): string {
  return generateCode(PUBLIC_CODE_DIGITS, random);
}

/**
 * A public code that no drop uses yet. Each try draws a fresh code, so a collision
 * only costs one more draw; throws after ten collisions in a row.
 */
export async function generateUniquePublicCode(db: D1Database, random: RandomUint32 = defaultRandom): Promise<string> {
  for (let attempt = 0; attempt < PUBLIC_CODE_ATTEMPTS; attempt++) {
    const code = generatePublicCode(random);
    if (!(await slugExists(db, code))) return code;
  }
  throw new Error('could not find an unused public drop code');
}
