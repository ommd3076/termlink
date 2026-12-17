/** A span of time left, in the largest sensible unit: "6 days", "23 h" or "5 min". */
function timeLeft(left: number): string {
  if (left >= 2 * 86400) return `${Math.floor(left / 86400)} days`;
  if (left >= 3600) return `${Math.floor(left / 3600)} h`;
  return `${Math.max(1, Math.ceil(left / 60))} min`;
}

/** Expiry wording for a public drop. Null means the owner keeps it. */
export function describeExpiry(expiresAt: number | null, nowSec: number = Math.floor(Date.now() / 1000)): string {
  if (expiresAt === null) return 'Kept by owner';
  const left = expiresAt - nowSec;
  if (left <= 0) return 'Expired';
  return `Deletes in ${timeLeft(left)}`;
}

/** Expiry wording for the admin list: "Kept forever", "Expires in 18 h" or "Expired". */
export function describeAdminExpiry(
  expiresAt: number | null | undefined,
  keepForever: boolean | undefined,
  nowSec: number = Math.floor(Date.now() / 1000),
): string {
  if (keepForever || expiresAt === null) return 'Kept forever';
  if (expiresAt === undefined) return '';
  const left = expiresAt - nowSec;
  if (left <= 0) return 'Expired';
  return `Expires in ${timeLeft(left)}`;
}
