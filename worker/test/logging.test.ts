import { describe, it, expect, vi, afterEach } from 'vitest';
import { recordPull } from '../src/logging';
import type { Env } from '../src/types';

afterEach(() => {
  vi.restoreAllMocks();
});

function fakeCtx(): { ctx: ExecutionContext; pending: Promise<unknown>[] } {
  const pending: Promise<unknown>[] = [];
  const ctx = {
    waitUntil(p: Promise<unknown>) {
      pending.push(p);
    },
    passThroughOnException() {},
  } as unknown as ExecutionContext;
  return { ctx, pending };
}

function fakeEnv(run: (sql: string, args: unknown[]) => Promise<unknown>): Env {
  const db = {
    prepare(sql: string) {
      return {
        bind(...args: unknown[]) {
          return { run: () => run(sql, args) };
        },
      };
    },
  };
  return { DB: db, ADMIN_KEY: 'k' } as unknown as Env;
}

describe('recordPull', () => {
  it('hands the insert to waitUntil with the entry and a unix timestamp', async () => {
    const calls: unknown[][] = [];
    const env = fakeEnv(async (_sql, args) => {
      calls.push(args);
      return {};
    });
    const { ctx, pending } = fakeCtx();

    recordPull(env, ctx, { drop_slug: 'smoke-test', mode_served: 'md-only', client_type: 'api' });
    expect(pending).toHaveLength(1);
    await pending[0];

    expect(calls).toHaveLength(1);
    const [slug, mode, client, createdAt] = calls[0] as [string, string, string, number];
    expect([slug, mode, client]).toEqual(['smoke-test', 'md-only', 'api']);
    expect(Math.abs(createdAt - Math.floor(Date.now() / 1000))).toBeLessThan(5);
  });

  it('logs a failed write instead of rejecting', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const env = fakeEnv(async () => {
      throw new Error('d1 down');
    });
    const { ctx, pending } = fakeCtx();

    recordPull(env, ctx, { drop_slug: 'smoke-test', mode_served: 'md-only', client_type: 'sh' });
    await expect(pending[0]).resolves.toBeUndefined();
    expect(errors).toHaveBeenCalledWith('pull log failed', expect.any(Error));
  });
});
