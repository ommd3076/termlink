// Drop storage. Metadata always lives in the main DB (`drops`). File text lives in
// content shards: CONTENT_<n> databases with a `files` table holding UTF-8 text.
// Shard 0 is the legacy layout, base64 rows in DB.drop_files, which stays readable
// and is still written when no content database is bound (local dev, tests).
//
// Write order is content first, then metadata. A failed content write leaves the
// metadata untouched, and a failed metadata write removes the content it just
// wrote, so no drop row ever points at missing content.

import { b64ToBytes, utf8ToB64 } from './base64';
import { expiryFor } from './lifecycle';
import type { ReportRow } from './types';
import type {
  ContentBinding,
  DropFileRow,
  DropRow,
  DropWithFiles,
  Env,
  NormalizedDropInput,
  OwnerKind,
} from './types';

export const MAX_CONTENT_SHARDS = 9;

const CONTENT_BINDINGS: readonly ContentBinding[] = [
  'CONTENT_1',
  'CONTENT_2',
  'CONTENT_3',
  'CONTENT_4',
  'CONTENT_5',
  'CONTENT_6',
  'CONTENT_7',
  'CONTENT_8',
  'CONTENT_9',
];

export interface ContentShard {
  index: number;
  db: D1Database;
}

type ShardEnv = Pick<Env, ContentBinding | 'DB'>;

/** The bound content databases, in index order. Unbound slots are skipped. */
export function contentShards(env: Partial<Record<ContentBinding, D1Database>>): ContentShard[] {
  const out: ContentShard[] = [];
  CONTENT_BINDINGS.forEach((binding, i) => {
    const db = env[binding];
    if (db !== undefined) out.push({ index: i + 1, db });
  });
  return out;
}

export function contentDb(env: Partial<Record<ContentBinding, D1Database>>, index: number): D1Database | undefined {
  if (index < 1 || index > MAX_CONTENT_SHARDS) return undefined;
  return env[CONTENT_BINDINGS[index - 1] as ContentBinding];
}

const DROP_COLUMNS = `slug, title, tags, custom_markdown, updated_at, owner_kind, owner_id, created_at,
  expires_at, keep_forever, hidden, shard, total_bytes, file_count`;

function toOwner(v: unknown): OwnerKind {
  return v === 'user' || v === 'guest' ? v : 'admin';
}

function toDropRow(r: Record<string, unknown>): DropRow {
  return {
    slug: String(r.slug),
    title: String(r.title),
    tags: String(r.tags ?? ''),
    custom_markdown: r.custom_markdown === null || r.custom_markdown === undefined ? null : String(r.custom_markdown),
    updated_at: Number(r.updated_at),
    owner_kind: toOwner(r.owner_kind),
    owner_id: r.owner_id === null || r.owner_id === undefined ? null : String(r.owner_id),
    created_at: Number(r.created_at ?? r.updated_at),
    expires_at: r.expires_at === null || r.expires_at === undefined ? null : Number(r.expires_at),
    keep_forever: Number(r.keep_forever ?? 0) === 1 ? 1 : 0,
    hidden: Number(r.hidden ?? 0) === 1 ? 1 : 0,
    shard: Number(r.shard ?? 0),
    total_bytes: Number(r.total_bytes ?? 0),
    file_count: Number(r.file_count ?? 0),
  };
}

export async function slugExists(db: D1Database, slug: string): Promise<boolean> {
  const row = await db.prepare('SELECT 1 FROM drops WHERE slug = ?').bind(slug).first();
  return row !== null;
}

/** Metadata only. Never filters by visibility; callers decide. */
export async function readDropRow(db: D1Database, slug: string): Promise<DropRow | null> {
  const row = await db
    .prepare(`SELECT ${DROP_COLUMNS} FROM drops WHERE slug = ?`)
    .bind(slug)
    .first<Record<string, unknown>>();
  return row ? toDropRow(row) : null;
}

/** Decodes UTF-8 text from a content row back to the base64 form the bundle code uses. */
function textToB64(text: string): string {
  return utf8ToB64(text);
}

/** Keeps a leading BOM byte-exact, so the stored text matches the uploaded bytes. */
function b64ToText(b64: string): string {
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(b64ToBytes(b64));
}

