import { formatRelative } from './format';
import type { PullLog } from './types';

/** Picks the singular or plural word for a count: 1 "drop", 2 "drops". */
export function countWord(n: number, singular: string, plural: string): string {
  return n === 1 ? singular : plural;
}

/** Relative age of the newest pull, or "never" when no pull has happened. */
export function lastPullLabel(recent: PullLog[], nowSeconds?: number): string {
  const newest = recent[0];
  if (!newest) return 'never';
  return formatRelative(newest.created_at, nowSeconds);
}
