import { describe, expect, it } from 'vitest';
import { clampToBounds, niceMax, ticks } from './chartScale';

describe('niceMax', () => {
  it('never drops below the minimum of 4', () => {
    expect(niceMax(0)).toBe(4);
    expect(niceMax(3)).toBe(4);
    expect(niceMax(4)).toBe(4);
  });

  it('rounds up to the next 1, 2, 5 step', () => {
    expect(niceMax(5)).toBe(8);
    expect(niceMax(8)).toBe(8);
    expect(niceMax(9)).toBe(20);
    expect(niceMax(20)).toBe(20);
    expect(niceMax(21)).toBe(40);
    expect(niceMax(101)).toBe(200);
  });

  it('always yields a multiple of four gridlines', () => {
    for (const n of [0, 1, 7, 13, 50, 99, 1234]) {
      expect(niceMax(n) % 4).toBe(0);
    }
  });

  it('falls back to the minimum for non-finite input', () => {
    expect(niceMax(Number.NaN)).toBe(4);
    expect(niceMax(Number.POSITIVE_INFINITY)).toBe(4);
  });
});

describe('ticks', () => {
  it('returns five evenly spaced integers from zero to max', () => {
    expect(ticks(8)).toEqual([0, 2, 4, 6, 8]);
    expect(ticks(20)).toEqual([0, 5, 10, 15, 20]);
  });
});

describe('clampToBounds', () => {
  it('keeps a tooltip inside the plot at both edges', () => {
    expect(clampToBounds(-20, 156, 600)).toBe(0);
    expect(clampToBounds(580, 156, 600)).toBe(444);
  });

  it('leaves an in-bounds tooltip where it is', () => {
    expect(clampToBounds(100, 156, 600)).toBe(100);
  });

  it('pins to zero when the tooltip is larger than the plot', () => {
    expect(clampToBounds(30, 112, 80)).toBe(0);
  });
});
