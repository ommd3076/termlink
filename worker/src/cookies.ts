// Cookie names and helpers for the passkey session. Only the Cookie request header
// is parsed by hand; Set-Cookie values are built here so every cookie carries the
// same attributes.

export const SESSION_COOKIE = 'tl_session';
export const CHALLENGE_COOKIE = 'tl_chal';

export const SESSION_MAX_AGE_SECONDS = 30 * 86400;
export const CHALLENGE_MAX_AGE_SECONDS = 5 * 60;

/**
 * Parses a Cookie request header into a name -> value map. The first occurrence of a
 * name wins, so a stale cookie set on a narrower path cannot override the current one.
 */
export function parseCookies(header: string | null): Map<string, string> {
  const out = new Map<string, string>();
  if (header === null || header.length === 0) return out;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const name = part.slice(0, eq).trim();
    if (name.length === 0 || out.has(name)) continue;
    out.set(name, part.slice(eq + 1).trim());
  }
  return out;
}

/** The value of one cookie from a request, or null when it is absent or empty. */
export function readCookie(request: Request, name: string): string | null {
  const value = parseCookies(request.headers.get('cookie')).get(name);
  return value === undefined || value.length === 0 ? null : value;
}

/**
 * Secure is set everywhere except plain http://localhost, so local development
 * works without HTTPS while the live site never sends the cookie over HTTP.
 */
export function isSecureContext(url: URL): boolean {
  return !(url.protocol === 'http:' && url.hostname === 'localhost');
}

interface CookieOptions {
  path: string;
  maxAge: number;
  secure: boolean;
}

function serialize(name: string, value: string, opts: CookieOptions): string {
  const parts = [`${name}=${value}`, `Path=${opts.path}`, `Max-Age=${opts.maxAge}`, 'HttpOnly', 'SameSite=Lax'];
  if (opts.secure) parts.push('Secure');
  return parts.join('; ');
}

/** Set-Cookie for the signed-in session token. Lives 30 days. */
export function sessionSetCookie(url: URL, token: string): string {
  return serialize(SESSION_COOKIE, token, { path: '/', maxAge: SESSION_MAX_AGE_SECONDS, secure: isSecureContext(url) });
}

/** Set-Cookie that removes the session cookie. */
export function sessionClearCookie(url: URL): string {
  return serialize(SESSION_COOKIE, '', { path: '/', maxAge: 0, secure: isSecureContext(url) });
}

/** Set-Cookie for the WebAuthn ceremony id. Only the auth routes receive it, and it lives 5 minutes. */
export function challengeSetCookie(url: URL, id: string): string {
  return serialize(CHALLENGE_COOKIE, id, {
    path: '/api/auth',
    maxAge: CHALLENGE_MAX_AGE_SECONDS,
    secure: isSecureContext(url),
  });
}

/** Set-Cookie that removes the ceremony cookie once it has been used. */
export function challengeClearCookie(url: URL): string {
  return serialize(CHALLENGE_COOKIE, '', { path: '/api/auth', maxAge: 0, secure: isSecureContext(url) });
}
