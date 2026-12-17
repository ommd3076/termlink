// Mirrors the backend admin contract. Keep in sync with worker/.

export type Flag = '0' | '1';

export interface Settings {
  dynamic_write_enabled: Flag;
  public_pulls_enabled: Flag;
}

export type ModeServed = 'md-only' | 'dynamic-write';

export type ClientType = 'powershell' | 'sh' | 'md' | 'api';

export interface DropFile {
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
  /** Who made the drop. Optional until every backend version sends it. */
  owner_kind?: OwnerKind;
  /** Unix seconds, or null when the drop is kept forever. */
  expires_at?: number | null;
  keep_forever?: boolean;
  hidden?: boolean;
  report_count?: number;
}

export type OwnerKind = 'admin' | 'user' | 'guest';

export type UsageLevel = 'ok' | 'warn' | 'brake';

export interface UsageMeter {
  used: number;
  cap: number;
  limit: number;
}

export interface Usage {
  day: string;
  level: UsageLevel;
  metrics: {
    worker_requests: UsageMeter;
    d1_writes: UsageMeter;
    d1_reads: UsageMeter;
    storage_bytes: UsageMeter;
  };
  shards: { index: number; bytes: number }[];
}

export interface ReportItem {
  id: number;
  drop_slug: string;
  reason: string;
  created_at: number;
}

export interface DropPatch {
  keep_forever?: boolean;
  hidden?: boolean;
}

export interface DropDetail {
  slug: string;
  title: string;
  tags: string;
  custom_markdown: string | null;
  updated_at: number;
  files: DropFile[];
  bundle: string;
}

export interface DropInput {
  title: string;
  tags?: string;
  custom_markdown?: string | null;
  files: { filename: string; content_b64: string; is_binary?: boolean }[];
}

export interface PullLog {
  id: number;
  drop_slug: string;
  mode_served: ModeServed;
  client_type: ClientType;
  created_at: number;
}

export interface TelemetryPoint {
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
  series: TelemetryPoint[];
  recent: PullLog[];
}
