import type { UsageLevel } from './types';

/** Share of a cap used, 0 to 100. A zero cap reads as full only when something is used. */
export function meterPercent(used: number, cap: number): number {
  if (!(cap > 0)) return used > 0 ? 100 : 0;
  return Math.min(100, Math.max(0, (used / cap) * 100));
}

/** The 70% warning and the 80% brake, matching the server's budget levels. */
export function levelForPercent(pct: number): UsageLevel {
  if (pct >= 80) return 'brake';
  if (pct >= 70) return 'warn';
  return 'ok';
}

/** Compact count: 950, 12.4k, 3.1M. */
export function formatCount(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '0';
  if (n < 1000) return String(Math.round(n));
  if (n < 1_000_000) return `${trimDecimal(n / 1000)}k`;
  return `${trimDecimal(n / 1_000_000)}M`;
}

function trimDecimal(value: number): string {
  return value.toFixed(1).replace(/\.0$/, '');
}
