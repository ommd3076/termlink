import type { ReactNode } from 'react';
import { useApi } from '../lib/ApiContext';
import { Icon } from './ui/Icon';
import './Masthead.css';

interface MastheadProps {
  /** Master toggle switches, shown at the right edge of the bar. */
  switches?: ReactNode;
}

export function Masthead({ switches }: MastheadProps) {
  const { signOut } = useApi();
  const host = window.location.host;

  return (
    <header className="masthead">
      <div className="masthead__brand">
        <span className="masthead__word">Termlink</span>
        <span className="masthead__host mono">{host}</span>
      </div>

      <div className="masthead__end">
        {switches && <div className="masthead__switches">{switches}</div>}
        <button type="button" className="btn-quiet masthead__signout" aria-label="Sign out" onClick={signOut}>
          <Icon name="log-out" />
          <span className="masthead__signout-text">Sign out</span>
        </button>
      </div>
    </header>
  );
}
