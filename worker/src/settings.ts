import type { Flag, ModeServed, Settings } from './types';

export const DEFAULT_SETTINGS: Settings = {
  dynamic_write_enabled: '0',
  public_pulls_enabled: '1',
};

const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[];

export function parseFlag(v: unknown): Flag | null {
  if (v === '0' || v === 0 || v === false) return '0';
  if (v === '1' || v === 1 || v === true) return '1';
  return null;
}

export async function getSettings(db: D1Database): Promise<Settings> {
  const { results } = await db
    .prepare('SELECT key, value FROM settings WHERE key IN (?, ?)')
    .bind(...SETTING_KEYS)
    .all<{ key: string; value: string }>();

  const out: Settings = { ...DEFAULT_SETTINGS };
  for (const row of results) {
    const key = row.key as keyof Settings;
    if (!SETTING_KEYS.includes(key)) continue;
    const flag = parseFlag(row.value);
    if (flag !== null) out[key] = flag;
  }
  return out;
}

export async function updateSettings(
  db: D1Database,
  patch: Partial<Record<keyof Settings, unknown>>,
  now: number,
): Promise<Settings> {
  const updates: { key: keyof Settings; value: Flag }[] = [];
  for (const key of SETTING_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(patch, key)) continue;
    const flag = parseFlag(patch[key]);
    if (flag === null) throw new Error(`invalid value for ${key}`);
    updates.push({ key, value: flag });
  }

  if (updates.length > 0) {
    await db.batch(
      updates.map(({ key, value }) =>
        db
          .prepare(
            `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
          )
          .bind(key, value, now),
      ),
    );
  }

  return getSettings(db);
}

export function modeFor(s: Settings): ModeServed {
  return s.dynamic_write_enabled === '1' ? 'dynamic-write' : 'md-only';
}
