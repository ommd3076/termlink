import { describe, it, expect } from 'vitest';
import {
  challengeClearCookie,
  challengeSetCookie,
  isSecureContext,
  parseCookies,
  readCookie,
  sessionClearCookie,
  sessionSetCookie,
} from '../src/cookies';
import { checkSameOrigin, checkSessionOrigin } from '../src/auth';

describe('parseCookies', () => {
  it('reads several cookies and trims the spaces around them', () => {
    const jar = parseCookies('a=1;   tl_session=abc_-XYZ ;b=two');
    expect(jar.get('a')).toBe('1');
    expect(jar.get('tl_session')).toBe('abc_-XYZ');
    expect(jar.get('b')).toBe('two');
  });

  it('keeps everything after the first equals sign', () => {
    expect(parseCookies('token=abc==def').get('token')).toBe('abc==def');
  });

  it('keeps the first value when a name repeats', () => {
    expect(parseCookies('tl_session=current; tl_session=stale').get('tl_session')).toBe('current');
  });

  it('ignores empty names, segments without an equals sign and a missing header', () => {
    expect([...parseCookies('=x; loose; ok=1')]).toEqual([['ok', '1']]);
    expect(parseCookies(null).size).toBe(0);
    expect(parseCookies('').size).toBe(0);
  });

  it('readCookie treats an empty value as absent', () => {
    const request = new Request('https://termlink.example/', { headers: { cookie: 'tl_session=; other=1' } });
    expect(readCookie(request, 'tl_session')).toBeNull();
    expect(readCookie(request, 'other')).toBe('1');
  });
});

describe('cookie attributes', () => {
  const live = new URL('https://termlink.example/api/auth/login/verify');
  const local = new URL('http://localhost:8787/api/auth/login/verify');

  it('session cookie is HttpOnly, SameSite=Lax, Path=/, 30 days, and Secure on the live site', () => {
    const line = sessionSetCookie(live, 'token');
    expect(line).toBe('tl_session=token; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax; Secure');
  });

  it('drops Secure only on http://localhost', () => {
    expect(isSecureContext(local)).toBe(false);
    expect(isSecureContext(live)).toBe(true);
    expect(sessionSetCookie(local, 'token')).not.toMatch(/Secure/);
    expect(isSecureContext(new URL('http://termlink.example/'))).toBe(true);
  });

  it('clears the session and challenge cookies with Max-Age=0', () => {
    expect(sessionClearCookie(live)).toMatch(/^tl_session=; Path=\/; Max-Age=0; HttpOnly/);
    expect(challengeClearCookie(live)).toMatch(/^tl_chal=; Path=\/api\/auth; Max-Age=0/);
  });

  it('scopes the challenge cookie to the auth routes for five minutes', () => {
    expect(challengeSetCookie(live, 'abc')).toBe(
      'tl_chal=abc; Path=/api/auth; Max-Age=300; HttpOnly; SameSite=Lax; Secure',
    );
  });
});

describe('same-site origin checks', () => {
  const url = new URL('https://termlink.example/api/drops');

  it('checkSameOrigin accepts only the site origin', () => {
    const ok = new Request(url, { method: 'POST', headers: { origin: 'https://termlink.example' } });
    const other = new Request(url, { method: 'POST', headers: { origin: 'https://evil.example' } });
    const none = new Request(url, { method: 'POST' });
    expect(checkSameOrigin(ok, url)).toBeNull();
    expect(checkSameOrigin(other, url)?.status).toBe(403);
    expect(checkSameOrigin(none, url)?.status).toBe(403);
  });

  it('checkSessionOrigin only applies to requests that carry the session cookie', () => {
    const guest = new Request(url, { method: 'DELETE' });
    const signedIn = new Request(url, { method: 'DELETE', headers: { cookie: 'tl_session=abc' } });
    expect(checkSessionOrigin(guest, url)).toBeNull();
    expect(checkSessionOrigin(signedIn, url)?.status).toBe(403);
  });
});
