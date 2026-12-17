// Pure helpers for the upload tool. No React, no DOM globals beyond the
// File, DataTransfer and TextDecoder types, so they can be unit tested.

export const MAX_FILE_BYTES = 1024 * 1024;
export const MAX_DEPTH = 5;
export const MAX_PATH_LENGTH = 200;

const SEGMENT_RE = /^[A-Za-z0-9._+@()-]{1,128}$/;
const WINDOWS_RESERVED = new Set([
  'CON',
  'PRN',
  'AUX',
  'NUL',
  ...Array.from({ length: 9 }, (_, i) => `COM${i + 1}`),
  ...Array.from({ length: 9 }, (_, i) => `LPT${i + 1}`),
]);

export interface Limits {
  max_bytes: number;
  max_files: number;
  ttl_hours: number;
}

export interface StatusLimits {
  guest: Limits;
  user: Limits;
}

/** Validates a relative path the way the server does. Returns an error or null. */
export function checkPath(path: string): string | null {
  if (path.length === 0) return 'The name is empty.';
  if (path.length > MAX_PATH_LENGTH) return `The path is longer than ${MAX_PATH_LENGTH} characters.`;
  if (path.startsWith('/')) return 'The path must be relative.';
  if (path.includes('\\') || path.includes(':')) return 'Use forward slashes, and no colons.';
  const segments = path.split('/');
  if (segments.length > MAX_DEPTH) return `Folders can be at most ${MAX_DEPTH} levels deep.`;
  for (const seg of segments) {
    if (seg.length === 0 || seg === '.' || seg === '..') return 'The path has an empty or relative part.';
    if (/^\.+$/.test(seg)) return `"${seg}" is not a valid name.`;
    if (!SEGMENT_RE.test(seg)) return `"${seg}" has characters that are not allowed.`;
    if (WINDOWS_RESERVED.has((seg.split('.')[0] ?? '').toUpperCase())) {
      return `"${seg}" uses a reserved device name.`;
    }
  }
  return null;
}

/** Duplicate check on the full path, case-insensitive. */
export function duplicateKey(path: string): string {
  return path.toLowerCase();
}

/** True when the bytes are not UTF-8 text: a NUL byte or an invalid sequence. */
export function isBinary(bytes: Uint8Array): boolean {
  if (bytes.includes(0)) return true;
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return false;
  } catch {
    return true;
  }
}

export type ReadResult =
  | { ok: true; text: string; size: number }
  | { ok: false; reason: 'too_large' | 'binary' };

/** Reads a File as UTF-8 text, rejecting binary content and oversize files. */
export async function readText(file: Blob): Promise<ReadResult> {
  if (file.size > MAX_FILE_BYTES) return { ok: false, reason: 'too_large' };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (isBinary(bytes)) return { ok: false, reason: 'binary' };
  return { ok: true, text: new TextDecoder('utf-8').decode(bytes), size: bytes.byteLength };
}

/** Minimal shape of a FileSystemEntry, so the walker can be tested with fakes. */
export interface EntryLike {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  file?: (ok: (f: Blob & { name: string }) => void, err: (e: unknown) => void) => void;
  createReader?: () => {
    readEntries: (ok: (entries: EntryLike[]) => void, err: (e: unknown) => void) => void;
  };
}

export interface CollectedFile {
  path: string;
  file: Blob & { name: string };
}

function entryFile(entry: EntryLike): Promise<Blob & { name: string }> {
  return new Promise((resolve, reject) => {
    if (!entry.file) reject(new Error('not a file'));
    else entry.file(resolve, reject);
  });
}

async function readAll(entry: EntryLike): Promise<EntryLike[]> {
  const reader = entry.createReader?.();
  if (!reader) return [];
  const out: EntryLike[] = [];
  // readEntries returns results in batches; an empty batch means done.
  for (;;) {
    const batch = await new Promise<EntryLike[]>((resolve, reject) => reader.readEntries(resolve, reject));
    if (batch.length === 0) break;
    out.push(...batch);
  }
  return out;
}

