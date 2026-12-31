import { b64ToBytes, decodedLength, isTextBytes, isValidB64, utf8ToB64 } from './base64';
import { sanitizeFilename, sanitizePath } from './sanitize';
import type { DropFileRow, NormalizedDropInput } from './types';

export const LIMITS = {
  maxFiles: 50,
  maxFileBytes: 1_048_576,
  maxTotalBytes: 8_388_608,
  maxTitle: 120,
  maxTags: 200,
  maxMarkdownBytes: 1_048_576,
} as const;

/** Owner tiers that may create drops. Admin uploads keep their own shape (base64, tags, markdown). */
export type Tier = 'guest' | 'user' | 'admin';

export interface TierLimits {
  /** Total bytes across every file in one drop. */
  max_bytes: number;
  max_files: number;
  /** Per-file cap, the same on every tier. */
  max_file_bytes: number;
  ttl_hours: number;
}

const MB = 1_048_576;
const KB = 1024;

/**
 * Limits per tier. Guest and user limits are what anyone can upload without an
 * admin key; `ttl_hours` is the lifetime from the last update.
 */
export const TIER_LIMITS: Readonly<Record<Tier, TierLimits>> = {
  guest: { max_bytes: 512 * KB, max_files: 20, max_file_bytes: MB, ttl_hours: 24 },
  user: { max_bytes: 2 * MB, max_files: 50, max_file_bytes: MB, ttl_hours: 7 * 24 },
  admin: { max_bytes: 8 * MB, max_files: 50, max_file_bytes: MB, ttl_hours: 20 * 24 },
};

export const MAX_UPLOAD_TITLE = 120;

/** `tooLarge` marks size-limit failures, which the API answers with 413 instead of 400. */
export type NormalizeResult =
  | { ok: true; value: NormalizedDropInput }
  | { ok: false; error: string; tooLarge?: true };

function fail(error: string): NormalizeResult {
  return { ok: false, error };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * A file entry names itself with `path` (relative folder path, preferred) or the
 * legacy flat `filename`. The legacy key stays limited to one flat name.
 */
function sanitizeEntryName(raw: Record<string, unknown>, label: string): { ok: true; name: string } | { ok: false; error: string } {
  if (raw.path !== undefined) {
    if (typeof raw.path !== 'string') return { ok: false, error: `${label}.path must be a string` };
    const checked = sanitizePath(raw.path);
    if (!checked.ok) return { ok: false, error: `${label}: ${checked.error}` };
    return { ok: true, name: checked.name };
  }
  if (typeof raw.filename !== 'string') {
    return { ok: false, error: `${label}.filename is required and must be a string` };
  }
  const checked = sanitizeFilename(raw.filename);
  if (!checked.ok) return { ok: false, error: `${label}: ${checked.error}` };
  return { ok: true, name: checked.name };
}

/**
 * Records a validated name in `seen` (case-insensitive). Returns an error message
 * when the name repeats or collides with a file/folder prefix, otherwise null.
 */
function registerName(seen: Set<string>, name: string, label: string): string | null {
  const folded = name.toLowerCase();
  if (seen.has(folded)) {
    return `${label}: duplicate filename "${name}" (names are case-insensitive)`;
  }
  for (const other of seen) {
    if (folded.startsWith(`${other}/`) || other.startsWith(`${folded}/`)) {
      return `${label}: "${name}" conflicts with "${other}" (a file and a folder cannot share a name)`;
    }
  }
  seen.add(folded);
  return null;
}

/** Lone UTF-16 surrogates cannot be encoded as UTF-8, so they are not text. */
const LONE_SURROGATE_RE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

function normalizeTags(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (raw === undefined || raw === null) return { ok: true, value: '' };
  if (typeof raw !== 'string') return { ok: false, error: 'tags must be a string' };
  if (raw.length > LIMITS.maxTags) {
    return { ok: false, error: `tags must be at most ${LIMITS.maxTags} characters` };
  }
  const seen = new Set<string>();
  for (const part of raw.split(',')) {
    const tag = part.trim().toLowerCase();
    if (tag.length > 0) seen.add(tag);
  }
  return { ok: true, value: [...seen].join(', ') };
}

function normalizeMarkdown(raw: unknown): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === undefined || raw === null) return { ok: true, value: null };
  if (typeof raw !== 'string') return { ok: false, error: 'custom_markdown must be a string or null' };
  if (raw.includes('\u0000')) {
    return { ok: false, error: 'custom_markdown must not contain NUL bytes' };
  }
  if (LONE_SURROGATE_RE.test(raw)) {
    return { ok: false, error: 'custom_markdown is not valid UTF-8 text' };
  }
  if (new TextEncoder().encode(raw).length > LIMITS.maxMarkdownBytes) {
    return { ok: false, error: `custom_markdown must be at most ${LIMITS.maxMarkdownBytes} bytes` };
  }
  if (raw.trim().length === 0) return { ok: true, value: null };
  return { ok: true, value: raw };
}

/**
 * Validates and normalizes an admin drop payload. On success the returned value
 * is ready for `replaceDrop`: filenames are sanitized, tags are canonical, and
 * each file carries its decoded size and binary flag.
 */
