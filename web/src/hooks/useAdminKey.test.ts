import { describe, expect, it } from 'vitest';
import { ADMIN_KEY_STORAGE, LEGACY_ADMIN_KEY_STORAGE, migrateLegacyAdminKey } from './useAdminKey';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
  };
}

describe('migrateLegacyAdminKey', () => {
  it('uses zencmd.adminKey and falls back from termlink.adminKey', () => {
    expect(ADMIN_KEY_STORAGE).toBe('zencmd.adminKey');
    expect(LEGACY_ADMIN_KEY_STORAGE).toBe('termlink.adminKey');
  });

  it('copies the legacy key to the new key and removes the old key when the new key is absent', () => {
    const store = memoryStorage({ [LEGACY_ADMIN_KEY_STORAGE]: JSON.stringify('secret-123') });
    migrateLegacyAdminKey(store);
    expect(store.getItem(ADMIN_KEY_STORAGE)).toBe(JSON.stringify('secret-123'));
    expect(store.getItem(LEGACY_ADMIN_KEY_STORAGE)).toBeNull();
  });

  it('migrates when the new key holds JSON null or an empty string', () => {
    for (const empty of ['null', '""', '']) {
      const store = memoryStorage({
        [ADMIN_KEY_STORAGE]: empty,
        [LEGACY_ADMIN_KEY_STORAGE]: JSON.stringify('legacy-key'),
      });
      migrateLegacyAdminKey(store);
      expect(store.getItem(ADMIN_KEY_STORAGE)).toBe(JSON.stringify('legacy-key'));
      expect(store.getItem(LEGACY_ADMIN_KEY_STORAGE)).toBeNull();
    }
  });

  it('does not overwrite an existing zencmd.adminKey', () => {
    const store = memoryStorage({
      [ADMIN_KEY_STORAGE]: JSON.stringify('current-key'),
      [LEGACY_ADMIN_KEY_STORAGE]: JSON.stringify('old-key'),
    });
    migrateLegacyAdminKey(store);
    expect(store.getItem(ADMIN_KEY_STORAGE)).toBe(JSON.stringify('current-key'));
    expect(store.getItem(LEGACY_ADMIN_KEY_STORAGE)).toBe(JSON.stringify('old-key'));
  });

  it('does nothing when the legacy key is missing or empty', () => {
    for (const initial of [{}, { [LEGACY_ADMIN_KEY_STORAGE]: 'null' }, { [LEGACY_ADMIN_KEY_STORAGE]: '""' }] as Record<string, string>[]) {
      const store = memoryStorage(initial);
      migrateLegacyAdminKey(store);
      expect(store.getItem(ADMIN_KEY_STORAGE)).toBeNull();
    }
  });

  it('ignores storage errors', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(() => migrateLegacyAdminKey(broken)).not.toThrow();
  });
});
