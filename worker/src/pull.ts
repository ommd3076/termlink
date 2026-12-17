// Central pull preparation. Every public pull path (API, scripts, markdown)
// goes through buildPullPayload so the server-enforced switches live in one place.

import { utf8ToB64 } from './base64';
import { text } from './http';
import { resolveBundle, bundleFilename } from './markdown';
import { isValidSlug } from './sanitize';
import { readDrop } from './store';
import { isLive } from './lifecycle';
import { nowSeconds } from './time';
import { getSettings, modeFor } from './settings';
import type { DropWithFiles, Env, ModeServed, Settings } from './types';

export const PAUSED_MESSAGE = 'Transfers paused by host.\n';

export interface PullFile {
  filename: string;
  content_b64: string;
  size_bytes: number;
}

export interface PullPayload {
  slug: string;
  title: string;
  tags: string;
  mode: ModeServed;
  markdown_filename: string;
  markdown_b64: string;
  /** Names only, in every mode. File contents appear solely in `files`. */
  file_names: string[];
  file_count: number;
  /** Whole hours until expiry, rounded up. Absent for a drop that never expires. */
  expires_in_hours?: number;
  files?: PullFile[];
}

/** Hours left before `expiresAt`, rounded up and never below one. */
export function expiresInHours(expiresAt: number, now: number): number {
  return Math.max(1, Math.ceil((expiresAt - now) / 3600));
}

/**
 * Pure payload builder. The per-file list is attached only when dynamic write
 * is enabled on the server; in md-only mode the object has no `files` key at
 * all, so no individual file payload can leak through any later serialization.
 */
export function buildPullPayload(drop: DropWithFiles, settings: Settings, now: number = nowSeconds()): PullPayload {
  const payload: PullPayload = {
    slug: drop.slug,
    title: drop.title,
    tags: drop.tags,
    mode: modeFor(settings),
    markdown_filename: bundleFilename(drop.slug),
    markdown_b64: utf8ToB64(resolveBundle(drop)),
    file_names: drop.files.map((f) => f.filename),
    file_count: drop.files.length,
  };

  if (drop.expires_at !== null) {
    payload.expires_in_hours = expiresInHours(drop.expires_at, now);
  }

  if (settings.dynamic_write_enabled === '1') {
    payload.files = drop.files.map((f) => ({
      filename: f.filename,
      content_b64: f.content_b64,
      size_bytes: f.size_bytes,
    }));
  }

  return payload;
}

export function pausedResponse(): Response {
  return text(PAUSED_MESSAGE, 503, { 'retry-after': '300' });
}

export type PreparePullResult =
  | { ok: true; payload: PullPayload; settings: Settings }
  | { ok: false; reason: 'paused' | 'not_found'; response: Response };

/**
 * `hint` is appended to the not-found text (for example a suggested command).
 * Routes without one keep the plain message.
 */
export async function preparePull(env: Env, slug: string, hint?: string): Promise<PreparePullResult> {
  const settings = await getSettings(env.DB);
  if (settings.public_pulls_enabled !== '1') {
    return { ok: false, reason: 'paused', response: pausedResponse() };
  }

  if (!isValidSlug(slug)) {
    return notFound(slug, hint);
  }

  const drop = await readDrop(env, slug);
  // Hidden and expired drops answer exactly like a missing one.
  if (!drop || !isLive(drop, nowSeconds())) {
    return notFound(slug, hint);
  }

  return { ok: true, payload: buildPullPayload(drop, settings), settings };
}

function notFound(slug: string, hint?: string): PreparePullResult {
  const tail = hint === undefined ? '' : ` ${hint}`;
  return {
    ok: false,
    reason: 'not_found',
    response: text(`Drop "${slug}" not found.${tail}\n`, 404),
  };
}
