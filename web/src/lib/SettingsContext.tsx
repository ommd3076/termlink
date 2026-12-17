import { createContext, useContext, type ReactNode } from 'react';
import { useSettings, type UseSettings } from '../hooks/useSettings';

const SettingsContext = createContext<UseSettings | null>(null);

/** Loads settings once for the dashboard subtree. Must sit inside ApiContext. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const value = useSettings();
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

/** Read the shared settings state (active mode, pending key, toggle). */
export function useSettingsContext(): UseSettings {
  const value = useContext(SettingsContext);
  if (!value) throw new Error('useSettingsContext must be used within SettingsProvider');
  return value;
}
