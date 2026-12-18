// Guide clusters. Names come from the guide data, so a new group needs no code
// change: its slug, hub page and footer entry are derived from the data.

/** URL segment for a group, for example "AI agents" becomes "ai-agents". */
export function groupSlug(group: string): string {
  return group
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Display name for a group. Kept as-is so the hub title matches the data. */
export function groupName(group: string): string {
  return group;
}

/** Distinct groups in first-seen order. */
export function groupsOf<T extends { group: string }>(guides: T[]): string[] {
  const out: string[] = [];
  for (const g of guides) if (!out.includes(g.group)) out.push(g.group);
  return out;
}

/** The guides shown first in the footer and on the landing page. */
export function featuredGuides<T>(guides: T[], count = 8): T[] {
  return guides.slice(0, count);
}
