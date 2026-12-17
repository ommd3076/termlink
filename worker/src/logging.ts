// Non-blocking pull telemetry. The write is handed to ctx.waitUntil so the
// response is never delayed by D1, and a failed write is logged, not thrown.

import { logPull } from './db';
import { nowSeconds } from './time';
import type { ClientType, Env, ModeServed } from './types';

export interface PullLogEntry {
  drop_slug: string;
  mode_served: ModeServed;
  client_type: ClientType;
}

export function recordPull(env: Env, ctx: ExecutionContext, entry: PullLogEntry): void {
  ctx.waitUntil(
    logPull(env.DB, entry, nowSeconds()).catch((err) => console.error('pull log failed', err)),
  );
}
