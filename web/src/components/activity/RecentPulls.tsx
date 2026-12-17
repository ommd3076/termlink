import { useMemo, useState } from 'react';
import { formatDateTime, formatRelative } from '../../lib/format';
import { clientWord, modeWord } from '../../lib/activity';
import { useDrops } from '../../lib/DropsContext';
import type { PullLog } from '../../lib/types';
import './RecentPulls.css';

const DEFAULT_ROWS = 8;
const SKELETON_ROWS = 4;
const MAX_ROWS = 100;

export interface RecentPullsProps {
  /** null while loading. */
  recent: PullLog[] | null;
}

/** The newest pulls as plain lines: time, code, mode and client. No header row. */
export function RecentPulls({ recent }: RecentPullsProps) {
  const [expanded, setExpanded] = useState(false);
  const { drops } = useDrops();
  // Title by code, so each pull names its drop. Null while the drops load.
  const titles = useMemo(
    () => (drops === null ? null : new Map(drops.map((d) => [d.slug, d.title] as const))),
    [drops],
  );

  if (recent === null) {
    return (
      <div className="recent">
        <h3 className="recent__title">Recent pulls</h3>
        <ul className="recent__list" aria-busy="true" aria-label="Loading pulls">
          {Array.from({ length: SKELETON_ROWS }, (_, i) => (
            <li key={i} className="recent__row recent__row--skeleton" aria-hidden="true">
              <span className="recent__bar recent__bar--time" />
              <span className="recent__bar recent__bar--drop" />
              <span className="recent__bar recent__bar--mode" />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (recent.length === 0) {
    return (
      <div className="recent">
        <h3 className="recent__title">Recent pulls</h3>
        <p className="recent__empty">No pulls yet. Share a drop&apos;s command to see activity here.</p>
      </div>
    );
  }

  const rows = recent.slice(0, MAX_ROWS);
  const visible = expanded ? rows : rows.slice(0, DEFAULT_ROWS);
  const hiddenCount = rows.length - visible.length;

  return (
    <div className="recent">
      <h3 className="recent__title">Recent pulls</h3>
      <ul className="recent__list">
        {visible.map((row) => (
          <li key={row.id} className="recent__row">
            <time
              className="recent__time"
              dateTime={new Date(row.created_at * 1000).toISOString()}
              title={formatDateTime(row.created_at)}
            >
              {formatRelative(row.created_at)}
            </time>
            <span className="recent__drop">
              <code className="recent__code mono">{row.drop_slug}</code>
              {titles !== null && <DropName title={titles.get(row.drop_slug)} />}
            </span>
            <span className={`recent__mode recent__mode--${row.mode_served === 'md-only' ? 'md' : 'isolated'}`}>
              {modeWord(row.mode_served)}
            </span>
            <span className="recent__client">{clientWord(row.client_type)}</span>
          </li>
        ))}
      </ul>

      {hiddenCount > 0 && (
        <button type="button" className="btn-quiet recent__more" onClick={() => setExpanded(true)}>
          Show all {rows.length}
        </button>
      )}
    </div>
  );
}

/** The drop's title, muted. A code no longer in the list reads "(deleted)". */
function DropName({ title }: { title: string | undefined }) {
  if (title === undefined) return <span className="recent__drop-title">(deleted)</span>;
  if (title === '') return null;
  return <span className="recent__drop-title">{title}</span>;
}
