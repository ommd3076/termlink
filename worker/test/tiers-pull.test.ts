import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { utf8ToB64 } from '../src/base64';
import { listPublicDrops } from '../src/db';
import { expiresInHours, preparePull } from '../src/pull';
import { handleMd, handlePsMenu, handlePsPull, handleShMenu, handleShPull } from '../src/pulls';
import { replaceDrop } from '../src/store';
import { createTestD1, MAIN_MIGRATIONS_DIR, type TestD1 } from './d1-sqlite';
import type { Env, OwnerKind } from '../src/types';

const ORIGIN = 'https://termlink.example';
const ctx = { waitUntil: () => undefined } as unknown as ExecutionContext;
let t: TestD1;
let env: Env;

beforeEach(() => {
  t = createTestD1();
  t.migrate(MAIN_MIGRATIONS_DIR);
  env = { DB: t.binding, ASSETS: {} as Fetcher, ADMIN_KEY: 'k' } as Env;
});
afterEach(() => t.close());

/** Seeds use the real clock: the pull path reads the same clock for expiry. */
const now = (): number => Math.floor(Date.now() / 1000);

async function drop(slug: string, title: string, owner: OwnerKind, keepForever = false) {
  const content = `// ${title}\n`;
  await replaceDrop(
    env,
    slug,
    {
      title,
      tags: '',
      custom_markdown: null,
      files: [{ filename: 'app.js', content_b64: utf8ToB64(content), size_bytes: content.length, is_binary: 0 }],
    },
    now(),
    { owner },
  );
  if (keepForever) t.sqlite.prepare('UPDATE drops SET keep_forever = 1, expires_at = NULL WHERE slug = ?').run(slug);
}

async function seed() {
  await drop('2026001', 'Admin tool', 'admin');
  await drop('1234567', 'Guest scratch', 'guest');
  await drop('7654321', 'User notes', 'user');
}

describe('listings never expose guest or user drops', () => {
  it('listPublicDrops returns admin drops only', async () => {
    await seed();
    const slugs = (await listPublicDrops(t.binding, now())).map((d) => d.slug);
    expect(slugs).toEqual(['2026001']);
  });

  it('the PowerShell and sh menus omit guest and user titles', async () => {
    await seed();
    const ps = await (await handlePsMenu(env, ORIGIN)).text();
    const sh = await (await handleShMenu(env, ORIGIN)).text();
    for (const body of [ps, sh]) {
      expect(body).toContain('Admin tool');
      expect(body).not.toContain('Guest scratch');
      expect(body).not.toContain('User notes');
      expect(body).not.toContain('1234567');
    }
  });
});

describe('direct pulls work for every tier', () => {
  it('serves a guest drop by code with its expiry', async () => {
    await seed();
    const res = await preparePull(env, '1234567', undefined);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.payload.expires_in_hours).toBe(24);
  });

  it('serves a guest drop as markdown and as a PowerShell script', async () => {
    await seed();
    expect((await handleMd(env, ctx, '1234567')).status).toBe(200);
    const ps = await handlePsPull(env, ctx, '1234567', ORIGIN);
    expect(ps.status).toBe(200);
    expect(await ps.text()).toContain('Expires in 24h');
  });

  it('the sh banner shows the expiry for expiring drops and nothing for kept drops', async () => {
    await drop('2026002', 'Kept', 'admin', true);
    await drop('2026003', 'Temporary', 'admin');
    const kept = await handleShPull(env, ctx, '2026002', ORIGIN);
    expect(await kept.text()).not.toContain('Expires in');
    const temp = await handleShPull(env, ctx, '2026003', ORIGIN);
    expect(await temp.text()).toContain('Expires in 480h');
  });
});

describe('expiresInHours', () => {
  it('rounds up and never drops below one hour', () => {
    const base = 1_800_000_000;
    expect(expiresInHours(base + 3600, base)).toBe(1);
    expect(expiresInHours(base + 3601, base)).toBe(2);
    expect(expiresInHours(base + 60, base)).toBe(1);
  });
});
