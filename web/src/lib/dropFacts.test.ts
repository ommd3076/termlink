import { describe, expect, it } from 'vitest';
import { dropFacts } from './dropFacts';
import type { DropSummary } from './types';

const base = (over: Partial<DropSummary>): DropSummary => ({
  slug: '531',
  title: '',
  tags: '',
  updated_at: 1_000,
  file_count: 0,
  total_bytes: 0,
  has_custom_markdown: false,
  pull_count: 0,
  ...over,
});

const NOW = 1_000 + 60;

describe('dropFacts', () => {
  it('lists file count, size, pulls and recency', () => {
    const d = base({ file_count: 3, total_bytes: 1792, pull_count: 4 });
    expect(dropFacts(d, NOW)).toBe('3 files · 1.8 KB · 4 pulls · updated 1m ago');
  });

  it('uses singular nouns for one file and one pull', () => {
    const d = base({ file_count: 1, total_bytes: 100, pull_count: 1 });
    expect(dropFacts(d, NOW)).toBe('1 file · 100 B · 1 pull · updated 1m ago');
  });

  it('describes a markdown-only drop as a markdown document', () => {
    const d = base({ file_count: 0, has_custom_markdown: true, pull_count: 0 });
    expect(dropFacts(d, NOW)).toBe('Markdown document · 0 pulls · updated 1m ago');
  });

  it('appends tags as plain text joined with the same separator', () => {
    const d = base({ file_count: 2, total_bytes: 2048, tags: 'deploy, ops ,', pull_count: 2 });
    expect(dropFacts(d, NOW)).toBe('2 files · 2.0 KB · 2 pulls · updated 1m ago · deploy · ops');
  });
});
