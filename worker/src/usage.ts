// Daily usage meter and capacity brake. Each isolate counts the Worker requests and
// the D1 reads and writes it handles, and flushes the counts into usage_daily (one
// UPSERT per metric, UTC day) at most every 30 seconds. The brake reads the day's
// totals plus the storage total from `shards` and compares them with 80% of the
// free-plan limits. Admin requests are never braked.
//
// D1 counts are estimates. Each route adds a fixed per-operation figure (ESTIMATE)
// instead of measuring rows, so the meter errs on the side of braking early.

import { json, text } from './http';
import { contentShards } from './store';
import type { ContentBinding, Env } from './types';

export type CounterMetric = 'worker_requests' | 'd1_writes' | 'd1_reads';
export type Counters = Record<CounterMetric, number>;
export type Level = 'ok' | 'warn' | 'brake';

export interface Metric {
  used: number;
  /** 80% of `limit`. Reaching it starts the brake. */
  cap: number;
  /** The free-plan limit for the day (storage: 500 MB per content database). */
  limit: number;
}

export interface Budget {
  day: string;
  level: Level;
  metrics: Record<CounterMetric | 'storage_bytes', Metric>;
  shards: { index: number; bytes: number }[];
}

/** Free-plan daily limits. Storage is per content database, see storageLimit(). */
export const FREE_LIMITS: Counters = {
  worker_requests: 100_000,
  d1_writes: 100_000,
  d1_reads: 5_000_000,
};
export const SHARD_FREE_BYTES = 500 * 1024 * 1024;
export const CAP_RATIO = 0.8;
export const WARN_RATIO = 0.7;
export const FLUSH_INTERVAL_MS = 30_000;
export const BUDGET_CACHE_MS = 60_000;

export const CAPACITY_MESSAGE = "Termlink has reached today's free capacity. Uploads reopen at 00:00 UTC.";
const PULL_CAPACITY_TEXT = "Termlink has reached today's free capacity. Try again after 00:00 UTC.\n";

/**
 * Estimated D1 operations per handled request, by kind. Pull: settings, drop row and
 * file rows, plus one pull_logs insert. Upload: shard pick, slug check, drops upsert
 * and shard counters; callers add one write per stored file.
 */
export const ESTIMATE = {
  pull: { d1_reads: 3, d1_writes: 1 },
  menu: { d1_reads: 2, d1_writes: 0 },
  api: { d1_reads: 3, d1_writes: 0 },
  upload: { d1_reads: 4, d1_writes: 3 },
  report: { d1_reads: 2, d1_writes: 1 },
} as const;

export type BudgetEnv = Pick<Env, 'DB'> & Partial<Record<ContentBinding, D1Database>>;

const METRIC_NAMES: CounterMetric[] = ['worker_requests', 'd1_writes', 'd1_reads'];

function zero(): Counters {
  return { worker_requests: 0, d1_writes: 0, d1_reads: 0 };
}

/** Counts accumulated in this isolate and not yet flushed. */
let pending: Counters = zero();
let lastFlushMs = Number.NEGATIVE_INFINITY;

interface StoredSnapshot {
  atMs: number;
  day: string;
  counters: Counters;
  shards: { index: number; bytes: number }[];
}
let cached: StoredSnapshot | null = null;

export function utcDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Seconds until the next 00:00 UTC, for Retry-After. */
export function secondsUntilUtcMidnight(ms: number): number {
  const next = Date.UTC(new Date(ms).getUTCFullYear(), new Date(ms).getUTCMonth(), new Date(ms).getUTCDate() + 1);
  return Math.max(1, Math.ceil((next - ms) / 1000));
}

/**
 * Adds to the isolate's counters. The first call and any call at least 30 seconds
 * after the last flush also schedules a flush with ctx.waitUntil.
 */
export function recordUsage(
  env: { DB: D1Database },
  ctx: ExecutionContext,
  delta: Partial<Counters>,
  nowMs = Date.now(),
): void {
  for (const m of METRIC_NAMES) pending[m] += delta[m] ?? 0;
  if (nowMs - lastFlushMs >= FLUSH_INTERVAL_MS) {
    lastFlushMs = nowMs;
    ctx.waitUntil(flushUsage(env.DB, nowMs).catch((err) => console.error('usage flush failed', err)));
  }
}

/**
 * Writes the isolate's pending counts into usage_daily for the UTC day of `nowMs`.
 * Counts are restored to pending when the write fails, so nothing is lost. Returns
 * the number of metric rows written.
 */
