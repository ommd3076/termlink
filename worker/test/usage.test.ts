import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import worker from '../src/index';
import {
  BUDGET_CACHE_MS,
  budget,
  CAPACITY_MESSAGE,
  flushUsage,
  pullCapacityResponse,
  recordUsage,
  resetUsageState,
  uploadCapacityResponse,
} from '../src/usage';
import { createTestD1, MAIN_MIGRATIONS_DIR, type TestD1 } from './d1-sqlite';
import type { Env } from '../src/types';

const DAY_MS = Date.UTC(2026, 11, 18, 10, 0, 0);
const NOON = DAY_MS;

let t: TestD1;

beforeEach(() => {
  resetUsageState();
  t = createTestD1();
  t.migrate(MAIN_MIGRATIONS_DIR);
});

afterEach(() => {
  t.close();
});

function setUsage(day: string, metric: string, value: number): void {
  t.sqlite.prepare('INSERT INTO usage_daily (day, metric, value) VALUES (?, ?, ?) ON CONFLICT(day, metric) DO UPDATE SET value = excluded.value').run(day, metric, value);
}

function setStorage(bytes: number): void {
  t.sqlite.prepare('UPDATE shards SET bytes = ? WHERE idx = 0').run(bytes);
}

/** The UTC day the Worker writes to for the current clock. */
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function fakeCtx() {
  const waits: Promise<unknown>[] = [];
  const ctx = { waitUntil: (p: Promise<unknown>) => void waits.push(p) } as unknown as ExecutionContext;
  return { ctx, waits };
}

function readUsage(day: string): Record<string, number> {
  const rows = t.sqlite.prepare('SELECT metric, value FROM usage_daily WHERE day = ?').all(day) as { metric: string; value: number }[];
  return Object.fromEntries(rows.map((r) => [r.metric, Number(r.value)]));
}

describe('flushUsage', () => {
  it('upserts pending counts into the UTC day row and adds to earlier flushes', async () => {
    const { ctx, waits } = fakeCtx();
    // The first call flushes at once (its snapshot is taken synchronously); the second waits for the next flush.
    recordUsage({ DB: t.binding }, ctx, { worker_requests: 2, d1_reads: 5 }, NOON);
    recordUsage({ DB: t.binding }, ctx, { d1_writes: 1 }, NOON + 1000);
    await Promise.all(waits);
    expect(await flushUsage(t.binding, NOON)).toBe(1);
    expect(readUsage('2026-12-18')).toEqual({ worker_requests: 2, d1_reads: 5, d1_writes: 1 });

    recordUsage({ DB: t.binding }, ctx, { worker_requests: 1 }, NOON + 60_000);
    await flushUsage(t.binding, NOON + 60_000);
    expect(readUsage('2026-12-18').worker_requests).toBe(3);
  });

  it('writes nothing when nothing is pending', async () => {
    expect(await flushUsage(t.binding, NOON)).toBe(0);
    expect(readUsage('2026-12-18')).toEqual({});
  });
});

describe('recordUsage scheduling', () => {
  it('schedules at most one flush per 30 seconds per isolate', async () => {
    const { ctx, waits } = fakeCtx();
    recordUsage({ DB: t.binding }, ctx, { worker_requests: 1 }, NOON);
    recordUsage({ DB: t.binding }, ctx, { worker_requests: 1 }, NOON + 10_000);
    recordUsage({ DB: t.binding }, ctx, { worker_requests: 1 }, NOON + 29_999);
    expect(waits).toHaveLength(1);
    recordUsage({ DB: t.binding }, ctx, { worker_requests: 1 }, NOON + 30_000);
    expect(waits).toHaveLength(2);
    await Promise.all(waits);
  });
});

