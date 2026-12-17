import { b64ToBytes, decodedLength, isTextBytes, isValidB64 } from './base64';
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

export type NormalizeResult = { ok: true; value: NormalizedDropInput } | { ok: false; error: string };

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
    const folded = name.name.toLowerCase();
    if (seenNames.has(folded)) {
      return fail(`${label}: duplicate filename "${name.name}" (names are case-insensitive)`);
    }
    for (const other of seenNames) {
      if (folded.startsWith(`${other}/`) || other.startsWith(`${folded}/`)) {
        return fail(`${label}: "${name.name}" conflicts with "${other}" (a file and a folder cannot share a name)`);
      }
    }
    seenNames.add(folded);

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
      return fail(`"${name.name}" is not a text file. Termlink shares code and text only.`);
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
