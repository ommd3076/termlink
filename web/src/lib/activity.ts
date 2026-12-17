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
