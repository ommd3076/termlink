import { describeAdminExpiry } from './countdown';
import { formatBytes, formatRelative } from './format';
import { tagList } from './dropFilters';
import type { DropSummary } from './types';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * The muted facts line under a drop's code: contents, size, pulls, last change
 * and tags, joined with " · ". A drop with no files is described as a markdown
 * document instead of a file count.
 */
export function dropFacts(drop: DropSummary, now: number = Math.floor(Date.now() / 1000)): string {
  const parts: string[] =
    drop.file_count > 0
      ? [plural(drop.file_count, 'file', 'files'), formatBytes(drop.total_bytes)]
      : ['Markdown document'];
  parts.push(plural(drop.pull_count, 'pull', 'pulls'));
  parts.push(`updated ${formatRelative(drop.updated_at, now)}`);
  if (drop.expires_at !== undefined || drop.keep_forever !== undefined) {
    parts.push(describeAdminExpiry(drop.expires_at, drop.keep_forever, now));
  }
  parts.push(...tagList(drop.tags));
  return parts.join(' · ');
}
