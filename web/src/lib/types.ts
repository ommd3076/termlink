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
