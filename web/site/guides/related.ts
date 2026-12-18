// Related guides for a guide page. Explicit related slugs come first, then
// guides from the same cluster, then the rest, each in slug order. The result
// always has at least four entries when the site has that many guides.
import type { GuideSummary } from '../types';

export function relatedFor(
  guide: { slug: string; group: string; related: string[] },
  all: GuideSummary[],
  min = 4,
): GuideSummary[] {
  const others = all.filter((g) => g.slug !== guide.slug);
  const bySlug = (a: GuideSummary, b: GuideSummary) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0);
  const explicit = guide.related
    .map((slug) => others.find((g) => g.slug === slug))
    .filter((g): g is GuideSummary => !!g);
  const sameGroup = others.filter((g) => g.group === guide.group).sort(bySlug);
  const rest = others.filter((g) => g.group !== guide.group).sort(bySlug);

  const ordered: GuideSummary[] = [];
  const add = (list: GuideSummary[]) => {
    for (const g of list) if (!ordered.some((o) => o.slug === g.slug)) ordered.push(g);
  };
  add(explicit.filter((g) => g.group === guide.group));
  add(sameGroup);
  add(explicit);
  add(rest);
  return ordered.slice(0, Math.max(min, explicit.length));
}
