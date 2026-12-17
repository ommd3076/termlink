import { PublicHeader, NewDropLink } from './PublicHeader';
import './NotFound.css';

interface NotFoundProps {
  /** Overrides the default heading, for example "This drop doesn't exist or has expired." */
  title?: string;
}

/** Shown for unknown paths and for drops that are missing or expired. */
export function NotFound({ title = "This page doesn't exist." }: NotFoundProps) {
  return (
    <div className="nf">
      <PublicHeader end={<NewDropLink />} />
      <main className="nf__main">
        <h1 className="nf__title">{title}</h1>
        <p className="nf__text">
          Drops are deleted automatically after their time is up. You can make a new one any time.
        </p>
        <a href="/" className="btn-primary nf__cta">
          Create a drop
        </a>
      </main>
    </div>
  );
}
