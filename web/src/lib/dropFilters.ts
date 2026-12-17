import type { DropSummary } from './types';

export type DropFilter = 'all' | 'files' | 'markdown';
export type DropSort = 'updated' | 'pulls' | 'size' | 'slug';
export type OwnerFilter = 'all' | 'admin' | 'guest' | 'user';

export interface DropView {
  query: string;
  filter: DropFilter;
  sort: DropSort;
  /** Optional so views built before owners were listed keep working. */
  owner?: OwnerFilter;
}

export const DEFAULT_DROP_VIEW: DropView = { query: '', filter: 'all', sort: 'updated', owner: 'all' };

/** Owner filter. Drops with no owner data match only "All". */
export function matchesOwner(drop: DropSummary, owner: OwnerFilter = 'all'): boolean {
  if (owner === 'all') return true;
  const kind = owner === 'guest' ? 'guest' : owner === 'user' ? 'user' : 'admin';
  return drop.owner_kind === kind;
}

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
  slug: (a, b) => a.slug.localeCompare(b.slug, undefined, { numeric: true }),
};

/**
 * Relevance of a drop to the query, for ordering only. Codes win: an exact
 * code is 0, a code that starts with the query is 1, and any other match
 * (title or tag) is 2. A blank query ranks everything 0.
 */
export function searchRank(drop: DropSummary, query: string): number {
  const q = query.trim().toLowerCase();
  if (q === '') return 0;
  const code = drop.slug.toLowerCase();
  if (code === q) return 0;
  if (code.startsWith(q)) return 1;
  return 2;
}

/**
 * Filters, ranks by code relevance, then sorts a drops list. The chosen sort
 * orders drops of equal relevance. Returns a new array; the input is not mutated.
 */
export function applyDropView(drops: DropSummary[], view: DropView): DropSummary[] {
  const compare = COMPARATORS[view.sort];
  return drops
    .filter((d) => matchesFilter(d, view.filter) && matchesQuery(d, view.query) && matchesOwner(d, view.owner))
    .sort(
      (a, b) =>
        searchRank(a, view.query) - searchRank(b, view.query) ||
        compare(a, b) ||
        a.slug.localeCompare(b.slug, undefined, { numeric: true }),
    );
}