export function normalizeDropInput(body: unknown): NormalizeResult {
  if (!isPlainObject(body)) {
    return fail('body must be a JSON object');
  }

  if (typeof body.title !== 'string') {
    return fail('title is required and must be a string');
  }
  const title = body.title.trim();
  if (title.length === 0) {
    return fail('title cannot be empty');
  }
  if (title.length > LIMITS.maxTitle) {
    return fail(`title must be at most ${LIMITS.maxTitle} characters`);
  }

  const tags = normalizeTags(body.tags);
  if (!tags.ok) return fail(tags.error);

  const markdown = normalizeMarkdown(body.custom_markdown);
  if (!markdown.ok) return fail(markdown.error);

  const rawFiles = body.files ?? [];
  if (!Array.isArray(rawFiles)) {
    return fail('files must be an array');
  }
  if (rawFiles.length > LIMITS.maxFiles) {
    return fail(`a drop can hold at most ${LIMITS.maxFiles} files`);
  }

  const files: DropFileRow[] = [];
  const seenNames = new Set<string>();
  let totalBytes = 0;

  for (let i = 0; i < rawFiles.length; i++) {
    const label = `files[${i}]`;
    const raw: unknown = rawFiles[i];
    if (!isPlainObject(raw)) {
      return fail(`${label} must be an object`);
    }

    const name = sanitizeEntryName(raw, label);
    if (!name.ok) {
      return fail(name.error);
    }
    const clash = registerName(seenNames, name.name, label);
    if (clash !== null) return fail(clash);

    const b64 = raw.content_b64;
    if (typeof b64 !== 'string' || !isValidB64(b64)) {
      return fail(`${label} ("${name.name}"): content_b64 must be valid base64`);
    }
    const size = decodedLength(b64);
    if (size > LIMITS.maxFileBytes) {
      return fail(`${label} ("${name.name}") is ${size} bytes; the limit is ${LIMITS.maxFileBytes} bytes per file`);
    }
    totalBytes += size;
    if (totalBytes > LIMITS.maxTotalBytes) {
      return fail(`total file size exceeds ${LIMITS.maxTotalBytes} bytes`);
    }
    if (!isTextBytes(b64ToBytes(b64))) {
      return fail(`"${name.name}" is not a text file. ZenCMD shares code and text only.`);
    }

    files.push({
      filename: name.name,
      content_b64: b64,
      size_bytes: size,
      is_binary: 0,
    });
  }

  if (files.length === 0 && markdown.value === null) {
    return fail('a drop needs at least one file or markdown');
  }

  return {
    ok: true,
    value: { title, tags: tags.value, custom_markdown: markdown.value, files },
  };
}

/**
 * Validates a public upload (guest or user, or admin's web uploader) in the
 * `{title?, files: [{path, content}]}` shape. `content` is UTF-8 text. The
 * tier sets the file count, the total size and the per-file cap. The result is
 * ready for `replaceDrop`: each file is stored base64-encoded like every other
 * drop, so the storage layer has one input type.
 */
export function normalizeUploadInput(body: unknown, tier: Tier): NormalizeResult {
  if (!isPlainObject(body)) return fail('body must be a JSON object');
  const limits = TIER_LIMITS[tier];

  if (body.title !== undefined && body.title !== null && typeof body.title !== 'string') {
    return fail('title must be a string');
  }
  const givenTitle = typeof body.title === 'string' ? body.title.trim() : '';
  if (givenTitle.length > MAX_UPLOAD_TITLE) {
    return fail(`title must be at most ${MAX_UPLOAD_TITLE} characters`);
  }

  if (!Array.isArray(body.files)) return fail('files must be an array');
  if (body.files.length === 0) return fail('a drop needs at least one file');
  if (body.files.length > limits.max_files) {
    return fail(`a ${tier} drop can hold at most ${limits.max_files} files`);
  }

  const files: DropFileRow[] = [];
  const seenNames = new Set<string>();
  let totalBytes = 0;

  for (let i = 0; i < body.files.length; i++) {
    const label = `files[${i}]`;
    const raw: unknown = body.files[i];
    if (!isPlainObject(raw)) return fail(`${label} must be an object`);
    if (typeof raw.path !== 'string') return fail(`${label}.path is required and must be a string`);

    const checked = sanitizePath(raw.path);
    if (!checked.ok) return fail(`${label}: ${checked.error}`);
    const clash = registerName(seenNames, checked.name, label);
    if (clash !== null) return fail(clash);

    if (typeof raw.content !== 'string') return fail(`${label} ("${checked.name}"): content must be a string`);
    if (raw.content.includes('\u0000')) {
      return fail(`"${checked.name}" is not a text file. ZenCMD shares code and text only.`);
    }
    if (LONE_SURROGATE_RE.test(raw.content)) {
      return fail(`${label} ("${checked.name}"): content is not valid UTF-8 text`);
    }

    const size = new TextEncoder().encode(raw.content).length;
    if (size > limits.max_file_bytes) {
      return { ok: false, tooLarge: true, error: `${label} ("${checked.name}") is ${size} bytes; the limit is ${limits.max_file_bytes} bytes per file` };
    }
    totalBytes += size;
    if (totalBytes > limits.max_bytes) {
      return { ok: false, tooLarge: true, error: `total file size exceeds ${limits.max_bytes} bytes for a ${tier} drop` };
    }

    files.push({
      filename: checked.name,
      content_b64: utf8ToB64(raw.content),
      size_bytes: size,
      is_binary: 0,
    });
  }

  const title = givenTitle.length > 0 ? givenTitle : (files[0]?.filename ?? 'Untitled');
  return {
    ok: true,
    value: { title, tags: '', custom_markdown: null, files },
  };
}
