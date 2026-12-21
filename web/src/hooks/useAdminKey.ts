import { useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';

export const ADMIN_KEY_STORAGE = 'zencmd.adminKey';
export const LEGACY_ADMIN_KEY_STORAGE = 'termlink.adminKey';

function isEmptyStoredValue(raw: string | null): boolean {
  return raw === null || raw === '' || raw === 'null' || raw === '""';
}

/**
 * Copies the admin key from the legacy localStorage slot when the new slot is
 * empty and removes the old slot, so signed-in admins stay signed in.
 */
export function migrateLegacyAdminKey(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): void {
  try {
    if (!isEmptyStoredValue(storage.getItem(ADMIN_KEY_STORAGE))) return;
    const legacy = storage.getItem(LEGACY_ADMIN_KEY_STORAGE);
    if (isEmptyStoredValue(legacy)) return;
    storage.setItem(ADMIN_KEY_STORAGE, legacy!);
    storage.removeItem(LEGACY_ADMIN_KEY_STORAGE);
  } catch {
    // Ignore storage errors (disabled storage or quota exceeded).
  }
}

/** Persisted admin key used as the Bearer token for the control room API. */
export function useAdminKey(): {
  key: string | null;
  setKey: (key: string) => void;
  clearKey: () => void;
} {
  if (typeof window !== 'undefined') {
    try {
      migrateLegacyAdminKey(window.localStorage);
    } catch {
      // Ignore storage access errors.
    }
  }
  const [key, setStoredKey, clearStored] = useLocalStorage<string | null>(ADMIN_KEY_STORAGE, null);

  const setKey = useCallback((next: string) => setStoredKey(next), [setStoredKey]);
  const clearKey = useCallback(() => clearStored(), [clearStored]);

  return { key, setKey, clearKey };
}
