const pad = (n: number) => String(n).padStart(2, '0');

/** Human byte size using 1024 steps: B, KB, MB (one decimal above B). */
export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '0 B';
  if (n < 1024) return `${Math.round(n)} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** Relative time from a unix timestamp in seconds. */
export function formatRelative(tsSeconds: number, now: number = Math.floor(Date.now() / 1000)): string {
  const diff = Math.max(0, now - tsSeconds);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)}d ago`;
  return formatDate(tsSeconds);
}

/** YYYY-MM-DD in UTC. */
function formatDate(tsSeconds: number): string {
  const d = new Date(tsSeconds * 1000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** YYYY-MM-DD HH:MM UTC. */
export function formatDateTime(tsSeconds: number): string {
  const d = new Date(tsSeconds * 1000);
  return `${formatDate(tsSeconds)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}
