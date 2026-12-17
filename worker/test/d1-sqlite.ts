// A D1-compatible binding backed by node:sqlite, used by tests that need real SQL
// (migrations, shard writes, retention). It applies the versioned migrations in
// file-name order, runs batches inside a transaction like D1 does, and enables
// foreign keys the way D1 does.

import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const MAIN_MIGRATIONS_DIR = join(REPO_ROOT, 'migrations');
export const CONTENT_MIGRATIONS_DIR = join(REPO_ROOT, 'migrations-content');

/** Migration file names in apply order (lexical, as wrangler applies them). */
export function migrationFiles(dir: string): string[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
}

type Bindable = string | number | bigint | Uint8Array | null;

function toBindable(v: unknown): Bindable {
  if (v === undefined) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  return v as Bindable;
}

interface RunResult {
  results: Record<string, unknown>[];
  success: true;
  meta: { changes: number; last_row_id: number };
}

function execute(db: DatabaseSync, sql: string, args: unknown[]): RunResult {
  const stmt = db.prepare(sql);
  const bound = args.map(toBindable);
  const isRead = /^\s*(SELECT|WITH|PRAGMA)\b/i.test(sql);
  if (isRead) {
    const rows = stmt.all(...bound) as Record<string, unknown>[];
    return { results: rows, success: true, meta: { changes: 0, last_row_id: 0 } };
  }
  const info = stmt.run(...bound);
  return {
    results: [],
    success: true,
    meta: { changes: Number(info.changes), last_row_id: Number(info.lastInsertRowid) },
  };
}

interface Pending {
  sql: string;
  args: unknown[];
}

function makeStatement(db: DatabaseSync, sql: string) {
  const pending: Pending = { sql, args: [] };
  const stmt = {
    bind(...args: unknown[]) {
      pending.args = args;
      return stmt;
    },
    async all<T = Record<string, unknown>>() {
      const r = execute(db, sql, pending.args);
      return { results: r.results as T[], success: true, meta: r.meta };
    },
    async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
      const r = execute(db, sql, pending.args);
      const row = r.results[0];
      if (row === undefined) return null;
      if (column !== undefined) return (row[column] ?? null) as T;
      return row as T;
    },
    async run() {
      return execute(db, sql, pending.args);
    },
    async raw() {
      return execute(db, sql, pending.args).results.map((r) => Object.values(r));
    },
    /** Used by batch(): the statement text and bound args. */
    _pending: pending,
  };
  return stmt;
}

export interface TestD1 {
  /** The D1Database-shaped binding. */
  binding: D1Database;
  /** Direct handle for assertions. */
  sqlite: DatabaseSync;
  /** Applies every .sql file in `dir` that has not run yet. */
  migrate(dir: string): void;
  /** Applies a single named migration file from `dir`. */
  applyFile(dir: string, file: string): void;
  close(): void;
}

/** Creates an empty in-memory database. Call migrate() to apply a migrations folder. */
export function createTestD1(): TestD1 {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON');

  const binding = {
    prepare(sql: string) {
      return makeStatement(sqlite, sql);
    },
    async batch(statements: ReturnType<typeof makeStatement>[]) {
      sqlite.exec('BEGIN');
      try {
        const out: RunResult[] = [];
        for (const s of statements) {
          out.push(execute(sqlite, s._pending.sql, s._pending.args));
        }
        sqlite.exec('COMMIT');
        return out;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
    async exec(sql: string) {
      sqlite.exec(sql);
      return { count: 0, duration: 0 };
    },
  };

  const applied = new Set<string>();
  const applyFile = (dir: string, file: string): void => {
    const key = `${dir}/${file}`;
    if (applied.has(key)) return;
    sqlite.exec(readFileSync(join(dir, file), 'utf8'));
    applied.add(key);
  };

  return {
    binding: binding as unknown as D1Database,
    sqlite,
    migrate(dir: string) {
      for (const file of migrationFiles(dir)) applyFile(dir, file);
    },
    applyFile,
    close() {
      sqlite.close();
    },
  };
}
