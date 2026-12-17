import type { MyDrop, PublicDrop, SessionUser } from './publicTypes';

/** An error from the public API. `message` is safe to show to the person. */
export class PublicApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'PublicApiError';
    this.status = status;
  }
}

const FALLBACK = 'Something went wrong. Try again.';

interface ErrorBody {
  error?: unknown;
  message?: unknown;
}

/** Empty or non-JSON bodies read as null. */
async function readJson(res: Response): Promise<ErrorBody | null> {
  try {
    return (await res.json()) as ErrorBody;
  } catch {
    return null;
  }
}

async function call<T>(
  method: string,
  path: string,
  options: { body?: unknown; headers?: Record<string, string> } = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', ...options.headers };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new PublicApiError(0, 'Could not reach Termlink. Check your connection.');
  }

  if (res.status === 204) return undefined as T;

  const data = await readJson(res);
  if (!res.ok) {
    const message =
      typeof data?.message === 'string' && data.message
        ? data.message
        : res.status === 429
          ? 'Too many requests. Wait a moment and try again.'
          : FALLBACK;
    throw new PublicApiError(res.status, message);
  }
  return data as T;
}

export function getDrop(code: string): Promise<PublicDrop> {
  return call<PublicDrop>('GET', `/api/drops/${encodeURIComponent(code)}`);
}

export async function reportDrop(code: string, reason: string): Promise<void> {
  await call<unknown>('POST', `/api/drops/${encodeURIComponent(code)}/report`, { body: { reason } });
}

/** Guests pass their delete token. Signed-in owners rely on the session cookie. */
export async function deleteDrop(code: string, deleteToken?: string): Promise<void> {
  await call<unknown>('DELETE', `/api/drops/${encodeURIComponent(code)}`, {
    headers: deleteToken ? { 'X-Delete-Token': deleteToken } : {},
  });
}

export async function getMe(): Promise<SessionUser | null> {
  const r = await call<{ user: SessionUser | null }>('GET', '/api/me');
  return r.user ?? null;
}

export async function getMyDrops(): Promise<MyDrop[]> {
  const r = await call<{ drops: MyDrop[] }>('GET', '/api/me/drops');
  return r.drops;
}

// Passkey (WebAuthn) endpoints. Options come back as JSON for @simplewebauthn/browser;
// verify takes the credential JSON the browser produced.

/** Accepts either the bare options object or one wrapped in `optionsJSON`. */
export function unwrapOptions<T>(body: unknown): T {
  if (body && typeof body === 'object' && 'optionsJSON' in body) {
    return (body as { optionsJSON: T }).optionsJSON;
  }
  return body as T;
}

export async function registerOptions(displayName: string): Promise<unknown> {
  return call<unknown>('POST', '/api/auth/register/options', { body: { display_name: displayName } });
}

export async function registerVerify(credential: unknown): Promise<void> {
  await call<unknown>('POST', '/api/auth/register/verify', { body: credential });
}

export async function loginOptions(): Promise<unknown> {
  return call<unknown>('POST', '/api/auth/login/options');
}

export async function loginVerify(credential: unknown): Promise<void> {
  await call<unknown>('POST', '/api/auth/login/verify', { body: credential });
}

export async function logout(): Promise<void> {
  await call<unknown>('POST', '/api/auth/logout');
}
