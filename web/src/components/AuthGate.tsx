import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { createApi, isUnauthorized, type Api } from '../lib/api';
import { ApiContext, type ApiContextValue } from '../lib/ApiContext';
import { useAdminKey } from '../hooks/useAdminKey';
import './AuthGate.css';

type Status = 'checking' | 'form' | 'authed';

const MSG_REJECTED = 'That key was rejected.';
const MSG_UNREACHABLE = 'Could not reach the server.';

interface AuthGateProps {
  children: ReactNode;
}

export function AuthGate({ children }: AuthGateProps) {
  const { key, setKey, clearKey } = useAdminKey();
  const reduce = useReducedMotion();

  // Only the key present at mount is validated automatically; later keys are
  // validated by the form submit below.
  const [status, setStatus] = useState<Status>(() => (key ? 'checking' : 'form'));
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!key || status !== 'checking') return;
    let cancelled = false;
    createApi(key)
      .session()
      .then(() => {
        if (!cancelled) setStatus('authed');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isUnauthorized(err)) {
          clearKey();
          setError(MSG_REJECTED);
        } else {
          setError(MSG_UNREACHABLE);
        }
        setStatus('form');
      });
    return () => {
      cancelled = true;
    };
    // Mount-time validation of the stored key only.
  }, []);

  // Key removed elsewhere (another tab or signOut): return to the form.
  useEffect(() => {
    if (status === 'authed' && !key) setStatus('form');
  }, [key, status]);

  const signOut = useCallback(() => {
    clearKey();
    setInput('');
    setError(null);
    setStatus('form');
  }, [clearKey]);

  const api: Api | null = useMemo(() => (key ? createApi(key) : null), [key]);
  const ctx: ApiContextValue | null = useMemo(
    () => (api ? { api, signOut } : null),
    [api, signOut],
  );

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const candidate = input.trim();
    if (!candidate || busy) return;
    setBusy(true);
    setError(null);
    try {
      await createApi(candidate).session();
      setKey(candidate);
      setStatus('authed');
    } catch (err) {
      setError(isUnauthorized(err) ? MSG_REJECTED : MSG_UNREACHABLE);
    } finally {
      setBusy(false);
    }
  };

  const cardMotion = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 } }
    : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 } };
  const springT = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 260, damping: 26 };

  const authed = status === 'authed' && ctx !== null;
  const fadeT = reduce ? { duration: 0 } : { duration: 0.18 };

  // A stored key being verified shows a neutral splash, never the sign-in form.
  // The form appears only with no key or a rejected key.
  return (
    <AnimatePresence mode="wait">
      {authed && ctx ? (
        <motion.div
          key="app"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={fadeT}
        >
          <ApiContext.Provider value={ctx}>{children}</ApiContext.Provider>
        </motion.div>
      ) : status === 'checking' ? (
        <motion.main key="splash" className="splash" exit={{ opacity: 0 }} transition={fadeT}>
          <span className="splash__word">Termlink</span>
          <span className="splash__loading" role="status">
            Loading…
          </span>
        </motion.main>
      ) : (
        <motion.main
          key="gate"
          className="gate"
          exit={{ opacity: 0 }}
          transition={reduce ? { duration: 0 } : { duration: 0.18 }}
        >
          <motion.section
            className="gate__inner"
            initial={cardMotion.initial}
            animate={cardMotion.animate}
            transition={springT}
          >
            <h1 className="gate__title">Sign in to the control room</h1>
            <p className="gate__desc">
              Enter the admin key set with <code>wrangler secret put ADMIN_KEY</code>.
            </p>

            <div className="hairline-card gate__card">
              <form className="gate__form" onSubmit={onSubmit} noValidate>
                <div className="gate__field">
                  <label className="field-label" htmlFor="admin-key">
                    Admin key
                  </label>
                  <input
                    id="admin-key"
                    name="admin-key"
                    type="password"
                    className="gate__input"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    disabled={busy}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? 'admin-key-error' : undefined}
                  />
                </div>

                <AnimatePresence initial={false}>
                  {error && (
                    <motion.p
                      key="error"
                      id="admin-key-error"
                      role="alert"
                      className="gate__error"
                      initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      animate={reduce ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                      exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      transition={springT}
                    >
                      {error}
                    </motion.p>
                  )}
                </AnimatePresence>

                <button type="submit" className="btn-primary gate__submit" disabled={busy || !input.trim()}>
                  {busy && (
                    <motion.span
                      className="gate__spinner"
                      aria-hidden="true"
                      animate={reduce ? undefined : { rotate: 360 }}
                      transition={reduce ? undefined : { repeat: Infinity, duration: 0.8, ease: 'linear' }}
                    />
                  )}
                  <span>Unlock</span>
                </button>
              </form>
            </div>
          </motion.section>
        </motion.main>
      )}
    </AnimatePresence>
  );
}
