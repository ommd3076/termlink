import { describe, it, expect } from 'vitest';
import { buildSeries } from '../src/db';

// 2026-12-18T12:00:00Z
const NOW = Date.UTC(2026, 11, 18, 12) / 1000;

describe('buildSeries', () => {
  it('returns 14 points, oldest first, ending with today (UTC)', () => {
    const s = buildSeries([], NOW);
    expect(s).toHaveLength(14);
    expect(s[0]?.date).toBe('2026-12-05');
    expect(s[13]?.date).toBe('2026-12-18');
  });

  it('zero-fills days with no pulls', () => {
    const s = buildSeries([], NOW);
    for (const p of s) {
      expect(p.md_only).toBe(0);
      expect(p.dynamic_write).toBe(0);
    }
  });

  it('buckets rows by day and mode', () => {
    const s = buildSeries(
      [
        { day: '2026-12-18', mode_served: 'md-only', n: 3 },
        { day: '2026-12-18', mode_served: 'dynamic-write', n: 2 },
        { day: '2026-12-10', mode_served: 'dynamic-write', n: 7 },
      ],
      NOW,
    );
    const today = s.find((p) => p.date === '2026-12-18');
    const earlier = s.find((p) => p.date === '2026-12-10');
    expect(today).toEqual({ date: '2026-12-18', md_only: 3, dynamic_write: 2 });
    expect(earlier).toEqual({ date: '2026-12-10', md_only: 0, dynamic_write: 7 });
  });

  it('ignores unknown modes and dates outside the window', () => {
    const s = buildSeries(
      [
        { day: '2026-12-18', mode_served: 'bogus', n: 99 },
        { day: '2026-11-01', mode_served: 'md-only', n: 5 },
      ],
      NOW,
    );
    const total = s.reduce((acc, p) => acc + p.md_only + p.dynamic_write, 0);
    expect(total).toBe(0);
  });

  it('honours a custom day count', () => {
    const s = buildSeries([], NOW, 3);
    expect(s.map((p) => p.date)).toEqual(['2026-12-16', '2026-12-17', '2026-12-18']);
  });
});
