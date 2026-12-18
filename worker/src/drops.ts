// Public drops API: uploads by guests and signed-in users. A request passes the
// upload rate limit, the capacity brake, the body size guard, validation and the
// Turnstile check, in that order, before anything is stored. Admin drops keep the
// /api/admin routes and are not handled here.

import { checkAdmin, checkSessionOrigin, getSessionUser, sha256Hex, timingSafeEqual } from './auth';
import { generatePublicCode, type RandomUint32 } from './codes';
import { getDropSummary } from './db';
import { b64ToBytes } from './base64';
import { apiError, json } from './http';
import { isLive } from './lifecycle';
import { languageFor } from './languages';
import { hashWithSalt, clientIp, rateLimited } from './ratelimit';
import { isValidSlug } from './sanitize';
import { nowSeconds } from './time';
import { turnstileMode, verifyTurnstile, type FetchFn } from './turnstile';
import { ESTIMATE, recordUsage, safeBudget, uploadCapacityResponse } from './usage';
import { normalizeUploadInput, type Tier } from './validate';
import {
  deleteDrop,
  readDeleteTokenHash,
  readDrop,
  readDropRow,
  releaseReservation,
  replaceDrop,
  reserveDrop,
} from './store';
import type { Env } from './types';

/** Raw request bodies above this are refused before parsing. */
export const MAX_UPLOAD_BODY_BYTES = 3 * 1024 * 1024;
const MAX_TOKEN_CHARS = 2048;

/** Times a public code is drawn before giving up. A collision costs one more draw. */
export const RESERVE_ATTEMPTS = 6;

export interface DropsOptions {
  /** Test seam for the Turnstile siteverify call. */
  turnstileFetch?: FetchFn;
  /** Test seam for public code draws. */
  random?: RandomUint32;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** 32 random bytes as unpadded base64url (43 characters). */
export function randomDeleteToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

type BodyResult = { ok: true; text: string } | { ok: false; response: Response };

/** Reads the body under the size guard. The declared length is checked before any read. */
async function readBody(request: Request): Promise<BodyResult> {
  const tooLarge = () => ({
    ok: false as const,
    response: apiError(413, 'too_large', 'The upload is too large. Remove some files and try again.'),
  });
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_UPLOAD_BODY_BYTES) return tooLarge();

  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_UPLOAD_BODY_BYTES) return tooLarge();
  return { ok: true, text: raw };
}

function commandsFor(origin: string, code: string) {
  return {
    powershell: `irm ${origin}/${code} | iex`,
    sh: `curl -sL ${origin}/${code}/sh | sh`,
    markdown: `${origin}/${code}/md`,
  };
}

/**
 * True when the request carries the admin key. The admin key is the only way past
 * the Turnstile check and the capacity brake for a public upload; without it the
 * X-Termlink-Tier header is ignored.
 */
function isAdminCaller(request: Request, env: Env): boolean {
  return checkAdmin(request, env) === null;
}

/**
 * The tier an admin-key upload is stored as. Admin by default; the X-Termlink-Tier
 * header may pick `guest` or `user` so the admin can exercise those flows. Any
 * other value is null (refused).
 */
export function adminUploadTier(request: Request): Tier | null {
  const raw = request.headers.get('x-termlink-tier');
  if (raw === null) return 'admin';
  const value = raw.trim().toLowerCase();
  return value === 'guest' || value === 'user' ? value : null;
}

