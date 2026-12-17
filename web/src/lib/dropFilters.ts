import type { DropSummary } from './types';

export type DropFilter = 'all' | 'files' | 'markdown';
export type DropSort = 'updated' | 'pulls' | 'size' | 'slug';

export interface DropView {
  query: string;
  filter: DropFilter;
  sort: DropSort;
}

export const DEFAULT_DROP_VIEW: DropView = { query: '', filter: 'all', sort: 'updated' };

/** Splits the free-text tags field on commas, dropping blanks. */
export function tagList(tags: string): string[] {
  return tags
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

/** Case-insensitive match against slug, title and tags. An empty query matches everything. */
export function matchesQuery(drop: DropSummary, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (q === '') return true;
  const haystack = [drop.slug, drop.title, ...tagList(drop.tags)].join('\n').toLowerCase();
  return haystack.includes(q);
}

export function matchesFilter(drop: DropSummary, filter: DropFilter): boolean {
  switch (filter) {
    case 'files':
      return drop.file_count > 0;
    case 'markdown':
      return drop.has_custom_markdown;
    default:
      return true;
  }
}

const COMPARATORS: Record<DropSort, (a: DropSummary, b: DropSummary) => number> = {
  updated: (a, b) => b.updated_at - a.updated_at,
  pulls: (a, b) => b.pull_count - a.pull_count,
  size: (a, b) => b.total_bytes - a.total_bytes,
  slug: (a, b) => a.slug.localeCompare(b.slug),
};

/** Filters then sorts a drops list. Returns a new array; the input is not mutated. */
export function applyDropView(drops: DropSummary[], view: DropView): DropSummary[] {
  const compare = COMPARATORS[view.sort];
  return drops
    .filter((d) => matchesFilter(d, view.filter) && matchesQuery(d, view.query))
    .sort((a, b) => compare(a, b) || a.slug.localeCompare(b.slug));
}