async function loadFiles(env: ShardEnv, row: DropRow): Promise<DropFileRow[]> {
  if (row.shard === 0) {
    const { results } = await env.DB.prepare(
      'SELECT filename, content_b64, size_bytes, is_binary FROM drop_files WHERE drop_slug = ? ORDER BY filename',
    )
      .bind(row.slug)
      .all<DropFileRow>();
    return results.map((f) => ({
      filename: String(f.filename),
      content_b64: String(f.content_b64),
      size_bytes: Number(f.size_bytes),
      is_binary: Number(f.is_binary) === 1 ? 1 : 0,
    }));
  }

  const shard = contentDb(env, row.shard);
  if (shard === undefined) {
    throw new Error(`content shard ${row.shard} holding drop ${row.slug} is not bound`);
  }
  const { results } = await shard
    .prepare('SELECT path, content, size_bytes FROM files WHERE drop_slug = ? ORDER BY path')
    .bind(row.slug)
    .all<{ path: string; content: string; size_bytes: number }>();
  return results.map((f) => ({
    filename: String(f.path),
    content_b64: textToB64(String(f.content)),
    size_bytes: Number(f.size_bytes),
    is_binary: 0,
  }));
}

/** Full drop with its files, no visibility filter. */
export async function readDrop(env: ShardEnv, slug: string): Promise<DropWithFiles | null> {
  const row = await readDropRow(env.DB, slug);
  if (!row) return null;
  return { ...row, files: await loadFiles(env, row) };
}

/**
 * Picks the shard for a drop being written. An existing drop stays on its content
 * shard when that shard is still bound. A new drop goes to the bound shard with the
 * fewest bytes, ties going to the lowest index. With no content bindings the
 * answer is 0 (legacy).
 */
export async function chooseShard(env: ShardEnv, existing: DropRow | null): Promise<number> {
  const shards = contentShards(env);
  if (shards.length === 0) return 0;
  if (existing !== null && existing.shard > 0 && shards.some((s) => s.index === existing.shard)) {
    return existing.shard;
  }

  const ids = shards.map((s) => s.index);
  await env.DB.batch(
    ids.map((i) => env.DB.prepare('INSERT OR IGNORE INTO shards (idx, bytes) VALUES (?, 0)').bind(i)),
  );
  const placeholders = ids.map(() => '?').join(', ');
  const { results } = await env.DB.prepare(`SELECT idx, bytes FROM shards WHERE idx IN (${placeholders})`)
    .bind(...ids)
    .all<{ idx: number; bytes: number }>();

  let best: { idx: number; bytes: number } | null = null;
  for (const r of results) {
    const candidate = { idx: Number(r.idx), bytes: Number(r.bytes) };
    if (best === null || candidate.bytes < best.bytes || (candidate.bytes === best.bytes && candidate.idx < best.idx)) {
      best = candidate;
    }
  }
  return best?.idx ?? ids[0] ?? 0;
}

export interface ReplaceOptions {
  /** Owner for a new drop. Existing drops keep their owner. */
  owner?: OwnerKind;
  /** Signed-in owner of a new user drop. */
  ownerId?: string | null;
  /** SHA-256 of a guest's delete token. Set once, on create. */
  deleteTokenHash?: string | null;
  /** Publishes a drop reserved by reserveDrop. Without it, a drop keeps its visibility. */
  reveal?: boolean;
}

export interface ReserveOptions {
  owner: OwnerKind;
  ownerId: string | null;
  deleteTokenHash: string | null;
}

/**
 * Claims a slug for a new drop with a plain INSERT. The insert fails on a taken
 * slug, so two uploads can never hold the same code. The row is hidden until
 * replaceDrop(..., { reveal: true }) publishes its files, so readers never see an
 * empty drop. Returns false when the slug is taken.
 */
export async function reserveDrop(db: D1Database, slug: string, options: ReserveOptions, now: number): Promise<boolean> {
  try {
    await db
      .prepare(
        `INSERT INTO drops (slug, title, tags, custom_markdown, updated_at, owner_kind, owner_id, created_at,
           expires_at, keep_forever, hidden, shard, total_bytes, file_count, delete_token_hash)
         VALUES (?, '', '', NULL, ?, ?, ?, ?, ?, 0, 1, 0, 0, 0, ?)`,
      )
      .bind(
        slug,
        now,
        options.owner,
        options.ownerId,
        now,
        expiryFor(options.owner, now, false),
        options.deleteTokenHash,
      )
      .run();
    return true;
  } catch (err) {
    if (/UNIQUE/i.test(String(err))) return false;
    throw err;
  }
}

