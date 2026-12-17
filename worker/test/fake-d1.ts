// Shared D1 double for worker tests. It answers the reads and writes the pull
// and admin routes perform, records batched writes, and keeps a set of taken
// drop slugs so code-existence checks and inserts behave like the real table.

import { utf8ToB64 } from '../src/base64';
import type { Env } from '../src/types';

export const APP_JS = "console.log('hi');\n";
export const USERS_JS = 'export const users = [];\n';
export const ORIGIN = 'https://termlink.example';

export const DROP_ROW = { slug: 'smoke-test', title: 'Smoke test', tags: 'js', custom_markdown: null, updated_at: 1 };
export const FILE_ROWS: { filename: string; content_b64: string; size_bytes: number; is_binary: 0 | 1 }[] = [
  { filename: 'app.js', content_b64: utf8ToB64(APP_JS), size_bytes: APP_JS.length, is_binary: 0 as const },
  { filename: 'users.js', content_b64: utf8ToB64(USERS_JS), size_bytes: USERS_JS.length, is_binary: 0 as const },
];
export const SUMMARY_ROW = {
  slug: 'smoke-test',
  title: 'Smoke test',
  tags: 'js',
  updated_at: 1,
  file_count: 2,
  total_bytes: 44,
  has_custom_markdown: 0,
  pull_count: 0,
};

export interface FakeD1Options {
  publicPulls?: string;
  dynamic?: string;
  /** When false, the pull-route drop read returns no row. */
  dropExists?: boolean;
  /** Slugs that already exist in the drops table. Defaults to the smoke-test drop. */
  existing?: string[];
}

export interface RecordedStatement {
  sql: string;
  args: unknown[];
}

/** Fake D1 binding plus the Env, ExecutionContext and flush helpers the routes need. */
export function fakeD1(opts: FakeD1Options = {}) {
  const logs: unknown[][] = [];
  const batches: RecordedStatement[] = [];
  const taken = new Set<string>(opts.existing ?? [DROP_ROW.slug]);

  const db = {
    prepare(sql: string) {
      const stmt = {
        sql,
        args: [] as unknown[],
        bind(...a: unknown[]) {
          stmt.args = a;
          return stmt;
        },
        async all() {
          if (sql.includes('FROM settings')) {
            return {
              results: [
                { key: 'dynamic_write_enabled', value: opts.dynamic ?? '0' },
                { key: 'public_pulls_enabled', value: opts.publicPulls ?? '1' },
              ],
            };
          }
          if (sql.includes('FROM drops d')) return { results: [SUMMARY_ROW] };
          if (sql.includes('FROM drop_files')) return { results: FILE_ROWS };
          return { results: [] };
        },
        async first() {
          if (sql.startsWith('SELECT 1 FROM drops')) {
            return taken.has(String(stmt.args[0])) ? { 1: 1 } : null;
          }
          if (sql.includes('FROM drops d')) {
            return { ...SUMMARY_ROW, slug: String(stmt.args[0]) };
          }
          if (sql.includes('FROM drops WHERE')) {
            return opts.dropExists === false ? null : DROP_ROW;
          }
          return null;
        },
        async run() {
          if (sql.includes('INSERT INTO pull_logs')) logs.push(stmt.args);
          return { meta: { changes: 1 } };
        },
      };
      return stmt;
    },
    async batch(statements: { sql: string; args: unknown[] }[]) {
      for (const s of statements) {
        batches.push({ sql: s.sql, args: s.args });
        if (s.sql.startsWith('INSERT INTO drops')) taken.add(String(s.args[0]));
      }
      return statements.map(() => ({ meta: { changes: 1 }, results: [] }));
    },
  };

  const env = { DB: db as unknown as D1Database, ASSETS: {} as Fetcher, ADMIN_KEY: 'k' } as Env;
  const waits: Promise<unknown>[] = [];
  const ctx = { waitUntil: (p: Promise<unknown>) => waits.push(p) } as unknown as ExecutionContext;
  return {
    env,
    ctx,
    logs,
    batches,
    taken,
    flush: async () => {
      await Promise.all(waits);
    },
  };
}
