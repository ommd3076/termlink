import { useCallback, useEffect, useRef, useState } from 'react';
import { isUnauthorized } from '../lib/api';
import { useApi } from '../lib/ApiContext';
import type { Flag, Settings } from '../lib/types';

export const SAVE_ERROR_MESSAGE = "Couldn't save the switch — reverted.";
export const LOAD_ERROR_MESSAGE = "Couldn't load settings.";
const NOTICE_MS = 4000;

export interface UseSettings {
  settings: Settings | null;
  loading: boolean;
  error: string | null;
  pendingKey: keyof Settings | null;
  toggle: (key: keyof Settings) => Promise<void>;
}

/**
 * Loads the admin settings and flips flags optimistically. A failed save
 * restores the previous value; a 401 signs the operator out.
 */
export function useSettings(): UseSettings {
  const { api, signOut } = useApi();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingKey, setPendingKey] = useState<keyof Settings | null>(null);

  // Mirrors state so toggle() always reads the latest values synchronously.
  const settingsRef = useRef<Settings | null>(null);
  const pendingRef = useRef(new Set<keyof Settings>());

  const commit = useCallback((next: Settings | null) => {
    settingsRef.current = next;
    setSettings(next);
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .getSettings()
      .then((s) => {
        if (!cancelled) commit(s);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isUnauthorized(err)) signOut();
        else setError(LOAD_ERROR_MESSAGE);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [api, signOut, commit]);

  // Inline notices dismiss themselves after a few seconds.
  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => setError(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [error]);

  const toggle = useCallback(
    async (key: keyof Settings) => {
      const current = settingsRef.current;
      if (!current || pendingRef.current.has(key)) return;

      const prev = current[key];
      const next: Flag = prev === '1' ? '0' : '1';

      pendingRef.current.add(key);
      setPendingKey(key);
      commit({ ...current, [key]: next });

      try {
        const saved = await api.patchSettings({ [key]: next } as Partial<Settings>);
        const latest = settingsRef.current ?? saved;
        commit({ ...latest, [key]: saved[key] });
      } catch (err: unknown) {
        const latest = settingsRef.current;
        if (latest) commit({ ...latest, [key]: prev });
        if (isUnauthorized(err)) {
          signOut();
        } else {
          setError(SAVE_ERROR_MESSAGE);
        }
      } finally {
        pendingRef.current.delete(key);
        setPendingKey((p) => (p === key ? null : p));
      }
    },
    [api, signOut, commit],
  );

  return { settings, loading, error, pendingKey, toggle };
}
