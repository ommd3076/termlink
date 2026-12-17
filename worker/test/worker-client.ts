// Drives the real Worker entry point against a test D1, with cookies and origins set
// the way a browser would send them. Shared by the account and signed-in tests.

import { expect } from 'vitest';
import worker from '../src/index';
import type { Env } from '../src/types';
import type { TestD1 } from './d1-sqlite';
import type { SoftwareAuthenticator } from './software-authenticator';

export const ORIGIN = 'https://termlink.example';

export const testCtx = (): ExecutionContext =>
  ({ waitUntil: () => undefined, passThroughOnException: () => undefined }) as unknown as ExecutionContext;

export interface CallOptions {
  body?: unknown;
  /** Raw Cookie header value. */
  cookie?: string;
  /** Origin header. Defaults to this site; null sends none. */
  origin?: string | null;
  /** Site the request is for. Defaults to ORIGIN. */
  base?: string;
  headers?: Record<string, string>;
}

export interface WorkerClient {
  env(extra?: Partial<Env>): Env;
  call(method: string, path: string, opts?: CallOptions): Promise<Response>;
  /** Registers a passkey under `name`, returning the session cookie header and user id. */
  register(name: string, authn: SoftwareAuthenticator): Promise<{ cookie: string; userId: string }>;
  /** Signs in with `authn` using the given signature counter. Returns the raw response. */
  signIn(authn: SoftwareAuthenticator, signCount: number): Promise<Response>;
}

/** The value of one cookie set by a response, or null. */
export function setCookieValue(res: Response, name: string): string | null {
  for (const line of res.headers.getSetCookie()) {
    const [pair] = line.split(';');
    const eq = pair!.indexOf('=');
    if (pair!.slice(0, eq) === name) return pair!.slice(eq + 1);
  }
  return null;
}

/** The full Set-Cookie line for one cookie, or undefined. */
export function setCookieLine(res: Response, name: string): string | undefined {
  return res.headers.getSetCookie().find((l) => l.startsWith(`${name}=`));
}

export function createWorkerClient(t: TestD1): WorkerClient {
  const env = (extra: Partial<Env> = {}): Env =>
    ({
      DB: t.binding,
      ASSETS: {} as Fetcher,
      ADMIN_KEY: 'k',
      TURNSTILE_BYPASS: '1',
      ...extra,
    }) as Env;

  const call = async (method: string, path: string, opts: CallOptions = {}): Promise<Response> => {
    const headers: Record<string, string> = { 'cf-connecting-ip': '198.51.100.9', ...opts.headers };
    if (opts.origin !== null) headers.origin = opts.origin ?? ORIGIN;
    if (opts.cookie) headers.cookie = opts.cookie;
    if (opts.body !== undefined) headers['content-type'] = 'application/json';
    const init: RequestInit = { method, headers };
    if (opts.body !== undefined) init.body = typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body);
    return worker.fetch(new Request(`${opts.base ?? ORIGIN}${path}`, init) as Parameters<typeof worker.fetch>[0], env(), testCtx());
  };

  const register = async (name: string, authn: SoftwareAuthenticator) => {
    const opts = await call('POST', '/api/auth/register/options', { body: { display_name: name } });
    expect(opts.status).toBe(200);
    const options = (await opts.json()) as { challenge: string };
    const credential = await authn.register({ challenge: options.challenge, rpId: 'termlink.example', origin: ORIGIN });
    const verify = await call('POST', '/api/auth/register/verify', {
      body: credential,
      cookie: `tl_chal=${setCookieValue(opts, 'tl_chal')}`,
    });
    expect(verify.status).toBe(200);
    const body = (await verify.json()) as { user: { id: string } };
    return { cookie: `tl_session=${setCookieValue(verify, 'tl_session')}`, userId: body.user.id };
  };

  const signIn = async (authn: SoftwareAuthenticator, signCount: number) => {
    const opts = await call('POST', '/api/auth/login/options');
    const options = (await opts.json()) as { challenge: string };
    const assertion = await authn.assert({ challenge: options.challenge, rpId: 'termlink.example', origin: ORIGIN, signCount });
    return call('POST', '/api/auth/login/verify', { body: assertion, cookie: `tl_chal=${setCookieValue(opts, 'tl_chal')}` });
  };

  return { env, call, register, signIn };
}
