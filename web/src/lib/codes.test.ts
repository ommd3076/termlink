import { describe, expect, it } from 'vitest';
import { CODE_RE, describeCodeError } from './codes';

describe('CODE_RE', () => {
  it('accepts 3 to 8 digits without a leading zero', () => {
    expect(CODE_RE.test('482')).toBe(true);
    expect(CODE_RE.test('12345678')).toBe(true);
  });

  it('rejects short, long and zero-led values', () => {
    expect(CODE_RE.test('12')).toBe(false);
    expect(CODE_RE.test('123456789')).toBe(false);
    expect(CODE_RE.test('0482')).toBe(false);
  });
});

describe('describeCodeError', () => {
  it('treats an empty value as valid so the server can issue a code', () => {
    expect(describeCodeError('')).toBeNull();
    expect(describeCodeError('   ')).toBeNull();
  });

  it('accepts numeric codes of 3 to 8 digits', () => {
    expect(describeCodeError('482')).toBeNull();
    expect(describeCodeError('90210333')).toBeNull();
  });

  it('rejects numeric values with a leading zero, too short or too long', () => {
    expect(describeCodeError('0482')).not.toBeNull();
    expect(describeCodeError('42')).not.toBeNull();
    expect(describeCodeError('123456789')).not.toBeNull();
  });

  it('validates non-numeric values as custom names', () => {
    expect(describeCodeError('pricing-notes')).toBeNull();
    expect(describeCodeError('Pricing Notes')).not.toBeNull();
    expect(describeCodeError('api')).not.toBeNull();
    expect(describeCodeError('a_b')).not.toBeNull();
  });
});
