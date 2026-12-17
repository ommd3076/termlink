// Public drops API: uploads by guests and signed-in users. A request passes the
// upload rate limit, the capacity brake, the body size guard, validation and the
// Turnstile check, in that order, before anything is stored. Admin drops keep the
// /api/admin routes and are not handled here.

import { getSessionUser, sha256Hex } from './auth';
import { generateUniquePublicCode } from './codes';
import { getDropSummary } from './db';
import { apiError, json } from './http';
import { rateLimited, clientIp } from './ratelimit';
import { nowSeconds } from './time';
import { turnstileMode, verifyTurnstile, type FetchFn } from './turnstile';
import { ESTIMATE, recordUsage, safeBudget, uploadCapacityResponse } from './usage';
import { normalizeUploadInput, type Tier } from './validate';
import { replaceDrop } from './store';
import type { Env } from './types';

/** Raw request bodies above this are refused before parsing. */
export const MAX_UPLOAD_BODY_BYTES = 3 * 1024 * 1024;
const MAX_TOKEN_CHARS = 2048;

export interface DropsOptions {
  /** Test seam for the Turnstile siteverify call. */
  turnstileFetch?: FetchFn;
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

async function createDrop(request: Request, env: Env, ctx: ExecutionContext, url: URL, options: DropsOptions): Promise<Response> {
  const limited = await rateLimited(request, env, 'UPLOAD_LIMITER', 'json');
  if (limited) return limited;

  const capacity = uploadCapacityResponse(await safeBudget(env));
  if (capacity) return capacity;

  const mode = turnstileMode(env);
  if (mode === 'unconfigured') {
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

  const session = await getSessionUser(request, env);
  const tier: Tier = session === null ? 'guest' : 'user';

  const normalized = normalizeUploadInput(body, tier);
  if (!normalized.ok) {
    return normalized.tooLarge === true
      ? apiError(413, 'too_large', normalized.error)
      : apiError(400, 'invalid_request', normalized.error);
  }

  if (mode === 'verify') {
    const token = isPlainObject(body) && typeof body.turnstile_token === 'string' ? body.turnstile_token : '';
    const verified =
      token.length > 0 &&
      token.length <= MAX_TOKEN_CHARS &&
      (await verifyTurnstile(token, clientIp(request), env.TURNSTILE_SECRET ?? '', options.turnstileFetch));
    if (!verified) {
      return apiError(403, 'turnstile_failed', 'Verification failed. Reload the page and try again.');
    }
  }

  const code = await generateUniquePublicCode(env.DB);
  const deleteToken = tier === 'guest' ? randomDeleteToken() : null;
  const deleteTokenHash = deleteToken === null ? null : await sha256Hex(deleteToken);
  await replaceDrop(env, code, normalized.value, nowSeconds(), {
    owner: tier,
    ownerId: session?.id ?? null,
    deleteTokenHash,
  });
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

/** Router for `/api/drops`. Only POST (create) is served so far. */
export async function handleDrops(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  url: URL,
  options: DropsOptions = {},
): Promise<Response> {
  if (url.pathname !== '/api/drops') return apiError(404, 'not_found', 'not found');
  if (request.method !== 'POST') {
    return apiError(405, 'method_not_allowed', 'method not allowed', { allow: 'POST' });
  }
  return createDrop(request, env, ctx, url, options);
}
