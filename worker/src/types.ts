export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_KEY: string;
  /** Content shards. Optional: shard 0 (legacy base64 rows in DB) is used when none are bound. */
  CONTENT_1?: D1Database;
  CONTENT_2?: D1Database;
  CONTENT_3?: D1Database;
  CONTENT_4?: D1Database;
  CONTENT_5?: D1Database;
  CONTENT_6?: D1Database;
  CONTENT_7?: D1Database;
  CONTENT_8?: D1Database;
  CONTENT_9?: D1Database;
  /** Turnstile. The site key is public (served by /api/status); the secret is a Worker secret. */
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET?: string;
  /** Local development only: `"1"` allows uploads without a Turnstile secret. */
  TURNSTILE_BYPASS?: string;
  /** Workers Rate Limiting bindings (wrangler.toml [[ratelimits]]). Optional: absent means no limit. */
  UPLOAD_LIMITER?: RateLimit;
  PULL_LIMITER?: RateLimit;
  API_LIMITER?: RateLimit;
  AUTH_LIMITER?: RateLimit;
}

export type LimiterBinding = 'UPLOAD_LIMITER' | 'PULL_LIMITER' | 'API_LIMITER' | 'AUTH_LIMITER';

export type ContentBinding =
  | 'CONTENT_1'
  | 'CONTENT_2'
  | 'CONTENT_3'
  | 'CONTENT_4'
  | 'CONTENT_5'
  | 'CONTENT_6'
  | 'CONTENT_7'
  | 'CONTENT_8'
  | 'CONTENT_9';

export type OwnerKind = 'admin' | 'user' | 'guest';

export type Flag = '0' | '1';

export interface Settings {
  dynamic_write_enabled: Flag;
  public_pulls_enabled: Flag;
}

export type ModeServed = 'md-only' | 'dynamic-write';

export type ClientType = 'powershell' | 'sh' | 'md' | 'api';

export interface DropRow {
  slug: string;
  title: string;
  tags: string;
  custom_markdown: string | null;
  updated_at: number;
  owner_kind: OwnerKind;
  /** Signed-in owner of a user drop. Null for guest and admin drops. */
  owner_id: string | null;
  created_at: number;
  /** Unix seconds, or null when the drop never expires. */
  expires_at: number | null;
  keep_forever: 0 | 1;
  hidden: 0 | 1;
  /** 0 = legacy drop_files rows; 1..9 = CONTENT_<n> database. */
  shard: number;
  total_bytes: number;
  file_count: number;
}

export interface DropFileRow {
  filename: string;
  content_b64: string;
  size_bytes: number;
  is_binary: 0 | 1;
}

export interface DropSummary {
  slug: string;
  title: string;
  tags: string;
  updated_at: number;
  file_count: number;
  total_bytes: number;
  has_custom_markdown: boolean;
  pull_count: number;
  owner_kind: OwnerKind;
  created_at: number;
  expires_at: number | null;
  keep_forever: boolean;
  hidden: boolean;
  report_count: number;
}

export interface ReportRow {
  id: number;
  drop_slug: string;
  reason: string;
  created_at: number;
}

export interface DropWithFiles extends DropRow {
  files: DropFileRow[];
}

export interface NormalizedDropInput {
  title: string;
  tags: string;
  custom_markdown: string | null;
  files: DropFileRow[];
}

export interface PullLogRow {
  id: number;
  drop_slug: string;
  mode_served: ModeServed;
  client_type: ClientType;
  created_at: number;
}

export interface TelemetrySeriesPoint {
  date: string;
  md_only: number;
  dynamic_write: number;
}

export interface Telemetry {
  kpis: {
    active_drops: number;
    total_pulls: number;
    files_stored: number;
    active_mode: ModeServed;
  };
  series: TelemetrySeriesPoint[];
  recent: PullLogRow[];
}
