import { checkAdmin } from './auth';
import { jsonError, json, methodNotAllowed } from './http';
import { DEFAULT_SETTINGS, getSettings, parseFlag, updateSettings } from './settings';
import type { Env, Settings } from './types';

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

    default:
      return jsonError(404, 'not found');
  }
}
