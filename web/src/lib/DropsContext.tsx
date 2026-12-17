import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { isUnauthorized } from './api';
import { useApi } from './ApiContext';
import { useTelemetry } from './TelemetryContext';
import type { DropPatch, DropSummary } from './types';

export const DROPS_LOAD_ERROR_MESSAGE = "Couldn't load drops.";
export const DROPS_DELETE_ERROR_MESSAGE = "Couldn't delete that drop. It's back in the list.";
export const DROPS_UPDATE_ERROR_MESSAGE = "Couldn't save that change. The drop is back as it was.";
const NOTICE_MS = 5000;

export interface DropsState {
  /** null until the first load succeeds. */
  drops: DropSummary[] | null;
  loading: boolean;
  /** Inline notice. Clears itself after a few seconds. */
  error: string | null;
  refresh: () => Promise<void>;
  /** Removes the row optimistically; restores it in place if the delete fails. */
  remove: (slug: string) => Promise<void>;
  /** Applies a keep-forever or hide change in place; reverts it if the server refuses. */
  update: (slug: string, patch: DropPatch) => Promise<void>;
}

const DropsContext = createContext<DropsState | null>(null);

/**
 * Loads the operator's drops and applies optimistic deletes. Must sit inside
 * ApiContext and TelemetryContext. A 401 signs the operator out.
 */
export function DropsProvider({ children }: { children: ReactNode }) {
  const { api, signOut } = useApi();
  const telemetry = useTelemetry();
  const [drops, setDrops] = useState<DropSummary[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Mirrors state so remove() always reads the latest list synchronously.
  const dropsRef = useRef<DropSummary[] | null>(null);
  const commit = useCallback((next: DropSummary[] | null) => {
    dropsRef.current = next;
    setDrops(next);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const next = await api.listDrops();
      commit(next);
      setError(null);
    } catch (err: unknown) {
      if (isUnauthorized(err)) {
        signOut();
        return;
      }
      setError(DROPS_LOAD_ERROR_MESSAGE);
    } finally {
      setLoading(false);
    }
  }, [api, signOut, commit]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Inline notices dismiss themselves after a few seconds.
  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(() => setError(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [error]);

  const remove = useCallback(
    async (slug: string) => {
      const current = dropsRef.current;
      if (!current) return;
      const index = current.findIndex((d) => d.slug === slug);
      if (index < 0) return;
      const removed = current[index]!;

      commit(current.filter((d) => d.slug !== slug));

      try {
        await api.deleteDrop(slug);
        setError(null);
        void telemetry.refresh();
      } catch (err: unknown) {
        if (isUnauthorized(err)) {
          signOut();
          return;
        }
        const latest = dropsRef.current ?? [];
        const restored = [...latest];
        restored.splice(Math.min(index, restored.length), 0, removed);
        commit(restored);
        setError(DROPS_DELETE_ERROR_MESSAGE);
      }
    },
    [api, signOut, commit, telemetry],
  );

  const update = useCallback(
    async (slug: string, patch: DropPatch) => {
      const current = dropsRef.current;
      const before = current?.find((d) => d.slug === slug);
      if (!current || !before) return;

      const optimistic: DropSummary = { ...before, ...patch };
      if (patch.keep_forever === true) optimistic.expires_at = null;
      commit(current.map((d) => (d.slug === slug ? optimistic : d)));

      try {
        await api.patchDrop(slug, patch);
        setError(null);
        void refresh();
      } catch (err: unknown) {
        if (isUnauthorized(err)) {
          signOut();
          return;
        }
        const latest = dropsRef.current ?? [];
        commit(latest.map((d) => (d.slug === slug ? before : d)));
        setError(DROPS_UPDATE_ERROR_MESSAGE);
      }
    },
    [api, signOut, commit, refresh],
  );

  return (
    <DropsContext.Provider value={{ drops, loading, error, refresh, remove, update }}>
      {children}
    </DropsContext.Provider>
  );
}

/** Read the drops list and its actions. Must sit inside DropsProvider. */
export function useDrops(): DropsState {
  const value = useContext(DropsContext);
  if (!value) throw new Error('useDrops must be used within DropsProvider');
  return value;
}
