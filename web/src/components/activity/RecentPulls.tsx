import { useState } from 'react';
import { formatDateTime, formatRelative } from '../../lib/format';
import { clientWord, modeWord } from '../../lib/activity';
import type { PullLog } from '../../lib/types';
import './RecentPulls.css';

const DEFAULT_ROWS = 8;
const MAX_ROWS = 100;

export interface RecentPullsProps {
  /** null while loading. */
  recent: PullLog[] | null;
}

/** The newest pulls as plain lines: time, code, mode and client. No header row. */
export function RecentPulls({ recent }: RecentPullsProps) {
  const [expanded, setExpanded] = useState(false);

  if (recent === null) {
    return (
      <div className="recent">
        <h3 className="recent__title">Recent pulls</h3>
        <p className="recent__empty">Loading pulls…</p>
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
            <code className="recent__code mono">{row.drop_slug}</code>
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
