import { useState, type FormEvent } from 'react';
import { createAccountWithPasskey, passkeysSupported, signInWithPasskey, UNSUPPORTED_MESSAGE } from '../../lib/passkeys';

const MAX_NAME = 40;

interface SignedOutPanelProps {
  /** Called after a passkey sign-in or account creation succeeds. The caller re-reads the session. */
  onSignedIn: () => void;
}

type Pending = null | 'create' | 'signin';

/**
 * Passkey entry. Creating an account asks for a display name first, then
 * runs the browser passkey prompt. There is no password and no email.
 */
export function SignedOutPanel({ onSignedIn }: SignedOutPanelProps) {
  const supported = passkeysSupported();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const [pending, setPending] = useState<Pending>(null);
  const [error, setError] = useState<string | null>(null);

  const finishSignIn = async (flow: 'create' | 'signin') => {
    setPending(flow);
    setError(null);
    const result =
      flow === 'create' ? await createAccountWithPasskey(name.trim()) : await signInWithPasskey();
    if (!result.ok) {
      setError(result.message);
      setPending(null);
      return;
    }
    onSignedIn();
  };

  const onNameSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!name.trim() || pending) return;
    void finishSignIn('create');
  };

  return (
    <section className="signed-out" aria-labelledby="signed-out-title">
      <h1 id="signed-out-title" className="signed-out__title">
        Keep your drops longer
      </h1>
      <p className="signed-out__text">
        Drops from people who aren&apos;t signed in are deleted after 24 hours. Signed-in drops stay for 7 days, and
        your limits are larger. Accounts use a passkey, so there is no password and no email address.
      </p>

      {!supported && (
        <p className="signed-out__error" role="alert">
          {UNSUPPORTED_MESSAGE}
        </p>
      )}

      {naming ? (
        <form className="signed-out__name" onSubmit={onNameSubmit} noValidate>
          <label className="field-label" htmlFor="display-name">
            Display name
          </label>
          <input
            id="display-name"
            type="text"
            className="signed-out__input"
            maxLength={MAX_NAME}
            autoComplete="nickname"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={pending !== null}
            autoFocus
            aria-invalid={error ? true : undefined}
          />
          <div className="signed-out__actions">
            <button
              type="button"
              className="btn-quiet"
              onClick={() => {
                setNaming(false);
                setError(null);
              }}
              disabled={pending !== null}
            >
              Back
            </button>
            <button type="submit" className="btn-primary" disabled={!name.trim() || pending !== null}>
              {pending === 'create' ? 'Waiting for your passkey…' : 'Create account'}
            </button>
          </div>
        </form>
      ) : (
        <div className="signed-out__actions">
          <button
            type="button"
            className="btn-primary"
            disabled={!supported || pending !== null}
            onClick={() => setNaming(true)}
          >
            Create account with a passkey
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={!supported || pending !== null}
            onClick={() => void finishSignIn('signin')}
          >
            {pending === 'signin' ? 'Waiting for your passkey…' : 'Sign in with a passkey'}
          </button>
        </div>
      )}

      {error && (
        <p className="signed-out__error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
