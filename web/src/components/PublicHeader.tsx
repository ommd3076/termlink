import type { ReactNode } from 'react';
import './PublicHeader.css';

interface PublicHeaderProps {
  /** Right-hand content, for example a link or a sign-in state. */
  end?: ReactNode;
}

/** Top bar for the public screens: the wordmark home link and optional actions. */
export function PublicHeader({ end }: PublicHeaderProps) {
  return (
    <header className="pub-header">
      <div className="pub-header__inner">
        <a href="/" className="pub-header__word">
          Termlink
        </a>
        {end && <div className="pub-header__end">{end}</div>}
      </div>
    </header>
  );
}

/** The "New drop" text link used in the public header. */
export function NewDropLink() {
  return (
    <a href="/" className="pub-header__link">
      New drop
    </a>
  );
}
