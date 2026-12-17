import type {
  DropSummary,
  ModeServed,
  PullLogRow,
  Telemetry,
  TelemetrySeriesPoint,
  ClientType,
} from './types';

const DAY_SECONDS = 86400;
const SERIES_DAYS = 14;
const RECENT_LIMIT = 100;

function utcDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Builds a zero-filled, oldest-first daily series of `days` points ending with
 * the UTC date of `now`. Rows for unknown modes or dates outside the window
 * are ignored.
 */
export function buildSeries(
  rows: { day: string; mode_served: string; n: number }[],
  now: number,
  days = SERIES_DAYS,
): TelemetrySeriesPoint[] {
  const d = new Date(now * 1000);
  const todayMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

  const points: TelemetrySeriesPoint[] = [];
  const index = new Map<string, TelemetrySeriesPoint>();
  for (let i = days - 1; i >= 0; i--) {
    const date = utcDate(todayMs - i * DAY_SECONDS * 1000);
    const point: TelemetrySeriesPoint = { date, md_only: 0, dynamic_write: 0 };
    points.push(point);
    index.set(date, point);
  }

  for (const row of rows) {
    const point = index.get(row.day);
    if (!point) continue;
    const n = Number(row.n);
    if (row.mode_served === 'md-only') point.md_only += n;
    else if (row.mode_served === 'dynamic-write') point.dynamic_write += n;
  }

  return points;
}

const DROP_SUMMARY_SQL = `SELECT d.slug, d.title, d.tags, d.updated_at,
              d.file_count AS file_count,
              d.total_bytes AS total_bytes,
              (SELECT COUNT(*) FROM pull_logs p WHERE p.drop_slug = d.slug) AS pull_count,
              (d.custom_markdown IS NOT NULL AND d.custom_markdown != '') AS has_custom_markdown,
              d.owner_kind AS owner_kind,
              d.created_at AS created_at,
              d.expires_at AS expires_at,
              d.keep_forever AS keep_forever,
              d.hidden AS hidden,
              (SELECT COUNT(*) FROM reports r WHERE r.drop_slug = d.slug) AS report_count
         FROM drops d`;

function toDropSummary(r: Record<string, unknown>): DropSummary {
  const owner = r.owner_kind === 'user' || r.owner_kind === 'guest' ? r.owner_kind : 'admin';
  return {
    slug: String(r.slug),
    title: String(r.title),
    tags: String(r.tags),
    updated_at: Number(r.updated_at),
    file_count: Number(r.file_count),
    total_bytes: Number(r.total_bytes),
    has_custom_markdown: Number(r.has_custom_markdown) === 1,
    pull_count: Number(r.pull_count),
    owner_kind: owner,
    created_at: Number(r.created_at ?? r.updated_at),
    expires_at: r.expires_at === null || r.expires_at === undefined ? null : Number(r.expires_at),
    keep_forever: Number(r.keep_forever ?? 0) === 1,
    hidden: Number(r.hidden ?? 0) === 1,
    report_count: Number(r.report_count ?? 0),
  };
}

export async function listDrops(db: D1Database): Promise<DropSummary[]> {
  const { results } = await db
    .prepare(`${DROP_SUMMARY_SQL} ORDER BY d.updated_at DESC, d.slug ASC`)
    .all<Record<string, unknown>>();
  return results.map(toDropSummary);
}

/**
 * Drops visible to terminal menus and the public list: admin drops that are not
 * hidden and have not expired. Guest and user drops never appear here.
 */
export async function listPublicDrops(db: D1Database, now: number): Promise<DropSummary[]> {
  const { results } = await db
    .prepare(
      `${DROP_SUMMARY_SQL}
        WHERE d.owner_kind = 'admin'
          AND d.hidden = 0
          AND (d.expires_at IS NULL OR d.expires_at > ?)
        ORDER BY d.updated_at DESC, d.slug ASC`,
    )
    .bind(now)
    .all<Record<string, unknown>>();
  return results.map(toDropSummary);
}

export async function getDropSummary(db: D1Database, slug: string): Promise<DropSummary | null> {
  const row = await db
    .prepare(`${DROP_SUMMARY_SQL} WHERE d.slug = ?`)
    .bind(slug)
    .first<Record<string, unknown>>();
  return row ? toDropSummary(row) : null;
}

export async function logPull(
  db: D1Database,
  entry: { drop_slug: string; mode_served: ModeServed; client_type: ClientType },
  now: number,
): Promise<void> {
  await db
    .prepare(
      'INSERT INTO pull_logs (drop_slug, mode_served, client_type, created_at) VALUES (?, ?, ?, ?)',
    )
    .bind(entry.drop_slug, entry.mode_served, entry.client_type, now)
    .run();
}

export async function deletePullLogs(db: D1Database, slug: string): Promise<number> {
  const result = await db.prepare('DELETE FROM pull_logs WHERE drop_slug = ?').bind(slug).run();
  return result.meta.changes ?? 0;
}

export async function getTelemetry(
  db: D1Database,
  now: number,
  activeMode: ModeServed,
): Promise<Telemetry> {
  const todayMs = Math.floor(now / DAY_SECONDS) * DAY_SECONDS * 1000;
  const start = Math.floor((todayMs - (SERIES_DAYS - 1) * DAY_SECONDS * 1000) / 1000);

  const [drops, pulls, files, series, recent] = await db.batch([
    db.prepare('SELECT COUNT(*) AS n FROM drops'),
    db.prepare('SELECT COUNT(*) AS n FROM pull_logs'),
    db.prepare('SELECT COALESCE(SUM(file_count), 0) AS n FROM drops'),
    db
      .prepare(
        `SELECT date(created_at, 'unixepoch') AS day, mode_served, COUNT(*) AS n
           FROM pull_logs
          WHERE created_at >= ?
          GROUP BY day, mode_served`,
      )
      .bind(start),
    db
      .prepare(
        `SELECT id, drop_slug, mode_served, client_type, created_at
           FROM pull_logs
          ORDER BY created_at DESC, id DESC
          LIMIT ?`,
      )
      .bind(RECENT_LIMIT),
  ]);

  const count = (r: D1Result | undefined): number => Number((r?.results[0] as { n?: unknown })?.n ?? 0);

  return {
    kpis: {
      active_drops: count(drops),
      total_pulls: count(pulls),
      files_stored: count(files),
      active_mode: activeMode,
    },
    series: buildSeries(
      (series?.results ?? []) as { day: string; mode_served: string; n: number }[],
      now,
      SERIES_DAYS,
    ),
    recent: (recent?.results ?? []) as unknown as PullLogRow[],
  };
}
