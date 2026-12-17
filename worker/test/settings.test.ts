import { describe, it, expect } from 'vitest';
import { DEFAULT_SETTINGS, modeFor, parseFlag } from '../src/settings';

describe('parseFlag', () => {
  it.each([
    ['0', '0'],
    ['1', '1'],
    [0, '0'],
    [1, '1'],
    [false, '0'],
    [true, '1'],
  ])('parses %j as %s', (input, expected) => {
    expect(parseFlag(input)).toBe(expected);
  });

  it.each(['true', 'false', '', 2, -1, null, undefined, {}, '01'])('rejects %j', (input) => {
    expect(parseFlag(input)).toBeNull();
  });
});

describe('modeFor', () => {
  it('serves md-only unless dynamic write is explicitly on', () => {
    expect(modeFor(DEFAULT_SETTINGS)).toBe('md-only');
    expect(modeFor({ dynamic_write_enabled: '1', public_pulls_enabled: '1' })).toBe('dynamic-write');
    expect(modeFor({ dynamic_write_enabled: '0', public_pulls_enabled: '0' })).toBe('md-only');
  });
});

describe('DEFAULT_SETTINGS', () => {
  it('keeps dynamic write off and public pulls on', () => {
    expect(DEFAULT_SETTINGS).toEqual({ dynamic_write_enabled: '0', public_pulls_enabled: '1' });
  });
});