export async function flushUsage(db: D1Database, nowMs = Date.now()): Promise<number> {
  const snapshot = pending;
  pending = zero();
  const rows = METRIC_NAMES.filter((m) => snapshot[m] > 0);
  if (rows.length === 0) return 0;

  const day = utcDay(nowMs);
  try {
    await db.batch(
      rows.map((m) =>
        db
          .prepare(
            `INSERT INTO usage_daily (day, metric, value) VALUES (?, ?, ?)
             ON CONFLICT(day, metric) DO UPDATE SET value = value + excluded.value`,
          )
          .bind(day, m, snapshot[m]),
      ),
    );
  } catch (err) {
    for (const m of METRIC_NAMES) pending[m] += snapshot[m];
    throw err;
  }
  return rows.length;
}

async function loadStored(db: D1Database, nowMs: number): Promise<StoredSnapshot> {
  const day = utcDay(nowMs);
  if (cached !== null && cached.day === day && nowMs - cached.atMs < BUDGET_CACHE_MS) return cached;

  const usage = await db
    .prepare('SELECT metric, value FROM usage_daily WHERE day = ?')
    .bind(day)
    .all<{ metric: string; value: number }>();
  const shards = await db.prepare('SELECT idx, bytes FROM shards ORDER BY idx').all<{ idx: number; bytes: number }>();

  const counters = zero();
  for (const row of usage.results) {
    if (row.metric === 'worker_requests' || row.metric === 'd1_writes' || row.metric === 'd1_reads') {
      counters[row.metric] = Number(row.value);
    }
  }
  cached = {
    atMs: nowMs,
    day,
    counters,
    shards: shards.results.map((r) => ({ index: Number(r.idx), bytes: Number(r.bytes) })),
  };
  return cached;
}

function metricAt(used: number, limit: number): Metric {
  return { used, cap: Math.floor(limit * CAP_RATIO), limit };
}

/**
 * Today's usage against the caps. The level is `brake` when any metric has reached
 * its cap, `warn` at 70% of a free limit, and `ok` otherwise. Storage counts every
 * shard byte and is limited to 500 MB per content database (at least one).
 */
export async function budget(env: BudgetEnv, nowMs = Date.now()): Promise<Budget> {
  const stored = await loadStored(env.DB, nowMs);
  const storedBytes = stored.shards.reduce((sum, s) => sum + s.bytes, 0);
  const storageLimit = SHARD_FREE_BYTES * Math.max(1, contentShards(env).length);

  const metrics = {
    worker_requests: metricAt(stored.counters.worker_requests + pending.worker_requests, FREE_LIMITS.worker_requests),
    d1_writes: metricAt(stored.counters.d1_writes + pending.d1_writes, FREE_LIMITS.d1_writes),
    d1_reads: metricAt(stored.counters.d1_reads + pending.d1_reads, FREE_LIMITS.d1_reads),
    storage_bytes: metricAt(storedBytes, storageLimit),
  };

  const all = Object.values(metrics);
  let level: Level = 'ok';
  if (all.some((m) => m.used >= m.cap)) level = 'brake';
  else if (all.some((m) => m.used >= m.limit * WARN_RATIO)) level = 'warn';

  return { day: stored.day, level, metrics, shards: stored.shards };
}

/**
 * The budget, or null when it cannot be read. A failed read lets traffic through
 * rather than braking the whole site on a counter fault.
 */
export async function safeBudget(env: BudgetEnv, nowMs = Date.now()): Promise<Budget | null> {
  try {
    return await budget(env, nowMs);
  } catch (err) {
    console.error('budget read failed', err);
    return null;
  }
}

/** 503 for uploads while any cap is reached. Null when uploads may proceed. */
export function uploadCapacityResponse(b: Budget | null, nowMs = Date.now()): Response | null {
  if (b === null || b.level !== 'brake') return null;
  return json(
    { error: 'capacity', message: CAPACITY_MESSAGE },
    { status: 503, headers: { 'retry-after': String(secondsUntilUtcMidnight(nowMs)) } },
  );
}

/** Plain-text 503 for pulls once the daily Worker request cap is reached. */
export async function pullCapacityResponse(env: BudgetEnv, nowMs = Date.now()): Promise<Response | null> {
  const b = await safeBudget(env, nowMs);
  if (b === null) return null;
  const { used, cap } = b.metrics.worker_requests;
  if (used < cap) return null;
  return text(PULL_CAPACITY_TEXT, 503, { 'retry-after': String(secondsUntilUtcMidnight(nowMs)) });
}

/** Test hook: forgets the isolate's counters and cached snapshot. */
export function resetUsageState(): void {
  pending = zero();
  lastFlushMs = Number.NEGATIVE_INFINITY;
  cached = null;
}
