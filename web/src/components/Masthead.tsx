import type { ReactNode } from 'react';
import { useApi } from '../lib/ApiContext';
import './Masthead.css';

interface MastheadProps {
  /** Master toggle switches (desktop: right of the command pill). */
  switches?: ReactNode;
  /** Command copy pill (desktop: between wordmark and switches). */
  command?: ReactNode;
}

export function Masthead({ switches, command }: MastheadProps) {
  const { signOut } = useApi();
  const host = window.location.host;

  return (
    <header className="masthead">
      <div className="masthead__brand">
        <span className="masthead__word">Termlink</span>
        <span className="masthead__host mono">{host}</span>
      </div>

      {command && <div className="masthead__command">{command}</div>}

      {switches && <div className="masthead__switches">{switches}</div>}

      <div className="masthead__actions">
        <button type="button" className="btn-quiet masthead__signout" onClick={signOut}>
          Sign out
        </button>
      </div>
    </header>
  );
}
