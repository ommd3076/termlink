import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { isUnauthorized } from './api';
import { useApi } from './ApiContext';
import type { Telemetry } from './types';

export const TELEMETRY_ERROR_MESSAGE = "Couldn't load telemetry.";
const POLL_MS = 30_000;

export interface TelemetryState {
  data: Telemetry | null;
  loading: boolean;
  error: string | null;
  /** Epoch ms of the last successful load, or null before the first one. */
  updatedAt: number | null;
  refresh: () => Promise<void>;
}

const TelemetryContext = createContext<TelemetryState | null>(null);

/**
 * Loads dashboard telemetry and keeps it fresh: polls every 30s, but only
 * while the tab is visible, and refetches as soon as it becomes visible again.
 * A 401 signs the operator out.
 */
export function TelemetryProvider({ children }: { children: ReactNode }) {
  const { api, signOut } = useApi();
  const [data, setData] = useState<Telemetry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    try {
      const next = await api.telemetry();
      setData(next);
      setError(null);
      setUpdatedAt(Date.now());
    } catch (err: unknown) {
      if (isUnauthorized(err)) {
        signOut();
        return;
      }
      setError(TELEMETRY_ERROR_MESSAGE);
    } finally {
      setLoading(false);
    }
  }, [api, signOut]);

  useEffect(() => {
    void refresh();

    const isVisible = () => document.visibilityState === 'visible';
    const id = window.setInterval(() => {
      if (isVisible()) void refresh();
    }, POLL_MS);
    const onVisibility = () => {
      if (isVisible()) void refresh();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refresh]);

  return (
    <TelemetryContext.Provider value={{ data, loading, error, updatedAt, refresh }}>
      {children}
    </TelemetryContext.Provider>
  );
}

/** Read the telemetry snapshot. Must sit inside TelemetryProvider. */
export function useTelemetry(): TelemetryState {
  const value = useContext(TelemetryContext);
  if (!value) throw new Error('useTelemetry must be used within TelemetryProvider');
  return value;
}
