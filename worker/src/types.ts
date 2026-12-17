export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_KEY: string;
}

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
