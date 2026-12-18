// Publication and modification dates for guides. A guide without explicit
// dates is published on the launch day and updated on the build day.
export const LAUNCH_DATE = '2026-12-17';

export interface GuideDates {
  published: string;
  updated: string;
}

export function guideDates(g: { published?: string; updated?: string }, buildDate: string): GuideDates {
  return { published: g.published ?? LAUNCH_DATE, updated: g.updated ?? buildDate };
}

/** Guide summaries with resolved dates, for the footer, feed and llms.txt. */
export function withDates<T extends { slug: string; published?: string; updated?: string }>(
  guides: T[],
  buildDate: string,
): (T & GuideDates)[] {
  return guides.map((g) => ({ ...g, ...guideDates(g, buildDate) }));
}