/** Removes a reservation whose files were never published. Only an unpublished, empty row matches. */
export async function releaseReservation(db: D1Database, slug: string): Promise<void> {
  await db
    .prepare('DELETE FROM drops WHERE slug = ? AND hidden = 1 AND total_bytes = 0 AND file_count = 0')
    .bind(slug)
    .run();
}

/**
 * Creates or replaces a drop. Writes the new file text to the chosen content
 * shard, then commits the metadata and shard byte counts in one DB batch, then
 * removes the old text if the drop moved shards.
 */
export async function replaceDrop(
  env: Env,
  slug: string,
  input: NormalizedDropInput,
  now: number,
  options: ReplaceOptions = {},
): Promise<void> {
  const db = env.DB;
  const existing = await readDropRow(db, slug);
  const shard = await chooseShard(env, existing);
  const owner = existing?.owner_kind ?? options.owner ?? 'admin';
  const createdAt = existing?.created_at ?? now;
  const hidden = options.reveal ? 0 : (existing?.hidden ?? 0);
  const keepForever = existing?.keep_forever === 1;
  const expiresAt = expiryFor(owner, now, keepForever);
  const totalBytes = input.files.reduce((sum, f) => sum + f.size_bytes, 0);
  const oldShard = existing?.shard ?? null;
  const oldBytes = existing?.total_bytes ?? 0;

  let wroteContent = false;
  if (shard > 0) {
    const target = contentDb(env, shard);
    if (target === undefined) throw new Error(`content shard ${shard} is not bound`);
    await target.batch([
      target.prepare('DELETE FROM files WHERE drop_slug = ?').bind(slug),
      ...input.files.map((f) =>
        target
          .prepare('INSERT INTO files (drop_slug, path, content, size_bytes) VALUES (?, ?, ?, ?)')
          .bind(slug, f.filename, b64ToText(f.content_b64), f.size_bytes),
      ),
    ]);
    wroteContent = true;
  }

  const statements: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT INTO drops (slug, title, tags, custom_markdown, updated_at, owner_kind, created_at, shard, total_bytes, file_count, expires_at, keep_forever, owner_id, delete_token_hash, hidden)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(slug) DO UPDATE SET
           title = excluded.title,
           tags = excluded.tags,
           custom_markdown = excluded.custom_markdown,
           updated_at = excluded.updated_at,
           shard = excluded.shard,
           total_bytes = excluded.total_bytes,
           file_count = excluded.file_count,
           expires_at = excluded.expires_at,
           hidden = excluded.hidden`,
      )
      .bind(
        slug,
        input.title,
        input.tags,
        input.custom_markdown,
        now,
        owner,
        createdAt,
        shard,
        totalBytes,
        input.files.length,
        expiresAt,
        keepForever ? 1 : 0,
        options.ownerId ?? null,
        options.deleteTokenHash ?? null,
        hidden,
      ),
    db.prepare('DELETE FROM drop_files WHERE drop_slug = ?').bind(slug),
  ];

  if (shard === 0) {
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
  }

  // Shard byte counters. A move debits the old shard and credits the new one; a
  // rewrite on the same shard credits only the difference.
  statements.unshift(db.prepare('INSERT OR IGNORE INTO shards (idx, bytes) VALUES (?, 0)').bind(shard));
  if (oldShard !== null && oldShard !== shard) {
    statements.push(db.prepare('INSERT OR IGNORE INTO shards (idx, bytes) VALUES (?, 0)').bind(oldShard));
    statements.push(
      db.prepare('UPDATE shards SET bytes = MAX(0, bytes - ?) WHERE idx = ?').bind(oldBytes, oldShard),
    );
    statements.push(db.prepare('UPDATE shards SET bytes = bytes + ? WHERE idx = ?').bind(totalBytes, shard));
  } else {
    statements.push(
      db
        .prepare('UPDATE shards SET bytes = MAX(0, bytes + ?) WHERE idx = ?')
        .bind(totalBytes - (oldShard === null ? 0 : oldBytes), shard),
    );
  }

  try {
    await db.batch(statements);
  } catch (err) {
    // Only undo content that did not replace live content.
    if (wroteContent && (oldShard === null || oldShard !== shard)) {
      await contentDb(env, shard)
        ?.prepare('DELETE FROM files WHERE drop_slug = ?')
        .bind(slug)
        .run()
        .catch((cleanupErr) => console.error('content cleanup failed', cleanupErr));
    }
    throw err;
  }

  if (oldShard !== null && oldShard > 0 && oldShard !== shard) {
    const previous = contentDb(env, oldShard);
    if (previous === undefined) {
      console.error(`content shard ${oldShard} is no longer bound; old text for ${slug} left in place`);
    } else {
      await previous.prepare('DELETE FROM files WHERE drop_slug = ?').bind(slug).run();
    }
  }
}

/** The SHA-256 of a drop's delete token, or null when the drop has none. */
export async function readDeleteTokenHash(db: D1Database, slug: string): Promise<string | null> {
  const row = await db.prepare('SELECT delete_token_hash AS h FROM drops WHERE slug = ?').bind(slug).first<{ h: string | null }>();
  return row?.h ?? null;
}

/** Removes a drop: content first, then metadata. Returns false when the drop does not exist. */
export async function deleteDrop(env: Env, slug: string): Promise<boolean> {
  const row = await readDropRow(env.DB, slug);
  if (row === null) return false;

  if (row.shard > 0) {
    const shard = contentDb(env, row.shard);
    if (shard === undefined) {
      console.error(`content shard ${row.shard} is not bound; text for ${slug} left in place`);
    } else {
      await shard.prepare('DELETE FROM files WHERE drop_slug = ?').bind(slug).run();
    }
  }

  const results = await env.DB.batch([
    env.DB.prepare('DELETE FROM drop_files WHERE drop_slug = ?').bind(slug),
    env.DB.prepare('UPDATE shards SET bytes = MAX(0, bytes - ?) WHERE idx = ?').bind(row.total_bytes, row.shard),
    env.DB.prepare('DELETE FROM drops WHERE slug = ?').bind(slug),
  ]);
  return (results[2]?.meta.changes ?? 0) > 0;
}

export interface DropFlagPatch {
  keep_forever?: boolean;
  hidden?: boolean;
}

/**
 * Applies moderation flags. Hiding changes no expiry. Turning keep_forever on
 * clears the expiry; turning it off restarts the owner's normal lifetime from now.
 * Returns false when the drop does not exist.
 */
export async function updateDropFlags(db: D1Database, slug: string, patch: DropFlagPatch, now: number): Promise<boolean> {
  const row = await readDropRow(db, slug);
  if (row === null) return false;

  const sets: string[] = [];
  const args: (string | number | null)[] = [];
  if (patch.hidden !== undefined) {
    sets.push('hidden = ?');
    args.push(patch.hidden ? 1 : 0);
  }
  if (patch.keep_forever !== undefined) {
    sets.push('keep_forever = ?', 'expires_at = ?');
    args.push(patch.keep_forever ? 1 : 0, expiryFor(row.owner_kind, now, patch.keep_forever));
  }
  if (sets.length === 0) return true;

  const result = await db
    .prepare(`UPDATE drops SET ${sets.join(', ')} WHERE slug = ?`)
    .bind(...args, slug)
    .run();
  return (result.meta.changes ?? 0) > 0;
}

/** Abuse reports, newest first. The reporter's IP hash is never returned. */
export async function listReports(db: D1Database, limit = 200): Promise<ReportRow[]> {
  const { results } = await db
    .prepare('SELECT id, drop_slug, reason, created_at FROM reports ORDER BY created_at DESC, id DESC LIMIT ?')
    .bind(limit)
    .all<Record<string, unknown>>();
  return results.map((r) => ({
    id: Number(r.id),
    drop_slug: String(r.drop_slug),
    reason: String(r.reason),
    created_at: Number(r.created_at),
  }));
}

export async function deleteReport(db: D1Database, id: number): Promise<boolean> {
  const result = await db.prepare('DELETE FROM reports WHERE id = ?').bind(id).run();
  return (result.meta.changes ?? 0) > 0;
}
