import { describe, it, expect } from 'vitest';
import { matchRoute } from '../src/index';

describe('matchRoute (GET)', () => {
  const cases: [string, ReturnType<typeof matchRoute>][] = [
    ['/', { kind: 'root' }],
    ['/smoke-test', { kind: 'ps-pull', slug: 'smoke-test' }],
    ['/12', { kind: 'ps-pull', slug: '12' }],
    ['/smoke-test/sh', { kind: 'sh-pull', slug: 'smoke-test' }],
    ['/smoke-test/md', { kind: 'md', slug: 'smoke-test' }],
    ['/assets/x.js', { kind: 'asset' }],
    ['/assets/index-abc.js', { kind: 'asset' }],
    ['/favicon.svg', { kind: 'asset' }],
    ['/api/admin/session', { kind: 'api' }],
    ['/api/public/drops', { kind: 'api' }],
    ['/api', { kind: 'api' }],
    ['/Bad', { kind: 'ps-pull', slug: 'bad' }],
    ['/K7Q2MX', { kind: 'ps-pull', slug: 'k7q2mx' }],
    ['/482/SH', { kind: 'asset' }],
    ['/482/Sh', { kind: 'asset' }],
    ['/Smoke_Test', { kind: 'asset' }],
    ['/API', { kind: 'asset' }],
    ['/Assets', { kind: 'asset' }],
    ['/a/b/c', { kind: 'asset' }],
    ['/assets', { kind: 'asset' }],
    ['/sh', { kind: 'asset' }],
    ['/smoke-test/', { kind: 'asset' }],
    ['/index.html', { kind: 'asset' }],
  ];

  for (const [path, expected] of cases) {
    it(`${path} -> ${expected.kind}`, () => {
      expect(matchRoute('GET', path)).toEqual(expected);
    });
  }

  it('treats HEAD like GET on script routes', () => {
    expect(matchRoute('HEAD', '/smoke-test')).toEqual({ kind: 'ps-pull', slug: 'smoke-test' });
    expect(matchRoute('HEAD', '/')).toEqual({ kind: 'root' });
  });
});

describe('matchRoute (other methods)', () => {
  it('answers 405 on script and markdown routes', () => {
    expect(matchRoute('POST', '/smoke-test')).toEqual({ kind: 'method-not-allowed' });
    expect(matchRoute('PUT', '/smoke-test/sh')).toEqual({ kind: 'method-not-allowed' });
    expect(matchRoute('DELETE', '/smoke-test/md')).toEqual({ kind: 'method-not-allowed' });
    expect(matchRoute('POST', '/')).toEqual({ kind: 'method-not-allowed' });
  });

  it('leaves non-GET requests to static paths and the API alone', () => {
    expect(matchRoute('POST', '/assets/x.js')).toEqual({ kind: 'asset' });
    expect(matchRoute('PUT', '/api/admin/drops/smoke-test')).toEqual({ kind: 'api' });
  });
});

describe('matchRoute (typed codes)', () => {
  it('lowercases a typed code so any letter case reaches the drop', () => {
    expect(matchRoute('GET', '/K7Q2MX')).toEqual({ kind: 'ps-pull', slug: 'k7q2mx' });
    expect(matchRoute('GET', '/Smoke-Test/MD')).toEqual({ kind: 'asset' });
    expect(matchRoute('GET', '/Smoke-Test/md')).toEqual({ kind: 'md', slug: 'smoke-test' });
  });

  it('still sends reserved names to the static assets in any case', () => {
    expect(matchRoute('GET', '/Admin')).toEqual({ kind: 'asset' });
    expect(matchRoute('GET', '/SH')).toEqual({ kind: 'asset' });
  });
});
