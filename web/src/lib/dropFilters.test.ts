import { describe, expect, it } from 'vitest';
import type { DropSummary } from './types';
import { DEFAULT_DROP_VIEW, applyDropView, matchesQuery, tagList } from './dropFilters';

const base = (over: Partial<DropSummary>): DropSummary => ({
  slug: 'alpha',
  title: 'Alpha notes',
  tags: '',
  updated_at: 1_000,
  file_count: 0,
  total_bytes: 0,
  has_custom_markdown: false,
  pull_count: 0,
  ...over,
});

const drops: DropSummary[] = [
  base({ slug: 'bravo', title: 'Bravo', tags: 'Deploy, ops', updated_at: 500, file_count: 2, total_bytes: 4096, pull_count: 3 }),
  base({ slug: 'alpha', title: 'Alpha notes', updated_at: 900, has_custom_markdown: true, pull_count: 10 }),
  base({ slug: 'charlie', title: 'Charlie', tags: '', updated_at: 700, file_count: 1, total_bytes: 90_000, pull_count: 1 }),
];

describe('tagList', () => {
  it('splits on commas and drops blanks', () => {
    expect(tagList(' a, b ,,c ')).toEqual(['a', 'b', 'c']);
    expect(tagList('')).toEqual([]);
  });
});

describe('matchesQuery', () => {
  it('matches slug, title and tags case-insensitively', () => {
    expect(matchesQuery(drops[0]!, 'BRAV')).toBe(true);
    expect(matchesQuery(drops[0]!, 'notes')).toBe(false);
    expect(matchesQuery(drops[1]!, 'NOTES')).toBe(true);
    expect(matchesQuery(drops[0]!, 'ops')).toBe(true);
    expect(matchesQuery(drops[0]!, 'deploy')).toBe(true);
  });

  it('treats a blank query as match-all', () => {
    expect(matchesQuery(drops[2]!, '   ')).toBe(true);
  });
});

describe('applyDropView', () => {
  it('defaults to most recently updated first', () => {
    expect(applyDropView(drops, DEFAULT_DROP_VIEW).map((d) => d.slug)).toEqual(['alpha', 'charlie', 'bravo']);
  });

  it('filters to drops with files or custom markdown', () => {
    const files = applyDropView(drops, { ...DEFAULT_DROP_VIEW, filter: 'files' });
    expect(files.map((d) => d.slug)).toEqual(['charlie', 'bravo']);
    const md = applyDropView(drops, { ...DEFAULT_DROP_VIEW, filter: 'markdown' });
    expect(md.map((d) => d.slug)).toEqual(['alpha']);
  });

  it('sorts by pulls, size and slug', () => {
    expect(applyDropView(drops, { ...DEFAULT_DROP_VIEW, sort: 'pulls' }).map((d) => d.slug)).toEqual([
      'alpha',
      'bravo',
      'charlie',
    ]);
    expect(applyDropView(drops, { ...DEFAULT_DROP_VIEW, sort: 'size' }).map((d) => d.slug)).toEqual([
      'charlie',
      'bravo',
      'alpha',
    ]);
    expect(applyDropView(drops, { ...DEFAULT_DROP_VIEW, sort: 'slug' }).map((d) => d.slug)).toEqual([
      'alpha',
      'bravo',
      'charlie',
    ]);
  });

  it('combines query, filter and sort without mutating the input', () => {
    const before = drops.map((d) => d.slug);
    const out = applyDropView(drops, { query: 'a', filter: 'files', sort: 'slug' });
    expect(out.map((d) => d.slug)).toEqual(['bravo', 'charlie']);
    expect(drops.map((d) => d.slug)).toEqual(before);
  });
});