async function createDrop(request: Request, env: Env, ctx: ExecutionContext, url: URL, options: DropsOptions): Promise<Response> {
  const limited = await rateLimited(request, env, 'UPLOAD_LIMITER', 'json');
  if (limited) return limited;

  const admin = isAdminCaller(request, env);
  if (!admin) {
    const capacity = uploadCapacityResponse(await safeBudget(env));
    if (capacity) return capacity;
  }

  const mode = turnstileMode(env);
  if (!admin && mode === 'unconfigured') {
    return apiError(503, 'uploads_not_configured', 'Uploads are not configured on this server yet.');
  }

  const read = await readBody(request);
  if (!read.ok) return read.response;

  let body: unknown;
  try {
    body = JSON.parse(read.text);
  } catch {
    return apiError(400, 'invalid_request', 'body must be valid JSON');
  }

  let tier: Tier;
  let session: Awaited<ReturnType<typeof getSessionUser>> = null;
  if (admin) {
    const adminTier = adminUploadTier(request);
    if (adminTier === null) {
      return apiError(400, 'invalid_request', 'X-Termlink-Tier must be guest or user');
    }
    tier = adminTier;
  } else {
    session = await getSessionUser(request, env);
    tier = session === null ? 'guest' : 'user';
  }

  const normalized = normalizeUploadInput(body, tier);
  if (!normalized.ok) {
    return normalized.tooLarge === true
      ? apiError(413, 'too_large', normalized.error)
      : apiError(400, 'invalid_request', normalized.error);
  }

  if (!admin && mode === 'verify') {
    const token = isPlainObject(body) && typeof body.turnstile_token === 'string' ? body.turnstile_token : '';
    const verified =
      token.length > 0 &&
      token.length <= MAX_TOKEN_CHARS &&
      (await verifyTurnstile(token, clientIp(request), env.TURNSTILE_SECRET ?? '', options.turnstileFetch));
    if (!verified) {
      return apiError(403, 'turnstile_failed', 'Verification failed. Reload the page and try again.');
    }
  }

  const deleteToken = tier === 'guest' ? randomDeleteToken() : null;
  const deleteTokenHash = deleteToken === null ? null : await sha256Hex(deleteToken);
  const reserveOptions = { owner: tier, ownerId: session?.id ?? null, deleteTokenHash };

  // The code is claimed by an INSERT before any file is written, so two uploads can
  // never share a code. A taken code is redrawn; six taken codes in a row is refused.
  let code: string | null = null;
  for (let attempt = 0; attempt < RESERVE_ATTEMPTS && code === null; attempt++) {
    const candidate = generatePublicCode(options.random);
    if (await reserveDrop(env.DB, candidate, reserveOptions, nowSeconds())) code = candidate;
  }
  if (code === null) {
    return apiError(503, 'busy', 'Could not reserve a drop code. Try again.', { 'retry-after': '1' });
  }

  try {
    await replaceDrop(env, code, normalized.value, nowSeconds(), { ...reserveOptions, reveal: true });
  } catch (err) {
    await releaseReservation(env.DB, code).catch((cleanupErr) => console.error('reservation cleanup failed', cleanupErr));
    throw err;
  }
  recordUsage(env, ctx, {
    d1_reads: ESTIMATE.upload.d1_reads,
    d1_writes: ESTIMATE.upload.d1_writes + normalized.value.files.length,
  });

  const summary = await getDropSummary(env.DB, code);
  return json(
    {
      code,
      url: `${url.origin}/${code}`,
      expires_at: summary?.expires_at ?? null,
      ...(deleteToken === null ? {} : { delete_token: deleteToken }),
      commands: commandsFor(url.origin, code),
    },
    { status: 201 },
  );
}

/** Private JSON for drop reads: the page is per-visitor and must not be cached. */
function privateJson(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store' },
  });
}

const NOT_FOUND = () => apiError(404, 'not_found', 'Drop not found.');

/** A drop code from the path. Typed codes may use any letter case. */
function codeParam(raw: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw).toLowerCase();
  } catch {
    return null;
  }
  return isValidSlug(decoded) ? decoded : null;
}

/** GET /api/drops/:code. Hidden and expired drops answer 404 like missing ones. */
async function readOne(request: Request, env: Env, code: string): Promise<Response> {
  if (request.method !== 'GET') return apiError(405, 'method_not_allowed', 'method not allowed', { allow: 'GET, DELETE' });
  const row = await readDropRow(env.DB, code);
  if (row === null || !isLive(row, nowSeconds())) return NOT_FOUND();

  const drop = await readDrop(env, code);
  if (drop === null) return NOT_FOUND();
  const decoder = new TextDecoder('utf-8', { ignoreBOM: true });
  // A drop can be Markdown only (no files), files only, or both. The Markdown text
  // is counted in total_bytes so the page can show the size it will download.
  const markdown = drop.custom_markdown !== null && drop.custom_markdown.trim().length > 0 ? drop.custom_markdown : null;
  const markdownBytes = markdown === null ? 0 : new TextEncoder().encode(markdown).byteLength;
  return privateJson({
    code: drop.slug,
    title: drop.title,
    owner_kind: drop.owner_kind,
    created_at: drop.created_at,
    expires_at: drop.expires_at,
    total_bytes: drop.total_bytes + markdownBytes,
    markdown,
    files: drop.files.map((f) => ({
      path: f.filename,
      size: f.size_bytes,
      language: languageFor(f.filename),
      content: decoder.decode(b64ToBytes(f.content_b64)),
    })),
  });
}

