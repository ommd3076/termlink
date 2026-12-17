/** Expiry wording for a public drop. Null means the owner keeps it. */
export function describeExpiry(expiresAt: number | null, nowSec: number = Math.floor(Date.now() / 1000)): string {
  if (expiresAt === null) return 'Kept by owner';
  const left = expiresAt - nowSec;
  if (left <= 0) return 'Expired';
  if (left >= 2 * 86400) return `Deletes in ${Math.floor(left / 86400)} days`;
  if (left >= 3600) return `Deletes in ${Math.floor(left / 3600)} h`;
  return `Deletes in ${Math.max(1, Math.ceil(left / 60))} min`;
}
