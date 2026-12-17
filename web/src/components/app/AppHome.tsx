import { useCallback, useEffect, useState } from 'react';
import { getMe, logout, PublicApiError } from '../../lib/publicApi';
import type { SessionUser } from '../../lib/publicTypes';
import { PublicHeader } from '../PublicHeader';
import { SignedInHome } from './SignedInHome';
import { SignedOutPanel } from './SignedOutPanel';
import './AppHome.css';

type Session =
  | { state: 'loading' }
  | { state: 'out' }
  | { state: 'in'; user: SessionUser }
  | { state: 'error' };

/** The signed-in home at /app: sign in or create an account with a passkey, or manage your drops. */
export function AppHome() {
  const [session, setSession] = useState<Session>({ state: 'loading' });

  const loadSession = useCallback(async (isCurrent: () => boolean) => {
    try {
      const user = await getMe();
      if (isCurrent()) setSession(user ? { state: 'in', user } : { state: 'out' });
    } catch (err: unknown) {
      if (!isCurrent()) return;
      setSession(err instanceof PublicApiError && err.status === 401 ? { state: 'out' } : { state: 'error' });
    }
  }, []);

  useEffect(() => {
    let current = true;
    void loadSession(() => current);
    return () => {
      current = false;
    };
  }, [loadSession]);

  const signOut = async () => {
    try {
      await logout();
    } catch {
      // Even if the request fails, the person chose to leave: show the signed-out view.
    }
    setSession({ state: 'out' });
  };

  const signedIn = session.state === 'in';

  return (
    <div className="app-home">
      <PublicHeader
        end={
          signedIn ? (
            <button type="button" className="btn-quiet" onClick={() => void signOut()}>
              Sign out
            </button>
          ) : undefined
        }
      />
      <main className="app-home__main">
        {session.state === 'loading' && (
          <p className="app-home__status" role="status" aria-busy="true">
            Loading…
          </p>
        )}
        {session.state === 'error' && (
          <p className="app-home__status app-home__status--error" role="alert">
            Couldn&apos;t check your session. Reload the page to try again.
          </p>
        )}
        {session.state === 'out' && (
          <SignedOutPanel onSignedIn={() => void loadSession(() => true)} />
        )}
        {session.state === 'in' && <SignedInHome user={session.user} />}
      </main>
    </div>
  );
}
