import { checkAdmin } from './auth';
import {
  deleteDrop,
  deletePullLogs,
  getDrop,
  getDropSummary,
  getTelemetry,
  listDrops,
  replaceDrop,
} from './db';
import { jsonError, json, methodNotAllowed } from './http';
import { resolveBundle } from './markdown';
import { isValidSlug } from './sanitize';
import { DEFAULT_SETTINGS, getSettings, modeFor, parseFlag, updateSettings } from './settings';
import type { Env, Settings } from './types';
import { normalizeDropInput } from './validate';

const MAX_BODY_BYTES = 12 * 1024 * 1024;
const DROPS_PREFIX = '/api/admin/drops/';

const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[];

function now(): number {
  return Math.floor(Date.now() / 1000);
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

async function handleSettingsPatch(request: Request, env: Env): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, 'invalid JSON');
  }
  if (!isPlainObject(body)) {
    return jsonError(400, 'body must be a JSON object');
  }

  const patch: Partial<Record<keyof Settings, unknown>> = {};
  for (const key of SETTING_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(body, key)) continue;
    if (parseFlag(body[key]) === null) {
      return jsonError(400, `invalid value for ${key}: expected 0, 1, true or false`);
    }
    patch[key] = body[key];
  }
  if (Object.keys(patch).length === 0) {
    return jsonError(400, `no known settings in body (expected ${SETTING_KEYS.join(', ')})`);
  }

  const settings = await updateSettings(env.DB, patch, now());
  return json({ settings });
}

function slugParam(raw: string): string | null {
  let slug: string;
  try {
    slug = decodeURIComponent(raw);
  } catch {
    return null;
  }
  return isValidSlug(slug) ? slug : null;
}

async function handleDropsList(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') return methodNotAllowed(['GET']);
  return json({ drops: await listDrops(env.DB) });
}

async function handleDropGet(env: Env, slug: string): Promise<Response> {
  const drop = await getDrop(env.DB, slug);
  if (!drop) return jsonError(404, 'not found');
  const bundle = resolveBundle({
    slug: drop.slug,
    title: drop.title,
    custom_markdown: drop.custom_markdown,
    files: drop.files,
  });
  return json({ drop: { ...drop, bundle } });
}

async function handleDropPut(request: Request, env: Env, slug: string): Promise<Response> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return jsonError(413, 'payload too large (limit is 12 MiB)');
  }

  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    return jsonError(413, 'payload too large (limit is 12 MiB)');
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return jsonError(400, 'invalid JSON');
  }

  const normalized = normalizeDropInput(body);
  if (!normalized.ok) return jsonError(400, normalized.error);

  await replaceDrop(env.DB, slug, normalized.value, now());
  const summary = await getDropSummary(env.DB, slug);
  if (!summary) return jsonError(500, 'internal error');
  return json({ drop: summary });
}

async function handleDrop(request: Request, env: Env, rawSlug: string): Promise<Response> {
  const slug = slugParam(rawSlug);
  if (slug === null) return jsonError(400, 'invalid slug');

  switch (request.method) {
    case 'GET':
      return handleDropGet(env, slug);
    case 'PUT':
      return handleDropPut(request, env, slug);
    case 'DELETE':
      return (await deleteDrop(env.DB, slug)) ? json({ ok: true }) : jsonError(404, 'not found');
    default:
      return methodNotAllowed(['GET', 'PUT', 'DELETE']);
  }
}

async function handlePullLogs(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method !== 'DELETE') return methodNotAllowed(['DELETE']);
  const raw = url.searchParams.get('slug');
  const slug = raw === null ? null : slugParam(raw);
  if (slug === null) return jsonError(400, 'a valid slug query parameter is required');
  return json({ deleted: await deletePullLogs(env.DB, slug) });
}

/**
 * Router for every `/api/admin/*` path. Authorization runs first, so unknown
 * paths and wrong methods are only revealed to callers holding the admin key.
 */
export async function handleAdmin(request: Request, env: Env, url: URL): Promise<Response> {
  const denied = checkAdmin(request, env);
  if (denied) return denied;

  switch (url.pathname) {
    case '/api/admin/session':
      if (request.method !== 'GET') return methodNotAllowed(['GET']);
      return json({ ok: true });

    case '/api/admin/settings':
      if (request.method === 'GET') {
        return json({ settings: await getSettings(env.DB) });
      }
      if (request.method === 'PATCH') {
        return handleSettingsPatch(request, env);
      }
      return methodNotAllowed(['GET', 'PATCH']);

    case '/api/admin/drops':
      return handleDropsList(request, env);

    case '/api/admin/pull-logs':
      return handlePullLogs(request, env, url);

    case '/api/admin/telemetry': {
      if (request.method !== 'GET') return methodNotAllowed(['GET']);
      const settings = await getSettings(env.DB);
      return json(await getTelemetry(env.DB, now(), modeFor(settings)));
    }

    default:
      if (url.pathname.startsWith(DROPS_PREFIX)) {
        return handleDrop(request, env, url.pathname.slice(DROPS_PREFIX.length));
      }
      return jsonError(404, 'not found');
  }
}