/**
 * DELETE /api/drops/:code. A guest drop is deleted with its X-Delete-Token; a user
 * drop with its owner's session. Anything else is 403, and a missing drop is 404.
 */
async function deleteOne(request: Request, env: Env, code: string): Promise<Response> {
  if (request.method !== 'DELETE') return apiError(405, 'method_not_allowed', 'method not allowed', { allow: 'GET, DELETE' });
  const row = await readDropRow(env.DB, code);
  if (row === null) return NOT_FOUND();

  const presented = request.headers.get('x-delete-token') ?? '';
  let allowed = false;
  if (presented.length > 0 && presented.length <= MAX_TOKEN_CHARS) {
    const stored = await readDeleteTokenHash(env.DB, code);
    if (stored !== null) allowed = timingSafeEqual(await sha256Hex(presented), stored);
  }
  if (!allowed && row.owner_kind === 'user') {
    const session = await getSessionUser(request, env);
    allowed = session !== null && row.owner_id === session.id;
  }
  if (!allowed) return apiError(403, 'forbidden', 'This drop can only be deleted by its owner.');

  await deleteDrop(env, code);
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
}

export const MAX_REPORTS_PER_IP_PER_DROP = 5;
const MAX_REASON_CHARS = 500;

/**
 * POST /api/drops/:code/report. The reporter's IP is kept only as a salted hash.
 * After five reports from one IP for one drop, more are accepted and dropped, so
 * the reporter sees the same 202 either way.
 */
async function reportOne(request: Request, env: Env, code: string): Promise<Response> {
  if (request.method !== 'POST') return apiError(405, 'method_not_allowed', 'method not allowed', { allow: 'POST' });
  const row = await readDropRow(env.DB, code);
  if (row === null || !isLive(row, nowSeconds())) return NOT_FOUND();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, 'invalid_request', 'body must be valid JSON');
  }
  const reason = isPlainObject(body) && typeof body.reason === 'string' ? body.reason.trim() : null;
  if (reason === null || reason.length === 0 || reason.length > MAX_REASON_CHARS) {
    return apiError(400, 'invalid_request', `reason must be 1-${MAX_REASON_CHARS} characters`);
  }

  const ipHash = await hashWithSalt(clientIp(request));
  const prior = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE drop_slug = ? AND ip_hash = ?')
    .bind(code, ipHash)
    .first<{ n: number }>();
  if (Number(prior?.n ?? 0) < MAX_REPORTS_PER_IP_PER_DROP) {
    await env.DB.prepare('INSERT INTO reports (drop_slug, reason, ip_hash, created_at) VALUES (?, ?, ?, ?)')
      .bind(code, reason, ipHash, nowSeconds())
      .run();
  }
  return json({ received: true }, { status: 202 });
}

const DROP_ITEM = /^\/api\/drops\/([^/]+)$/;
const DROP_REPORT = /^\/api\/drops\/([^/]+)\/report$/;

/**
 * Router for `/api/drops`. Reads, deletes and reports on a code are limited by the
 * API limiter; uploads by the upload limiter.
 */
export async function handleDrops(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  url: URL,
  options: DropsOptions = {},
): Promise<Response> {
  const path = url.pathname;
  // Changing a drop as a signed-in user is a cookie-authenticated request, so it must come from this site.
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const foreign = checkSessionOrigin(request, url);
    if (foreign) return foreign;
  }
  if (path === '/api/drops') {
    if (request.method !== 'POST') {
      return apiError(405, 'method_not_allowed', 'method not allowed', { allow: 'POST' });
    }
    return createDrop(request, env, ctx, url, options);
  }

  const report = DROP_REPORT.exec(path);
  const item = report === null ? DROP_ITEM.exec(path) : null;
  const match = report ?? item;
  if (match === null) return apiError(404, 'not_found', 'not found');

  const code = codeParam(match[1] ?? '');
  if (code === null) return NOT_FOUND();

  const limited = await rateLimited(request, env, 'API_LIMITER', 'json');
  if (limited) return limited;

  if (report !== null) return reportOne(request, env, code);
  if (request.method === 'DELETE') return deleteOne(request, env, code);
  return readOne(request, env, code);
}
