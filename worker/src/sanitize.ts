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
  'app',
  'guides',
  'legal',
  'og',
  'sitemap.xml',
  'llms.txt',
  'ads.txt',
  'manifest.webmanifest',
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

export const PATH_LIMITS = {
  maxDepth: 5,
  maxLength: 200,
} as const;

/**
 * Validates a relative folder path such as `models/User.js`. Each segment must
 * pass the filename rules. Absolute paths, drive letters, backslashes, empty,
 * `.` and `..` segments, and paths over the depth or length limit are rejected.
 * The returned `name` is the path as given (after trimming the outer spaces).
 */
export function sanitizePath(raw: string): SanitizeResult {
  const path = raw.trim();
  if (path.length === 0) {
    return { ok: false, error: 'invalid path: path is empty' };
  }
  if (path.startsWith('/')) {
    return { ok: false, error: `invalid path "${raw}": absolute paths are not allowed` };
  }
  if (path.includes('\\')) {
    return { ok: false, error: `invalid path "${raw}": backslashes are not allowed, use /` };
  }
  if (path.includes(':')) {
    return { ok: false, error: `invalid path "${raw}": colons are not allowed` };
  }
  if (path.length > PATH_LIMITS.maxLength) {
    return { ok: false, error: `invalid path "${raw}": at most ${PATH_LIMITS.maxLength} characters` };
  }

  const segments = path.split('/');
  if (segments.length > PATH_LIMITS.maxDepth) {
    return { ok: false, error: `invalid path "${raw}": at most ${PATH_LIMITS.maxDepth} folder levels` };
  }
  for (const segment of segments) {
    if (segment.length === 0) {
      return { ok: false, error: `invalid path "${raw}": empty segments are not allowed` };
    }
    if (segment === '.' || segment === '..') {
      return { ok: false, error: `invalid path "${raw}": "." and ".." segments are not allowed` };
    }
    const checked = sanitizeFilename(segment);
    if (!checked.ok) {
      const reason = checked.error.slice(checked.error.indexOf(': ') + 2);
      return { ok: false, error: `invalid path "${raw}": segment "${segment}": ${reason}` };
    }
    if (checked.name !== segment) {
      return { ok: false, error: `invalid path "${raw}": segments cannot start or end with spaces` };
    }
  }
  return { ok: true, name: path };
}

/**
 * Splits a stored relative path into its segments for the script generators.
 * Stored names were validated on write; this re-checks them so a bad row can
 * never reach a generated script (it throws, and the pull fails with a 500).
 */
export function pathSegments(path: string): string[] {
  const checked = sanitizePath(path);
  if (!checked.ok || checked.name !== path) {
    throw new Error(`unsafe relative path: ${JSON.stringify(path)}`);
  }
  return path.split('/');
}