describe('budget levels', () => {
  it('reports ok with little usage', async () => {
    const b = await budget({ DB: t.binding }, NOON);
    expect(b.level).toBe('ok');
    expect(b.metrics.worker_requests).toEqual({ used: 0, cap: 80_000, limit: 100_000 });
    expect(b.metrics.d1_reads).toEqual({ used: 0, cap: 4_000_000, limit: 5_000_000 });
    expect(b.metrics.storage_bytes.limit).toBe(500 * 1024 * 1024);
    expect(b.day).toBe('2026-12-18');
  });

  it('warns at 70% of a free limit and brakes at the 80% cap', async () => {
    setUsage('2026-12-18', 'worker_requests', 70_000);
    expect((await budget({ DB: t.binding }, NOON)).level).toBe('warn');
    resetUsageState();
    setUsage('2026-12-18', 'worker_requests', 80_000);
    expect((await budget({ DB: t.binding }, NOON)).level).toBe('brake');
  });

  it('brakes on D1 reads and writes independently', async () => {
    setUsage('2026-12-18', 'd1_reads', 4_000_000);
    expect((await budget({ DB: t.binding }, NOON)).level).toBe('brake');
    resetUsageState();
    setUsage('2026-12-18', 'd1_reads', 0);
    setUsage('2026-12-18', 'd1_writes', 80_000);
    expect((await budget({ DB: t.binding }, NOON)).level).toBe('brake');
  });

  it('caps storage at 80% of 500 MB per content database, with a minimum of one', async () => {
    const cap1 = Math.floor(500 * 1024 * 1024 * 0.8);
    setStorage(cap1);
    expect((await budget({ DB: t.binding }, NOON)).level).toBe('brake');

    resetUsageState();
    setStorage(cap1);
    const withTwo = await budget({ DB: t.binding, CONTENT_1: t.binding, CONTENT_2: t.binding }, NOON);
    expect(withTwo.metrics.storage_bytes.limit).toBe(2 * 500 * 1024 * 1024);
    expect(withTwo.level).toBe('ok');
  });

  it('keeps the snapshot for 60 seconds per isolate', async () => {
    await budget({ DB: t.binding }, NOON);
    setUsage('2026-12-18', 'worker_requests', 90_000);
    expect((await budget({ DB: t.binding }, NOON + BUDGET_CACHE_MS - 1)).level).toBe('ok');
    expect((await budget({ DB: t.binding }, NOON + BUDGET_CACHE_MS)).level).toBe('brake');
  });

  it('counts a new UTC day from zero', async () => {
    setUsage('2026-12-18', 'worker_requests', 90_000);
    const nextDay = Date.UTC(2026, 11, 19, 0, 0, 1);
    expect((await budget({ DB: t.binding }, nextDay)).level).toBe('ok');
  });
});

describe('brake responses', () => {
  it('turns uploads away with the capacity JSON only while braked', () => {
    const braked = { day: '2026-12-18', level: 'brake', metrics: {}, shards: [] } as never;
    const res = uploadCapacityResponse(braked, Date.UTC(2026, 11, 18, 23, 0, 0));
    expect(res?.status).toBe(503);
    expect(res?.headers.get('retry-after')).toBe('3600');
    return res!.json().then((body) => expect(body).toEqual({ error: 'capacity', message: CAPACITY_MESSAGE }));
  });

  it('lets uploads through when the level is ok, warn or unreadable', () => {
    expect(uploadCapacityResponse({ level: 'warn' } as never)).toBeNull();
    expect(uploadCapacityResponse({ level: 'ok' } as never)).toBeNull();
    expect(uploadCapacityResponse(null)).toBeNull();
  });

  it('turns pulls away only when the Worker request cap is reached', async () => {
    setUsage('2026-12-18', 'worker_requests', 79_999);
    expect(await pullCapacityResponse({ DB: t.binding }, NOON)).toBeNull();
    resetUsageState();
    setUsage('2026-12-18', 'worker_requests', 80_000);
    const res = await pullCapacityResponse({ DB: t.binding }, NOON);
    expect(res?.status).toBe(503);
    expect(await res?.text()).toBe("Termlink has reached today's free capacity. Try again after 00:00 UTC.\n");
  });
});

describe('worker integration', () => {
  const ADMIN = { authorization: 'Bearer k' };

  function env(): Env {
    return { DB: t.binding, ASSETS: {} as Fetcher, ADMIN_KEY: 'k' } as Env;
  }

  it('GET /api/admin/usage returns the budget for admins only', async () => {
    setUsage(today(), 'worker_requests', 1234);
    const denied = await worker.fetch(new Request('https://termlink.example/api/admin/usage'), env(), fakeCtx().ctx);
    expect(denied.status).toBe(401);

    const { ctx } = fakeCtx();
    const res = await worker.fetch(new Request('https://termlink.example/api/admin/usage', { headers: ADMIN }), env(), ctx);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { level: string; metrics: Record<string, { used: number }>; shards: unknown[] };
    expect(body.level).toBe('ok');
    expect(body.metrics.worker_requests?.used).toBeGreaterThanOrEqual(1234);
    expect(Array.isArray(body.shards)).toBe(true);
  });

  it('answers terminal pulls with the capacity text when braked, but not for admin', async () => {
    resetUsageState();
    setUsage(today(), 'worker_requests', 80_000);
    const pull = { 'user-agent': 'curl/8.0' };
    const braked = await worker.fetch(new Request('https://termlink.example/nope-code', { headers: pull }), env(), fakeCtx().ctx);
    expect(braked.status).toBe(503);

    const adminPull = await worker.fetch(new Request('https://termlink.example/nope-code', { headers: { ...pull, ...ADMIN } }), env(), fakeCtx().ctx);
    expect(adminPull.status).toBe(404);
  });

  it('scheduled run flushes pending counts', async () => {
    const { ctx } = fakeCtx();
    // The first call flushes at once; the second stays pending until the scheduled run.
    recordUsage({ DB: t.binding }, ctx, {}, Date.now());
    recordUsage({ DB: t.binding }, ctx, { worker_requests: 7 }, Date.now());
    await worker.scheduled({} as ScheduledController, env());
    expect(readUsage(today()).worker_requests).toBeGreaterThanOrEqual(7);
  });
});
