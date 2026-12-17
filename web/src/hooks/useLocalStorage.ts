import { useCallback, useEffect, useRef, useState } from 'react';

type SetValue<T> = (next: T | ((prev: T) => T)) => void;

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota exceeded or storage disabled: keep in-memory state only.
  }
}

/**
 * JSON-serialized state persisted to localStorage. Stays in sync across
 * tabs through the `storage` event. Returns [value, setValue, remove].
 */
export function useLocalStorage<T>(
  key: string,
  initial: T,
): [T, SetValue<T>, () => void] {
  const initialRef = useRef(initial);
  const [value, setState] = useState<T>(() => readStorage(key, initial));

  const setValue = useCallback<SetValue<T>>(
    (next) => {
      setState((prev) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
        writeStorage(key, resolved);
        return resolved;
      });
    },
    [key],
  );

  const remove = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // Ignore storage errors.
      }
    }
    setState(initialRef.current);
  }, [key]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key && e.key !== null) return;
      if (e.key === null || e.newValue === null) {
        setState(initialRef.current);
        return;
      }
      try {
        setState(JSON.parse(e.newValue) as T);
      } catch {
        setState(initialRef.current);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key]);

  return [value, setValue, remove];
}
