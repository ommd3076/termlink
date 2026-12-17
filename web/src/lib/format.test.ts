import { describe, expect, it } from 'vitest';
import { formatBytes, formatDateTime, formatRelative } from './format';

describe('formatBytes', () => {
  it('formats bytes, kilobytes and megabytes', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(1024 * 1024)).toBe('1.0 MB');
    expect(formatBytes(5 * 1024 * 1024 + 512 * 1024)).toBe('5.5 MB');
  });
});

describe('formatRelative', () => {
  const now = 1_800_000_000;

  it('uses coarse buckets for recent times', () => {
    expect(formatRelative(now, now)).toBe('just now');
    expect(formatRelative(now - 30, now)).toBe('just now');
    expect(formatRelative(now - 5 * 60, now)).toBe('5m ago');
    expect(formatRelative(now - 3 * 3600, now)).toBe('3h ago');
    expect(formatRelative(now - 2 * 86400, now)).toBe('2d ago');
  });

  it('falls back to a UTC date for older times', () => {
    expect(formatRelative(Date.UTC(2026, 0, 15) / 1000, now)).toBe('2026-01-15');
  });

  it('formatDateTime renders UTC minutes', () => {
    expect(formatDateTime(Date.UTC(2026, 2, 4, 9, 7) / 1000)).toBe('2026-03-04 09:07 UTC');
  });
});
