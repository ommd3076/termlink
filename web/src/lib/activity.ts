import { formatRelative } from './format';
import type { ClientType, ModeServed, PullLog } from './types';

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

const MODE_WORD: Record<ModeServed, string> = {
  'md-only': 'Markdown only',
  'dynamic-write': 'Isolated',
};

/** Word for the mode a pull was served in. Matches the switch's own wording. */
export function modeWord(mode: ModeServed): string {
  return MODE_WORD[mode];
}

const CLIENT_WORD: Record<ClientType, string> = {
  powershell: 'PowerShell',
  sh: 'Shell',
  md: 'Markdown',
  api: 'API',
};

/** Human name for the client that made a pull. */
export function clientWord(client: ClientType): string {
  return CLIENT_WORD[client];
}

/** Footer of the activity heading: when the figures were last loaded. */
export function updatedLabel(updatedAt: number | null, now: number): string {
  if (updatedAt === null) return 'Not loaded yet';
  const s = Math.max(0, Math.floor((now - updatedAt) / 1000));
  if (s < 60) return `Updated ${s}s ago`;
  return `Updated ${Math.floor(s / 60)}m ago`;
}