/** Walks dropped entries depth-first, keeping relative paths such as models/User.js. */
export async function collectEntries(entries: EntryLike[], prefix = ''): Promise<CollectedFile[]> {
  const out: CollectedFile[] = [];
  for (const entry of entries) {
    if (entry.isFile) {
      out.push({ path: prefix + entry.name, file: await entryFile(entry) });
    } else if (entry.isDirectory) {
      const children = await readAll(entry);
      out.push(...(await collectEntries(children, `${prefix}${entry.name}/`)));
    }
  }
  return out;
}

/** Collects from a DataTransfer (drop). Falls back to plain files when entries are unavailable. */
export async function collectFromDataTransfer(dt: DataTransfer): Promise<CollectedFile[]> {
  const items = Array.from(dt.items ?? []);
  const entries: EntryLike[] = [];
  let usedEntries = false;
  for (const item of items) {
    const entry = (item as DataTransferItem & { webkitGetAsEntry?: () => EntryLike | null }).webkitGetAsEntry?.();
    if (entry) {
      usedEntries = true;
      entries.push(entry);
    }
  }
  if (usedEntries) return collectEntries(entries);
  return fromFileList(dt.files);
}

/** Collects from a file input. Folder picks carry webkitRelativePath. */
export function fromFileList(list: FileList | File[] | null | undefined): CollectedFile[] {
  return Array.from(list ?? []).map((f) => {
    const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath;
    return { path: rel && rel.length > 0 ? rel : f.name, file: f };
  });
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  const mb = n / (1024 * 1024);
  return `${mb >= 10 ? Math.round(mb) : mb.toFixed(1)} MB`;
}

export function formatCaps(limits: Limits): string {
  const files = limits.max_files === 1 ? '1 file' : `${limits.max_files} files`;
  const hours = limits.ttl_hours;
  const life = hours >= 48 ? `kept ${Math.round(hours / 24)} days` : `deleted after ${hours} h`;
  return `Up to ${formatBytes(limits.max_bytes)} · ${files} · ${life}`;
}

export function formatCountdown(ms: number): string {
  if (ms <= 0) return 'expired';
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h >= 1) return `${h} h ${m} min left`;
  return `${Math.max(m, 1)} min left`;
}

/** Plain-language messages for the API's error statuses. */
export function describeError(status: number, body: { error?: string; message?: string } | null): string {
  const server = body?.message;
  switch (status) {
    case 400:
      return server ?? 'Some files are not valid. Check the names and try again.';
    case 403:
      return 'The security check did not pass. Wait a moment and try again.';
    case 413:
      return server ?? 'This drop is larger than the limit for your account.';
    case 429:
      return 'Too many drops from this connection. Wait a few minutes and try again.';
    case 503:
      return server ?? "Termlink has reached today's free capacity. Uploads reopen at 00:00 UTC.";
    default:
      return server ?? 'The drop could not be created. Try again.';
  }
}

export interface RecentDrop {
  code: string;
  url: string;
  title: string;
  expires_at: number; // unix seconds
  delete_token?: string;
}

export const RECENT_KEY = 'tl_recent';

/** Reads recent drops, dropping any that have expired. Tolerates bad JSON. */
export function loadRecent(storage: Pick<Storage, 'getItem'>, nowMs: number = Date.now()): RecentDrop[] {
  let raw: unknown;
  try {
    raw = JSON.parse(storage.getItem(RECENT_KEY) ?? '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (d): d is RecentDrop =>
      typeof d?.code === 'string' && typeof d?.url === 'string' && typeof d?.expires_at === 'number' &&
      d.expires_at * 1000 > nowMs,
  );
}

export function saveRecent(storage: Pick<Storage, 'setItem'>, drops: RecentDrop[]): void {
  storage.setItem(RECENT_KEY, JSON.stringify(drops.slice(0, 20)));
}

export function addRecent(list: RecentDrop[], drop: RecentDrop): RecentDrop[] {
  return [drop, ...list.filter((d) => d.code !== drop.code)].slice(0, 20);
}
