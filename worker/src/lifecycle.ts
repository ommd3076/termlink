// Pure lifecycle rules: how long each owner tier keeps a drop, and whether a drop
// is visible to readers. No storage access here, so the rules are easy to test.

import type { DropRow, OwnerKind } from './types';

export const DAY_SECONDS = 86400;

/** Lifetime from the last update, per owner tier. */
export const TIER_TTL_SECONDS: Record<OwnerKind, number> = {
  guest: DAY_SECONDS,
  user: 7 * DAY_SECONDS,
  admin: 20 * DAY_SECONDS,
};

/**
 * expires_at for a drop written at `now`. Only admin drops can be kept forever,
 * and a kept drop has no expiry (NULL).
 */
export function expiryFor(owner: OwnerKind, now: number, keepForever: boolean): number | null {
  if (owner === 'admin' && keepForever) return null;
  return now + TIER_TTL_SECONDS[owner];
}

/** Readers see a drop only when it is not hidden and has not expired. */
export function isLive(row: Pick<DropRow, 'expires_at' | 'hidden'>, now: number): boolean {
  return row.hidden === 0 && (row.expires_at === null || row.expires_at > now);
}
