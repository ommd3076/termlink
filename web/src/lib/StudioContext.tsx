import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export interface StudioState {
  isOpen: boolean;
  /** Slug being edited, or null when creating a new drop. */
  editingSlug: string | null;
  openStudio: (slug?: string) => void;
  closeStudio: () => void;
}

const StudioContext = createContext<StudioState | null>(null);

/** Tracks whether the Drop Studio is open and which drop it targets. */
export function StudioProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);

  const openStudio = useCallback((slug?: string) => {
    setEditingSlug(slug ?? null);
    setIsOpen(true);
  }, []);

  const closeStudio = useCallback(() => {
    setIsOpen(false);
  }, []);

  const value = useMemo(
    () => ({ isOpen, editingSlug, openStudio, closeStudio }),
    [isOpen, editingSlug, openStudio, closeStudio],
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

/** Read the Drop Studio state. Must sit inside StudioProvider. */
export function useStudio(): StudioState {
  const value = useContext(StudioContext);
  if (!value) throw new Error('useStudio must be used within StudioProvider');
  return value;
}
