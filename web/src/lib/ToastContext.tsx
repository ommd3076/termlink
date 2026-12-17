import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

const TOAST_MS = 3200;

export interface ToastMessage {
  id: number;
  text: string;
}

export interface ToastState {
  toast: ToastMessage | null;
  show: (text: string) => void;
}

const ToastContext = createContext<ToastState | null>(null);

/** Holds one transient confirmation at a time. Renders nothing itself; see components/Toast.tsx. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const seq = useRef(0);

  const show = useCallback((text: string) => {
    seq.current += 1;
    setToast({ id: seq.current, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => {
      setToast((cur) => (cur?.id === toast.id ? null : cur));
    }, TOAST_MS);
    return () => window.clearTimeout(id);
  }, [toast]);

  const value = useMemo(() => ({ toast, show }), [toast, show]);
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

/** Read the toast state. Must sit inside ToastProvider. */
export function useToast(): ToastState {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast must be used within ToastProvider');
  return value;
}
