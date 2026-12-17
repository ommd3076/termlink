import type {
  DropFileRow,
  DropRow,
  DropSummary,
  DropWithFiles,
  ModeServed,
  NormalizedDropInput,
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
              (SELECT COUNT(*) FROM drop_files f WHERE f.drop_slug = d.slug) AS file_count,
              (SELECT COALESCE(SUM(f.size_bytes), 0) FROM drop_files f WHERE f.drop_slug = d.slug) AS total_bytes,
              (SELECT COUNT(*) FROM pull_logs p WHERE p.drop_slug = d.slug) AS pull_count,
              (d.custom_markdown IS NOT NULL AND d.custom_markdown != '') AS has_custom_markdown
         FROM drops d`;

function toDropSummary(r: Record<string, unknown>): DropSummary {
  return {
    slug: String(r.slug),
    title: String(r.title),
    tags: String(r.tags),
    updated_at: Number(r.updated_at),
    file_count: Number(r.file_count),
    total_bytes: Number(r.total_bytes),
    has_custom_markdown: Number(r.has_custom_markdown) === 1,
    pull_count: Number(r.pull_count),
  };
}

export async function listDrops(db: D1Database): Promise<DropSummary[]> {
  const { results } = await db
    .prepare(`${DROP_SUMMARY_SQL} ORDER BY d.updated_at DESC, d.slug ASC`)
    .all<Record<string, unknown>>();
  return results.map(toDropSummary);
}

export async function slugExists(db: D1Database, slug: string): Promise<boolean> {
  const row = await db.prepare('SELECT 1 FROM drops WHERE slug = ?').bind(slug).first();
  return row !== null;
}

export async function getDropSummary(db: D1Database, slug: string): Promise<DropSummary | null> {
  const row = await db
    .prepare(`${DROP_SUMMARY_SQL} WHERE d.slug = ?`)
    .bind(slug)
    .first<Record<string, unknown>>();
  return row ? toDropSummary(row) : null;
}

export async function getDrop(db: D1Database, slug: string): Promise<DropWithFiles | null> {
  const drop = await db
    .prepare('SELECT slug, title, tags, custom_markdown, updated_at FROM drops WHERE slug = ?')
    .bind(slug)
    .first<DropRow>();
  if (!drop) return null;

  const { results } = await db
    .prepare(
      'SELECT filename, content_b64, size_bytes, is_binary FROM drop_files WHERE drop_slug = ? ORDER BY filename',
    )
    .bind(slug)
    .all<DropFileRow>();

  return {
    slug: String(drop.slug),
    title: String(drop.title),
    tags: String(drop.tags),
    custom_markdown: drop.custom_markdown ?? null,
    updated_at: Number(drop.updated_at),
    files: results.map((f) => ({
      filename: String(f.filename),
      content_b64: String(f.content_b64),
      size_bytes: Number(f.size_bytes),
      is_binary: Number(f.is_binary) === 1 ? 1 : 0,
    })),
  };
}

export async function replaceDrop(
  db: D1Database,
  slug: string,
  input: NormalizedDropInput,
  now: number,
): Promise<void> {
  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO drops (slug, title, tags, custom_markdown, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(slug) DO UPDATE SET
           title = excluded.title,
           tags = excluded.tags,
           custom_markdown = excluded.custom_markdown,
           updated_at = excluded.updated_at`,
      )
      .bind(slug, input.title, input.tags, input.custom_markdown, now),
    db.prepare('DELETE FROM drop_files WHERE drop_slug = ?').bind(slug),
  ];

  for (const file of input.files) {
    statements.push(
      db
        .prepare(
          `INSERT INTO drop_files (drop_slug, filename, content_b64, size_bytes, is_binary)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(slug, file.filename, file.content_b64, file.size_bytes, file.is_binary),
    );
  }

  await db.batch(statements);
}

export async function deleteDrop(db: D1Database, slug: string): Promise<boolean> {
  const results = await db.batch([
    db.prepare('DELETE FROM drop_files WHERE drop_slug = ?').bind(slug),
    db.prepare('DELETE FROM drops WHERE slug = ?').bind(slug),
  ]);
  return (results[1]?.meta.changes ?? 0) > 0;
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
    db.prepare('SELECT COUNT(*) AS n FROM drop_files'),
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
