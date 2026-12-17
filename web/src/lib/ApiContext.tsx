import { createContext, useContext } from 'react';
import type { Api } from './api';

export interface ApiContextValue {
  api: Api;
  signOut: () => void;
}

export const ApiContext = createContext<ApiContextValue | null>(null);

/** Access the authenticated API client. Must be used inside the auth gate. */
export function useApi(): ApiContextValue {
  const value = useContext(ApiContext);
  if (!value) throw new Error('useApi must be used within ApiContext.Provider');
  return value;
}
