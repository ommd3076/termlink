import { describe, it, expect } from 'vitest';
import { buildPullPayload, pausedResponse, preparePull, PAUSED_MESSAGE } from '../src/pull';
import { b64ToUtf8, bytesToB64, utf8ToB64 } from '../src/base64';
import { resolveBundle } from '../src/markdown';
import type { DropWithFiles, Env, Settings } from '../src/types';

const MD_ONLY: Settings = { dynamic_write_enabled: '0', public_pulls_enabled: '1' };
const DYNAMIC: Settings = { dynamic_write_enabled: '1', public_pulls_enabled: '1' };

const APP_JS = "console.log('hi');\n";
const USERS_JS = 'export const users = [];\n';

const DROP: DropWithFiles = {
  slug: 'smoke-test',
  title: 'Smoke test',
  tags: 'js',
  custom_markdown: null,
  updated_at: 1,
  owner_kind: 'admin',
  owner_id: null,
  created_at: 1,
  expires_at: null,
  keep_forever: 0,
  hidden: 0,
  shard: 0,
  total_bytes: APP_JS.length + USERS_JS.length,
  file_count: 2,
  files: [
    { filename: 'app.js', content_b64: utf8ToB64(APP_JS), size_bytes: APP_JS.length, is_binary: 0 },
    { filename: 'users.js', content_b64: utf8ToB64(USERS_JS), size_bytes: USERS_JS.length, is_binary: 0 },
  ],
};

describe('buildPullPayload', () => {
  it('lists file names and count in md-only mode, never contents', () => {
    const payload = buildPullPayload(DROP, MD_ONLY);
    expect(payload.file_names).toEqual(['app.js', 'users.js']);
    expect(payload.file_count).toBe(2);
    expect(JSON.stringify(payload)).not.toContain(utf8ToB64(USERS_JS));
  });

  it('reports zero files for a markdown-only drop', () => {
    const payload = buildPullPayload({ ...DROP, files: [] }, MD_ONLY);
    expect(payload.file_names).toEqual([]);
    expect(payload.file_count).toBe(0);
  });

  it('omits the files key entirely in md-only mode', () => {
    const payload = buildPullPayload(DROP, MD_ONLY);
    expect(payload.mode).toBe('md-only');
    expect('files' in payload).toBe(false);
    expect(Object.keys(payload)).not.toContain('files');
    expect(JSON.stringify(payload)).not.toContain(utf8ToB64(APP_JS));
  });

  it('decodes the markdown to the rendered bundle', () => {
    const payload = buildPullPayload(DROP, MD_ONLY);
    expect(payload.markdown_filename).toBe('smoke-test.md');
    expect(b64ToUtf8(payload.markdown_b64)).toBe(resolveBundle(DROP));
    expect(b64ToUtf8(payload.markdown_b64)).toContain('## app.js');
    expect(b64ToUtf8(payload.markdown_b64)).toContain('## users.js');
  });

  it('includes both files in dynamic-write mode', () => {
    const payload = buildPullPayload(DROP, DYNAMIC);
    expect(payload.mode).toBe('dynamic-write');
    expect(payload.files).toEqual([
      { filename: 'app.js', content_b64: utf8ToB64(APP_JS), size_bytes: APP_JS.length },
      { filename: 'users.js', content_b64: utf8ToB64(USERS_JS), size_bytes: USERS_JS.length },
    ]);
    expect(b64ToUtf8(payload.files![0]!.content_b64)).toBe(APP_JS);
  });

  it('includes binary files byte-for-byte in dynamic-write mode', () => {
    const bytes = Uint8Array.from([0, 255, 1, 128]);
    const b64 = bytesToB64(bytes);
    const binary: DropWithFiles = {
      ...DROP,
      files: [{ filename: 'logo.bin', content_b64: b64, size_bytes: bytes.length, is_binary: 1 }],
    };
    const payload = buildPullPayload(binary, DYNAMIC);
    expect(payload.files).toEqual([{ filename: 'logo.bin', content_b64: b64, size_bytes: 4 }]);
  });

  it('serves the custom markdown when the drop has one', () => {
    const custom: DropWithFiles = { ...DROP, custom_markdown: '# Hand written\n\nbody' };
    const payload = buildPullPayload(custom, MD_ONLY);
    expect(b64ToUtf8(payload.markdown_b64)).toBe('# Hand written\n\nbody\n');
    expect(b64ToUtf8(payload.markdown_b64)).not.toContain('## app.js');
  });
});

describe('pausedResponse', () => {
  it('returns 503 with the pause body and headers', async () => {
    const res = pausedResponse();
    expect(res.status).toBe(503);
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(res.headers.get('retry-after')).toBe('300');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.text()).toBe('Transfers paused by host.\n');
    expect(PAUSED_MESSAGE).toBe('Transfers paused by host.\n');
  });
});

/** Minimal D1 double covering the reads preparePull performs. */
function fakeEnv(opts: { publicPulls?: string; drop?: DropWithFiles | null }): Env {
  const settingsRows = [
    { key: 'dynamic_write_enabled', value: '0' },
    { key: 'public_pulls_enabled', value: opts.publicPulls ?? '1' },
  ];
  const drop = opts.drop === undefined ? DROP : opts.drop;
  const db = {
    prepare(sql: string) {
      return {
        bind() {
          return this;
        },
        async all() {
          if (sql.includes('FROM settings')) return { results: settingsRows };
          if (sql.includes('FROM drop_files')) return { results: drop ? drop.files : [] };
          return { results: [] };
        },
        async first() {
          if (sql.includes('FROM drops')) return drop ? { ...drop, files: undefined } : null;
          return null;
        },
      };
    },
  };
  return { DB: db, ADMIN_KEY: 'k' } as unknown as Env;
}

describe('preparePull', () => {
  it('returns the paused response without touching the drop', async () => {
    const res = await preparePull(fakeEnv({ publicPulls: '0' }), 'smoke-test');
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.reason).toBe('paused');
    expect(res.response.status).toBe(503);
    expect(await res.response.text()).toBe(PAUSED_MESSAGE);
  });

  it('returns not_found for an invalid slug', async () => {
    const res = await preparePull(fakeEnv({}), 'Bad/Slug');
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.reason).toBe('not_found');
    expect(res.response.status).toBe(404);
    expect(await res.response.text()).toBe('Drop "Bad/Slug" not found.\n');
  });

  it('returns not_found when the drop does not exist', async () => {
    const res = await preparePull(fakeEnv({ drop: null }), 'smoke-test');
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.reason).toBe('not_found');
    expect(res.response.status).toBe(404);
    expect(await res.response.text()).toBe('Drop "smoke-test" not found.\n');
  });

  it('returns the md-only payload for an existing drop', async () => {
    const res = await preparePull(fakeEnv({}), 'smoke-test');
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.settings).toEqual(MD_ONLY);
    expect('files' in res.payload).toBe(false);
    expect(res.payload.slug).toBe('smoke-test');
  });
});
