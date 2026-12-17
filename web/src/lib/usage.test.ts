import { describe, expect, it } from 'vitest';
import { formatCount, levelForPercent, meterPercent } from './usage';

describe('meterPercent', () => {
  it('is the share of the cap used', () => {
    expect(meterPercent(40, 80)).toBe(50);
    expect(meterPercent(0, 80)).toBe(0);
  });

  it('clamps to the 0 to 100 range', () => {
    expect(meterPercent(120, 100)).toBe(100);
    expect(meterPercent(-5, 100)).toBe(0);
  });

  it('handles a missing cap without dividing by zero', () => {
    expect(meterPercent(0, 0)).toBe(0);
    expect(meterPercent(3, 0)).toBe(100);
  });
});

describe('levelForPercent', () => {
  it('warns at 70 and brakes at 80, matching the server budget', () => {
    expect(levelForPercent(69.9)).toBe('ok');
    expect(levelForPercent(70)).toBe('warn');
    expect(levelForPercent(79.9)).toBe('warn');
    expect(levelForPercent(80)).toBe('brake');
    expect(levelForPercent(100)).toBe('brake');
  });
});

describe('formatCount', () => {
  it('uses compact units', () => {
    expect(formatCount(0)).toBe('0');
    expect(formatCount(950)).toBe('950');
    expect(formatCount(1000)).toBe('1k');
    expect(formatCount(12_400)).toBe('12.4k');
    expect(formatCount(80_000)).toBe('80k');
    expect(formatCount(3_100_000)).toBe('3.1M');
  });

  it('treats invalid input as zero', () => {
    expect(formatCount(-1)).toBe('0');
    expect(formatCount(Number.NaN)).toBe('0');
  });
});
