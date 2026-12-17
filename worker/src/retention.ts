// Scheduled cleanup. Runs from the Worker's cron trigger. Each run deletes a bounded
// batch of expired drops (content, metadata, pull logs, reports), then removes
// expired sessions and WebAuthn challenges, then prunes old usage counters and pull
// logs so the free-tier row counts stay small.

import { DAY_SECONDS } from './lifecycle';
import { deleteDrop, readDropRow } from './store';
import type { Env } from './types';

export const RETENTION_BATCH = 500;
export const USAGE_RETENTION_DAYS = 35;
export const PULL_LOG_RETENTION_DAYS = 90;
const PULL_LOG_PRUNE_CHUNK = 5000;

export interface RetentionResult {
  drops_deleted: number;
  usage_rows_pruned: number;
  pull_logs_pruned: number;
  sessions_pruned: number;
  challenges_pruned: number;
}

function utcDay(epochSeconds: number): string {
  return new Date(epochSeconds * 1000).toISOString().slice(0, 10);
}

export async function runRetention(env: Env, now: number): Promise<RetentionResult> {
  const { results } = await env.DB.prepare(
    `SELECT slug FROM drops
      WHERE expires_at IS NOT NULL AND expires_at <= ?
      ORDER BY expires_at ASC
      LIMIT ?`,
  )
    .bind(now, RETENTION_BATCH)
    .all<{ slug: string }>();

  let dropsDeleted = 0;
  for (const { slug } of results) {
    // Re-check: an admin update may have refreshed the expiry since the query.
    const row = await readDropRow(env.DB, slug);
    if (row === null || row.expires_at === null || row.expires_at > now) continue;
    if (await deleteDrop(env, slug)) {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM pull_logs WHERE drop_slug = ?').bind(slug),
        env.DB.prepare('DELETE FROM reports WHERE drop_slug = ?').bind(slug),
      ]);
      dropsDeleted++;
    }
  }

  const sessions = await env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now).run();
  const challenges = await env.DB.prepare('DELETE FROM auth_challenges WHERE expires_at <= ?').bind(now).run();

  const usageCutoff = utcDay(now - USAGE_RETENTION_DAYS * DAY_SECONDS);
  const usage = await env.DB.prepare('DELETE FROM usage_daily WHERE day < ?').bind(usageCutoff).run();

  const logCutoff = now - PULL_LOG_RETENTION_DAYS * DAY_SECONDS;
  const logs = await env.DB.prepare(
    'DELETE FROM pull_logs WHERE id IN (SELECT id FROM pull_logs WHERE created_at < ? LIMIT ?)',
  )
    .bind(logCutoff, PULL_LOG_PRUNE_CHUNK)
    .run();

  return {
    drops_deleted: dropsDeleted,
    usage_rows_pruned: usage.meta.changes ?? 0,
    pull_logs_pruned: logs.meta.changes ?? 0,
    sessions_pruned: sessions.meta.changes ?? 0,
    challenges_pruned: challenges.meta.changes ?? 0,
  };
}
