// Guide clusters. Names come from the guide data, so a new group needs no code
// change: its slug and display name are derived here.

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
