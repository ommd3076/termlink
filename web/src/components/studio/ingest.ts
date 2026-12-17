import { bytesToB64, looksBinary } from '../../../../worker/src/base64';
import { sanitizeFilename } from '../../../../worker/src/sanitize';
import type { DraftFile } from './useStudioDraft';

/** Mirrors worker LIMITS (worker/src/validate.ts). Keep in sync. */
export const INGEST_LIMITS = {
  maxFiles: 50,
  maxFileBytes: 1_048_576,
  maxTotalBytes: 8_388_608,
  maxMarkdownBytes: 1_048_576,
} as const;

export interface IncomingFile {
  /** Basename only. Directory structure is never used. */
  name: string;
  bytes: Uint8Array;
}

export interface Rejection {
  name: string;
  reason: string;
}

export interface IngestState {
  files: DraftFile[];
  customMarkdown: string | null;
  markdownName: string | null;
}

export interface IngestOutcome {
  next: IngestState;
  /** Neutral confirmations, e.g. "Added 2 files", "Replaced app.js". */
  notices: string[];
  rejected: Rejection[];
}

export function isMarkdownName(name: string): boolean {
  return /\.md$/i.test(name);
}

export function totalBytes(files: DraftFile[]): number {
  return files.reduce((sum, f) => sum + f.size_bytes, 0);
}

const MB = '1 MiB';

/**
 * Pure drop classification. A lone .md dropped into an empty file list becomes
 * the markdown body; anything else becomes a flat file (same name replaces,
 * case-insensitively). Each rejected entry carries a reason and the rest proceed.
 */
export function ingestDrop(
  state: IngestState,
  incoming: IncomingFile[],
  newId: () => string,
): IngestOutcome {
  const notices: string[] = [];
  const rejected: Rejection[] = [];

  const only = incoming[0];
  if (incoming.length === 1 && only && state.files.length === 0 && isMarkdownName(only.name)) {
    const named = sanitizeFilename(only.name);
    if (!named.ok) return { next: state, notices, rejected: [{ name: only.name, reason: named.error }] };
    if (only.bytes.length > INGEST_LIMITS.maxMarkdownBytes) {
      return { next: state, notices, rejected: [{ name: only.name, reason: `over the ${MB} markdown limit` }] };
    }
    if (looksBinary(only.bytes)) {
      return { next: state, notices, rejected: [{ name: only.name, reason: 'not UTF-8 text, so it cannot be markdown' }] };
    }
    const text = new TextDecoder('utf-8').decode(only.bytes);
    notices.push(
      state.customMarkdown === null
        ? `Markdown mode on: ${named.name} is the drop body`
        : `Replaced markdown with ${named.name}`,
    );
    return {
      next: { files: state.files, customMarkdown: text, markdownName: named.name },
      notices,
      rejected,
    };
  }

  if (state.customMarkdown !== null) {
    for (const f of incoming) {
      rejected.push({ name: f.name, reason: 'markdown mode is on; treat the markdown as a file or remove it first' });
    }
    return { next: state, notices, rejected };
  }

  const files = [...state.files];
  let added = 0;
  for (const f of incoming) {
    const named = sanitizeFilename(f.name);
    if (!named.ok) {
      rejected.push({ name: f.name, reason: named.error });
      continue;
    }
    if (f.bytes.length > INGEST_LIMITS.maxFileBytes) {
      rejected.push({ name: named.name, reason: `over the ${MB} per-file limit` });
      continue;
    }
    const key = named.name.toLowerCase();
    const index = files.findIndex((x) => x.filename.toLowerCase() === key);
    if (index < 0 && files.length + 1 > INGEST_LIMITS.maxFiles) {
      rejected.push({ name: named.name, reason: `a drop holds at most ${INGEST_LIMITS.maxFiles} files` });
      continue;
    }
    const previous = index >= 0 ? files[index] : undefined;
    const sizeAfter = totalBytes(files) - (previous?.size_bytes ?? 0) + f.bytes.length;
    if (sizeAfter > INGEST_LIMITS.maxTotalBytes) {
      rejected.push({ name: named.name, reason: 'would push the drop past 8 MiB in total' });
      continue;
    }
    const entry: DraftFile = {
      id: previous?.id ?? newId(),
      filename: named.name,
      content_b64: bytesToB64(f.bytes),
      size_bytes: f.bytes.length,
      is_binary: looksBinary(f.bytes),
      included: previous?.included ?? true,
    };
    if (previous) {
      files[index] = entry;
      notices.push(`Replaced ${named.name}`);
    } else {
      files.push(entry);
      added += 1;
    }
  }
  if (added > 0) notices.unshift(`Added ${added} ${added === 1 ? 'file' : 'files'}`);
  return { next: { ...state, files }, notices, rejected };
}
