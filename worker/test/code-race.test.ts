import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { handleDrops, RESERVE_ATTEMPTS } from '../src/drops';
import { reserveDrop, releaseReservation } from '../src/store';
import { b64ToUtf8 } from '../src/base64';
import { resetUsageState } from '../src/usage';
import { createTestD1, MAIN_MIGRATIONS_DIR, type TestD1 } from './d1-sqlite';
import type { Env } from '../src/types';

const ORIGIN = 'https://termlink.example';
const URL_BASE = `${ORIGIN}/api/drops`;

let t: TestD1;

beforeEach(() => {
  resetUsageState();
  t = createTestD1();
  t.migrate(MAIN_MIGRATIONS_DIR);
});

afterEach(() => t.close());

const env = (): Env => ({ DB: t.binding, ASSETS: {} as Fetcher, ADMIN_KEY: 'k', TURNSTILE_BYPASS: '1' }) as Env;
const ctx = { waitUntil: () => undefined } as unknown as ExecutionContext;

function upload(text: string, random: () => number): Promise<Response> {
  const request = new Request(URL_BASE, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: ORIGIN, 'cf-connecting-ip': '198.51.100.7' },
    body: JSON.stringify({ title: text, files: [{ path: 'note.txt', content: text }], turnstile_token: 't' }),
  });
  return handleDrops(request, env(), ctx, new URL(URL_BASE), { random });
}

/** Random draws from a fixed list, then a constant. Every value is a raw 32-bit draw. */
function scripted(...values: number[]): () => number {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)] ?? 0;
}

describe('public code reservation', () => {
  it('gives two concurrent uploads that draw the same code different codes and keeps both files', async () => {
    // Both uploads draw 0 first, which is the code 1000000. The second INSERT must lose and redraw.
    const random = scripted(0, 0, 1);
    const [a, b] = await Promise.all([upload('first upload', random), upload('second upload', random)]);
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
    const codeA = ((await a.json()) as { code: string }).code;
    const codeB = ((await b.json()) as { code: string }).code;
    expect(new Set([codeA, codeB]).size).toBe(2);
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM drops').get()).toEqual({ n: 2 });

    const contentOf = (code: string) =>
      (t.sqlite.prepare('SELECT content_b64 FROM drop_files WHERE drop_slug = ?').get(code) as { content_b64: string })
        .content_b64;
    expect(b64ToUtf8(contentOf(codeA))).toBe('first upload');
    expect(b64ToUtf8(contentOf(codeB))).toBe('second upload');
  });

  it('redraws after a taken code and refuses with 503 when every draw is taken', async () => {
    // Every draw is 0, so every attempt is the code 1000000. Pre-claim it.
    t.sqlite.exec(`INSERT INTO drops (slug, title, tags, updated_at, owner_kind, created_at) VALUES ('1000000', 'Taken', '', 1, 'guest', 1)`);
    const res = await upload('blocked', scripted(0));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ error: 'busy' });
    expect(t.sqlite.prepare('SELECT title FROM drops WHERE slug = ?').get('1000000')).toEqual({ title: 'Taken' });
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM drop_files').get()).toEqual({ n: 0 });
    expect(RESERVE_ATTEMPTS).toBe(6);
  });

  it('never exposes a reserved code as a drop before its files are published', async () => {
    expect(await reserveDrop(t.binding, '1234567', { owner: 'guest', ownerId: null, deleteTokenHash: null }, 100)).toBe(true);
    const row = t.sqlite.prepare('SELECT hidden, total_bytes FROM drops WHERE slug = ?').get('1234567') as {
      hidden: number;
      total_bytes: number;
    };
    expect(row).toEqual({ hidden: 1, total_bytes: 0 });
    // A second reservation of the same slug is refused, not overwritten.
    expect(await reserveDrop(t.binding, '1234567', { owner: 'user', ownerId: 'u', deleteTokenHash: null }, 200)).toBe(false);
    expect(t.sqlite.prepare('SELECT owner_kind FROM drops WHERE slug = ?').get('1234567')).toEqual({ owner_kind: 'guest' });
  });

  it('releases an unpublished reservation but never a published drop', async () => {
    await reserveDrop(t.binding, '1234567', { owner: 'guest', ownerId: null, deleteTokenHash: null }, 100);
    await releaseReservation(t.binding, '1234567');
    expect(t.sqlite.prepare('SELECT COUNT(*) AS n FROM drops').get()).toEqual({ n: 0 });

    t.sqlite.exec(`INSERT INTO drops (slug, title, tags, updated_at, owner_kind, created_at, total_bytes, file_count)
      VALUES ('7654321', 'Live', '', 1, 'guest', 1, 5, 1)`);
    await releaseReservation(t.binding, '7654321');
    expect(t.sqlite.prepare('SELECT title FROM drops WHERE slug = ?').get('7654321')).toEqual({ title: 'Live' });
  });
});
