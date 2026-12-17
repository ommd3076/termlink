import { describe, expect, it } from 'vitest';
import { countWord, lastPullLabel } from './activity';
import type { PullLog } from './types';

const now = 1_800_000_000;

function pull(id: number, created_at: number): PullLog {
  return { id, drop_slug: 'abc123', mode_served: 'md-only', client_type: 'powershell', created_at };
}

describe('countWord', () => {
  it('uses the singular only for exactly one', () => {
    expect(countWord(1, 'drop', 'drops')).toBe('drop');
    expect(countWord(0, 'drop', 'drops')).toBe('drops');
    expect(countWord(12, 'drop', 'drops')).toBe('drops');
  });
});

describe('lastPullLabel', () => {
  it('says never when there are no pulls', () => {
    expect(lastPullLabel([], now)).toBe('never');
  });

  it('reads the newest pull, which is first in the list', () => {
    expect(lastPullLabel([pull(2, now - 120), pull(1, now - 3600)], now)).toBe('2m ago');
  });
});
