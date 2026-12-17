import { describe, expect, it } from 'vitest';
import { parseRoute, titleForRoute } from './route';

describe('parseRoute', () => {
  it('maps /app and /admin to their screens, including sub paths', () => {
    expect(parseRoute('/app')).toEqual({ kind: 'app' });
    expect(parseRoute('/app/')).toEqual({ kind: 'app' });
    expect(parseRoute('/app/anything')).toEqual({ kind: 'app' });
    expect(parseRoute('/admin')).toEqual({ kind: 'admin' });
    expect(parseRoute('/admin/drops')).toEqual({ kind: 'admin' });
    expect(parseRoute('/app.html')).toEqual({ kind: 'app' });
    expect(parseRoute('/admin.html')).toEqual({ kind: 'admin' });
  });

  it('reads a numeric drop code from a single path segment', () => {
    expect(parseRoute('/1234567')).toEqual({ kind: 'drop', code: '1234567' });
    expect(parseRoute('/482/')).toEqual({ kind: 'drop', code: '482' });
  });

  it('treats everything else as not found', () => {
    expect(parseRoute('/')).toEqual({ kind: 'notFound' });
    expect(parseRoute('')).toEqual({ kind: 'notFound' });
    expect(parseRoute('/apps')).toEqual({ kind: 'notFound' });
    expect(parseRoute('/my-drop')).toEqual({ kind: 'notFound' });
    expect(parseRoute('/123/sh')).toEqual({ kind: 'notFound' });
    expect(parseRoute('/administrator')).toEqual({ kind: 'notFound' });
  });
});

describe('titleForRoute', () => {
  it('sets a title per screen', () => {
    expect(titleForRoute({ kind: 'app' })).toBe('Your drops · Termlink');
    expect(titleForRoute({ kind: 'admin' })).toBe('Admin · Termlink');
    expect(titleForRoute({ kind: 'drop', code: '4821' })).toBe('4821 · Termlink');
    expect(titleForRoute({ kind: 'notFound' })).toBe('Termlink');
  });
});
