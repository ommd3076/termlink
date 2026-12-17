import { isValidSlug } from '../../../worker/src/sanitize';

/** A numeric drop code: 3 to 8 digits, no leading zero. Mirrors worker/src/codes.ts. */
export const CODE_RE = /^[1-9][0-9]{2,7}$/;

const NUMERIC_RE = /^[0-9]+$/;

const CODE_HINT = 'Codes are 3–8 digits, with no leading zero.';
const NAME_HINT = 'Use lowercase letters, digits and hyphens, and avoid reserved names.';

/**
 * Checks a code or custom name typed for a drop. Returns null when the value is
 * usable. An empty value is also valid: the server then issues a code on save.
 * Digits-only values follow the numeric code rules; anything else must be a
 * valid custom slug.
 */
export function describeCodeError(value: string): string | null {
  const v = value.trim();
  if (v === '') return null;
  if (NUMERIC_RE.test(v)) return CODE_RE.test(v) ? null : CODE_HINT;
  return isValidSlug(v) ? null : NAME_HINT;
}
