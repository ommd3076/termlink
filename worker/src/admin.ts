import { checkAdmin } from './auth';
import { CODE_RE, generateUniqueCode } from './codes';
import { deletePullLogs, getDropSummary, getTelemetry, listDrops } from './db';
import { jsonError, json, methodNotAllowed } from './http';
import { resolveBundle } from './markdown';
import { isValidSlug } from './sanitize';
import { budget } from './usage';
import { DEFAULT_SETTINGS, getSettings, modeFor, parseFlag, updateSettings } from './settings';
import { deleteDrop, deleteReport, listReports, readDrop, replaceDrop, slugExists, updateDropFlags } from './store';
import type { Env, Settings } from './types';
import { normalizeDropInput } from './validate';

const MAX_BODY_BYTES = 12 * 1024 * 1024;
const DROPS_PREFIX = '/api/admin/drops/';
const REPORTS_PREFIX = '/api/admin/reports/';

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

async function handleDropsList(env: Env): Promise<Response> {
  return json({ drops: await listDrops(env.DB) });
}

async function handleDropGet(env: Env, slug: string): Promise<Response> {
  const drop = await readDrop(env, slug);
  if (!drop) return jsonError(404, 'not found');
  const bundle = resolveBundle({
    slug: drop.slug,
    title: drop.title,
    custom_markdown: drop.custom_markdown,
    files: drop.files,
  });
  return json({ drop: { ...drop, bundle } });
}

type BodyResult = { ok: true; body: unknown } | { ok: false; response: Response };

/** Reads a JSON request body under the 12 MiB cap. */
async function readJsonBody(request: Request): Promise<BodyResult> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return { ok: false, response: jsonError(413, 'payload too large (limit is 12 MiB)') };
  }

  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    return { ok: false, response: jsonError(413, 'payload too large (limit is 12 MiB)') };
  }

  try {
    return { ok: true, body: JSON.parse(raw) };
  } catch {
    return { ok: false, response: jsonError(400, 'invalid JSON') };
  }
}

async function handleDropPut(request: Request, env: Env, slug: string): Promise<Response> {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const normalized = normalizeDropInput(parsed.body);
  if (!normalized.ok) return jsonError(400, normalized.error);

  await replaceDrop(env, slug, normalized.value, now());
  const summary = await getDropSummary(env.DB, slug);
  if (!summary) return jsonError(500, 'internal error');
  return json({ drop: summary });
}

/**
 * POST /api/admin/drops. Creates a drop from the PUT body plus an optional
 * `slug`. Without one the server issues an unused code; with one the slug must
 * be valid and not already taken. Responds 201 with the new summary.
 */
async function handleDropCreate(request: Request, env: Env): Promise<Response> {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const requested = isPlainObject(body) ? body.slug : undefined;
  let slug: string | null = null;
  if (requested !== undefined && requested !== null && requested !== '') {
    if (typeof requested !== 'string') return jsonError(400, 'slug must be a string');
    if (/^[0-9]+$/.test(requested) && !CODE_RE.test(requested)) {
      return jsonError(400, 'codes are 3–8 digits, no leading zero');
    }
    if (!isValidSlug(requested)) return jsonError(400, 'invalid slug');
    slug = requested;
  }

  const normalized = normalizeDropInput(body);
  if (!normalized.ok) return jsonError(400, normalized.error);

  if (slug !== null) {
    if (await slugExists(env.DB, slug)) return jsonError(409, `code "${slug}" is already taken`);
  } else {
    slug = await generateUniqueCode(env.DB);
  }

  await replaceDrop(env, slug, normalized.value, now());
  const summary = await getDropSummary(env.DB, slug);
  if (!summary) return jsonError(500, 'internal error');
  return json({ drop: summary }, { status: 201 });
}

const FLAG_KEYS = ['keep_forever', 'hidden'] as const;

/**
 * PATCH /api/admin/drops/:code with `keep_forever` and/or `hidden` booleans. Any
 * other key is ignored, so the body cannot change content or ownership.
 */
async function handleDropPatch(request: Request, env: Env, slug: string): Promise<Response> {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;
  if (!isPlainObject(body)) return jsonError(400, 'body must be a JSON object');

  const patch: { keep_forever?: boolean; hidden?: boolean } = {};
  for (const key of FLAG_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(body, key)) continue;
    const flag = parseFlag(body[key]);
    if (flag === null) return jsonError(400, `invalid value for ${key}: expected true or false`);
    patch[key] = flag === '1';
  }
  if (Object.keys(patch).length === 0) {
    return jsonError(400, `expected ${FLAG_KEYS.join(' and/or ')} in the body`);
  }

  if (!(await updateDropFlags(env.DB, slug, patch, now()))) return jsonError(404, 'not found');
  const summary = await getDropSummary(env.DB, slug);
  if (!summary) return jsonError(404, 'not found');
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
    case 'PATCH':
      return handleDropPatch(request, env, slug);
    case 'DELETE':
      return (await deleteDrop(env, slug)) ? json({ ok: true }) : jsonError(404, 'not found');
    default:
      return methodNotAllowed(['GET', 'PUT', 'PATCH', 'DELETE']);
  }
}

async function handleReports(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') return methodNotAllowed(['GET']);
  return json({ reports: await listReports(env.DB) });
}

/** DELETE /api/admin/reports/:id dismisses one report. */
async function handleReportDelete(request: Request, env: Env, rawId: string): Promise<Response> {
  if (request.method !== 'DELETE') return methodNotAllowed(['DELETE']);
  if (!/^[1-9][0-9]{0,15}$/.test(rawId)) return jsonError(400, 'invalid report id');
  return (await deleteReport(env.DB, Number(rawId))) ? json({ ok: true }) : jsonError(404, 'not found');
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

    case '/api/admin/codes/new':
      if (request.method !== 'GET') return methodNotAllowed(['GET']);
      return json({ code: await generateUniqueCode(env.DB) });

    case '/api/admin/drops':
      if (request.method === 'GET') return handleDropsList(env);
      if (request.method === 'POST') return handleDropCreate(request, env);
      return methodNotAllowed(['GET', 'POST']);

    case '/api/admin/pull-logs':
      return handlePullLogs(request, env, url);

    case '/api/admin/telemetry': {
      if (request.method !== 'GET') return methodNotAllowed(['GET']);
      const settings = await getSettings(env.DB);
      return json(await getTelemetry(env.DB, now(), modeFor(settings)));
    }

    case '/api/admin/reports':
      return handleReports(request, env);

    case '/api/admin/usage':
      if (request.method !== 'GET') return methodNotAllowed(['GET']);
      return json(await budget(env));

    default:
      if (url.pathname.startsWith(DROPS_PREFIX)) {
        return handleDrop(request, env, url.pathname.slice(DROPS_PREFIX.length));
      }
      if (url.pathname.startsWith(REPORTS_PREFIX)) {
        return handleReportDelete(request, env, url.pathname.slice(REPORTS_PREFIX.length));
      }
      return jsonError(404, 'not found');
  }
}
