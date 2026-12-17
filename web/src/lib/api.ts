import type {
  DropDetail,
  DropInput,
  DropPatch,
  DropSummary,
  ReportItem,
  Settings,
  Telemetry,
  Usage,
} from './types';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function isUnauthorized(e: unknown): boolean {
  return e instanceof ApiError && e.status === 401;
}

async function request<T>(
  key: string,
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${key}`,
    Accept: 'application/json',
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!res.ok) {
    let message = res.statusText || `HTTP ${res.status}`;
    try {
      const data = (await res.json()) as { error?: unknown };
      if (typeof data?.error === 'string' && data.error) message = data.error;
    } catch {
      // Non-JSON error body: keep statusText.
    }
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export function createApi(key: string) {
  return {
    async session(): Promise<void> {
      await request<unknown>(key, 'GET', '/api/admin/session');
    },

    async getSettings(): Promise<Settings> {
      const r = await request<{ settings: Settings }>(key, 'GET', '/api/admin/settings');
      return r.settings;
    },

    async patchSettings(patch: Partial<Settings>): Promise<Settings> {
      const r = await request<{ settings: Settings }>(key, 'PATCH', '/api/admin/settings', patch);
      return r.settings;
    },

    telemetry(): Promise<Telemetry> {
      return request<Telemetry>(key, 'GET', '/api/admin/telemetry');
    },

    async listDrops(): Promise<DropSummary[]> {
      const r = await request<{ drops: DropSummary[] }>(key, 'GET', '/api/admin/drops');
      return r.drops;
    },

    async getDrop(slug: string): Promise<DropDetail> {
      const r = await request<{ drop: DropDetail }>(
        key,
        'GET',
        `/api/admin/drops/${encodeURIComponent(slug)}`,
      );
      return r.drop;
    },

    async putDrop(slug: string, input: DropInput): Promise<DropSummary> {
      const r = await request<{ drop: DropSummary }>(
        key,
        'PUT',
        `/api/admin/drops/${encodeURIComponent(slug)}`,
        input,
      );
      return r.drop;
    },

    /** Asks the server for an unused numeric drop code. */
    async newCode(): Promise<string> {
      const r = await request<{ code: string }>(key, 'GET', '/api/admin/codes/new');
      return r.code;
    },

    /**
     * Creates a drop. Without `slug` the server issues a code. A taken slug
     * rejects with a 409 ApiError.
     */
    async createDrop(input: DropInput & { slug?: string }): Promise<DropSummary> {
      const r = await request<{ drop: DropSummary }>(key, 'POST', '/api/admin/drops', input);
      return r.drop;
    },

    async deleteDrop(slug: string): Promise<void> {
      await request<unknown>(key, 'DELETE', `/api/admin/drops/${encodeURIComponent(slug)}`);
    },

    /** Keep-forever and hide flags for one drop. */
    async patchDrop(slug: string, patch: DropPatch): Promise<void> {
      await request<unknown>(key, 'PATCH', `/api/admin/drops/${encodeURIComponent(slug)}`, patch);
    },

    usage(): Promise<Usage> {
      return request<Usage>(key, 'GET', '/api/admin/usage');
    },

    async listReports(): Promise<ReportItem[]> {
      const r = await request<{ reports: ReportItem[] }>(key, 'GET', '/api/admin/reports');
      return r.reports;
    },

    async dismissReport(id: number): Promise<void> {
      await request<unknown>(key, 'DELETE', `/api/admin/reports/${encodeURIComponent(String(id))}`);
    },
  };
}

export type Api = ReturnType<typeof createApi>;
