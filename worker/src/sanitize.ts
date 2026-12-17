export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;

export const RESERVED_SLUGS = new Set([
  'api',
  'assets',
  'admin',
  'static',
  'favicon.ico',
  'favicon.svg',
  'robots.txt',
  'index.html',
  'sh',
  'md',
  'ps',
]);

const FILENAME_RE = /^[A-Za-z0-9._+@()-]{1,128}$/;

const WINDOWS_RESERVED = new Set([
  'CON',
  'PRN',
  'AUX',
  'NUL',
  ...Array.from({ length: 9 }, (_, i) => `COM${i + 1}`),
  ...Array.from({ length: 9 }, (_, i) => `LPT${i + 1}`),
]);

export function isValidSlug(s: string): boolean {
  return SLUG_RE.test(s) && !RESERVED_SLUGS.has(s);
}

export type SanitizeResult = { ok: true; name: string } | { ok: false; error: string };

function fail(raw: string, reason: string): SanitizeResult {
  return { ok: false, error: `invalid filename "${raw}": ${reason}` };
}

export function sanitizeFilename(raw: string): SanitizeResult {
  const name = raw.trim();
  if (name.length === 0) {
    return { ok: false, error: 'invalid filename: name is empty' };
  }
  if (name.includes('/') || name.includes('\\')) {
    return fail(raw, 'path separators are not allowed');
  }
  if (name.includes('..')) {
    return fail(raw, 'parent directory references are not allowed');
  }
  if (name.includes(':')) {
    return fail(raw, 'colons are not allowed');
  }
  for (let i = 0; i < name.length; i++) {
    const code = name.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) {
      return fail(raw, 'control characters are not allowed');
    }
  }
  if (!FILENAME_RE.test(name)) {
    return fail(raw, 'only letters, digits and . _ + @ ( ) - are allowed (max 128 characters)');
  }
  if (/^\.+$/.test(name)) {
    return fail(raw, 'name cannot consist only of dots');
  }
  const base = (name.split('.')[0] ?? '').toUpperCase();
  if (WINDOWS_RESERVED.has(base)) {
    return fail(raw, 'reserved device names are not allowed');
  }
  return { ok: true, name };
}
