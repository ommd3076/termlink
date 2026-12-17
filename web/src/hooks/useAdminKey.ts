import { useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';

export const ADMIN_KEY_STORAGE = 'termlink.adminKey';

/** Persisted admin key used as the Bearer token for the control room API. */
export function useAdminKey(): {
  key: string | null;
  setKey: (key: string) => void;
  clearKey: () => void;
} {
  const [key, setStoredKey, clearStored] = useLocalStorage<string | null>(ADMIN_KEY_STORAGE, null);

  const setKey = useCallback((next: string) => setStoredKey(next), [setStoredKey]);
  const clearKey = useCallback(() => clearStored(), [clearStored]);

  return { key, setKey, clearKey };
}
